import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
if (existsSync(resolve(root, '.env'))) process.loadEnvFile(resolve(root, '.env'));
const env = process.env;

export function loadConfig(overrides = {}) {
  const dataDir = resolve(root, env.DATA_DIR || 'data');
  const cfg = {
    root, dataDir,
    port: Number(env.PORT || 4000),
    production: env.NODE_ENV === 'production',
    // URL pública del sitio. Con https, las cookies viajan solo cifradas.
    publicUrl: (env.PUBLIC_URL || '').replace(/\/$/, ''),
    trustProxy: Number(env.TRUST_PROXY || 0),
    adminUser: env.ADMIN_USER || 'admin',
    adminPassword: env.ADMIN_PASSWORD || '',
    backupHours: Number(env.BACKUP_HOURS ?? 24),
    mercadoPago: {
      accessToken: env.MP_ACCESS_TOKEN || '',
      webhookSecret: env.MP_WEBHOOK_SECRET || '',
      apiBase: env.MP_API_BASE || 'https://api.mercadopago.com',
    },
    ...overrides,
  };
  const mp = cfg.mercadoPago;
  if (mp.accessToken && (!mp.webhookSecret || !cfg.publicUrl.startsWith('https://')) && !cfg.allowInsecureMp) {
    throw new Error('Para usar Mercado Pago real hacen falta MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET y PUBLIC_URL con https.');
  }
  return cfg;
}
