// Validación de datos de entrada. Corre siempre en el servidor; la interfaz la
// reutiliza para avisar antes de enviar.
import { CATEGORIES, COLORS, PROVINCES, MAX_QTY } from './constants.js';

export class AppError extends Error {
  constructor(status, message, fields = undefined, extra = undefined) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.extra = extra;
  }
}

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
export const cleanEmail = (v) => String(v ?? '').trim().toLowerCase();
export const isEmail = (v) => EMAIL.test(v) && v.length <= 160;
const text = (v) => (typeof v === 'string' ? v.trim() : '');

class Checker {
  errors = {};
  fail(key, msg) { this.errors[key] ??= msg; }
  str(src, key, { label = key, min = 1, max = 200, optional = false } = {}) {
    const v = text(src?.[key]);
    if (!v && optional) return '';
    if (v.length < min) this.fail(key, min > 1 ? `${label}: al menos ${min} caracteres.` : `Completá ${label.toLowerCase()}.`);
    else if (v.length > max) this.fail(key, `${label}: hasta ${max} caracteres.`);
    return v;
  }
  int(src, key, { label = key, min = 0, max = 1e9 } = {}) {
    const raw = src?.[key];
    const v = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
    if (!Number.isInteger(v)) { this.fail(key, `${label}: ingresá un número entero.`); return min; }
    if (v < min || v > max) this.fail(key, `${label}: entre ${min.toLocaleString('es-AR')} y ${max.toLocaleString('es-AR')}.`);
    return v;
  }
  email(src, key = 'email') {
    const v = cleanEmail(src?.[key]);
    if (!isEmail(v)) this.fail(key, 'Ingresá un correo válido.');
    return v;
  }
  done(message = 'Revisá los datos marcados.') {
    if (Object.keys(this.errors).length) throw new AppError(400, message, this.errors);
  }
}

export function parseCart(items) {
  if (!Array.isArray(items) || items.length === 0) throw new AppError(400, 'El carrito está vacío.');
  if (items.length > 60) throw new AppError(400, 'El carrito tiene demasiados productos.');
  const merged = new Map();
  for (const it of items) {
    const productId = text(it?.productId);
    const color = text(it?.color);
    const qty = Number(it?.qty);
    if (!productId || !COLORS.some((c) => c.id === color) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      throw new AppError(400, 'Hay un producto del carrito con datos inválidos.');
    }
    const key = `${productId}|${color}`;
    const prev = merged.get(key);
    merged.set(key, { productId, color, qty: Math.min(MAX_QTY, (prev?.qty ?? 0) + qty) });
  }
  return [...merged.values()];
}

export function parseBuyer(src) {
  const c = new Checker();
  const buyer = {
    name: c.str(src, 'name', { label: 'Nombre y apellido', min: 3, max: 90 }),
    email: c.email(src),
    phone: c.str(src, 'phone', { label: 'Teléfono', max: 30 }),
    address: c.str(src, 'address', { label: 'Dirección', min: 4, max: 140 }),
    city: c.str(src, 'city', { label: 'Localidad', min: 2, max: 80 }),
    province: c.str(src, 'province', { label: 'Provincia', max: 60 }),
    zip: c.str(src, 'zip', { label: 'Código postal', max: 10 }).toUpperCase(),
    notes: c.str(src, 'notes', { label: 'Notas', max: 300, optional: true }),
  };
  if (buyer.name && !/\S+\s+\S+/.test(buyer.name)) c.fail('name', 'Ingresá nombre y apellido.');
  if (buyer.phone && buyer.phone.replace(/\D/g, '').length < 8) c.fail('phone', 'Ingresá un teléfono con código de área.');
  if (buyer.zip && !/^([A-Z]?\d{4}([A-Z]{3})?)$/.test(buyer.zip)) c.fail('zip', 'Ejemplo: 1425 o C1425ABC.');
  if (buyer.province && !PROVINCES.some((p) => p.name === buyer.province)) c.fail('province', 'Elegí una provincia de la lista.');
  c.done();
  return buyer;
}

/** Solo rutas propias (o imágenes embebidas en la versión demo sin servidor). */
export const isSafeImage = (url) =>
  /^\/(img|uploads)\/[\w\-./]+\.(webp|jpe?g|png)$/i.test(url) && !url.includes('..')
  || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(url);

export function parseProduct(src) {
  const c = new Checker();
  const out = {
    name: c.str(src, 'name', { label: 'Nombre', min: 2, max: 60 }),
    description: c.str(src, 'description', { label: 'Descripción', min: 10, max: 1200 }),
    details: c.str(src, 'details', { label: 'Medidas y materiales', max: 400, optional: true }),
    category: c.str(src, 'category', { label: 'Categoría' }),
    price: c.int(src, 'price', { label: 'Precio', min: 1, max: 100000000 }),
    isNew: src?.isNew === true,
    isFeatured: src?.isFeatured === true,
    active: src?.active !== false,
    extraImage: text(src?.extraImage),
    variants: [],
  };
  if (!CATEGORIES.some((x) => x.id === out.category)) c.fail('category', 'Elegí una categoría.');
  if (out.extraImage && !isSafeImage(out.extraImage)) c.fail('extraImage', 'La foto adicional no es válida.');
  const seen = new Set();
  const variants = Array.isArray(src?.variants) ? src.variants : [];
  if (!variants.length) c.fail('variants', 'Agregá al menos un color.');
  if (variants.length > COLORS.length) c.fail('variants', 'Hay colores repetidos.');
  for (const v of variants.slice(0, COLORS.length)) {
    const color = text(v?.color);
    const stock = Number(v?.stock);
    const image = text(v?.image);
    if (!COLORS.some((x) => x.id === color) || seen.has(color)) c.fail('variants', 'Hay un color inválido o repetido.');
    else if (!Number.isInteger(stock) || stock < 0 || stock > 100000) c.fail('variants', 'El stock tiene que ser un número entero, cero o más.');
    else if (!isSafeImage(image)) c.fail('variants', 'Falta la fotografía de algún color.');
    seen.add(color);
    out.variants.push({ color, stock, image });
  }
  c.done();
  return out;
}

