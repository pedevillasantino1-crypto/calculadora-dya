// Contraseñas (scrypt con sal) y sesiones del lado del servidor.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { AppError, assertPassword, parseAccount } from '../shared/validation.js';

const derive = promisify(scrypt);
const PARAMS = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password.normalize('NFKC'), salt, 32, PARAMS);
  return `scrypt$${PARAMS.N}$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function verifyPassword(password, stored) {
  const [, N, salt, key] = stored.split('$');
  const expected = Buffer.from(key, 'base64');
  const got = await derive(String(password).normalize('NFKC'), Buffer.from(salt, 'base64'), 32, { ...PARAMS, N: Number(N) });
  return timingSafeEqual(got, expected);
}
// Se compara contra esto cuando el usuario no existe, para que tarde lo mismo.
const decoy = hashPassword(randomBytes(12).toString('hex'));

const sha = (t) => createHash('sha256').update(t).digest('hex');
const HOURS = { admin: 8, customer: 24 * 30 };
const COOKIE = { admin: 'mila_admin', customer: 'mila_cuenta' };

export function createAuth({ db, repo, secure }) {
  const readCookie = (req, name) => {
    for (const part of (req.headers.cookie ?? '').split(';')) {
      const [k, v] = part.trim().split('=');
      if (k === name) return v;
    }
    return null;
  };
  const setCookie = (res, kind, value, maxAge) =>
    res.append('Set-Cookie', `${COOKIE[kind]}=${value}; Path=/api; HttpOnly; SameSite=${kind === 'admin' ? 'Strict' : 'Lax'}; Max-Age=${maxAge}${secure ? '; Secure' : ''}`);

  function start(res, kind, subject) {
    const token = randomBytes(32).toString('base64url');
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(sha(token), kind, subject, Date.now() + HOURS[kind] * 36e5);
    setCookie(res, kind, token, HOURS[kind] * 3600);
  }
  function current(req, kind) {
    const token = readCookie(req, COOKIE[kind]);
    if (!token) return null;
    return db.prepare('SELECT subject FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?').get(sha(token), kind, Date.now())?.subject ?? null;
  }
  function end(req, res, kind) {
    const token = readCookie(req, COOKIE[kind]);
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
    setCookie(res, kind, '', 0);
  }

  const adminRow = (u) => db.prepare('SELECT * FROM admins WHERE username = ?').get(u);
  async function setAdminPassword(username, password) {
    assertPassword(password);
    const hash = await hashPassword(password);
    db.prepare('INSERT INTO admins VALUES (?,?,?) ON CONFLICT (username) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at')
      .run(username, hash, new Date().toISOString());
    db.prepare("DELETE FROM sessions WHERE kind = 'admin' AND subject = ?").run(username);
  }
  async function loginAdmin(res, body) {
    const username = String(body?.username ?? '').trim();
    const row = adminRow(username);
    const ok = await verifyPassword(String(body?.password ?? '').slice(0, 200), row?.password_hash ?? await decoy);
    if (!row || !ok) throw new AppError(401, 'Usuario o contraseña incorrectos.');
    start(res, 'admin', username);
    return { username };
  }
  async function changeAdminPassword(res, username, body) {
    if (!await verifyPassword(String(body?.current ?? '').slice(0, 200), adminRow(username).password_hash)) {
      throw new AppError(400, 'La contraseña actual no es correcta.', { current: 'No coincide.' });
    }
    await setAdminPassword(username, body?.password);
    start(res, 'admin', username);
    return { ok: true };
  }

  const pub = (c) => ({ id: c.id, email: c.email, name: c.name, phone: c.phone, city: c.city, province: c.province });
  const findCustomer = (email) => repo.customers.all().find((c) => c.email === email);
  async function register(res, body) {
    const { email, password, name } = parseAccount(body, { register: true });
    const passwordHash = await hashPassword(password);
    const customer = repo.tx(() => {
      const prev = findCustomer(email);
      if (prev?.passwordHash) throw new AppError(409, 'Ya hay una cuenta con ese correo. Iniciá sesión.');
      // No se heredan datos de compras hechas como invitado: el correo no está verificado.
      const doc = { id: prev?.id ?? `c-${randomBytes(8).toString('hex')}`, email, name, phone: '', city: '', province: '', createdAt: prev?.createdAt ?? new Date().toISOString(), passwordHash };
      repo.customers.put(doc);
      return doc;
    });
    start(res, 'customer', customer.id);
    return pub(customer);
  }
  async function loginCustomer(res, body) {
    const { email, password } = parseAccount(body);
    const customer = findCustomer(email);
    const ok = await verifyPassword(password.slice(0, 200), customer?.passwordHash ?? await decoy);
    if (!customer?.passwordHash || !ok) throw new AppError(401, 'Correo o contraseña incorrectos.');
    start(res, 'customer', customer.id);
    return pub(customer);
  }
  const customerFrom = (req) => {
    const id = current(req, 'customer');
    const c = id ? repo.customers.get(id) : null;
    return c ? pub(c) : null;
  };

  return {
    adminFrom: (req) => current(req, 'admin'), end, loginAdmin, changeAdminPassword, setAdminPassword,
    hasAdmin: () => Boolean(db.prepare('SELECT 1 FROM admins LIMIT 1').get()),
    register, loginCustomer, customerFrom,
  };
}
