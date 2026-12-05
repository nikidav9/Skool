import { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { BookOpen, CalendarDays, Check, CreditCard, FileText, House, LockKeyhole, Monitor, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';
import { isStaticPreview } from '../api';
import type { AuthPayload } from './shared';

export function SettingsPage({ auth }: { auth: AuthPayload }) {
  const [panel,setPanel]=useState('profile');
  const sections=[['profile','Профиль'],['alerts','Уведомления'],['security','Безопасность'],['schedule','Расписание'],['finances','Финансы'],['interface','Интерфейс']] as const;
  return <div className="feature-page">
    <PageHeader title="Настройки" description="Профиль и параметры рабочего пространства." action={<Mascot className="heading-mascot"/>}/>
    <div className="segmented profile-tabs" aria-label="Раздел настроек">{sections.map(([id,title])=><button key={id} aria-pressed={panel===id} onClick={()=>setPanel(id)}>{title}</button>)}</div>
    {panel==='profile'?<div className="module-grid">
      <section className="panel module-card"><span className="module-icon"><Monitor size={22}/></span><h2>Профиль</h2><dl><div><dt>Имя</dt><dd>{auth.user.fullName}</dd></div><div><dt>Язык</dt><dd>{auth.user.locale === 'ru' ? 'Русский' : auth.user.locale}</dd></div></dl></section>
      <section className="panel module-card"><span className="module-icon"><House size={22}/></span><h2>Кабинет</h2><dl><div><dt>Название</dt><dd>{auth.organization.name}</dd></div><div><dt>Часовой пояс</dt><dd>{auth.organization.timezone}</dd></div><div><dt>Валюта</dt><dd>{auth.organization.currency}</dd></div></dl></section>
    </div>:<section className="panel module-card"><span className="module-icon"><LockKeyhole size={22}/></span><h2>{sections.find(([id])=>id===panel)?.[1]}</h2><dl>
      {panel==='alerts'&&<><div><dt>Уведомления в кабинете</dt><dd><Link className="text-link" to="/notifications">Открыть</Link></dd></div><div><dt>Почта и push</dt><dd>Отправка не подключена</dd></div></>}
      {panel==='security'&&<><div><dt>Пароль</dt><dd>{isStaticPreview?'В демо аккаунты отключены':'Управление паролем ещё не подключено'}</dd></div><div><dt>Двухфакторная защита</dt><dd>Не подключена</dd></div></>}
      {panel==='schedule'&&<><div><dt>Часовой пояс</dt><dd>{auth.organization.timezone}</dd></div><div><dt>Календарь</dt><dd><Link className="text-link" to="/calendar">Открыть расписание</Link></dd></div></>}
      {panel==='finances'&&<><div><dt>Валюта</dt><dd>{auth.organization.currency}</dd></div><div><dt>Эквайринг</dt><dd>Не подключён</dd></div></>}
      {panel==='interface'&&<><div><dt>Оформление</dt><dd>Светлое</dd></div><div><dt>Язык</dt><dd>Русский</dd></div></>}
    </dl></section>}
    {isStaticPreview&&<div className="role-shortcuts"><strong>Примеры других кабинетов</strong><Link className="button button-secondary" to="/preview/student">Кабинет ученика</Link><Link className="button button-secondary" to="/preview/parent">Кабинет родителя</Link><Link className="button button-secondary" to="/preview/login">Вход и регистрация</Link></div>}
    <p className="module-note"><LockKeyhole size={16}/>{isStaticPreview ? 'В демо настройки доступны только для просмотра.' : 'Редактирование параметров пока не подключено.'}</p>
  </div>;
}

export function MaterialsPage() {
  return <div className="feature-page"><PageHeader title="Материалы" description="Библиотека для подготовки к занятиям." action={<Mascot className="heading-mascot"/>}/>
    {isStaticPreview?<section className="panel profile-panel"><h2>Демонстрационные материалы</h2><details><summary>Квадратные уравнения · памятка</summary><p>Приведите уравнение к виду ax² + bx + c = 0, где a ≠ 0. Найдите дискриминант: D = b² − 4ac. Корни при D ≥ 0: (−b ± √D) / (2a).</p></details><details><summary>Законы сохранения · план занятия</summary><p>Определите замкнутую систему, выпишите начальные и конечные величины, затем проверьте размерности.</p></details><details><summary>Английский · тема для практики</summary><p>Расскажите о планах на выходные, используя be going to. Задайте партнёру два уточняющих вопроса.</p></details></section>:<section className="panel module-card module-empty"><span className="module-icon"><FileText size={24}/></span><h2>Библиотека в разработке</h2><p>Загрузка учебных файлов пока недоступна.</p></section>}
  </div>;
}

export function ClassroomPage() {
  return <div className="feature-page"><PageHeader title="Учебный класс" description="Пространство для онлайн-занятий." action={<Mascot className="heading-mascot"/>}/>
    <div className="module-grid"><section className="panel module-card module-empty"><span className="module-icon"><BookOpen size={24}/></span><h2>Совместная доска</h2><p>Доска не подключена в текущем демо.</p></section><section className="panel module-card module-empty"><span className="module-icon"><Video size={24}/></span><h2>Встреча</h2><p>Встроенные видеозвонки пока недоступны.</p></section></div>
    <p className="module-note"><CalendarDays size={16}/><Link to="/calendar">Открыть расписание занятий</Link></p>
  </div>;
}

export function ProPage() {
  return <div className="feature-page"><PageHeader title="TutorSpace Pro" description="Возможности платформы и статус подписки." action={<Mascot className="heading-mascot"/>}/>
    <div className="module-grid"><section className="panel module-card"><span className="module-icon"><Check size={22}/></span><h2>Базовый кабинет</h2><p>Ученики, уроки, задания и финансовый журнал.</p><Link className="button button-secondary" to="/">Открыть обзор</Link></section><section className="panel module-card module-pro"><span className="module-icon"><CreditCard size={22}/></span><h2>Pro пока недоступен</h2><p>Планируются расширенные отчёты и инструменты для учебных центров. Тарифы и оплата подписки не подключены.</p></section></div>
  </div>;
}
