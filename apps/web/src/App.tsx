import { ReferenceGlyph } from './components/ReferenceGlyph';
import glyphs from './assets/reference/navigation-glyphs.png?inline';
import refStar from './assets/reference/reference-star.webp?inline';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  House,
  ClipboardCheck,
  GraduationCap,
  Folder,
  CircleDollarSign,
  Bell,
  BookOpenCheck,
  CalendarDays,
  CheckSquare,
  CircleHelp,
  ChevronDown,
  Crown,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Star,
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
import StudentProfile from './pages/StudentProfile';
import { Mascot } from './components/Mascot';
import { ReferenceArt, ReferenceTeacher } from './components/ReferenceArt';
import { PhotoStates } from './pages/PhotoStates';
import { AnalyticsPage, EntryPreview, HelpPage, NotFoundPage, NotificationsPage, RolePreviewPage } from './pages/WorkspaceExtras';
import FinancePage from './pages/FinancePage';
import { ClassroomPage, MaterialsPage, ProPage, SettingsPage } from './pages/AdditionalPages';

const navItems = [
  { to: '/', label: 'Обзор', icon: LayoutDashboard, end: true },
  { to: '/students', label: 'Ученики', icon: UsersRound },
  { to: '/calendar', label: 'Расписание', icon: CalendarDays },
  { to: '/homework', label: 'Задания', icon: CheckSquare },
  { to: '/finance', label: 'Финансы', icon: CreditCard },
  { to: '/materials', label: 'Материалы', icon: FileText },
  { to: '/classroom', label: 'Учебный класс', icon: BookOpenCheck },
  { to: '/analytics', label: 'Аналитика', icon: BarChart3 },
  { to: '/help', label: 'Помощь', icon: CircleHelp },
  { to: '/settings', label: 'Настройки', icon: Settings2 },
  { to: '/pro', label: 'Pro', icon: Sparkles },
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
          <Mascot className="auth-mascot"/>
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

const photoGlyphs=['/','/students','/calendar','/homework','/classroom','/materials','/finance','/analytics','/settings'];
function PhotoNavGlyph({to}:{to:string}) {
  return <i className="ref-nav-glyph" aria-hidden="true" style={{maskImage:`url(${glyphs})`,maskPosition:`${photoGlyphs.indexOf(to)*12.5}% center`}}/>;
}
function Brand({free=false,hideVersion=false}:{free?:boolean;hideVersion?:boolean}={}) {
  return <Link to="/" className="brand"><span className="brand-symbol" aria-hidden="true">{isStaticPreview?<img src={refStar} width={39} height={40} alt=""/>:<Star size={18} fill="currentColor"/>}</span><span>Tutor<span>Space</span></span>{!hideVersion&&<span className="brand-version">{free?"Free":"2.0"}</span>}</Link>;
}
function StudentRoute({auth}:{auth:AuthPayload}) {
  const { id } = useParams();
  return id?<StudentProfile key={id} id={id} auth={auth}/>:<NotFoundPage/>;
}

function Workspace({ auth, onLogout }: { auth: AuthPayload; onLogout: () => Promise<void> }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [createMenu, setCreateMenu] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const searchField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusSearch = (e:KeyboardEvent) => {
      if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {e.preventDefault();searchField.current?.focus();}
    };
    window.addEventListener('keydown',focusSearch);
    return ()=>window.removeEventListener('keydown',focusSearch);
  },[]);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const activeLabel = useMemo(() => navItems.find((item) => item.to === location.pathname || item.to !== '/' && location.pathname.startsWith(item.to+'/'))?.label ?? 'Обзор', [location.pathname]);
  const today = formatDate(new Date(), auth.organization.timezone, { weekday: 'long', year: 'numeric' });
  const initialsText = initials(auth.user.fullName);
  const referenceFree=isStaticPreview&&location.pathname==='/preview/free';
  const referenceProfile=location.pathname.startsWith('/students/');
  const previewParams=new URLSearchParams(location.search);
  const profileTab=previewParams.get('tab')??'overview';
  const demoRoute=referenceProfile?(profileTab==='overview'&&previewParams.get('layout')==='compact'?'compact':profileTab==='progress'?'progress':'profile')
    :previewParams.get('new')==='1'&&location.pathname==='/students'?'student-add':previewParams.get('new')==='1'&&location.pathname==='/calendar'?'lesson-add':location.pathname==='/'?'overview':referenceFree?'free':location.pathname.startsWith('/preview/states/')?'state':location.pathname.split('/').filter(Boolean).at(-1)??'overview';
  const pupilBreadcrumb=referenceProfile&&location.pathname.endsWith('000000000003');
  const photoNavOrder=['/','/students','/calendar','/homework','/classroom','/materials','/finance','/analytics','/help'];
  const shellNavItems=isStaticPreview?[...navItems].sort((a,b)=>photoNavOrder.indexOf(a.to)-photoNavOrder.indexOf(b.to)):navItems;
  const miniHelp=['homework','profile','day','calendar','compact','finance','state','students','student-add','lesson-add'].includes(demoRoute);
  const showFreeBadge=referenceFree||isStaticPreview&&demoRoute==='finance';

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
    <div className={`workspace-shell ${isStaticPreview?"pixel-demo pixel-"+demoRoute+(/^(login|register|recovery)$/.test(demoRoute)?" pixel-entry-shell":""):""}`}>
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Brand free={showFreeBadge} hideVersion={isStaticPreview&&["homework","compact","state","lesson-add"].includes(demoRoute)} />
          <button className="icon-button sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label="Закрыть меню"><X size={18} /></button>
        </div>
        <Link className="workspace-switcher" to="/settings" onClick={()=>setMobileNavOpen(false)}>
          {isStaticPreview?<ReferenceTeacher/>:<span className="workspace-avatar">{initialsText}</span>}
          <span className="workspace-meta"><strong>{auth.user.fullName}</strong><small>Преподаватель</small></span><ChevronDown size={14}/>
        </Link>
        <nav className="main-nav" aria-label="Основная навигация">
          {shellNavItems.filter(item=>!['/pro','/settings'].includes(item.to)&&(!showFreeBadge||!['/classroom','/materials'].includes(item.to))&&(!(isStaticPreview&&miniHelp)||item.to!=='/help')&&(!isStaticPreview||demoRoute!=='overview'||item.to!=='/help')).map(({ to, label, icon, end }) => {
            const Icon = isStaticPreview ? ({'/':House,'/homework':ClipboardCheck,'/classroom':GraduationCap,'/materials':Folder,'/finance':showFreeBadge?Folder:CircleDollarSign} as Record<string, typeof House>)[to] ?? icon : icon;
            return (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`} onClick={() => setMobileNavOpen(false)}>
              {isStaticPreview&&to==='/'&&(demoRoute==='overview'||demoRoute==='free')?<ReferenceGlyph name="home"/>:isStaticPreview&&photoGlyphs.includes(to)&&!(showFreeBadge&&to==='/finance')?<PhotoNavGlyph to={to}/>:<Icon size={18} strokeWidth={1.8}/>} <span>{isStaticPreview&&to==="/classroom"?"Курсы":label}</span>{isStaticPreview&&to==="/homework"&&<small className="photo-nav-count">{location.pathname==="/homework"?5:3}</small>}
            </NavLink>
          );})}
          <NavLink to="/pro" className="reference-pro-link" onClick={()=>setMobileNavOpen(false)}><span className="pro-crown"><Crown size={20} fill="currentColor"/></span><span><strong>{isStaticPreview&&!showFreeBadge?"Pro план":"Перейти на Pro"}</strong><small>{isStaticPreview&&!showFreeBadge?"Активен до 12.07.2026":"Больше возможностей"}</small></span><ChevronDown size={14}/></NavLink>
          {isStaticPreview&&demoRoute==="overview"&&<NavLink to="/help" className="nav-link"><CircleHelp size={18}/><span>Помощь</span></NavLink>}
          <NavLink to="/settings" className={({isActive})=>`nav-link ${isActive?'nav-link-active':''}`} onClick={()=>setMobileNavOpen(false)}>{isStaticPreview?<PhotoNavGlyph to="/settings"/>:<Settings2 size={18}/>}<span>Настройки</span></NavLink>
        </nav>
        <div className="sidebar-bottom">
          {isStaticPreview&&demoRoute==='calendar'&&<ReferenceArt name="calendar" className="ref-calendar-sidebar"/>}
          {!isStaticPreview&&<button className="icon-button logout-icon" onClick={() => void logout()} aria-label="Выйти из аккаунта"><LogOut size={16}/></button>}
        </div>
      </aside>
      {mobileNavOpen && <button className="sidebar-scrim" onClick={() => setMobileNavOpen(false)} aria-label="Закрыть меню" />}
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-trigger" onClick={() => setMobileNavOpen(true)} aria-label="Открыть меню"><Menu size={20} /></button>
            <div><span className="topbar-date">{today}</span>{isStaticPreview&&demoRoute==='student-add'?<span className="pixel-breadcrumb"><Link to="/students">Ученики</Link><span aria-hidden="true">›</span><strong>Добавление ученика</strong></span>:isStaticPreview&&pupilBreadcrumb?<span className="pixel-breadcrumb"><Link to="/students">Ученики</Link><span aria-hidden="true">›</span><strong>София Петрова</strong>{profileTab!=='overview'&&<><span aria-hidden="true">›</span>{({history:'История занятий',progress:'Прогресс',finance:'Финансы',notes:'Заметки'} as Record<string,string>)[profileTab]??'Карточка'}</>}</span>:<span className="topbar-page">{activeLabel}</span>}</div>
          </div>
          <form className="global-search" onSubmit={submitSearch} role="search">
            <Search size={17} />
            <input ref={searchField} value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Найти ученика, задание, курс…" aria-label="Поиск учеников" /><kbd>Ctrl K</kbd>
          </form>
          <div className="topbar-actions">
            {isStaticPreview&&<span className="small-preview-tag" title="Синтетические данные. Действия не сохраняются.">Демо</span>}
            <Link className="icon-button notification-button" to="/notifications" aria-label="Уведомления"><Bell size={19}/>{isStaticPreview&&<i className="photo-bell-dot" aria-hidden="true">1</i>}</Link>
            <div className="top-create"><button className="button button-primary" type="button" onClick={()=>setCreateMenu(v=>!v)} aria-expanded={createMenu}><Plus size={17}/><span>Создать</span></button>{createMenu&&<div className="create-popover" aria-label="Что создать"><Link to="/students?new=1" onClick={()=>setCreateMenu(false)}>Ученика</Link><Link to="/calendar?new=1" onClick={()=>setCreateMenu(false)}>Занятие</Link><Link to="/homework?new=1" onClick={()=>setCreateMenu(false)}>Задание</Link><Link to="/finance?new=1" onClick={()=>setCreateMenu(false)}>Запись об оплате</Link></div>}</div>
            <Link className="avatar-settings" to="/settings" aria-label="Профиль и настройки"><span className="topbar-avatar" title={auth.user.fullName}>{initialsText}</span><ChevronDown size={13}/></Link>
          </div>
        </header>
        <main className="page-content">
          {logoutError && <div className="page-alert" role="alert">{logoutError}</div>}
          <Routes>
            <Route path="/" element={<DashboardPage auth={auth} />} />
            <Route path="/students" element={<StudentsPage auth={auth} />} />
            <Route path="/students/:id" element={<StudentRoute auth={auth} />} />
            <Route path="/calendar" element={<CalendarPage auth={auth} />} />
            <Route path="/homework" element={<HomeworkPage auth={auth} />} />
            <Route path="/finance" element={<FinancePage auth={auth} />} />
            <Route path="/materials" element={<MaterialsPage />} />
            <Route path="/classroom" element={<ClassroomPage />} />
            <Route path="/settings" element={<SettingsPage auth={auth} />} />
            <Route path="/pro" element={<ProPage />} />
            <Route path="/analytics" element={<AnalyticsPage auth={auth}/>} />
            <Route path="/notifications" element={<NotificationsPage auth={auth}/>} />
            <Route path="/help" element={<HelpPage />} />
            {isStaticPreview&&<Route path="/preview/free" element={<DashboardPage auth={auth} free/>} />}
            <Route path="/preview/student" element={<RolePreviewPage auth={auth} role="student"/>} />
            <Route path="/preview/parent" element={<RolePreviewPage auth={auth} role="parent"/>} />
            {isStaticPreview&&<Route path="/preview/login" element={<EntryPreview mode="login"/>} />}
            {isStaticPreview&&<Route path="/preview/register" element={<EntryPreview mode="register"/>} />}
            {isStaticPreview&&<Route path="/preview/recovery" element={<EntryPreview mode="recovery"/>} />}
            {isStaticPreview&&<Route path="/preview/states" element={<PhotoStates />} />}
            {isStaticPreview&&<Route path="/preview/states/:state" element={<PhotoStates />} />}
            <Route path="*" element={<NotFoundPage />} />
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
