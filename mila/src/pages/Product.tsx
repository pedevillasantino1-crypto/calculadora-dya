import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { CATEGORIES, colorName, LOW_STOCK, money, nameOf } from '../lib/shared';
import type { ColorId } from '../lib/types';
import { useCart } from '../state/Cart';
import { useStore } from '../state/Store';
import { ProductCard, Tags, useAddToCart } from '../components/ProductCard';
import { Crumbs, Photo, Price, Qty, Swatches } from '../components/ui';
import { WhatsAppIcon } from '../components/WhatsApp';
import { waLink } from '../components/whatsapp';
import NotFound from './NotFound';

export default function ProductPage() {
  const { id } = useParams();
  const { products, settings } = useStore();
  const { quote, maxFor } = useCart();
  const [params, setParams] = useSearchParams();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [extra, setExtra] = useState(false);
  const addToCart = useAddToCart();
  const p = products.find((x) => x.id === id);
  const color = (p?.variants.find((v) => v.color === params.get('color')) ?? p?.variants.find((v) => v.stock > 0) ?? p?.variants[0])?.color;
  useEffect(() => { setQty(1); setAdded(false); setExtra(false); }, [id, color]);
  useEffect(() => { if (p) document.title = `${p.name} | ${settings.brand.name}`; }, [p, settings.brand.name]);
  if (!p || !color) return <NotFound what="Esa cartera ya no está en la tienda" />;

  const v = p.variants.find((x) => x.color === color)!;
  const pick = (c: ColorId) => setParams({ color: c }, { replace: true });
  const first = settings.firstPurchase;
  const stillFirst = first.active && (quote.items.length === 0 || quote.firstPercent > 0);
  const firstWins = stillFirst && first.percent > (p.promo?.percent ?? 0);
  const related = [...products.filter((x) => x.category === p.category && x.id !== p.id), ...products.filter((x) => x.category !== p.category && x.isFeatured && x.id !== p.id)].slice(0, 4);
  return (
    <div className="wrap page">
      <Crumbs><Link to="/">Inicio</Link> / <Link to={`/carteras?categoria=${p.category}`}>{nameOf(CATEGORIES, p.category)}</Link> / {p.name}</Crumbs>
      <article className="product">
        <div className="gallery">
          <div className="main-photo"><Photo key={extra ? p.extraImage : v.image} url={extra ? p.extraImage : v.image} alt={extra ? `${p.name}, otra vista` : `Cartera ${p.name} color ${colorName(color).toLowerCase()}`} sizes="(max-width: 860px) 100vw, 55vw" eager /><Tags p={p} /></div>
          <div className="thumbs">
            {p.variants.map((x) => <button key={x.color} aria-label={`Ver en ${colorName(x.color).toLowerCase()}`} aria-pressed={!extra && x.color === color} onClick={() => { setExtra(false); pick(x.color); }}><Photo url={x.image} alt="" sizes="96px" /></button>)}
            {p.extraImage && <button aria-label="Ver otra foto" aria-pressed={extra} onClick={() => setExtra(true)}><Photo url={p.extraImage} alt="" sizes="96px" /></button>}
          </div>
        </div>
        <div className="buy">
          <h1>{p.name}</h1>
          <Price price={p.price} final={p.finalPrice} big />
          {p.promo && <p className="saving">{p.promo.name}: ahorrás {money(p.price - p.finalPrice)}</p>}
          {firstWins && <p className="saving">{money(Math.round(p.price * (100 - first.percent) / 100))} en tu primera compra, con {first.percent}% off automático</p>}
          <p className="lead">{p.description}</p>
          <div className="opt"><p>Color: <strong>{colorName(color)}</strong></p>
            <Swatches size="lg" name={p.name} colors={p.variants.map((x) => x.color)} soldOut={p.variants.filter((x) => !x.stock).map((x) => x.color)} value={color} onChange={pick} /></div>
          <p className={`stock ${v.stock <= LOW_STOCK ? 'low' : ''}`}>{v.stock === 0 ? 'Sin stock en este color' : v.stock <= LOW_STOCK ? `Últimas ${v.stock} en este color` : 'En stock'}</p>
          <div className="buy-row">
            <Qty label={p.name} value={qty} max={Math.max(1, maxFor(p.id, color))} onChange={setQty} />
            <button className={`btn ${added ? 'done' : ''}`} disabled={!v.stock} onClick={() => { if (addToCart(p, color, qty)) { setAdded(true); setTimeout(() => setAdded(false), 1600); } }}>
              {!v.stock ? 'Sin stock' : added ? <><Check size={19} aria-hidden /> Agregada</> : 'Agregar al carrito'}
            </button>
          </div>
          <a className="btn ghost wide" target="_blank" rel="noopener noreferrer" href={waLink(settings, `¡Hola! Quiero consultar por la cartera ${p.name} en ${colorName(color).toLowerCase()}.`)}><WhatsAppIcon /> Consultar por WhatsApp</a>
          {p.details && <details open><summary>Medidas y materiales</summary><ul>{p.details.split('·').map((d) => <li key={d}>{d.trim()}</li>)}</ul></details>}
          <details><summary>Envíos y cambios</summary><p>Enviamos a todo el país. El primer cambio es sin cargo dentro de los 30 días. <Link to="/envios">Ver costos y tiempos</Link></p></details>
        </div>
      </article>
      <section className="section"><div className="section-head"><h2>También te pueden gustar</h2></div><div className="grid four">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div></section>
    </div>
  );
}
