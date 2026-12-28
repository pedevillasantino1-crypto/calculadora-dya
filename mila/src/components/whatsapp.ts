import { colorName, money } from '../lib/shared';
import type { Quote, Settings } from '../lib/types';

export const waLink = (s: Settings, text: string) => `https://wa.me/${s.contact.whatsapp}?text=${encodeURIComponent(text)}`;
export const cartMessage = (q: Quote) => [
  '¡Hola! Quiero consultar por este carrito:', '',
  ...q.items.map((i) => `• ${i.qty} × ${i.name} (${colorName(i.color).toLowerCase()}): ${money(i.total)}`), '',
  ...(q.discount ? [`Descuentos: −${money(q.discount)}`] : []), `Total sin envío: ${money(q.total)}`,
].join('\n');
