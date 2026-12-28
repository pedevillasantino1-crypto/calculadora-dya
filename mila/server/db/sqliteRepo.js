// Repositorio sobre SQLite (node:sqlite, incluido en Node 22.13+).
// Para pasar a PostgreSQL alcanza con reescribir este archivo respetando la interfaz.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const bool = (n) => n === 1;
const num = (b) => (b ? 1 : 0);

export function openDatabase(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  db.exec('PRAGMA busy_timeout = 4000');
  return db;
}

export function createSqliteRepo(db) {
  const cache = new Map();
  const q = (sql) => {
    if (!cache.has(sql)) cache.set(sql, db.prepare(sql));
    return cache.get(sql);
  };
  let depth = 0;
  function tx(fn) {
    if (depth > 0) return fn();
    db.exec('BEGIN IMMEDIATE');
    depth++;
    try {
      const out = fn();
      db.exec('COMMIT');
      return out;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    } finally { depth--; }
  }
  const upsert = (table, row, key = 'id') => {
    const cols = Object.keys(row);
    q(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})
       ON CONFLICT (${key}) DO UPDATE SET ${cols.filter((c) => c !== key).map((c) => `${c}=excluded.${c}`).join(',')}`).run(...Object.values(row));
  };
  const group = (rows, key) => {
    const map = new Map();
    for (const r of rows) map.set(r[key], [...(map.get(r[key]) ?? []), r]);
    return map;
  };

  /** Arma una colección con filas principales y filas hijas opcionales. */
  function collection({ table, child, childKey, order, toDoc, save }) {
    return {
      all() {
        const kids = child ? group(q(`SELECT * FROM ${child} ORDER BY ${order}`).all(), childKey) : null;
        return q(`SELECT * FROM ${table}`).all().map((r) => toDoc(r, kids?.get(r.id) ?? []));
      },
      get(id) {
        const r = q(`SELECT * FROM ${table} WHERE id = ?`).get(String(id));
        if (!r) return null;
        return toDoc(r, child ? q(`SELECT * FROM ${child} WHERE ${childKey} = ? ORDER BY ${order}`).all(r.id) : []);
      },
      put: (doc) => tx(() => save(doc)),
      del: (id) => { q(`DELETE FROM ${table} WHERE id = ?`).run(String(id)); },
    };
  }

  const products = collection({
    table: 'products', child: 'product_variants', childKey: 'product_id', order: 'position',
    toDoc: (r, v) => ({
      id: r.id, name: r.name, category: r.category, price: r.price, description: r.description, details: r.details,
      extraImage: r.extra_image, isNew: bool(r.is_new), isFeatured: bool(r.is_featured), active: bool(r.active), createdAt: r.created_at,
      variants: v.map(({ color, stock, image }) => ({ color, stock, image })),
    }),
    save(p) {
      upsert('products', {
        id: p.id, name: p.name, category: p.category, price: p.price, description: p.description, details: p.details,
        extra_image: p.extraImage, is_new: num(p.isNew), is_featured: num(p.isFeatured), active: num(p.active), created_at: p.createdAt,
      });
      q('DELETE FROM product_variants WHERE product_id = ?').run(p.id);
      p.variants.forEach((v, i) => q('INSERT INTO product_variants VALUES (?,?,?,?,?)').run(p.id, v.color, v.stock, v.image, i));
    },
  });

  const promotions = collection({
    table: 'promotions', child: 'promotion_products', childKey: 'promotion_id', order: 'rowid',
    toDoc: (r, kids) => ({ id: r.id, name: r.name, percent: r.percent, active: bool(r.active), startsAt: r.starts_at, endsAt: r.ends_at, productIds: kids.map((k) => k.product_id) }),
    save(p) {
      upsert('promotions', { id: p.id, name: p.name, percent: p.percent, active: num(p.active), starts_at: p.startsAt, ends_at: p.endsAt });
      q('DELETE FROM promotion_products WHERE promotion_id = ?').run(p.id);
      p.productIds.forEach((id) => q('INSERT INTO promotion_products VALUES (?,?)').run(p.id, id));
    },
  });

  const orders = collection({
    table: 'orders', child: 'order_items', childKey: 'order_id', order: 'position',
    toDoc: (r, kids) => {
      const discount = r.promo_saving + r.first_saving;
      const merchandise = r.subtotal - discount;
      return {
        id: r.id, code: r.code, token: r.token, createdAt: r.created_at, updatedAt: r.updated_at, status: r.status,
        paymentStatus: r.payment_status, paymentProvider: r.payment_provider, paymentId: r.payment_id,
        isDemo: bool(r.is_demo), stockRestored: bool(r.stock_restored), accountId: r.account_id, buyer: JSON.parse(r.buyer),
        subtotal: r.subtotal, promoSaving: r.promo_saving, firstSaving: r.first_saving, firstPercent: r.first_percent,
        discount, merchandise, shippingCost: r.shipping_cost, zoneName: r.zone_name, total: r.total,
        items: kids.map((k) => ({
          productId: k.product_id, name: k.name, color: k.color, image: k.image, qty: k.qty, price: k.price, unit: k.unit,
          percent: k.percent, kind: k.kind, promoName: k.promo_name, list: k.price * k.qty, total: k.unit * k.qty,
        })),
      };
    },
    save(o) {
      upsert('orders', {
        id: o.id, code: o.code, token: o.token, created_at: o.createdAt, updated_at: o.updatedAt, status: o.status,
        payment_status: o.paymentStatus, payment_provider: o.paymentProvider, payment_id: o.paymentId,
        is_demo: num(o.isDemo), stock_restored: num(o.stockRestored), account_id: o.accountId, buyer_email: o.buyer.email,
        buyer: JSON.stringify(o.buyer), subtotal: o.subtotal, promo_saving: o.promoSaving, first_saving: o.firstSaving,
        first_percent: o.firstPercent, shipping_cost: o.shippingCost, zone_name: o.zoneName, total: o.total,
      });
      q('DELETE FROM order_items WHERE order_id = ?').run(o.id);
      o.items.forEach((it, i) => q('INSERT INTO order_items VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(o.id, i, it.productId, it.name, it.color, it.image, it.qty, it.price, it.unit, it.percent, it.kind, it.promoName));
    },
  });

  const customers = collection({
    table: 'customers',
    toDoc: (r) => ({ id: r.id, email: r.email, name: r.name, phone: r.phone, city: r.city, province: r.province, createdAt: r.created_at, passwordHash: r.password_hash }),
    save: (c) => upsert('customers', { id: c.id, email: c.email, name: c.name, phone: c.phone, city: c.city, province: c.province, created_at: c.createdAt, password_hash: c.passwordHash }),
  });

  const messages = collection({
    table: 'messages',
    toDoc: (r) => ({ id: r.id, createdAt: r.created_at, name: r.name, email: r.email, subject: r.subject, message: r.message, read: bool(r.read) }),
    save: (m) => upsert('messages', { id: m.id, created_at: m.createdAt, name: m.name, email: m.email, subject: m.subject, message: m.message, read: num(m.read) }),
  });

  return {
    products, promotions, orders, customers, messages, tx,
    settings: {
      get() { const r = q('SELECT data FROM settings WHERE id = 1').get(); return r ? JSON.parse(r.data) : null; },
      set(v) { upsert('settings', { id: 1, data: JSON.stringify(v) }); },
    },
  };
}
