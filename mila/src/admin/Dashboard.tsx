import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { colorName, fmtDate, isDemo, money } from '../lib/shared';
import type { Dashboard as Data } from '../lib/types';
import { Photo } from '../components/ui';
import { Confirm, Head, PayChip, State, StatusChip, useAction, useResource, type ConfirmState } from './common';
import { Bars, SalesChart } from './charts';

export default function Dashboard() {
  const { data: d, error, reload } = useResource<Data>('/admin/dashboard');
  const [table, setTable] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const run = useAction();
  if (!d) return <><Head title="Dashboard" /><State error={error} reload={reload} /></>;
  const month = d.days.reduce((n, x) => n + x.total, 0);
  return (
    <>
      <Head title="Dashboard">
        {!isDemo && <button className="btn ghost small" onClick={() => run(() => api('POST', '/admin/backup'), 'Copia de seguridad creada en el servidor.')}>Hacer copia de seguridad</button>}
      </Head>
      {d.hasDemoOrders && <p className="a-banner">Hay pedidos de ejemplo cargados para mostrar el panel en uso. <button className="link" onClick={() => setConfirm({ title: 'Borrar los pedidos de ejemplo', text: 'Se eliminan los pedidos y clientes ficticios. Los productos, las promociones y tus pedidos de prueba quedan como están.', action: 'Borrar ejemplos', run: () => run(() => api('DELETE', '/admin/demo-orders'), 'Pedidos de ejemplo eliminados.').then(reload) })}>Borrarlos</button></p>}
      <ul className="stats">
        <li className="main"><span>Ventas totales</span><strong>{money(d.sales.total)}</strong><small>{money(d.sales.accredited)} acreditado por Mercado Pago, {money(d.sales.simulated)} simulado</small></li>
        <li><span>Pedidos</span><strong>{d.orders.total}</strong><small>{d.orders.open} por despachar</small></li>
        <li><span>Productos disponibles</span><strong>{d.products.available}</strong><small>{d.products.units} unidades en stock</small></li>
        <li><span>Compra promedio</span><strong>{money(d.averageTicket)}</strong><small>{d.customers} clientes</small></li>
      </ul>
      <section className="a-card">
        <div className="a-card-head"><div><h2>Ventas por día</h2><p>{money(month)} en los últimos 30 días</p></div><button className="link" onClick={() => setTable(!table)}>{table ? 'Ver gráfico' : 'Ver tabla'}</button></div>
        {table ? <div className="a-scroll short"><table><thead><tr><th>Día</th><th>Pedidos</th><th className="n">Ventas</th></tr></thead><tbody>{[...d.days].reverse().map((x) => <tr key={x.day}><td>{fmtDate(`${x.day}T12:00:00Z`)}</td><td>{x.orders}</td><td className="n">{money(x.total)}</td></tr>)}</tbody></table></div> : <SalesChart days={d.days} />}
      </section>
      <div className="a-two">
        <section className="a-card"><h2>Más vendidos, en unidades</h2>
          {d.top.length ? <Bars rows={d.top.map((t) => ({ id: t.id, label: t.name, value: t.units, title: `${t.name}: ${t.units} unidades, ${money(t.revenue)}`, image: <Photo url={t.image} alt="" sizes="44px" /> }))} /> : <p className="muted">Todavía no hay ventas.</p>}</section>
        <section className="a-card"><h2>Pedidos por estado</h2><Bars rows={d.byStatus.map((s) => ({ id: s.id, label: s.name, value: s.count }))} /></section>
      </div>
      <div className="a-two wide-left">
        <section className="a-card"><div className="a-card-head"><h2>Últimos pedidos</h2><Link className="link" to="/admin/pedidos">Ver todos</Link></div>
          <ul className="a-rows">{d.recent.map((o) => <li key={o.id}><Link to={`/admin/pedidos?ver=${o.id}`}><span><strong>{o.buyer.name}</strong><small>{o.code}, {fmtDate(o.createdAt, { day: 'numeric', month: 'short' })}</small></span><span className="pills"><StatusChip s={o.status} /><PayChip s={o.paymentStatus} /></span><b>{money(o.total)}</b></Link></li>)}</ul>
          {!d.recent.length && <p className="muted">Todavía no hay pedidos.</p>}</section>
        <section className="a-card"><h2>Para revisar</h2>
          <ul className="a-rows">
            <li><Link to="/admin/mensajes"><span>Mensajes sin leer</span><b>{d.unreadMessages}</b></Link></li>
            <li><Link to="/admin/pedidos?estado=pendiente"><span>Pedidos pendientes</span><b>{d.byStatus.find((s) => s.id === 'pendiente')?.count}</b></Link></li>
            {d.lowStock.slice(0, 5).map((s) => <li key={s.id + s.color}><Link to={`/admin/productos?editar=${s.id}`}><span>{s.name}, {colorName(s.color).toLowerCase()}<small>Poco stock</small></span><b className={s.stock ? '' : 'err'}>{s.stock}</b></Link></li>)}
          </ul></section>
      </div>
      <Confirm state={confirm} close={() => setConfirm(null)} />
    </>
  );
}
