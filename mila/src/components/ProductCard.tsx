import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import type { ColorId, Product } from '../lib/types';
import { colorName } from '../lib/shared';
import { useCart } from '../state/Cart';
import { useToast } from '../state/Toast';
import { Photo, Price, Swatches } from './ui';

export function Tags({ p }: { p: Product }) {
  return (
    <span className="tags">
      {p.stock === 0 && <span className="tag out">SIN STOCK</span>}
      {p.promo && <span className="tag sale">OFERTA {p.promo.percent}%</span>}
      {p.isNew && <span className="tag new">NUEVO</span>}
      {p.isFeatured && <span className="tag star">DESTACADO</span>}
    </span>
  );
}

export function useAddToCart() {
  const { add, setOpen } = useCart();
  const toast = useToast();
  return (p: Product, color: ColorId, qty = 1) => {
    if (add(p, color, qty)) { setOpen(true); return true; }
    toast(`Ya tenés todo el stock de ${p.name} en ${colorName(color).toLowerCase()} en el carrito.`, 'error');
    return false;
  };
}

export function ProductCard({ p, color: wanted }: { p: Product; color?: ColorId }) {
  const has = (c?: ColorId) => p.variants.some((v) => v.color === c);
  const [picked, setPicked] = useState<ColorId | null>(null);
  const color = has(picked!) ? picked! : has(wanted) ? wanted! : (p.variants.find((v) => v.stock > 0) ?? p.variants[0]).color;
  const v = p.variants.find((x) => x.color === color)!;
  const addToCart = useAddToCart();
  const to = `/producto/${p.id}?color=${color}`;
  return (
    <article className="card">
      <div className="card-photo">
        <Link to={to} tabIndex={-1} aria-hidden="true">
          <Photo key={v.image} url={v.image} alt="" />
          {p.extraImage && <span className="second"><Photo url={p.extraImage} alt="" /></span>}
        </Link>
        <Tags p={p} />
        <button className="quick" disabled={v.stock === 0} onClick={() => addToCart(p, color)}>
          <ShoppingBag size={17} aria-hidden /> <span>{v.stock ? 'Agregar al carrito' : 'Sin stock'}</span><span className="sr"> {p.name}, {colorName(color)}</span>
        </button>
      </div>
      <div className="card-text">
        <h3><Link to={to}>{p.name}</Link></h3>
        <Price price={p.price} final={p.finalPrice} />
        <Swatches name={p.name} colors={p.variants.map((x) => x.color)} soldOut={p.variants.filter((x) => !x.stock).map((x) => x.color)} value={color} onChange={setPicked} />
      </div>
    </article>
  );
}
