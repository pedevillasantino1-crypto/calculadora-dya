import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { money } from '../lib/shared';
import type { Order } from '../lib/types';
import NotFound from './NotFound';

const OPTIONS = [
  ['aprobado', 'Simular pago aprobado', 'El pedido queda marcado como simulado, nunca como cobrado.'],
  ['pendiente', 'Simular pago pendiente', 'Como cuando se paga en efectivo y falta la confirmación.'],
  ['rechazado', 'Simular pago rechazado', 'Vas a poder intentar de nuevo desde el pedido.'],
];

export default function PaymentDemo() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const token = params.get('token');
  const nav = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Order>('GET', `/orders/${code}?token=${token}`).then(setOrder, (e) => setError(e.message)); }, [code, token]);
  if (error && !order) return <NotFound what={error} />;
  if (!order) return <div className="page wrap tall" aria-busy="true" />;
  const choose = async (outcome: string) => {
    setBusy(true);
    try { await api('POST', `/orders/${code}/simulate-payment`, { token, outcome }); nav(`/pedido/${code}?token=${token}`, { replace: true }); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return (
    <div className="page wrap narrow">
      <section className="sandbox">
        <p className="ribbon">Entorno de prueba: no es Mercado Pago y no se cobra nada</p>
        <h1>{money(order.total)}</h1>
        <p>Pedido {order.code}. En la tienda real, acá se abre Mercado Pago Checkout Pro. Elegí qué respuesta querés probar:</p>
        {OPTIONS.map(([id, title, text]) => <button key={id} disabled={busy} onClick={() => choose(id)}><strong>{title}</strong><span>{text}</span></button>)}
        {error && <p className="err" role="alert">{error}</p>}
      </section>
    </div>
  );
}
