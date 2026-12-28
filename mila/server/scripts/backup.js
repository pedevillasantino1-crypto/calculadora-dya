import { join } from 'node:path';
import { loadConfig } from '../config.js';
import { openDatabase } from '../db/sqliteRepo.js';
import { createBackup } from '../backup.js';

const { dataDir } = loadConfig();
console.log('Copia creada en', createBackup(openDatabase(join(dataDir, 'mila.db')), dataDir));
