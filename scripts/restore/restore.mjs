import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [sourceArgument, targetArgument] = process.argv.slice(2);
if (!sourceArgument || !targetArgument) {
  console.error('Usage: npm run restore -- <backup-file.sqlite> <new-target-file.sqlite>');
  process.exit(2);
}
const source = resolve(sourceArgument);
const target = resolve(targetArgument);
if (!existsSync(source)) throw new Error(`Backup does not exist: ${source}`);
if (existsSync(target)) throw new Error(`Target already exists; restore never overwrites: ${target}`);
mkdirSync(dirname(target), { recursive: true });
copyFileSync(source, target, 1);

try {
  const database = new DatabaseSync(target, { readOnly: true });
  try {
    const integrity = database.prepare('PRAGMA integrity_check').get();
    if (!integrity || Object.values(integrity)[0] !== 'ok') throw new Error('Restored DB failed integrity_check.');
    if (database.prepare('PRAGMA foreign_key_check').all().length > 0) throw new Error('Restored DB failed foreign_key_check.');
    const version = database.prepare('PRAGMA user_version').get();
    console.log(`Restored isolated copy: ${target}; schema version ${Object.values(version ?? {})[0] ?? 'unknown'}.`);
  } finally {
    database.close();
  }
} catch (error) {
  console.error(`Restore validation failed. Remove the incomplete target manually: ${target}`);
  throw error;
}
console.log('Prototype limitation: this is a local SQLite restore check, not the required encrypted PostgreSQL restore drill.');
