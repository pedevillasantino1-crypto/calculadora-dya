// Lógica de negocio de MILA. No sabe nada de HTTP ni de la base de datos: recibe
// un repositorio y lo usa. El servidor le pasa SQLite; la demo, el navegador.
import { computeQuote, bestPromo, discounted, zoneFor, isPromoLive } from './pricing.js';
import { PROVINCES, ORDER_STATUSES, LOW_STOCK, COLORS, nameOf } from './constants.js';
import {
  AppError, parseBuyer, parseCart, parseMessage, parseProduct, parsePromotion, parseSettings, cleanEmail, isEmail,
} from './validation.js';
import { defaultSettings, seedOrders, seedProducts, seedPromotions, seedReviews } from './seed.js';

const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cartera';
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function createStore(repo, { now = () => Date.now(), paymentsMode = 'demo' } = {}) {
  const random = (n) => {
    // Se descartan los bytes del final para que todas las letras tengan igual probabilidad.
    let out = '';
    while (out.length < n) {
      for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) {
        if (b < 256 - (256 % ALPHABET.length) && out.length < n) out += ALPHABET[b % ALPHABET.length];
      }
    }
    return out;
  };
  const iso = () => new Date(now()).toISOString();
  const must = (doc, what) => { if (!doc) throw new AppError(404, `No encontramos ${what}.`); return doc; };

  function seed() {
    if (repo.settings.get()) return false;
    repo.tx(() => {
      const at = now();
      seedProducts.forEach((p, i) => repo.products.put({ ...p, createdAt: new Date(at - i * 36e5).toISOString() }));
      seedPromotions.forEach((p) => repo.promotions.put(p));
      for (const order of seedOrders(at, () => random(24))) {
        repo.orders.put(order);
        touchCustomer(order.buyer, order.createdAt);
      }
      repo.settings.set(defaultSettings);
    });
    return true;
  }

  // --- Catálogo ---
  function publicProduct(p, promotions) {
    const promo = bestPromo(p.id, promotions, now());
    return {
      ...p,
      promo: promo ? { name: promo.name, percent: promo.percent } : null,
      finalPrice: promo ? discounted(p.price, promo.percent) : p.price,
      stock: p.variants.reduce((n, v) => n + v.stock, 0),
    };
  }
  function catalog() {
    const promotions = repo.promotions.all().filter((p) => isPromoLive(p, now()));
    return {
      products: repo.products.all().filter((p) => p.active).sort(byNewest).map((p) => publicProduct(p, promotions)),
      promotions, reviews: seedReviews, settings: { ...repo.settings.get(), paymentsMode },
    };
  }
  const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);

  // --- Primera compra y presupuesto ---
  /** Primera compra = no hay ningún pedido vigente con ese correo. */
  const hasOrders = (email) => repo.orders.all().some((o) => o.buyer.email === email && o.status !== 'cancelado');

  function resolveLines(items) {
    return parseCart(items).map(({ productId, color, qty }) => {
      const p = repo.products.get(productId);
      const v = p?.variants.find((x) => x.color === color);
      if (!p || !p.active || !v) throw new AppError(409, 'Un producto de tu carrito ya no está disponible.', undefined, { unavailable: { productId, color } });
      if (v.stock < qty) {
        throw new AppError(409, v.stock === 0
          ? `${p.name} en ${nameOf(COLORS, color).toLowerCase()} se quedó sin stock.`
          : `De ${p.name} en ${nameOf(COLORS, color).toLowerCase()} quedan ${v.stock}.`, undefined, { unavailable: { productId, color, stock: v.stock } });
      }
      return { productId, name: p.name, color, qty, price: p.price, image: v.image };
    });
  }
  function buildQuote(items, email, province) {
    const settings = repo.settings.get();
    const zone = province ? zoneFor(province, PROVINCES, settings.shipping) : null;
    const quote = computeQuote({
      lines: resolveLines(items), promotions: repo.promotions.all(), firstPurchase: settings.firstPurchase,
      isFirst: !email || !hasOrders(email), shipping: settings.shipping, zone, now: now(),
    });
    return { ...quote, zoneName: zone?.name ?? null };
  }
  function quote({ items, email, province } = {}) {
    const mail = cleanEmail(email);
    return buildQuote(items, isEmail(mail) ? mail : '', typeof province === 'string' ? province : '');
  }

  // --- Pedidos ---
  function touchCustomer(buyer, at) {
    const prev = repo.customers.all().find((c) => c.email === buyer.email);
    // Los datos de una cuenta registrada no los pisa un pedido hecho sin iniciar sesión.
    if (prev?.passwordHash) return;
    repo.customers.put({
      id: prev?.id ?? `c-${random(12).toLowerCase()}`, email: buyer.email, name: buyer.name, phone: buyer.phone,
      city: buyer.city, province: buyer.province, createdAt: prev?.createdAt ?? at, passwordHash: null,
    });
  }

  function createOrder(input, { account = null } = {}) {
    const buyer = parseBuyer(input?.buyer);
    return repo.tx(() => {
      const q = buildQuote(input?.items, buyer.email, buyer.province);
      if (Number.isInteger(input?.expectedTotal) && input.expectedTotal !== q.total) {
        throw new AppError(409, 'El total cambió. Revisalo antes de confirmar.', undefined, { quote: q });
      }
      for (const item of q.items) {
        const p = repo.products.get(item.productId);
        p.variants.find((v) => v.color === item.color).stock -= item.qty;
        repo.products.put(p);
      }
      const at = iso();
      const order = {
        id: `o-${random(16).toLowerCase()}`, code: `MILA-${random(6)}`, token: random(32), createdAt: at, updatedAt: at,
        status: 'pendiente', paymentStatus: 'pendiente', paymentProvider: paymentsMode, paymentId: null, isDemo: false,
        accountId: account?.id ?? null, buyer, ...q, stockRestored: false,
      };
      repo.orders.put(order);
      touchCustomer(buyer, at);
      return forBuyer(order, true);
    });
  }
  /** Lo que ve quien compró: sin identificadores internos. */
  function forBuyer(o, withToken = false) {
    const { code, createdAt, status, paymentStatus, buyer, items, subtotal, promoSaving, firstSaving, firstPercent, discount, shippingCost, zoneName, total } = o;
    return { code, createdAt, status, paymentStatus, buyer, items, subtotal, promoSaving, firstSaving, firstPercent, discount, shippingCost, zoneName, total, paymentsMode, ...(withToken && { token: o.token }) };
  }
  const byCode = (code) => repo.orders.all().find((o) => o.code === String(code ?? '').trim().toUpperCase());
  function orderWithToken(code, token) {
    const o = byCode(code);
    if (!o || !token || o.token !== token) throw new AppError(404, 'No encontramos ese pedido.');
    return o;
  }
  function track({ code, email } = {}) {
    const o = byCode(code);
    if (!o || o.buyer.email !== cleanEmail(email)) throw new AppError(404, 'No encontramos un pedido con ese número y correo.');
    // Alcanza para seguir el envío; la dirección y el teléfono no se muestran.
    const { buyer, ...rest } = forBuyer(o);
    return { ...rest, city: buyer.city };
  }

  function restock(o) {
    if (o.stockRestored || o.isDemo) return;
    for (const item of o.items) {
      const p = repo.products.get(item.productId);
      const v = p?.variants.find((x) => x.color === item.color);
      if (v) { v.stock += item.qty; repo.products.put(p); }
    }
    o.stockRestored = true;
  }
  function setOrderStatus(id, status) {
    return repo.tx(() => {
      const o = must(repo.orders.get(id), 'ese pedido');
      if (!ORDER_STATUSES.some((s) => s.id === status)) throw new AppError(400, 'Ese estado no existe.');
      if (status === 'pagado' && o.paymentStatus !== 'acreditado') {
        throw new AppError(409, 'No se puede marcar como pagado: Mercado Pago todavía no confirmó este pago.');
      }
      if (o.status === 'cancelado' && status !== 'cancelado') throw new AppError(409, 'Un pedido cancelado no se puede reabrir: el stock ya volvió a la venta.');
      if (status === 'cancelado') restock(o);
      Object.assign(o, { status, updatedAt: iso() });
      repo.orders.put(o);
      return o;
    });
  }

  // --- Pagos ---
  /** Resultado de la pantalla de prueba. Nunca acredita un pago. */
  function simulatePayment(code, token, outcome) {
    if (paymentsMode !== 'demo') throw new AppError(403, 'La simulación está desactivada porque hay pagos reales configurados.');
    const paymentStatus = { aprobado: 'simulado', pendiente: 'pendiente', rechazado: 'rechazado' }[outcome];
    if (!paymentStatus) throw new AppError(400, 'Resultado de simulación inválido.');
    const o = orderWithToken(code, token);
    if (o.status !== 'pendiente') throw new AppError(409, 'Este pedido ya no admite pagos.');
    Object.assign(o, { paymentStatus, updatedAt: iso() });
    repo.orders.put(o);
    return forBuyer(o, true);
  }
  /**
   * Único camino para acreditar un pago. Lo llama el servidor con los datos que
   * consultó directamente a Mercado Pago, nunca con lo que manda el navegador.
   */
  function applyProviderPayment(payment) {
    return repo.tx(() => {
      const o = repo.orders.get(String(payment.external_reference ?? ''));
      if (!o || o.isDemo) return { ignored: 'pedido desconocido' };
      const id = String(payment.id);
      if (payment.status === 'approved') {
        if (payment.currency_id !== 'ARS' || Number(payment.transaction_amount) < o.total) return { ignored: 'importe o moneda no coinciden' };
        if (o.paymentStatus === 'acreditado' || o.paymentStatus === 'reembolsado') return { ignored: 'ya procesado' };
        o.paymentStatus = 'acreditado';
        o.paymentId = id;
        if (o.status === 'pendiente') o.status = 'pagado';
      } else if (['refunded', 'charged_back'].includes(payment.status) && o.paymentId === id) {
        o.paymentStatus = 'reembolsado';
      } else if (o.paymentStatus !== 'acreditado' && o.paymentStatus !== 'reembolsado') {
        if (['rejected', 'cancelled'].includes(payment.status)) o.paymentStatus = 'rechazado';
        else if (['pending', 'in_process', 'authorized'].includes(payment.status)) o.paymentStatus = 'pendiente';
      }
      o.updatedAt = iso();
      repo.orders.put(o);
      return { order: o.code, paymentStatus: o.paymentStatus };
    });
  }

  // --- Panel ---
  function dashboard() {
    const at = now();
    const orders = repo.orders.all().sort(byNewest);
    const valid = orders.filter((o) => o.status !== 'cancelado');
    const sum = (list) => list.reduce((n, o) => n + o.total, 0);
    const days = [];
    // Días en hora argentina (UTC−3, sin horario de verano).
    const dayKey = (t) => new Date(t - 3 * 36e5).toISOString().slice(0, 10);
    for (let i = 29; i >= 0; i--) days.push({ day: dayKey(at - i * 864e5), total: 0, orders: 0 });
    const index = new Map(days.map((d) => [d.day, d]));
    const units = new Map();
    for (const o of valid) {
      const d = index.get(dayKey(Date.parse(o.createdAt)));
      if (d) { d.total += o.total; d.orders++; }
      for (const it of o.items) {
        const u = units.get(it.productId) ?? { id: it.productId, name: it.name, image: it.image, units: 0, revenue: 0 };
        u.units += it.qty; u.revenue += it.total;
        units.set(it.productId, u);
      }
    }
    const products = repo.products.all();
    const active = products.filter((p) => p.active);
    return {
      sales: { total: sum(valid), accredited: sum(valid.filter((o) => o.paymentStatus === 'acreditado')), simulated: sum(valid.filter((o) => o.paymentStatus === 'simulado')) },
      orders: { total: orders.length, open: valid.filter((o) => ['pendiente', 'pagado', 'preparando'].includes(o.status)).length },
      averageTicket: valid.length ? Math.round(sum(valid) / valid.length) : 0,
      products: {
        available: active.filter((p) => p.variants.some((v) => v.stock > 0)).length, total: products.length,
        units: active.reduce((n, p) => n + p.variants.reduce((m, v) => m + v.stock, 0), 0),
      },
      customers: repo.customers.all().length,
      unreadMessages: repo.messages.all().filter((m) => !m.read).length,
      days,
      byStatus: ORDER_STATUSES.map((s) => ({ ...s, count: orders.filter((o) => o.status === s.id).length })),
      top: [...units.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, 6),
      recent: orders.slice(0, 6),
      lowStock: active.flatMap((p) => p.variants.filter((v) => v.stock <= LOW_STOCK).map((v) => ({ id: p.id, name: p.name, color: v.color, stock: v.stock }))),
      hasDemoOrders: orders.some((o) => o.isDemo),
    };
  }

  const adminProducts = () => {
    const promotions = repo.promotions.all();
    return repo.products.all().sort(byNewest).map((p) => publicProduct(p, promotions));
  };
  function saveProduct(input, id = null) {
    const data = parseProduct(input);
    return repo.tx(() => {
      const prev = id ? must(repo.products.get(id), 'ese producto') : null;
      let newId = id;
      if (!newId) {
        const base = slugify(data.name);
        newId = base;
        for (let n = 2; repo.products.get(newId); n++) newId = `${base}-${n}`;
      }
      const doc = { ...data, id: newId, createdAt: prev?.createdAt ?? iso() };
      repo.products.put(doc);
      return doc;
    });
  }
  function patchProduct(id, input) {
    const p = must(repo.products.get(id), 'ese producto');
    for (const key of ['active', 'isNew', 'isFeatured']) if (typeof input?.[key] === 'boolean') p[key] = input[key];
    repo.products.put(p);
    return p;
  }
  function deleteProduct(id) {
    repo.tx(() => {
      must(repo.products.get(id), 'ese producto');
      for (const promo of repo.promotions.all()) {
        if (!promo.productIds.includes(id)) continue;
        promo.productIds = promo.productIds.filter((x) => x !== id);
        if (!promo.productIds.length) promo.active = false;
        repo.promotions.put(promo);
      }
      repo.products.del(id);
    });
    return { ok: true };
  }

  function savePromotion(input, id = null) {
    if (id) must(repo.promotions.get(id), 'esa promoción');
    const data = parsePromotion(input, new Set(repo.products.all().map((p) => p.id)));
    const doc = { ...data, id: id ?? `promo-${random(8).toLowerCase()}` };
    repo.promotions.put(doc);
    return doc;
  }
  function togglePromotion(id, active) {
    const promo = must(repo.promotions.get(id), 'esa promoción');
    if (active && !promo.productIds.length) throw new AppError(409, 'Elegí productos antes de activar la promoción.');
    promo.active = active === true;
    repo.promotions.put(promo);
    return promo;
  }

  function customers() {
    const orders = repo.orders.all().sort(byNewest);
    return repo.customers.all().map(({ passwordHash, ...c }) => {
      const mine = orders.filter((o) => o.buyer.email === c.email);
      const valid = mine.filter((o) => o.status !== 'cancelado');
      // Quien solo creó una cuenta no cargó localidad: se toma la de su último pedido.
      const place = c.city ? c : mine[0]?.buyer;
      return { ...c, city: place?.city ?? '', province: place?.province ?? '', registered: Boolean(passwordHash), orders: mine, orderCount: mine.length, spent: valid.reduce((n, o) => n + o.total, 0), lastOrderAt: mine[0]?.createdAt ?? null };
    }).sort((a, b) => (b.lastOrderAt ?? b.createdAt).localeCompare(a.lastOrderAt ?? a.createdAt));
  }

  function addMessage(input) {
    repo.messages.put({ ...parseMessage(input), id: `m-${random(12).toLowerCase()}`, createdAt: iso(), read: false });
    return { ok: true };
  }
  function markMessage(id, read) {
    const m = must(repo.messages.get(id), 'ese mensaje');
    m.read = read === true;
    repo.messages.put(m);
    return m;
  }

  return {
    seed, catalog, quote, createOrder, track, simulatePayment, applyProviderPayment,
    order: (code, token) => forBuyer(orderWithToken(code, token), true), orderWithToken,
    accountOrders: (accountId) => repo.orders.all().filter((o) => o.accountId === accountId).sort(byNewest).map((o) => forBuyer(o, true)),
    addMessage, dashboard,
    adminProducts, saveProduct, patchProduct, deleteProduct,
    adminOrders: () => repo.orders.all().sort(byNewest).map(({ token, ...o }) => o), setOrderStatus,
    adminPromotions: () => repo.promotions.all(), savePromotion, togglePromotion,
    deletePromotion: (id) => { must(repo.promotions.get(id), 'esa promoción'); repo.promotions.del(id); return { ok: true }; },
    customers, messages: () => repo.messages.all().sort(byNewest), markMessage,
    settings: () => repo.settings.get(),
    saveSettings: (input) => { const s = parseSettings(input, repo.settings.get()); repo.settings.set(s); return s; },
    deleteDemoOrders: () => repo.tx(() => {
      const demo = repo.orders.all().filter((o) => o.isDemo);
      demo.forEach((o) => repo.orders.del(o.id));
      const left = new Set(repo.orders.all().map((o) => o.buyer.email));
      for (const c of repo.customers.all()) if (c.email.endsWith('@example.com') && !c.passwordHash && !left.has(c.email)) repo.customers.del(c.id);
      return { deleted: demo.length };
    }),
  };
}
