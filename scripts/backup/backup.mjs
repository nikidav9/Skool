import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const databasePath = resolve(process.env.DB_PATH ?? './data/tutorspace.sqlite');
const backupDirectory = resolve(process.env.BACKUP_DIR ?? './backups');
if (!existsSync(databasePath)) throw new Error(`Database does not exist: ${databasePath}`);
mkdirSync(backupDirectory, { recursive: true });

const timestamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const destination = resolve(backupDirectory, `tutorspace-${timestamp}.sqlite`);
const quoteSql = (value) => value.replaceAll("'", "''");
const database = new DatabaseSync(databasePath);
try {
  const integrity = database.prepare('PRAGMA integrity_check').get();
  if (!integrity || Object.values(integrity)[0] !== 'ok') throw new Error('SQLite integrity_check failed; backup aborted.');
  if (database.prepare('PRAGMA foreign_key_check').all().length > 0) throw new Error('SQLite foreign_key_check failed; backup aborted.');
  database.exec(`VACUUM INTO '${quoteSql(destination)}'`);
} finally {
  database.close();
}

const backup = new DatabaseSync(destination, { readOnly: true });
try {
  const integrity = backup.prepare('PRAGMA integrity_check').get();
  if (!integrity || Object.values(integrity)[0] !== 'ok') throw new Error('Backup verification failed.');
  if (backup.prepare('PRAGMA foreign_key_check').all().length > 0) throw new Error('Backup foreign_key_check failed.');
} finally {
  backup.close();
}
console.log(`Verified local snapshot: ${destination}`);
console.log('Prototype limitation: this snapshot is not encrypted, off-site, rotated, or a production backup.');
