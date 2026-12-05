import { useState } from 'react';
import { ArrowLeft, BarChart3, CalendarDays, Check, ClipboardList, Clock, Coins, FileText, GraduationCap, Lightbulb, Plus, Star, TrendingUp, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { photoNotes, photoProgressMonths } from '../staticPreview';
import { ReferenceArt } from './ReferenceArt';
import { DemoPortrait, ReferenceHeading } from './ReferenceParts';
import { Button, StatusPill } from './ui';

const months=['Янв','Фев','Мар','Апр','Май','Июн'];
export function ExampleGraph({weekly=false,short=false}:{weekly?:boolean;short?:boolean}) {
  const data=weekly?[31,39,43,55,47,56,55,62,66,66,72]:short?photoProgressMonths.slice(-3):photoProgressMonths;
  const labels=weekly?data.map((_,i)=>`Нед ${i===10?12:i+1}`):short?months.slice(-3):months;
  const points=data.map((v,i)=>[60+i*452/(data.length-1),120-v]);
  return <svg className="photo-score-chart" viewBox="0 0 550 152" role="img" aria-label="Динамика прогресса: 72% к концу периода">
    {[0,20,40,60,80,100].map(n=><g key={n}><text x="0" y={124-n}>{n}%</text><path d={`M36 ${120-n}H534`}/></g>)}
    <polygon points={`60,120 ${points.map(([x,y])=>`${x},${y}`).join(' ')} 512,120`} fill="#eae2fd"/>
    <polyline points={points.map(([x,y])=>`${x},${y}`).join(' ')} fill="none" stroke="#8854ed" strokeWidth="2.5"/>
    {points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="4.5" fill="#8854ed" stroke="white" strokeWidth="1.5"/><text x={x} y="140" textAnchor="middle">{labels[i]}</text></g>)}
    <text x="510" y={120-data.at(-1)!-12} textAnchor="middle" className="photo-end-label">{data.at(-1)}%</text>
  </svg>;
}
export function SofiaProgress() {
  const [period,setPeriod]=useState('3');
  const [view,setView]=useState('Обзор');
  const sections=['Обзор','Успеваемость','Задания','Динамика','Темы','Отчёты'];
  return <div className="photo-sofia-progress">
    <div className="photo-profile-toolbar photo-report-heading"><Link to="?tab=overview" className="icon-button" aria-label="К обзору ученика"><ArrowLeft size={19}/></Link><div><h1>Прогресс ученика</h1><p>Динамика обучения, успеваемость и результаты</p></div></div>
    <div className="panel photo-sofia-strip"><DemoPortrait name="София Петрова" variant={1}/><div><b>София Петрова</b><small>10 класс · Математика</small><StatusPill tone="green">Активен</StatusPill></div><div><CalendarDays/>Занятий<b>32</b></div><div><Check/>Выполнено заданий<b>28 <small>(87%)</small></b></div><div><Star/>Средняя оценка<b>9.1/10</b></div><div><TrendingUp/>Прогресс<b>+18%</b></div><ReferenceArt name="progress" className="photo-report-mascot"/></div>
    <div className="pixel-report-controls"><div className="segmented profile-tabs" aria-label="Раздел прогресса">{sections.map(s=><button key={s} aria-pressed={s===view} onClick={()=>setView(s)}>{s}</button>)}</div><select className="reference-select" aria-label="Период прогресса" value={period} onChange={e=>setPeriod(e.target.value)}><option value="3">За 3 месяца</option><option value="6">За 6 месяцев</option></select></div>
    <div className="photo-progress-grid">
      {['Обзор','Динамика','Отчёты'].includes(view)&&<section className="panel profile-panel photo-dynamics"><ReferenceHeading icon={<BarChart3 size={20}/>} title="Динамика прогресса"/><ExampleGraph weekly={period==='3'}/></section>}
      {['Обзор','Успеваемость','Темы'].includes(view)&&<section className="panel profile-panel"><ReferenceHeading icon={<ClipboardList size={19}/>} title="Успеваемость по предмету"/><div className="photo-subject-progress"><div className="photo-donut"><span><b>72%</b><small>освоено</small></span></div><div>{['Отлично (9–10)','Хорошо (7–8)','Удовлетворительно (5–6)','Нужно повторить'].map((l,i)=><div className="profile-data-row" key={l}><span>{l}</span><b>{[56,28,12,4][i]}%</b></div>)}</div></div></section>}
    </div>
    <div className="photo-progress-bottom">
      {['Обзор','Задания','Отчёты'].includes(view)&&<section className="panel profile-panel"><h2><CalendarDays size={19}/> Выполнение заданий</h2><b className="photo-big">28 из 32</b> <StatusPill tone="green">87%</StatusPill><progress max={32} value={28} aria-label="Выполнено 28 из 32"/><div className="photo-done-stats"><span>28 выполнено</span><span>2 в работе</span><span>2 не сдано</span></div></section>}
      {['Обзор','Динамика','Успеваемость'].includes(view)&&<section className="panel profile-panel"><h2><BarChart3 size={19}/> Динамика оценок</h2><div className="photo-green-bars">{[7.2,7.8,8.1,8.6,8.9,9.1].map((x,i)=><div key={i}><b>{x}</b><span style={{height:x*8}}/><small>{months[i]}</small></div>)}</div></section>}
      {['Обзор','Задания','Темы'].includes(view)&&<section className="panel profile-panel"><ReferenceHeading icon={<FileText size={19}/>} title="Последние задания" action="Все задания" to="/homework"/>{['Тригонометрические формулы','Квадратные уравнения','Системы уравнений'].map((x,i)=><div className="profile-data-row" key={x}><span>{x}</span><StatusPill tone="green">{10-i}/10</StatusPill></div>)}</section>}
    </div>
  </div>;
}

