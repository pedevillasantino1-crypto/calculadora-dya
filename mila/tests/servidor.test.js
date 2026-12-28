import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../server/db/sqliteRepo.js';
import { createApp } from '../server/app.js';
import { createBackup } from '../server/backup.js';

const SECRET = 'secreto-de-prueba';
const buyer = { name: 'Ana Prueba', email: 'ana@test.com', phone: '11 2345 6789', address: 'Calle 123', city: 'CABA', province: 'Buenos Aires', zip: '1425' };
const payments = new Map();
let fake; let lastPreference; const opened = [];
const listen = (app) => new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });

before(async () => {
  // API falsa con la forma de la de Mercado Pago.
  fake = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; }).on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.headers.authorization !== 'Bearer TEST-token') { res.statusCode = 401; return res.end('{}'); }
      if (req.url === '/checkout/preferences') { lastPreference = JSON.parse(body); return res.end(JSON.stringify({ init_point: 'https://mp.test/pagar' })); }
      const p = payments.get(req.url.split('/').pop());
      res.statusCode = p ? 200 : 404; res.end(JSON.stringify(p ?? {}));
    });
  });
  await new Promise((ok) => fake.listen(0, '127.0.0.1', ok));
});
after(() => { fake.close(); for (const o of opened) { o.server.close(); o.db.close(); rmSync(o.dir, { recursive: true }); } });

async function start(withMp = false) {
  const dir = mkdtempSync(join(tmpdir(), 'mila-'));
  const db = openDatabase(join(dir, 'mila.db'));
  const config = {
    root: dir, dataDir: dir, publicUrl: withMp ? 'https://tienda.test' : '', trustProxy: 0,
    mercadoPago: { accessToken: withMp ? 'TEST-token' : '', webhookSecret: SECRET, apiBase: `http://127.0.0.1:${fake.address().port}` },
  };
  const { app, auth, repo } = createApp({ db, config });
  await auth.setAdminPassword('admin', 'clave-muy-larga');
  const server = await listen(app);
  opened.push({ server, db, dir });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json().catch(() => null), cookie: res.headers.get('set-cookie'), headers: res.headers };
  };
  const login = async () => ({ Cookie: (await call('POST', '/admin/login', { username: 'admin', password: 'clave-muy-larga' })).cookie.split(';')[0] });
  return { call, login, repo, db, dir, base };
}

test('el panel exige sesión en todas sus rutas y la contraseña no se guarda en texto plano', async () => {
  const s = await start();
  for (const [m, p] of [['GET', '/admin/dashboard'], ['GET', '/admin/orders'], ['PUT', '/admin/settings'], ['DELETE', '/admin/products/olivia'], ['POST', '/admin/uploads'], ['POST', '/admin/backup'], ['GET', '/admin/customers']]) {
    assert.equal((await s.call(m, p, m === 'GET' ? undefined : {})).status, 401, `${m} ${p}`);
  }
  assert.equal((await s.call('GET', '/admin/dashboard', undefined, { Cookie: 'mila_admin=inventada' })).status, 401);
  assert.equal((await s.call('POST', '/admin/login', { username: 'admin', password: 'mala' })).status, 401);
  assert.equal((await s.call('POST', '/admin/login', { username: "' OR 1=1 --", password: 'x' })).status, 401);
  const ok = await s.call('POST', '/admin/login', { username: 'admin', password: 'clave-muy-larga' });
  assert.match(ok.cookie, /HttpOnly; SameSite=Strict/);
  const h = { Cookie: ok.cookie.split(';')[0] };
  assert.equal((await s.call('GET', '/admin/dashboard', undefined, h)).status, 200);
  assert.ok(!JSON.stringify(s.db.prepare('SELECT * FROM admins').all()).includes('clave-muy-larga'));
  assert.ok(!JSON.stringify(s.db.prepare('SELECT * FROM sessions').all()).includes(h.Cookie.split('=')[1]));
  await s.call('POST', '/admin/logout', {}, h);
  assert.equal((await s.call('GET', '/admin/dashboard', undefined, h)).status, 401);
});

