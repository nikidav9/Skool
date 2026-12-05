import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpenCheck,
  CalendarClock,
  CalendarPlus,
  CheckSquare,
  ChevronRight,
  CircleAlert,
  Clock3,
  GraduationCap,
  Plus,
  UserRoundPlus,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DashboardSummary } from '../../../../packages/contracts/src/index';
import { api, errorMessage } from '../api';
import { EmptyState, InlineLoading, PageHeader, StatusPill } from '../components/ui';
import { formatDate, formatMoney, formatTime, greeting, initials } from '../format';
import { CreateLink, ViewAll, type AuthPayload } from './shared';

function MetricCard({
  label,
  value,
  icon,
  color,
  helper,
  trend,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  helper: string;
  trend?: 'up' | 'down';
}) {
  return (
    <article className="metric-card">
      <div className="metric-top"><span>{label}</span><span className={`metric-icon metric-${color}`}>{icon}</span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-helper">{trend && <span className={`metric-trend trend-${trend}`}>{trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}</span>}{helper}</div>
    </article>
  );
}

export default function DashboardPage({ auth }: { auth: AuthPayload }) {
  const query = useQuery<DashboardSummary>({ queryKey: ['dashboard'], queryFn: () => api<DashboardSummary>('/dashboard/summary') });
  const firstName = auth.user.fullName.split(/\s+/)[0];

  if (query.isPending) return <div className="dashboard-skeleton"><InlineLoading /></div>;
  if (query.error || !query.data) return <div className="page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить обзор</strong><span>{errorMessage(query.error)}</span></div><button onClick={() => void query.refetch()}>Повторить</button></div>;
  const data = query.data;
  const maxIncome = Math.max(...data.monthlyIncome.map((item) => item.amountMinor), 1);
  const today = new Date();

  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={formatDate(today, auth.organization.timezone, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting()}, ${firstName}!`}
        description="Вот как выглядит ваше рабочее пространство сегодня."
        action={<CreateLink to="/students">Добавить ученика</CreateLink>}
      />

      <section className="metric-grid" aria-label="Ключевые показатели">
        <MetricCard label="Активные ученики" value={String(data.activeStudents)} icon={<GraduationCap size={19} />} color="blue" helper="в вашей базе сейчас" />
        <MetricCard label="Уроки сегодня" value={String(data.lessonsToday)} icon={<CalendarClock size={18} />} color="violet" helper="по расписанию кабинета" />
        <MetricCard label="Получено в этом месяце" value={formatMoney(data.monthIncomeMinor, auth.organization.currency)} icon={<Wallet size={18} />} color="green" helper="по записям об оплате" trend="up" />
        <MetricCard label="Задания на проверку" value={String(data.homeworkToReview)} icon={<CheckSquare size={18} />} color="amber" helper="ждут вашего внимания" />
      </section>

      <div className="dashboard-columns">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">Финансовый обзор</span><h2>Поступления</h2></div>
            <Link className="panel-period-link" to="/finance">Финансы <ChevronRight size={15} /></Link>
          </div>
          <div className="chart-total-row"><strong>{formatMoney(data.monthIncomeMinor, auth.organization.currency)}</strong><span>за текущий месяц</span></div>
          <div className="bar-chart" role="img" aria-label="Поступления за последние шесть месяцев">
            {data.monthlyIncome.map((item, index) => (
              <div className="bar-chart-column" key={`${item.month}-${index}`}>
                <div className="bar-chart-track">
                  <div className={`bar-chart-fill ${index === data.monthlyIncome.length - 1 ? 'bar-current' : ''}`} style={{ height: `${Math.max(item.amountMinor > 0 ? 8 : 3, item.amountMinor / maxIncome * 100)}%` }} title={`${item.month}: ${formatMoney(item.amountMinor, auth.organization.currency)}`} />
                </div>
                <span>{item.month}</span>
              </div>
            ))}
          </div>
          <div className="chart-footnote"><span className="chart-legend-dot" /> Учтённые оплаты, не прогноз</div>
        </section>

        <section className="panel balance-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">Контроль оплат</span><h2>Баланс кабинета</h2></div>
            <div className="balance-icon"><Wallet size={18} /></div>
          </div>
          <div className="balance-amount">{formatMoney(Math.max(0, data.outstandingMinor), auth.organization.currency)}</div>
          <p className="balance-subtitle">Открытые начисления за проведённые уроки</p>
          <div className="balance-credit-row"><span>Авансы учеников</span><strong>{formatMoney(data.creditBalanceMinor, auth.organization.currency)}</strong></div>
          <div className="balance-divider" />
          <Link to="/finance" className="balance-link">Открыть финансовый журнал <ChevronRight size={15} /></Link>
          <div className="balance-note"><CircleAlert size={14} /> Долг и авансы считаются отдельно по каждому ученику; платежи не взаимозачитываются между людьми.</div>
        </section>
      </div>

      <div className="dashboard-columns dashboard-columns-lower">
        <section className="panel list-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">Не пропустите</span><h2>Ближайшие уроки</h2></div>
            <ViewAll to="/calendar" />
          </div>
          {data.upcomingLessons.length === 0 ? (
            <EmptyState icon={<CalendarClock size={20} />} title="В расписании пока пусто" description="Добавьте урок — он появится в обзоре." action={<CreateLink to="/calendar">Запланировать урок</CreateLink>} />
          ) : (
            <div className="upcoming-list">
              {data.upcomingLessons.map((lesson) => (
                <Link to="/calendar" className="upcoming-row" key={lesson.id}>
                  <div className="lesson-date-block"><strong>{formatTime(lesson.startAt, auth.organization.timezone)}</strong><span>{formatDate(lesson.startAt, auth.organization.timezone, { weekday: 'short' })}</span></div>
                  <span className="lesson-dot" />
                  <div className="upcoming-info"><strong>{lesson.title}</strong><span>{lesson.studentName}</span></div>
                  <div className="upcoming-meta"><span>{formatMoney(lesson.priceMinor, auth.organization.currency)}</span><ChevronRight size={16} /></div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="panel check-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">Учебный процесс</span><h2>На проверку</h2></div>
            <ViewAll to="/homework" />
          </div>
          {data.homeworkToCheck.length === 0 ? (
            <EmptyState icon={<CheckSquare size={20} />} title="Всё проверено" description="Здесь появятся полученные от учеников задания." />
          ) : (
            <div className="review-list">
              {data.homeworkToCheck.map((homework) => (
                <Link to="/homework" className="review-row" key={homework.id}>
                  <span className="review-avatar">{initials(homework.studentName)}</span>
                  <span className="review-info"><strong>{homework.title}</strong><small>{homework.studentName} · до {formatDate(homework.dueAt, auth.organization.timezone)}</small></span>
                  <StatusPill tone="amber">Проверить</StatusPill>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel quick-actions-panel">
        <div className="quick-actions-heading"><div><span className="panel-eyebrow">Быстрый старт</span><h2>Что сделаем дальше?</h2></div><span className="quick-action-mark"><Plus size={19} /></span></div>
        <div className="quick-actions-grid">
          <Link to="/students?new=1" className="quick-action-card"><span className="quick-action-icon quick-blue"><UserRoundPlus size={18} /></span><span><strong>Новый ученик</strong><small>Создайте карточку и задайте стоимость</small></span><ChevronRight size={16} /></Link>
          <Link to="/calendar?new=1" className="quick-action-card"><span className="quick-action-icon quick-violet"><CalendarPlus size={18} /></span><span><strong>Запланировать урок</strong><small>Проверим занятость времени</small></span><ChevronRight size={16} /></Link>
          <Link to="/homework?new=1" className="quick-action-card"><span className="quick-action-icon quick-amber"><BookOpenCheck size={18} /></span><span><strong>Назначить задание</strong><small>Добавьте срок и критерии проверки</small></span><ChevronRight size={16} /></Link>
          <Link to="/finance?new=1" className="quick-action-card"><span className="quick-action-icon quick-green"><Wallet size={18} /></span><span><strong>Записать оплату</strong><small>Учёт вручную, без эквайринга</small></span><ChevronRight size={16} /></Link>
        </div>
      </section>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div><span className="panel-eyebrow">Ваша база</span><h2>Недавно добавлены</h2></div>
          <ViewAll to="/students" />
        </div>
        {data.recentStudents.length === 0 ? (
          <EmptyState icon={<GraduationCap size={20} />} title="Добавьте первого ученика" description="Карточка ученика объединяет расписание, задания и расчёты." action={<CreateLink to="/students">Добавить ученика</CreateLink>} />
        ) : (
          <div className="recent-students-grid">
            {data.recentStudents.slice(0, 4).map((student, index) => (
              <Link to="/students" className="student-mini-card" key={student.id}>
                <span className={`student-mini-avatar avatar-color-${index % 4}`}>{initials(student.fullName)}</span>
                <span className="student-mini-info"><strong>{student.fullName}</strong><small>{student.subject} · {student.level || 'уровень не указан'}</small></span>
                <span className={`student-mini-status student-status-${student.status}`}>{student.status === 'active' ? 'Активный' : student.status === 'trial' ? 'Пробный' : student.status === 'new' ? 'Новый' : student.status === 'paused' ? 'Пауза' : student.status}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
      <div className="data-honesty-note"><Clock3 size={14} /><span>Показатели рассчитаны из данных кабинета. Для нового аккаунта отчёты начнут заполняться после добавления учеников, уроков и оплат.</span></div>
    </div>
  );
}
