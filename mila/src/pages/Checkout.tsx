import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError, storage } from '../lib/api';
import { colorName, money, PROVINCES } from '../lib/shared';
import type { Buyer, Order, Quote } from '../lib/types';
import { useAccount } from '../state/Account';
import { useCart } from '../state/Cart';
import { useStore } from '../state/Store';
import { Summary } from '../components/Summary';
import { Crumbs, DemoNote, Field, Photo } from '../components/ui';

const EMPTY: Buyer = { name: '', email: '', phone: '', address: '', city: '', province: '', zip: '', notes: '' };

/** Lleva a la pantalla de pago que corresponda según la configuración del servidor. */
export async function goToPayment(order: Order, nav: (to: string) => void) {
  const r = await api<{ mode: string; url?: string }>('POST', `/orders/${order.code}/pay`, { token: order.token });
  if (r.mode === 'mercadopago' && r.url) window.location.assign(r.url);
  else nav(`/pago-demo/${order.code}?token=${order.token}`);
}

export default function Checkout() {
  const cart = useCart();
  const { settings, refresh } = useStore();
  const { account } = useAccount();
  const nav = useNavigate();
  const [buyer, setBuyer] = useState<Buyer>(() => ({ ...EMPTY, ...storage.get<Partial<Buyer>>('mila-datos', {}) }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Quote | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const items = cart.quote.items.map(({ productId, color, qty }) => ({ productId, color, qty }));
  const itemsKey = JSON.stringify(items);

  useEffect(() => {
    if (account) setBuyer((b) => ({ ...b, name: b.name || account.name, email: b.email || account.email }));
  }, [account]);

  // El servidor confirma el importe: verifica la primera compra por correo y suma el envío.
  const emailReady = /^\S+@\S+\.\S{2,}$/.test(buyer.email.trim()) ? buyer.email.trim() : '';
  useEffect(() => {
    if (!items.length) return;
    let alive = true;
    const t = setTimeout(async () => {
      try { const q = await api<Quote>('POST', '/quote', { items, email: emailReady, province: buyer.province }); if (alive) { setQuote(q); setNotice(''); } }
      catch (e) { if (alive) { setNotice((e as Error).message); if ((e as ApiError).status === 409) refresh(); } }
    }, 350);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, emailReady, buyer.province]);

  if (!items.length && !busy) return <div className="wrap page empty tall"><h1>Tu carrito está vacío</h1><p>Elegí una cartera para empezar la compra.</p><Link className="btn" to="/carteras">Ver colección</Link></div>;

  const q = quote ?? cart.quote;
  const lostFirst = quote && emailReady && settings.firstPurchase.active && quote.firstPercent === 0;
  const bind = (key: keyof Buyer) => ({
    id: `c-${key}`, name: key, value: buyer[key], error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setBuyer({ ...buyer, [key]: e.target.value }); setErrors(({ [key]: _, ...rest }) => rest); },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || busy) return;
    setBusy(true); setNotice('');
    try {
      const order = await api<Order>('POST', '/orders', { items, buyer, expectedTotal: quote.shippingCost === null ? undefined : quote.total });
      storage.set('mila-datos', { ...buyer, notes: '' });
      cart.markBought(); cart.clear(); refresh();
      try { await goToPayment(order, (to) => nav(to, { replace: true })); }
      catch { nav(`/pedido/${order.code}?token=${order.token}`, { replace: true }); }
    } catch (err) {
      const x = err as ApiError;
      setErrors(x.fields ?? {}); setNotice(x.message);
      if (x.data?.quote) setQuote(x.data.quote);
      if (x.data?.unavailable) refresh();
      setBusy(false);
      setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    }
  }

  return (
    <div className="wrap page">
      <Crumbs><Link to="/">Inicio</Link> / <Link to="/carteras">Carteras</Link> / Finalizar compra</Crumbs>
      <h1>Finalizar compra</h1>
      <form className="checkout" onSubmit={submit} noValidate ref={formRef}>
        <div>
          <fieldset><legend>Tus datos</legend>
            <Field label="Nombre y apellido" autoComplete="name" {...bind('name')} />
            <div className="two">
              <Field label="Correo electrónico" type="email" autoComplete="email" inputMode="email" {...bind('email')} />
              <Field label="Teléfono" type="tel" autoComplete="tel" placeholder="11 2345 6789" {...bind('phone')} />
            </div>
          </fieldset>
          <fieldset><legend>Entrega</legend>
            <Field label="Dirección" autoComplete="street-address" placeholder="Calle, número, piso y departamento" {...bind('address')} />
            <Field label="Localidad" autoComplete="address-level2" {...bind('city')} />
            <div className="two">
              <Field label="Provincia" id="c-province" error={errors.province}>
                <select id="c-province" autoComplete="address-level1" aria-invalid={!!errors.province} value={buyer.province} onChange={(e) => { setBuyer({ ...buyer, province: e.target.value }); setErrors(({ province: _, ...r }) => r); }}>
                  <option value="">Elegí una</option>{PROVINCES.map((p) => <option key={p.name}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Código postal" autoComplete="postal-code" maxLength={8} {...bind('zip')} />
            </div>
            <Field label="Indicaciones para la entrega (opcional)" maxLength={300} {...bind('notes')} />
          </fieldset>
          <fieldset><legend>Pago</legend>
            <div className="pay-option"><strong>Mercado Pago</strong><p>{settings.paymentsMode === 'mercadopago' ? 'Vas a completar el pago en el sitio de Mercado Pago.' : 'Modo demostración: vas a ver una pantalla de prueba. No se pide ninguna tarjeta y no se cobra nada.'}</p></div>
          </fieldset>
        </div>
        <aside className="order-box">
          <h2>Tu pedido</h2>
          <ul>{q.items.map((i) => (
            <li key={i.productId + i.color}><Photo url={i.image} alt="" sizes="64px" /><span>{i.name}<small>{colorName(i.color)} × {i.qty}</small></span><span className="price">{i.total < i.list && <s>{money(i.list)}</s>}<strong>{money(i.total)}</strong></span></li>
          ))}</ul>
          <Summary q={q} />
          {lostFirst && <p className="hint">Ese correo ya tiene una compra, por eso no se aplica el descuento de primera compra.</p>}
          {notice && <p className="err" role="alert">{notice}</p>}
          <button className="btn wide" disabled={busy || !quote}>{busy ? 'Creando el pedido…' : 'Confirmar e ir a pagar'}</button>
          {settings.paymentsMode !== 'mercadopago' && <DemoNote>Compra de demostración: no se envía ningún producto.</DemoNote>}
        </aside>
      </form>
    </div>
  );
}
