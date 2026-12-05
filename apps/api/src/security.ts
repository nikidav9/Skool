import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import * as argon2 from 'argon2';
import type { Response } from 'express';
import type { Db } from './db.js';

export const SESSION_COOKIE = 'tutorspace_session';
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(passwordHash, password);
  } catch {
    return false;
  }
}

export function createCsrfToken(): string {
  return randomBytes(32).toString('base64url');
}

export function createSession(
  db: Db,
  input: { userId: string; organizationId: string },
  response: Response,
): { csrfToken: string; sessionId: string } {
  const sessionId = randomUUID();
  const rawToken = randomBytes(32).toString('base64url');
  const csrfToken = createCsrfToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  db.prepare(
    `INSERT INTO sessions (id, user_id, organization_id, token_hash, csrf_hash, csrf_token, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(sessionId, input.userId, input.organizationId, sha256(rawToken), sha256(csrfToken), csrfToken, expiresAt, now.toISOString());

  response.cookie(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
  return { csrfToken, sessionId };
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

export function safeEqual(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}
