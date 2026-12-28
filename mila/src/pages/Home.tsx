import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CATEGORIES, money } from '../lib/shared';
import { src } from '../lib/images';
import type { Product } from '../lib/types';
import { useStore } from '../state/Store';
import { ProductCard } from '../components/ProductCard';
import { DemoNote, Photo, Stars } from '../components/ui';

const COVERS: Record<string, string> = { hombro: 'juana', bandoleras: 'luna', mano: 'greta', grandes: 'martina', mini: 'pia' };

function Shelf({ title, to, products }: { title: string; to: string; products: Product[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const move = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  if (!products.length) return null;
  return (
    <section className="wrap section">
      <div className="section-head">
        <h2>{title}</h2>
        <Link className="link" to={to}>Ver todo</Link>
        <div className="arrows"><button className="icon" onClick={() => move(-1)} aria-label={`${title}: anteriores`}><ArrowLeft /></button><button className="icon" onClick={() => move(1)} aria-label={`${title}: siguientes`}><ArrowRight /></button></div>
      </div>
      <ul className="shelf" ref={ref} tabIndex={0} aria-label={title}>{products.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}</ul>
    </section>
  );
}

export default function Home() {
  const { products, settings, reviews } = useStore();
  const { texts, shipping, brand } = settings;
  const sale = products.filter((p) => p.promo);
  return (
    <>
      <section className="hero">
        <picture>
          <source media="(max-width: 760px)" srcSet={src('/img/hero-m.webp')} width={896} height={1152} />
          <img src={src('/img/hero.webp')} width={1536} height={864} alt="Modelo sonriente con camisa blanca y una cartera rosa de la colección" fetchPriority="high" />
        </picture>
        <div className="hero-text">
          <p className="wordmark" aria-hidden="true">{brand.name}</p>
          <h1>{texts.heroTitle}</h1>
          <p>{texts.heroSubtitle}</p>
          <Link className="btn" to="/carteras">{texts.heroButton}</Link>
        </div>
      </section>

      <section className="wrap section cats" aria-label="Categorías">
        {CATEGORIES.map((c) => {
          const p = products.find((x) => x.id === COVERS[c.id]) ?? products.find((x) => x.category === c.id);
          return p && (
            <Link key={c.id} to={`/carteras?categoria=${c.id}`}>
              <span className="cat-photo"><Photo url={p.variants[0].image} alt="" sizes="(max-width: 700px) 45vw, 20vw" /></span>
              <strong>{c.name}</strong><small>{c.blurb}</small>
            </Link>
          );
        })}
      </section>

      <Shelf title="Nuevos ingresos" to="/nuevos-ingresos" products={products.filter((p) => p.isNew)} />

      {sale.length > 0 && (
        <section className="promo">
          <img src={src('/img/promo.webp')} width={1152} height={896} alt="Cartera bandolera roja sobre un vestido negro, en la calle" loading="lazy" />
          <div>
            <h2>{texts.promoTitle}</h2>
            <p>{texts.promoText}</p>
            <ul>{sale.slice(0, 5).map((p) => (
              <li key={p.id}><Link to={`/producto/${p.id}`}><Photo url={p.variants[0].image} alt="" sizes="72px" /><span>{p.name}<small>{p.promo!.percent}% off</small></span><s>{money(p.price)}</s><strong>{money(p.finalPrice)}</strong></Link></li>
            ))}</ul>
            <Link className="btn" to="/promociones">Ver promociones</Link>
          </div>
        </section>
      )}

      <Shelf title="Destacadas" to="/carteras" products={products.filter((p) => p.isFeatured)} />

      <section className="group"><img src={src('/img/grupo.webp')} width={1536} height={864} loading="lazy" alt="Tres carteras MILA, negra, roja y blanca, sobre bloques rosas" />
        <div><h2>Cada una con su nombre</h2><p>Quince modelos, cuatro colores y una sola idea: que la cartera sea lo primero que elegís.</p><Link className="btn light" to="/sobre-nosotros">Conocé la historia</Link></div>
      </section>

      <section className="wrap section reviews">
        <div className="section-head"><h2>Lo que nos escribirían</h2></div>
        <DemoNote>Contenido de demostración: estas reseñas son inventadas y no corresponden a clientas reales.</DemoNote>
        <ul>{reviews.map((r) => (
          <li key={r.name}><Stars n={r.stars} /><blockquote>{r.text}</blockquote><p><strong>{r.name}</strong> sobre {r.product}<span className="chip">Demo</span></p></li>
        ))}</ul>
      </section>

      <section className="perks"><ul className="wrap">
        <li><strong>Envíos a todo el país</strong>{shipping.freeFrom > 0 && `Gratis desde ${money(shipping.freeFrom)}`}</li>
        <li><strong>Primer cambio sin cargo</strong>Tenés 30 días</li>
        <li><strong>Precio directo</strong>Los descuentos se aplican solos</li>
        <li><strong>Te respondemos</strong>Por WhatsApp o correo</li>
      </ul></section>
    </>
  );
}
