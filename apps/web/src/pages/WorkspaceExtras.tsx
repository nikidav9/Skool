import { useQuery } from '@tanstack/react-query';
import { BarChart3, Bell, BookOpen, CalendarDays, CircleHelp, CreditCard, GraduationCap, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DashboardSummary, HomeworkItem, Lesson } from '../../../../packages/contracts/src/index';
import { api, isStaticPreview } from '../api';
import { InlineLoading, PageHeader, StatusPill } from '../components/ui';
import { Mascot } from '../components/Mascot';
import { formatDate, formatMoney, formatTime } from '../format';
import type { AuthPayload } from './shared';

export function AnalyticsPage({auth}: {auth:AuthPayload}) {
  const q=useQuery({queryKey:['dashboard'],queryFn:()=>api<DashboardSummary>('/dashboard/summary')});
  return <div className="feature-page">
    <PageHeader title="Аналитика" description="Показатели кабинета, рассчитанные из занятий, заданий и оплат." action={<Mascot className="heading-mascot"/>}/>
    {q.isPending?<InlineLoading/>:!q.data?<p>Не удалось загрузить показатели.</p>:<><div className="profile-stats">
      <div className="panel profile-stat"><UsersRound/><span>Активные ученики</span><strong>{q.data.activeStudents}</strong></div>
      <div className="panel profile-stat"><CalendarDays/><span>Занятий сегодня</span><strong>{q.data.lessonsToday}</strong></div>
      <div className="panel profile-stat"><BookOpen/><span>Работ на проверке</span><strong>{q.data.homeworkToReview}</strong></div>
      <div className="panel profile-stat"><CreditCard/><span>Поступления за месяц</span><strong>{formatMoney(q.data.monthIncomeMinor,auth.organization.currency)}</strong></div>
    </div><section className="panel profile-panel"><h2><BarChart3 size={20}/> Доход по месяцам</h2>
    {q.data.monthlyIncome.map(m=><div key={m.month} className="score-row"><span>{m.month}</span><progress max={Math.max(1,...q.data.monthlyIncome.map(x=>x.amountMinor))} value={Math.max(0,m.amountMinor)} aria-label={m.month}/><b>{formatMoney(m.amountMinor,auth.organization.currency)}</b></div>)}
    <Link className="text-link" to="/finance">К финансовому журналу</Link></section></>}
  </div>;
}

export function NotificationsPage({auth}:{auth:AuthPayload}) {
  const q=useQuery({queryKey:['dashboard'],queryFn:()=>api<DashboardSummary>('/dashboard/summary')});
  const data=q.data;
  return <div className="feature-page"><PageHeader title="Уведомления" description="Предстоящие события и работы, которые ждут проверки." action={<Mascot className="heading-mascot"/>}/>
    {q.isPending?<InlineLoading/>:!data?<p>Не удалось загрузить события.</p>:<section className="panel profile-panel"><h2><Bell size={19}/> События кабинета</h2>
      {data.upcomingLessons.map(l=><Link className="profile-data-row" to={`/calendar?lesson=${l.id}`} key={l.id}><span><strong>{l.title}</strong><small>{l.studentName} · {formatDate(l.startAt,auth.organization.timezone)}</small></span><StatusPill tone="blue">Занятие</StatusPill></Link>)}
      {data.homeworkToCheck.map(h=><Link className="profile-data-row" to="/homework" key={h.id}><span><strong>{h.title}</strong><small>{h.studentName}</small></span><StatusPill tone="amber">На проверку</StatusPill></Link>)}
      {!data.upcomingLessons.length&&!data.homeworkToCheck.length&&<p>Новых событий нет.</p>}
    </section>}
  </div>;
}

export function HelpPage() {
  return <div className="feature-page"><PageHeader title="Помощь и поддержка" description="Ответы о демонстрационной версии TutorSpace." action={<Mascot className="heading-mascot"/>}/>
  <section className="panel profile-panel"><h2><CircleHelp size={20}/> Частые вопросы</h2>
  <details><summary>Как открыть карточку ученика?</summary><p>Перейдите в «Ученики» и нажмите на имя в таблице.</p></details>
  <details><summary>Как сменить вид календаря?</summary><p>В расписании есть переключатель «День», «Неделя», «Месяц» и «Список».</p></details>
  <details><summary>Можно ли сохранять изменения в публичном демо?</summary><p>Нет. Демо показывает тестовые данные. Реальные сообщения, платежи и аккаунты не подключены.</p></details>
  {isStaticPreview&&<Link className="button button-secondary button-sm" to="/preview/states">Все экраны и состояния</Link>}
  </section></div>;
}