export function SofiaNotes({onEdit}:{onEdit:()=>void}) {
  const [category,setCategory]=useState('');
  const icons=[TrendingUp,GraduationCap,Star,TriangleAlert,FileText];
  return <div className="photo-notes">
    <div className="photo-profile-toolbar"><div><h2>Заметки об ученике</h2><p>Личные записи, наблюдения и важные комментарии</p></div><select aria-label="Категория заметок" className="reference-select" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Все категории</option>{photoNotes.map(([c])=><option key={c}>{c}</option>)}</select><Button onClick={onEdit} icon={<Plus size={17}/>}>Добавить заметку</Button></div>
    <div className="photo-note-layout"><div className="photo-note-list">{photoNotes.map(([c,date,t,body],i)=>{const Icon=icons[i]!;return (!category||category===c)&&<article className="panel photo-note-row" key={c}><span className={`module-icon note-icon-${i}`}><Icon size={20}/></span><div><b>{c}</b><small>{date}</small></div><div><strong>{t}</strong><p>{body}</p></div></article>})}</div><aside><ReferenceArt name="notes"/><section className="panel profile-panel"><h2><Lightbulb size={20}/> Заметки помогают</h2>{['Отслеживать прогресс','Фиксировать сложности','Планировать дальнейшую работу','Хранить важные договорённости'].map(text=><p className="photo-note-tip" key={text}><Check size={16}/>{text}</p>)}</section></aside></div>
  </div>;
}

