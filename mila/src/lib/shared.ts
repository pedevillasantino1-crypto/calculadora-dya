// Puerta de entrada tipada a la lógica compartida con el servidor.
// @ts-expect-error módulo JavaScript sin declaraciones
import * as constants from '../../shared/constants.js';
// @ts-expect-error módulo JavaScript sin declaraciones
import * as pricing from '../../shared/pricing.js';
import type { ColorId, Promotion, Quote, QuoteItem, Settings } from './types';

export const CATEGORIES: { id: string; name: string; short: string; blurb: string }[] = constants.CATEGORIES;
export const COLORS: { id: ColorId; name: string; hex: string }[] = constants.COLORS;
export const PROVINCES: { name: string; zone: string }[] = constants.PROVINCES;
export const ORDER_STATUSES: { id: string; name: string }[] = constants.ORDER_STATUSES;
export const PAYMENT_STATUSES: { id: string; name: string }[] = constants.PAYMENT_STATUSES;
export const MAX_QTY: number = constants.MAX_QTY;
export const LOW_STOCK: number = constants.LOW_STOCK;
export const nameOf = constants.nameOf as (list: { id: string; name: string }[], id: string) => string;
export const colorName = (id: string) => nameOf(COLORS, id);
export const money = pricing.money as (n: number) => string;
export const computeQuote = pricing.computeQuote as (input: {
  lines: Pick<QuoteItem, 'productId' | 'name' | 'color' | 'image' | 'qty' | 'price'>[]; promotions: Promotion[];
  firstPurchase: Settings['firstPurchase']; isFirst: boolean; shipping: Settings['shipping'];
}) => Quote;

export const isDemo = import.meta.env.MODE === 'demo';
export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', ...opts });
