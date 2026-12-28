import { money } from '../lib/shared';
import type { Quote } from '../lib/types';

/** Desglose único de importes: carrito, checkout, pedido y panel muestran lo mismo. */
export function Summary({ q, showShipping = true }: { q: Quote; showShipping?: boolean }) {
  return (
    <dl className="summary">
      <div><dt>{q.discount ? 'Precio original' : 'Subtotal'}</dt><dd>{money(q.subtotal)}</dd></div>
      {q.promoSaving > 0 && <div className="save"><dt>Descuento por promociones</dt><dd>−{money(q.promoSaving)}</dd></div>}
      {q.firstSaving > 0 && <div className="save"><dt>{q.firstPercent}% primera compra</dt><dd>−{money(q.firstSaving)}</dd></div>}
      {showShipping && <div><dt>Envío{q.zoneName ? ` a ${q.zoneName}` : ''}</dt><dd>{q.shippingCost === null ? 'Se calcula al elegir provincia' : q.shippingCost === 0 ? 'Gratis' : money(q.shippingCost)}</dd></div>}
      <div className="total"><dt>Total{!showShipping && <small> sin envío</small>}</dt><dd>{money(q.total)}</dd></div>
      {q.discount > 0 && <div className="saved"><dt>Ahorrás</dt><dd>{money(q.discount)}</dd></div>}
    </dl>
  );
}
