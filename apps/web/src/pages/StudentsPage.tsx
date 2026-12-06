import { CreateStudentPreview, RosterPreview } from './ReferenceRoster';
import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, CircleAlert, GraduationCap, Search, UserPlus, UsersRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Student } from '../../../../packages/contracts/src/index';
import { api, errorMessage, isStaticPreview } from '../api';
import { Button, EmptyState, FormError, InlineLoading, Modal, PageHeader, StatusPill, Toast } from '../components/ui';
import { formatMoney, initials } from '../format';
import { CreateLink, type AuthPayload } from './shared';

const statusLabels: Record<Student['status'], string> = {
  new: 'Новый',
  trial: 'Пробный',
  active: 'Активный',
  paused: 'Пауза',
  completed: 'Завершил',
  archived: 'В архиве',
};

const statusTones: Record<Student['status'], 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'violet'> = {
  new: 'neutral', trial: 'violet', active: 'green', paused: 'amber', completed: 'blue', archived: 'neutral',
};

function StudentsDesign({auth}:{auth:AuthPayload}) {
  const [query]=useSearchParams();
  return query.get('new')==='1'?<CreateStudentPreview/>:<RosterPreview currency={auth.organization.currency}/>;
}
export default function StudentsPage(props: { auth: AuthPayload }) {
  return isStaticPreview?<StudentsDesign {...props}/>:<StudentsWorkspace {...props}/>;
}
function StudentsWorkspace({ auth }: { auth: AuthPayload }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [status, setStatus] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const searchValue = useMemo(() => search.trim(), [search]);

  useEffect(() => {
    const nextSearch = searchParams.get('search') ?? '';
    setSearch(nextSearch);
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const studentsQuery = useInfiniteQuery({
    queryKey: ['students', searchValue, status],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '25' });
      if (searchValue) params.set('search', searchValue);
      if (status) params.set('status', status);
      if (pageParam) params.set('cursor', pageParam);
      return api<{ items: Student[]; nextCursor: string | null }>(`/students?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const students = studentsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  const createMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Student>('/students', { method: 'POST', body }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['students'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setCreateOpen(false);
      setFormError(null);
      setToast({ message: 'Карточка ученика добавлена.', tone: 'success' });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) => api<Student>(`/students/${id}`, { method: 'PATCH', body: { status: archived ? 'active' : 'archived' } }),
    onSuccess: async (_result, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['students'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setToast({ message: variables.archived ? 'Ученик возвращён в активную базу.' : 'Карточка перемещена в архив.', tone: 'success' });
    },
    onError: (error) => setToast({ message: errorMessage(error), tone: 'error' }),
  });

  function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const data = new FormData(event.currentTarget);
    const rateRubles = Number(data.get('hourlyRate') ?? 0);
    if (!Number.isFinite(rateRubles) || rateRubles < 0) {
      setFormError('Стоимость должна быть неотрицательным числом.');
      return;
    }
    createMutation.mutate({
      fullName: String(data.get('fullName') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      phone: String(data.get('phone') ?? '').trim(),
      subject: String(data.get('subject') ?? '').trim(),
      level: String(data.get('level') ?? '').trim(),
      status: String(data.get('status') ?? 'new'),
      hourlyRateMinor: Math.round(rateRubles * 100),
      privateNotes: String(data.get('privateNotes') ?? '').trim(),
    });
  }

  function archiveStudent(student: Student) {
    const willArchive = student.status !== 'archived';
    const confirmed = window.confirm(willArchive ? `Переместить карточку ${student.fullName} в архив?` : `Вернуть ${student.fullName} в активную базу?`);
    if (confirmed) archiveMutation.mutate({ id: student.id, archived: !willArchive });
  }

  return (
    <div className="feature-page">
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <PageHeader
        eyebrow="CRM · База учеников"
        title="Ученики"
        description="Контакты, предметы, статус и текущий баланс в одном месте."
        action={<CreateLink to="/students">Добавить ученика</CreateLink>}
      />

      <div className="feature-summary-row">
        <div className="feature-summary-card"><span className="feature-summary-icon summary-blue"><UsersRound size={17} /></span><span><strong>{studentsQuery.data?.pages[0]?.items.length ?? '—'}</strong><small>в этой странице</small></span></div>
        <div className="feature-summary-card"><span className="feature-summary-icon summary-violet"><GraduationCap size={17} /></span><span><strong>{students.filter((student) => student.status === 'active').length}</strong><small>активных в списке</small></span></div>
        <div className="feature-summary-note"><CircleAlert size={15} /><span>Личные заметки видны только участникам с доступом к этому кабинету.</span></div>
      </div>

      <section className="panel data-panel">
        <div className="data-toolbar">
          <label className="table-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Имя, предмет или email" aria-label="Поиск учеников" /></label>
          <label className="filter-select"><span className="sr-only">Фильтр по статусу</span><select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Все статусы</option>
            <option value="new">Новые</option>
            <option value="trial">Пробные</option>
            <option value="active">Активные</option>
            <option value="paused">Пауза</option>
            <option value="completed">Завершили</option>
            <option value="archived">В архиве</option>
          </select></label>
        </div>

        {studentsQuery.isPending ? <div className="panel-loading"><InlineLoading label="Загружаем учеников…" /></div> : studentsQuery.error ? (
          <div className="page-error inline-page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить базу</strong><span>{errorMessage(studentsQuery.error)}</span></div><button onClick={() => void studentsQuery.refetch()}>Повторить</button></div>
        ) : students.length === 0 ? (
          <EmptyState icon={<UsersRound size={20} />} title={search || status ? 'Ничего не найдено' : 'Пока нет учеников'} description={search || status ? 'Измените поиск или фильтр.' : 'Создайте карточку — и добавьте первый урок в расписание.'} action={!search && !status ? <Button onClick={() => setCreateOpen(true)} icon={<UserPlus size={16} />}>Добавить ученика</Button> : undefined} />
        ) : (
          <>
            <div className="data-table-wrap">
              <table className="data-table students-table">
                <thead><tr><th>Ученик</th><th>Предмет и уровень</th><th>Стоимость занятия</th><th>Баланс</th><th>Статус</th><th><span className="sr-only">Действия</span></th></tr></thead>
                <tbody>
                  {students.map((student, index) => (
                    <tr key={student.id}>
                      <td><div className="student-name-cell"><span className={`student-avatar avatar-color-${index % 4}`}>{initials(student.fullName)}</span><span><Link className="student-name-link" to={`/students/${student.id}`}>{student.fullName}</Link><small>{student.email || student.phone || 'Контакты не указаны'}</small></span></div></td>
                      <td><strong className="table-primary-text">{student.subject}</strong><small className="table-secondary-text">{student.level || 'Уровень не указан'}</small></td>
                      <td>{student.hourlyRateMinor ? formatMoney(student.hourlyRateMinor, auth.organization.currency) : <span className="muted-text">Не задана</span>}</td>
                      <td><span className={student.balanceMinor > 0 ? 'balance-positive' : student.balanceMinor < 0 ? 'balance-credit' : 'muted-text'}>{formatMoney(student.balanceMinor, auth.organization.currency)}</span></td>
                      <td><StatusPill tone={statusTones[student.status]}>{statusLabels[student.status]}</StatusPill></td>
                      <td><button className="icon-button table-action" onClick={() => archiveStudent(student)} disabled={archiveMutation.isPending} title={student.status === 'archived' ? 'Вернуть в активную базу' : 'Переместить в архив'} aria-label={student.status === 'archived' ? `Вернуть ${student.fullName}` : `Архивировать ${student.fullName}`}><Archive size={16} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {studentsQuery.hasNextPage && <div className="table-load-more"><Button variant="secondary" size="sm" disabled={studentsQuery.isFetchingNextPage} onClick={() => void studentsQuery.fetchNextPage()}>{studentsQuery.isFetchingNextPage ? 'Загружаем…' : 'Показать ещё'}</Button></div>}
          </>
        )}
      </section>

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); setFormError(null); }} title="Новый ученик" description="Создайте профиль — данные можно дополнить позже.">
        <form className="modal-form" onSubmit={submitCreate}>
          <div className="form-grid">
            <label className="field field-full"><span>Имя и фамилия <i>*</i></span><input name="fullName" required minLength={2} maxLength={140} placeholder="Например, Мария Петрова" autoFocus /></label>
            <label className="field"><span>Email</span><input name="email" type="email" maxLength={254} placeholder="maria@example.com" /></label>
            <label className="field"><span>Телефон</span><input name="phone" type="tel" maxLength={40} placeholder="+7 900 000-00-00" /></label>
            <label className="field"><span>Предмет <i>*</i></span><input name="subject" required maxLength={80} placeholder="Например, Английский" /></label>
            <label className="field"><span>Уровень / класс</span><input name="level" maxLength={100} placeholder="Например, B1 или 8 класс" /></label>
            <label className="field"><span>Стоимость занятия, ₽</span><input name="hourlyRate" type="number" min="0" step="50" defaultValue="2500" /></label>
            <label className="field"><span>Статус</span><select name="status" defaultValue="new"><option value="new">Новый</option><option value="trial">Пробный</option><option value="active">Активный</option><option value="paused">Пауза</option></select></label>
            <label className="field field-full"><span>Приватная заметка</span><textarea name="privateNotes" rows={3} maxLength={4000} placeholder="Цели, предпочтения по обучению…" /></label>
          </div>
          <FormError message={formError} />
          <div className="modal-actions"><Button variant="secondary" onClick={() => setCreateOpen(false)}>Отмена</Button><Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Сохраняем…' : 'Создать карточку'}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
