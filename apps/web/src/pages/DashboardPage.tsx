import { useState } from 'react';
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

function Mascots() {
  return <svg className="lesson-mascots" viewBox="0 0 315 203" aria-hidden="true">
    <path fill="#8260e8" d="M127 203c4-17 18-43 34-66l37-58q23-40 55-11l52 53c21 25 15 64 8 82Z"/>
    <ellipse cx="214" cy="142" rx="17" ry="31" fill="white"/><ellipse cx="252" cy="137" rx="17" ry="31" fill="white"/>
    <ellipse cx="219" cy="130" rx="9" ry="16" fill="#222"/><ellipse cx="258" cy="126" rx="9" ry="16" fill="#222"/>
    <path fill="#d5fa64" d="M8 203C1 170 9 126 31 111s54-24 80-13c34 13 56 67 45 105Z"/>
    <ellipse cx="63" cy="153" rx="17" ry="31" fill="white"/><ellipse cx="102" cy="149" rx="17" ry="31" fill="white"/>
    <ellipse cx="69" cy="140" rx="9" ry="16" fill="#222"/><ellipse cx="108" cy="136" rx="9" ry="16" fill="#222"/>
    <path d="m261 50 5-15m11 24 15-11m-9 24 15-2" stroke="#ff7dd5" strokeWidth="7" strokeLinecap="round"/>
  </svg>;
}

function OverviewTop({data, auth}: {data: DashboardSummary; auth: AuthPayload}) {
  const zone = auth.organization.timezone;
  const dateKey = (value: Date | string) => new Intl.DateTimeFormat('en-CA', {timeZone: zone, dateStyle: 'short'}).format(new Date(value));
  const dayPart = (value: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ru-RU', {timeZone: zone, ...options}).format(value);
  const today = new Date();
  const days = Array.from({length: 7}, (_, i) => new Date(today.getTime() + (i - 2) * 86400000));
  const [day, setDay] = useState(() => dateKey(today));
  const next = data.upcomingLessons[0];
  const lessons = data.upcomingLessons.filter(lesson => dateKey(lesson.startAt) === day);
  return <div className="dashboard-columns overview-top">
    <section className="next-lesson">
      <h2>Ближайшее занятие</h2>
      <div className="next-lesson-card">
        {next ? <>
          <span className="next-student"><span>{initials(next.studentName)}</span>{next.studentName}</span>
          <h3>{next.title}</h3>
          <p>{formatDate(next.startAt, zone)} · {formatTime(next.startAt, zone)}–{formatTime(next.endAt, zone)}</p>
          <Link className="button button-primary" to={`/calendar?lesson=${encodeURIComponent(next.id)}`}>Открыть занятие</Link>
        </> : <><h3>Нет запланированных уроков</h3><p>Новый урок появится здесь.</p><CreateLink to="/calendar">Запланировать урок</CreateLink></>}
      </div>
      <Mascots />
    </section>
    <section className="panel week-panel">
      <div className="panel-heading"><h2>Расписание</h2><Link className="icon-button" to="/calendar" aria-label="Открыть расписание"><ChevronRight size={21}/></Link></div>
      <p className="week-month">{dayPart(days.find(date => dateKey(date) === day) ?? today, {month:'long', year:'numeric'})}</p>
      <div className="week-strip" aria-label="Даты недели">
        {days.map(date => <button key={dateKey(date)} type="button" aria-pressed={day === dateKey(date)} aria-label={dayPart(date, {weekday:'long', day:'numeric', month:'long'})} onClick={() => setDay(dateKey(date))}>
          <span>{dayPart(date, {weekday:'short'})}</span><strong>{dayPart(date, {day:'numeric'})}{data.upcomingLessons.some(lesson => dateKey(lesson.startAt) === dateKey(date)) && <i/>}</strong>
        </button>)}
      </div>
      <div className="week-slots" aria-live="polite">{lessons.length ? lessons.map(lesson => <Link className="button button-secondary" to={`/calendar?lesson=${encodeURIComponent(lesson.id)}`} key={lesson.id} aria-label={lesson.title}>{formatTime(lesson.startAt, zone)}</Link>) : <span>Нет предстоящих занятий</span>}</div>
    </section>
  </div>;
}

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
        title="Обзор"
        description={`${greeting()}, ${firstName}! Вот ваш рабочий день.`}
        action={<CreateLink to="/students">Добавить ученика</CreateLink>}
      />

      <OverviewTop data={data} auth={auth} />
      <div className="dashboard-columns">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">Финансовый обзор</span><h2>Заработок</h2></div>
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

        <section className="panel check-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">Учебный процесс</span><h2>Дела на сегодня</h2></div>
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

      <section className="metric-grid" aria-label="Ключевые показатели">
        <MetricCard label="Активные ученики" value={String(data.activeStudents)} icon={<GraduationCap size={19} />} color="blue" helper="в вашей базе сейчас" />
        <MetricCard label="Уроки сегодня" value={String(data.lessonsToday)} icon={<CalendarClock size={18} />} color="violet" helper="по расписанию кабинета" />
        <MetricCard label="Получено в этом месяце" value={formatMoney(data.monthIncomeMinor, auth.organization.currency)} icon={<Wallet size={18} />} color="green" helper="по записям об оплате" trend="up" />
        <MetricCard label="Задания на проверку" value={String(data.homeworkToReview)} icon={<CheckSquare size={18} />} color="amber" helper="ждут вашего внимания" />
      </section>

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
