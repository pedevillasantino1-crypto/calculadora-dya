// Contenido inicial de DEMOSTRACIÓN: marca, productos, clientes y pedidos ficticios.
import { computeQuote, zoneFor } from './pricing.js';
import { PROVINCES } from './constants.js';

const img = (slug, color) => `/img/products/${slug}-${color}.webp`;
const product = (slug, name, category, price, colors, flags, description, details) => ({
  id: slug, name, category, price, description, details,
  isNew: flags.includes('n'), isFeatured: flags.includes('d'), active: true,
  extraImage: '',
  variants: colors.map(([color, stock]) => ({ color, stock, image: img(slug, color) })),
});

export const seedProducts = [
  product('olivia', 'Olivia', 'hombro', 42900, [['rosa', 12], ['negro', 15], ['blanco', 8]], 'nd',
    'Una media luna de caída suave que se acomoda sola bajo el brazo. Va con jean y remera, y también con el vestido que guardás para salir.',
    'Símil cuero graneado · 32 × 20 × 9 cm · Cierre superior y bolsillo interno'),
  product('renata', 'Renata', 'hombro', 38900, [['rojo', 9], ['negro', 11]], 'n',
    'Líneas rectas, solapa amplia y un botón dorado que cierra el look. Liviana y con la correa justa para llevarla pegada al cuerpo.',
    'Símil cuero liso · 26 × 20 × 9 cm · Solapa con botón imantado'),
  product('juana', 'Juana', 'hombro', 49900, [['blanco', 7], ['negro', 10], ['rosa', 6]], 'd',
    'Matelassé acolchado y cadena entrelazada para un clásico con aire nuevo. La cadena se dobla y pasa de hombro a mano.',
    'Matelassé símil cuero · 25 × 16 × 7 cm · Cadena con herrajes dorados'),
  product('amparo', 'Amparo', 'hombro', 44500, [['rosa', 9], ['negro', 5]], '',
    'Tipo balde, con cordón ajustable y una base firme que no se vuelca. Entra más de lo que parece.',
    'Símil cuero blando · 24 × 27 × 16 cm · Cordón y tira regulable'),
  product('luna', 'Luna', 'bandoleras', 34900, [['rojo', 14], ['negro', 12], ['rosa', 10]], 'nd',
    'Redonda, divertida y con lugar para el celular, las llaves y el labial. La correa larga te deja las manos libres.',
    'Símil cuero liso · 19 cm de diámetro × 7 cm · Correa regulable'),
  product('catalina', 'Catalina', 'bandoleras', 36500, [['blanco', 13], ['rosa', 9]], '',
    'Forma de cámara, cierre doble y bolsillo al frente. La que agarrás sin pensar cuando salís apurada.',
    'Símil cuero graneado · 21 × 15 × 7 cm · Dos compartimentos con cierre'),
  product('emilia', 'Emilia', 'bandoleras', 39900, [['negro', 8], ['rojo', 6]], '',
    'Inspirada en las monturas: solapa curva, hebilla dorada y bordes prolijos. Tiene carácter sin levantar la voz.',
    'Símil cuero liso · 23 × 19 × 7 cm · Solapa con hebilla'),
  product('victoria', 'Victoria', 'mano', 47900, [['rosa', 8], ['negro', 9], ['blanco', 5]], 'd',
    'Trapecio de líneas firmes con manija corta. La cartera que hace que un look simple parezca pensado.',
    'Símil cuero estructurado · 28 × 21 × 12 cm · Manija y correa desmontable'),
  product('greta', 'Greta', 'mano', 45900, [['rojo', 7], ['negro', 8]], 'n',
    'Una cajita con manija rígida y broche dorado. Chica por fuera, ordenada por dentro.',
    'Símil cuero rígido · 20 × 16 × 9 cm · Broche metálico'),
  product('isabella', 'Isabella', 'mano', 41500, [['blanco', 10], ['negro', 7]], '',
    'Silueta bowling con doble manija y cierre de punta a punta. Fresca, retro y muy práctica.',
    'Símil cuero graneado · 30 × 19 × 14 cm · Doble manija'),
  product('martina', 'Martina', 'grandes', 46900, [['negro', 16], ['rosa', 9], ['blanco', 7]], 'd',
    'El tote de la semana: notebook, cuaderno, abrigo y todo lo que aparece en el camino. Tiras largas para llevarlo al hombro.',
    'Símil cuero graneado · 40 × 30 × 14 cm · Entra notebook de 14″'),
  product('delfina', 'Delfina', 'grandes', 43900, [['blanco', 8], ['rojo', 6]], 'n',
    'Shopper blando con nudos en las tiras. Se pliega en la valija y se lleva todo el fin de semana.',
    'Símil cuero blando · 42 × 34 × 12 cm · Bolsillo interno con cierre'),
  product('sol', 'Sol', 'grandes', 49500, [['negro', 5], ['rojo', 4]], '',
    'Bolso de escapada con doble manija y correa. Suficiente para dos días afuera, prolijo para llevarlo a la oficina.',
    'Símil cuero graneado · 44 × 28 × 20 cm · Correa desmontable'),
  product('pia', 'Pía', 'mini', 31900, [['rosa', 15], ['rojo', 12]], 'nd',
    'Un corazón que se cuelga. Entra lo justo, y alcanza para que te pregunten dónde la compraste.',
    'Símil cuero liso · 17 × 15 × 6 cm · Correa cadena'),
  product('mora', 'Mora', 'mini', 32900, [['negro', 11], ['rosa', 8], ['blanco', 2]], '',
    'Micro, con manija arriba y cadena larga. Para bailar sin tener que cuidar la cartera.',
    'Símil cuero estructurado · 16 × 12 × 6 cm · Manija y cadena'),
];

