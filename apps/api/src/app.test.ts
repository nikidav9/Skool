import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';
import { createDatabase } from './db.js';
import { DEMO_EMAIL, DEMO_PASSWORD, seedDemo } from './seed.js';

interface Account {
  cookie: string;
  csrfToken: string;
}

async function addressOf(server: ReturnType<ReturnType<typeof createApp>['listen']>): Promise<string> {
  if (!server.listening) await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return `http://127.0.0.1:${address.port}`;
}

test('tutor vertical slice: auth, tenant isolation, lesson billing, homework review and idempotent payment', async (t) => {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    db.close();
  });
  const base = await addressOf(server);

  async function register(email: string, fullName: string): Promise<Account> {
    const response = await fetch(`${base}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, fullName, password: 'CorrectHorseBattery!42', organizationName: `${fullName} Studio`, timezone: 'Europe/Tirane' }),
    });
    assert.equal(response.status, 201);
    const payload = await response.json() as { csrfToken: string; user: { email: string }; organization: { id: string } };
    assert.equal(payload.user.email, email);
    assert.ok(payload.organization.id);
    const setCookie = response.headers.get('set-cookie');
    assert.ok(setCookie);
    assert.ok(setCookie.startsWith('tutorspace_session='));
    return { cookie: setCookie.split(';')[0]!, csrfToken: payload.csrfToken };
  }

  async function api(account: Account, path: string, options: { method?: string; body?: unknown; csrf?: boolean } = {}) {
    const method = options.method ?? 'GET';
    const headers: Record<string, string> = { cookie: account.cookie };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (method !== 'GET' && options.csrf !== false) headers['x-csrf-token'] = account.csrfToken;
    const response = await fetch(`${base}/api/v1${path}`, {
      method,
      headers,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
    const text = await response.text();
    return { response, payload: text ? JSON.parse(text) as Record<string, any> : undefined };
  }

  const tutor = await register('tutor@example.test', 'Ирина Петрова');
  const otherTutor = await register('other@example.test', 'Другой преподаватель');
  const firstTab = await api(tutor, '/auth/me');
  const secondTab = await api(tutor, '/auth/me');
  assert.equal(firstTab.payload!.csrfToken, secondTab.payload!.csrfToken);

  const csrfFailure = await api(tutor, '/students', {
    method: 'POST',
    csrf: false,
    body: { fullName: 'Проверка CSRF', subject: 'Математика', hourlyRateMinor: 100_000 },
  });
  assert.equal(csrfFailure.response.status, 403);

  const createdStudent = await api(tutor, '/students', {
    method: 'POST',
    body: { fullName: 'Мария Тестова', email: 'maria@example.test', subject: 'Математика', level: '7 класс', status: 'active', hourlyRateMinor: 280_000 },
  });
  assert.equal(createdStudent.response.status, 201);
  const studentId = createdStudent.payload!.id as string;

  const crossTenantRead = await api(otherTutor, `/students/${studentId}`);
  assert.equal(crossTenantRead.response.status, 404);

  const startAt = new Date(Date.now() - 3 * 60 * 60 * 1000);
  const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
  const lesson = await api(tutor, '/lessons', {
    method: 'POST',
    body: { studentId, title: 'Линейные уравнения', startAt: startAt.toISOString(), endAt: endAt.toISOString(), priceMinor: 280_000 },
  });
  assert.equal(lesson.response.status, 201);
  const lessonId = lesson.payload!.id as string;

  const overlappingLesson = await api(tutor, '/lessons', {
    method: 'POST',
    body: {
      studentId,
      title: 'Конфликт расписания',
      startAt: new Date(startAt.getTime() + 20 * 60 * 1000).toISOString(),
      endAt: new Date(endAt.getTime() + 20 * 60 * 1000).toISOString(),
      priceMinor: 280_000,
    },
  });
  assert.equal(overlappingLesson.response.status, 409);

  const futureStart = new Date(Date.now() + 4 * 60 * 60 * 1000);
  const futureLesson = await api(tutor, '/lessons', {
    method: 'POST',
    body: { studentId, title: 'Урок в будущем', startAt: futureStart.toISOString(), endAt: new Date(futureStart.getTime() + 60 * 60 * 1000).toISOString(), priceMinor: 280_000 },
  });
  assert.equal(futureLesson.response.status, 201);
  const prematureComplete = await api(tutor, `/lessons/${futureLesson.payload!.id}/complete`, { method: 'POST', body: {} });
  assert.equal(prematureComplete.response.status, 409);
  assert.equal(prematureComplete.payload!.error.code, 'LESSON_NOT_FINISHED');

  const firstComplete = await api(tutor, `/lessons/${lessonId}/complete`, { method: 'POST', body: {} });
  const secondComplete = await api(tutor, `/lessons/${lessonId}/complete`, { method: 'POST', body: {} });
  assert.equal(firstComplete.response.status, 200);
  assert.equal(secondComplete.response.status, 200);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM ledger_entries WHERE lesson_id = ? AND type = 'charge'").get(lessonId)?.count, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM outbox_events WHERE event_type = 'LessonCompleted'").get()?.count, 1);

  const homework = await api(tutor, '/homework', {
    method: 'POST',
    body: { studentId, title: 'Практика: уравнения', description: 'Решите 5 заданий и приложите решение.', dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), maxScore: 10 },
  });
  assert.equal(homework.response.status, 201);
  const homeworkId = homework.payload!.id as string;
  const markSubmitted = await api(tutor, `/homework/${homeworkId}/mark-submitted`, { method: 'POST', body: {} });
  assert.equal(markSubmitted.response.status, 200);
  assert.equal(markSubmitted.payload!.status, 'in_review');
  const review = await api(tutor, `/homework/${homeworkId}/review`, {
    method: 'POST',
    body: { score: 9, feedback: 'Хорошая работа, одна небольшая ошибка в записи.', needsRevision: false },
  });
  assert.equal(review.response.status, 200);
  assert.equal(review.payload!.status, 'graded');
  assert.equal(review.payload!.score, 9);

  const paymentBody = { studentId, amountMinor: 100_000, method: 'bank_transfer', note: 'Частичная оплата за урок', idempotencyKey: 'integration-test-payment-01' };
  const payment = await api(tutor, '/finance/payments', { method: 'POST', body: paymentBody });
  const replay = await api(tutor, '/finance/payments', { method: 'POST', body: paymentBody });
  assert.equal(payment.response.status, 201);
  assert.equal(replay.response.status, 200);
  assert.equal(replay.payload!.idempotentReplay, true);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM ledger_entries WHERE idempotency_key = 'payment:integration-test-payment-01'").get()?.count, 1);
  const reusedKey = await api(tutor, '/finance/payments', { method: 'POST', body: { ...paymentBody, amountMinor: 200_000 } });
  assert.equal(reusedKey.response.status, 409);

  const prepaymentStudent = await api(tutor, '/students', {
    method: 'POST',
    body: { fullName: 'Предоплата Тестова', subject: 'Английский', status: 'active', hourlyRateMinor: 250_000 },
  });
  const prepayment = await api(tutor, '/finance/payments', {
    method: 'POST',
    body: { studentId: prepaymentStudent.payload!.id, amountMinor: 50_000, method: 'cash', note: 'Аванс', idempotencyKey: 'integration-test-prepayment-02' },
  });
  assert.equal(prepayment.response.status, 201);

  const finance = await api(tutor, '/finance/summary');
  assert.equal(finance.response.status, 200);
  assert.equal(finance.payload!.outstandingMinor, 180_000);
  assert.equal(finance.payload!.creditBalanceMinor, 50_000);
  assert.equal(finance.payload!.incomeMonthMinor, 150_000);
});

test('demo seed is synthetic, repeatable, and supports sign-in', async (t) => {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    db.close();
  });
  const base = await addressOf(server);
  await seedDemo(db);
  const firstCount = (db.prepare('SELECT COUNT(*) AS count FROM students').get() as { count: number }).count;
  await seedDemo(db);
  assert.equal((db.prepare('SELECT COUNT(*) AS count FROM students').get() as { count: number }).count, firstCount);

  const response = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  });
  assert.equal(response.status, 200);
  const payload = await response.json() as { user: { email: string }; csrfToken: string };
  assert.equal(payload.user.email, DEMO_EMAIL);
  assert.ok(payload.csrfToken.length > 20);
});
