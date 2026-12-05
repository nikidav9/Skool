import { randomUUID } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { z } from 'zod';
import type {
  AuthPayload,
  DashboardSummary,
  FinanceSummary,
  HomeworkItem,
  LedgerEntry,
  Lesson,
  OrganizationSummary,
  Student,
  UserSummary,
} from '../../../packages/contracts/src/index.js';
import type { Db } from './db.js';
import { addAuditLog, addOutboxEvent, inTransaction, zonedDayBounds, zonedMonthBounds } from './domain.js';
import { clearSessionCookie, createSession, safeEqual, SESSION_COOKIE, sha256, verifyPassword, hashPassword } from './security.js';

class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

interface AuthContext {
  sessionId: string;
  userId: string;
  email: string;
  fullName: string;
  locale: string;
  userTimezone: string;
  organizationId: string;
  organizationName: string;
  organizationType: 'private_tutor' | 'center';
  organizationTimezone: string;
  currency: string;
  role: 'owner' | 'center_admin' | 'teacher' | 'student' | 'parent' | 'system_admin';
  csrfToken: string;
}

interface AuthenticatedRequest extends Request {
  auth?: AuthContext;
}

interface StudentRow {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  level: string;
  status: Student['status'];
  hourly_rate_minor: number;
  balance_minor: number;
  private_notes?: string;
  created_at: string;
  updated_at?: string;
}

interface LessonRow {
  id: string;
  student_id: string;
  student_name: string;
  title: string;
  start_at: string;
  end_at: string;
  status: Lesson['status'];
  price_minor: number;
  created_at: string;
}

interface HomeworkRow {
  id: string;
  student_id: string;
  student_name: string;
  title: string;
  description: string;
  due_at: string;
  max_score: number;
  status: Exclude<HomeworkItem['status'], 'overdue'>;
  score: number | null;
  feedback: string | null;
  created_at: string;
}

interface LedgerRow {
  id: string;
  student_id: string;
  student_name: string;
  type: LedgerEntry['type'];
  amount_minor: number;
  currency: string;
  note: string;
  method: LedgerEntry['method'];
  created_at: string;
  idempotency_key?: string | null;
}

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const isoDateSchema = z.string().trim().refine((value) => {
  return Number.isFinite(Date.parse(value)) && /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
}, 'Укажите дату и часовой пояс (UTC или смещение).');
const timezoneSchema = z.string().trim().refine((value) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, 'Укажите корректную IANA-таймзону.');

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  password: z.string().min(12).max(128),
  organizationName: z.string().trim().min(2).max(120),
  timezone: timezoneSchema.optional().default('Europe/Tirane'),
});

const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
const studentSchema = z.object({
  fullName: z.string().trim().min(2).max(140),
  email: z.union([emailSchema, z.literal('')]).optional().transform((value) => value || null),
  phone: z.string().trim().max(40).optional().transform((value) => value || null),
  subject: z.string().trim().min(1).max(80),
  level: z.string().trim().max(100).optional().default(''),
  status: z.enum(['new', 'trial', 'active', 'paused', 'completed', 'archived']).default('new'),
  hourlyRateMinor: z.number().int().min(0).max(100_000_000).default(0),
  privateNotes: z.string().max(4000).optional().default(''),
});
const studentPatchSchema = z.object({
  fullName: z.string().trim().min(2).max(140).optional(),
  email: z.union([emailSchema, z.literal(''), z.null()]).optional().transform((value) => value === undefined ? undefined : value || null),
  phone: z.union([z.string().trim().max(40), z.literal(''), z.null()]).optional().transform((value) => value === undefined ? undefined : value || null),
  subject: z.string().trim().min(1).max(80).optional(),
  level: z.string().trim().max(100).optional(),
  status: z.enum(['new', 'trial', 'active', 'paused', 'completed', 'archived']).optional(),
  hourlyRateMinor: z.number().int().min(0).max(100_000_000).optional(),
  privateNotes: z.string().max(4000).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Укажите хотя бы одно поле.');
const lessonSchema = z.object({
  studentId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  startAt: isoDateSchema,
  endAt: isoDateSchema,
  priceMinor: z.number().int().min(0).max(100_000_000),
  notes: z.string().max(2000).optional().default(''),
}).refine((value) => Date.parse(value.startAt) < Date.parse(value.endAt), {
  message: 'Время окончания должно быть позже начала.',
  path: ['endAt'],
});
const homeworkSchema = z.object({
  studentId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().max(4000).optional().default(''),
  dueAt: isoDateSchema,
  maxScore: z.number().int().min(1).max(100_000).default(100),
});
const reviewSchema = z.object({
  score: z.number().int().min(0),
  feedback: z.string().trim().min(1).max(3000),
  needsRevision: z.boolean().default(false),
});
const paymentSchema = z.object({
  studentId: z.string().uuid(),
  amountMinor: z.number().int().min(1).max(100_000_000),
  method: z.enum(['cash', 'bank_transfer', 'sandbox']),
  note: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(120),
});

function issueDetails(error: z.ZodError): Array<{ field: string; message: string }> {
  return error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
}

function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'Проверьте заполнение формы.', issueDetails(result.error));
  return result.data;
}

function cookieValue(request: Request, name: string): string | null {
  const header = request.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return null;
}

function authOf(request: Request): AuthContext {
  const auth = (request as AuthenticatedRequest).auth;
  if (!auth) throw new AppError(401, 'UNAUTHENTICATED', 'Войдите в аккаунт, чтобы продолжить.');
  return auth;
}

