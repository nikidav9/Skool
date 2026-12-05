import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Lesson } from '../../../../packages/contracts/src/index';
import { isStaticPreview } from '../api';
import { previewDate, previewNow } from '../staticPreview';
import { formatTime } from '../format';

type Mode = 'day' | 'week' | 'month' | 'list';
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
function startDate(zone: string, value: Date = isStaticPreview?previewNow:new Date()) {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(value);
  const n = (key: string) => Number(parts.find(p => p.type === key)?.value);
  return new Date(Date.UTC(n('year'),n('month')-1,n('day'),12));
}
const shift = (date:Date,days:number) => new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+days,12));
const key = (date:Date) => date.toISOString().slice(0,10);
const label = (d:Date, opts:Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ru-RU',{...opts,timeZone:'UTC'}).format(d);

export function CalendarGrid({lessons, zone, onLesson, list, onAdd}: {lessons:Lesson[];zone:string;onLesson:(id:string)=>void;list:React.ReactNode;onAdd?:()=>void}) {
  const [mode,setMode] = useState<Mode>('week');
  const [selected,setSelected] = useState(() => startDate(zone,isStaticPreview?new Date(previewDate(10,13,24)):undefined));
  const [calendarFilter,setCalendarFilter]=useState(false);
  const [statusFilter,setStatusFilter]=useState('all');
  const selectedKey=key(selected);
  const start=mode==='month' ? new Date(Date.UTC(selected.getUTCFullYear(),selected.getUTCMonth(),1,12)) : selected;
  const firstOffset=(start.getUTCDay()+6)%7;
  const framedJune=isStaticPreview&&mode==='month'&&start.getUTCFullYear()===2026&&start.getUTCMonth()===5;
  const first=shift(start,-firstOffset-(framedJune?7:0));
  const days=Array.from({length:mode==='month' ? framedJune?42:Math.ceil((((start.getUTCDay()+6)%7)+new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate())/7)*7 : 7},(_,i)=>shift(first,i));
  const byDay = useMemo(() => {
    const map=new Map<string,Lesson[]>();
    for(const lesson of lessons.filter(l=>statusFilter==='all'||l.status===statusFilter).sort((a,b)=>a.startAt.localeCompare(b.startAt))){
      const k=key(startDate(zone,new Date(lesson.startAt))); const rows=map.get(k)??[]; rows.push(lesson);map.set(k,rows);
    }
    return map;
  },[lessons,zone,statusFilter]);
  const chosen=byDay.get(selectedKey)??[];
  const statsCount=mode==='day'?chosen.length:days.reduce((sum,d)=>sum+(mode==='month'&&d.getUTCMonth()!==selected.getUTCMonth()?0:(byDay.get(key(d))?.length??0)),0);
  const navigate=(direction:number)=> {
    if(mode==='month') setSelected(new Date(Date.UTC(selected.getUTCFullYear(),selected.getUTCMonth()+direction,1,12)));
    else setSelected(shift(selected,direction*(mode==='week'?7:1)));
  };
  const moment = (value:string) => {
    const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value)).split(':').map(Number);
    return (h??0)*60+(m??0);
  };
  const weekly=days.flatMap(d=>byDay.get(key(d))??[]);
  const firstHour=Math.min(isStaticPreview?9:8,...weekly.map(l=>Math.floor(moment(l.startAt)/60)));
  const lastHour=Math.max(20,...weekly.map(l=>Math.ceil((moment(l.startAt)+Math.min(120,(Date.parse(l.endAt)-Date.parse(l.startAt))/60000))/60)));
  const hours=Array.from({length:lastHour-firstHour+1},(_,i)=>i+firstHour);
  const cards=(rows:Lesson[],compact=false,timed=false)=>rows.map(lesson=><button type="button" style={timed?{top:`${(moment(lesson.startAt)-firstHour*60)*0.67}px`,minHeight:`${Math.max(38,Math.min(120,(Date.parse(lesson.endAt)-Date.parse(lesson.startAt))/60000)*0.67-1)}px`}:undefined} className={`calendar-event event-${lesson.status} ${isStaticPreview?`photo-event-${Number(lesson.id.slice(-2))%4}`:""}`} key={lesson.id} onClick={()=>onLesson(lesson.id)}>
    <strong>{formatTime(lesson.startAt,zone)}{!compact&&`–${formatTime(lesson.endAt,zone)}`}</strong><span>{compact&&mode==='week'?lesson.studentName:lesson.title}</span>{timed&&isStaticPreview&&<i className="photo-event-status" aria-hidden="true">{lesson.status==='completed'?"✓":lesson.status==='confirmed'?"◉":""}</i>}{(!compact||timed)&&<small>{timed?lesson.title:lesson.studentName}</small>}
  </button>);
  return <div className={`reference-calendar ref-calendar-${mode}`}>
    <div className="calendar-controls">
      <div className="segmented" aria-label="Вид расписания">{([['day','День'],['week','Неделя'],['month','Месяц'],['list','Список']] as const).map(([m,title])=>
        <button key={m} type="button" aria-pressed={mode===m} onClick={()=>{if(isStaticPreview&&m==='month'&&mode!=='month'&&key(selected)==='2026-06-10')setSelected(startDate(zone,previewNow));setMode(m);}}>{title}</button>)}</div>
      {mode!=='list'&&<><div className="calendar-date-nav"><button className="icon-button" aria-label="Предыдущий период" onClick={()=>navigate(-1)}><ChevronLeft size={18}/></button><strong>{mode==='week'? `${first.getUTCMonth()===shift(first,6).getUTCMonth()?first.getUTCDate():label(first,{day:'numeric',month:'long'})} – ${label(shift(first,6),{day:'numeric',month:'long',year:'numeric'})}`:label(selected,mode==='month'?{month:'long',year:'numeric'}:{weekday:'short',day:'numeric',month:'long'})}</strong><button className="icon-button" aria-label="Следующий период" onClick={()=>navigate(1)}><ChevronRight size={18}/></button></div><button type="button" className="button button-secondary" onClick={()=>setSelected(startDate(zone,isStaticPreview&&mode==='week'?new Date(previewDate(10,13,24)):undefined))}>Сегодня</button><button type="button" className="button button-secondary" aria-expanded={calendarFilter} onClick={()=>setCalendarFilter(v=>!v)}>Фильтр</button></>}
    </div>
    {mode!=='list'&&calendarFilter&&<div className="photo-calendar-filter"><label>Статус занятия <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="reference-select"><option value="all">Все статусы</option><option value="completed">Проведено</option><option value="confirmed">Подтверждено</option><option value="scheduled">Запланировано</option></select></label></div>}
    {mode==='list' ? list : <div className={`calendar-layout calendar-mode-${mode} ${isStaticPreview&&mode==='week'?"photo-calendar-week":""}`}>
      {mode==='day'?<section className="panel calendar-day-focus"><h2>{label(selected,{weekday:'long',day:'numeric',month:'long'})}</h2>{chosen.length?cards(chosen):<p>На этот день занятий нет.</p>}</section>:
      <section className="panel calendar-grid-panel"><div className="calendar-scroll" tabIndex={0} aria-label="Сетка расписания">
        <div className={`calendar-grid calendar-grid-${mode}`}>{mode==='week'&&<span className="calendar-weekday" aria-hidden="true">{isStaticPreview?'':'Время'}</span>}{weekdays.map((day,i)=><span className={`calendar-weekday ${mode==='week'&&key(days[i]!)===selectedKey?'pixel-week-active':''}`} key={day}>{day}{mode==='week'&&isStaticPreview&&<small>{label(days[i]!,{day:'numeric',month:'long'})}</small>}</span>)}
          {mode==='week'&&<div className="calendar-time-axis" aria-hidden="true"><span/>{hours.map(hour=><span key={hour}>{String(hour).padStart(2,'0')}:00</span>)}</div>}
          {days.map(day=>{const k=key(day);const rows=byDay.get(k)??[];const outside=mode==='month'&&day.getUTCMonth()!==selected.getUTCMonth();return <div key={k} className={`calendar-day ${k===selectedKey?'calendar-day-selected':''} ${outside?'calendar-outside':''}`}>
            <button type="button" className="calendar-date" aria-label={label(day,{day:'numeric',month:'long'})} aria-pressed={k===selectedKey} onClick={()=>setSelected(day)}>{day.getUTCDate()}</button>
            {mode==='week'?<div className="calendar-time-column" style={{height:hours.length*40.2}}>{isStaticPreview&&days.some(d=>key(d)==='2026-06-10')&&<span aria-hidden="true" className="photo-now-line" style={{top:(13*60+24-firstHour*60)*0.67}}/>}{cards(rows,true,true)}{rows.length===0&&day.getUTCDay()===0&&onAdd&&<button type="button" className="photo-add-slot" onClick={onAdd}>＋<br/>Добавить занятие</button>}</div>:cards(rows.slice(0,2),true)}{mode==='month'&&rows.length>2&&<small>+ ещё {rows.length-2}</small>}
          </div>;})}
        </div></div><p className="calendar-stats"><CalendarDays size={15}/> Занятий в этом {mode==='month'?'месяце':'периоде'}: <strong>{statsCount}</strong>{isStaticPreview&&mode==='week'&&<><span>Учебных часов: <b>{Math.round(weekly.reduce((n,l)=>n+(Date.parse(l.endAt)-Date.parse(l.startAt))/3_600_000,0))}</b></span><span>Учеников: <b>{new Set(weekly.map(l=>l.studentId)).size}</b></span><span className="photo-calendar-key">✓ Проведено · ◉ Онлайн · ◌ Запланировано</span></>}</p></section>}
      <aside className="panel calendar-agenda"><div className="calendar-agenda-main"><h2>{mode==='day'?'Сводка дня':label(selected,{weekday:'long',day:'numeric',month:'long'})}</h2>{mode==='day'?<p>Занятий: <strong>{statsCount}</strong><br/>Учеников: <strong>{new Set(chosen.map(lesson=>lesson.studentId)).size}</strong></p>:chosen.length?cards(isStaticPreview&&selectedKey==='2026-06-06'?chosen.filter(x=>['Физика','Алгебра','Консультация'].includes(x.title)).filter(x=>[10,12,15].includes(moment(x.startAt)/60)):chosen):<p>На этот день занятий нет.</p>}</div>{isStaticPreview&&mode==='month'&&<div className="photo-month-summary"><h2>Сводка на месяц</h2><p>Занятий запланировано <b>{selected.getUTCMonth()===5&&selected.getUTCFullYear()===2026?32:statsCount}</b></p><p>Ученики <b>{selected.getUTCMonth()===5&&selected.getUTCFullYear()===2026?16:0}</b></p><p>Занятость <b>{selected.getUTCMonth()===5&&selected.getUTCFullYear()===2026?72:0}%</b></p><progress max={100} value={selected.getUTCMonth()===5&&selected.getUTCFullYear()===2026?72:0} aria-label="Занятость"/></div>}</aside>
    </div>}
  </div>;
}
