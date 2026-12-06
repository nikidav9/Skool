import portraits from '../assets/reference/roster-portraits.webp?inline';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, CalendarDays, ChartNoAxesColumn, TrendingUp, Check, CircleCheck, ClipboardCheck, Clock3, Ellipsis, GraduationCap, LayoutGrid, List, Mail, MapPin, NotebookText, Phone, Plus, Search, UserRound, UsersRound, Video } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Student } from '../../../../packages/contracts/src/index';
import { previewStudents, photoSofiaId } from '../staticPreview';
import { ReferenceArt } from '../components/ReferenceArt';
import { DemoPortrait } from '../components/ReferenceParts';
import { formatMoney } from '../format';

function RosterPortrait({ name, index }:{name:string;index:number}) {
  return index<5?<span className="demo-portrait rr-ref-portrait" aria-hidden="true" style={{backgroundImage:`url(${portraits})`,backgroundPosition:`${index*25}% center`}}/>:<DemoPortrait name={name} variant={index}/>;
}
const demoRows = previewStudents.map((s,i) => ({
  ...s, n:i,
  level:['10 класс','11 класс','9 класс','11 класс','10 класс'][i] ?? s.level,
  subject:['Математика','Алгебра','Геометрия','Математика','Физика'][i] ?? s.subject,
  progress:[86,72,64,79,91,72,58,83,65,48,75,70,51,63,37,45][i] ?? 0,
  next:['6 июня, 18:00','7 июня, 17:00','8 июня, 16:00','9 июня, 18:00','10 июня, 19:00'][i],
  debt:i===3?0:s.balanceMinor,
}));

