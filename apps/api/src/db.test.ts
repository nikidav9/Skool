import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createDatabase } from './db.js';

test('file database migrates v1 to v2 once, preserves sessions and survives a reopen', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'tutorspace-migration-'));
  const location = join(directory, 'migration.sqlite');
  t.after(() => rmSync(directory, { recursive: true, force: true }));

  const legacyDb = new DatabaseSync(location);
  legacyDb.exec('PRAGMA foreign_keys = ON;');
  legacyDb.exec(readFileSync(new URL('../migrations/001_init.sql', import.meta.url), 'utf8'));
  legacyDb.prepare(
    `INSERT INTO users (id, email, full_name, password_hash, created_at)
     VALUES ('user-1', 'migration@example.test', 'Migration Test', 'synthetic-hash', '2026-01-01T00:00:00.000Z')`,
  ).run();
  legacyDb.prepare(
    `INSERT INTO organizations (id, name, type, created_at)
     VALUES ('org-1', 'Migration Workspace', 'private_tutor', '2026-01-01T00:00:00.000Z')`,
  ).run();
  legacyDb.prepare(
    `INSERT INTO organization_members (organization_id, user_id, role, created_at)
     VALUES ('org-1', 'user-1', 'owner', '2026-01-01T00:00:00.000Z')`,
  ).run();
  const legacyCsrfHash = 'a'.repeat(64);
  legacyDb.prepare(
    `INSERT INTO sessions (id, user_id, organization_id, token_hash, csrf_hash, expires_at, created_at)
     VALUES ('session-1', 'user-1', 'org-1', ?, ?, '2099-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
  ).run('b'.repeat(64), legacyCsrfHash);
  legacyDb.close();

  const migratedDb = createDatabase(location);
  try {
    assert.equal((migratedDb.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 2);
    const migratedSession = migratedDb.prepare('SELECT id, csrf_hash, csrf_token FROM sessions').get() as {
      id: string; csrf_hash: string; csrf_token: string;
    };
    assert.equal(migratedSession.id, 'session-1');
    assert.equal(migratedSession.csrf_hash, legacyCsrfHash);
    assert.equal(migratedSession.csrf_token, legacyCsrfHash);
    migratedDb.prepare(
      `INSERT INTO students (id, organization_id, full_name, subject, created_at, updated_at)
       VALUES ('student-1', 'org-1', 'Synthetic Student', 'Math', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
    ).run();
  } finally {
    migratedDb.close();
  }

  const reopenedDb = createDatabase(location);
  try {
    assert.equal((reopenedDb.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 2);
    assert.equal((reopenedDb.prepare("SELECT COUNT(*) AS count FROM sessions WHERE id = 'session-1'").get() as { count: number }).count, 1);
    assert.equal((reopenedDb.prepare("SELECT full_name FROM students WHERE id = 'student-1'").get() as { full_name: string }).full_name, 'Synthetic Student');
    assert.deepEqual(reopenedDb.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    reopenedDb.close();
  }
});
