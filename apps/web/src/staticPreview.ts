import type {
  AuthPayload,
  DashboardSummary,
  FinanceSummary,
  HomeworkItem,
  LedgerEntry,
  Lesson,
  Student,
} from '../../../packages/contracts/src/index';

const today = new Date();
const iso = (minutesFromNow: number) => new Date(today.getTime() + minutesFromNow * 60_000).toISOString();
const daysFromNow = (days: number) => iso(days * 24 * 60);
const nextSlot = (utcHour:number, addMinutes=0) => {
  const time = new Date(today);
  time.setUTCHours(utcHour,0,0,0);
  if (time.getTime() <= today.getTime()) time.setUTCDate(time.getUTCDate()+1);
  return new Date(time.getTime()+addMinutes*60000).toISOString();
};
const monthLabels = Array.from({ length: 6 }, (_, index) => {
  const date = new Date(today.getFullYear(), today.getMonth() - 5 + index, 1);
  return new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(date).replace('.', '');
});

export const previewAuth: AuthPayload = {
  user: {
    id: '10000000-0000-4000-8000-000000000001',
    email: 'preview@tutorspace.example',
    fullName: 'Алексей Иванов',
    timezone: 'Europe/Tirane',
    locale: 'ru',
  },
  organization: {
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Кабинет Алексея',
    type: 'private_tutor',
    timezone: 'Europe/Tirane',
    currency: 'RUB',
    role: 'owner',
  },
  csrfToken: 'static-preview-only',
};

export const previewStudents: Student[] = [
  {
    id: '20000000-0000-4000-8000-000000000001', fullName: 'Мария Иванова', email: null, phone: null,
    subject: 'Математика', level: '8 класс', status: 'active', hourlyRateMinor: 280_000,
    balanceMinor: 100_000, createdAt: iso(-60 * 24 * 60),
  },
  {
    id: '20000000-0000-4000-8000-000000000002', fullName: 'Антон Соколов', email: null, phone: null,
    subject: 'Английский', level: 'B1', status: 'active', hourlyRateMinor: 300_000,
    balanceMinor: -150_000, createdAt: iso(-45 * 24 * 60),
  },
  {
    id: '20000000-0000-4000-8000-000000000003', fullName: 'София Петрова', email: null, phone: null,
    subject: 'Физика', level: '10 класс', status: 'active', hourlyRateMinor: 320_000,
    balanceMinor: -170_000, createdAt: iso(-30 * 24 * 60),
  },
  {
    id: '20000000-0000-4000-8000-000000000004', fullName: 'Лев Смирнов', email: null, phone: null,
    subject: 'Математика', level: '7 класс', status: 'active', hourlyRateMinor: 250_000,
    balanceMinor: 0, createdAt: iso(-14 * 24 * 60),
  },
  {
    id: '20000000-0000-4000-8000-000000000005', fullName: 'Дарья Волкова', email: null, phone: null,
    subject: 'Химия', level: '11 класс', status: 'paused', hourlyRateMinor: 340_000,
    balanceMinor: 0, createdAt: iso(-7 * 24 * 60),
  },
];

export const previewLessons: Lesson[] = [
  {
    id: '30000000-0000-4000-8000-000000000001', studentId: previewStudents[0]!.id,
    studentName: previewStudents[0]!.fullName, title: 'Системы линейных уравнений',
    startAt: nextSlot(14), endAt: nextSlot(14,60), status: 'scheduled', priceMinor: 280_000, createdAt: iso(-24 * 60),
  },
  {
    id: '30000000-0000-4000-8000-000000000002', studentId: previewStudents[1]!.id,
    studentName: previewStudents[1]!.fullName, title: 'Speaking: планы на выходные',
    startAt: nextSlot(18), endAt: nextSlot(18,60), status: 'confirmed', priceMinor: 300_000, createdAt: iso(-48 * 60),
  },
  {
    id: '30000000-0000-4000-8000-000000000003', studentId: previewStudents[2]!.id,
    studentName: previewStudents[2]!.fullName, title: 'Законы сохранения энергии',
    startAt: iso(-210), endAt: iso(-150), status: 'completed', priceMinor: 320_000, createdAt: iso(-24 * 60 * 3),
  },
  ...[[-3,4,'Основы алгебры',0],[-2,2,'Механическая работа',2],[-1,3,'Уравнения и графики',3],[1,2,'Движение и ускорение',2],[2,3,'Дроби и пропорции',3],[3,0,'График квадратичной функции',0],[4,1,'Revision: future forms',1],[5,4,'Химические реакции',4]].map(([days, slot, title, studentIndex],i):Lesson=>{
    const start=new Date(today);start.setUTCDate(start.getUTCDate()+Number(days));start.setUTCHours(8+Number(slot)*2,0,0,0);
    const student=previewStudents[Number(studentIndex)]!;
    return {id:`30000000-0000-4000-8000-${String(i+4).padStart(12,'0')}`,studentId:student.id,studentName:student.fullName,title:String(title),startAt:start.toISOString(),endAt:new Date(start.getTime()+3600000).toISOString(),status:Number(days)<0?'completed':'scheduled',priceMinor:student.hourlyRateMinor,createdAt:daysFromNow(-9)};
  }),

];