const invoices=[
  ['4287','Июнь (4 занятия)','6 000 ₽',true,'2 июня'],
  ['4288','Урок 6 июня, 18:00','1 500 ₽',true,'6 июня'],
  ['4289','Урок 10 июня, 18:00','1 500 ₽',false,'10 июня'],
  ['4290','Июнь (2 занятия)','3 000 ₽',false,'10 июня'],
] as const;
export function SofiaFinance() {
  const [filter,setFilter]=useState('all');
  const [month,setMonth]=useState('june');
  const [selected,setSelected]=useState<string[]>([]);
  const cards=[['Стоимость занятия','1 500 ₽','45 мин',Coins],['Оплачено','18 000 ₽','12 занятий',Check],['К оплате','3 000 ₽','2 занятия',Clock],['Задолженность','3 000 ₽','Оплатить до 10 июня',TriangleAlert]] as const;
  return <div className="photo-sofia-finance">
    <div className="profile-stats faithful-profile-stats">{cards.map(([title,amount,details,Icon])=><div className="panel profile-stat" key={title}><Icon size={23}/><div><span>{title}</span><strong>{amount}</strong><small>{details}</small></div></div>)}</div>
    <div className="photo-note-layout">
      <section className="panel profile-panel"><h2><Coins size={21}/> Счета и оплаты</h2><div className="photo-profile-toolbar"><div className="segmented" aria-label="Статус счетов">{[['all','Все'],['paid','Оплаченные'],['unpaid','Неоплаченные']].map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>{setFilter(id!);setSelected([])}}>{label}</button>)}</div><select className="reference-select" aria-label="Месяц счетов" value={month} onChange={e=>{setMonth(e.target.value);setSelected([])}}><option value="june">Июнь 2026</option><option value="may">Май 2026</option></select></div>
      {month==='june'?<div className="data-table-wrap"><table className="data-table"><thead><tr><th/><th>Счёт</th><th>Период / занятие</th><th>Сумма</th><th>Статус</th><th>Оплата до</th></tr></thead><tbody>{invoices.filter(x=>filter==='all'||x[3]===(filter==='paid')).map(([n,title,amount,paid,due])=><tr key={n}><td><input type="checkbox" aria-label={`Выбрать счёт №${n}`} checked={selected.includes(n)} onChange={e=>setSelected(v=>e.target.checked?[...v,n]:v.filter(x=>x!==n))}/></td><td>№{n}</td><td>{title}</td><td><b>{amount}</b></td><td><StatusPill tone={paid?'green':'red'}>{paid?'Оплачен':'Не оплачен'}</StatusPill></td><td>{due}</td></tr>)}</tbody></table></div>:<p>В примере за май нет счетов.</p>}
      <div className="photo-profile-toolbar"><span>Выбрано: {selected.length}</span><Button disabled>Оплатить выбранные</Button></div></section>
      <aside><section className="panel profile-panel"><h2>Автоплатёж</h2><p>Автоматическая оплата занятий по расписанию</p><StatusPill tone="neutral">Недоступен в демо</StatusPill></section><section className="panel profile-panel"><ReferenceHeading icon={<FileText size={19}/>} title="История операций" action="Все операции" to="/finance"/>{[['Оплата счёта №4287','+ 6 000 ₽'],['Оплата счёта №4288','+ 1 500 ₽'],['Возврат (отмена занятия)','− 1 500 ₽'],['Оплата счёта №4279','+ 6 000 ₽']].map(([t,v])=><div className="profile-data-row" key={t}><span>{t}</span><b>{v}</b></div>)}</section></aside>
    </div>
  </div>;
}

export function SofiaCompact({lessonId}:{lessonId?:string}) {
  return <div className="photo-compact-overview">
    <div className="faithful-profile-layout">
      <section className="panel profile-panel"><h2><CalendarDays size={21}/> Ближайшее занятие</h2><div className="profile-data-row"><span><strong>10 июня · 18:00–19:00</strong><small>Треугольники. Решение задач</small></span>{lessonId&&<Link className="button button-primary button-sm" to={`/calendar?lesson=${lessonId}`}>▶ Открыть</Link>}</div></section>
      <section className="panel profile-panel"><ReferenceHeading icon={<ClipboardList size={21}/>} title="Задания · 3" action="Все задания" to="/homework"/>{['Практика: квадратные уравнения','Письмо другу о путешествии','Задачи на импульс'].map((t,i)=><div className="profile-data-row" key={t}><span>{t}</span>{i===2?<StatusPill tone="green">Выполнено</StatusPill>:<small>До {10+i} июня</small>}</div>)}</section>
    </div>
    <section className="panel profile-panel"><h2><BarChart3 size={21}/> Учебная статистика</h2><div className="photo-compact-stats"><div><b>12</b><small>занятий</small></div><div><b>9 ч</b><small>учебного времени</small></div><div><b>+18%</b><small>прогресс</small></div><div className="photo-green-bars">{[3,4,5,5.7,7,8].map((x,i)=><div key={i}><span style={{height:x*8}}/><small>{months[i]}</small></div>)}</div></div></section>
  </div>;
}
