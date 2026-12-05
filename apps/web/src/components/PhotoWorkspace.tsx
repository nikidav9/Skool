import { useState } from 'react';
import { Bell, BookOpen, CalendarDays, CheckCircle2, ChevronRight, CircleHelp, GraduationCap, House, Search, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Mascot } from './Mascot';
import { PageHeader } from './ui';
import { previewDashboard, previewHomework } from '../staticPreview';

export function PhotoNotifications() {
  const [filter,setFilter]=useState('Все');
  const rows=[
    ['Задания','Задание проверено','София Петрова · 10/10','5 мин назад',`/homework?task=${previewHomework[6]!.id}`,CheckCircle2],
    ['Занятия','Новое занятие','Мария Иванова · Алгебра','1 час назад','/calendar',CalendarDays],
    ['Оплаты','Поступила оплата','Сева Никитин · 12 000 ₽','3 часа назад','/finance',Wallet],
    ['Занятия','Напоминание о занятии','Сегодня, 18:00 · Сева Никитин','Сегодня, 12:00',`/calendar?lesson=${previewDashboard.upcomingLessons[0]!.id}`,Bell],
  ] as const;
  return <div className="feature-page pixel-notification-list"><PageHeader title="Уведомления" action={<Mascot className="heading-mascot"/>}/><div className="segmented" aria-label="Тип уведомлений">{['Все','Занятия','Задания','Оплаты'].map(label=><button key={label} type="button" aria-pressed={filter===label} onClick={()=>setFilter(label)}>{label}</button>)}</div>{rows.filter(([kind])=>filter==='Все'||filter===kind).map(([kind,title,desc,time,to,Icon])=><Link to={to} className="panel pixel-notification-row" data-kind={kind} key={title}><span className="module-icon"><Icon size={23}/></span><span><strong>{title}</strong><small>{desc}</small></span><span>{time}</span></Link>)}</div>;
}

export function PhotoHelp() {
  const [search,setSearch]=useState('');
  const faqs=[['Частые вопросы (FAQ)','Как открыть карточку ученика? Перейдите в «Ученики» и нажмите на имя.',CircleHelp],['Инструкции и гайды','В расписании есть виды «День», «Неделя», «Месяц» и «Список».',BookOpen],['Написать в поддержку','В демо отправка сообщений не подключена.',Bell],['Предложить идею','В демо предложения не отправляются.',GraduationCap]] as const;
  const matches=faqs.filter(([title,descr])=>(title+' '+descr).toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')));
  return <div className="feature-page pixel-help"><PageHeader title="Помощь и поддержка" action={<Mascot className="heading-mascot"/>}/><label className="pixel-entry-field"><Search size={19}/><input type="search" aria-label="Поиск по помощи" placeholder="Поиск по помощи..." value={search} onChange={e=>setSearch(e.target.value)}/></label>{matches.length?matches.map(([title,descr,Icon])=><details className="panel pixel-help-row" key={title}><summary><Icon size={20}/>{title}<ChevronRight size={18}/></summary><p>{descr}</p></details>):<p>Ничего не найдено.</p>}<Link className="text-link" to="/preview/states">Все экраны и состояния</Link></div>;
}
export function PhotoError({server=false}:{server?:boolean}) {
  return <div className="feature-page pixel-error"><div><b>{server?'500':'404'}</b><h1>{server?'Внутренняя ошибка сервера':'Страница не найдена'}</h1><p>{server?'Демонстрация экрана ошибки. Сам сайт сейчас работает.':'Возможно, она была удалена или вы перешли по неверной ссылке.'}</p><Link className="button button-primary" to={server?'/preview/states':'/'}><House size={19}/> {server?'К состояниям':'На главную'}</Link></div><Mascot variant={server?'laptop':'lock'}/></div>;
}
