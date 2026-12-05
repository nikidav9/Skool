import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOutstanding, hasTimeConflict, zonedDayBounds } from './domain.js';

test('outstanding balance uses charges and payments, but ignores expenses', () => {
  assert.equal(calculateOutstanding([
    { type: 'charge', amountMinor: 30_000 },
    { type: 'payment', amountMinor: 12_500 },
    { type: 'refund', amountMinor: 2_000 },
    { type: 'expense', amountMinor: 9_000 },
  ]), 19_500);
});

test('lesson overlap uses half-open intervals and permits adjacent bookings', () => {
  const existing = [{ startAt: '2026-12-05T10:00:00.000Z', endAt: '2026-12-05T11:00:00.000Z' }];
  assert.equal(hasTimeConflict({ startAt: '2026-12-05T10:30:00.000Z', endAt: '2026-12-05T11:30:00.000Z' }, existing), true);
  assert.equal(hasTimeConflict({ startAt: '2026-12-05T11:00:00.000Z', endAt: '2026-12-05T12:00:00.000Z' }, existing), false);
  assert.equal(hasTimeConflict({ startAt: '2026-12-05T12:00:00.000Z', endAt: '2026-12-05T12:00:00.000Z' }, existing), true);
});

test('organization-local day boundaries respect daylight-saving changes', () => {
  const spring = zonedDayBounds(new Date('2026-03-29T12:00:00.000Z'), 'Europe/Tirane');
  const autumn = zonedDayBounds(new Date('2026-10-25T12:00:00.000Z'), 'Europe/Tirane');
  assert.equal((spring.to.getTime() - spring.from.getTime()) / 3_600_000, 23);
  assert.equal((autumn.to.getTime() - autumn.from.getTime()) / 3_600_000, 25);
});
