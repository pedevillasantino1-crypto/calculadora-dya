// Única fuente de verdad para precios y descuentos: la usan el carrito (para
// actualizarse al instante) y el servidor (para calcular el importe definitivo).
//
// REGLA: los descuentos NO se acumulan. A cada producto se le aplica uno solo,
// el mayor entre su promoción vigente y el descuento de primera compra.

export function isPromoLive(promo, now = Date.now()) {
  if (!promo.active) return false;
  if (promo.startsAt && now < Date.parse(promo.startsAt)) return false;
  if (promo.endsAt && now > Date.parse(promo.endsAt)) return false;
  return true;
}

/** La mejor promoción vigente para un producto, o null. */
export function bestPromo(productId, promotions, now = Date.now()) {
  let best = null;
  for (const promo of promotions) {
    if (!promo.productIds.includes(productId) || !isPromoLive(promo, now)) continue;
    if (!best || promo.percent > best.percent) best = promo;
  }
  return best;
}

/** Precio con descuento, en pesos enteros. */
export const discounted = (price, percent) => Math.round((price * (100 - percent)) / 100);

export function zoneFor(province, provinces, shipping) {
  const zoneId = provinces.find((p) => p.name === province)?.zone;
  return shipping.zones.find((z) => z.id === zoneId) ?? null;
}

/**
 * @param lines        [{ productId, color, qty, price }] con precio de lista
 * @param promotions   promociones (vigentes o no)
 * @param firstPurchase { active, percent }
 * @param isFirst      si a esta persona le corresponde el beneficio
 * @param zone         zona de envío { cost } o null si todavía no se conoce
 */
export function computeQuote({ lines, promotions, firstPurchase, isFirst, shipping, zone = null, now = Date.now() }) {
  const firstPct = firstPurchase.active && isFirst ? firstPurchase.percent : 0;
  let subtotal = 0;
  let promoSaving = 0;
  let firstSaving = 0;

  const items = lines.map((line) => {
    const promo = bestPromo(line.productId, promotions, now);
    const promoPct = promo?.percent ?? 0;
    const kind = promoPct === 0 && firstPct === 0 ? null : promoPct >= firstPct ? 'promo' : 'first';
    const percent = Math.max(promoPct, firstPct);
    const unit = discounted(line.price, percent);
    const list = line.price * line.qty;
    const total = unit * line.qty;
    subtotal += list;
    if (kind === 'promo') promoSaving += list - total;
    if (kind === 'first') firstSaving += list - total;
    return { ...line, unit, list, total, percent, kind, promoName: kind === 'promo' ? promo.name : null };
  });

  const discount = promoSaving + firstSaving;
  const merchandise = subtotal - discount;
  const freeShipping = items.length > 0 && shipping.freeFrom > 0 && merchandise >= shipping.freeFrom;
  const shippingCost = zone ? (freeShipping ? 0 : zone.cost) : null;
  return {
    items, subtotal, promoSaving, firstSaving, discount, merchandise,
    firstPercent: firstPct, freeShipping, shippingCost,
    total: merchandise + (shippingCost ?? 0),
  };
}

const ars = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
export const money = (n) => `$${ars.format(n)}`;