function pathId(request: Request): string {
  const value = request.params.id;
  if (typeof value !== 'string' || !z.string().uuid().safeParse(value).success) {
    throw new AppError(400, 'INVALID_RESOURCE_ID', 'Идентификатор ресурса некорректен.');
  }
  return value;
}

function authPayload(auth: AuthContext, csrfToken: string): AuthPayload {
  const user: UserSummary = {
    id: auth.userId,
    email: auth.email,
    fullName: auth.fullName,
    locale: auth.locale,
    timezone: auth.userTimezone,
  };
  const organization: OrganizationSummary = {
    id: auth.organizationId,
    name: auth.organizationName,
    type: auth.organizationType,
    timezone: auth.organizationTimezone,
    currency: auth.currency,
    role: auth.role,
  };
  return { user, organization, csrfToken };
}

function readAuthContext(db: Db, rawToken: string): AuthContext | undefined {
  return db.prepare(
    `SELECT s.id AS sessionId, s.user_id AS userId, s.organization_id AS organizationId, s.csrf_token AS csrfToken,
            u.email AS email, u.full_name AS fullName, u.locale AS locale, u.timezone AS userTimezone,
            o.name AS organizationName, o.type AS organizationType, o.timezone AS organizationTimezone, o.currency AS currency,
            m.role AS role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN organizations o ON o.id = s.organization_id
       JOIN organization_members m ON m.user_id = u.id AND m.organization_id = o.id
      WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?
        AND u.status = 'active' AND m.status = 'active'`,
  ).get(sha256(rawToken), new Date().toISOString()) as AuthContext | undefined;
}

function requireAuth(db: Db) {
  return (request: Request, _response: Response, next: NextFunction) => {
    const rawToken = cookieValue(request, SESSION_COOKIE);
    if (!rawToken) return next(new AppError(401, 'UNAUTHENTICATED', 'Войдите в аккаунт, чтобы продолжить.'));
    const context = readAuthContext(db, rawToken);
    if (!context) return next(new AppError(401, 'UNAUTHENTICATED', 'Сессия завершена. Войдите снова.'));
    (request as AuthenticatedRequest).auth = context;
    return next();
  };
}

function requireCsrf(request: Request): void {
  const auth = authOf(request);
  const token = request.get('x-csrf-token');
  if (!token || !safeEqual(token, auth.csrfToken)) {
    throw new AppError(403, 'CSRF_VALIDATION_FAILED', 'Не удалось подтвердить запрос. Обновите страницу и повторите действие.');
  }
}

function createRateLimiter(limit: number, windowMs: number) {
  const windows = new Map<string, { count: number; resetAt: number }>();
  return (request: Request, response: Response, next: NextFunction) => {
    const key = request.ip ?? 'unknown';
    const now = Date.now();
    let state = windows.get(key);
    if (!state || state.resetAt <= now) {
      state = { count: 0, resetAt: now + windowMs };
      windows.set(key, state);
    }
    state.count += 1;
    response.setHeader('RateLimit-Limit', String(limit));
    response.setHeader('RateLimit-Remaining', String(Math.max(0, limit - state.count)));
    if (state.count > limit) return next(new AppError(429, 'RATE_LIMITED', 'Слишком много запросов. Попробуйте позже.'));
    return next();
  };
}

function makeCursor(createdAt: string, id: string): string {
  return Buffer.from(`${createdAt}\n${id}`).toString('base64url');
}

function readCursor(value: unknown): { createdAt: string; id: string } | undefined {
  if (typeof value !== 'string' || value.length > 400) return undefined;
  try {
    const [createdAt, id] = Buffer.from(value, 'base64url').toString('utf8').split('\n');
    if (!createdAt || !id || !Number.isFinite(Date.parse(createdAt))) return undefined;
    return { createdAt, id };
  } catch {
    return undefined;
  }
}

function limitFrom(value: unknown): number {
  if (typeof value !== 'string') return 25;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return 25;
  return Math.min(parsed, 100);
}

function mapStudent(row: StudentRow): Student {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    level: row.level,
    status: row.status,
    hourlyRateMinor: row.hourly_rate_minor,
    balanceMinor: row.balance_minor ?? 0,
    createdAt: row.created_at,
  };
}

function mapLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    title: row.title,
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    priceMinor: row.price_minor,
    createdAt: row.created_at,
  };
}

function mapHomework(row: HomeworkRow): HomeworkItem {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    title: row.title,
    description: row.description,
    dueAt: row.due_at,
    maxScore: row.max_score,
    status: row.status === 'assigned' && Date.parse(row.due_at) < Date.now() ? 'overdue' : row.status,
    score: row.score,
    feedback: row.feedback,
    isOverdue: row.status === 'assigned' && Date.parse(row.due_at) < Date.now(),
    createdAt: row.created_at,
  };
}

function mapLedger(row: LedgerRow): LedgerEntry {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    type: row.type,
    amountMinor: row.amount_minor,
    currency: row.currency,
    note: row.note,
    method: row.method,
    createdAt: row.created_at,
  };
}

function studentSelectSql(where: string): string {
  return `SELECT s.id, s.full_name, s.email, s.phone, s.subject, s.level, s.status,
                 s.hourly_rate_minor, s.private_notes, s.created_at, s.updated_at,
                 COALESCE((SELECT SUM(CASE WHEN le.type IN ('charge', 'refund') THEN le.amount_minor
                                          WHEN le.type = 'payment' THEN -le.amount_minor ELSE 0 END)
                             FROM ledger_entries le WHERE le.organization_id = s.organization_id AND le.student_id = s.id), 0) AS balance_minor
            FROM students s ${where}`;
}

