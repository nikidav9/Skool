import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BarChart3, BookOpen, CalendarDays, CheckCircle2, ChevronRight, Play, FileText, GraduationCap, Pencil, Star, UserRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { FinanceSummary, HomeworkItem, Lesson, Student } from '../../../../packages/contracts/src/index';
import { api, isStaticPreview, errorMessage } from '../api';
import { Button, FormError, InlineLoading, Modal, StatusPill } from '../components/ui';
import { ExampleGraph, SofiaCompact, SofiaFinance, SofiaNotes, SofiaProgress } from '../components/SofiaExamples';
import { photoSofiaId, previewNow } from '../staticPreview';
import { DemoPortrait } from '../components/ReferenceParts';
import { Mascot } from '../components/Mascot';
import { ReferenceArt } from '../components/ReferenceArt';
import { formatDate, formatMoney, formatTime, initials } from '../format';
import type { AuthPayload } from './shared';

const tabs = [['overview','Обзор'],['lessons','Занятия'],['history','История занятий'],['homework','Задания'],['progress','Прогресс'],['finance','Финансы'],['notes','Заметки'],['files','Файлы']] as const;

export default function StudentProfile({id,auth}: {id:string;auth:AuthPayload}) {
  const [params,setParams]=useSearchParams();
  const [edit,setEdit]=useState(false);
  const [historySearch,setHistorySearch]=useState('');
  const [historyStatus,setHistoryStatus]=useState('all');
  const [historySubject,setHistorySubject]=useState('all');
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
  const photo=isStaticPreview&&id===photoSofiaId;
  const compact=photo&&params.get('layout')==='compact';
  const zone=auth.organization.timezone;
  const money=(value:number)=>formatMoney(value,auth.organization.currency);
  const all=(lessons.data?.items??[]).filter(x=>x.studentId===p.id).sort((a,b)=>a.startAt.localeCompare(b.startAt));
  const next=all.filter(x=>!['completed','cancelled'].includes(x.status)&&Date.parse(x.endAt)>(isStaticPreview?previewNow.getTime():Date.now()));
  const past=all.filter(x=>!next.includes(x)).reverse();
  const photoHistoryNotes=['Разобрали формулы, решили задачи №13–15. Хороший прогресс.','Закрепили теорию, выполнила 8 из 10 заданий правильно.','Потренировали разные методы решения. Остались небольшие ошибки.','Отработали основные приёмы. Уверенное выполнение.','Разобрали построение графиков, решили типовые задачи.'];
  const subjectFor=(x:Lesson)=>photo&&(/Системы|Функции/.test(x.title))?'Алгебра':p.subject;
  const history= past.filter(x=>(x.title+' '+(photo?photoHistoryNotes[past.indexOf(x)]??'':'')).toLocaleLowerCase('ru').includes(historySearch.trim().toLocaleLowerCase('ru'))&&(historyStatus==='all'||historyStatus===x.status)&&(!photo||historySubject==='all'||historySubject===subjectFor(x)));
  const tasks=(homework.data?.items??[]).filter(x=>x.studentId===p.id);
  const marked=tasks.filter(x=>x.status==='graded'&&x.score!==null).sort((a,b)=>a.dueAt.localeCompare(b.dueAt));
  const points=marked.map((x,i)=>({x:22+i*376/Math.max(1,marked.length-1),y:118-(x.score??0)*102/Math.max(1,x.maxScore)}));
  const percent=photo?72:marked.length?Math.round(marked.reduce((n,x)=>n+(x.score??0),0)/marked.reduce((n,x)=>n+x.maxScore,0)*100):null;
  const row=(label:string,value:React.ReactNode)=><div className="profile-data-row" key={label}><span>{label}</span><strong>{value}</strong></div>;
  const setTab=(id:string)=>{const q=new URLSearchParams(params); q.set('tab',id);setParams(q);};
  const tasksPanel=<section className="panel profile-panel"><h2><FileText size={20}/> {tab==='overview'?'Последние задания':'Задания'}</h2>{homework.isPending?<InlineLoading/>:homework.isError?<p>Не удалось загрузить задания.</p>:tasks.length?(photo&&tab==="overview"?tasks.slice(1,4):tasks).map(x=>row(x.title,x.score===null?formatDate(x.dueAt,zone):`${x.score}/${x.maxScore}`)):<p>Пока нет заданий.</p>}</section>;
  const lessonPanel=(title:string,events:Lesson[])=><section className="panel profile-panel"><h2><CalendarDays size={20}/> {title}</h2>{lessons.isPending?<InlineLoading/>:lessons.isError?<p>Не удалось загрузить расписание.</p>:events.length?events.map(x=><Link className="profile-data-row" to={`/calendar?lesson=${x.id}`} key={x.id}>{photo&&tab==='overview'?<><span className="pixel-pupil-calendar-icon"><CalendarDays size={17}/></span><span><strong>{formatDate(x.startAt,zone,{month:'long',weekday:'short'})} · {formatTime(x.startAt,zone)}–{formatTime(x.endAt,zone)}</strong><small>{x.title}</small></span><span className="pixel-pupil-play"><Play size={14} fill="currentColor"/></span></>:<><span><strong>{x.title}</strong><small>{formatDate(x.startAt,zone)} · {formatTime(x.startAt,zone)}</small></span><ChevronRight size={16}/></>}</Link>):<p>Нет занятий в этой выборке.</p>}</section>;
  const progressPanel=<section className="panel profile-panel reference-progress-panel"><h2><BarChart3 size={20}/> {tab==='overview'?'Динамика прогресса':'Результаты проверенных работ'}</h2>{percent===null?<p>График появится после первой оценки.</p>:<>{tab!=='overview'&&<><strong className="progress-value">{percent}%</strong><progress value={percent} max={100} aria-label="Доля набранных баллов"/><p>Доля набранных баллов из максимально возможных.</p></>}{photo?<ExampleGraph/>:points.length>1&&<svg className="progress-graph" viewBox="0 0 420 136" role="img" aria-label="Изменение оценок по последним работам"><defs><linearGradient id="progress-shade" x2="0" y2="1"><stop stopColor="#a692ed" stopOpacity=".4"/><stop offset="1" stopColor="#ece7f8" stopOpacity=".5"/></linearGradient></defs><path d="M22 17H398M22 50H398M22 84H398M22 118H398" stroke="#dbe6f8" fill="none"/><polygon points={`22,118 ${points.map(p=>`${p.x},${p.y}`).join(' ')} 398,118`} fill="url(#progress-shade)"/><polyline points={points.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#7e53de" strokeWidth="2"/>{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="4" fill="#754adf" stroke="#fff" strokeWidth="1.5"><title>{marked[i]!.title}: {marked[i]!.score}/{marked[i]!.maxScore}</title></circle>)}</svg>}{tab!=='overview'&&marked.map(x=><div key={x.id} className="score-row"><span>{x.title}</span><progress value={x.score??0} max={x.maxScore} aria-label={x.title}/><b>{x.score}/{x.maxScore}</b></div>)}</>}</section>;
  return <div className={`feature-page student-profile ${photo?`photo-profile-tab-${tab}`:""}`}>
    {!(photo&&tab==='progress')&&<><section className={`profile-hero faithful-profile-hero ${compact?"photo-compact-hero":""}`}>
      <Link className="icon-button profile-back" to="/students" aria-label="Вернуться к ученикам"><ArrowLeft size={20}/></Link>
      {compact?<ReferenceArt name="compact" className="photo-compact-avatar"/>:isStaticPreview?<DemoPortrait name={p.fullName} variant={1} className="large-avatar"/>:<span className="large-avatar">{initials(p.fullName)}</span>}
      <div><h1>{p.fullName}</h1><p>Ученик {p.level&&` · ${p.level}`} · с {formatDate(p.createdAt,zone,{year:'numeric',month:'long'})}</p><div className="profile-badges"><StatusPill tone="amber">{p.subject}</StatusPill>{p.level&&<StatusPill tone="violet">{p.level}</StatusPill>}{photo&&<><StatusPill tone="amber">Алгебра</StatusPill><StatusPill tone="violet">Подготовка к ЕГЭ</StatusPill></>}</div></div>
      {tab!=='overview'&&<Mascot/>}{compact&&<div className="panel photo-compact-progress"><span>Общий прогресс</span><strong>72%</strong><progress value={72} max={100} aria-label="Общий прогресс"/></div>}
      <Button className="profile-edit" variant="secondary" icon={<Pencil size={16}/>} onClick={()=>{save.reset();setEdit(true);}}>Редактировать</Button>
    </section>
    <div className="segmented profile-tabs" aria-label="Раздел карточки">{tabs.map(([value,title])=><button key={value} type="button" aria-pressed={value===tab} onClick={()=>setTab(value)}>{title}</button>)}</div></>}
    {tab==='overview'&&photo&&<Link className="photo-profile-variant text-link" to={compact?'?tab=overview':'?tab=overview&layout=compact'}>{compact?'Подробный обзор':'Краткий обзор'}</Link>}
    {tab==='overview'&&compact&&<SofiaCompact lessonId={next.find(l=>l.title.includes('Квадратные'))?.id}/>}
    {tab==='overview'&&!compact&&<>
      <div className="profile-stats faithful-profile-stats">
        <div className="panel profile-stat profile-stat-primary"><GraduationCap size={23}/><div><span>Общий прогресс</span><strong>{percent===null?'—':`${percent}%`}</strong><progress value={percent??0} max={100} aria-label="Прогресс ученика"/>{photo&&<small className="pixel-pupil-growth">↗ +18% за месяц</small>}</div></div>
        <div className="panel profile-stat"><CalendarDays size={22}/><div><span>Занятий</span><strong>{photo?32:all.length}</strong></div></div>
        <div className="panel profile-stat"><CheckCircle2 size={22}/><div><span>Выполнено заданий</span><strong>{photo?28:marked.length}</strong></div></div>
        <div className="panel profile-stat"><Star size={22}/><div><span>Средняя оценка</span><strong>{photo?'9.1/10':percent===null?'—':`${+(percent/10).toFixed(1)}/10`}</strong></div></div>
      </div>
      <div className="faithful-profile-layout">{lessonPanel('Ближайшие занятия',photo?next.filter(l=>l.title.includes('. ')).slice(0,2):next.slice(0,3))}{progressPanel}
        <section className="panel profile-panel"><h2><UserRound size={20}/> Контакты и информация</h2>{row('Почта',p.email||'Не указана')}{row('Телефон',p.phone||'Не указан')}</section>{tasksPanel}
      </div>
    </>}

    {tab==='lessons'&&lessonPanel('Предстоящие занятия',next)}
    {tab==='history'&&<section className="panel profile-panel"><div className="reference-profile-toolbar"><div><h2><CalendarDays size={20}/> История занятий</h2><p>Прошедшие занятия с учеником</p></div><label className="table-search"><input value={historySearch} onChange={e=>setHistorySearch(e.target.value)} placeholder={photo?"Поиск по темам и заметкам…":"Поиск по темам"} aria-label="Поиск в истории занятий"/></label>{photo&&<select className="reference-select" aria-label="Предмет занятия" value={historySubject} onChange={e=>setHistorySubject(e.target.value)}><option value="all">Все предметы</option><option>Математика</option><option>Алгебра</option></select>}<select className="reference-select" aria-label="Статус занятия" value={historyStatus} onChange={e=>setHistoryStatus(e.target.value)}><option value="all">Все статусы</option><option value="completed">Проведено</option><option value="cancelled">Отменено</option></select></div>
      {history.length?<div className="data-table-wrap"><table className="data-table"><thead><tr><th>Дата</th><th>Время</th><th>Предмет</th><th>Тема занятия</th><th>Статус</th>{photo&&<th>Заметки преподавателя</th>}</tr></thead><tbody>{history.map(l=><tr key={l.id}><td>{formatDate(l.startAt,zone,{weekday:'short',...(photo?{month:'long',year:'numeric'}:{})})}</td><td>{formatTime(l.startAt,zone)}–{formatTime(l.endAt,zone)}</td><td><span className="pill rate-pill">{subjectFor(l)}</span></td><td><Link className="text-link" to={`/calendar?lesson=${l.id}`}>{l.title}</Link></td><td><StatusPill tone={l.status==='completed'?'green':'neutral'}>{l.status==='completed'?'Проведено':l.status==='cancelled'?'Отменено':'Не завершено'}</StatusPill></td>{photo&&<td className="photo-lesson-note">{photoHistoryNotes[past.indexOf(l)]??'—'}</td>}</tr>)}</tbody></table></div>:<p>В этой выборке нет занятий.</p>}
    </section>}
    {tab==='homework'&&tasksPanel}
    {tab==='progress'&&(photo?<SofiaProgress/>:progressPanel)}
    {tab==='notes'&&(photo?<SofiaNotes onEdit={()=>setEdit(true)}/>:<div className="faithful-profile-layout"><section className="panel profile-panel"><div className="reference-profile-toolbar"><h2><FileText size={20}/> Заметки об ученике</h2><Button size="sm" onClick={()=>setEdit(true)}>Редактировать</Button></div>{p.privateNotes?<article className="reference-note"><span className="module-icon"><BarChart3 size={20}/></span><div><strong>Наблюдения преподавателя</strong><p className="profile-notes">{p.privateNotes}</p></div></article>:<p>Приватных заметок пока нет.</p>}</section><aside className="panel profile-panel reference-notes-side"><Mascot/><h2>Заметки помогают</h2><ul><li>Отслеживать прогресс</li><li>Фиксировать сложные темы</li><li>Планировать следующие занятия</li></ul></aside></div>)}
    {tab==='files'&&<section className="panel module-card"><span className="module-icon"><BookOpen size={23}/></span><h2>Файлы ученика</h2><p>Обмен файлами пока не подключён.</p><Link to="/materials" className="button button-secondary">К материалам</Link></section>}
    {tab==='finance'&&(photo?<SofiaFinance/>:<div className="module-grid"><section className="panel profile-panel"><h2>Оплата занятий</h2>{row('Стоимость занятия',money(p.hourlyRateMinor))}{row('Баланс',money(p.balanceMinor))}<Link to="/finance" className="text-link">Открыть финансовый журнал</Link></section><section className="panel profile-panel"><h2>Последние операции</h2>{finance.isPending?<InlineLoading/>:finance.isError?<p>Не удалось загрузить операции.</p>:(finance.data?.entries??[]).filter(x=>x.studentId===id).map(x=>row(x.note||formatDate(x.createdAt,zone),money(x.amountMinor)))}{finance.data&&!finance.data.entries.some(e=>e.studentId===id)&&<p>В последних операциях записи по этому ученику не найдены.</p>}</section></div>)}
    <Modal open={edit} onClose={()=>setEdit(false)} title="Редактирование ученика" description={isStaticPreview?'Это демонстрация формы: сохранение недоступно.':'Изменения сохраняются в карточке ученика.'}><form className="modal-form" onSubmit={e=>{e.preventDefault();if(!isStaticPreview)save.mutate(Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,String(v).trim()])));}}>
      <label className="field"><span>Имя и фамилия</span><input name="fullName" required minLength={2} maxLength={140} defaultValue={p.fullName} /></label>
      <div className="form-grid"><label className="field"><span>Предмет</span><input name="subject" required maxLength={80} defaultValue={p.subject}/></label><label className="field"><span>Уровень</span><input name="level" maxLength={100} defaultValue={p.level}/></label></div>
      <label className="field"><span>Приватная заметка</span><textarea name="privateNotes" maxLength={4000} defaultValue={p.privateNotes}/></label>
      <FormError message={save.isError?errorMessage(save.error):null}/><div className="modal-actions"><Button variant="secondary" onClick={()=>setEdit(false)}>Закрыть</Button><Button type="submit" disabled={isStaticPreview||save.isPending}>Сохранить</Button></div>
    </form></Modal>
  </div>;
}
