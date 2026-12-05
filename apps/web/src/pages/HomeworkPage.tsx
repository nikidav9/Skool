import { Mascot } from '../components/Mascot';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpenCheck, Check, CircleAlert, Clock3, FileCheck2, MessageSquareText, Plus, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type { HomeworkItem, Student } from '../../../../packages/contracts/src/index';
import { api, errorMessage } from '../api';
import { Button, EmptyState, FormError, InlineLoading, Modal, PageHeader, StatusPill, Toast } from '../components/ui';
import { formatDate, localInputToIso, toLocalInputValue } from '../format';
import { CreateLink, type AuthPayload } from './shared';

const homeworkStatus: Record<HomeworkItem['status'], { label: string; tone: 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'violet' }> = {
  assigned: { label: 'Назначено', tone: 'blue' },
  in_review: { label: 'На проверке', tone: 'amber' },
  graded: { label: 'Проверено', tone: 'green' },
  revision: { label: 'На доработке', tone: 'violet' },
  overdue: { label: 'Просрочено', tone: 'red' },
};

type Filter = 'all' | 'in_review' | 'assigned' | 'graded' | 'overdue';

export default function HomeworkPage({ auth }: { auth: AuthPayload }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState<HomeworkItem | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const homeworkQuery = useQuery({ queryKey: ['homework'], queryFn: () => api<{ items: HomeworkItem[] }>('/homework?limit=100') });
  const studentsQuery = useQuery({ queryKey: ['students', 'for-homework'], queryFn: () => api<{ items: Student[] }>('/students?limit=100&status=active') });
  const items = homeworkQuery.data?.items ?? [];
  const students = studentsQuery.data?.items ?? [];
  const filtered = useMemo(() => filter === 'all' ? items : items.filter((item) => item.status === filter), [filter, items]);

  const createMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<HomeworkItem>('/homework', { method: 'POST', body }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['homework'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setCreateOpen(false);
      setFormError(null);
      setToast({ message: 'Задание назначено ученику.', tone: 'success' });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const submitMutation = useMutation({
    mutationFn: (id: string) => api<HomeworkItem>(`/homework/${id}/mark-submitted`, { method: 'POST', body: {} }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['homework'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setToast({ message: 'Задание отмечено как полученное и добавлено в проверку.', tone: 'success' });
    },
    onError: (error) => setToast({ message: errorMessage(error), tone: 'error' }),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => api<HomeworkItem>(`/homework/${id}/review`, { method: 'POST', body }),
    onSuccess: async (item) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['homework'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setSelectedHomework(null);
      setReviewError(null);
      setToast({ message: item.status === 'revision' ? 'Работа возвращена на доработку.' : `Работа проверена: ${item.score} из ${item.maxScore}.`, tone: 'success' });
    },
    onError: (error) => setReviewError(errorMessage(error)),
  });

  function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const data = new FormData(event.currentTarget);
    const studentId = String(data.get('studentId') ?? '');
    const dueAt = String(data.get('dueAt') ?? '');
    const maxScore = Number(data.get('maxScore') ?? 100);
    if (!studentId || !Number.isFinite(new Date(dueAt).getTime())) {
      setFormError('Выберите ученика и срок сдачи.');
      return;
    }
    createMutation.mutate({
      studentId,
      title: String(data.get('title') ?? '').trim(),
      description: String(data.get('description') ?? '').trim(),
      dueAt: localInputToIso(dueAt),
      maxScore,
    });
  }

  function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewError(null);
    if (!selectedHomework) return;
    const data = new FormData(event.currentTarget);
    reviewMutation.mutate({
      id: selectedHomework.id,
      body: {
        score: Number(data.get('score')),
        feedback: String(data.get('feedback') ?? '').trim(),
        needsRevision: data.get('needsRevision') === 'on',
      },
    });
  }

  function openCreate() {
    setFormError(null);
    setCreateOpen(true);
  }

  const [view, setView] = useState<"board" | "list" | "calendar">("board");
  const reviewCount = items.filter((item) => item.status === 'in_review').length;
  const overdueCount = items.filter((item) => item.status === 'overdue').length;

  function renderTask(item: HomeworkItem) {
            const status = homeworkStatus[item.status];
            return (
              <article className="homework-card" key={item.id}>
                <div className="homework-card-top"><StatusPill tone={status.tone}>{status.label}</StatusPill><span className="homework-points">до {item.maxScore} баллов</span></div>
                <h2>{item.title}</h2>
                <p className="homework-description">{item.description || 'Инструкция не добавлена.'}</p>
                <div className="homework-card-student"><span className="student-mini-avatar avatar-color-2">{item.studentName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('')}</span><strong>{item.studentName}</strong></div>
                <div className="homework-card-footer"><span className={item.isOverdue ? 'due-date due-overdue' : 'due-date'}><Clock3 size={14} />{item.isOverdue ? 'Срок прошёл' : `До ${formatDate(item.dueAt, auth.organization.timezone, { year: undefined })}`}</span>
                  {item.status === 'graded' && item.score !== null && <span className="graded-score">{item.score}/{item.maxScore}</span>}
                </div>
                {item.feedback && <div className="homework-feedback"><MessageSquareText size={14} /><span>{item.feedback}</span></div>}
                <div className="homework-card-actions">
                  {['assigned', 'overdue', 'revision'].includes(item.status) && <Button variant="secondary" size="sm" icon={<Check size={15} />} disabled={submitMutation.isPending} onClick={() => submitMutation.mutate(item.id)}>Получено → в проверку</Button>}
                  {item.status === 'in_review' && <Button size="sm" icon={<FileCheck2 size={15} />} onClick={() => { setSelectedHomework(item); setReviewError(null); }}>Проверить</Button>}
                  {item.status === 'graded' && <span className="review-complete"><Check size={15} /> Проверено</span>}
                  {item.status === 'revision' && <span className="revision-note"><RotateCcw size={14} /> Ожидает доработки</span>}
                </div>
              </article>
            );
  }

  return (
    <div className="feature-page">
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <PageHeader
        eyebrow="Learn · Работа с заданиями"
        title="Домашние задания"
        description="Назначайте задания, отмечайте полученные работы и оставляйте оценку с обратной связью."
        action={<div className="feature-mascot-action"><Mascot/><Button icon={<Plus size={17} />} onClick={openCreate}>Назначить задание</Button></div>}
      />

      <div className="homework-summary-grid">
        <div className="homework-summary-card"><span className="homework-summary-icon summary-blue"><BookOpenCheck size={18} /></span><span><strong>{items.length}</strong><small>всего заданий</small></span></div>
        <div className="homework-summary-card"><span className="homework-summary-icon summary-amber"><MessageSquareText size={18} /></span><span><strong>{reviewCount}</strong><small>на проверке</small></span></div>
        <div className="homework-summary-card"><span className="homework-summary-icon summary-red"><Clock3 size={18} /></span><span><strong>{overdueCount}</strong><small>просрочено</small></span></div>
        <div className="homework-summary-hint"><CircleAlert size={15} /><span>Сейчас отметку о сдаче вручную вносит преподаватель. Кабинет ученика и прикрепление ответа — следующий срез.</span></div>
      </div>

      <div className="homework-layout-controls"><div className="segmented" aria-label="Вид заданий">{([['board','Доска'],['list','Список'],['calendar','По срокам']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</div>
      <div className="homework-filter-row" role="tablist" aria-label="Фильтр заданий">
        {([
          ['all', 'Все задания'],
          ['in_review', 'На проверке'],
          ['assigned', 'Назначены'],
          ['graded', 'Проверены'],
          ['overdue', 'Просрочены'],
        ] as const).map(([value, label]) => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}{value === 'in_review' && reviewCount > 0 && <span>{reviewCount}</span>}</button>)}
      </div>

      </div>

      {homeworkQuery.isPending ? <div className="panel-loading"><InlineLoading label="Загружаем задания…" /></div> : homeworkQuery.error ? (
        <div className="page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить задания</strong><span>{errorMessage(homeworkQuery.error)}</span></div><button onClick={() => void homeworkQuery.refetch()}>Повторить</button></div>
      ) : filtered.length === 0 ? (
        <section className="panel homework-empty"><EmptyState icon={<FileCheck2 size={21} />} title={filter === 'all' ? 'Заданий пока нет' : 'В этой категории пусто'} description={filter === 'all' ? 'Назначьте первое задание ученику и зафиксируйте срок.' : 'Измените фильтр или создайте задание.'} action={filter === 'all' ? <Button onClick={openCreate} icon={<Plus size={16} />}>Назначить задание</Button> : undefined} /></section>
      ) : (
        view==='board' ? <div className="task-board">{[
          ['assigned','Назначено',filtered.filter(x=>['assigned','overdue','revision'].includes(x.status))],
          ['review','На проверке',filtered.filter(x=>x.status==='in_review')],
          ['done','Выполнено',filtered.filter(x=>x.status==='graded')],
        ].map(([id,title,value])=>{const cards=value as HomeworkItem[];return <section className={`task-column task-${id}`} key={String(id)}><h2>{String(title)} <span>{cards.length}</span></h2>{cards.length?cards.map(renderTask):<p>Нет заданий</p>}</section>;})}</div> :
        <div className={view==='calendar'?'homework-date-list':'homework-grid'}>{view==='calendar'?[...new Set(filtered.map(x=>formatDate(x.dueAt,auth.organization.timezone)))].map(day=><section key={day}><h2>{day}</h2>{filtered.filter(x=>formatDate(x.dueAt,auth.organization.timezone)===day).map(renderTask)}</section>):filtered.map(renderTask)}</div>

      )}

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); setFormError(null); }} title="Назначить задание" description="Создайте отдельное назначение для ученика. История старых работ не перезаписывается.">
        {studentsQuery.isPending ? <div className="modal-loading"><InlineLoading label="Загружаем учеников…" /></div> : students.length === 0 ? (
          <div className="modal-empty"><EmptyState icon={<BookOpenCheck size={20} />} title="Нет активных учеников" description="Сначала добавьте ученика в базу." action={<CreateLink to="/students">Открыть базу учеников</CreateLink>} /></div>
        ) : (
          <form className="modal-form" onSubmit={submitCreate}>
            <div className="form-grid">
              <label className="field field-full"><span>Ученик <i>*</i></span><select name="studentId" required defaultValue={students[0]!.id}>{students.map((student) => <option value={student.id} key={student.id}>{student.fullName} · {student.subject}</option>)}</select></label>
              <label className="field field-full"><span>Название <i>*</i></span><input name="title" required minLength={2} maxLength={160} placeholder="Например, упражнения на артикли" autoFocus /></label>
              <label className="field"><span>Срок сдачи <i>*</i></span><input name="dueAt" type="datetime-local" required defaultValue={toLocalInputValue(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000))} /></label>
              <label className="field"><span>Максимум баллов</span><input name="maxScore" type="number" min="1" max="100000" step="1" defaultValue="10" required /></label>
              <label className="field field-full"><span>Инструкция</span><textarea name="description" rows={4} maxLength={4000} placeholder="Опишите, что сделать и как отправить работу." /></label>
            </div>
            <FormError message={formError} />
            <div className="modal-actions"><Button variant="secondary" onClick={() => setCreateOpen(false)}>Отмена</Button><Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Сохраняем…' : 'Назначить задание'}</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={!!selectedHomework} onClose={() => { setSelectedHomework(null); setReviewError(null); }} title="Проверка задания" description={selectedHomework ? `${selectedHomework.studentName} · ${selectedHomework.title}` : undefined}>
        {selectedHomework && <form className="modal-form" onSubmit={submitReview}>
          <label className="field"><span>Баллы (из {selectedHomework.maxScore}) <i>*</i></span><input name="score" type="number" required min="0" max={selectedHomework.maxScore} step="1" defaultValue={selectedHomework.maxScore} /></label>
          <label className="field"><span>Обратная связь <i>*</i></span><textarea name="feedback" rows={4} required maxLength={3000} placeholder="Что получилось хорошо и над чем поработать…" autoFocus /></label>
          <label className="checkbox-field"><input type="checkbox" name="needsRevision" /><span>Вернуть на доработку вместо финальной оценки</span></label>
          <FormError message={reviewError} />
          <div className="modal-actions"><Button variant="secondary" onClick={() => setSelectedHomework(null)}>Отмена</Button><Button type="submit" disabled={reviewMutation.isPending}>{reviewMutation.isPending ? 'Сохраняем…' : 'Сохранить проверку'}</Button></div>
        </form>}
      </Modal>
    </div>
  );
}
