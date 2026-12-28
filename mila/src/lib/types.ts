export type ColorId = 'blanco' | 'negro' | 'rojo' | 'rosa';
export interface Variant { color: ColorId; stock: number; image: string }
export interface Product {
  id: string; name: string; category: string; price: number; finalPrice: number; description: string; details: string;
  isNew: boolean; isFeatured: boolean; active: boolean; extraImage: string; variants: Variant[]; stock: number;
  promo: { name: string; percent: number } | null; createdAt: string;
}
export interface Promotion { id: string; name: string; percent: number; active: boolean; startsAt: string | null; endsAt: string | null; productIds: string[] }
export interface Review { name: string; stars: number; product: string; text: string }
export interface Zone { id: string; name: string; cost: number; days: string }
export interface Settings {
  brand: { name: string; tagline: string; logoUrl: string };
  colors: { primary: string; nude: string; ink: string; accent: string };
  contact: { email: string; phone: string; address: string; hours: string; whatsapp: string };
  social: { instagram: string; facebook: string; tiktok: string };
  texts: Record<'announcement' | 'heroTitle' | 'heroSubtitle' | 'heroButton' | 'promoTitle' | 'promoText' | 'aboutTitle' | 'aboutText' | 'wholesaleText', string>;
  firstPurchase: { active: boolean; percent: number };
  shipping: { freeFrom: number; zones: Zone[] };
  paymentsMode?: 'demo' | 'mercadopago';
}
export interface Catalog { products: Product[]; promotions: Promotion[]; reviews: Review[]; settings: Settings }
export interface QuoteItem {
  productId: string; name: string; color: ColorId; image: string; qty: number; price: number;
  unit: number; list: number; total: number; percent: number; kind: 'promo' | 'first' | null; promoName: string | null;
}
export interface Quote {
  items: QuoteItem[]; subtotal: number; promoSaving: number; firstSaving: number; firstPercent: number;
  discount: number; merchandise?: number; freeShipping?: boolean; shippingCost: number | null; zoneName: string | null; total: number;
}
export interface Buyer { name: string; email: string; phone: string; address: string; city: string; province: string; zip: string; notes: string }
export type OrderStatus = 'pendiente' | 'pagado' | 'preparando' | 'enviado' | 'entregado' | 'cancelado';
export type PaymentStatus = 'pendiente' | 'simulado' | 'rechazado' | 'acreditado' | 'reembolsado';
export interface Order extends Quote { code: string; createdAt: string; status: OrderStatus; paymentStatus: PaymentStatus; buyer: Buyer; token: string; paymentsMode?: string }
export interface AdminOrder extends Order { id: string; isDemo: boolean; paymentId: string | null; paymentProvider: string; updatedAt: string }
export interface Customer { id: string; name: string; email: string; phone: string; city: string; province: string; registered: boolean; orders: AdminOrder[]; orderCount: number; spent: number; lastOrderAt: string | null; createdAt: string }
export interface Message { id: string; name: string; email: string; subject: string; message: string; createdAt: string; read: boolean }
export interface Account { id: string; email: string; name: string; phone: string; city: string; province: string }
export interface Dashboard {
  sales: { total: number; accredited: number; simulated: number }; orders: { total: number; open: number }; averageTicket: number;
  products: { available: number; total: number; units: number }; customers: number; unreadMessages: number;
  days: { day: string; total: number; orders: number }[]; byStatus: { id: OrderStatus; name: string; count: number }[];
  top: { id: string; name: string; image: string; units: number; revenue: number }[]; recent: AdminOrder[];
  lowStock: { id: string; name: string; color: ColorId; stock: number }[]; hasDemoOrders: boolean;
}
