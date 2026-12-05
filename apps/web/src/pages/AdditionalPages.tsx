import { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { Bell, BookOpen, CalendarDays, Check, ChevronRight, Crown, CreditCard, FileText, FolderOpen, House, LockKeyhole, Monitor, UserRound, Video } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/ui';
import { DemoPortrait } from '../components/ReferenceParts';
import { isStaticPreview } from '../api';
import type { AuthPayload } from './shared';

export function SettingsPage({ auth }: { auth: AuthPayload }) {
  const [panel,setPanel]=useState('profile');
  const sections=[['profile','Профиль',UserRound],['alerts','Уведомления',Bell],['security','Безопасность',LockKeyhole],['schedule','Расписание',CalendarDays],['finances','Финансы',CreditCard],['interface','Интерфейс',Monitor]] as const;
  return <div className="feature-page">
    <PageHeader title="Настройки" description="Профиль и параметры рабочего пространства." action={<Mascot className="heading-mascot"/>}/>
    <div className="settings-layout"><nav className="panel settings-nav profile-tabs" aria-label="Раздел настроек">{sections.map(([id,title,Icon])=><button key={id} aria-pressed={panel===id} onClick={()=>setPanel(id)}><Icon size={17}/>{title}<ChevronRight size={14}/></button>)}</nav><div>
    {panel==='profile'?<div className="settings-profile-layout">
      <section className="panel module-card"><h2>Профиль</h2><div className="settings-profile-head">{isStaticPreview?<DemoPortrait name={auth.user.fullName}/>:<UserRound size={30}/>}<div><strong>{auth.user.fullName}</strong><p>Преподаватель</p></div></div><div className="form-grid"><label className="field"><span>Имя и фамилия</span><input value={auth.user.fullName} readOnly/></label><label className="field"><span>Почта</span><input value={auth.user.email} readOnly/></label><label className="field"><span>Язык</span><input value={auth.user.locale==='ru'?'Русский':auth.user.locale} readOnly/></label><label className="field"><span>Часовой пояс</span><input value={auth.organization.timezone} readOnly/></label></div></section>
      <section className="panel module-card"><span className="module-icon"><House size={22}/></span><h2>Кабинет</h2><dl><div><dt>Название</dt><dd>{auth.organization.name}</dd></div><div><dt>Валюта</dt><dd>{auth.organization.currency}</dd></div></dl></section>
    </div>:<section className="panel module-card"><span className="module-icon"><LockKeyhole size={22}/></span><h2>{sections.find(([id])=>id===panel)?.[1]}</h2><dl>
      {panel==='alerts'&&<><div><dt>Уведомления в кабинете</dt><dd><Link className="text-link" to="/notifications">Открыть</Link></dd></div><div><dt>Почта и push</dt><dd>Отправка не подключена</dd></div></>}
      {panel==='security'&&<><div><dt>Пароль</dt><dd>{isStaticPreview?'В демо аккаунты отключены':'Управление паролем ещё не подключено'}</dd></div><div><dt>Двухфакторная защита</dt><dd>Не подключена</dd></div></>}
      {panel==='schedule'&&<><div><dt>Часовой пояс</dt><dd>{auth.organization.timezone}</dd></div><div><dt>Календарь</dt><dd><Link className="text-link" to="/calendar">Открыть расписание</Link></dd></div></>}
      {panel==='finances'&&<><div><dt>Валюта</dt><dd>{auth.organization.currency}</dd></div><div><dt>Эквайринг</dt><dd>Не подключён</dd></div></>}
      {panel==='interface'&&<><div><dt>Оформление</dt><dd>Светлое</dd></div><div><dt>Язык</dt><dd>Русский</dd></div></>}
    </dl></section>}
    {isStaticPreview&&<div className="role-shortcuts"><strong>Примеры других кабинетов</strong><Link className="button button-secondary" to="/preview/student">Кабинет ученика</Link><Link className="button button-secondary" to="/preview/parent">Кабинет родителя</Link><Link className="button button-secondary" to="/preview/login">Вход и регистрация</Link></div>}
    <p className="module-note"><LockKeyhole size={16}/>{isStaticPreview ? 'В демо настройки доступны только для просмотра.' : 'Редактирование параметров пока не подключено.'}</p>
    </div></div>
  </div>;
}

const sampleMaterials=[
  {id:'math',title:'Квадратные уравнения',subject:'Математика',kind:'Памятка',text:'Приведите уравнение к виду ax² + bx + c = 0, где a ≠ 0. Найдите дискриминант D = b² − 4ac. Корни при D ≥ 0: (−b ± √D) / (2a).'},
  {id:'physics',title:'Законы сохранения',subject:'Физика',kind:'План занятия',text:'Определите замкнутую систему, выпишите начальные и конечные величины, затем проверьте размерности.'},
  {id:'english',title:'Планы на выходные',subject:'Английский',kind:'Практика',text:'Расскажите о планах на выходные, используя be going to. Задайте партнёру два уточняющих вопроса.'},
];
export function MaterialsPage() {
  const [params,setParams]=useSearchParams();
  const [filter,setFilter]=useState('');
  const item=sampleMaterials.find(x=>x.id===params.get('file'));
  const rows=sampleMaterials.filter(x=>(x.title+' '+x.subject).toLocaleLowerCase('ru').includes(filter.trim().toLocaleLowerCase('ru')));
  if(item&&isStaticPreview)return <div className="feature-page"><PageHeader title={item.title} description={item.subject+' · '+item.kind} action={<Mascot className="heading-mascot"/>}/><div className="panel material-reader"><article><h2>{item.title}</h2><p>{item.text}</p></article></div><Link className="button button-secondary" to="/materials">К материалам</Link></div>;
  return <div className="feature-page"><PageHeader title="Материалы" description="Библиотека для подготовки к занятиям." action={<Mascot className="heading-mascot"/>}/>
    {isStaticPreview?<section className="panel profile-panel materials-library"><div className="reference-profile-toolbar"><h2><FolderOpen size={20}/> Библиотека</h2><label className="table-search"><input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Найти материал" aria-label="Поиск материалов"/></label></div>
      {rows.map(item=><button className="material-row" key={item.id} type="button" onClick={()=>setParams({file:item.id})}><span className="module-icon"><FileText size={20}/></span><span><strong>{item.title}</strong><small>{item.subject} · {item.kind}</small></span><ChevronRight size={17}/></button>)}{!rows.length&&<p>Ничего не найдено.</p>}</section>:<section className="panel module-card module-empty"><span className="module-icon"><FileText size={24}/></span><h2>Библиотека в разработке</h2><p>Загрузка учебных файлов пока недоступна.</p></section>}
  </div>;
}

export function ClassroomPage() {
  return <div className="feature-page"><PageHeader title="Учебный класс" description="Пространство для онлайн-занятий." action={<Mascot className="heading-mascot"/>}/>
    <div className="module-grid"><section className="panel module-card module-empty"><span className="module-icon"><BookOpen size={24}/></span><h2>Совместная доска</h2><p>Доска не подключена в текущем демо.</p></section><section className="panel module-card module-empty"><span className="module-icon"><Video size={24}/></span><h2>Встреча</h2><p>Встроенные видеозвонки пока недоступны.</p></section></div>
    <p className="module-note"><CalendarDays size={16}/><Link to="/calendar">Открыть расписание занятий</Link></p>
  </div>;
}

export function ProPage() {
  const [params]=useSearchParams();
  const detail=params.get('view')==='subscribe';
  if(detail&&isStaticPreview)return <div className="feature-page"><PageHeader title="Оформление подписки" description="Демонстрационная страница. Ввод карты и списание отключены." action={<Mascot className="heading-mascot"/>}/>
    <div className="settings-profile-layout"><section className="panel module-card"><h2>Период подписки</h2><div className="entry-roles"><span>Месяц</span><span>Год</span></div><p>Стоимость не установлена.</p><button className="button button-primary" type="button" disabled>Оплата недоступна</button></section><section className="panel module-card photo-pro-card"><span className="pro-crown"><Crown size={21}/></span><h2>TutorSpace Pro</h2><p>Расширенные возможности кабинета.</p><Link className="text-link" to="/pro">К сравнению тарифов</Link></section></div></div>;
  return <div className="feature-page"><PageHeader title="TutorSpace Pro" description="Сравнение возможностей кабинета." action={<Mascot className="heading-mascot"/>}/>
    <div className="module-grid"><section className="panel module-card"><span className="module-icon"><Check size={22}/></span><h2>Free</h2><p>Базовый кабинет</p><ul className="feature-checklist"><li><Check/>Ученики и расписание</li><li><Check/>Домашние задания</li><li><Check/>Финансовый журнал</li></ul><Link className="button button-secondary" to="/">Открыть обзор</Link></section>
    <section className="panel module-card photo-pro-card"><span className="pro-crown"><Crown size={21}/></span><h2>Pro</h2><p>Планируемые возможности</p><ul className="feature-checklist"><li><Check/>Расширенная аналитика</li><li><Check/>Инструменты для учебных центров</li><li><Check/>Работа с учебными файлами</li></ul>{isStaticPreview&&<Link className="button button-primary" to="/pro?view=subscribe">Посмотреть оформление</Link>}</section></div>
    <p className="module-note">Тарифы и оплата подписки не подключены.</p>
  </div>;
}
