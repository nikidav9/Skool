# Локальный backup/restore прототипа

Эти скрипты предназначены только для локального SQLite dev/demo.

```bash
npm run backup
npm run restore -- backups/tutorspace-<timestamp>.sqlite data/restore-check.sqlite
```

`backup.mjs` проверяет `integrity_check` и `foreign_key_check`, создаёт консистентный снимок через SQLite `VACUUM INTO` и повторно проверяет снимок. `restore.mjs` принимает только новую целевую ссылку — существующий файл не перезаписывается — затем открывает его read-only и проверяет `integrity_check`/`user_version`.

`DB_PATH` и `BACKUP_DIR` можно переопределить env-переменными. `data/`, `backups/` и `*.sqlite` игнорируются Git.

**Не production backup:** файлы не шифруются, не отправляются off-site, не ротируются и не мониторятся; retention 14 дней/4 недели не настроен. Команды не доказывают восстановление PostgreSQL или объекта S3. Для production нужны PostgreSQL backups, шифрование, отдельное хранилище, ротация, checksum, доступы, alerting и регулярный restore drill в отдельной среде.
