// Copias de seguridad: base de datos completa y consistente + fotos subidas.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const KEEP = 14;
const NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}$/;

export function createBackup(db, dataDir) {
  const dir = join(dataDir, 'backups');
  const name = new Date().toISOString().replace(/[:.]/g, '-').replace('Z', '');
  const target = join(dir, name);
  mkdirSync(target, { recursive: true });
  db.prepare('VACUUM INTO ?').run(join(target, 'mila.db'));
  if (existsSync(join(dataDir, 'uploads'))) cpSync(join(dataDir, 'uploads'), join(target, 'uploads'), { recursive: true });
  // Solo se depuran carpetas creadas por esta función.
  const old = readdirSync(dir).filter((f) => NAME.test(f)).sort().slice(0, -KEEP);
  for (const f of old) rmSync(join(dir, f), { recursive: true });
  return target;
}
