import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fold } from '../lib/filter';
import { colorName, fmtDate, money } from '../lib/shared';
import type { Customer } from '../lib/types';
import { Dialog } from '../components/ui';
import { Head, State, StatusChip, useResource } from './common';

export default function Customers() {
  const { data, error, reload } = useResource<Customer[]>('/admin/customers');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Customer | null>(null);
  const list = data?.filter((c) => fold(c.name).includes(fold(q)) || c.email.includes(q.trim().toLowerCase()));
  return (
    <>
      <Head title="Clientes" />
      <div className="a-filters"><input type="search" aria-label="Buscar cliente" placeholder="Nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!list ? <State error={error} reload={reload} /> : !list.length ? <div className="a-card a-empty"><p>{q ? 'Nadie coincide con esa búsqueda.' : 'Los clientes aparecen acá cuando hacen su primer pedido.'}</p></div> : (
        <div className="a-card flush"><table className="a-table">
          <thead><tr><th>Cliente</th><th>Ubicación</th><th className="n">Pedidos</th><th className="n">Total comprado</th><th>Último pedido</th><th><span className="sr">Acciones</span></th></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c.id}>
              <td data-l="Cliente"><strong>{c.name}</strong><small className="block">{c.email}</small></td><td data-l="Ubicación">{[c.city, c.province].filter(Boolean).join(', ') || 'Sin datos'}</td>
              <td data-l="Pedidos" className="n">{c.orderCount}</td><td data-l="Total" className="n">{money(c.spent)}</td><td data-l="Último pedido">{c.lastOrderAt ? fmtDate(c.lastOrderAt) : 'Ninguno'}</td>
              <td className="a-act"><button className="btn ghost small" onClick={() => setOpen(c)}>Ver<span className="sr"> {c.name}</span></button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} className="drawer big">
        {open && <div className="a-form">
          <p>{open.email}<br />{open.phone}<br />{[open.city, open.province].filter(Boolean).join(', ')}</p>
          <p className="muted">Cliente desde el {fmtDate(open.createdAt)}. {open.registered ? 'Tiene cuenta en la tienda.' : 'Compró sin crear una cuenta.'}</p>
          <dl className="summary"><div><dt>Pedidos</dt><dd>{open.orderCount}</dd></div><div className="total"><dt>Total comprado</dt><dd>{money(open.spent)}</dd></div></dl>
          <section><h3>Historial de pedidos</h3><ul className="a-rows">{open.orders.map((o) => <li key={o.id}><Link to={`/admin/pedidos?ver=${o.id}`}><span><strong>{o.code}</strong><small>{fmtDate(o.createdAt)}: {o.items.map((i) => `${i.name} ${colorName(i.color).toLowerCase()} × ${i.qty}`).join(', ')}</small></span><StatusChip s={o.status} /><b>{money(o.total)}</b></Link></li>)}</ul>{!open.orders.length && <p className="muted">Todavía no compró.</p>}</section>
        </div>}
      </Dialog>
    </>
  );
}
