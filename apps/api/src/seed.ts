import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';
import { inTransaction } from './domain.js';
import { hashPassword } from './security.js';

export const DEMO_EMAIL = 'demo@tutorspace.local';
export const DEMO_PASSWORD = 'TutorSpaceDemo2026!';

const demoStudents = [
  { name: 'Алина Воронова', subject: 'Английский', level: 'B1 · intermediate', status: 'active', rate: 250_000 },
  { name: 'Максим Соколов', subject: 'Математика', level: '8 класс', status: 'active', rate: 300_000 },
  { name: 'София Ким', subject: 'Английский', level: 'A2 · elementary', status: 'active', rate: 220_000 },
  { name: 'Даниил Волков', subject: 'Физика', level: '10 класс', status: 'trial', rate: 350_000 },
  { name: 'Ева Смирнова', subject: 'Математика', level: '7 класс', status: 'active', rate: 280_000 },
  { name: 'Тимур Алиев', subject: 'Английский', level: 'B2 · upper-intermediate', status: 'new', rate: 260_000 },
  { name: 'Мила Крылова', subject: 'Русский язык', level: '5 класс', status: 'paused', rate: 200_000 },
  { name: 'Арсен Григорян', subject: 'Математика', level: '9 класс', status: 'active', rate: 320_000 },
] as const;

export async function seedDemo(db: Db): Promise<void> {
  const userCount = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;
  if (userCount > 0) return;

  const userId = randomUUID();
  const organizationId = randomUUID();
  const now = new Date();
  const nowIso = now.toISOString();
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const students = demoStudents.map((student) => ({ ...student, id: randomUUID() }));

  inTransaction(db, () => {
    db.prepare(
      `INSERT INTO users (id, email, full_name, password_hash, status, locale, timezone, created_at)
       VALUES (?, ?, 'Алексей Миронов', ?, 'active', 'ru', 'Europe/Tirane', ?)`,
    ).run(userId, DEMO_EMAIL, passwordHash, nowIso);
    db.prepare(
      `INSERT INTO organizations (id, name, type, timezone, currency, created_at)
       VALUES (?, 'Кабинет Алексея', 'private_tutor', 'Europe/Tirane', 'RUB', ?)`,
    ).run(organizationId, nowIso);
    db.prepare(
      `INSERT INTO organization_members (organization_id, user_id, role, status, created_at)
       VALUES (?, ?, 'owner', 'active', ?)`,
    ).run(organizationId, userId, nowIso);

    for (const [index, student] of students.entries()) {
      db.prepare(
        `INSERT INTO students (id, organization_id, full_name, email, phone, subject, level, status, hourly_rate_minor, private_notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, '', ?, ?)`,
      ).run(student.id, organizationId, student.name, `student${index + 1}@example.test`, student.subject, student.level, student.status, student.rate, nowIso, nowIso);
    }

    const lessonTimes = [
      { student: 0, offsetHours: 2, title: 'Разговорная практика' },
      { student: 1, offsetHours: 5, title: 'Квадратные уравнения' },
      { student: 2, offsetHours: 27, title: 'Past Simple и Present Perfect' },
      { student: 3, offsetHours: 31, title: 'Подготовка к пробному уроку' },
      { student: 4, offsetHours: 52, title: 'Дроби и проценты' },
      { student: 7, offsetHours: 76, title: 'Подготовка к контрольной' },
    ];
    for (const item of lessonTimes) {
      const startAt = new Date(now.getTime() + item.offsetHours * 60 * 60 * 1000);
      const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
      const student = students[item.student]!;
      db.prepare(
        `INSERT INTO lessons (id, organization_id, student_id, title, start_at, end_at, status, price_minor, notes, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?, '', ?, ?, ?)`,
      ).run(randomUUID(), organizationId, student.id, item.title, startAt.toISOString(), endAt.toISOString(), student.rate, userId, nowIso, nowIso);
    }

    const pastLessonId = randomUUID();
    const pastStart = new Date(now.getTime() - 72 * 60 * 60 * 1000);
    const pastEnd = new Date(pastStart.getTime() + 60 * 60 * 1000);
    db.prepare(
      `INSERT INTO lessons (id, organization_id, student_id, title, start_at, end_at, status, price_minor, notes, created_by, created_at, updated_at)
       VALUES (?, ?, ?, 'Английский: времена', ?, ?, 'completed', ?, '', ?, ?, ?)`,
    ).run(pastLessonId, organizationId, students[0]!.id, pastStart.toISOString(), pastEnd.toISOString(), students[0]!.rate, userId, pastEnd.toISOString(), pastEnd.toISOString());

    const chargeId = randomUUID();
    db.prepare(
      `INSERT INTO ledger_entries (id, organization_id, student_id, lesson_id, type, amount_minor, currency, note, method, idempotency_key, created_by, created_at)
       VALUES (?, ?, ?, ?, 'charge', ?, 'RUB', 'Начисление за завершённый урок', NULL, ?, ?, ?)`,
    ).run(chargeId, organizationId, students[0]!.id, pastLessonId, students[0]!.rate, `lesson:${pastLessonId}:charge`, userId, pastEnd.toISOString());
    db.prepare(
      `INSERT INTO ledger_entries (id, organization_id, student_id, type, amount_minor, currency, note, method, idempotency_key, created_by, created_at)
       VALUES (?, ?, ?, 'payment', 150000, 'RUB', 'Оплата за 2 занятия', 'bank_transfer', 'seed:payment:one', ?, ?)`,
    ).run(randomUUID(), organizationId, students[0]!.id, userId, new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString());
    db.prepare(
      `INSERT INTO ledger_entries (id, organization_id, student_id, type, amount_minor, currency, note, method, idempotency_key, created_by, created_at)
       VALUES (?, ?, ?, 'payment', 320000, 'RUB', 'Оплата за занятия в декабре', 'cash', 'seed:payment:two', ?, ?)`,
    ).run(randomUUID(), organizationId, students[1]!.id, userId, new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString());

    const homeworkRows = [
      { student: 0, title: 'Эссе: мой обычный день', description: 'Напишите 8–10 предложений в Present Simple.', due: 1, status: 'in_review', score: null, feedback: null },
      { student: 1, title: 'Домашняя работа № 12', description: 'Решите уравнения из конспекта. Покажите ход решения.', due: 2, status: 'assigned', score: null, feedback: null },
      { student: 2, title: 'Карточки: irregular verbs', description: 'Повторите 20 глаголов и составьте 5 предложений.', due: 3, status: 'in_review', score: null, feedback: null },
      { student: 4, title: 'Проценты в задачах', description: 'Решите 6 задач на скидки и наценки.', due: -2, status: 'graded', score: 8, feedback: 'Хорошая работа. В задаче 4 перепроверьте единицы.' },
      { student: 7, title: 'Подготовка к контрольной', description: 'Повторите тему и решите тренировочный вариант.', due: 5, status: 'assigned', score: null, feedback: null },
    ] as const;
    for (const item of homeworkRows) {
      const createdAt = item.due < 0 ? new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) : now;
      const dueAt = new Date(now.getTime() + item.due * 24 * 60 * 60 * 1000);
      db.prepare(
        `INSERT INTO homework (id, organization_id, student_id, title, description, due_at, max_score, status, score, feedback, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 10, ?, ?, ?, ?, ?, ?)`,
      ).run(randomUUID(), organizationId, students[item.student]!.id, item.title, item.description, dueAt.toISOString(), item.status, item.score ?? null, item.feedback, userId, createdAt.toISOString(), nowIso);
    }
  });
}