export const seedPromotions = [
  { id: 'promo-finde', name: 'Finde largo', percent: 20, active: true, startsAt: null, endsAt: null, productIds: ['amparo', 'emilia', 'sol'] },
  { id: 'promo-basicos', name: 'Básicos en oferta', percent: 15, active: true, startsAt: null, endsAt: null, productIds: ['catalina', 'isabella'] },
  { id: 'promo-mini', name: 'Mini week', percent: 25, active: false, startsAt: null, endsAt: null, productIds: ['pia', 'mora'] },
];

export const defaultSettings = {
  brand: { name: 'MILA', tagline: 'Bags & Accessories', logoUrl: '' },
  colors: { primary: '#f7d3db', nude: '#ecd6cb', ink: '#181415', accent: '#b03560' },
  contact: {
    email: 'hola@mila.example', phone: '(011) 0000-0000',
    address: 'Showroom de demostración, Palermo, CABA', hours: 'Lunes a sábados de 10 a 20 h',
    whatsapp: '5491100000000',
  },
  social: { instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/', tiktok: 'https://www.tiktok.com/' },
  texts: {
    announcement: '{descuento}% OFF EN TU PRIMERA COMPRA',
    heroTitle: 'La cartera que te cambia el look',
    heroSubtitle: 'Colores que se animan y formas pensadas para acompañarte de la mañana a la noche.',
    heroButton: 'VER COLECCIÓN',
    promoTitle: 'Las favoritas, a otro precio',
    promoText: 'Una selección con descuento directo. Sin cupones: el precio que ves es el que pagás.',
    aboutTitle: 'Nació en una mesa de corte prestada',
    aboutText: 'MILA empezó en 2019, en un departamento de Villa Crespo, con una mesa prestada y una idea fija: hacer carteras con color para gente que ya tiene la negra de siempre.\n\nLa primera se llamó Olivia. Se vendió entre amigas, después entre amigas de amigas, y en unos meses la mesa quedó chica. Hoy la familia tiene quince modelos y todos llevan nombre propio, porque una cartera que usás todos los días merece que la llames de alguna manera.\n\nDiseñamos pocas formas y las pensamos mucho: que cierren bien, que no pesen, que entre el celular de ahora. Elegimos cuatro colores por temporada y los combinamos hasta que funcionan con lo que ya tenés en el placard.',
    wholesaleText: 'Si tenés un local, un showroom o una tienda online, podés sumar MILA a tu propuesta. Trabajamos con curvas de color armadas y reposición durante la temporada.',
  },
  firstPurchase: { active: true, percent: 10 },
  shipping: {
    freeFrom: 90000,
    zones: [
      { id: 'amba', name: 'CABA y Buenos Aires', cost: 4500, days: '2 a 4 días hábiles' },
      { id: 'interior', name: 'Centro, Cuyo y Norte', cost: 6900, days: '4 a 7 días hábiles' },
      { id: 'patagonia', name: 'Patagonia', cost: 8900, days: '6 a 10 días hábiles' },
    ],
  },
};

const PEOPLE = [
  ['Camila Ríos', 'Rosario', 'Santa Fe', '2000'], ['Julieta Paz', 'Palermo', 'Ciudad Autónoma de Buenos Aires', '1425'],
  ['Sofía Medina', 'Córdoba', 'Córdoba', '5000'], ['Valentina Sosa', 'La Plata', 'Buenos Aires', '1900'],
  ['Martina Ledesma', 'Mendoza', 'Mendoza', '5500'], ['Agustina Vera', 'Bariloche', 'Río Negro', '8400'],
  ['Lucía Ferreyra', 'Salta', 'Salta', '4400'], ['Milagros Duarte', 'Posadas', 'Misiones', '3300'],
  ['Florencia Ibarra', 'Quilmes', 'Buenos Aires', '1878'], ['Carolina Núñez', 'Neuquén', 'Neuquén', '8300'],
  ['Paula Giménez', 'Paraná', 'Entre Ríos', '3100'], ['Rocío Cabrera', 'Tandil', 'Buenos Aires', '7000'],
];

/** Pedidos ficticios de los últimos 30 días, siempre los mismos para una misma fecha. */
export function seedOrders(now, newToken) {
  let s = 20240117;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  // Más peso a los modelos estrella para que el ranking tenga forma.
  const pool = [...seedProducts, ...Array(5).fill(seedProducts[0]), ...Array(3).fill(seedProducts[4]), ...Array(3).fill(seedProducts[10]), ...Array(2).fill(seedProducts[13])];
  const seen = new Set();
  const ages = Array.from({ length: 30 }, () => rnd() ** 1.25 * 29.5).sort((a, b) => b - a);
  return ages.map((age, i) => {
    const [name, city, province, zip] = i < PEOPLE.length ? PEOPLE[i] : pick(PEOPLE);
    const email = `${name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(' ', '.')}@example.com`;
    const lines = new Map();
    for (let n = 1 + Math.floor(rnd() * 2.4); n > 0; n--) {
      const p = pick(pool);
      const v = pick(p.variants);
      lines.set(p.id + v.color, { productId: p.id, name: p.name, color: v.color, qty: 1, price: p.price, image: v.image });
    }
    const zone = zoneFor(province, PROVINCES, defaultSettings.shipping);
    const quote = computeQuote({
      lines: [...lines.values()], promotions: seedPromotions, firstPurchase: defaultSettings.firstPurchase,
      isFirst: !seen.has(email), shipping: defaultSettings.shipping, zone, now,
    });
    seen.add(email);
    const createdAt = new Date(now - age * 864e5).toISOString();
    const status = i === 7 ? 'cancelado' : age > 9 ? 'entregado' : age > 4 ? 'enviado' : age > 1.5 ? 'preparando' : 'pendiente';
    const payment = i === 7 ? 'rechazado' : status === 'pendiente' && i % 2 ? 'pendiente' : 'simulado';
    return {
      id: `demo-${i + 1}`, code: `MILA-D${String(i + 1).padStart(4, '0')}`, token: newToken(), createdAt, updatedAt: createdAt,
      status, paymentStatus: payment, paymentProvider: 'demo', paymentId: null, isDemo: true, accountId: null,
      buyer: { name, email, phone: '(000) 0000-0000', address: `Calle Demo ${100 + i * 7}`, city, province, zip, notes: '' },
      zoneName: zone.name, ...quote, stockRestored: false,
    };
  });
}

export const seedReviews = [
  { name: 'Camila R.', stars: 5, product: 'Olivia', text: 'La uso todos los días desde que llegó. El rosa es más lindo en persona y combina con todo.' },
  { name: 'Julieta P.', stars: 5, product: 'Martina', text: 'Me entra la notebook, el cuaderno y la campera. Llegó súper bien embalada.' },
  { name: 'Sofía M.', stars: 4, product: 'Luna', text: 'Chiquita pero rendidora. Le pondría un bolsillo más adentro, igual la volvería a comprar.' },
  { name: 'Valentina S.', stars: 5, product: 'Pía', text: 'La llevé a un cumple y me preguntaron por la cartera toda la noche.' },
];
