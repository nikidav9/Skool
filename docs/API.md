# REST API (реализованный срез)

OpenAPI 3.1 source: [`../apps/api/openapi.yaml`](../apps/api/openapi.yaml). Base path: `/api/v1`. JSON API, cookie session. Browser requests use relative paths via Vite proxy.

## Доступные endpoints

| Method | Path | Auth | Назначение |
|---|---|---|---|
| GET | `/healthz` | Нет | Liveness + SQLite `SELECT 1` |
| POST | `/auth/register` | Нет | Создать tutor/workspace/member и session |
| POST | `/auth/login` | Нет | Email/password; generic invalid credentials |
| GET | `/auth/me` | Session | User/workspace + rotation CSRF token |
| POST | `/auth/logout` | Session + CSRF | Отозвать сессию |
| GET | `/dashboard/summary` | Session | Реальные dashboard counts/aggregates |
| GET/POST | `/students` | Session; CSRF для POST | Поиск/фильтр/cursor list, create |
| GET/PATCH | `/students/{id}` | Session; CSRF для PATCH | Tenant-scoped profile and update/archive |
| GET/POST | `/lessons` | Session; CSRF для POST | Lesson list, create with overlap rejection |
| POST | `/lessons/{id}/complete` | Session + CSRF | Complete once + charge/outbox/audit |
| POST | `/lessons/{id}/cancel` | Session + CSRF | Cancel without charge |
| GET/POST | `/homework` | Session; CSRF for POST | Assigned work list/create |
| POST | `/homework/{id}/mark-submitted` | Session + CSRF | Tutor records receipt; not a student portal submission |
| POST | `/homework/{id}/review` | Session + CSRF | Grade or return with feedback |
| GET | `/finance/summary` | Session | Month income, positive outstanding balances per student, separate credits, cursor-paginated ledger entries |
| POST | `/finance/payments` | Session + CSRF | Manual ledger payment with body idempotency key |
| GET | `/organizations/current` | Session | Current workspace summary |

## Auth / CSRF contract

- Session: `tutorspace_session` cookie; opaque token generated server-side and hashed in database.
- Login/register response contains `csrfToken`. `GET /auth/me` returns the same session-bound token; it is stable across tabs so loading another tab cannot invalidate a pending form. UI stores it in memory and sends `X-CSRF-Token` on protected mutation.
- There is no bearer token or client-controlled organization ID.
- Rate limit is currently in-memory and applies only to login/register.

## Key request shapes

```json
POST /students
{
  "fullName": "Мария Иванова",
  "email": "maria@example.test",
  "phone": "+7 ...",
  "subject": "Математика",
  "level": "8 класс",
  "status": "active",
  "hourlyRateMinor": 280000,
  "privateNotes": "..."
}
```

```json
POST /lessons
{
  "studentId": "UUID",
  "title": "Дроби и проценты",
  "startAt": "2026-12-05T10:00:00+01:00",
  "endAt": "2026-12-05T11:00:00+01:00",
  "priceMinor": 280000,
  "notes": ""
}
```

```json
POST /finance/payments
{
  "studentId": "UUID",
  "amountMinor": 280000,
  "method": "bank_transfer",
  "note": "Оплата за урок",
  "idempotencyKey": "client-generated-unique-key"
}
```

Payment method `sandbox` is only a journal label in this slice; it is not a sandbox checkout, provider adapter, webhook or confirmed external transaction.

## Error envelope

```json
{ "error": { "code": "LESSON_TIME_CONFLICT", "message": "...", "details": [], "requestId": "UUID" } }
```

## API backlog

Full CRUD, OpenAPI-generated types/validation CI, cursor pagination on all large endpoints, If-Match for course editing, invites, parent/student auth, files, groups, attendance, packages, subscription checkout, verified webhooks, class/WS, courses, activity attempts, review queue, mastery, messages and admin are not implemented. See [`ROADMAP.md`](ROADMAP.md).