export function RosterPreview({ currency }: { currency:string }) {
  const [query,setQuery]=useSearchParams();
  const search=query.get('search')??'', level=query.get('class')??'', subject=query.get('subject')??'', status=query.get('status')??'', cards=query.get('view')==='cards';
  const [page,setPage]=useState(0), [checked,setChecked]=useState<string[]>([]), [menu,setMenu]=useState('');
  function filter(key:string,value:string) {
    const next=new URLSearchParams(query);
    if(value)next.set(key,value);else next.delete(key);
    setQuery(next,{replace:true});setPage(0);setMenu('');
  }
  const rows=demoRows.filter(s=>(!level||s.level===level)&&(!subject||s.subject===subject)&&(!status||s.status===status)&&(!search||`${s.fullName} ${s.subject}`.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru'))));
  const last=Math.max(0,Math.ceil(rows.length/5)-1), p=Math.min(page,last), shown=rows.slice(p*5,p*5+5);
  const selected=shown.length>0&&shown.every(s=>checked.includes(s.id));
  function pick(key:string){setChecked(old=>old.includes(key)?old.filter(id=>id!==key):[...old,key]);}
  const meter=(s:typeof demoRows[number])=><div className="rr-meter"><b>{s.progress}%</b><progress max={100} value={s.progress} aria-label={`Прогресс: ${s.progress}%`}/></div>;
  const debt=(s:typeof demoRows[number])=><span className={`rr-debt ${s.debt>0?'rr-unpaid':''}`}>{s.debt>0?`Долг ${formatMoney(s.debt,currency)}`:'Оплачено'}</span>;
  return <div className="rr-root rr-list">
    <header className="rr-heading"><div><h1>Список учеников</h1><p>Все ваши ученики, прогресс и ключевая информация</p></div><ReferenceArt name="directory"/><Link className="button button-primary" to="?new=1"><Plus/>Добавить ученика</Link></header>
    <div className="rr-stats">
      <div><span><UsersRound/></span><section><h2>Всего учеников</h2><strong>{demoRows.length}</strong><small>+2 за неделю <TrendingUp/></small></section></div>
      <div><span><CircleCheck/></span><section><h2>Активных</h2><strong>{demoRows.filter(s=>s.status==='active').length}</strong></section></div>
      <div><span><CalendarDays/></span><section><h2>Занятий в этом месяце</h2><strong>100</strong></section></div>
      <div><span><ChartNoAxesColumn/></span><section><h2>Средний прогресс</h2><strong>72%</strong><progress max={100} value={72} aria-label="Средний прогресс: 72%"/></section></div>
    </div>
    <div className="rr-toolbar">
      <label className="rr-search"><Search/><input type="search" aria-label="Найти ученика в списке" placeholder="Найти ученика..." value={search} onChange={e=>filter('search',e.target.value)}/></label>
      <select className="reference-select" aria-label="Класс" value={level} onChange={e=>filter('class',e.target.value)}><option value="">Все классы</option>{[...new Set(demoRows.map(s=>s.level))].map(v=><option key={v}>{v}</option>)}</select>
      <select className="reference-select" aria-label="Предмет" value={subject} onChange={e=>filter('subject',e.target.value)}><option value="">Все предметы</option>{[...new Set(demoRows.map(s=>s.subject))].map(v=><option key={v}>{v}</option>)}</select>
      <select className="reference-select" aria-label="Статус" value={status} onChange={e=>filter('status',e.target.value)}><option value="">Все статусы</option><option value="active">Активные</option><option value="paused">Пауза</option></select>
      <div className="segmented rr-modes" aria-label="Вид списка"><button type="button" aria-pressed={!cards} onClick={()=>filter('view','')}><List/>Список</button><button type="button" aria-pressed={cards} onClick={()=>filter('view','cards')}><LayoutGrid/>Карточки</button></div>
    </div>
    <section className="panel rr-results">
      {!shown.length?<p className="rr-empty">Ученики не найдены. Измените фильтры или поиск.</p>:cards?<div className="rr-cards">{shown.map(s=><Link to={`/students/${s.id}`} key={s.id}><RosterPortrait name={s.fullName} index={s.n}/><strong>{s.fullName}</strong><small>{s.level} · {s.subject}</small>{meter(s)}</Link>)}</div>:<div className="rr-table-wrap"><table className="rr-table"><thead><tr><th><input type="checkbox" aria-label="Выбрать всех на странице" checked={selected} onChange={()=>setChecked(old=>selected?old.filter(id=>!shown.some(s=>s.id===id)):[...new Set([...old,...shown.map(s=>s.id)])])}/></th><th>Ученик</th><th>Класс</th><th>Предметы</th><th>Прогресс</th><th>Ближайшее занятие</th><th>Оплата</th><th><span className="sr-only">Действия</span></th></tr></thead><tbody>
        {shown.map(s=><tr key={s.id}><td><input type="checkbox" aria-label={`Выбрать ${s.fullName}`} checked={checked.includes(s.id)} onChange={()=>pick(s.id)}/></td><td><Link className="rr-student" to={`/students/${s.id}`}><RosterPortrait name={s.fullName} index={s.n}/>{s.fullName}</Link></td><td><span className="rr-class">{s.level}</span></td><td><span className="rr-subject">{s.subject}</span></td><td>{meter(s)}</td><td><span className="rr-next"><CalendarDays/>{s.next??'Не назначено'}</span></td><td>{debt(s)}</td><td className="rr-row-actions"><button className="icon-button" type="button" aria-expanded={menu===s.id} aria-label={`Действия: ${s.fullName}`} onClick={()=>setMenu(menu===s.id?'':s.id)}><Ellipsis/></button>{menu===s.id&&<div className="rr-popup"><Link to={`/students/${s.id}`}>Открыть профиль</Link><Link to={`/calendar?new=1&student=${s.id}`}>Создать занятие</Link></div>}</td></tr>)}
      </tbody></table></div>}
      <footer className="rr-pager"><span>{shown.length?`Показано ${p*5+1}–${p*5+shown.length} из ${rows.length}`:'Показано 0'}</span><nav aria-label="Страницы списка"><button type="button" onClick={()=>{setPage(p-1);setMenu('')}} disabled={p===0} aria-label="Предыдущая страница">‹</button>{Array.from({length:last+1},(_,i)=><button type="button" key={i} aria-current={p===i?'page':undefined} onClick={()=>{setPage(i);setMenu('')}}>{i+1}</button>)}<button type="button" onClick={()=>{setPage(p+1);setMenu('')}} disabled={p===last} aria-label="Следующая страница">›</button></nav></footer>
    </section>
  </div>;
}

function FormItem({icon,title,required,children}:{icon:ReactNode;title:string;required?:boolean;children:ReactNode}) {
  return <div className="rr-field"><span className="rr-field-icon" aria-hidden="true">{icon}</span><div role="group" aria-label={title}><b>{title}{required&&<i> *</i>}</b>{children}</div></div>;
}

export function CreateStudentPreview(){
  const [contact,setContact]=useState<'email'|'tel'>('email');
  const [notes,setNotes]=useState(''), [submitted,setSubmitted]=useState(false);
  return <div className="rr-root rr-add-student">
    <header className="rr-heading"><div><h1>Добавление ученика</h1><p>Создайте профиль ученика и начните планировать занятия</p></div></header>
    <div className="rr-form-grid">
      <form className="panel rr-form" onSubmit={e=>{e.preventDefault();setSubmitted(true);}}>
        <FormItem icon={<UserRound/>} title="ФИО ученика" required><input required aria-label="ФИО ученика" maxLength={140} placeholder="Например, София Петрова"/></FormItem>
        <FormItem icon={<Mail/>} title="Контакт" required><div className="segmented rr-contact"><button type="button" aria-pressed={contact==='email'} onClick={()=>setContact('email')}><Mail/>Email</button><button type="button" aria-pressed={contact==='tel'} onClick={()=>setContact('tel')}><Phone/>Телефон</button></div><input key={contact} required type={contact} aria-label={contact==='email'?'Email ученика':'Телефон ученика'} placeholder={contact==='email'?'student@example.com':'+7 900 000-00-00'}/></FormItem>
        <FormItem icon={<GraduationCap/>} title="Предмет" required><select required defaultValue="" aria-label="Предмет"><option value="" disabled>Выберите предмет</option>{[...new Set(demoRows.map(s=>s.subject))].map(v=><option key={v}>{v}</option>)}</select></FormItem>
        <FormItem icon={<NotebookText/>} title="Заметки"><textarea rows={3} maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)} aria-label="Заметки" placeholder="Дополнительная информация об ученике..."/><small className="rr-length">{notes.length} / 500</small></FormItem>
        {submitted&&<p className="module-note" role="status">Демо: карточка не сохранена.</p>}
        <div className="rr-form-actions"><button className="button button-primary" type="submit"><Check/>Сохранить</button><Link to="/students" className="button button-secondary">Отмена</Link></div>
      </form>
      <aside className="rr-after"><ReferenceArt name="addStudent"/><div><h2>После добавления</h2><p><CalendarDays/>Запланируйте первое занятие</p><p><ClipboardCheck/>Назначьте домашние задания</p><p><ChartNoAxesColumn/>Отслеживайте прогресс ученика</p></div></aside>
    </div>
  </div>;
}

