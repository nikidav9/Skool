import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

const migrations = [
  { version: 1, file: new URL('../migrations/001_init.sql', import.meta.url) },
  { version: 2, file: new URL('../migrations/002_stable_csrf_token.sql', import.meta.url) },
];

export function createDatabase(location = process.env.DB_PATH ?? './data/tutorspace.sqlite'): Db {
  const resolved = location === ':memory:' ? location : isAbsolute(location) ? location : resolve(location);
  if (resolved !== ':memory:') mkdirSync(dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  if (resolved !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');

  let currentVersion = Number((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version);
  for (const migration of migrations) {
    if (currentVersion >= migration.version) continue;
    const sql = readFileSync(migration.file, 'utf8');
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(sql);
      db.exec('COMMIT');
      currentVersion = migration.version;
    } catch (error) {
      db.exec('ROLLBACK');
      db.close();
      throw error;
    }
  }
  return db;
}

export function transaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
