import { ReferenceGlyph } from '../components/ReferenceGlyph';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpenCheck, CalendarDays, Check, CheckSquare, CircleAlert, CreditCard, GraduationCap, Play, Plus, LockKeyhole, Video, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DashboardSummary, HomeworkItem, Lesson } from '../../../../packages/contracts/src/index';
import { api, errorMessage, isStaticPreview } from '../api';
import { ChartNoAxesColumn, TrendingUp as GrowthIcon } from 'lucide-react';
import { Mascot } from '../components/Mascot';
import { ReferenceArt } from '../components/ReferenceArt';
import { DemoPortrait, ReferenceHeading, ReferenceIncome } from '../components/ReferenceParts';
import { InlineLoading, StatusPill } from '../components/ui';
import { formatDate, formatMoney, formatTime, initials } from '../format';
import { photoProgress, photoTimelineNames, photoTodayLessons, previewHomework, previewNow } from '../staticPreview';
import type { AuthPayload } from './shared';

export default function DashboardPage({auth,free=false}: {auth:AuthPayload;free?:boolean}) {
  const q=useQuery({queryKey:['dashboard'],queryFn:()=>api<DashboardSummary>('/dashboard/summary')});
  const l=useQuery({queryKey:['lessons'],queryFn:()=>api<{items:Lesson[]}>('/lessons?limit=100')});
  const h=useQuery({queryKey:['homework','overview-short'],queryFn:()=>api<{items:HomeworkItem[]}>('/homework?limit=20')});
  if(q.isPending)return <div className="dashboard-skeleton"><InlineLoading/></div>;
  if(!q.data)return <div className="page-error"><CircleAlert size={18}/><div><strong>Не удалось загрузить обзор</strong><span>{errorMessage(q.error)}</span></div><button onClick={()=>void q.refetch()}>Повторить</button></div>;
  const data=q.data;
  const zone=auth.organization.timezone;
  const today=isStaticPreview?previewNow:new Date();
  const todayKey=formatDate(today,zone,{year:'numeric'});
  const monthKey=formatDate(today,zone,{month:'long',year:'numeric',day:undefined});
  const all=l.data?.items??[];
  const monthCount=l.data&&all.length<100?all.filter(x=>formatDate(x.startAt,zone,{month:'long',year:'numeric',day:undefined})===monthKey&&x.status!=='cancelled').length:null;
  const latest=data.upcomingLessons[0];
  const listToday=(l.data?all:data.upcomingLessons).filter(x=>formatDate(x.startAt,zone,{year:'numeric'})===todayKey&&x.status!=='cancelled').sort((a,b)=>a.startAt.localeCompare(b.startAt)).slice(0,3);
  const list=isStaticPreview?photoTodayLessons:listToday.length?listToday:data.upcomingLessons.slice(0,3);
  const tasks=isStaticPreview?[previewHomework[0]!,previewHomework[4]!,previewHomework[5]!]:[...data.homeworkToCheck,...(h.data?.items??[]).filter(x=>x.status==='graded'&&!data.homeworkToCheck.some(d=>d.id===x.id))].slice(0,3);
  const user=auth.user.fullName.split(/\s+/)[0];
  const allTasks=h.data?.items??[];
  return <div className={`dashboard-page faithful-dashboard ${isStaticPreview?"photo-next-layout":""}`}>
    <div className="dashboard-greeting"><h1>Привет, {user}! <span aria-hidden="true">👋</span></h1><p>{free?'Удачных занятий!':'Удачных занятий и продуктивной недели!'}</p></div>
    <div className="faithful-dashboard-grid">
      <section className="next-lesson faithful-next">
        <h2>Ближайшее занятие</h2>
        {latest?<div className="next-lesson-card">
          <h3>{isStaticPreview?'Сева':latest.studentName}</h3>
          <p className="faithful-lesson-topic">{latest.title}</p>
          <p className="faithful-lesson-when"><CalendarDays size={15}/><span>{formatDate(latest.startAt,zone)===formatDate(today,zone)?'Сегодня':formatDate(latest.startAt,zone)}, {formatTime(latest.startAt,zone)}–{formatTime(latest.endAt,zone)}</span>{isStaticPreview&&<span className="photo-online"><Video size={14}/> Онлайн</span>}</p>
          <Link className="button button-primary" to={`/calendar?lesson=${encodeURIComponent(latest.id)}`}><Play size={13} fill="currentColor"/> Открыть занятие</Link>
        </div>:<div className="next-lesson-card"><h3>Нет занятий</h3><p>Запланируйте первое занятие.</p><Link className="button button-primary" to="/calendar?new=1">Добавить занятие</Link></div>}
        {isStaticPreview?<ReferenceArt name={free?'overviewFree':'overviewPro'} className="lesson-mascots"/>:<Mascot className="lesson-mascots"/>}
      </section>
      <div className="faithful-metrics" aria-label="Ключевые показатели">
        <Link to="/students" className="faithful-metric pastel-mint"><span>{isStaticPreview?<ReferenceGlyph name="users"/>:<UsersRound size={24}/>} Активные ученики</span><b>{free?<>5 <small>из 5</small></>:data.activeStudents}</b>{isStaticPreview&&!free&&<small className="metric-growth">+2 за неделю <GrowthIcon size={17}/></small>}</Link>
        <Link to="/calendar" className="faithful-metric pastel-yellow"><span>{isStaticPreview?<ReferenceGlyph name="date"/>:<CalendarDays size={24}/>} Занятий в этом месяце</span><b>{isStaticPreview?(free?24:100):monthCount??'—'}</b></Link>
        {free?<Link to="/pro" className="faithful-metric photo-locked"><span><LockKeyhole size={21}/> Задания на проверку</span></Link>:<Link to="/homework" className="faithful-metric pastel-peach"><span>{isStaticPreview?<ReferenceGlyph name="review"/>:<CheckSquare size={23}/>} Задания на проверку</span><b>{data.homeworkToReview}</b></Link>}
        {free?<Link to="/pro" className="faithful-metric photo-locked"><span><LockKeyhole size={21}/> Ожидаемый доход</span></Link>:<Link to="/finance" className="faithful-metric pastel-blue"><span>{isStaticPreview?<ReferenceGlyph name="coins"/>:<CreditCard size={23}/>} {isStaticPreview?"Ожидаемый доход":"Доход за месяц"}</span><b>{formatMoney(data.monthIncomeMinor,auth.organization.currency)}</b></Link>}
      </div>
      <section className="panel faithful-today">
        <ReferenceHeading icon={isStaticPreview?<ReferenceGlyph name="today"/>:<CalendarDays size={20}/>} title={listToday.length?'Расписание на сегодня':'Ближайшие занятия'} action="Все занятия" to="/calendar"/>
        {list.length?<div className="faithful-timeline">{list.map((x,i)=><Link key={x.id} to={`/calendar?lesson=${x.id}`}><span>{formatTime(x.startAt,zone)}–{formatTime(x.endAt,zone)}</span><strong className={(isStaticPreview?i>0:i%2===1)?'pastel-mint':'pastel-blue'} title={x.title}>{isStaticPreview?photoTimelineNames[i]:x.studentName}{x.status==='completed'&&<Check size={14}/>}</strong></Link>)}</div>:<p className="muted-text">Пока нет занятий.</p>}
        <Link className="button button-secondary button-sm" to="/calendar?new=1"><Plus size={15}/> Добавить занятие</Link>
      </section>
      <section className="panel faithful-dashboard-tasks">
        <ReferenceHeading icon={isStaticPreview?<ReferenceGlyph name="tasks"/>:<GraduationCap size={22}/>} title="Задания" action="Все задания" to="/homework"/>
        {tasks.length?tasks.map(x=><Link className="dashboard-task-line" key={x.id} to={`/homework?task=${x.id}`}>
          <span aria-hidden="true" className={x.status==='graded'?'task-tick is-done':'task-tick'}>{x.status==='graded'&&<Check size={14}/>}</span>
          <span><strong>{x.title}</strong><small>{x.studentName} · {formatDate(x.dueAt,zone,isStaticPreview?{month:"long"}:{})}</small></span>
          <StatusPill tone={x.status==='graded'?'green':'red'}>{x.status==='graded'?'Выполнено':'Проверить'}</StatusPill>
        </Link>):<p className="muted-text">Задания пока не назначены.</p>}
      </section>
      <section className={`panel faithful-progress ${free?"photo-progress-hidden":""}`}>
        <ReferenceHeading icon={isStaticPreview?<ReferenceGlyph name="progress"/>:<ChartNoAxesColumn size={20}/>} title="Прогресс учеников" action={isStaticPreview?"Топ за неделю":"Аналитика"} to="/analytics"/>
        {isStaticPreview?<div className="photo-progress-rows" inert={free}>{photoProgress.map(({name,student,percent},i)=><Link className="progress-student-line" to={`/students/${student.id}?tab=progress`} key={student.id}><DemoPortrait name={student.fullName} variant={i}/><strong>{name}</strong><progress max={100} value={percent} aria-label={name}/><b>{percent}%</b></Link>)}</div>:[...data.recentStudents].sort((a,b)=>allTasks.filter(t=>t.studentId===b.id&&t.status==='graded').length-allTasks.filter(t=>t.studentId===a.id&&t.status==='graded').length).slice(0,3).map((s,i)=>{
          const marked=allTasks.filter(x=>x.studentId===s.id&&x.status==='graded'&&x.score!==null);
          const max=marked.reduce((n,x)=>n+x.maxScore,0);
          const score=max?Math.round(marked.reduce((n,x)=>n+(x.score??0),0)/max*100):null;
          return <Link className="progress-student-line" to={`/students/${s.id}?tab=progress`} key={s.id}>
            {isStaticPreview?<DemoPortrait name={s.fullName} variant={i}/>:<span className="student-mini-avatar">{initials(s.fullName)}</span>}
            <strong>{s.fullName.split(' ')[0]}</strong><progress max={100} value={score??0} aria-label={s.fullName}/><b>{score===null?'—':`${score}%`}</b>
          </Link>;
        })}
        {free&&<Link to="/pro" className="photo-progress-lock"><LockKeyhole size={24}/> Доступно в Pro</Link>}{!data.recentStudents.length&&<p className="muted-text">Данные появятся после добавления учеников.</p>}
      </section>
      <ReferenceIncome series={data.monthlyIncome} currency={auth.organization.currency} link example={isStaticPreview}/>
    </div>
    <section className="dashboard-shortcuts">{isStaticPreview&&<Link className="button button-secondary" to={free?"/":"/preview/free"}>{free?"Обзор Pro":"Обзор Free"}</Link>}<Link className="button button-secondary" to="/students?new=1"><UsersRound size={16}/> Добавить ученика</Link><Link className="button button-secondary" to="/homework?new=1"><BookOpenCheck size={16}/> Назначить задание</Link><Link className="button button-secondary" to="/finance?new=1"><CreditCard size={16}/> Записать оплату</Link><Link className="text-link" to="/settings">Настройки кабинета <ArrowRight size={15}/></Link></section>
  </div>;
}
