import { useMemo, useState } from 'react';
import { BrowserRouter, HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpenCheck,
  CalendarDays,
  CheckSquare,
  CircleHelp,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings2,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';
import type { AuthPayload } from '../../../packages/contracts/src/index';
import { ApiError, api, errorMessage, isStaticPreview, type AuthResponse } from './api';
import { formatDate, initials } from './format';
import { Button, FormError, InlineLoading } from './components/ui';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import CalendarPage from './pages/CalendarPage';
import HomeworkPage from './pages/HomeworkPage';
import FinancePage from './pages/FinancePage';

const navItems = [
  { to: '/', label: 'Обзор', icon: LayoutDashboard, end: true },
  { to: '/students', label: 'Ученики', icon: UsersRound },
  { to: '/calendar', label: 'Расписание', icon: CalendarDays },
  { to: '/homework', label: 'Задания', icon: CheckSquare },
  { to: '/finance', label: 'Финансы', icon: CreditCard },
];

function SessionBoundary() {
  const queryClient = useQueryClient();
  const authQuery = useQuery<AuthPayload>({
    queryKey: ['auth', 'me'],
    queryFn: () => api<AuthPayload>('/auth/me'),
    retry: (failureCount, error) => error instanceof ApiError && error.status === 401 ? false : failureCount < 1,
  });

  if (authQuery.isPending) return <div className="app-loading"><InlineLoading label="Открываем рабочее пространство…" /></div>;
  if (authQuery.error && !(authQuery.error instanceof ApiError && authQuery.error.status === 401)) {
    return (
      <div className="auth-loading-error">
        <div className="auth-loading-card">
          <div className="brand-mark brand-mark-large"><BookOpenCheck size={23} /></div>
          <h1>Не удалось подключиться</h1>
          <p>{errorMessage(authQuery.error)}</p>
          <Button onClick={() => void authQuery.refetch()}>Повторить попытку</Button>
        </div>
      </div>
    );
  }

  if (!authQuery.data) {
    return <AuthScreen onAuthenticated={(payload) => queryClient.setQueryData(['auth', 'me'], payload)} />;
  }

  return (
    <Workspace
      auth={authQuery.data}
      onLogout={async () => {
        await api('/auth/logout', { method: 'POST' });
        queryClient.clear();
      }}
    />
  );
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: (payload: AuthPayload) => void }) {
  const location = useLocation();
  const [isRegister, setIsRegister] = useState(location.pathname === '/register');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const authenticate = async (payload: AuthResponse) => {
    onAuthenticated(payload);
    queryClient.setQueryData(['auth', 'me'], payload);
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    navigate('/', { replace: true });
  };

  async function signIn(email: string, password: string) {
    setFormError(null);
    setBusy(true);
    try {
      const payload = await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } });
      await authenticate(payload);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    if (!email || !password) {
      setFormError('Заполните email и пароль.');
      return;
    }
    if (!isRegister) {
      await signIn(email, password);
      return;
    }
    const fullName = String(data.get('fullName') ?? '').trim();
    const organizationName = String(data.get('organizationName') ?? '').trim();
    if (password.length < 12) {
      setFormError('Для нового аккаунта пароль должен содержать не менее 12 символов.');
      return;
    }
    setBusy(true);
    try {
      const payload = await api<AuthResponse>('/auth/register', {
        method: 'POST',
        body: {
          fullName,
          email,
          password,
          organizationName,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Tirane',
        },
      });
      await authenticate(payload);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-topline">
        <Brand />
        <span className="auth-caption"><span className="status-dot" /> Рабочее пространство преподавателя</span>
      </div>
      <div className="auth-content">
        <section className="auth-copy">
          <div className="auth-kicker"><Sparkles size={14} /> Меньше рутины — больше обучения</div>
          <h1>Всё для сильного<br /><span>урока — в одном месте.</span></h1>
          <p>Ученики, расписание, задания и расчёты собраны в спокойном рабочем пространстве. Начните с кабинета преподавателя — остальное можно подключать по мере роста.</p>
          <div className="auth-feature-list">
            <div><span className="feature-check">✓</span><span>Ученики и расписание без таблиц</span></div>
            <div><span className="feature-check">✓</span><span>Задания, проверка и обратная связь</span></div>
            <div><span className="feature-check">✓</span><span>Начисления и оплаты с историей</span></div>
          </div>
          <div className="auth-preview-card">
            <div className="preview-icon"><CalendarDays size={17} /></div>
            <div><strong>Рабочий день под контролем</strong><span>Ближайший урок, задачи и оплаты — без лишнего шума.</span></div>
            <span className="preview-sparkle">✦</span>
          </div>
        </section>

        <section className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card-heading">
              <div className="brand-mark"><BookOpenCheck size={19} /></div>
              <div>
                <h2>{isRegister ? 'Создать кабинет' : 'С возвращением'}</h2>
                <p>{isRegister ? 'Настройте пространство преподавателя' : 'Войдите, чтобы продолжить работу'}</p>
              </div>
            </div>
            <div className="auth-tabs" role="tablist" aria-label="Способ входа">
              <button type="button" className={!isRegister ? 'active' : ''} onClick={() => { setIsRegister(false); setFormError(null); }}>Войти</button>
              <button type="button" className={isRegister ? 'active' : ''} onClick={() => { setIsRegister(true); setFormError(null); }}>Регистрация</button>
            </div>
            <form className="stack-form" onSubmit={submit}>
              {isRegister && <>
                <label className="field"><span>Ваше имя</span><input name="fullName" autoComplete="name" required minLength={2} placeholder="Например, Анна Иванова" /></label>
                <label className="field"><span>Название кабинета</span><input name="organizationName" required minLength={2} placeholder="Например, Кабинет Анны" /></label>
              </>}
              <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required placeholder="name@example.com" /></label>
              <label className="field"><span>Пароль</span><input name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 12 : 1} placeholder={isRegister ? 'Не менее 12 символов' : 'Введите пароль'} /></label>
              <FormError message={formError} />
              <Button type="submit" disabled={busy} className="auth-submit">{busy ? 'Подождите…' : isRegister ? 'Создать кабинет' : 'Войти в кабинет'}</Button>
            </form>
            {!isRegister && <>
              <div className="auth-separator"><span>или посмотрите демо</span></div>
              <button type="button" className="demo-login" disabled={busy} onClick={() => void signIn('demo@tutorspace.local', 'TutorSpaceDemo2026!')}>
                <span className="demo-avatar">TS</span>
                <span><strong>Открыть демо-кабинет</strong><small>Синтетические данные · без регистрации</small></span>
                <span className="demo-arrow">→</span>
              </button>
              <p className="demo-note">Демо работает только в локальной среде разработки. Не используйте эти данные в production.</p>
            </>}
            <div className="auth-legal">Юридические документы и подтверждение email ещё не подключены. Используйте только синтетические или тестовые данные до публичного запуска.</div>
          </div>
          <div className="auth-footnote"><CircleHelp size={14} /> Это ранняя версия платформы. Платежи в демо — только записи учёта, не эквайринг.</div>
        </section>
      </div>
      <footer className="auth-footer"><span>© TutorSpace 2.0</span><span>Образовательное пространство · ранний прототип</span></footer>
    </div>
  );
}