function getStudent(db: Db, organizationId: string, studentId: string): StudentRow | undefined {
  return db.prepare(studentSelectSql('WHERE s.organization_id = ? AND s.id = ?')).get(organizationId, studentId) as StudentRow | undefined;
}

function getBalanceTotals(db: Db, organizationId: string): { outstandingMinor: number; creditBalanceMinor: number } {
  return db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN balance_minor > 0 THEN balance_minor ELSE 0 END), 0) AS outstandingMinor,
            COALESCE(SUM(CASE WHEN balance_minor < 0 THEN -balance_minor ELSE 0 END), 0) AS creditBalanceMinor
       FROM (
         SELECT student_id,
                SUM(CASE WHEN type IN ('charge', 'refund') THEN amount_minor
                         WHEN type = 'payment' THEN -amount_minor ELSE 0 END) AS balance_minor
           FROM ledger_entries WHERE organization_id = ? GROUP BY student_id
       ) AS student_balances`,
  ).get(organizationId) as { outstandingMinor: number; creditBalanceMinor: number };
}

function getLesson(db: Db, organizationId: string, lessonId: string): LessonRow | undefined {
  return db.prepare(
    `SELECT l.id, l.student_id, s.full_name AS student_name, l.title, l.start_at, l.end_at,
            l.status, l.price_minor, l.created_at
       FROM lessons l JOIN students s ON s.id = l.student_id AND s.organization_id = l.organization_id
      WHERE l.organization_id = ? AND l.id = ?`,
  ).get(organizationId, lessonId) as LessonRow | undefined;
}

function getHomework(db: Db, organizationId: string, homeworkId: string): HomeworkRow | undefined {
  return db.prepare(
    `SELECT h.id, h.student_id, s.full_name AS student_name, h.title, h.description, h.due_at,
            h.max_score, h.status, h.score, h.feedback, h.created_at
       FROM homework h JOIN students s ON s.id = h.student_id AND s.organization_id = h.organization_id
      WHERE h.organization_id = ? AND h.id = ?`,
  ).get(organizationId, homeworkId) as HomeworkRow | undefined;
}

function monthLabel(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('ru-RU', { month: 'short', timeZone: timezone }).format(date).replace('.', '');
}

function monthlyIncome(db: Db, organizationId: string, timezone: string): DashboardSummary['monthlyIncome'] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const offset = index - 5;
    const bounds = zonedMonthBounds(now, timezone, offset);
    const amount = db.prepare(
      `SELECT COALESCE(SUM(CASE WHEN type = 'payment' THEN amount_minor WHEN type = 'refund' THEN -amount_minor ELSE 0 END), 0) AS total
         FROM ledger_entries WHERE organization_id = ? AND created_at >= ? AND created_at < ?`,
    ).get(organizationId, bounds.from.toISOString(), bounds.to.toISOString()) as { total: number };
    const date = new Date(bounds.from);
    return { month: monthLabel(date, timezone), amountMinor: amount.total ?? 0 };
  });
}

function getFinanceSummary(db: Db, auth: AuthContext, limit = 25, cursor?: { createdAt: string; id: string }): FinanceSummary {
  const monthBounds = zonedMonthBounds(new Date(), auth.organizationTimezone);
  const monthAmounts = db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN type = 'payment' THEN amount_minor WHEN type = 'refund' THEN -amount_minor ELSE 0 END), 0) AS income,
            COALESCE(SUM(CASE WHEN type = 'charge' THEN amount_minor WHEN type = 'refund' THEN amount_minor ELSE 0 END), 0) AS charges
       FROM ledger_entries WHERE organization_id = ? AND created_at >= ? AND created_at < ?`,
  ).get(auth.organizationId, monthBounds.from.toISOString(), monthBounds.to.toISOString()) as { income: number; charges: number };
  const balances = getBalanceTotals(db, auth.organizationId);
  const cursorSql = cursor ? 'AND (le.created_at < ? OR (le.created_at = ? AND le.id < ?))' : '';
  const values: Array<string | number> = [auth.organizationId];
  if (cursor) values.push(cursor.createdAt, cursor.createdAt, cursor.id);
  values.push(limit + 1);
  const rows = db.prepare(
    `SELECT le.id, le.student_id, s.full_name AS student_name, le.type, le.amount_minor, le.currency,
            le.note, le.method, le.created_at
       FROM ledger_entries le JOIN students s ON s.id = le.student_id AND s.organization_id = le.organization_id
      WHERE le.organization_id = ? ${cursorSql}
      ORDER BY le.created_at DESC, le.id DESC LIMIT ?`,
  ).all(...values) as unknown as LedgerRow[];
  const pageRows = rows.slice(0, limit);
  const entries = pageRows.map(mapLedger);
  return {
    incomeMonthMinor: monthAmounts.income ?? 0,
    outstandingMinor: balances.outstandingMinor ?? 0,
    creditBalanceMinor: balances.creditBalanceMinor ?? 0,
    collectedMonthMinor: monthAmounts.income ?? 0,
    chargesMonthMinor: monthAmounts.charges ?? 0,
    entries,
    nextCursor: rows.length > limit && pageRows.length ? makeCursor(pageRows[pageRows.length - 1]!.created_at, pageRows[pageRows.length - 1]!.id) : null,
    monthlyIncome: monthlyIncome(db, auth.organizationId, auth.organizationTimezone),
  };
}

