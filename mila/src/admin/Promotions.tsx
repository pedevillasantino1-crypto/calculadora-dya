import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { fmtDate, money } from '../lib/shared';
import type { Product, Promotion, Settings } from '../lib/types';
import { Dialog, Field, Photo } from '../components/ui';
import { Confirm, Head, State, Toggle, useAction, useResource, type ConfirmState } from './common';

export default function Promotions() {
  const promos = useResource<Promotion[]>('/admin/promotions');
  const products = useResource<Product[]>('/admin/products');
  const settings = useResource<Settings>('/admin/settings');
  const [editing, setEditing] = useState<Promotion | 'new' | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const run = useAction();
  const reload = () => { promos.reload(); products.reload(); };
  if (!promos.data || !products.data || !settings.data) return <><Head title="Promociones" /><State error={promos.error || products.error || settings.error} reload={() => { reload(); settings.reload(); }} /></>;
  const nameOfProduct = (id: string) => products.data!.find((p) => p.id === id)?.name ?? id;
  const now = Date.now();
  const when = (p: Promotion) => p.startsAt && Date.parse(p.startsAt) > now ? `Empieza el ${fmtDate(p.startsAt)}` : p.endsAt && Date.parse(p.endsAt) < now ? `Terminó el ${fmtDate(p.endsAt)}` : p.endsAt ? `Hasta el ${fmtDate(p.endsAt)}` : 'Sin fecha de fin';
  return (
    <>
      <Head title="Promociones"><button className="btn small" onClick={() => setEditing('new')}><Plus size={18} aria-hidden /> Crear promoción</button></Head>
      <FirstPurchase s={settings.data} save={(firstPurchase) => run(() => api('PUT', '/admin/settings', { firstPurchase }), 'Descuento de primera compra actualizado.').then((e) => { settings.reload(); return e; })} />
      <p className="a-note">Los descuentos no se suman. Cada cartera recibe uno solo: el mayor entre su promoción y el de primera compra.</p>
      <ul className="a-promos">{promos.data.map((p) => (
        <li key={p.id} className={`a-card ${p.active ? '' : 'off'}`}>
          <b>{p.percent}%</b>
          <div><h2>{p.name}</h2><p>{p.productIds.map(nameOfProduct).join(', ') || 'Sin productos'}</p><small>{p.active ? when(p) : 'Desactivada'}</small></div>
          <Toggle on={p.active} label={`Promoción ${p.name} activa`} onChange={(active) => run(() => api('PATCH', `/admin/promotions/${p.id}`, { active }), active ? `${p.name} está activa.` : `${p.name} está desactivada.`).then(reload)} />
          <button className="icon" aria-label={`Editar ${p.name}`} onClick={() => setEditing(p)}><Pencil size={18} /></button>
          <button className="icon" aria-label={`Eliminar ${p.name}`} onClick={() => setConfirm({ title: `Eliminar ${p.name}`, text: 'Los productos vuelven a su precio de lista.', action: 'Eliminar', run: () => run(() => api('DELETE', `/admin/promotions/${p.id}`), 'Promoción eliminada.').then(reload) })}><Trash2 size={18} /></button>
        </li>
      ))}</ul>
      {!promos.data.length && <div className="a-card a-empty"><p>No hay promociones creadas.</p></div>}
      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Crear promoción' : 'Editar promoción'} className="drawer big">
        {editing && <PromoForm initial={editing === 'new' ? null : editing} products={products.data} onSave={async (d) => {
          const e = await run(() => api(editing === 'new' ? 'POST' : 'PUT', `/admin/promotions${editing === 'new' ? '' : `/${editing.id}`}`, d), 'Promoción guardada.');
          if (!e) { setEditing(null); reload(); }
          return e?.fields ?? {};
        }} />}
      </Dialog>
      <Confirm state={confirm} close={() => setConfirm(null)} />
    </>
  );
}

function FirstPurchase({ s, save }: { s: Settings; save: (v: Settings['firstPurchase']) => Promise<unknown> }) {
  const [percent, setPercent] = useState(String(s.firstPurchase.percent));
  useEffect(() => setPercent(String(s.firstPurchase.percent)), [s.firstPurchase.percent]);
  return (
    <form className="a-card a-first" onSubmit={(e) => { e.preventDefault(); save({ active: s.firstPurchase.active, percent: Number(percent) }); }}>
      <div><h2>Descuento de primera compra</h2><p>Se aplica solo, sin código, al primer pedido de cada correo.</p></div>
      <div className="pct"><input type="number" min={1} max={90} aria-label="Porcentaje de descuento de primera compra" value={percent} onChange={(e) => setPercent(e.target.value)} />%</div>
      <button className="btn small" disabled={percent === String(s.firstPurchase.percent)}>Guardar</button>
      <Toggle on={s.firstPurchase.active} label="Descuento de primera compra activo" onChange={(active) => save({ active, percent: s.firstPurchase.percent })} />
    </form>
  );
}

// Los días se interpretan en horario argentino.
const toDay = (iso: string | null) => iso ? new Date(Date.parse(iso) - 3 * 36e5).toISOString().slice(0, 10) : '';
function PromoForm({ initial, products, onSave }: { initial: Promotion | null; products: Product[]; onSave: (d: object) => Promise<Record<string, string>> }) {
  const [d, setD] = useState({ name: initial?.name ?? '', percent: String(initial?.percent ?? 15), active: initial?.active ?? true, from: toDay(initial?.startsAt ?? null), to: toDay(initial?.endsAt ?? null), ids: initial?.productIds ?? [] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pct = Math.min(90, Math.max(0, Number(d.percent) || 0));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors(await onSave({ name: d.name, percent: Number(d.percent), active: d.active, productIds: d.ids, startsAt: d.from ? `${d.from}T00:00:00-03:00` : null, endsAt: d.to ? `${d.to}T23:59:59-03:00` : null }));
  };
  return (
    <form className="a-form" onSubmit={submit} noValidate>
      <Field label="Nombre" id="r-name" value={d.name} error={errors.name} maxLength={60} onChange={(e) => setD({ ...d, name: e.target.value })} />
      <Field label="Descuento (%)" id="r-pct" type="number" min={1} max={90} value={d.percent} error={errors.percent} onChange={(e) => setD({ ...d, percent: e.target.value })} />
      <div className="two">
        <Field label="Desde (opcional)" id="r-from" type="date" value={d.from} error={errors.startsAt} onChange={(e) => setD({ ...d, from: e.target.value })} />
        <Field label="Hasta (opcional)" id="r-to" type="date" value={d.to} error={errors.endsAt} onChange={(e) => setD({ ...d, to: e.target.value })} />
      </div>
      <fieldset><legend>Productos en promoción ({d.ids.length})</legend>
        {errors.productIds && <p className="err" role="alert">{errors.productIds}</p>}
        <ul className="a-pick">{products.map((p) => (
          <li key={p.id}><label className="check"><input type="checkbox" checked={d.ids.includes(p.id)} onChange={(e) => setD({ ...d, ids: e.target.checked ? [...d.ids, p.id] : d.ids.filter((x) => x !== p.id) })} />
            <Photo url={p.variants[0].image} alt="" sizes="44px" /><span>{p.name}</span><small>{money(p.price)}{d.ids.includes(p.id) && ` → ${money(Math.round(p.price * (100 - pct) / 100))}`}</small></label></li>
        ))}</ul></fieldset>
      <label className="check"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />Activa</label>
      <div className="a-save"><button className="btn">Guardar promoción</button></div>
    </form>
  );
}