const isoDate = (v) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

export function parsePromotion(src, productIds) {
  const c = new Checker();
  const out = {
    name: c.str(src, 'name', { label: 'Nombre', min: 2, max: 60 }),
    percent: c.int(src, 'percent', { label: 'Descuento', min: 1, max: 90 }),
    active: src?.active === true,
    startsAt: isoDate(src?.startsAt),
    endsAt: isoDate(src?.endsAt),
    productIds: [...new Set(Array.isArray(src?.productIds) ? src.productIds.map(String) : [])].filter((id) => productIds.has(id)),
  };
  if (!out.productIds.length) c.fail('productIds', 'Elegí al menos un producto.');
  if (out.startsAt && out.endsAt && out.endsAt <= out.startsAt) c.fail('endsAt', 'La fecha de fin tiene que ser posterior al inicio.');
  c.done();
  return out;
}

export function parseMessage(src) {
  const c = new Checker();
  const out = {
    name: c.str(src, 'name', { label: 'Nombre', min: 2, max: 90 }),
    email: c.email(src),
    subject: c.str(src, 'subject', { label: 'Motivo', max: 80 }),
    message: c.str(src, 'message', { label: 'Mensaje', min: 10, max: 2000 }),
  };
  c.done();
  return out;
}

export function parseAccount(src, { register = false } = {}) {
  const c = new Checker();
  const out = { email: c.email(src), password: typeof src?.password === 'string' ? src.password : '' };
  if (register) {
    out.name = c.str(src, 'name', { label: 'Nombre y apellido', min: 3, max: 90 });
    checkPassword(out.password, c);
  } else if (!out.password) c.fail('password', 'Ingresá tu contraseña.');
  c.done();
  return out;
}

function checkPassword(password, c, key = 'password') {
  if (password.length < 10) c.fail(key, 'Usá al menos 10 caracteres.');
  else if (password.length > 200) c.fail(key, 'La contraseña es demasiado larga.');
}
export function assertPassword(password, key = 'password') {
  const c = new Checker();
  checkPassword(typeof password === 'string' ? password : '', c, key);
  c.done();
}

/** Combina la configuración guardada con los cambios, validando cada campo. */
export function parseSettings(src, current) {
  const c = new Checker();
  const s = structuredClone(current);
  const texts = (group, limits) => {
    if (!src?.[group]) return;
    for (const [key, max] of Object.entries(limits)) {
      if (src[group][key] === undefined) continue;
      const v = text(src[group][key]);
      if (v.length > max) c.fail(`${group}.${key}`, `Hasta ${max} caracteres.`);
      s[group][key] = v;
    }
  };
  texts('brand', { name: 24, tagline: 60 });
  if (src?.brand?.logoUrl !== undefined) {
    s.brand.logoUrl = text(src.brand.logoUrl);
    if (s.brand.logoUrl && !isSafeImage(s.brand.logoUrl)) c.fail('brand.logoUrl', 'El logo no es válido.');
  }
  if (!s.brand.name) c.fail('brand.name', 'La marca necesita un nombre.');
  for (const key of Object.keys(s.colors)) {
    const v = src?.colors?.[key];
    if (v === undefined) continue;
    if (!/^#[0-9a-f]{6}$/i.test(v)) c.fail(`colors.${key}`, 'Usá un color con formato #RRGGBB.');
    s.colors[key] = v;
  }
  texts('contact', { email: 160, phone: 40, address: 160, hours: 120, whatsapp: 30 });
  if (s.contact.email && !isEmail(s.contact.email)) c.fail('contact.email', 'Ingresá un correo válido.');
  s.contact.whatsapp = s.contact.whatsapp.replace(/\D/g, '');
  if (s.contact.whatsapp && !/^\d{10,15}$/.test(s.contact.whatsapp)) c.fail('contact.whatsapp', 'Con código de país, por ejemplo 5491123456789.');
  texts('social', { instagram: 200, facebook: 200, tiktok: 200 });
  for (const [k, v] of Object.entries(s.social)) if (v && !/^https:\/\/[^\s"'<>]+$/.test(v)) c.fail(`social.${k}`, 'Tiene que empezar con https://');
  texts('texts', { announcement: 120, heroTitle: 80, heroSubtitle: 200, heroButton: 30, promoTitle: 80, promoText: 200, aboutTitle: 80, aboutText: 2500, wholesaleText: 800 });
  if (src?.firstPurchase) {
    s.firstPurchase = {
      active: src.firstPurchase.active === true,
      percent: c.int(src.firstPurchase, 'percent', { label: 'Descuento', min: 1, max: 90 }),
    };
  }
  if (src?.shipping) {
    s.shipping.freeFrom = c.int(src.shipping, 'freeFrom', { label: 'Envío gratis desde', min: 0, max: 100000000 });
    s.shipping.zones = s.shipping.zones.map((zone) => {
      const next = src.shipping.zones?.find((z) => z.id === zone.id);
      if (!next) return zone;
      return { ...zone, cost: c.int(next, 'cost', { label: `Costo ${zone.name}`, min: 0, max: 10000000 }), days: text(next.days).slice(0, 60) || zone.days };
    });
  }
  c.done();
  return s;
}
