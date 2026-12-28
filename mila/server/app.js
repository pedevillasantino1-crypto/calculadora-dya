import express from 'express';
import compression from 'compression';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { createStore } from '../shared/store.js';
import { adminRoutes, publicRoutes } from '../shared/routes.js';
import { AppError } from '../shared/validation.js';
import { createSqliteRepo } from './db/sqliteRepo.js';
import { createAuth } from './auth.js';
import { createMercadoPago } from './payments/mercadopago.js';
import { rateLimit, sameOrigin, securityHeaders } from './security.js';
import { createBackup } from './backup.js';

/** Tipo real de una imagen según sus primeros bytes; no se confía en el navegador. */
function sniffImage(b) {
  if (b.length < 12) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export function createApp({ db, config }) {
  const repo = createSqliteRepo(db);
  const mp = config.mercadoPago.accessToken ? createMercadoPago(config.mercadoPago, config.publicUrl) : null;
  const store = createStore(repo, { paymentsMode: mp ? 'mercadopago' : 'demo' });
  store.seed();
  const secure = config.publicUrl.startsWith('https://');
  const auth = createAuth({ db, repo, secure });
  const uploads = join(config.dataDir, 'uploads');
  mkdirSync(uploads, { recursive: true });

  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.use(securityHeaders({ secure }), compression());

  const api = express.Router();
  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(sameOrigin(config.publicUrl));
  // La subida de fotos lee el cuerpo binario; el resto es JSON.
  const json = express.json({ limit: '200kb' });
  api.use((req, res, next) => (req.path === '/admin/uploads' ? next() : json(req, res, next)));

  const ctx = (req) => ({ params: req.params, query: req.query, body: req.body, account: auth.customerFrom(req) });
  const mount = (router, routes) => {
    for (const [method, path, handler] of routes) router[method.toLowerCase()](path, (req, res) => { res.json(handler(ctx(req)) ?? null); });
  };

  // Frenos contra abuso en los puntos sensibles.
  const loginLimit = rateLimit({ max: 10, minutes: 10 });
  api.use('/admin/login', loginLimit);
  api.use(['/account/login', '/account/register'], rateLimit({ max: 15, minutes: 10 }));
  api.use(['/orders/track', '/contact'], rateLimit({ max: 20, minutes: 10 }));
  api.use('/quote', rateLimit({ max: 120, minutes: 5 }));
  api.post('/orders', rateLimit({ max: 20, minutes: 10 }));

  mount(api, publicRoutes(store));

  api.post('/orders/:code/pay', async (req, res) => {
    const order = store.orderWithToken(req.params.code, req.body?.token);
    if (order.status !== 'pendiente') throw new AppError(409, 'Este pedido ya no admite pagos.');
    res.json(mp ? { mode: 'mercadopago', url: await mp.createPreference(order) } : { mode: 'demo' });
  });

  api.post('/webhooks/mercadopago', async (req, res) => {
    if (!mp) throw new AppError(404, 'Mercado Pago no está configurado.');
    const dataId = req.query['data.id'];
    if (!mp.verifySignature({ signature: req.headers['x-signature'], requestId: req.headers['x-request-id'], dataId })) {
      throw new AppError(401, 'Firma inválida.');
    }
    if ((req.query.type ?? req.body?.type) !== 'payment') return res.json({ ignored: true });
    // Si falla la consulta respondemos error y Mercado Pago reintenta solo.
    const result = store.applyProviderPayment(await mp.fetchPayment(dataId));
    console.log('[mercadopago] notificación:', JSON.stringify(result));
    res.json({ ok: true });
  });

  // Cuentas de clientes
  api.post('/account/register', async (req, res) => { res.json(await auth.register(res, req.body)); });
  api.post('/account/login', async (req, res) => { res.json(await auth.loginCustomer(res, req.body)); });
  api.post('/account/logout', (req, res) => { auth.end(req, res, 'customer'); res.json({ ok: true }); });
  api.get('/account', (req, res) => {
    const account = auth.customerFrom(req);
    res.json(account ? { account, orders: store.accountOrders(account.id) } : { account: null, orders: [] });
  });

  // Panel: todo lo que está debajo de esta línea exige sesión de administrador.
  api.post('/admin/login', async (req, res) => { res.json(await auth.loginAdmin(res, req.body)); });
  api.get('/admin/session', (req, res) => { res.json({ username: auth.adminFrom(req) }); });
  api.use('/admin', (req, res, next) => {
    req.admin = auth.adminFrom(req);
    next(req.admin ? undefined : new AppError(401, 'Iniciá sesión para continuar.'));
  });
  api.post('/admin/logout', (req, res) => { auth.end(req, res, 'admin'); res.json({ ok: true }); });
  api.post('/admin/password', loginLimit, async (req, res) => { res.json(await auth.changeAdminPassword(res, req.admin, req.body)); });
  api.post('/admin/uploads', express.raw({ type: 'image/*', limit: '6mb' }), (req, res) => {
    const ext = Buffer.isBuffer(req.body) ? sniffImage(req.body) : null;
    if (!ext) throw new AppError(400, 'Subí una imagen JPG, PNG o WebP.');
    const name = `${randomBytes(12).toString('hex')}.${ext}`;
    writeFileSync(join(uploads, name), req.body, { flag: 'wx' });
    res.json({ url: `/uploads/${name}` });
  });
  api.post('/admin/backup', (req, res) => { createBackup(db, config.dataDir); res.json({ ok: true }); });
  mount(api, adminRoutes(store));
  api.use((req, res, next) => next(new AppError(404, 'Esa ruta no existe.')));

  app.use('/api', api);
  app.use('/uploads', express.static(uploads, { immutable: true, maxAge: '365d', index: false }), (req, res) => { res.sendStatus(404); });

  const dist = join(config.root, 'dist');
  if (existsSync(join(dist, 'index.html'))) {
    app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '365d' }), (req, res) => { res.sendStatus(404); });
    app.use(express.static(dist, { maxAge: '1d', index: false }));
    app.get('/{*path}', (req, res, next) => {
      if (/\.\w{2,5}$/.test(req.path)) return next();
      res.set('Cache-Control', 'no-cache').sendFile(join(dist, 'index.html'));
    });
  }
  app.use((req, res) => { res.status(404).type('txt').send('No encontrado'); });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof AppError) return res.status(err.status).json({ error: err.message, fields: err.fields, ...err.extra });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'El archivo es demasiado grande.' });
    if (err.status && err.status < 500) return res.status(err.status).json({ error: 'La solicitud no es válida.' });
    console.error('[error]', req.method, req.path, err);
    res.status(500).json({ error: 'Algo falló de nuestro lado. Probá de nuevo.' });
  });

  return { app, store, repo, auth };
}
