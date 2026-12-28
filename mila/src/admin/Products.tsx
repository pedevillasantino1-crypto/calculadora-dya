import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { fold } from '../lib/filter';
import { prepareImage } from '../lib/images';
import { CATEGORIES, COLORS, colorName, LOW_STOCK, money, nameOf } from '../lib/shared';
import type { ColorId, Product, Variant } from '../lib/types';
import { Dialog, Field, Photo } from '../components/ui';
import { useToast } from '../state/Toast';
import { Confirm, Head, State, Toggle, useAction, useResource, type ConfirmState } from './common';

interface Draft { name: string; category: string; price: string; description: string; details: string; isNew: boolean; isFeatured: boolean; active: boolean; extraImage: string; variants: { color: ColorId; stock: string; image: string }[] }
const NEW: Draft = { name: '', category: 'hombro', price: '', description: '', details: '', isNew: true, isFeatured: false, active: true, extraImage: '', variants: [{ color: 'rosa', stock: '10', image: '' }] };
const toDraft = (p: Product): Draft => ({ ...p, price: String(p.price), variants: p.variants.map((v: Variant) => ({ ...v, stock: String(v.stock) })) });

export default function Products() {
  const { data, error, reload } = useResource<Product[]>('/admin/products');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const run = useAction();
  const editing = params.get('editar');
  const close = () => setParams({}, { replace: true });
  const list = data?.filter((p) => (!cat || p.category === cat) && fold(p.name).includes(fold(q)));
  const patch = (p: Product, change: object, ok: string) => run(() => api('PATCH', `/admin/products/${p.id}`, change), ok).then(reload);
  const current = data?.find((p) => p.id === editing);
  return (
    <>
      <Head title="Productos"><button className="btn small" onClick={() => setParams({ editar: 'nuevo' })}><Plus size={18} aria-hidden /> Agregar producto</button></Head>
      <div className="a-filters">
        <input type="search" aria-label="Buscar producto" placeholder="Buscar por nombre" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Categoría" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas las categorías</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      {!list ? <State error={error} reload={reload} /> : !list.length ? <div className="a-card a-empty"><p>No hay productos con ese filtro.</p></div> : (
        <div className="a-card flush"><table className="a-table">
          <thead><tr><th>Producto</th><th>Precio</th><th>Stock por color</th><th>Etiquetas</th><th>En la tienda</th><th><span className="sr">Acciones</span></th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id} className={p.active ? '' : 'off'}>
              <td data-l="Producto"><div className="a-prod"><Photo url={p.variants[0].image} alt="" sizes="52px" /><span><strong>{p.name}</strong><small>{nameOf(CATEGORIES, p.category)}</small></span></div></td>
              <td data-l="Precio">{money(p.price)}{p.promo && <small className="block">{money(p.finalPrice)} con {p.promo.percent}% off</small>}</td>
              <td data-l="Stock"><ul className="a-stock">{p.variants.map((v) => <li key={v.color} className={v.stock <= LOW_STOCK ? 'err' : ''}><i style={{ background: COLORS.find((c) => c.id === v.color)?.hex }} /><span className="sr">{colorName(v.color)}</span>{v.stock}</li>)}</ul></td>
              <td data-l="Etiquetas"><div className="pills">
                <button className={`tagbtn ${p.isNew ? 'on' : ''}`} aria-pressed={p.isNew} onClick={() => patch(p, { isNew: !p.isNew }, p.isNew ? `${p.name} ya no figura como nuevo.` : `${p.name} figura como nuevo.`)}>Nuevo</button>
                <button className={`tagbtn ${p.isFeatured ? 'on' : ''}`} aria-pressed={p.isFeatured} onClick={() => patch(p, { isFeatured: !p.isFeatured }, p.isFeatured ? `${p.name} ya no está destacado.` : `${p.name} está destacado.`)}>Destacado</button></div></td>
              <td data-l="En la tienda"><Toggle on={p.active} label={`${p.name} visible en la tienda`} onChange={(v) => patch(p, { active: v }, v ? `${p.name} está visible en la tienda.` : `${p.name} ya no se ve en la tienda.`)} /></td>
              <td className="a-act"><button className="icon" aria-label={`Editar ${p.name}`} onClick={() => setParams({ editar: p.id })}><Pencil size={18} /></button>
                <button className="icon" aria-label={`Eliminar ${p.name}`} onClick={() => setConfirm({ title: `Eliminar ${p.name}`, text: 'Se quita de la tienda y de las promociones. Los pedidos que ya la incluyen no cambian. Si solo querés ocultarla, desactivala.', action: 'Eliminar', run: () => run(() => api('DELETE', `/admin/products/${p.id}`), `${p.name} se eliminó.`).then(reload) })}><Trash2 size={18} /></button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Dialog open={editing === 'nuevo' || !!current} onClose={close} title={current ? `Editar ${current.name}` : 'Agregar producto'} className="drawer big">
        <ProductForm key={editing} initial={current ? toDraft(current) : NEW} onSave={async (d) => {
          const e = await run(() => api(current ? 'PUT' : 'POST', `/admin/products${current ? `/${current.id}` : ''}`, d), current ? 'Cambios guardados. Ya se ven en la tienda.' : 'Producto agregado a la tienda.');
          if (!e) { close(); reload(); }
          return e?.fields ?? {};
        }} />
      </Dialog>
      <Confirm state={confirm} close={() => setConfirm(null)} />
    </>
  );
}

