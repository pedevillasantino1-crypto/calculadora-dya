import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { loadConfig } from './config.js';
import { openDatabase } from './db/sqliteRepo.js';
import { createApp } from './app.js';
import { createBackup } from './backup.js';

const config = loadConfig();
const db = openDatabase(join(config.dataDir, 'mila.db'));
const { app, auth } = createApp({ db, config });

if (!auth.hasAdmin()) {
  const password = config.adminPassword || randomBytes(12).toString('base64url');
  await auth.setAdminPassword(config.adminUser, password);
  console.log(`\n  Administrador creado → usuario: ${config.adminUser}`);
  console.log(config.adminPassword ? '  Contraseña: la que definiste en ADMIN_PASSWORD.' : `  Contraseña: ${password}\n  Guardala ahora: no se vuelve a mostrar. Para cambiarla: npm run admin:clave`);
}

const server = app.listen(config.port, (err) => {
  if (err) { console.error(`No se pudo usar el puerto ${config.port}: ${err.message}`); process.exit(1); }
  console.log(`\n  MILA · API en http://localhost:${config.port}  ·  pagos: ${config.mercadoPago.accessToken ? 'Mercado Pago' : 'demostración'}\n`);
});

if (config.backupHours > 0) {
  setInterval(() => {
    try { console.log('[copia de seguridad]', createBackup(db, config.dataDir)); } catch (e) { console.error('[copia de seguridad] falló:', e.message); }
  }, config.backupHours * 36e5).unref();
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); });
