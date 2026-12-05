import 'dotenv/config';
import { createApp } from './app.js';
import { createDatabase } from './db.js';
import { seedDemo } from './seed.js';

const port = Number(process.env.API_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('API_PORT must be an integer between 1 and 65535.');
}

const db = createDatabase();
if (process.env.NODE_ENV !== 'production' && process.env.DEMO_SEED !== 'false') {
  await seedDemo(db);
}

const app = createApp(db);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`TutorSpace API listening on 0.0.0.0:${port}`);
  console.log(`Database: ${process.env.DB_PATH ?? './data/tutorspace.sqlite'}`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down API...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
