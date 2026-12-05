# Рабочие потоки

Запрос на распределение работы разобран на следующие потоки и этапы. В текущем Agent Mode нет инструмента для запуска отдельных дочерних агентов, поэтому это не отдельные исполнители: работу выполняю одним координированным потоком, а специализации использую как контрольный список. Не выдаю внутреннее разбиение за независимое ревью.

| Поток | Ответственность | Сделано сейчас | Следующая задача |
|---|---|---|---|
| Product / архитектура | Трассировка разделов 1–40, зависимости, scope, решения | Исходный spec сохранён; сделаны roadmap/progress/decision docs | Grooming P0, критерии готовности каждого сценария |
| UX / frontend | Русский интерфейс, responsive, доступность, загрузка/error/empty/success | Вход/регистрация, обзор, ученики, расписание, задания, финансы; Pages-only read-only preview на synthetic fixtures | Роли ученика/родителя; полные маршруты и keyboard/mobile E2E |
| API / backend | Версионированный REST, схемы, транзакции, idempotency, outbox | `/api/v1` auth, students, lessons, homework, finance; transactional outbox для ключевых действий | NestJS/Prisma/PostgreSQL, RBAC и оставшиеся модули |
| Data / DBA | Tenant model, FK/unique/indexes, миграции, money/date correctness | SQLite dev migration; FK на составные tenant-ссылки; деньги в minor units; тесты DST | PostgreSQL schema/migrations, exclusion constraint, планы запросов |
| Security / privacy | Threat model, IDOR/CSRF, credentials, PII, uploads, policy | Argon2id, hashed opaque session token, CSRF, rate limit auth, Helmet, tenant-scoped queries | Email verification, recovery, invitations, 2FA, upload scanning, retention/legal review |
| QA | Unit/integration/E2E/security/load | 6 тестов; интеграционный flow, tenant isolation, migration reopen | Playwright, PG concurrent booking, webhook/replay, cross-role suite, k6 |
| DevOps / reliability | CI, containers, deploy, backup/restore, monitoring | CI workflow, локальный SQLite backup/restore; read-only GitHub Pages preview опубликован; backend deployment отложен до PostgreSQL/Prisma и infrastructure gates | PostgreSQL, Docker Compose, production DB backup/restore drill, monitoring; Pages preview не является backend deployment |
| Research | Конкурентный анализ на проверяемых источниках | Создана пустая матрица; без выдуманных сравнений | Собрать официальные страницы/прайсы и дату доступа в разрешённой среде |

## Координация

Порядок — зависимости, а не параллельная «массовая» реализация: база/контракты → auth/tenant isolation → первый сквозной сценарий → тесты → инфраструктурное укрепление → остальные P0 → P1 → P2 по готовности и отдельным safety gates. Каждая новая возможность должна иметь UI + API + persistence + authorization + tests + docs; не включать её в интерфейс как рабочую до готовности.
