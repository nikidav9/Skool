# Backlog и трассировка требований (источник: все 40 разделов `PRODUCT_SPEC.md`)

## Обозначения

- **DONE** — реализовано и проверяется в текущем прототипе; не означает production-ready.
- **PARTIAL** — только перечисленный срез, остаток остаётся в backlog.
- **TODO** — не реализовано, запланировано.
- **BLOCKED** — требуется внешний источник, решение или инфраструктура; без него статус нельзя повысить.

Приоритеты P0/P1/P2 взяты из пользовательского spec. Внутри P0 порядок выбирается по зависимости и сквозному сценарию, а не по длине списка.

## Трассировка разделов 1–40

| № | Требование исходного spec | Приоритет | Сейчас | Следующий результат / критерий приёмки |
|---:|---|---|---|---|
| 1 | Миссия, последовательность, прогресс, блокеры | P0 | **PARTIAL** — repo проверен, PROGRESS ведётся | Обновлять `docs/PROGRESS.md` при каждом срезе; DoD не ослаблять |
| 2 | Рынок: SecRep, Edvibe, Yutu Class, Мой Класс, Holst, Miro, TutorBird, Lessonspace, LearnCube, Educaplay, Learnr, LabEx, SystemBlocks, Gizmo, Brilliant | Исследование | **BLOCKED** — факты и цены не собраны | Матрица функций/цен/UX/ограничений с официальной ссылкой, датой проверки и отметкой непроверенного; не копировать IP |
| 3 | CRM/Class/Learn/AI, P0/P1/P2, без ложного обещания production | P0 | **PARTIAL** — первый CRM-срез | Полный P0, затем P1; P2 только после инфраструктурных и privacy gates |
| 4 | React/TS/Vite, Tailwind, React Router, Query, NestJS, Prisma, PostgreSQL, modular monolith, outbox | P0 | **PARTIAL** — React/TS/Vite/Tailwind/Router/Query, Express + SQLite, REST, outbox | Замена dev adapter на NestJS/Prisma/PostgreSQL; versioned contracts, OpenAPI/CI и воспроизводимые миграции |
| 5 | Дизайн-система, русский интерфейс, адаптивность, доступность, error/empty/loading | P0 | **PARTIAL** — токены, responsive и основные состояния | Формальные контраст/focus checks, полноценные Button/Input/Select/Table/Tabs/Toast/Skeleton/ConfirmDialog/Pagination и keyboard tests |
| 6 | Landing, pricing, login/register/invite/demo и рабочие маршруты | P0 | **PARTIAL** — login/register/demo + 5 app-маршрутов | Публичные страницы, invite flow, маршруты всех модулей и серверная проверка доступа |
| 7 | Общий аккаунт, роли, RBAC, email verify/recovery/invites, Argon2id, CSRF, сессии, admin 2FA | P0 | **PARTIAL** — register/login/logout, один owner-workspace, Argon2id, opaque session hash, CSRF, rate limit | Email verify/reset, приглашения, много организаций, родитель/ученик/центр роли, ресурсная авторизация, 2FA before launch |
| 8 | Дашборды tutor/student/parent/center, показатели из реальных данных | P0/P1 | **PARTIAL** — tutor overview из реального API | Ученик/родитель/центр, отчёты и проверяемые определения каждого показателя |
| 9 | Student CRUD/search/sort/pagination/archive, groups/staff/branches, приватные связи | P0/P1 | **PARTIAL** — students create/list/search/filter/cursor/archive | Профиль, история, родители, группы, staff/branch, sorting, назначение и проверка каждой связи |
| 10 | Day/week/month/list, recurring, booking, cancellation, UTC/IANA/DST, conflicts | P0 | **PARTIAL** — UTC/IANA list/create/cancel + server overlap guard; DST date helper test | Календарные представления, recurring/exceptions, доступность, ресурсы, история, concurrent PostgreSQL exclusion constraint |
| 11 | Lesson page, attendance, report, templates, charge/package debit once | P0 | **PARTIAL** — schedule/complete, одно начисление за урок | Участники/посещаемость/отчёт/материалы/ссылка; package debit атомарно и возврат корректирующей записью |
| 12 | Homework lifecycle, group assignments, submissions, answer privacy, grading/rubrics | P0 | **PARTIAL** — assignment, manual receipt, grade/revision/feedback | Отдельные student submission/attempts, файлы, группы, история, рубрики, серверное автооценивание без выдачи ключей |
| 13 | Library/folders/tags/private access/versions/signed URL/quota/quarantine | P0 | **TODO** | Метаданные + приватное object store, MIME/size validation, malware quarantine, safe preview, access/retention tests |
| 14 | Virtual class/board/tools/layers/PDF/export/collab/Yjs; video later | P0/P1/P2 | **TODO** | Базовая сохранённая доска и экспорт → права и reconnect → collaborative Yjs; video outside first MVP |
| 15 | Ledger, income vs cash, expenses/refunds/partial payments, packages, CSV | P0 | **PARTIAL** — charge/payment ledger, summary, fixed minor units, payment idempotency | Packages, expenses, refunds, partial/prepay rules, exports, reconciliation, no-negative package balances |
| 16 | Center CRM, lead funnel, branches/staff, payroll reports, analytics | P1 | **TODO** | Lead conversion atomic/no duplicates, roles, branch filters, compensation rules, read-only payroll reports |
| 17 | Learn hierarchy, versions, privacy, enrollment and self-study | P0 | **TODO** | Course draft/publish immutable versions, enrollment to pinned version, organization/private access |
| 18 | Course editor, blocks, preview/publish, autosave/optimistic version/import-export | P0 | **TODO** | Safe block editor and preview; autosave version conflict, restore and round-trip schema tests |
| 19 | ActivityDefinition registry, server grading, answer privacy, retries/versions, 22 types | P0/P1 | **TODO** | Start with objective types; each activity has valid/invalid/version/access tests; no eval/user code |
| 20 | Declarative browser practice engine and isolated labs later | P1/P2 | **TODO** | Versioned deterministic action graph; labs stay out of API host and require separate isolation/budget |
| 21 | Decks, review history, SM-2-like scheduling, import, due queue | P0 | **TODO** | Immutable review events, atomic state update, tested bounds/timezone/new-card limits |
| 22 | Skills/prerequisites/mastery/recommendations with confidence/explanation | P1 | **TODO** | DAG cycle validation, versioned formula, insufficient-data state and explainable recommendations |
| 23 | XP ledger/achievements/challenges/live quiz and child privacy | P1 | **TODO** | Unique source keys, replay protections, pseudonyms/opt-out, server-authoritative timing and score |
| 24 | AI provider/adapters/quota/structured draft/approval/privacy | P2 | **TODO** | Explicit provider + spend gate + Zod validation + human approval; no PII to external models without basis |
| 25 | Conversations, notifications, quiet hours, dedup/outbox, parent reports | P1 | **TODO** | Tenant-scoped messages/attachments/preferences, dedupe and report fact sources |
| 26 | Plans/entitlements and sandbox subscriptions; later real acquirer | P0/P2 | **PARTIAL** — none; manual “Sandbox” ledger label only | Separate subscription adapter, signed webhook + unique event + entitlement tests; production providers only after terms review |
| 27 | Admin/support/moderation/flags/metrics with 2FA/audit | P1 | **TODO** | Least-privilege support, audited dangerous actions, aggregate metrics, 2FA gate |
| 28 | Full PostgreSQL schema, FK/indexes/RLS review/retention/export | P0 | **PARTIAL** — local core SQLite schema with tenant FKs/indexes | Postgres migrations for every listed entity, compound keys, query plans, RLS/pooling test, deletion/export policy |
| 29 | REST/OpenAPI/API errors, cursor pagination, domain events/outbox | P0 | **PARTIAL** — `/api/v1`, common JSON errors, partial cursor API, outbox for core commands | Complete endpoint contract, OpenAPI CI validation, all required commands, versioned event envelope, retry/dead-letter worker |
| 30 | Performance strategy / 1000 active-user hypothesis, bounded resources | P1 | **TODO** — no benchmark or claim | Add realistic k6 workloads after PG staging; record actual hardware, p95, error rate and limitations |
| 31 | VPS, costs, regional hosting, separation and scale-out | Deployment | **TODO** — no provider chosen or pricing checked | Check current carts/TOS/data location; document a tested environment and cost, don't treat estimates as fact |
| 32 | CI/CD, PR checks, images, staging/prod, rollback, safe migrations | P0 | **PARTIAL** — GitHub Actions typecheck/test/build workflow added | Dependency/license scan, PostgreSQL migration check, image pipeline, staging/rollback/runbook |
| 33 | Encrypted offsite backups, retention, restore drill, monitoring/redaction | P0 | **PARTIAL** — local SQLite `VACUUM INTO` snapshot + isolated restore/integrity check exercised | Verified encrypted offsite PG backup and independent restore drill; metrics/alerts and log redaction |
| 34 | Security threat model, child privacy, retention/export, legal applicability | P0 | **PARTIAL** — baseline auth/tenant controls | Review IDOR, XSS/CSRF, SSRF/upload/WS, PII retention; counsel checks 152-ФЗ/54-ФЗ and child-data requirements |
| 35 | Unit/integration/E2E/security/load suite and actual performance results | P0 | **PARTIAL** — 5 domain/HTTP tests, build/typecheck | Playwright across roles/viewports, PG concurrency/security suite, k6/load and restore evidence |
| 36 | 18 acceptance journeys | P0/P1/P2 | **PARTIAL** — journey 1 automated end-to-end; rest tracked below | Complete each with role, API, DB, security and test evidence; no mock-only acceptance |
| 37 | 20+ sprint map | Delivery | **PARTIAL** — this backlog follows dependency-based increments | Every sprint ships a tested vertical slice and updates PROGRESS |
| 38 | Full synthetic demo (tutor/center, 30 students, 50 lessons, courses, 30+ activities, roles) | P0 | **PARTIAL** — local seed with 8 synthetic students, 7 lessons, 5 assignments | Full resettable demo only after implemented entities/roles; never real PII/content |
| 39 | Product event metrics/cohorts/activation/retention without PII | P1 | **TODO** | Define event payloads and denominator first; demo/bots excluded; no target presented as actual |
| 40 | Definition of Done and artifacts | Delivery | **PARTIAL** — docs, code, migration, OpenAPI draft, tests, local backup/restore, CI build | Each module complete only with UI/API/DB/auth/error/tests/docs; production runbooks and limits still required |

