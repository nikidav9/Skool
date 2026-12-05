# Безопасность и данные

**Статус:** baseline для локального synthetic-data прототипа; это не threat-model certification и не основание хранить реальные данные.

## Уже реализовано

- Argon2id password hashes; пароль не сохраняется в открытом виде.
- 256-bit opaque session token; в DB только SHA-256 hash; cookie HttpOnly/SameSite=Lax, Secure в production.
- Logout отзывает session; срок сессии ограничен 14 днями.
- CSRF synchronizer token + custom header для изменяющих запросов; CORS не открыт.
- In-memory rate limit на login/register; лимит JSON payload 256 KiB.
- Helmet security headers, `x-powered-by` отключён.
- Zod validation, параметризованные SQL statements, UUID resource IDs, одинаковый 404 для отсутствующего и чужого tenant ресурса.
- Tenant ID задаёт session, а не запрос клиента; FK для организаций/учеников/уроков.
- Audit log для ключевых изменений; outbox payload не включает имена/заметки.
- Synthetic demo accounts/данные (`example.test`), PII не отправляется во внешние сервисы.
- Файловая БД и секреты из `.gitignore`; `.env.example` без ключей.

## Непокрытые угрозы / blockers

1. SQLite — experimental runtime API; нет PostgreSQL role/RLS, concurrent booking exclusion constraint и проверок pg connection pool.
2. Login limiter in-memory, обходится несколькими процессами; нет device/session management и abuse alerting.
3. Не реализованы подтверждение email, reset, приглашения, родительское подтверждение, 2FA, многоорганизационный выбор и полный RBAC/resource policy.
4. Нет student/parent accounts, child consent/retention/export/delete workflows или правовой оценки.
5. Нет upload/preview/storage; при реализации необходимы MIME/size quota, signed private URL, malware quarantine, SSRF/safe-preview и delete/reference checks.
6. Outbox не обрабатывается; для внешних уведомлений нужны retry/backoff/dead-letter/dedupe и минимизация PII.
7. Нет WS, AI retrieval, sandbox, real payments; эти поверхности потребуют отдельной авторизации/изоляции и abuse tests.
8. Нет CSP production validation, dependency audit policy, secrets rotation, monitoring alerts или incident runbook.
9. Не оценена применимость 152-ФЗ, локализации, 54-ФЗ и правил для данных несовершеннолетних; не является юридической консультацией.

## Обязательные security gates перед реальными данными

- PostgreSQL + Prisma migration, tenant FK, least-privilege DB role, RLS review при корректном tenant context, IDOR/parallel tests.
- Email verification/recovery/expiring invitation; 2FA для админов; role/resource matrix с отрицательными тестами.
- CSRF/Cookie/domain/HTTPS/CSP review за реальным reverse proxy; distributed rate limit; secrets manager/rotation.
- Threat model и тесты XSS, SSRF, SQL injection, file upload, path traversal, mass assignment, CSRF, session fixation/replay, cross-tenant exports/files/WS/attempt answers.
- Data minimization, guardian authority/consent, retention, export/delete/anonymization, incident response; юридическая проверка до работы с детьми.
- Production encrypted offsite backups, restore drill, metrics/log redaction, dependency/license scan, staging penetration pass.

Demo-аккаунт известен публично в README и предназначен только для локального запуска; обязательная блокировка seed в production предусмотрена кодом (`NODE_ENV=production`).
