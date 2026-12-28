// Crea o cambia la contraseña del administrador: npm run admin:clave
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { loadConfig } from '../config.js';
import { createSqliteRepo, openDatabase } from '../db/sqliteRepo.js';
import { createAuth } from '../auth.js';

const config = loadConfig();
const db = openDatabase(join(config.dataDir, 'mila.db'));
const password = config.adminPassword || randomBytes(12).toString('base64url');
await createAuth({ db, repo: createSqliteRepo(db), secure: false }).setAdminPassword(config.adminUser, password);
console.log(`Usuario: ${config.adminUser}`);
console.log(config.adminPassword ? 'Contraseña: la de ADMIN_PASSWORD en .env' : `Contraseña nueva: ${password}`);
