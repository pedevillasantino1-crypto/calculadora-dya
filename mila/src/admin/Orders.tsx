import { useState } from 'react';
import { useFilterParams } from '../state/useFilterParams';
import { api } from '../lib/api';
import { fold } from '../lib/filter';
import { colorName, fmtDate, money, nameOf, ORDER_STATUSES } from '../lib/shared';
import type { AdminOrder, OrderStatus } from '../lib/types';
import { Summary } from '../components/Summary';
import { Dialog, Photo } from '../components/ui';
import { Confirm, Head, PayChip, State, StatusChip, useAction, useResource, type ConfirmState } from './common';

export default function Orders() {
  const { data, error, reload } = useResource<AdminOrder[]>('/admin/orders');
  const [params, setParams] = useFilterParams();
  const [q, setQ] = useState('');
  const status = params.get('estado') ?? '';
  const open = data?.find((o) => o.id === params.get('ver'));
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n); };
  const list = data?.filter((o) => (!status || o.status === status) && (fold(o.buyer.name).includes(fold(q)) || o.code.toLowerCase().includes(q.trim().toLowerCase()) || o.buyer.email.includes(q.trim().toLowerCase())));
  return (
    <>
      <Head title="Pedidos" />
      <div className="a-filters">
        <input type="search" aria-label="Buscar pedido" placeholder="Número, nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Estado" value={status} onChange={(e) => set('estado', e.target.value)}><option value="">Todos los estados</option>{ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      {!list ? <State error={error} reload={reload} /> : !list.length ? <div className="a-card a-empty"><p>No hay pedidos con ese filtro.</p></div> : (
        <div className="a-card flush"><table className="a-table">
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Pago</th><th className="n">Total</th><th><span className="sr">Acciones</span></th></tr></thead>
          <tbody>{list.map((o) => (
            <tr key={o.id}>
              <td data-l="Pedido"><strong>{o.code}</strong><small className="block">{fmtDate(o.createdAt)}{o.isDemo && ', ejemplo'}</small></td>
              <td data-l="Cliente">{o.buyer.name}<small className="block">{o.buyer.city}, {o.buyer.province}</small></td>
              <td data-l="Estado"><StatusChip s={o.status} /></td><td data-l="Pago"><PayChip s={o.paymentStatus} /></td>
              <td data-l="Total" className="n">{money(o.total)}</td>
              <td className="a-act"><button className="btn ghost small" onClick={() => set('ver', o.id)}>Ver<span className="sr"> {o.code}</span></button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Dialog open={!!open} onClose={() => set('ver', '')} title={open?.code ?? ''} className="drawer big">{open && <OrderDetail o={open} reload={reload} />}</Dialog>
    </>
  );
}

export function OrderDetail({ o, reload }: { o: AdminOrder; reload: () => void }) {
  const run = useAction();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const change = (status: OrderStatus) => run(() => api('PATCH', `/admin/orders/${o.id}`, { status }), `${o.code} pasó a ${nameOf(ORDER_STATUSES, status).toLowerCase()}.`).then(reload);
  const ask = (status: OrderStatus) => {
    if (status === o.status) return;
    if (status === 'cancelado') return setConfirm({ title: 'Cancelar el pedido', text: 'Las carteras vuelven al stock y el pedido no se puede reabrir.', action: 'Cancelar pedido', run: () => change(status) });
    if (['preparando', 'enviado', 'entregado'].includes(status) && o.paymentStatus !== 'acreditado') return setConfirm({ title: 'El pago no está acreditado', text: 'Mercado Pago no confirmó este pago. Podés avanzar igual, pero el pedido va a seguir figurando sin cobrar.', action: 'Avanzar igual', run: () => change(status) });
    change(status);
  };
  return (
    <div className="a-form">
      <div className="pills"><StatusChip s={o.status} /><PayChip s={o.paymentStatus} /></div>
      <div className="field"><label htmlFor="o-status">Estado del pedido</label>
        <select id="o-status" value={o.status} disabled={o.status === 'cancelado'} onChange={(e) => ask(e.target.value as OrderStatus)}>
          {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id} disabled={s.id === 'pagado' && o.paymentStatus !== 'acreditado'}>{s.name}{s.id === 'pagado' && o.paymentStatus !== 'acreditado' ? ' (lo confirma Mercado Pago)' : ''}</option>)}
        </select>
        <p className="hint">El pago lo confirma Mercado Pago: no se puede acreditar a mano.{o.paymentId && ` Operación ${o.paymentId}.`}</p></div>
      <section><h3>Productos</h3><ul className="a-items">{o.items.map((i) => <li key={i.productId + i.color}><Photo url={i.image} alt="" sizes="52px" /><span>{i.name}<small>{colorName(i.color)} × {i.qty}{i.percent > 0 && `, ${i.kind === 'first' ? 'primera compra' : i.promoName} ${i.percent}%`}</small></span><b>{money(i.total)}</b></li>)}</ul><Summary q={o} /></section>
      <section><h3>Comprador</h3><p>{o.buyer.name}<br />{o.buyer.email}<br />{o.buyer.phone}</p></section>
      <section><h3>Entrega</h3><p>{o.buyer.address}<br />{o.buyer.city}, {o.buyer.province} ({o.buyer.zip})</p>{o.buyer.notes && <p className="muted">{o.buyer.notes}</p>}</section>
      <p className="muted">Creado el {fmtDate(o.createdAt, { dateStyle: 'long', timeStyle: 'short' })}.</p>
      <Confirm state={confirm} close={() => setConfirm(null)} />
    </div>
  );
}
