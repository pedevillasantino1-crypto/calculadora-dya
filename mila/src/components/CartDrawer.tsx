import { useNavigate, Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { colorName, money } from '../lib/shared';
import type { ColorId } from '../lib/types';
import { useCart } from '../state/Cart';
import { useStore } from '../state/Store';
import { Dialog, Photo, Qty } from './ui';
import { Summary } from './Summary';
import { WhatsAppIcon } from './WhatsApp';
import { cartMessage, waLink } from './whatsapp';

export function CartDrawer() {
  const cart = useCart();
  const { settings, products } = useStore();
  const nav = useNavigate();
  const { quote: q } = cart;
  const close = () => cart.setOpen(false);
  const { freeFrom } = settings.shipping;
  const missing = freeFrom - (q.merchandise ?? 0);
  return (
    <Dialog open={cart.open} onClose={close} title={`Tu carrito${cart.count ? ` (${cart.count})` : ''}`} className="drawer">
      {q.items.length === 0 ? (
        <div className="empty">
          <p>Todavía no elegiste ninguna cartera.</p>
          <Link className="btn" to="/carteras" onClick={close}>Ver colección</Link>
        </div>
      ) : (
        <>
          {freeFrom > 0 && (
            <div className="free">
              <p>{missing > 0 ? <>Te faltan <strong>{money(missing)}</strong> para el envío gratis</> : <strong>Tenés envío gratis</strong>}</p>
              <span><i style={{ width: `${Math.min(100, ((q.merchandise ?? 0) / freeFrom) * 100)}%` }} /></span>
            </div>
          )}
          <ul className="lines">
            {q.items.map((i) => {
              const p = products.find((x) => x.id === i.productId)!;
              return (
                <li key={i.productId + i.color}>
                  <Link to={`/producto/${i.productId}?color=${i.color}`} onClick={close}><Photo url={i.image} alt="" sizes="96px" /></Link>
                  <div>
                    <h3>{i.name}</h3>
                    <label className="line-color">Color{' '}
                      <select value={i.color} onChange={(e) => {
                        const next = e.target.value as ColorId;
                        if (cart.add(p, next, i.qty)) cart.setQty(i.productId, i.color, 0);
                      }}>
                        {p.variants.map((v) => <option key={v.color} value={v.color} disabled={!v.stock}>{colorName(v.color)}</option>)}
                      </select>
                    </label>
                    {i.kind && <p className="line-off">{i.kind === 'promo' ? `${i.promoName}: ${i.percent}% off` : `Primera compra: ${i.percent}% off`}</p>}
                    <div className="line-foot">
                      <Qty label={`${i.name} ${colorName(i.color)}`} value={i.qty} max={cart.maxFor(i.productId, i.color)} onChange={(n) => cart.setQty(i.productId, i.color, n)} />
                      <p className="price">{i.total < i.list && <s>{money(i.list)}</s>} <strong>{money(i.total)}</strong></p>
                    </div>
                  </div>
                  <button className="icon trash" aria-label={`Eliminar ${i.name} ${colorName(i.color)}`} onClick={() => cart.setQty(i.productId, i.color, 0)}><Trash2 size={18} /></button>
                </li>
              );
            })}
          </ul>
          <footer>
            <Summary q={q} showShipping={false} />
            <button className="btn wide" onClick={() => { close(); nav('/checkout'); }}>Iniciar compra</button>
            <a className="btn ghost wide" href={waLink(settings, cartMessage(q))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Consultar por WhatsApp</a>
          </footer>
        </>
      )}
    </Dialog>
  );
}