## Сквозные acceptance-сценарии 1–18

| № | Сценарий | Состояние |
|---:|---|---|
| 1 | Репетитор: регистрация → workspace → ученик → урок → задание → оплата → отчёт | **PARTIAL / working first slice** — backend+UI path; email verification and full report export later |
| 2 | Ученик: invitation → login → schedule → board → task → result | TODO — no student role/board/submission |
| 3 | Родитель: confirmed link → schedule → attendance → report → debt | TODO |
| 4 | Package: create → payment → lesson → one debit → notification | TODO — no package engine |
| 5 | Center: org → staff → branch → group → schedule → analytics | TODO |
| 6 | CRM lead → trial → sale → student without duplicates | TODO |
| 7 | Course: draft → blocks → preview → publish → assign → progress | TODO |
| 8 | Publish v2 preserves v1 attempt score | TODO |
| 9 | Self-study: topic → diagnosis → path → practice → mastery | TODO |
| 10 | Import deck → review → due calculation → next-day queue | TODO |
| 11 | All activity types create/play/server-grade/feedback | TODO |
| 12 | Scenario trainer: actions → state → objective → score | TODO |
| 13 | Verified attempt → XP/achievement; replay has no XP | TODO |
| 14 | Live quiz create/join/question/reconnect/result | TODO |
| 15 | AI job/quota/queue/draft/approval/provider failure | TODO |
| 16 | Sandbox subscription/webhook/entitlement/cancel/expiry | TODO |
| 17 | Two organizations cannot read files/boards/answers cross-tenant | **PARTIAL** — students cross-tenant tested; other resource classes not implemented |
| 18 | Backup → isolated restore → integrity verification | TODO — no verified production recovery yet |