export function RolePreviewPage({auth,role}:{auth:AuthPayload;role:'student'|'parent'}) {
  const id='20000000-0000-4000-8000-000000000003';
  const lessons=useQuery({queryKey:['lessons'],enabled:isStaticPreview,queryFn:()=>api<{items:Lesson[]}>('/lessons?limit=100')});
  const homework=useQuery({queryKey:['homework','student-profile'],enabled:isStaticPreview,queryFn:()=>api<{items:HomeworkItem[]}>('/homework?limit=100')});
  if(!isStaticPreview)return <div className="feature-page"><PageHeader title="Нет доступа" description="Кабинеты ученика и родителя ещё не подключены."/><Link className="button button-secondary" to="/">К обзору</Link></div>;
  const isStudent=role==='student';
  return <div className="feature-page">
    <PageHeader title={isStudent?'Кабинет ученика':'Кабинет родителя'} description="Образец интерфейса с тестовыми данными. Это не отдельная учётная запись."/>
    <section className="role-hero panel"><div><StatusPill tone="blue">Демонстрация</StatusPill><h2>София Петрова</h2><p>10 класс · Физика</p></div><Mascot/></section>
    <div className="module-grid"><section className="panel profile-panel"><h2><CalendarDays size={20}/> {isStudent?'Мои занятия':'Занятия ребёнка'}</h2>
      {(lessons.data?.items??[]).filter(l=>l.studentId===id).map(l=><div className="profile-data-row" key={l.id}><strong>{l.title}</strong><span>{formatDate(l.startAt,auth.organization.timezone)} · {formatTime(l.startAt,auth.organization.timezone)}</span></div>)}
    </section><section className="panel profile-panel"><h2><GraduationCap size={20}/> {isStudent?'Мои задания':'Результаты ребёнка'}</h2>
      {(homework.data?.items??[]).filter(h=>h.studentId===id).map(h=><div className="profile-data-row" key={h.id}><strong>{h.title}</strong><StatusPill tone="green">{h.score??'—'}/{h.maxScore}</StatusPill></div>)}
    </section></div>
    <p className="module-note"><Link to="/settings">Вернуться к настройкам кабинета преподавателя</Link></p>
  </div>;
}

export function NotFoundPage() {
  return <div className="feature-page"><section className="panel module-card module-empty unavailable-view"><Mascot/><h1>Страница не найдена</h1><p>Возможно, ссылка устарела или была введена с ошибкой.</p><Link className="button button-primary" to="/">На главную</Link></section></div>;
}

export function EntryPreview({mode}:{mode:'login'|'register'|'recovery'}) {
  const registration=mode==='register';
  const recovery=mode==='recovery';
  return <div className="feature-page"><div className="entry-preview-layout">
    <section className="panel module-card"><StatusPill tone="blue">Макет формы</StatusPill><PageHeader title={registration?'Создание аккаунта':recovery?'Восстановление пароля':'Вход в аккаунт'} description="Демонстрация интерфейса. Не вводите реальные данные."/>
    {registration&&<div className="entry-roles"><span>Преподаватель</span><Link to="/preview/student">Ученик</Link><Link to="/preview/parent">Родитель</Link></div>}
    <label className="field"><span>Email</span><input type="email" value="preview@example.com" readOnly/></label>
    {!recovery&&<label className="field"><span>Пароль</span><input type="password" placeholder="Недоступно в демо" disabled/></label>}
    <button type="button" className="button button-primary" disabled>{registration?'Создать аккаунт':recovery?'Отправить письмо':'Войти'}</button>
    <div className="entry-links"><Link className="text-link" to={registration||recovery?'/preview/login':'/preview/register'}>{registration||recovery?'Вернуться ко входу':'Регистрация'}</Link>{!recovery&&<Link className="text-link" to="/preview/recovery">Забыли пароль?</Link>}</div></section>
    <div className="entry-illustration"><Mascot/></div>
  </div></div>;
}
