# Прогресс TutorSpace 2.0

**Обновлено:** 2026-12-05 (UTC)
**Ветка:** `arena/1f7ca538-skool`
**Состояние:** первая вертикаль работает локально; статический read-only UI опубликован на GitHub Pages из активной ветки; backend не развёрнут, продукт не production.

## Что было в репозитории

В исходном репозитории был только `README.md`; работающих функций и инфраструктуры, которые нужно было сохранять, не было. Полный бриф пользователя сохранён без сокращений в [`PRODUCT_SPEC.md`](PRODUCT_SPEC.md).

## Выполнено в этом срезе

- Создан workspace на React + TypeScript + Vite, русский responsive UI и дизайн-токены.
- Создан REST API `/api/v1` на Node.js/Express, SQLite-миграция и локальные синтетические demo-данные.
- Регистрация / вход, Argon2id, одноразовый opaque session cookie (хранится hash), logout/revocation, synchronizer CSRF token, rate limit для входа/регистрации, Helmet.
- Tenant-scoped список/создание/архивация учеников; поиск, фильтр, cursor pagination; проверка принадлежности ученика организации.
- Создание/просмотр уроков в UTC; IANA-таймзона в отчётах; запрет пересечения; отмена и завершение.
- Атомарное идемпотентное начисление за завершённый урок; запись `LessonCompleted` в outbox и audit log.
- Создание заданий, ручное подтверждение получения преподавателем, оценка, обратная связь и возврат на доработку.
- Финансовый журнал в minor units: начисления, ручные оплаты, баланс, сводка и шестимесячный график; повтор оплаты с тем же idempotency key не создаёт дубль.
- Первый acceptance flow (преподаватель) покрыт HTTP integration test: регистрация → workspace → ученик → урок → homework → review → оплата → отчёт.
- Тесты на IDOR / tenant isolation, CSRF, двойное бронирование, повтор completion/payment, money balance и DST.
- Добавлены локальные SQLite `VACUUM INTO` backup и безопасный restore в новый файл с `integrity_check`; проверка выполнена на тестовой копии (это не production backup).
- Добавлены GitHub Actions для CI и отдельный GitHub Pages static-preview workflow: сборка использует HashRouter, локальные синтетические fixtures и блокирует все изменяющие запросы; backend/API не публикуется.
- Pages workflow дошёл до Configure Pages, но остановлен, так как GitHub Pages в репозитории ещё не активирован. API активации вернул 403 из-за ограниченных прав GitHub integration; требуется включить `Settings → Pages → Source: GitHub Actions` или переподключить интеграцию с Pages/admin permissions.
- Ведутся исходный spec, архитектура, решения, security/testing/deployment документы и таблица трассировки всех 40 разделов.

## Проверки на момент обновления

- `npm run typecheck` — пройдено.
- `npm test` — 6 тестов, все пройдены; добавлен файловый regression test миграции v1 → v2 и повторного открытия той же БД с сохранением session и sentinel-данных.
- `npm run validate:openapi` — OpenAPI 3.1.0, 16 paths распознаны.
- `npm run build` — typecheck, OpenAPI check и обычный Vite build пройдены.
- `VITE_BASE_PATH=/Skool/ VITE_STATIC_PREVIEW=true npm run build:pages` — проектный статический build пройден; workflow YAML разобран, `.nojekyll` попадает в артефакт.
- GitHub Actions CI run `47500331046` прошёл; Pages deployments сначала были заблокированы до включения Pages и добавления ветки в allowlist `github-pages`.
- После настройки environment deployment run `47504737167` для commit `a898cab` завершился успешно; GitHub API вернул deployment status `success` и URL `https://nikidav9.github.io/Skool/`.
- Локальный Vite build статического предпросмотра проверен через live preview: HTML и JS asset отвечают HTTP 200.
- `GET /api/v1/healthz` — `200` / `status: ok`; после последней переработки demo login, dashboard и web modules проверены через Vite proxy. Синтетические агрегаты dashboard: `outstandingMinor=100000`, `creditBalanceMinor=320000`.
- Локальные `npm run backup` и `npm run restore -- <backup> <new-target>` — пройдены повторно на schema v2; восстановленная копия имеет `integrity_check=ok`, 0 foreign-key violations, schema version 2 и 8 синтетических учеников.
- Проверено повторное открытие ранее существующей файловой БД после миграции; `PRAGMA user_version=2`. CSRF `/auth/me` теперь стабилен между вкладками, покрыт integration assertions.
- Vite отдаёт web на `0.0.0.0:5173`, API на `0.0.0.0:3001`; web использует относительный `/api/v1` через Vite proxy.
- GitHub Pages preview содержит только явные синтетические fixtures; API, логин, платежи и сохранение отключены. Он не публикуется как production backend и не содержит локальную БД/backup.

## Важное решение / ограничение окружения

В sandbox нет PostgreSQL и Docker. Чтобы первый срез был действительно исполняемым и тестируемым, выбран встроенный SQLite-адаптер Node 22 (`node:sqlite`) с явными tenant constraints, транзакциями, миграцией и idempotency. Это **временный dev/demo адаптер**, модуль находится в experimental API Node. Он не заменяет обязательный PostgreSQL + Prisma перед staging/production; до такой миграции не хранить реальные данные и не заявлять production-readiness. Подробности в [`DECISIONS.md`](DECISIONS.md).

## Незавершённое и следующий шаг

1. Перевести репозиторий на PostgreSQL + Prisma, создать миграции и интеграционные тесты на реальном PostgreSQL; добавить Docker Compose и CI database service.
2. Закончить auth/RBAC: email verification, recovery, invitations, membership и доступ ученика/родителя; проверять ресурсные политики на сервере.
3. Завершить карточку ученика и групповые сценарии; календарь day/week/month/list, recurring/DST, attendance и lesson report.
4. Добавить настоящие submissions ученика, приватную проверку ответов, библиотеку с безопасной загрузкой и простую доску.
5. Абонементы, корректирующие записи/возвраты/расходы/CSV и sandbox subscription adapter (текущая ручная метка Sandbox не является оплатой).
6. Курсы/версии, движок активностей, карточки/SM-2, навыки, аналитика и затем P1 по приоритетам backlog.
7. Реализовать/проверить backup + restore для выбранной production-БД, off-site encrypted storage, мониторинг, threat-model и юридическую проверку.
8. Исследовать конкурентов по доступным подтверждённым источникам и зафиксировать цены/UX/ограничения; пока матрица намеренно не содержит непроверенных утверждений.

## Не завершено

Срез не включает публичный маркетинговый сайт, тарифы/подписки, группы/центры, библиотеку, класс/доску, файлы, реальные студенческие/родительские кабинеты, полноценную аналитику, курсы, activity engine, интервальное повторение, mastery, геймификацию, сообщения, AI, production эквайринг, CI/CD deployment, backup/off-site restore, нагрузочные тесты и юридическое заключение. Полная карта разделов 1–40 — в [`ROADMAP.md`](ROADMAP.md).

## Визуальный слой Studio

Обзор, ученики, расписание, задания и финансовый журнал используют общие токены: графит, белый, лаймовый выбор, светлые карточки и кнопки-капсулы. В обзоре ближайший урок и недельная лента читают данные кабинета; переход из обзора открывает детали урока в расписании. Настройки показывают параметры профиля и кабинета; материалы, класс и Pro явно обозначают ещё недоступные функции. Демо по-прежнему не сохраняет изменения и не принимает платежи.
