# Локальный запуск и размещение

## Сейчас поддерживается

- Node.js 22.12+, npm; локальный web dev server и Express API.
- Vite слушает `0.0.0.0:5173`; API слушает `0.0.0.0:3001`.
- Browser вызывает относительный `/api/v1`; Vite dev proxy обращается к API. Не подменяйте browser URL на localhost.
- Локальная SQLite DB: `data/tutorspace.sqlite` (игнорируется Git), demo seed только в non-production.
- Настройки в `.env.example`; API загружает `.env` через dotenv, Vite читает `.env` самостоятельно.

## Публичный статический предпросмотр на GitHub Pages

Целевой URL проекта: <https://nikidav9.github.io/Skool/>. Workflow `.github/workflows/pages.yml` публикует только Vite build из текущей рабочей ветки. В этой сборке HashRouter работает на project path, API заменён локальными синтетическими fixture-данными, все изменяющие запросы отклоняются. Нет настоящей аутентификации, API, хранения данных, платежей или бэкенда; это read-only просмотр интерфейса, а не production deployment.

**Текущий статус:** опубликовано 2026-12-05 из ветки `arena/1f7ca538-skool`; GitHub Actions run `47504737167` завершился успешно. Целевая ветка разрешена в environment `github-pages`. Сайт: <https://nikidav9.github.io/Skool/>.

## Ограничение

В этом sandbox нет PostgreSQL/Docker runtime. Compose/Docker production deployment не проверены и не предоставляются как готовая инфраструктура. Web `npm run build` не собирает/упаковывает API. Не публиковать backend как production и не хранить реальные данные.

## До staging

1. Перейти на Node LTS с поддержанным runtime; убрать experimental `node:sqlite`.
2. PostgreSQL + Prisma migrations; `docker compose` для local PG; CI service/container и миграционный тест.
3. Раздельные `development`, `staging`, `production`; secrets вне репозитория; ограниченные DB credentials.
4. Готовые immutable образы и release workflow; production сервер только скачивает образ, не собирает исходники.
5. TLS, secure cookies, proxy/origin/CSP review, readiness/liveness, graceful shutdown, CPU/memory/connection limits, rollback.
6. Отдельное приватное S3-совместимое хранилище; закрытая сетка; signed URLs и quotas.
7. Backup/restore design, encrypted offsite copies, retention and restore drill; мониторинг, alerting, redaction.
8. Правовая/инфраструктурная проверка регионального размещения данных и текущих цен у провайдеров; никаких неподтверждённых смет.

Production backend deploy не выполнялся; GitHub Pages — только read-only UI preview. Внешние сервисы не покупались и не подключались.
