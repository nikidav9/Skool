import { BookOpen, CalendarDays, Check, CreditCard, FileText, House, LockKeyhole, Monitor, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';
import { isStaticPreview } from '../api';
import type { AuthPayload } from './shared';

export function SettingsPage({ auth }: { auth: AuthPayload }) {
  return <div className="feature-page">
    <PageHeader title="Настройки" description="Профиль и параметры рабочего пространства." />
    <div className="module-grid">
      <section className="panel module-card"><span className="module-icon"><Monitor size={22}/></span><h2>Профиль</h2><dl><div><dt>Имя</dt><dd>{auth.user.fullName}</dd></div><div><dt>Язык</dt><dd>{auth.user.locale === 'ru' ? 'Русский' : auth.user.locale}</dd></div></dl></section>
      <section className="panel module-card"><span className="module-icon"><House size={22}/></span><h2>Кабинет</h2><dl><div><dt>Название</dt><dd>{auth.organization.name}</dd></div><div><dt>Часовой пояс</dt><dd>{auth.organization.timezone}</dd></div><div><dt>Валюта</dt><dd>{auth.organization.currency}</dd></div></dl></section>
    </div>
    <p className="module-note"><LockKeyhole size={16}/>{isStaticPreview ? 'В демо настройки доступны только для просмотра.' : 'Редактирование параметров пока не подключено.'}</p>
  </div>;
}

export function MaterialsPage() {
  return <div className="feature-page"><PageHeader title="Материалы" description="Библиотека для подготовки к занятиям." />
    <section className="panel module-card module-empty"><span className="module-icon"><FileText size={24}/></span><h2>Библиотека в разработке</h2><p>Здесь будут учебные материалы и файлы к урокам. Загрузка пока недоступна.</p><Link className="button button-secondary" to="/homework">К заданиям</Link></section>
  </div>;
}

export function ClassroomPage() {
  return <div className="feature-page"><PageHeader title="Учебный класс" description="Пространство для онлайн-занятий." />
    <div className="module-grid"><section className="panel module-card module-empty"><span className="module-icon"><BookOpen size={24}/></span><h2>Совместная доска</h2><p>Доска не подключена в текущем демо.</p></section><section className="panel module-card module-empty"><span className="module-icon"><Video size={24}/></span><h2>Встреча</h2><p>Встроенные видеозвонки пока недоступны.</p></section></div>
    <p className="module-note"><CalendarDays size={16}/><Link to="/calendar">Открыть расписание занятий</Link></p>
  </div>;
}

export function ProPage() {
  return <div className="feature-page"><PageHeader title="TutorSpace Pro" description="Возможности платформы и статус подписки." />
    <div className="module-grid"><section className="panel module-card"><span className="module-icon"><Check size={22}/></span><h2>Базовый кабинет</h2><p>Ученики, уроки, задания и финансовый журнал.</p><Link className="button button-secondary" to="/">Открыть обзор</Link></section><section className="panel module-card module-pro"><span className="module-icon"><CreditCard size={22}/></span><h2>Pro пока недоступен</h2><p>Тарифы и оплата подписки не подключены.</p></section></div>
  </div>;
}