export function ImagePicker({ value, onChange, label }: { value: string; onChange: (url: string) => void; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try { onChange((await api('POST', '/admin/uploads', await prepareImage(file))).url); }
    catch (e) { toast((e as Error).message, 'error'); }
    setBusy(false);
    if (input.current) input.current.value = '';
  };
  return (
    <div className="picker" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
      <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={value ? `Cambiar ${label}` : `Subir ${label}`}>
        {value ? <Photo url={value} alt="" sizes="110px" /> : <ImagePlus aria-hidden />}
        <span>{busy ? 'Subiendo…' : value ? 'Cambiar' : 'Subir foto'}</span>
      </button>
      <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}

function ProductForm({ initial, onSave }: { initial: Draft; onSave: (d: object) => Promise<Record<string, string>> }) {
  const [d, setD] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const up = (c: Partial<Draft>) => setD((prev) => ({ ...prev, ...c }));
  // Se usa el estado previo: una foto puede terminar de subir después de otros cambios.
  const setVariant = (color: ColorId, c: object) => setD((prev) => ({ ...prev, variants: prev.variants.map((v) => (v.color === color ? { ...v, ...c } : v)) }));
  const free = COLORS.filter((c) => !d.variants.some((v) => v.color === c.id));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErrors({});
    const errs = await onSave({ ...d, price: Number(d.price), variants: d.variants.map((v) => ({ ...v, stock: v.stock.trim() === '' ? NaN : Number(v.stock) })) });
    if (alive.current) { setErrors(errs); setBusy(false); }
  };
  return (
    <form className="a-form" onSubmit={submit} noValidate>
      <Field label="Nombre" id="p-name" value={d.name} error={errors.name} maxLength={60} onChange={(e) => up({ name: e.target.value })} />
      <div className="two">
        <Field label="Categoría" id="p-cat" error={errors.category}><select id="p-cat" value={d.category} onChange={(e) => up({ category: e.target.value })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Precio en pesos" id="p-price" type="number" min={1} step={100} inputMode="numeric" value={d.price} error={errors.price} onChange={(e) => up({ price: e.target.value })} />
      </div>
      <Field label="Descripción" id="p-desc" error={errors.description}><textarea id="p-desc" rows={4} maxLength={1200} aria-invalid={!!errors.description} value={d.description} onChange={(e) => up({ description: e.target.value })} /></Field>
      <Field label="Medidas y materiales" id="p-det" hint="Separá cada dato con un punto medio (·)." error={errors.details} value={d.details} maxLength={400} onChange={(e) => up({ details: e.target.value })} />
      <fieldset><legend>Colores, fotos y stock</legend>
        {errors.variants && <p className="err" role="alert">{errors.variants}</p>}
        <ul className="variants">{d.variants.map((v) => (
          <li key={v.color}>
            <ImagePicker value={v.image} label={`foto en ${colorName(v.color).toLowerCase()}`} onChange={(image) => setVariant(v.color, { image })} />
            <div><strong><i className="sw" style={{ background: COLORS.find((c) => c.id === v.color)?.hex }} />{colorName(v.color)}</strong>
              <Field label="Stock" id={`p-stock-${v.color}`} type="number" min={0} inputMode="numeric" value={v.stock} onChange={(e) => setVariant(v.color, { stock: e.target.value })} /></div>
            <button type="button" className="icon" aria-label={`Quitar ${colorName(v.color).toLowerCase()}`} disabled={d.variants.length === 1} onClick={() => setD((p) => ({ ...p, variants: p.variants.filter((x) => x.color !== v.color) }))}><Trash2 size={18} /></button>
          </li>
        ))}</ul>
        {free.length > 0 && <div className="pills"><span className="muted">Agregar color:</span>{free.map((c) => <button type="button" className="tagbtn" key={c.id} onClick={() => setD((p) => ({ ...p, variants: [...p.variants, { color: c.id, stock: '0', image: '' }] }))}><i className="sw" style={{ background: c.hex }} />{c.name}</button>)}</div>}
      </fieldset>
      <fieldset><legend>Foto adicional (opcional)</legend><p className="hint">Aparece al pasar el cursor por la tarjeta y en la ficha.</p>
        <div className="pills"><ImagePicker value={d.extraImage} label="foto adicional" onChange={(extraImage) => up({ extraImage })} />{d.extraImage && <button type="button" className="link" onClick={() => up({ extraImage: '' })}>Quitar</button>}</div></fieldset>
      <fieldset className="checks">
        <label className="check"><input type="checkbox" checked={d.active} onChange={(e) => up({ active: e.target.checked })} />Visible en la tienda</label>
        <label className="check"><input type="checkbox" checked={d.isNew} onChange={(e) => up({ isNew: e.target.checked })} />Nuevo</label>
        <label className="check"><input type="checkbox" checked={d.isFeatured} onChange={(e) => up({ isFeatured: e.target.checked })} />Destacado</label>
      </fieldset>
      <div className="a-save"><button className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar producto'}</button></div>
    </form>
  );
}
