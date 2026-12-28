import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../shared/store.js';
import { createMemoryRepo } from '../shared/memoryRepo.js';
import { createSqliteRepo, openDatabase } from '../server/db/sqliteRepo.js';
import { seedProducts } from '../shared/seed.js';
import { bestPromo, discounted } from '../shared/pricing.js';

const buyer = { name: 'Ana Prueba', email: 'ana@test.com', phone: '11 2345 6789', address: 'Calle 123', city: 'CABA', province: 'Ciudad Autónoma de Buenos Aires', zip: '1425' };
const one = (productId, color, qty = 1) => ({ productId, color, qty });

// Las mismas pruebas corren contra los dos repositorios.
for (const [name, make] of [['memoria', () => createMemoryRepo()], ['SQLite', () => createSqliteRepo(openDatabase(':memory:'))]]) {
  const setup = () => { const repo = make(); const store = createStore(repo); store.seed(); return { repo, store }; };

  test(`[${name}] catálogo pedido: 15 modelos, categorías, colores y precios`, () => {
    const { store } = setup();
    const { products } = store.catalog();
    const count = (c) => products.filter((p) => p.category === c).length;
    assert.deepEqual(['hombro', 'bandoleras', 'mano', 'grandes', 'mini'].map(count), [4, 3, 3, 3, 2]);
    const images = products.flatMap((p) => p.variants.map((v) => v.image));
    assert.equal(new Set(images).size, images.length, 'sin fotos repetidas');
    for (const p of products) {
      assert.ok(p.price >= 30000 && p.price <= 50000 && p.finalPrice >= 30000, p.name);
      assert.ok([2, 3].includes(p.variants.length), p.name);
    }
  });

  test(`[${name}] los descuentos no se acumulan y gana el mayor`, () => {
    const { store } = setup();
    // olivia 42900 sin promo → 10% ; emilia 39900 con promo 20%
    const q = store.quote({ items: [one('olivia', 'rosa'), one('emilia', 'negro')] });
    assert.equal(q.firstSaving, 4290);
    assert.equal(q.promoSaving, 7980);
    assert.equal(q.total, 42900 - 4290 + 39900 - 7980);
    store.saveSettings({ firstPurchase: { active: true, percent: 30 } });
    const q2 = store.quote({ items: [one('emilia', 'negro')] });
    assert.equal(q2.items[0].kind, 'first');
    assert.equal(q2.total, 39900 * 0.7);
  });

  test(`[${name}] primera compra una sola vez por correo; vuelve si se cancela`, () => {
    const { store, repo } = setup();
    const o = store.createOrder({ items: [one('olivia', 'rosa')], buyer });
    assert.equal(o.firstSaving, 4290);
    assert.equal(store.quote({ items: [one('olivia', 'rosa')], email: ' ANA@test.com ' }).firstSaving, 0);
    store.setOrderStatus(repo.orders.all().find((x) => x.code === o.code).id, 'cancelado');
    assert.equal(store.quote({ items: [one('olivia', 'rosa')], email: 'ana@test.com' }).firstSaving, 4290);
  });

  test(`[${name}] stock: descuenta, frena la sobreventa y repone una sola vez`, () => {
    const { store, repo } = setup();
    const stock = () => repo.products.get('mora').variants.find((v) => v.color === 'blanco').stock;
    assert.equal(stock(), 2);
    const o = store.createOrder({ items: [one('mora', 'blanco', 2)], buyer });
    assert.equal(stock(), 0);
    assert.throws(() => store.createOrder({ items: [one('mora', 'blanco')], buyer }), /sin stock/);
    const { id } = repo.orders.all().find((x) => x.code === o.code);
    store.setOrderStatus(id, 'cancelado'); store.setOrderStatus(id, 'cancelado');
    assert.equal(stock(), 2);
    assert.throws(() => store.setOrderStatus(id, 'enviado'), /cancelado/);
  });

  test(`[${name}] un pedido que falla no deja stock descontado`, () => {
    const { store, repo } = setup();
    assert.throws(() => store.createOrder({ items: [one('olivia', 'rosa')], buyer, expectedTotal: 1 }), /total cambió/);
    assert.equal(repo.products.get('olivia').variants[0].stock, seedProducts[0].variants[0].stock);
  });

  test(`[${name}] nadie puede acreditar un pago a mano ni con la simulación`, () => {
    const { store, repo } = setup();
    const o = store.createOrder({ items: [one('olivia', 'rosa')], buyer });
    const { id } = repo.orders.all().find((x) => x.code === o.code);
    assert.throws(() => store.setOrderStatus(id, 'pagado'), /Mercado Pago/);
    assert.throws(() => store.simulatePayment(o.code, 'token-falso', 'aprobado'), /No encontramos/);
    assert.equal(store.simulatePayment(o.code, o.token, 'aprobado').paymentStatus, 'simulado');
    assert.throws(() => store.setOrderStatus(id, 'pagado'), /Mercado Pago/);
    assert.equal(store.dashboard().sales.accredited, 0);
  });

  test(`[${name}] envío por zona y gratis desde el mínimo`, () => {
    const { store } = setup();
    const q = (items, province) => store.quote({ items, province }).shippingCost;
    assert.equal(q([one('pia', 'rosa')], 'Buenos Aires'), 4500);
    assert.equal(q([one('pia', 'rosa')], 'Chubut'), 8900);
    assert.equal(q([one('pia', 'rosa')], ''), null);
    assert.equal(q([one('olivia', 'rosa', 3)], 'Chubut'), 0);
  });

  test(`[${name}] cambios del panel llegan a la tienda`, () => {
    const { store } = setup();
    const p = store.saveProduct({ ...seedProducts[0], name: 'Olivia Dos', price: 40000 });
    assert.equal(p.id, 'olivia-dos');
    assert.ok(store.catalog().products.some((x) => x.id === p.id));
    store.saveProduct({ ...p, price: 35000 }, p.id);
    assert.equal(store.catalog().products.find((x) => x.id === p.id).finalPrice, 35000);
    const promo = store.savePromotion({ name: 'Solo dos', percent: 50, active: true, productIds: [p.id] });
    assert.equal(store.catalog().products.find((x) => x.id === p.id).finalPrice, 17500);
    store.patchProduct(p.id, { active: false });
    assert.ok(!store.catalog().products.some((x) => x.id === p.id));
    store.deleteProduct(p.id);
    assert.equal(store.adminPromotions().find((x) => x.id === promo.id).active, false);
  });

  test(`[${name}] valida lo que entra`, () => {
    const { store } = setup();
    assert.throws(() => store.createOrder({ items: [one('olivia', 'rosa')], buyer: { ...buyer, email: 'x', zip: 'abc', name: 'Ana' } }),
      (e) => ['email', 'zip', 'name'].every((k) => e.fields[k]));
    for (const items of [[], null, [one('olivia', 'verde')], [one('olivia', 'rosa', -1)], [one('olivia', 'rosa', 1.5)], [one('nada', 'rosa')]]) assert.throws(() => store.quote({ items }));
    assert.throws(() => store.saveProduct({ ...seedProducts[0], variants: [{ color: 'rosa', stock: 1, image: 'https://otro.com/x.png' }] }), (e) => !!e.fields.variants);
    assert.throws(() => store.saveSettings({ social: { instagram: 'javascript:alert(1)' } }));
    assert.throws(() => store.saveSettings({ colors: { primary: 'red;}' } }));
  });

  test(`[${name}] seguimiento sin exponer datos personales`, () => {
    const { store } = setup();
    const o = store.createOrder({ items: [one('olivia', 'rosa')], buyer });
    const t = store.track({ code: o.code.toLowerCase(), email: 'ana@test.com' });
    assert.equal(t.status, 'pendiente');
    assert.ok(!('token' in t) && !('buyer' in t));
    assert.throws(() => store.track({ code: o.code, email: 'otra@test.com' }));
  });
}

test('promociones: fechas y la mejor de varias', () => {
  const now = Date.parse('2026-06-15T12:00:00Z');
  const promo = (percent, extra) => ({ percent, active: true, productIds: ['a'], ...extra });
  assert.equal(bestPromo('a', [promo(10), promo(25, { active: false }), promo(20)], now).percent, 20);
  assert.equal(bestPromo('a', [promo(30, { endsAt: '2026-06-14T00:00:00Z' }), promo(40, { startsAt: '2026-06-16T00:00:00Z' })], now), null);
  assert.equal(discounted(33333, 10), 30000);
});
