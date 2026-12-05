# Архитектурные решения

## ADR-001 · Единый модульный продукт

- **Статус:** принято, 2026-12-05.
- В проекте один frontend/API/workspace-монолит; CRM/Learn/Class не разделяются на отдельные продукты с дублирующей БД.
- REST namespace — `/api/v1`; общие API-типы лежат в `packages/contracts`.
- Бизнес-команды и audit/outbox строятся в одной транзакции, где это возможно.

## ADR-002 · Временный SQLite dev/demo адаптер вместо PostgreSQL в этом срезе

- **Статус:** принято только для local prototype, **не для staging/production**.
- В исходном Git checkout был только README; доступного PostgreSQL binary/service и Docker нет. Нужен был реально работающий первый end-to-end сценарий, а не frontend mock.
- Выбран встроенный `node:sqlite` на Node 22. Данные сохраняются на диск в `data/tutorspace.sqlite`; для тестов используется in-memory DB. Есть `001_init.sql`, foreign keys, составные tenant FK, индексы, `BEGIN IMMEDIATE`, audit log и transactional outbox.
- Это experimental API Node; не использовать на production. Нативный multi-instance scaling, PostgreSQL exclusion constraint, Prisma migrations, RLS и PG concurrency пока отсутствуют.
- **Migration gate:** до staging заменить адаптер на PostgreSQL + Prisma, добавить compose service/CI DB и доказать миграцию + restore + concurrency tests. Не объявлять milestone production-ready раньше.

## ADR-003 · Аутентификация MVP

- Пароли: Argon2id (`argon2`, memory 19 MiB, time 2, parallelism 1); opaque 256-bit random cookie, в БД хранится только SHA-256 token hash; cookie `HttpOnly`, `SameSite=Lax`, `Secure` в production.
- Mutating session endpoints требуют synchronizer CSRF token в заголовке; он стабилен между вкладками и не является credential для входа. Session ограничена сроком 14 дней и отзывается на logout.
- Вход и регистрация ограничены in-memory rate limiter. Это достаточно для локальной демонстрации, но не заменяет распределённый limiter и abuse monitoring.
- Email подтверждение, reset, приглашения, 2FA и multi-workspace selection не реализованы; статус ограничений показан в roadmap.

## ADR-004 · Деньги и операции

- Деньги в БД — целые minor units (копейки для RUB), не `float`. UI показывает валюту, заданную workspace.
- Финансовый журнал разделяет `charge`, `payment`, `refund`, `expense`; dashboard различает поступления и открытые начисления.
- Завершение урока вызывает idempotent charge с уникальным `lesson:<id>:charge`; повтор команды не создаёт повторное начисление.
- Ручная запись оплаты не является эквайрингом. Значение метода `sandbox` — лишь метка локальной записи; sandbox subscription/payment adapter из brief не реализован.

## ADR-005 · Время

- API принимает timestamp с часовым поясом, сохраняет UTC ISO-строку, workspace содержит IANA timezone.
- Дневная и месячная сводка использует границы локального календаря workspace. Проверены DST-дни `Europe/Tirane` (23/25 часов).
- Интерфейс использует `Intl` и timezone организации; календарные повторения/exceptions, PG range exclusion и тесты всех региональных переходов — отдельный этап.

## ADR-006 · Demo data

- Seed содержит только синтетические имена, `example.test` контакты и фиктивные учебные события.
- Demo seed запускается только вне `NODE_ENV=production`, однократен для пустой DB и не сбрасывает пользовательскую базу.
- Существующий локальный seed — не полноценный demo dataset из brief (8 вместо 30 учеников; нет центра/родителей/курсов). См. requirement 38.

## ADR-007 · Внешние исследования/интеграции

- Непроверенные конкурентные цены, отзывы и характеристики не представлены как факты.
- В текущем sandbox разрешён outbound доступ только к GitHub/npm/PyPI; официальные сайты из brief здесь не исследованы. Нужна отдельная проверка доступных первоисточников и дат доступа.
- Не подключались внешние платёжные, AI, почтовые, файловые и видеопровайдеры. Услуги не покупались и production не публиковался.