export const previewHomework: HomeworkItem[] = [
  {
    id: '40000000-0000-4000-8000-000000000001', studentId: previewStudents[0]!.id,
    studentName: previewStudents[0]!.fullName, title: 'Практика: квадратные уравнения',
    description: 'Решить задания 1–6 и приложить ход решения.', dueAt: daysFromNow(2), maxScore: 10,
    status: 'in_review', score: null, feedback: null, isOverdue: false, createdAt: iso(-60 * 60),
  },
  {
    id: '40000000-0000-4000-8000-000000000002', studentId: previewStudents[1]!.id,
    studentName: previewStudents[1]!.fullName, title: 'Письмо другу о путешествии',
    description: 'Напишите короткое письмо на английском языке.', dueAt: daysFromNow(3), maxScore: 20,
    status: 'in_review', score: null, feedback: null, isOverdue: false, createdAt: iso(-36 * 60),
  },
  {
    id: '40000000-0000-4000-8000-000000000003', studentId: previewStudents[2]!.id,
    studentName: previewStudents[2]!.fullName, title: 'Задачи на импульс',
    description: 'Покажите формулы и единицы измерения.', dueAt: daysFromNow(-2), maxScore: 10,
    status: 'graded', score: 9, feedback: 'Отличная работа. Проверьте оформление единиц.', isOverdue: false, createdAt: iso(-5 * 24 * 60),
  },
  {
    id: '40000000-0000-4000-8000-000000000004', studentId: previewStudents[3]!.id,
    studentName: previewStudents[3]!.fullName, title: 'Упражнения на дроби',
    description: 'Повторить сокращение дробей и решить примеры.', dueAt: daysFromNow(1), maxScore: 12,
    status: 'revision', score: 8, feedback: 'Проверьте решения в заданиях 4 и 7.', isOverdue: false, createdAt: iso(-4 * 24 * 60),
  },
  {
    id: '40000000-0000-4000-8000-000000000005', studentId: previewStudents[0]!.id,
    studentName: previewStudents[0]!.fullName, title: 'Повторение: проценты',
    description: 'Решить задачу на скидки и объяснить ход решения.', dueAt: daysFromNow(-4), maxScore: 10,
    status: 'overdue', score: null, feedback: null, isOverdue: true, createdAt: iso(-8 * 24 * 60),
  },
  ...[[-13,'Равноускоренное движение',7],[-9,'Путь и перемещение',8],[-6,'Силы и законы Ньютона',8]].map(([days,title,score],i):HomeworkItem=>({
    id:`40000000-0000-4000-8000-${String(i+6).padStart(12,'0')}`,studentId:previewStudents[2]!.id,studentName:previewStudents[2]!.fullName,title:String(title),description:'Решите задачи и поясните формулы.',dueAt:daysFromNow(Number(days)),maxScore:10,status:'graded',score:Number(score),feedback:'Проверьте единицы измерения.',isOverdue:false,createdAt:daysFromNow(Number(days)-3),
  })),

];

const monthlyIncome = monthLabels.map((month, index) => ({
  month,
  amountMinor: [280_000, 340_000, 420_000, 390_000, 460_000, 500_000][index]!,
}));

export const previewDashboard: DashboardSummary = {
  activeStudents: 4,
  lessonsToday: previewLessons.filter(l=>new Intl.DateTimeFormat('en-CA',{timeZone:previewAuth.organization.timezone}).format(new Date(l.startAt))===new Intl.DateTimeFormat('en-CA',{timeZone:previewAuth.organization.timezone}).format(today)&&l.status!=='cancelled').length,
  monthIncomeMinor: 500_000,
  outstandingMinor: 100_000,
  creditBalanceMinor: 320_000,
  homeworkToReview: 2,
  upcomingLessons: previewLessons.filter((lesson) => lesson.status === 'scheduled' || lesson.status === 'confirmed').sort((a,b)=>a.startAt.localeCompare(b.startAt)).slice(0,6),
  homeworkToCheck: previewHomework.filter((item) => item.status === 'in_review'),
  recentStudents: previewStudents.slice().reverse(),
  monthlyIncome,
};

export const previewLedgerEntries: LedgerEntry[] = [
  {
    id: '50000000-0000-4000-8000-000000000001', studentId: previewStudents[0]!.id,
    studentName: previewStudents[0]!.fullName, type: 'payment', amountMinor: 180_000,
    currency: 'RUB', note: 'Оплата за занятие', method: 'bank_transfer', createdAt: iso(-2 * 60 * 60),
  },
  {
    id: '50000000-0000-4000-8000-000000000002', studentId: previewStudents[0]!.id,
    studentName: previewStudents[0]!.fullName, type: 'charge', amountMinor: 280_000,
    currency: 'RUB', note: 'Завершённый урок', method: null, createdAt: iso(-5 * 60 * 60),
  },
  {
    id: '50000000-0000-4000-8000-000000000003', studentId: previewStudents[1]!.id,
    studentName: previewStudents[1]!.fullName, type: 'payment', amountMinor: 150_000,
    currency: 'RUB', note: 'Аванс за занятия', method: 'cash', createdAt: iso(-2 * 24 * 60),
  },
  {
    id: '50000000-0000-4000-8000-000000000004', studentId: previewStudents[2]!.id,
    studentName: previewStudents[2]!.fullName, type: 'payment', amountMinor: 170_000,
    currency: 'RUB', note: 'Аванс за занятия', method: 'bank_transfer', createdAt: iso(-5 * 24 * 60),
  },
];

export const previewFinance: FinanceSummary = {
  incomeMonthMinor: 500_000,
  outstandingMinor: 100_000,
  creditBalanceMinor: 320_000,
  collectedMonthMinor: 500_000,
  chargesMonthMinor: 280_000,
  entries: previewLedgerEntries,
  nextCursor: null,
  monthlyIncome,
};
