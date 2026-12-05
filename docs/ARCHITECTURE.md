# Архитектура текущего среза

## Цель

Первый проверяемый вертикальный сценарий преподавателя в едином расширяемом приложении. Текущая реализация — прототип; список требований и отклонений: [`ROADMAP.md`](ROADMAP.md), причины решений: [`DECISIONS.md`](DECISIONS.md).

## Runtime

```text
Browser
  └─ React + TypeScript + Vite, relative /api/v1 calls
       └─ Vite dev proxy → Express API (0.0.0.0:3001)
            └─ SQLite Node 22 dev adapter / data/tutorspace.sqlite
                 ├─ organization-scoped CRM/LMS/ledger rows
                 ├─ audit_logs
                 └─ transactional outbox_events
```

- UI root: `apps/web/src/{App.tsx,pages,components}`.
- API: `apps/api/src/app.ts`, versioned `/api/v1`.
- SQL migration: `apps/api/migrations/001_init.sql`.
- Shared types: `packages/contracts/src/index.ts`.
- Vite config proxies browser-relative `/api` to internal API; browser never calls localhost.
- Backend session cookie is host-only, HttpOnly, SameSite=Lax; frontend keeps CSRF token in memory and sends a custom header on mutations.

## First vertical scenario

1. Register tutor account; create organization and owner membership in one transaction; hash password with Argon2id.
2. Create hashed opaque session and CSRF token.
3. Create student with `organization_id` required.
4. Create UTC lesson; backend checks student tenant and overlapping scheduled lessons inside `BEGIN IMMEDIATE` transaction.
5. Complete lesson; set status and create unique `charge` (`lesson:<id>:charge`) + audit + `LessonCompleted` outbox event atomically.
6. Create homework assignment; tutor can explicitly record that a submission was received and evaluate it with score/feedback or return for revision.
7. Record a manual payment with idempotency key; calculate receivable/income from immutable ledger entries.
8. Dashboard and finance pages read aggregates from API/DB; no hard-coded financial metrics.

Student submission is **not yet** an independent student flow. The prototype does not claim otherwise.

## Tenant and persistence rules

- `organization_id` is `NOT NULL` for tenant-owned tables.
- Student references use composite FK `(organization_id, student_id)` → `students(organization_id, id)`; ledger lesson FK is tenant-scoped too.
- API checks workspace from authenticated server session; clients cannot set the active `organization_id`.
- A foreign-tenant resource lookup returns the same `404` as missing resources.
- Money is integer minor units. Schedule timestamps are UTC strings; calendar aggregates use IANA workspace timezone.
- Local SQLite schema includes query indexes, status checks and idempotency uniqueness. It is a development/demo storage adapter only; PostgreSQL + Prisma is a migration gate.

## Event and audit handling

Business mutations create `audit_logs` and/or `outbox_events` inside the same DB transaction. Current outbox writes are durable but there is no worker/dispatcher, retry loop, dead-letter processor or external notification consumer yet. Event payloads contain IDs and amounts needed by consumers, not personal notes. Event envelope version is stored in columns; a fully published common envelope is pending.

## Error contract

API errors use:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Проверьте заполнение формы.",
    "details": [{ "field": "title", "message": "..." }],
    "requestId": "uuid"
  }
}
```

Status codes include 400 validation, 401 session, 403 CSRF, 404 tenant-safe missing resource, 409 schedule/idempotency/state conflict and 429 auth rate limit. Unknown errors are logged with request ID; responses do not expose stack traces.

## Limitations

No production PostgreSQL, Prisma/NestJS, RLS, S3, queue worker, WebSocket, worker isolation, full OpenAPI validation or production build/deploy. `npm run build` currently builds web; API runs under tsx in the local prototype. See [`DEPLOYMENT.md`](DEPLOYMENT.md) before any external exposure.
