import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { storage } from '../lib/api';
import { computeQuote, MAX_QTY } from '../lib/shared';
import type { ColorId, Product, Quote } from '../lib/types';
import { useAccount } from './Account';
import { useStore } from './Store';

interface Line { productId: string; color: ColorId; qty: number }
interface Value {
  quote: Quote; count: number; open: boolean; setOpen: (v: boolean) => void; bump: number;
  add: (p: Product, color: ColorId, qty?: number) => boolean;
  setQty: (productId: string, color: ColorId, qty: number) => void;
  clear: () => void; markBought: () => void; maxFor: (productId: string, color: ColorId) => number;
}
const Ctx = createContext<Value | null>(null);
export const useCart = () => useContext(Ctx)!;

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, promotions, settings } = useStore();
  const { orders } = useAccount();
  const [lines, setLines] = useState<Line[]>(() => {
    const saved = storage.get<Line[]>('mila-carrito', []);
    return Array.isArray(saved) ? saved.filter((l) => l && typeof l.productId === 'string' && Number.isInteger(l.qty) && l.qty > 0) : [];
  });
  const [bought, setBought] = useState(() => storage.get('mila-ya-compro', false));
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);

  useEffect(() => { storage.set('mila-carrito', lines); }, [lines]);
  // El carrito se mantiene igual si la tienda está abierta en dos pestañas.
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === 'mila-carrito') setLines(storage.get('mila-carrito', [])); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const maxFor = useCallback((productId: string, color: ColorId) => {
    const v = products.find((p) => p.id === productId)?.variants.find((x) => x.color === color);
    return Math.min(MAX_QTY, v?.stock ?? 0);
  }, [products]);

  // Precio, nombre y stock salen siempre del catálogo actual, no de lo guardado.
  const quote = useMemo(() => computeQuote({
    lines: lines.flatMap((l) => {
      const p = products.find((x) => x.id === l.productId);
      const v = p?.variants.find((x) => x.color === l.color);
      const qty = Math.min(l.qty, MAX_QTY, v?.stock ?? 0);
      return p && v && qty > 0 ? [{ productId: p.id, name: p.name, color: v.color, image: v.image, qty, price: p.price }] : [];
    }),
    promotions, firstPurchase: settings.firstPurchase, shipping: settings.shipping,
    isFirst: !bought && !orders.some((o) => o.status !== 'cancelado'),
  }), [lines, products, promotions, settings, bought, orders]);

  const value: Value = {
    quote, count: quote.items.reduce((n, i) => n + i.qty, 0), open, setOpen, bump, maxFor,
    add(p, color, qty = 1) {
      const current = quote.items.find((l) => l.productId === p.id && l.color === color)?.qty ?? 0;
      const next = Math.min(maxFor(p.id, color), current + qty);
      if (next <= current) return false;
      setLines((ls) => [...ls.filter((l) => !(l.productId === p.id && l.color === color)), { productId: p.id, color, qty: next }]);
      setBump((n) => n + 1);
      return true;
    },
    setQty(productId, color, qty) {
      setLines((ls) => qty <= 0
        ? ls.filter((l) => !(l.productId === productId && l.color === color))
        : ls.map((l) => (l.productId === productId && l.color === color ? { ...l, qty: Math.min(qty, maxFor(productId, color)) } : l)));
    },
    clear: () => setLines([]),
    markBought: () => { setBought(true); storage.set('mila-ya-compro', true); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
