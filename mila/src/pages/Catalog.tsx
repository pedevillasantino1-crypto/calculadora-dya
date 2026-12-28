import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES, COLORS, colorName, money, nameOf } from '../lib/shared';
import { applyFilters, type Filters } from '../lib/filter';
import type { ColorId, Product } from '../lib/types';
import { useFilterParams } from '../state/useFilterParams';
import { useStore } from '../state/Store';
import { ProductCard } from '../components/ProductCard';
import { Crumbs, Dialog } from '../components/ui';

const PRESETS: Record<string, { title: string; intro: string; match: (p: Product) => boolean }> = {
  todas: { title: 'Carteras', intro: '', match: () => true },
  nuevos: { title: 'Nuevos ingresos', intro: 'Lo último que salió del taller.', match: (p) => p.isNew },
  promos: { title: 'Promociones', intro: 'Descuento directo sobre el precio. No se suma al de primera compra: siempre se aplica el que más te conviene.', match: (p) => !!p.promo },
};

export default function Catalog({ preset = 'todas' }: { preset?: string }) {
  const { products, promotions, settings } = useStore();
  const [params, setParams] = useFilterParams();
  const [panel, setPanel] = useState(false);
  const conf = PRESETS[preset];
  const base = useMemo(() => products.filter(conf.match), [products, conf]);

  // Límites del filtro de precio redondeados a mil.
  const prices = base.map((p) => p.finalPrice);
  const low = Math.floor(Math.min(...prices, 50000) / 1000) * 1000;
  const high = Math.ceil(Math.max(...prices, low + 1000) / 1000) * 1000;
  const list = (k: string) => params.get(k)?.split(',').filter(Boolean) ?? [];
  const number = (k: string, d: number) => { const n = Number(params.get(k)); return n > 0 ? n : d; };
  const f: Filters = {
    category: list('categoria').filter((c) => CATEGORIES.some((x) => x.id === c)),
    color: list('color').filter((c) => COLORS.some((x) => x.id === c)) as ColorId[],
    min: number('min', low), max: number('max', high), q: params.get('q') ?? '', sort: params.get('orden') ?? 'destacados',
  };
  const shown = applyFilters(base, f);

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    setParams(next);
  };
  const toggle = (k: string, current: string[], v: string) =>
    set({ [k]: (current.includes(v) ? current.filter((x) => x !== v) : [...current, v]).join(',') || null });
  const clear = () => set({ categoria: null, color: null, min: null, max: null, q: null });

  const chips = [
    ...f.category.map((c) => ({ label: nameOf(CATEGORIES, c), off: () => toggle('categoria', f.category, c) })),
    ...f.color.map((c) => ({ label: colorName(c), off: () => toggle('color', f.color, c) })),
    ...(f.min > low || f.max < high ? [{ label: `${money(f.min)} a ${money(f.max)}`, off: () => set({ min: null, max: null }) }] : []),
    ...(f.q ? [{ label: `“${f.q}”`, off: () => set({ q: null }) }] : []),
  ];
  const title = f.category.length === 1 && preset === 'todas' ? nameOf(CATEGORIES, f.category[0]) : conf.title;

  const filters = (where: string) => (
    <div className="filters">
      <div className="field"><label htmlFor={`q-${where}`}>Buscar por nombre</label>
        <input id={`q-${where}`} type="search" value={f.q} maxLength={60} placeholder="Olivia, Luna…" onChange={(e) => set({ q: e.target.value || null })} /></div>
      <fieldset><legend>Categoría</legend>
        {CATEGORIES.map((c) => {
          const n = base.filter((p) => p.category === c.id).length;
          return <label key={c.id} className="check"><input type="checkbox" checked={f.category.includes(c.id)} onChange={() => toggle('categoria', f.category, c.id)} />{c.name}<small>{n}</small></label>;
        })}
      </fieldset>
      <fieldset><legend>Color</legend>
        {COLORS.map((c) => <label key={c.id} className="check"><input type="checkbox" checked={f.color.includes(c.id)} onChange={() => toggle('color', f.color, c.id)} /><i style={{ background: c.hex }} />{c.name}</label>)}
      </fieldset>
      <fieldset className="range"><legend>Precio</legend>
        <p>{money(f.min)} a {money(f.max)}</p>
        <div style={{ '--a': `${((f.min - low) / (high - low)) * 100}%`, '--b': `${((f.max - low) / (high - low)) * 100}%` } as React.CSSProperties}>
          <input type="range" aria-label="Precio mínimo" min={low} max={high} step={1000} value={f.min} onChange={(e) => { const v = Math.min(+e.target.value, f.max - 1000); set({ min: v > low ? String(v) : null }); }} />
          <input type="range" aria-label="Precio máximo" min={low} max={high} step={1000} value={f.max} onChange={(e) => { const v = Math.max(+e.target.value, f.min + 1000); set({ max: v < high ? String(v) : null }); }} />
        </div>
      </fieldset>
    </div>
  );

  return (
    <div className="wrap page">
      <Crumbs><Link to="/">Inicio</Link> / {title}</Crumbs>
      <div className="catalog-head">
        <div><h1>{title}</h1>{conf.intro && <p>{conf.intro}</p>}</div>
        <button className="btn ghost small only-small" onClick={() => setPanel(true)}><SlidersHorizontal size={17} aria-hidden /> Filtrar{chips.length > 0 && ` (${chips.length})`}</button>
        <label className="sort">Ordenar por <select value={f.sort} onChange={(e) => set({ orden: e.target.value === 'destacados' ? null : e.target.value })}>
          <option value="destacados">Destacados</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option><option value="nombre">Nombre</option>
        </select></label>
      </div>
      {preset === 'promos' && promotions.length > 0 && <ul className="promo-strip">{promotions.map((p) => <li key={p.id}><b>{p.percent}%</b>{p.name}</li>)}{settings.firstPurchase.active && <li><b>{settings.firstPurchase.percent}%</b>Primera compra</li>}</ul>}
      <div className="catalog">
        <aside aria-label="Filtros">{filters('d')}</aside>
        <section aria-label="Productos">
          <div className="chips" role="status">
            <span>{shown.length} {shown.length === 1 ? 'cartera' : 'carteras'}</span>
            {chips.map((c) => <button key={c.label} onClick={c.off}>{c.label} <X size={13} aria-hidden /><span className="sr">quitar filtro</span></button>)}
            {chips.length > 1 && <button className="link" onClick={clear}>Limpiar todo</button>}
          </div>
          {shown.length ? <div className="grid">{shown.map((p) => <ProductCard key={p.id} p={p} color={f.color[0]} />)}</div>
            : <div className="empty"><h2>No hay carteras con esa combinación</h2><p>Probá con otro color o un rango de precio más amplio.</p>{chips.length > 0 && <button className="btn" onClick={clear}>Quitar filtros</button>}</div>}
        </section>
      </div>
      <Dialog open={panel} onClose={() => setPanel(false)} title="Filtrar" className="drawer left">
        {filters('m')}<button className="btn wide" onClick={() => setPanel(false)}>Ver {shown.length} {shown.length === 1 ? 'cartera' : 'carteras'}</button>
      </Dialog>
    </div>
  );
}