test('frena el robo por fuerza bruta y los pedidos de otros sitios', async () => {
  const s = await start();
  const h = await s.login();
  assert.equal((await s.call('PUT', '/admin/settings', {}, { ...h, Origin: 'https://malo.test' })).status, 403);
  assert.equal((await s.call('PUT', '/admin/settings', {}, { ...h, 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  let last;
  for (let i = 0; i < 11; i++) last = await s.call('POST', '/admin/login', { username: 'admin', password: 'mala' });
  assert.equal(last.status, 429);
});

test('cambiar la contraseña cierra las otras sesiones', async () => {
  const s = await start();
  const [a, b] = [await s.login(), await s.login()];
  assert.equal((await s.call('POST', '/admin/password', { current: 'no', password: 'otra-clave-larga' }, a)).status, 400);
  assert.equal((await s.call('POST', '/admin/password', { current: 'clave-muy-larga', password: 'corta' }, a)).status, 400);
  assert.equal((await s.call('POST', '/admin/password', { current: 'clave-muy-larga', password: 'otra-clave-larga' }, a)).status, 200);
  assert.equal((await s.call('GET', '/admin/dashboard', undefined, b)).status, 401);
});

test('las fotos subidas se verifican por contenido', async () => {
  const s = await start();
  const h = await s.login();
  const up = (bytes) => fetch(`${s.base}/admin/uploads`, { method: 'POST', headers: { ...h, 'Content-Type': 'image/png' }, body: bytes });
  assert.equal((await up(Buffer.from('<script>alert(1)</script>'))).status, 400);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const res = await up(png);
  const { url } = await res.json();
  assert.match(url, /^\/uploads\/[a-f0-9]{24}\.png$/);
  assert.equal((await fetch(s.base.replace('/api', url))).headers.get('content-type'), 'image/png');
});

test('compra de demostración de punta a punta', async () => {
  const s = await start();
  const items = [{ productId: 'olivia', color: 'rosa', qty: 1 }];
  const q = (await s.call('POST', '/quote', { items, email: buyer.email, province: buyer.province })).body;
  assert.equal(q.total, 42900 - 4290 + 4500);
  const tampered = await s.call('POST', '/orders', { items: [{ ...items[0], price: 1 }], buyer, expectedTotal: q.total });
  assert.equal(tampered.body.total, q.total, 'el precio lo pone el servidor');
  const { code, token } = tampered.body;
  assert.equal((await s.call('GET', `/orders/${code}?token=x`)).status, 404);
  assert.equal((await s.call('POST', `/orders/${code}/pay`, { token })).body.mode, 'demo');
  assert.equal((await s.call('POST', `/orders/${code}/simulate-payment`, { token, outcome: 'aprobado' })).body.paymentStatus, 'simulado');
  const h = await s.login();
  const order = (await s.call('GET', '/admin/orders', undefined, h)).body.find((o) => o.code === code);
  assert.equal((await s.call('PATCH', `/admin/orders/${order.id}`, { status: 'pagado' }, h)).status, 409);
  assert.equal((await s.call('PATCH', `/admin/orders/${order.id}`, { status: 'preparando' }, h)).body.status, 'preparando');
  assert.throws(() => s.db.prepare("UPDATE orders SET status = 'pagado' WHERE id = ?").run(order.id), /CHECK/, 'la base también lo impide');
});

test('Mercado Pago: solo acredita con firma válida y con el pago consultado a la API', async () => {
  const s = await start(true);
  const order = (await s.call('POST', '/orders', { items: [{ productId: 'olivia', color: 'rosa', qty: 1 }], buyer })).body;
  const { code, token, total } = order;
  assert.equal((await s.call('POST', `/orders/${code}/simulate-payment`, { token, outcome: 'aprobado' })).status, 403);
  assert.equal((await s.call('POST', `/orders/${code}/pay`, { token })).body.url, 'https://mp.test/pagar');
  assert.equal(lastPreference.items.reduce((n, i) => n + i.unit_price * i.quantity, 0) + lastPreference.shipments.cost, total);
  const { id } = s.repo.orders.all().find((o) => o.code === code);
  assert.equal(lastPreference.external_reference, id);

  const notify = (payId, { secret = SECRET, ts = '1700000000' } = {}) => {
    const v1 = createHmac('sha256', secret).update(`id:${payId};request-id:req-1;ts:${ts};`).digest('hex');
    return s.call('POST', `/webhooks/mercadopago?data.id=${payId}&type=payment`, { type: 'payment', data: { id: payId } }, { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': 'req-1' });
  };
  const status = async () => { const o = (await s.call('GET', `/orders/${code}?token=${token}`)).body; return `${o.status}/${o.paymentStatus}`; };
  const pay = (n, extra) => payments.set(String(n), { id: n, status: 'approved', currency_id: 'ARS', transaction_amount: total, external_reference: id, ...extra });

  pay(1);
  assert.equal((await notify(1, { secret: 'otro' })).status, 401);
  assert.equal((await s.call('POST', '/webhooks/mercadopago?data.id=1&type=payment', {})).status, 401);
  assert.equal(await status(), 'pendiente/pendiente');
  pay(2, { transaction_amount: 100 });
  assert.equal((await notify(2)).status, 200);
  assert.equal(await status(), 'pendiente/pendiente', 'importe menor no acredita');
  assert.equal((await notify(999)).status, 502, 'si la API no responde, Mercado Pago reintenta');
  pay(3, { status: 'rejected' }); await notify(3);
  assert.equal(await status(), 'pendiente/rechazado');
  await notify(1); await notify(1);
  assert.equal(await status(), 'pagado/acreditado');
  await notify(3);
  assert.equal(await status(), 'pagado/acreditado', 'un aviso viejo no pisa la acreditación');
  pay(1, { status: 'refunded' }); await notify(1);
  assert.equal(await status(), 'pagado/reembolsado');
});

test('cuentas: no heredan compras de invitados', async () => {
  const s = await start();
  await s.call('POST', '/orders', { items: [{ productId: 'olivia', color: 'rosa', qty: 1 }], buyer });
  const r = await s.call('POST', '/account/register', { email: buyer.email, name: 'Otra Persona', password: 'contraseña-larga' });
  assert.equal(r.status, 200);
  assert.equal(r.body.phone, '');
  const h = { Cookie: r.cookie.split(';')[0] };
  assert.deepEqual((await s.call('GET', '/account', undefined, h)).body.orders, []);
  await s.call('POST', '/orders', { items: [{ productId: 'pia', color: 'rosa', qty: 1 }], buyer }, h);
  assert.equal((await s.call('GET', '/account', undefined, h)).body.orders.length, 1);
  assert.equal((await s.call('POST', '/account/register', { email: buyer.email, name: 'Otra Persona', password: 'contraseña-larga' })).status, 409);
});

test('copia de seguridad restaurable', async () => {
  const s = await start();
  const target = createBackup(s.db, s.dir);
  assert.ok(existsSync(join(target, 'mila.db')));
  const copy = openDatabase(join(target, 'mila.db'));
  assert.equal(copy.prepare('SELECT count(*) n FROM products').get().n, 15);
  copy.close();
});