function Brand() {
  return <div className="brand"><span className="brand-mark"><BookOpenCheck size={19} /></span><span>Tutor<span>Space</span></span><span className="brand-version">2.0</span></div>;
}

function Workspace({ auth, onLogout }: { auth: AuthPayload; onLogout: () => Promise<void> }) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const activeLabel = useMemo(() => navItems.find((item) => item.to === location.pathname)?.label ?? 'Обзор', [location.pathname]);
  const today = formatDate(new Date(), auth.organization.timezone, { weekday: 'long', year: 'numeric' });
  const initialsText = initials(auth.user.fullName);

  async function logout() {
    setLogoutError(null);
    try {
      await onLogout();
    } catch (error) {
      setLogoutError(errorMessage(error));
    }
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchValue.trim();
    navigate(query ? `/students?search=${encodeURIComponent(query)}` : '/students');
    setMobileNavOpen(false);
  }

  return (
    <div className="workspace-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Brand />
          <button className="icon-button sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label="Закрыть меню"><X size={18} /></button>
        </div>
        <div className="workspace-switcher">
          <span className="workspace-avatar">{initials(auth.organization.name)}</span>
          <span className="workspace-meta"><strong>{auth.organization.name}</strong><small>{auth.organization.type === 'private_tutor' ? 'Личный кабинет' : 'Учебный центр'}</small></span>
        </div>
        <div className="sidebar-label">Рабочее пространство</div>
        <nav className="main-nav" aria-label="Основная навигация">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`} onClick={() => setMobileNavOpen(false)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-label sidebar-label-secondary">В разработке</div>
        <nav className="main-nav muted-nav" aria-label="Модули в разработке">
          <div className="nav-link nav-link-disabled" aria-disabled="true"><FileText size={18} /><span>Материалы</span><small>скоро</small></div>
          <div className="nav-link nav-link-disabled" aria-disabled="true"><BookOpenCheck size={18} /><span>Курсы</span><small>скоро</small></div>
          <div className="nav-link nav-link-disabled" aria-disabled="true"><Sparkles size={18} /><span>Учебный класс</span><small>скоро</small></div>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-icon"><CircleHelp size={16} /></span><div><strong>Нужна помощь?</strong><small>Ранний доступ к платформе</small></div></div>
          <div className="profile-row">
            <span className="profile-avatar">{initialsText}</span>
            <span className="profile-meta"><strong>{auth.user.fullName}</strong><small>{auth.organization.role === 'owner' ? 'Владелец' : 'Преподаватель'}</small></span>
            {!isStaticPreview && <button className="icon-button logout-icon" onClick={() => void logout()} title="Выйти" aria-label="Выйти из аккаунта"><LogOut size={16} /></button>}
          </div>
        </div>
      </aside>
      {mobileNavOpen && <button className="sidebar-scrim" onClick={() => setMobileNavOpen(false)} aria-label="Закрыть меню" />}
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-trigger" onClick={() => setMobileNavOpen(true)} aria-label="Открыть меню"><Menu size={20} /></button>
            <div><span className="topbar-date">{today}</span><span className="topbar-page">{activeLabel}</span></div>
          </div>
          <form className="global-search" onSubmit={submitSearch} role="search">
            <Search size={17} />
            <input value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Найти ученика…" aria-label="Поиск учеников" />
            <kbd>⌘ K</kbd>
          </form>
          <div className="topbar-actions">
            <button className="topbar-date-button" onClick={() => { void queryClient.invalidateQueries(); }} title="Обновить данные"><Settings2 size={16} /><span>Обновить</span></button>
            <span className="topbar-avatar" title={auth.user.fullName}>{initialsText}</span>
          </div>
        </header>
        {isStaticPreview && <div className="static-preview-banner" role="note">
          <strong>Публичный предпросмотр</strong>
          <span>Здесь только синтетические данные. Сервер не подключён; изменения, оплаты и учётные записи отключены.</span>
        </div>}
        <main className="page-content">
          {logoutError && <div className="page-alert" role="alert">{logoutError}</div>}
          <Routes>
            <Route path="/" element={<DashboardPage auth={auth} />} />
            <Route path="/students" element={<StudentsPage auth={auth} />} />
            <Route path="/calendar" element={<CalendarPage auth={auth} />} />
            <Route path="/homework" element={<HomeworkPage auth={auth} />} />
            <Route path="/finance" element={<FinancePage auth={auth} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="app-footer"><span>TutorSpace 2.0</span><span>{isStaticPreview ? 'Синтетические данные · только просмотр · изменения не сохраняются' : 'Данные сохраняются в рабочем пространстве'} · {auth.organization.timezone}</span></footer>
      </div>
    </div>
  );
}

export default function App() {
  if (isStaticPreview) return <HashRouter><SessionBoundary /></HashRouter>;
  return <BrowserRouter><SessionBoundary /></BrowserRouter>;
}
