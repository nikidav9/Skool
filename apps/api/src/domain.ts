import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';
import { transaction } from './db.js';

export interface MoneyEntry {
  type: 'charge' | 'payment' | 'refund' | 'expense';
  amountMinor: number;
}

export function calculateOutstanding(entries: MoneyEntry[]): number {
  return entries.reduce((balance, entry) => {
    if (entry.type === 'charge' || entry.type === 'refund') return balance + entry.amountMinor;
    if (entry.type === 'payment') return balance - entry.amountMinor;
    return balance;
  }, 0);
}

export function hasTimeConflict(
  candidate: { startAt: string; endAt: string },
  existing: Array<{ startAt: string; endAt: string }>,
): boolean {
  const start = Date.parse(candidate.startAt);
  const end = Date.parse(candidate.endAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return true;
  return existing.some((lesson) => {
    const existingStart = Date.parse(lesson.startAt);
    const existingEnd = Date.parse(lesson.endAt);
    return start < existingEnd && end > existingStart;
  });
}

function localParts(instant: Date, timezone: string): Record<string, number> {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  return Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]));
}

function offsetAt(instant: Date, timezone: string): number {
  const parts = localParts(instant, timezone);
  return Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour!, parts.minute!, parts.second!) - instant.getTime();
}

function zonedMidnight(year: number, monthIndex: number, day: number, timezone: string): Date {
  const localMidnightAsUtc = Date.UTC(year, monthIndex, day);
  let guess = new Date(localMidnightAsUtc);
  guess = new Date(localMidnightAsUtc - offsetAt(guess, timezone));
  guess = new Date(localMidnightAsUtc - offsetAt(guess, timezone));
  return guess;
}

export function zonedDayBounds(date: Date, timezone: string): { from: Date; to: Date } {
  const parts = localParts(date, timezone);
  const from = zonedMidnight(parts.year!, parts.month! - 1, parts.day!, timezone);
  const to = zonedMidnight(parts.year!, parts.month! - 1, parts.day! + 1, timezone);
  return { from, to };
}

export function zonedMonthBounds(date: Date, timezone: string, monthOffset = 0): { from: Date; to: Date } {
  const parts = localParts(date, timezone);
  const from = zonedMidnight(parts.year!, parts.month! - 1 + monthOffset, 1, timezone);
  const to = zonedMidnight(parts.year!, parts.month! + monthOffset, 1, timezone);
  return { from, to };
}

export function addAuditLog(
  db: Db,
  input: { organizationId: string; actorUserId: string; action: string; resourceType: string; resourceId: string },
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, organization_id, actor_user_id, action, resource_type, resource_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(randomUUID(), input.organizationId, input.actorUserId, input.action, input.resourceType, input.resourceId, new Date().toISOString());
}

export function addOutboxEvent(
  db: Db,
  input: { id?: string; eventType: string; organizationId: string; payload: Record<string, unknown> },
): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO outbox_events (id, event_type, event_version, organization_id, payload_json, status, attempts, next_attempt_at, created_at)
     VALUES (?, ?, 1, ?, ?, 'pending', 0, ?, ?)`,
  ).run(input.id ?? randomUUID(), input.eventType, input.organizationId, JSON.stringify(input.payload), now, now);
}

export function inTransaction<T>(db: Db, work: () => T): T {
  return transaction(db, work);
}
