# Тестирование

## Выполняемые локальные команды

```bash
npm run typecheck
npm test
npm run build
```

`npm test` использует Node test runner через `tsx` и SQLite in-memory DB. Текущее покрытие (5 тестов):

- HTTP vertical slice: register/workspace → create student → lesson schedule → homework assignment/receipt/review → payment → finance report.
- CSRF mutation rejection.
- Cross-tenant student lookup returns 404.
- Overlapping lesson rejected; adjacent interval allowed.
- Double lesson completion produces one charge and one `LessonCompleted` event.
- Replayed payment idempotency key does not duplicate ledger entry.
- Synthetic seed is repeatable and login works.
- Money outstanding ignores expenses and treats charge/payment/refund correctly.
- Europe/Tirane DST day ranges are 23/25 hours.

В названиях тестов часть утверждений совмещена в два сценария; coverage не следует воспринимать как исчерпывающее security suite.

## Не тестировалось

- Реальная PostgreSQL миграция/constraints/concurrent booking; SQLite не эквивалент PostgreSQL.
- Playwright browser journeys, accessibility audit, keyboard/mobile, UI optimistic failures.
- Upload/S3/WS/AI/payment webhook flows (эти модули не реализованы).
- Load test, p95, 100+ VU, memory/soak, production infra.
- Backup/restore production DB и offsite encrypted copies.
- Полная матрица RBAC/parent/student/center; эти роли пока отсутствуют.

## План QA

1. Unit: scoring registry per activity type, SM-2 boundaries, mastery, XP replay, packages, recurrence/timezone.
2. PostgreSQL integration: FK/tenant, booking race/exclusion, duplicate webhook, submit replay, outbox retry, RLS context, private storage signatures.
3. Playwright: tutor, learner, guardian, center; desktop/mobile; accessible keyboard; loading/error/empty; reconnect.
4. Security negative tests: org spoof, IDOR file/board/answer, hidden keys, replay, expired invite, mass assignment, malicious upload and prompt injection.
5. k6 only on controlled owned staging; 100/500/1000/2000 VU and WS/large file/soak profiles; publish measured hardware, test mix, p95/error rates and limitations.
