import { useState } from 'react';
import { ArrowLeft, CalendarDays, Clock3, GraduationCap, NotebookPen, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Lesson, HomeworkItem } from '../../../../packages/contracts/src/index';
import { StatusPill } from './ui';
import { DemoPortrait } from './ReferenceParts';
import { Mascot } from './Mascot';
import { formatDate, formatMoney, formatTime } from '../format';

export function ReferenceLesson({lesson,zone,currency,homework,back,isDemo,status,label,controls}:{
  lesson:Lesson;zone:string;currency:string;homework:HomeworkItem[];back:()=>void;isDemo:boolean;status:string;label:string;controls?:React.ReactNode;
}) {
  const [tab,setTab]=useState<'description'|'materials'|'homework'>('description');
  return <div className="lesson-reference-detail"><button className="button button-secondary button-sm" type="button" onClick={back}><ArrowLeft size={15}/> К расписанию</button>
    <section className="panel lesson-reference-card">
      <div className="lesson-reference-hero"><span className="lesson-reference-icon"><NotebookPen size={32}/></span><div><StatusPill tone={status==='completed'?'green':'blue'}>{label}</StatusPill><h1>{lesson.title}</h1><p><CalendarDays size={16}/> {formatDate(lesson.startAt,zone,{weekday:'short',month:'long'})}<Clock3 size={16}/> {formatTime(lesson.startAt,zone)}–{formatTime(lesson.endAt,zone)}</p></div><Mascot/></div>
      <div className="lesson-reference-meta">{isDemo?<DemoPortrait name={lesson.studentName}/>:<UserRound size={19}/>}<Link to={`/students/${lesson.studentId}`}>{lesson.studentName}</Link><span>{formatMoney(lesson.priceMinor,currency)}</span></div>
      <div className="segmented" aria-label="Информация о занятии">{([['description','Описание'],['materials','Материалы'],['homework','Задания']] as const).map(([id,title])=><button type="button" onClick={()=>setTab(id)} aria-pressed={tab===id} key={id}>{title}</button>)}</div>
      <div className="lesson-reference-body">
        {tab==='description'&&<><h2>Описание занятия</h2><p>{lesson.title}</p><p>Ученик: {lesson.studentName}. Статус: {label.toLowerCase()}.</p></>}
        {tab==='materials'&&<><h2>Материалы</h2><p>К этому занятию файлы не прикреплены.</p><Link className="text-link" to="/materials">Открыть библиотеку</Link></>}
        {tab==='homework'&&<><h2>Задания ученика</h2>{homework.length?homework.filter(h=>h.studentId===lesson.studentId).map(h=><Link to={`/homework?task=${h.id}`} className="profile-data-row" key={h.id}><GraduationCap size={18}/>{h.title}<span>{formatDate(h.dueAt,zone)}</span></Link>):<p>Нет заданий в текущей выборке.</p>}</>}
      </div>
      {controls&&<div className="lesson-detail-controls">{controls}</div>}
    </section>
  </div>;
}
