import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpenCheck, CalendarDays, Check, CheckSquare, CircleAlert, CreditCard, GraduationCap, Play, Plus, TrendingUp, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DashboardSummary, HomeworkItem, Lesson } from '../../../../packages/contracts/src/index';
import { api, errorMessage, isStaticPreview } from '../api';
import { Mascot } from '../components/Mascot';
import { DemoPortrait, ReferenceHeading, ReferenceIncome } from '../components/ReferenceParts';
import { InlineLoading, StatusPill } from '../components/ui';
import { formatDate, formatMoney, formatTime, initials } from '../format';
import type { AuthPayload } from './shared';

export default function DashboardPage({auth}: {auth:AuthPayload}) {
  const q=useQuery({queryKey:['dashboard'],queryFn:()=>api<DashboardSummary>('/dashboard/summary')});
  const l=useQuery({queryKey:['lessons'],queryFn:()=>api<{items:Lesson[]}>('/lessons?limit=100')});
  const h=useQuery({queryKey:['homework','overview-short'],queryFn:()=>api<{items:HomeworkItem[]}>('/homework?limit=20')});
  if(q.isPending)return <div className="dashboard-skeleton"><InlineLoading/></div>;
  if(!q.data)return <div className="page-error"><CircleAlert size={18}/><div><strong>Не удалось загрузить обзор</strong><span>{errorMessage(q.error)}</span></div><button onClick={()=>void q.refetch()}>Повторить</button></div>;
  const data=q.data;
  const zone=auth.organization.timezone;
  const today=new Date();
  const todayKey=formatDate(today,zone,{year:'numeric'});
  const monthKey=formatDate(today,zone,{month:'long',year:'numeric',day:undefined});
  const all=l.data?.items??[];
  const monthCount=l.data&&all.length<100?all.filter(x=>formatDate(x.startAt,zone,{month:'long',year:'numeric',day:undefined})===monthKey&&x.status!=='cancelled').length:null;
  const latest=data.upcomingLessons[0];
  const listToday=(l.data?all:data.upcomingLessons).filter(x=>formatDate(x.startAt,zone,{year:'numeric'})===todayKey&&x.status!=='cancelled').sort((a,b)=>a.startAt.localeCompare(b.startAt)).slice(0,3);
  const list=listToday.length?listToday:data.upcomingLessons.slice(0,3);
  const tasks=[...data.homeworkToCheck,...(h.data?.items??[]).filter(x=>x.status==='graded'&&!data.homeworkToCheck.some(d=>d.id===x.id))].slice(0,3);
  const user=auth.user.fullName.split(/\s+/)[0];
  const allTasks=h.data?.items??[];
  return <div className="dashboard-page faithful-dashboard">
    <div className="dashboard-greeting"><h1>Привет, {user}! <span aria-hidden="true">👋</span></h1><p>Удачных занятий и продуктивной недели!</p></div>
    <div className="faithful-dashboard-grid">
      <section className="next-lesson faithful-next">
        <h2>Ближайшее занятие</h2>
        {latest?<div className="next-lesson-card">
          <h3>{latest.studentName}</h3>
          <p className="faithful-lesson-topic">{latest.title}</p>
          <p className="faithful-lesson-when"><CalendarDays size={15}/><span>{formatDate(latest.startAt,zone)===formatDate(today,zone)?'Сегодня':formatDate(latest.startAt,zone)}, {formatTime(latest.startAt,zone)}–{formatTime(latest.endAt,zone)}</span></p>
          <Link className="button button-primary" to={`/calendar?lesson=${encodeURIComponent(latest.id)}`}><Play size={13} fill="currentColor"/> Открыть занятие</Link>
        </div>:<div className="next-lesson-card"><h3>Нет занятий</h3><p>Запланируйте первое занятие.</p><Link className="button button-primary" to="/calendar?new=1">Добавить занятие</Link></div>}
        <Mascot className="lesson-mascots"/>
      </section>
      <div className="faithful-metrics" aria-label="Ключевые показатели">
        <Link to="/students" className="faithful-metric pastel-mint"><span><UsersRound size={24}/> Активные ученики</span><b>{data.activeStudents}</b></Link>
        <Link to="/calendar" className="faithful-metric pastel-yellow"><span><CalendarDays size={24}/> Занятий в этом месяце</span><b>{monthCount??'—'}</b></Link>
        <Link to="/homework" className="faithful-metric pastel-peach"><span><CheckSquare size={23}/> Задания на проверку</span><b>{data.homeworkToReview}</b></Link>
        <Link to="/finance" className="faithful-metric pastel-blue"><span><CreditCard size={23}/> Доход за месяц</span><b>{formatMoney(data.monthIncomeMinor,auth.organization.currency)}</b></Link>
      </div>
      <section className="panel faithful-today">
        <ReferenceHeading icon={<CalendarDays size={20}/>} title={listToday.length?'Расписание на сегодня':'Ближайшие занятия'} action="Все занятия" to="/calendar"/>
        {list.length?<div className="faithful-timeline">{list.map((x,i)=><Link key={x.id} to={`/calendar?lesson=${x.id}`}><span>{formatTime(x.startAt,zone)}–{formatTime(x.endAt,zone)}</span><strong className={i%2?'pastel-mint':'pastel-blue'} title={x.title}>{x.studentName}{x.status==='completed'&&<Check size={14}/>}</strong></Link>)}</div>:<p className="muted-text">Пока нет занятий.</p>}
        <Link className="button button-secondary button-sm" to="/calendar?new=1"><Plus size={15}/> Добавить занятие</Link>
      </section>
      <section className="panel faithful-dashboard-tasks">
        <ReferenceHeading icon={<GraduationCap size={22}/>} title="Задания" action="Все задания" to="/homework"/>
        {tasks.length?tasks.map(x=><Link className="dashboard-task-line" key={x.id} to={`/homework?task=${x.id}`}>
          <span aria-hidden="true" className={x.status==='graded'?'task-tick is-done':'task-tick'}>{x.status==='graded'&&<Check size={14}/>}</span>
          <span><strong>{x.title}</strong><small>{x.studentName} · {formatDate(x.dueAt,zone)}</small></span>
          <StatusPill tone={x.status==='graded'?'green':'red'}>{x.status==='graded'?'Выполнено':'Проверить'}</StatusPill>
        </Link>):<p className="muted-text">Задания пока не назначены.</p>}
      </section>
      <section className="panel faithful-progress">
        <ReferenceHeading icon={<TrendingUp size={20}/>} title="Прогресс учеников" action="Аналитика" to="/analytics"/>
        {[...data.recentStudents].sort((a,b)=>allTasks.filter(t=>t.studentId===b.id&&t.status==='graded').length-allTasks.filter(t=>t.studentId===a.id&&t.status==='graded').length).slice(0,3).map((s,i)=>{
          const marked=allTasks.filter(x=>x.studentId===s.id&&x.status==='graded'&&x.score!==null);
          const max=marked.reduce((n,x)=>n+x.maxScore,0);
          const score=max?Math.round(marked.reduce((n,x)=>n+(x.score??0),0)/max*100):null;
          return <Link className="progress-student-line" to={`/students/${s.id}?tab=progress`} key={s.id}>
            {isStaticPreview?<DemoPortrait name={s.fullName} variant={i}/>:<span className="student-mini-avatar">{initials(s.fullName)}</span>}
            <strong>{s.fullName.split(' ')[0]}</strong><progress max={100} value={score??0} aria-label={s.fullName}/><b>{score===null?'—':`${score}%`}</b>
          </Link>;
        })}
        {!data.recentStudents.length&&<p className="muted-text">Данные появятся после добавления учеников.</p>}
      </section>
      <ReferenceIncome series={data.monthlyIncome} currency={auth.organization.currency} link/>
    </div>
    <section className="dashboard-shortcuts"><Link className="button button-secondary" to="/students?new=1"><UsersRound size={16}/> Добавить ученика</Link><Link className="button button-secondary" to="/homework?new=1"><BookOpenCheck size={16}/> Назначить задание</Link><Link className="button button-secondary" to="/finance?new=1"><CreditCard size={16}/> Записать оплату</Link><Link className="text-link" to="/settings">Настройки кабинета <ArrowRight size={15}/></Link></section>
  </div>;
}
