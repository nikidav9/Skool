# Производительность и масштабирование

## Требования из brief

Гипотеза из исходного spec: около 1000 активных web-пользователей, 1 запрос/10 секунд (~100 RPS, пик 300 RPS); это **цель для проверки**, не результат и не обещание. Видеопотоки отделены от обычного API. Нужны пагинация, индексирование, bounded DB pool, code splitting, tenant-aware caching, async queues, WebSocket backpressure и измерения p95/5xx/queue lag/DB locks/event loop/memory.

## Текущее состояние

- Один API процесс + один Vite dev process.
- SQLite локальный file DB, синхронный драйвер; при росте/параллелизме это ограничение.
- Индексы есть на tenant/status/date и ledger/outbox; студенческий список поддерживает cursor.
- Нет load benchmark, cache layer, connection pool, worker/queue consumer, WS, deployment replicas или observability stack.

## План измерения

1. После Postgres-перехода создать синтетические tenant-scoped данные (не PII).
2. Зафиксировать hardware, версии, connection limits и точный запросный mix.
3. Проверить EXPLAIN ANALYZE и N+1; воспроизвести race booking/ledger idempotency.
4. k6: 100 VU / 15m, 500 / 30m, 1000 / 60m, 2000 / 15m, spike, WS отдельно, 8h soak — только на собственной staging.
5. Публиковать фактические p50/p95/p99, 5xx, throughput, CPU/RAM/IOPS/DB saturation, отклонения, ограничения и дату.

Никаких нагрузочных результатов пока нет; числа из brief не переносить в маркетинговые материалы.
