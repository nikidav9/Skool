# TutorSpace 2.0

Ранний рабочий прототип единого пространства для репетитора: ученики, расписание, домашние задания и финансовый журнал. Исходный продуктовый бриф сохранён в [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md), прогресс и полная карта требований — в [`docs/PROGRESS.md`](docs/PROGRESS.md) и [`docs/ROADMAP.md`](docs/ROADMAP.md).

> **Статус:** реализован первый вертикальный сценарий репетитора. Это не production-система: локальная БД сейчас на экспериментальном `node:sqlite`; PostgreSQL/Prisma, подтверждение email, роли ученика/родителя, загрузка материалов, backup вне машины и production-платежи ещё не подключены. Не вводите реальные персональные данные.

## Быстрый запуск

Требуется Node.js **22.12+** и npm.

```bash
npm ci
cp .env.example .env
npm run dev
```

- Web: <http://localhost:5173>
- API health: <http://localhost:3001/api/v1/healthz>
- Swagger/OpenAPI-описание: [`apps/api/openapi.yaml`](apps/api/openapi.yaml)
- Целевой URL статического предпросмотра: `https://nikidav9.github.io/Skool/` — read-only сборка с синтетическими данными; пока ожидает включения GitHub Pages в настройках репозитория.

Для демо-набора нажмите **«Открыть демо-кабинет»** на экране входа. Локальные синтетические данные создаются при первом старте. Резервные учётные данные только для локального demo:

- Email: `demo@tutorspace.local`
- Пароль: `TutorSpaceDemo2026!`

Не публикуйте demo-аккаунт или его пароль в production. Регистрация создаёт отдельный кабинет с пустой базой.

## Проверки

```bash
npm run typecheck
npm test
npm run build
npm run validate:openapi
npm run backup
# Восстановление только в новый путь: npm run restore -- backups/<file>.sqlite data/restore-check.sqlite
```

Для backup-скриптов и их ограничений см. [`docs/BACKUP.md`](docs/BACKUP.md); это локальная SQLite-копия, не encrypted/off-site production backup.

Первый integration-тест проходит сценарий регистрации → workspace → ученик → урок → задание → оценка → оплата → отчёт и проверяет tenant isolation, конфликт расписания, CSRF и идемпотентное списание/запись оплаты.

## Текущий продуктовый срез

- Argon2id-хеширование пароля; cookie-сессия HttpOnly/SameSite, CSRF-токен, rate limit входа/регистрации.
- Tenant-scoped CRUD списка учеников, поиск, фильтр, cursor pagination, архивирование.
- Расписание уроков в UTC с IANA-таймзоной кабинета и серверной проверкой пересечений.
- Завершение урока создаёт одно начисление; изменения журналируются и публикуют доменное событие в transactional outbox.
- Домашние задания: назначение, ручная отметка о получении, оценка, обратная связь, возврат на доработку.
- Финансовый журнал в целых копейках, баланс и ручная фиксация наличной/переводной оплаты; idempotency key.
- Русский responsive UI, реальные значения с API, empty/loading/error состояния.

Полный список незавершённых функций, блокеров и этапов см. в [`docs/ROADMAP.md`](docs/ROADMAP.md). Не считать пункты с пометкой «план» доступными функциями.
