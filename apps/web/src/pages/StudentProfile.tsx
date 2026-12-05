import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, CalendarDays, CheckCircle2, ChevronRight, GraduationCap, Pencil, Wallet } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { FinanceSummary, HomeworkItem, Lesson, Student } from '../../../../packages/contracts/src/index';
import { api, isStaticPreview, errorMessage } from '../api';
import { Button, FormError, InlineLoading, Modal, StatusPill } from '../components/ui';
import { Mascot } from '../components/Mascot';
import { formatDate, formatMoney, formatTime, initials } from '../format';
import type { AuthPayload } from './shared';

const tabs = [['overview','Обзор'],['lessons','Занятия'],['history','История занятий'],['homework','Задания'],['progress','Прогресс'],['finance','Финансы'],['notes','Заметки'],['files','Файлы']] as const;

export default function StudentProfile({id,auth}: {id:string;auth:AuthPayload}) {
  const [params,setParams]=useSearchParams();
  const [edit,setEdit]=useState(false);
  const tab=tabs.find(([key])=>key===params.get('tab'))?.[0]??'overview';
  const qc=useQueryClient();
  const student=useQuery({queryKey:['student',id], queryFn:()=>api<Student & {privateNotes:string}>(`/students/${encodeURIComponent(id)}`)});
  const lessons=useQuery({queryKey:['lessons'],queryFn:()=>api<{items:Lesson[]}>('/lessons?limit=100')});
  const homework=useQuery({queryKey:['homework','student-profile'],queryFn:()=>api<{items:HomeworkItem[]}>('/homework?limit=100')});
  const finance=useQuery({queryKey:['finance','student-profile'],queryFn:()=>api<FinanceSummary>('/finance/summary?limit=100'),enabled:tab==='finance'});
  const save=useMutation({mutationFn:(fields:Record<string,string>)=>api(`/students/${encodeURIComponent(id)}`,{method:'PATCH',body:fields}),onSuccess:async()=>{await Promise.all([qc.invalidateQueries({queryKey:['student',id]}),qc.invalidateQueries({queryKey:['students']})]);setEdit(false);}});
  if(student.isPending) return <InlineLoading label="Открываем карточку ученика…"/>;
  if(!student.data) return <section className="panel module-card"><h1>Карточка недоступна</h1><p>{errorMessage(student.error)}</p><Link className="button button-secondary" to="/students">К списку учеников</Link></section>;
  const p=student.data;
  const zone=auth.organization.timezone;
  const money=(value:number)=>formatMoney(value,auth.organization.currency);
  const all=(lessons.data?.items??[]).filter(x=>x.studentId===p.id).sort((a,b)=>a.startAt.localeCompare(b.startAt));
  const next=all.filter(x=>!['completed','cancelled'].includes(x.status)&&Date.parse(x.endAt)>Date.now());
  const past=all.filter(x=>!next.includes(x)).reverse();
  const tasks=(homework.data?.items??[]).filter(x=>x.studentId===p.id);
  const marked=tasks.filter(x=>x.status==='graded'&&x.score!==null).sort((a,b)=>a.dueAt.localeCompare(b.dueAt));
  const points=marked.map((x,i)=>({x:22+i*376/Math.max(1,marked.length-1),y:118-(x.score??0)*102/Math.max(1,x.maxScore)}));
  const percent=marked.length?Math.round(marked.reduce((n,x)=>n+(x.score??0),0)/marked.reduce((n,x)=>n+x.maxScore,0)*100):null;
  const row=(label:string,value:React.ReactNode)=><div className="profile-data-row" key={label}><span>{label}</span><strong>{value}</strong></div>;
  const setTab=(id:string)=>{const q=new URLSearchParams(params); q.set('tab',id);setParams(q);};
  const tasksPanel=<section className="panel profile-panel"><h2>Задания</h2>{homework.isPending?<InlineLoading/>:homework.isError?<p>Не удалось загрузить задания.</p>:tasks.length?tasks.map(x=>row(x.title,x.score===null?formatDate(x.dueAt,zone):`${x.score}/${x.maxScore}`)):<p>Пока нет заданий.</p>}</section>;
  const lessonPanel=(title:string,events:Lesson[])=><section className="panel profile-panel"><h2>{title}</h2>{lessons.isPending?<InlineLoading/>:lessons.isError?<p>Не удалось загрузить расписание.</p>:events.length?events.map(x=><Link className="profile-data-row" to={`/calendar?lesson=${x.id}`} key={x.id}><span><strong>{x.title}</strong><small>{formatDate(x.startAt,zone)} · {formatTime(x.startAt,zone)}</small></span><ChevronRight size={16}/></Link>):<p>Нет занятий в этой выборке.</p>}</section>;
  const progressPanel=<section className="panel profile-panel"><h2>Результаты проверенных работ</h2>{percent===null?<p>График появится после первой оценки.</p>:<><strong className="progress-value">{percent}%</strong><progress value={percent} max={100} aria-label="Доля набранных баллов"/><p>Доля набранных баллов из максимально возможных.</p>{points.length>1&&<svg className="progress-graph" viewBox="0 0 420 136" role="img" aria-label="Изменение оценок по последним работам"><path d="M22 17H398M22 50H398M22 84H398M22 118H398" stroke="#dbe6f8" fill="none"/><polyline points={points.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#366fe7" strokeWidth="3"/>{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="4.5" fill="#2364ec"><title>{marked[i]!.title}: {marked[i]!.score}/{marked[i]!.maxScore}</title></circle>)}</svg>}{marked.map(x=><div key={x.id} className="score-row"><span>{x.title}</span><progress value={x.score??0} max={x.maxScore} aria-label={x.title}/><b>{x.score}/{x.maxScore}</b></div>)}</>}</section>;
  return <div className="feature-page student-profile">
    <Link className="text-link crumb-link" to="/students"><ArrowLeft size={16}/> Ученики</Link>
    <section className="profile-hero">
      <span className="large-avatar">{initials(p.fullName)}</span>
      <div><p className="module-kicker">Карточка ученика</p><h1>{p.fullName}</h1><div className="profile-badges"><StatusPill tone="blue">{p.subject}</StatusPill>{p.level&&<StatusPill tone="violet">{p.level}</StatusPill>}</div></div>
      <Mascot/>
      <Button variant="secondary" icon={<Pencil size={16}/>} onClick={()=>{save.reset();setEdit(true);}}>Редактировать</Button>
    </section>
    <div className="segmented profile-tabs" aria-label="Раздел карточки">{tabs.map(([value,title])=><button key={value} type="button" aria-pressed={value===tab} onClick={()=>setTab(value)}>{title}</button>)}</div>
    {tab==='overview'&&<><div className="profile-stats">{[[GraduationCap,'Проверенные работы',String(marked.length)],[CalendarDays,'Ближайшие занятия',String(next.length)],[CheckCircle2,'Набрано баллов',percent===null?'—':`${percent}%`],[Wallet,'Баланс',money(p.balanceMinor)]].map(([Icon,title,value])=>{const Symbol=Icon as typeof CalendarDays;return <div className="panel profile-stat" key={String(title)}><Symbol size={19}/><span>{String(title)}</span><strong>{String(value)}</strong></div>;})}</div><div className="module-grid">{lessonPanel('Ближайшие занятия',next)}{progressPanel}{tasksPanel}<section className="panel profile-panel"><h2>Контакты</h2>{row('Почта',p.email||'Не указана')}{row('Телефон',p.phone||'Не указан')}</section></div></>}
    {tab==='lessons'&&lessonPanel('Предстоящие занятия',next)}
    {tab==='history'&&lessonPanel('История занятий',past)}
    {tab==='homework'&&tasksPanel}
    {tab==='progress'&&progressPanel}
    {tab==='notes'&&<section className="panel profile-panel"><h2>Заметки об ученике</h2><p className="profile-notes">{p.privateNotes||'Приватных заметок пока нет.'}</p><Button variant="secondary" onClick={()=>setEdit(true)}>Открыть форму редактирования</Button></section>}
    {tab==='files'&&<section className="panel module-card"><span className="module-icon"><BookOpen size={23}/></span><h2>Файлы ученика</h2><p>Обмен файлами пока не подключён.</p><Link to="/materials" className="button button-secondary">К материалам</Link></section>}
    {tab==='finance'&&<div className="module-grid"><section className="panel profile-panel"><h2>Оплата занятий</h2>{row('Стоимость занятия',money(p.hourlyRateMinor))}{row('Баланс',money(p.balanceMinor))}<Link to="/finance" className="text-link">Открыть финансовый журнал</Link></section><section className="panel profile-panel"><h2>Последние операции</h2>{finance.isPending?<InlineLoading/>:finance.isError?<p>Не удалось загрузить операции.</p>:(finance.data?.entries??[]).filter(x=>x.studentId===id).map(x=>row(x.note||formatDate(x.createdAt,zone),money(x.amountMinor)))}{finance.data&&!finance.data.entries.some(e=>e.studentId===id)&&<p>В последних операциях записи по этому ученику не найдены.</p>}</section></div>}
    <Modal open={edit} onClose={()=>setEdit(false)} title="Редактирование ученика" description={isStaticPreview?'Это демонстрация формы: сохранение недоступно.':'Изменения сохраняются в карточке ученика.'}><form className="modal-form" onSubmit={e=>{e.preventDefault();if(!isStaticPreview)save.mutate(Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,String(v).trim()])));}}>
      <label className="field"><span>Имя и фамилия</span><input name="fullName" required minLength={2} maxLength={140} defaultValue={p.fullName} /></label>
      <div className="form-grid"><label className="field"><span>Предмет</span><input name="subject" required maxLength={80} defaultValue={p.subject}/></label><label className="field"><span>Уровень</span><input name="level" maxLength={100} defaultValue={p.level}/></label></div>
      <label className="field"><span>Приватная заметка</span><textarea name="privateNotes" maxLength={4000} defaultValue={p.privateNotes}/></label>
      <FormError message={save.isError?errorMessage(save.error):null}/><div className="modal-actions"><Button variant="secondary" onClick={()=>setEdit(false)}>Закрыть</Button><Button type="submit" disabled={isStaticPreview||save.isPending}>Сохранить</Button></div>
    </form></Modal>
  </div>;
}
