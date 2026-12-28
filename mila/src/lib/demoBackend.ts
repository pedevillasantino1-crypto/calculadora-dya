// VERSIÓN DEMO SIN SERVIDOR. Corre la misma lógica de negocio que el backend, pero
// guarda todo en este navegador. El acceso al panel acá es solo una muestra: no
// protege nada. La autenticación real está en server/auth.js.
// @ts-expect-error módulo JavaScript sin declaraciones
import { createStore } from '../../shared/store.js';
// @ts-expect-error módulo JavaScript sin declaraciones
import { createMemoryRepo } from '../../shared/memoryRepo.js';
// @ts-expect-error módulo JavaScript sin declaraciones
import { adminRoutes, publicRoutes } from '../../shared/routes.js';
// @ts-expect-error módulo JavaScript sin declaraciones
import { AppError, parseAccount } from '../../shared/validation.js';
import { ApiError, storage } from './api';

const KEY = 'mila-demo-v1';
const repo = createMemoryRepo(storage.get<any>(KEY, null), (data: unknown) => { storage.set(KEY, data); });
const store = createStore(repo);
store.seed();
const session = storage.get<{ admin: string | null; customer: string | null }>('mila-demo-sesion', { admin: null, customer: null });
const remember = () => storage.set('mila-demo-sesion', session);
const account = () => {
  const c = session.customer ? repo.customers.get(session.customer) : null;
  return c ? { id: c.id, email: c.email, name: c.name, phone: c.phone, city: c.city, province: c.province } : null;
};
const asDataUrl = (blob: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob);
});

const extra: [string, string, (c: any) => any][] = [
  ['POST', '/orders/:code/pay', () => ({ mode: 'demo' })],
  ['GET', '/account', () => { const a = account(); return { account: a, orders: a ? store.accountOrders(a.id) : [] }; }],
  ['POST', '/account/logout', () => { session.customer = null; remember(); }],
  ['POST', '/account/register', (c) => {
    const { email, name } = parseAccount(c.body, { register: true });
    const prev = repo.customers.all().find((x: any) => x.email === email);
    if (prev?.passwordHash) throw new AppError(409, 'Ya hay una cuenta con ese correo. Iniciá sesión.');
    // En la demo la contraseña no se guarda.
    const doc = { id: prev?.id ?? `c-${crypto.randomUUID()}`, email, name, phone: '', city: '', province: '', createdAt: new Date().toISOString(), passwordHash: 'demo' };
    repo.customers.put(doc); session.customer = doc.id; remember();
    return account();
  }],
  ['POST', '/account/login', (c) => {
    const { email } = parseAccount(c.body);
    const found = repo.customers.all().find((x: any) => x.email === email && x.passwordHash);
    if (!found) throw new AppError(401, 'No hay una cuenta de prueba con ese correo. Creá una.');
    session.customer = found.id; remember();
    return account();
  }],
  ['POST', '/admin/login', (c) => {
    if (c.body?.username !== 'admin' || c.body?.password !== 'demo') throw new AppError(401, 'Usuario o contraseña incorrectos.');
    session.admin = 'admin'; remember();
    return { username: 'admin' };
  }],
  ['GET', '/admin/session', () => ({ username: session.admin })],
  ['POST', '/admin/logout', () => { session.admin = null; remember(); }],
  ['POST', '/admin/password', () => { throw new AppError(400, 'En la versión demo no se puede cambiar la contraseña.'); }],
  ['POST', '/admin/backup', () => { throw new AppError(400, 'Las copias de seguridad requieren el servidor.'); }],
  ['POST', '/admin/uploads', async (c) => ({ url: await asDataUrl(c.body) })],
];
const routes = [...extra, ...publicRoutes(store), ...adminRoutes(store)].map(([method, path, handler]) => {
  const names: string[] = [];
  const re = new RegExp(`^${path.replace(/:(\w+)/g, (_: string, n: string) => { names.push(n); return '([^/]+)'; })}$`);
  return { method, re, names, handler };
});

export async function demoRequest(method: string, url: string, body?: unknown) {
  const [path, qs] = url.split('?');
  await new Promise((r) => setTimeout(r, 60));
  try {
    if (path.startsWith('/admin/') && !['/admin/login', '/admin/session'].includes(path) && !session.admin) throw new AppError(401, 'Iniciá sesión para continuar.');
    for (const r of routes) {
      const m = r.method === method ? r.re.exec(path) : null;
      if (!m) continue;
      const params = Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
      const payload = body instanceof Blob ? body : body === undefined ? undefined : structuredClone(body);
      return await r.handler({ params, query: Object.fromEntries(new URLSearchParams(qs)), body: payload, account: account() });
    }
    throw new AppError(404, 'Esa ruta no existe.');
  } catch (e: any) {
    if (e instanceof AppError) throw new ApiError((e as any).status, (e as Error).message, (e as any).fields, (e as any).extra ?? {});
    throw e;
  }
}