export function createApp(db: Db) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
  app.use(helmet({ contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false }));
  app.use((_request, response, next) => {
    response.locals.requestId = randomUUID();
    next();
  });
  app.use(express.json({ limit: '256kb', strict: true }));

  app.get('/api/v1/healthz', (_request, response) => {
    db.prepare('SELECT 1').get();
    response.json({ status: 'ok', service: 'tutorspace-api', version: '0.1.0' });
  });

  const authLimiter = createRateLimiter(20, 15 * 60 * 1000);
  const requireUser = requireAuth(db);

  app.post('/api/v1/auth/register', authLimiter, async (request, response) => {
    const input = parseBody(registerSchema, request.body);
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(input.email);
    if (existing) throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'Аккаунт с таким email уже существует.');
    const passwordHash = await hashPassword(input.password);
    const userId = randomUUID();
    const organizationId = randomUUID();
    const now = new Date().toISOString();
    inTransaction(db, () => {
      db.prepare(
        `INSERT INTO users (id, email, full_name, password_hash, status, locale, timezone, created_at)
         VALUES (?, ?, ?, ?, 'active', 'ru', ?, ?)`,
      ).run(userId, input.email, input.fullName, passwordHash, input.timezone, now);
      db.prepare(
        `INSERT INTO organizations (id, name, type, timezone, currency, created_at) VALUES (?, ?, 'private_tutor', ?, 'RUB', ?)`,
      ).run(organizationId, input.organizationName, input.timezone, now);
      db.prepare(
        `INSERT INTO organization_members (organization_id, user_id, role, status, created_at) VALUES (?, ?, 'owner', 'active', ?)`,
      ).run(organizationId, userId, now);
      addAuditLog(db, { organizationId, actorUserId: userId, action: 'account.registered', resourceType: 'organization', resourceId: organizationId });
    });
    const context: AuthContext = {
      sessionId: '', userId, email: input.email, fullName: input.fullName, locale: 'ru', userTimezone: input.timezone,
      organizationId, organizationName: input.organizationName, organizationType: 'private_tutor',
      organizationTimezone: input.timezone, currency: 'RUB', role: 'owner', csrfToken: '',
    };
    const session = createSession(db, { userId, organizationId }, response);
    response.status(201).json(authPayload(context, session.csrfToken));
  });

  app.post('/api/v1/auth/login', authLimiter, async (request, response) => {
    const input = parseBody(loginSchema, request.body);
    const user = db.prepare('SELECT id, email, full_name, password_hash, status, locale, timezone FROM users WHERE email = ?').get(input.email) as
      | { id: string; email: string; full_name: string; password_hash: string; status: string; locale: string; timezone: string }
      | undefined;
    if (!user || user.status !== 'active' || !(await verifyPassword(user.password_hash, input.password))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email или пароль указаны неверно.');
    }
    const membership = db.prepare(
      `SELECT o.id AS organization_id, o.name AS organization_name, o.type AS organization_type,
              o.timezone AS organization_timezone, o.currency, m.role
         FROM organization_members m JOIN organizations o ON o.id = m.organization_id
        WHERE m.user_id = ? AND m.status = 'active' ORDER BY m.created_at ASC LIMIT 1`,
    ).get(user.id) as
      | { organization_id: string; organization_name: string; organization_type: 'private_tutor' | 'center'; organization_timezone: string; currency: string; role: AuthContext['role'] }
      | undefined;
    if (!membership) throw new AppError(403, 'NO_ACTIVE_WORKSPACE', 'У аккаунта пока нет активного пространства.');
    const session = createSession(db, { userId: user.id, organizationId: membership.organization_id }, response);
    const context: AuthContext = {
      sessionId: '', userId: user.id, email: user.email, fullName: user.full_name, locale: user.locale,
      userTimezone: user.timezone, organizationId: membership.organization_id, organizationName: membership.organization_name,
      organizationType: membership.organization_type, organizationTimezone: membership.organization_timezone,
      currency: membership.currency, role: membership.role, csrfToken: '',
    };
    response.json(authPayload(context, session.csrfToken));
  });

  app.get('/api/v1/auth/me', requireUser, (request, response) => {
    const auth = authOf(request);
    response.json(authPayload(auth, auth.csrfToken));
  });

  app.post('/api/v1/auth/logout', requireUser, (request, response) => {
    requireCsrf(request);
    const auth = authOf(request);
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(new Date().toISOString(), auth.sessionId);
    clearSessionCookie(response);
    response.status(204).end();
  });

  app.get('/api/v1/dashboard/summary', requireUser, (request, response) => {
    const auth = authOf(request);
    const now = new Date();
    const day = zonedDayBounds(now, auth.organizationTimezone);
    const month = zonedMonthBounds(now, auth.organizationTimezone);
    const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const activeStudents = (db.prepare(
      `SELECT COUNT(*) AS count FROM students WHERE organization_id = ? AND status = 'active'`,
    ).get(auth.organizationId) as { count: number }).count;
    const lessonsToday = (db.prepare(
      `SELECT COUNT(*) AS count FROM lessons WHERE organization_id = ? AND status NOT IN ('cancelled', 'rescheduled') AND start_at >= ? AND start_at < ?`,
    ).get(auth.organizationId, day.from.toISOString(), day.to.toISOString()) as { count: number }).count;
    const monthIncome = (db.prepare(
      `SELECT COALESCE(SUM(CASE WHEN type = 'payment' THEN amount_minor WHEN type = 'refund' THEN -amount_minor ELSE 0 END), 0) AS total
         FROM ledger_entries WHERE organization_id = ? AND created_at >= ? AND created_at < ?`,
    ).get(auth.organizationId, month.from.toISOString(), month.to.toISOString()) as { total: number }).total;
    const balances = getBalanceTotals(db, auth.organizationId);
    const homeworkCount = (db.prepare(
      `SELECT COUNT(*) AS count FROM homework WHERE organization_id = ? AND status = 'in_review'`,
    ).get(auth.organizationId) as { count: number }).count;
    const lessonRows = db.prepare(
      `SELECT l.id, l.student_id, s.full_name AS student_name, l.title, l.start_at, l.end_at,
              l.status, l.price_minor, l.created_at
         FROM lessons l JOIN students s ON s.id = l.student_id AND s.organization_id = l.organization_id
        WHERE l.organization_id = ? AND l.status IN ('scheduled', 'confirmed', 'in_progress') AND l.start_at >= ? AND l.start_at < ?
        ORDER BY l.start_at ASC LIMIT 5`,
    ).all(auth.organizationId, now.toISOString(), weekEnd) as unknown as LessonRow[];
    const homeworkRows = db.prepare(
      `SELECT h.id, h.student_id, s.full_name AS student_name, h.title, h.description, h.due_at,
              h.max_score, h.status, h.score, h.feedback, h.created_at
         FROM homework h JOIN students s ON s.id = h.student_id AND s.organization_id = h.organization_id
        WHERE h.organization_id = ? AND h.status = 'in_review'
        ORDER BY h.updated_at DESC LIMIT 4`,
    ).all(auth.organizationId) as unknown as HomeworkRow[];
    const recentRows = db.prepare(`${studentSelectSql('WHERE s.organization_id = ?')} ORDER BY s.created_at DESC, s.id DESC LIMIT 5`)
      .all(auth.organizationId) as unknown as StudentRow[];
    const summary: DashboardSummary = {
      activeStudents,
      lessonsToday,
      monthIncomeMinor: monthIncome ?? 0,
      outstandingMinor: balances.outstandingMinor ?? 0,
      creditBalanceMinor: balances.creditBalanceMinor ?? 0,
      homeworkToReview: homeworkCount,
      upcomingLessons: lessonRows.map(mapLesson),
      homeworkToCheck: homeworkRows.map(mapHomework),
      recentStudents: recentRows.map(mapStudent),
      monthlyIncome: monthlyIncome(db, auth.organizationId, auth.organizationTimezone),
    };
    response.json(summary);
  });

  app.get('/api/v1/students', requireUser, (request, response) => {
    const auth = authOf(request);
    const limit = limitFrom(request.query.limit);
    const cursor = readCursor(request.query.cursor);
    if (request.query.cursor && !cursor) throw new AppError(400, 'INVALID_CURSOR', 'Маркер страницы некорректен.');
    const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 100) : '';
    const status = typeof request.query.status === 'string' ? request.query.status : '';
    const validStatuses = new Set(['new', 'trial', 'active', 'paused', 'completed', 'archived']);
    if (status && !validStatuses.has(status)) throw new AppError(400, 'INVALID_STATUS', 'Неизвестный статус ученика.');
    const conditions = ['s.organization_id = ?'];
    const values: Array<string | number> = [auth.organizationId];
    if (search) {
      conditions.push('(s.full_name LIKE ? OR s.subject LIKE ? OR COALESCE(s.email, \'\') LIKE ?)');
      const pattern = `%${search}%`;
      values.push(pattern, pattern, pattern);
    }
    if (status) {
      conditions.push('s.status = ?');
      values.push(status);
    }
    if (cursor) {
      conditions.push('(s.created_at < ? OR (s.created_at = ? AND s.id < ?))');
      values.push(cursor.createdAt, cursor.createdAt, cursor.id);
    }
    values.push(limit + 1);
    const rows = db.prepare(`${studentSelectSql(`WHERE ${conditions.join(' AND ')}`)} ORDER BY s.created_at DESC, s.id DESC LIMIT ?`)
      .all(...values) as unknown as StudentRow[];
    const page = rows.slice(0, limit).map(mapStudent);
    response.json({ items: page, nextCursor: rows.length > limit && page.length ? makeCursor(page[page.length - 1]!.createdAt, page[page.length - 1]!.id) : null });
  });

  app.get('/api/v1/students/:id', requireUser, (request, response) => {
    const auth = authOf(request);
    const student = getStudent(db, auth.organizationId, pathId(request));
    if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Ученик не найден.');
    response.json({ ...mapStudent(student), privateNotes: student.private_notes ?? '' });
  });

  app.post('/api/v1/students', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const input = parseBody(studentSchema, request.body);
    const now = new Date().toISOString();
    const id = randomUUID();
    inTransaction(db, () => {
      db.prepare(
        `INSERT INTO students (id, organization_id, full_name, email, phone, subject, level, status, hourly_rate_minor, private_notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, auth.organizationId, input.fullName, input.email, input.phone, input.subject, input.level, input.status, input.hourlyRateMinor, input.privateNotes, now, now);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'student.created', resourceType: 'student', resourceId: id });
      addOutboxEvent(db, { eventType: 'StudentCreated', organizationId: auth.organizationId, payload: { studentId: id } });
    });
    const student = getStudent(db, auth.organizationId, id)!;
    response.status(201).json(mapStudent(student));
  });

  app.patch('/api/v1/students/:id', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const input = parseBody(studentPatchSchema, request.body);
    const id = pathId(request);
    const existing = getStudent(db, auth.organizationId, id);
    if (!existing) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Ученик не найден.');
    const fields: Array<[keyof typeof input, string]> = [
      ['fullName', 'full_name'], ['email', 'email'], ['phone', 'phone'], ['subject', 'subject'],
      ['level', 'level'], ['status', 'status'], ['hourlyRateMinor', 'hourly_rate_minor'], ['privateNotes', 'private_notes'],
    ];
    const updates = fields.filter(([key]) => input[key] !== undefined);
    const assignments = updates.map(([, column]) => `${column} = ?`);
    const values: Array<string | number | null> = updates.map(([key]) => input[key] ?? null);
    assignments.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(auth.organizationId, id);
    inTransaction(db, () => {
      db.prepare(`UPDATE students SET ${assignments.join(', ')} WHERE organization_id = ? AND id = ?`).run(...values);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'student.updated', resourceType: 'student', resourceId: id });
    });
    response.json(mapStudent(getStudent(db, auth.organizationId, id)!));
  });

  app.get('/api/v1/lessons', requireUser, (request, response) => {
    const auth = authOf(request);
    const limit = limitFrom(request.query.limit);
    const from = typeof request.query.from === 'string' && Number.isFinite(Date.parse(request.query.from)) ? new Date(request.query.from).toISOString() : null;
    const to = typeof request.query.to === 'string' && Number.isFinite(Date.parse(request.query.to)) ? new Date(request.query.to).toISOString() : null;
    if ((request.query.from && !from) || (request.query.to && !to)) throw new AppError(400, 'INVALID_DATE_RANGE', 'Диапазон дат указан некорректно.');
    if (from && to && from >= to) throw new AppError(400, 'INVALID_DATE_RANGE', 'Начало периода должно быть раньше окончания.');
    const conditions = ['l.organization_id = ?'];
    const values: Array<string | number> = [auth.organizationId];
    if (from) { conditions.push('l.start_at >= ?'); values.push(from); }
    if (to) { conditions.push('l.start_at < ?'); values.push(to); }
    values.push(limit);
    const rows = db.prepare(
      `SELECT l.id, l.student_id, s.full_name AS student_name, l.title, l.start_at, l.end_at,
              l.status, l.price_minor, l.created_at
         FROM lessons l JOIN students s ON s.id = l.student_id AND s.organization_id = l.organization_id
        WHERE ${conditions.join(' AND ')} ORDER BY l.start_at ASC LIMIT ?`,
    ).all(...values) as unknown as LessonRow[];
    response.json({ items: rows.map(mapLesson) });
  });

  app.post('/api/v1/lessons', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const input = parseBody(lessonSchema, request.body);
    const student = getStudent(db, auth.organizationId, input.studentId);
    if (!student || student.status === 'archived') throw new AppError(404, 'STUDENT_NOT_FOUND', 'Ученик не найден или находится в архиве.');
    const now = new Date().toISOString();
    const id = randomUUID();
    const startAt = new Date(input.startAt).toISOString();
    const endAt = new Date(input.endAt).toISOString();
    inTransaction(db, () => {
      const conflict = db.prepare(
        `SELECT id FROM lessons WHERE organization_id = ? AND status IN ('scheduled', 'confirmed', 'in_progress')
          AND start_at < ? AND end_at > ? LIMIT 1`,
      ).get(auth.organizationId, endAt, startAt);
      if (conflict) throw new AppError(409, 'LESSON_TIME_CONFLICT', 'В это время уже запланирован другой урок.');
      db.prepare(
        `INSERT INTO lessons (id, organization_id, student_id, title, start_at, end_at, status, price_minor, notes, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?)`,
      ).run(id, auth.organizationId, input.studentId, input.title, startAt, endAt, input.priceMinor, input.notes, auth.userId, now, now);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'lesson.scheduled', resourceType: 'lesson', resourceId: id });
      addOutboxEvent(db, { eventType: 'LessonScheduled', organizationId: auth.organizationId, payload: { lessonId: id, studentId: input.studentId } });
    });
    response.status(201).json(mapLesson(getLesson(db, auth.organizationId, id)!));
  });

  app.post('/api/v1/lessons/:id/complete', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const lesson = getLesson(db, auth.organizationId, pathId(request));
    if (!lesson) throw new AppError(404, 'LESSON_NOT_FOUND', 'Урок не найден.');
    if (lesson.status === 'cancelled') throw new AppError(409, 'LESSON_CANCELLED', 'Отменённый урок нельзя завершить.');
    if (Date.parse(lesson.end_at) > Date.now()) throw new AppError(409, 'LESSON_NOT_FINISHED', 'Завершить урок можно после окончания запланированного времени.');
    const now = new Date().toISOString();
    inTransaction(db, () => {
      db.prepare(`UPDATE lessons SET status = 'completed', updated_at = ? WHERE organization_id = ? AND id = ?`).run(now, auth.organizationId, lesson.id);
      if (lesson.price_minor > 0) {
        db.prepare(
          `INSERT OR IGNORE INTO ledger_entries (id, organization_id, student_id, lesson_id, type, amount_minor, currency, note, method, idempotency_key, created_by, created_at)
           VALUES (?, ?, ?, ?, 'charge', ?, ?, ?, NULL, ?, ?, ?)`,
        ).run(randomUUID(), auth.organizationId, lesson.student_id, lesson.id, lesson.price_minor, auth.currency, `Начисление за урок: ${lesson.title}`, `lesson:${lesson.id}:charge`, auth.userId, now);
      }
      if (lesson.status !== 'completed') {
        addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'lesson.completed', resourceType: 'lesson', resourceId: lesson.id });
        addOutboxEvent(db, { eventType: 'LessonCompleted', organizationId: auth.organizationId, payload: { lessonId: lesson.id, studentId: lesson.student_id } });
      }
    });
    response.json(mapLesson(getLesson(db, auth.organizationId, lesson.id)!));
  });

  app.post('/api/v1/lessons/:id/cancel', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const lesson = getLesson(db, auth.organizationId, pathId(request));
    if (!lesson) throw new AppError(404, 'LESSON_NOT_FOUND', 'Урок не найден.');
    if (lesson.status === 'completed') throw new AppError(409, 'LESSON_ALREADY_COMPLETED', 'Завершённый урок нельзя отменить. Создайте корректирующую запись при необходимости.');
    inTransaction(db, () => {
      db.prepare(`UPDATE lessons SET status = 'cancelled', updated_at = ? WHERE organization_id = ? AND id = ?`).run(new Date().toISOString(), auth.organizationId, lesson.id);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'lesson.cancelled', resourceType: 'lesson', resourceId: lesson.id });
      addOutboxEvent(db, { eventType: 'LessonCancelled', organizationId: auth.organizationId, payload: { lessonId: lesson.id } });
    });
    response.json(mapLesson(getLesson(db, auth.organizationId, lesson.id)!));
  });

  app.get('/api/v1/homework', requireUser, (request, response) => {
    const auth = authOf(request);
    const status = typeof request.query.status === 'string' ? request.query.status : '';
    const allowed = new Set(['assigned', 'in_review', 'graded', 'revision', 'overdue']);
    if (status && !allowed.has(status)) throw new AppError(400, 'INVALID_STATUS', 'Неизвестный статус задания.');
    const conditions = ['h.organization_id = ?'];
    const values: Array<string | number> = [auth.organizationId];
    if (status === 'overdue') {
      conditions.push(`h.status = 'assigned' AND h.due_at < ?`);
      values.push(new Date().toISOString());
    } else if (status) {
      conditions.push('h.status = ?');
      values.push(status);
    }
    const limit = limitFrom(request.query.limit);
    values.push(limit);
    const rows = db.prepare(
      `SELECT h.id, h.student_id, s.full_name AS student_name, h.title, h.description, h.due_at,
              h.max_score, h.status, h.score, h.feedback, h.created_at
         FROM homework h JOIN students s ON s.id = h.student_id AND s.organization_id = h.organization_id
        WHERE ${conditions.join(' AND ')} ORDER BY CASE h.status WHEN 'in_review' THEN 0 WHEN 'assigned' THEN 1 ELSE 2 END, h.due_at ASC LIMIT ?`,
    ).all(...values) as unknown as HomeworkRow[];
    response.json({ items: rows.map(mapHomework) });
  });

  app.post('/api/v1/homework', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const input = parseBody(homeworkSchema, request.body);
    const student = getStudent(db, auth.organizationId, input.studentId);
    if (!student || student.status === 'archived') throw new AppError(404, 'STUDENT_NOT_FOUND', 'Ученик не найден или находится в архиве.');
    const id = randomUUID();
    const now = new Date().toISOString();
    inTransaction(db, () => {
      db.prepare(
        `INSERT INTO homework (id, organization_id, student_id, title, description, due_at, max_score, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?)`,
      ).run(id, auth.organizationId, input.studentId, input.title, input.description, new Date(input.dueAt).toISOString(), input.maxScore, auth.userId, now, now);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'homework.assigned', resourceType: 'homework', resourceId: id });
      addOutboxEvent(db, { eventType: 'HomeworkAssigned', organizationId: auth.organizationId, payload: { homeworkId: id, studentId: input.studentId } });
    });
    response.status(201).json(mapHomework(getHomework(db, auth.organizationId, id)!));
  });

  app.post('/api/v1/homework/:id/mark-submitted', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const homework = getHomework(db, auth.organizationId, pathId(request));
    if (!homework) throw new AppError(404, 'HOMEWORK_NOT_FOUND', 'Задание не найдено.');
    if (!['assigned', 'revision'].includes(homework.status)) throw new AppError(409, 'INVALID_HOMEWORK_TRANSITION', 'Задание нельзя перевести в проверку из текущего статуса.');
    inTransaction(db, () => {
      db.prepare(`UPDATE homework SET status = 'in_review', updated_at = ? WHERE organization_id = ? AND id = ?`).run(new Date().toISOString(), auth.organizationId, homework.id);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'homework.received', resourceType: 'homework', resourceId: homework.id });
      addOutboxEvent(db, { eventType: 'HomeworkSubmitted', organizationId: auth.organizationId, payload: { homeworkId: homework.id, studentId: homework.student_id, recordedByTeacher: true } });
    });
    response.json(mapHomework(getHomework(db, auth.organizationId, homework.id)!));
  });

  app.post('/api/v1/homework/:id/review', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const homework = getHomework(db, auth.organizationId, pathId(request));
    if (!homework) throw new AppError(404, 'HOMEWORK_NOT_FOUND', 'Задание не найдено.');
    const input = parseBody(reviewSchema, request.body);
    if (homework.status !== 'in_review') throw new AppError(409, 'INVALID_HOMEWORK_TRANSITION', 'Сначала переведите полученное задание в проверку.');
    if (input.score > homework.max_score) throw new AppError(400, 'SCORE_TOO_HIGH', 'Баллы не могут превышать максимум задания.');
    const status = input.needsRevision ? 'revision' : 'graded';
    inTransaction(db, () => {
      db.prepare(`UPDATE homework SET status = ?, score = ?, feedback = ?, updated_at = ? WHERE organization_id = ? AND id = ?`)
        .run(status, input.score, input.feedback, new Date().toISOString(), auth.organizationId, homework.id);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: status === 'graded' ? 'homework.graded' : 'homework.revision_requested', resourceType: 'homework', resourceId: homework.id });
      if (status === 'graded') addOutboxEvent(db, { eventType: 'SubmissionGraded', organizationId: auth.organizationId, payload: { homeworkId: homework.id, studentId: homework.student_id, score: input.score } });
    });
    response.json(mapHomework(getHomework(db, auth.organizationId, homework.id)!));
  });

  app.get('/api/v1/finance/summary', requireUser, (request, response) => {
    const auth = authOf(request);
    const limit = limitFrom(request.query.limit);
    const cursor = readCursor(request.query.cursor);
    if (request.query.cursor && !cursor) throw new AppError(400, 'INVALID_CURSOR', 'Маркер страницы некорректен.');
    response.json(getFinanceSummary(db, auth, limit, cursor));
  });

  app.post('/api/v1/finance/payments', requireUser, (request, response) => {
    const auth = authOf(request);
    requireCsrf(request);
    const input = parseBody(paymentSchema, request.body);
    const student = getStudent(db, auth.organizationId, input.studentId);
    if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Ученик не найден.');
    const existing = db.prepare(
      `SELECT le.id, le.student_id, s.full_name AS student_name, le.type, le.amount_minor, le.currency,
              le.note, le.method, le.created_at, le.idempotency_key
         FROM ledger_entries le JOIN students s ON s.id = le.student_id AND s.organization_id = le.organization_id
        WHERE le.organization_id = ? AND le.idempotency_key = ?`,
    ).get(auth.organizationId, `payment:${input.idempotencyKey}`) as unknown as LedgerRow | undefined;
    if (existing) {
      if (existing.student_id !== input.studentId || existing.amount_minor !== input.amountMinor || existing.method !== input.method || existing.note !== input.note) {
        throw new AppError(409, 'IDEMPOTENCY_KEY_REUSED', 'Этот ключ операции уже использован с другими данными.');
      }
      return response.json({ entry: mapLedger(existing), idempotentReplay: true });
    }
    const now = new Date().toISOString();
    const id = randomUUID();
    inTransaction(db, () => {
      db.prepare(
        `INSERT INTO ledger_entries (id, organization_id, student_id, type, amount_minor, currency, note, method, idempotency_key, created_by, created_at)
         VALUES (?, ?, ?, 'payment', ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, auth.organizationId, input.studentId, input.amountMinor, auth.currency, input.note, input.method, `payment:${input.idempotencyKey}`, auth.userId, now);
      addAuditLog(db, { organizationId: auth.organizationId, actorUserId: auth.userId, action: 'finance.payment_recorded', resourceType: 'ledger_entry', resourceId: id });
      addOutboxEvent(db, { eventType: 'PaymentConfirmed', organizationId: auth.organizationId, payload: { ledgerEntryId: id, studentId: input.studentId, amountMinor: input.amountMinor } });
    });
    const row = db.prepare(
      `SELECT le.id, le.student_id, s.full_name AS student_name, le.type, le.amount_minor, le.currency,
              le.note, le.method, le.created_at
         FROM ledger_entries le JOIN students s ON s.id = le.student_id AND s.organization_id = le.organization_id
        WHERE le.organization_id = ? AND le.id = ?`,
    ).get(auth.organizationId, id) as unknown as LedgerRow;
    response.status(201).json({ entry: mapLedger(row), idempotentReplay: false });
  });

  app.get('/api/v1/organizations/current', requireUser, (request, response) => {
    const auth = authOf(request);
    response.json({
      id: auth.organizationId,
      name: auth.organizationName,
      type: auth.organizationType,
      timezone: auth.organizationTimezone,
      currency: auth.currency,
      role: auth.role,
    });
  });

  app.use('/api', (_request, _response, next) => next(new AppError(404, 'NOT_FOUND', 'Маршрут API не найден.')));
  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    const requestId = String(response.locals.requestId ?? 'unknown');
    if (error instanceof AppError) {
      const body = { error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}), requestId } };
      return response.status(error.status).json(body);
    }
    if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
      return response.status(400).json({ error: { code: 'INVALID_JSON', message: 'Тело запроса содержит некорректный JSON.', requestId } });
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('SQLITE_CONSTRAINT')) {
      return response.status(409).json({ error: { code: 'CONSTRAINT_VIOLATION', message: 'Операция конфликтует с существующими данными.', requestId } });
    }
    console.error(`[${requestId}] API error`, error);
    return response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Внутренняя ошибка сервера.', requestId } });
  });

  return app;
}
