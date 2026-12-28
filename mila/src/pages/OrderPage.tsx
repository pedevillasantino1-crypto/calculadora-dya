import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { colorName, fmtDate, money } from '../lib/shared';
import type { Order, OrderStatus, PaymentStatus } from '../lib/types';
import { useStore } from '../state/Store';
import { Summary } from '../components/Summary';
import { Field, Photo } from '../components/ui';
import { WhatsAppIcon } from '../components/WhatsApp';
import { waLink } from '../components/whatsapp';
import { goToPayment } from './Checkout';
import NotFound from './NotFound';

const PAY: Record<PaymentStatus, [string, string]> = {
  pendiente: ['Falta el pago', 'Recibimos tu pedido y te guardamos las carteras. El pago todavía no está confirmado.'],
  simulado: ['Pedido recibido', 'Elegiste un pago simulado. No se cobró nada y el pago no figura como acreditado.'],
  rechazado: ['El pago no se completó', 'No se cobró nada. Podés intentar de nuevo cuando quieras.'],
  acreditado: ['Pago acreditado', 'Mercado Pago confirmó tu pago. Ya estamos con tu pedido.'],
  reembolsado: ['Pago reembolsado', 'Mercado Pago registró la devolución de este pago.'],
};
const STEPS: [OrderStatus, string][] = [['pendiente', 'Recibido'], ['preparando', 'En preparación'], ['enviado', 'En camino'], ['entregado', 'Entregado']];

export function Progress({ status }: { status: OrderStatus }) {
  if (status === 'cancelado') return <p className="stock low">Este pedido fue cancelado.</p>;
  const at = Math.max(0, STEPS.findIndex(([s]) => s === (status === 'pagado' ? 'pendiente' : status)));
  return <ol className="steps">{STEPS.map(([s, label], i) => <li key={s} className={i <= at ? 'on' : ''} aria-current={i === at ? 'step' : undefined}>{label}</li>)}</ol>;
}

const Items = ({ o }: { o: Order }) => (
  <aside className="order-box"><ul>{o.items.map((i) => (
    <li key={i.productId + i.color}><Photo url={i.image} alt="" sizes="64px" /><span>{i.name}<small>{colorName(i.color)} × {i.qty}</small></span><span className="price">{i.total < i.list && <s>{money(i.list)}</s>}<strong>{money(i.total)}</strong></span></li>
  ))}</ul><Summary q={o} /></aside>
);

export default function OrderPage() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const token = params.get('token');
  const nav = useNavigate();
  const { settings } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [payError, setPayError] = useState('');
  // Al volver de Mercado Pago la confirmación puede tardar unos segundos en llegar.
  const returning = params.has('payment_id') || params.has('collection_id');
  useEffect(() => {
    let tries = 0; let timer = 0; let alive = true;
    const load = () => api<Order>('GET', `/orders/${code}?token=${token}`).then((o) => {
      if (!alive) return;
      setOrder(o);
      if (returning && o.paymentStatus === 'pendiente' && tries++ < 8) timer = window.setTimeout(load, 3000);
    }, (e) => { if (alive) setError(e.message); });
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [code, token, returning]);
  if (error) return <NotFound what={error} />;
  if (!order) return <div className="page wrap tall" aria-busy="true" />;
  const [title, text] = PAY[order.paymentStatus];
  const canPay = order.status === 'pendiente' && ['pendiente', 'rechazado'].includes(order.paymentStatus);
  return (
    <div className="wrap page">
      <div className="checkout">
        <div>
          <h1>{title}</h1>
          <p className="lead">{text}</p>
          <p>Tu número de pedido es <strong>{order.code}</strong>. Guardalo: con ese número y tu correo podés <Link to="/seguimiento">seguir el envío</Link>.</p>
          <Progress status={order.status} />
          {canPay && <button className="btn" onClick={() => goToPayment(order, nav).catch((e) => setPayError(e.message))}>{order.paymentStatus === 'rechazado' ? 'Intentar de nuevo' : 'Ir a pagar'}</button>}{' '}
          <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={waLink(settings, `¡Hola! Quiero consultar por mi pedido ${order.code}.`)}><WhatsAppIcon /> Consultar por WhatsApp</a>
          {payError && <p className="err" role="alert">{payError}</p>}
          <h2 className="mt">Entrega</h2>
          <p>{order.buyer.name}<br />{order.buyer.address}<br />{order.buyer.city}, {order.buyer.province} ({order.buyer.zip})<br />{order.buyer.phone}</p>
        </div>
        <Items o={order} />
      </div>
    </div>
  );
}

export function Track() {
  const [form, setForm] = useState({ code: '', email: '' });
  const [order, setOrder] = useState<(Order & { city: string }) | null>(null);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setOrder(null);
    try { setOrder(await api('POST', '/orders/track', form)); } catch (x) { setError((x as Error).message); }
  };
  return (
    <div className="wrap page">
      <h1>Seguí tu pedido</h1>
      <div className="checkout">
        <div>
          <form className="stack" onSubmit={submit}>
            <Field label="Número de pedido" id="t-code" required placeholder="MILA-ABC123" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <Field label="Correo con el que compraste" id="t-email" required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <button className="btn">Buscar pedido</button>
            {error && <p className="err" role="alert">{error}</p>}
          </form>
          {order && <div className="mt" role="status"><h2>{order.code}</h2><p>Hecho el {fmtDate(order.createdAt)}, con destino a {order.city}.</p><Progress status={order.status} /><p>Pago: {PAY[order.paymentStatus][0].toLowerCase()}{order.paymentStatus === 'simulado' && ' (pago simulado, sin cobro)'}.</p></div>}
        </div>
        {order && <Items o={order} />}
      </div>
    </div>
  );
}
