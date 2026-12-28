// Datos fijos compartidos por el servidor, la tienda y el panel.

export const CATEGORIES = [
  { id: 'hombro', name: 'Carteras de hombro', short: 'Hombro', blurb: 'Para todos los días' },
  { id: 'bandoleras', name: 'Bandoleras', short: 'Bandoleras', blurb: 'Manos libres' },
  { id: 'mano', name: 'Carteras de mano', short: 'De mano', blurb: 'Con estructura' },
  { id: 'grandes', name: 'Bolsos grandes', short: 'Grandes', blurb: 'Entra todo' },
  { id: 'mini', name: 'Mini carteras', short: 'Mini', blurb: 'Lo justo y necesario' },
];

export const COLORS = [
  { id: 'blanco', name: 'Blanco', hex: '#f7f3ee' },
  { id: 'negro', name: 'Negro', hex: '#1b1819' },
  { id: 'rojo', name: 'Rojo', hex: '#b3202c' },
  { id: 'rosa', name: 'Rosa', hex: '#f2b8c6' },
];

export const PROVINCES = [
  ['Buenos Aires', 'amba'], ['Ciudad Autónoma de Buenos Aires', 'amba'],
  ['Catamarca', 'interior'], ['Chaco', 'interior'], ['Chubut', 'patagonia'],
  ['Córdoba', 'interior'], ['Corrientes', 'interior'], ['Entre Ríos', 'interior'],
  ['Formosa', 'interior'], ['Jujuy', 'interior'], ['La Pampa', 'interior'],
  ['La Rioja', 'interior'], ['Mendoza', 'interior'], ['Misiones', 'interior'],
  ['Neuquén', 'patagonia'], ['Río Negro', 'patagonia'], ['Salta', 'interior'],
  ['San Juan', 'interior'], ['San Luis', 'interior'], ['Santa Cruz', 'patagonia'],
  ['Santa Fe', 'interior'], ['Santiago del Estero', 'interior'],
  ['Tierra del Fuego', 'patagonia'], ['Tucumán', 'interior'],
].map(([name, zone]) => ({ name, zone }));

/** Estados del pedido. `pagado` solo lo asigna el sistema. */
export const ORDER_STATUSES = [
  { id: 'pendiente', name: 'Pendiente' },
  { id: 'pagado', name: 'Pagado' },
  { id: 'preparando', name: 'Preparando' },
  { id: 'enviado', name: 'Enviado' },
  { id: 'entregado', name: 'Entregado' },
  { id: 'cancelado', name: 'Cancelado' },
];

/** Estados del pago. `acreditado` y `reembolsado` solo salen de Mercado Pago. */
export const PAYMENT_STATUSES = [
  { id: 'pendiente', name: 'Pago pendiente' },
  { id: 'simulado', name: 'Simulado (sin cobro)' },
  { id: 'rechazado', name: 'Rechazado' },
  { id: 'acreditado', name: 'Acreditado' },
  { id: 'reembolsado', name: 'Reembolsado' },
];

export const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? id;
export const LOW_STOCK = 3;
export const MAX_QTY = 10;