const monthFmt=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
const dateFmt=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const titles=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const hm=(mins:number)=>`${String(Math.floor(mins/60)).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`;
const capital=(s:string)=>s[0]!.toLocaleUpperCase('ru')+s.slice(1);

export function CreateLessonPreview({ students }: {students:Student[]}){
  const [query]=useSearchParams();
  const [id,setId]=useState(query.get('student')??photoSofiaId);
  const [subject,setSubject]=useState(''), [online,setOnline]=useState(true), [duration,setDuration]=useState(45), [hour,setHour]=useState(18);
  const [offset,setOffset]=useState(0), [date,setDate]=useState(Date.UTC(2026,5,6)), [done,setDone]=useState(false);
  const [notes,setNotes]=useState('Тема: квадратные уравнения.\nРазобрать ДЗ и решить новые задачи.');
  useEffect(()=>{setId(query.get('student')??photoSofiaId);},[query]);
  const first=new Date(Date.UTC(2026,5+offset,1)), dayCount=new Date(Date.UTC(2026,6+offset,0)).getUTCDate(), pad=(first.getUTCDay()+6)%7;
  const subjects=[...new Set(students.map(s=>s.subject))], pupil=students.find(s=>s.id===id)??students[0];
  return <div className="rr-root rr-add-lesson">
    <header className="rr-heading"><Link className="icon-button rr-back" to="/calendar" aria-label="К расписанию"><ArrowLeft/></Link><div><h1>Создание занятия</h1><p>Запланируйте урок для ученика</p></div><ReferenceArt name="addLesson"/></header>
    <form className="rr-form-grid" onSubmit={e=>{e.preventDefault();setDone(true);}}>
      <section className="panel rr-form">
        <FormItem icon={<UsersRound/>} title="Ученик" required><select aria-label="Ученик" required value={pupil?.id??''} onChange={e=>{setId(e.target.value);setSubject('')}}>{students.map(s=><option key={s.id} value={s.id}>{s.fullName}</option>)}</select></FormItem>
        <FormItem icon={<BookOpen/>} title="Предмет" required><select aria-label="Предмет" required value={subject||pupil?.subject||''} onChange={e=>setSubject(e.target.value)}>{subjects.map(s=><option key={s}>{s}</option>)}</select></FormItem>
        <FormItem icon={<Video/>} title="Формат занятия" required><div className="rr-choices"><button type="button" aria-pressed={online} onClick={()=>setOnline(true)}><Video/>Онлайн</button><button type="button" aria-pressed={!online} onClick={()=>setOnline(false)}><MapPin/>Офлайн</button></div></FormItem>
        <FormItem icon={<Clock3/>} title="Длительность" required><div className="rr-choices">{[45,60,90].map(d=><button key={d} type="button" aria-pressed={d===duration} onClick={()=>setDuration(d)}>{d} мин</button>)}</div></FormItem>
        <FormItem icon={<NotebookText/>} title="Заметки"><textarea aria-label="Заметки" maxLength={500} rows={4} value={notes} onChange={e=>setNotes(e.target.value)}/><small className="rr-length">{notes.length}/500</small></FormItem>
      </section>
      <section className="panel rr-form rr-timing">
        <div className="rr-date-pick"><div><h2><CalendarDays/>Дата <i>*</i></h2><div className="rr-calendar"><header><button type="button" onClick={()=>setOffset(x=>x-1)} aria-label="Предыдущий месяц">‹</button><b>{capital(monthFmt.format(first).replace(' г.',''))}</b><button type="button" onClick={()=>setOffset(x=>x+1)} aria-label="Следующий месяц">›</button></header><div className="rr-days">{titles.map(d=><b key={d}>{d}</b>)}{Array.from({length:pad},(_,i)=><span key={`empty-${i}`}/>)}{Array.from({length:dayCount},(_,i)=>{const day=Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),i+1);return <button type="button" key={day} aria-label={dateFmt.format(day)} aria-pressed={day===date} onClick={()=>setDate(day)}>{i+1}</button>})}</div></div></div>
        <div><h2><Clock3/>Время <i>*</i></h2><div className="rr-time-options rr-choices">{[16,17,18,19,20].map(h=><button key={h} type="button" aria-pressed={h===hour} onClick={()=>setHour(h)}>{hm(h*60)} – {hm(h*60+duration)}</button>)}</div></div></div>
        <div className="rr-selected"><span><CalendarDays/>{capital(dateFmt.format(date).replace(' г.',''))}</span><span><Clock3/>{hm(hour*60)} – {hm(hour*60+duration)}</span><span>{online?<Video/>:<MapPin/>}{online?'Онлайн':'Офлайн'}</span></div>
        <button className="button button-primary" type="submit" disabled={!pupil}><Plus/>Создать занятие</button>
        {done&&<p className="module-note" role="status">Демо: занятие не добавлено в расписание.</p>}
      </section>
    </form>
  </div>;
}
