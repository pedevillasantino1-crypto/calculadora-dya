import type { ColorId, Product } from './types';

/** Minúsculas y sin acentos: buscar "pia" encuentra "Pía". */
export const fold = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export interface Filters { category: string[]; color: ColorId[]; min: number; max: number; q: string; sort: string }

export function applyFilters(products: Product[], f: Filters) {
  const q = fold(f.q);
  const list = products.filter((p) =>
    (!f.category.length || f.category.includes(p.category))
    && (!f.color.length || p.variants.some((v) => f.color.includes(v.color)))
    && p.finalPrice >= f.min && p.finalPrice <= f.max
    && (!q || fold(p.name).includes(q)));
  const by: Record<string, (a: Product, b: Product) => number> = {
    menor: (a, b) => a.finalPrice - b.finalPrice,
    mayor: (a, b) => b.finalPrice - a.finalPrice,
    nombre: (a, b) => a.name.localeCompare(b.name, 'es'),
    destacados: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isNew) - Number(a.isNew),
  };
  return list.sort(by[f.sort] ?? by.destacados);
}
