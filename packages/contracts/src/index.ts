export type MemberRole =
  | 'owner'
  | 'center_admin'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'system_admin';

export type StudentStatus = 'new' | 'trial' | 'active' | 'paused' | 'completed' | 'archived';
export type LessonStatus =
  | 'scheduled'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rescheduled'
  | 'no_show_student'
  | 'no_show_teacher';
export type HomeworkStatus = 'assigned' | 'in_review' | 'graded' | 'revision' | 'overdue';
export type LedgerEntryType = 'charge' | 'payment' | 'refund' | 'expense';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'sandbox';

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  timezone: string;
  locale: string;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  type: 'private_tutor' | 'center';
  timezone: string;
  currency: string;
  role: MemberRole;
}

export interface AuthPayload {
  user: UserSummary;
  organization: OrganizationSummary;
  csrfToken: string;
}

export interface Student {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  subject: string;
  level: string;
  status: StudentStatus;
  hourlyRateMinor: number;
  balanceMinor: number;
  createdAt: string;
}

export interface Lesson {
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  startAt: string;
  endAt: string;
  status: LessonStatus;
  priceMinor: number;
  createdAt: string;
}

export interface HomeworkItem {
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  description: string;
  dueAt: string;
  maxScore: number;
  status: HomeworkStatus;
  score: number | null;
  feedback: string | null;
  isOverdue: boolean;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  studentId: string;
  studentName: string;
  type: LedgerEntryType;
  amountMinor: number;
  currency: string;
  note: string;
  method: PaymentMethod | null;
  createdAt: string;
}

export interface DashboardSummary {
  activeStudents: number;
  lessonsToday: number;
  monthIncomeMinor: number;
  outstandingMinor: number;
  creditBalanceMinor: number;
  homeworkToReview: number;
  upcomingLessons: Lesson[];
  homeworkToCheck: HomeworkItem[];
  recentStudents: Student[];
  monthlyIncome: Array<{ month: string; amountMinor: number }>;
}

export interface FinanceSummary {
  incomeMonthMinor: number;
  outstandingMinor: number;
  creditBalanceMinor: number;
  collectedMonthMinor: number;
  chargesMonthMinor: number;
  entries: LedgerEntry[];
  nextCursor: string | null;
  monthlyIncome: Array<{ month: string; amountMinor: number }>;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId: string;
  };
}