## Dependency-first delivery plan

### Stage 0 — Foundation and first vertical flow (current)

- Repo audit, workstream assignment, architecture decisions, UI shell, auth shell, tenant-aware data, initial DB migration, API and CI/test baseline.
- Deliver: verified tutor scenario with actual persistent local DB; show data provenance and limitations.
- Gate: typecheck/build/integration tests, tenant IDOR test, no false production claims.

### Stage 1 — Production-shaped core (next)

- PostgreSQL + Prisma + Docker Compose; `auth`, org/membership and RBAC; invitations and email adapter; PostgreSQL interval constraint for booking; versioned OpenAPI.
- Complete student profile, lesson participation/attendance, true learner homework submission, packages, library with private storage, backup/restore.
- Gate: concurrent booking test, two-tenant tests, package debit idempotency, external storage access and restore drill.

### Stage 2 — Remaining P0 Learn / Finance / Class

- Courses with immutable versions, builder, objective activity engine, flashcard review; simple board; sandbox subscription adapter; finance export and refund correction.
- Gate: version preservation, hidden-answer security, 22 activity test plan and per-type sample tests, replay protection.

### Stage 3 — P1 learning and center operations

- Center roles/branches/groups/CRM, adaptive mastery, recommendations, gamification, messages/notifications, analytics, collaborative board and live quiz after rights/privacy checks.
- Gate: real-data calculations, opt-out/guardian/privacy, rate limiting and cross-tenant suite.

### Stage 4 — P2 integrations and measured scale

- AI adapters, actual payment provider, video and isolated labs only when legal/TOS/security/budget conditions are satisfied. Build k6 and deployment tests against a controlled staging environment; publish actual results, not promises.

## Out of scope until explicit readiness gate

No production publishing, purchases, paid provider subscriptions, external AI use with personal/student data, real payment collection, live video, execution of untrusted code on the main API, or performance claims based on hypothetical capacity.
