import { DemoPortrait } from '../components/ReferenceParts';
import { ReferenceArt } from '../components/ReferenceArt';
import { Mascot } from '../components/Mascot';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpenCheck, CalendarDays, Check, CircleCheck, Ellipsis, Layers, List, CircleAlert, FileCheck2, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type { HomeworkItem, Student } from '../../../../packages/contracts/src/index';
import { api, errorMessage, isStaticPreview } from '../api';
import { Button, EmptyState, FormError, InlineLoading, Modal, StatusPill, Toast } from '../components/ui';
import { formatDate, localInputToIso, toLocalInputValue } from '../format';
import { CreateLink, type AuthPayload } from './shared';

const homeworkStatus: Record<HomeworkItem['status'], { label: string; tone: 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'violet' }> = {
  assigned: { label: 'Назначено', tone: 'blue' },
  in_review: { label: 'На проверке', tone: 'amber' },
  graded: { label: 'Проверено', tone: 'green' },
  revision: { label: 'На доработке', tone: 'violet' },
  overdue: { label: 'Просрочено', tone: 'red' },
};

type Filter = 'all' | HomeworkItem['status'];

export default function HomeworkPage({ auth }: { auth: AuthPayload }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState<HomeworkItem | null>(null);
  const [subject,setSubject]=useState('');
  const [studentIdFilter,setStudentIdFilter]=useState('');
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
  const filtered = items.filter(item => (filter==='all'||item.status===filter)&&(!studentIdFilter||item.studentId===studentIdFilter)&&(!subject||students.find(s=>s.id===item.studentId)?.subject===subject));
  const task = items.find(x=>x.id===searchParams.get('task'));
  const openTask = (id:string) => {const next=new URLSearchParams(searchParams);next.set('task',id);setSearchParams(next);};
  const closeTask = () => {const next=new URLSearchParams(searchParams);next.delete('task');setSearchParams(next);};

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

  const [expanded,setExpanded]=useState(false);
  const [view, setView] = useState<"board" | "list" | "calendar">("board");
  const reviewCount = items.filter((item) => item.status === 'in_review').length;

  function renderTask(item: HomeworkItem) {
    const status=homeworkStatus[item.status];
    const index=Math.max(0,students.findIndex(s=>s.id===item.studentId));
    const subjectLabel=students.find(s=>s.id===item.studentId)?.subject;
    return <article className="reference-task-card" key={item.id}>
      {isStaticPreview?<DemoPortrait name={item.studentName} variant={index}/>:<span className="student-mini-avatar">{item.studentName.slice(0,1)}</span>}
      <div className="reference-task-content"><span>{item.studentName}</span><button className="reference-task-title" type="button" onClick={()=>openTask(item.id)}>{item.title}</button>
        {subjectLabel&&<span className="pill subject-pill">{subjectLabel}</span>}
        <div className="reference-task-meta">{item.status==='graded'?<Check size={16}/>:<CalendarDays size={16}/>}<small>{item.status==='graded'?(isStaticPreview?`Проверено ${formatDate(item.dueAt,auth.organization.timezone,isStaticPreview?{month:'long'}:{})}`:'Проверено'):`До ${formatDate(item.dueAt,auth.organization.timezone,isStaticPreview?{month:'long'}:{})}`}</small>
          {item.score!==null?<StatusPill tone="green">{item.score}/{item.maxScore}</StatusPill>:item.status!=='assigned'&&<StatusPill tone={status.tone}>{status.label}</StatusPill>}
        </div>
      </div>
      <button type="button" className="icon-button task-actions-trigger" aria-label={`Открыть: ${item.title}`} onClick={()=>openTask(item.id)}><Ellipsis size={19}/></button>
    </article>;
  }

  return (<div className="feature-page faithful-homework">
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <header className="reference-feature-header"><div><h1>Домашние задания</h1><p>Назначайте задания, отслеживайте выполнение и проверяйте результаты</p></div><div className="task-hero">{isStaticPreview?<ReferenceArt name="homework"/>:<Mascot variant="homework"/>}<span>{isStaticPreview?<>Отличная работа!<br/>У вас <strong>{reviewCount} заданий</strong><br/>на проверке ✨</>:<>На проверке: <strong>{reviewCount}</strong></>}</span></div></header>
      <div className="homework-layout-controls">
        <div className="segmented" aria-label="Вид заданий">{([['board','Доска',Layers],['list','Список',List],['calendar','Календарь',CalendarDays]] as const).map(([id,label,Icon])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setView(id)}><Icon size={16}/>{label}</button>)}</div>
        <select className="reference-select" aria-label="Предмет" value={subject} onChange={e=>setSubject(e.target.value)}><option value="">Все предметы</option>{[...new Set(students.map(s=>s.subject))].map(s=><option key={s}>{s}</option>)}</select>
        <select className="reference-select" aria-label="Ученик" value={studentIdFilter} onChange={e=>setStudentIdFilter(e.target.value)}><option value="">Все ученики</option>{[...new Map(items.map(i=>[i.studentId,i.studentName]))].map(([id,name])=><option value={id} key={id}>{name}</option>)}</select>
        <select className="reference-select" aria-label="Статус задания" value={filter} onChange={e=>setFilter(e.target.value as Filter)}><option value="all">Все статусы</option>{Object.entries(homeworkStatus).map(([value,info])=><option key={value} value={value}>{info.label}</option>)}</select>
        <Button className="task-create-button" icon={<Plus size={17}/>} onClick={openCreate}>Создать задание</Button>
      </div>
      {homeworkQuery.isPending ? <div className="panel-loading"><InlineLoading label="Загружаем задания…" /></div> : homeworkQuery.error ? (
        <div className="page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить задания</strong><span>{errorMessage(homeworkQuery.error)}</span></div><button onClick={() => void homeworkQuery.refetch()}>Повторить</button></div>
      ) : filtered.length === 0 ? (
        <section className="panel homework-empty"><EmptyState icon={<FileCheck2 size={21} />} title={filter === 'all' ? 'Заданий пока нет' : 'В этой категории пусто'} description={filter === 'all' ? 'Назначьте первое задание ученику и зафиксируйте срок.' : 'Измените фильтр или создайте задание.'} action={filter === 'all' ? <Button onClick={openCreate} icon={<Plus size={16} />}>Назначить задание</Button> : undefined} /></section>
      ) : (
        view==='board' ? <div className="task-board">{([
          ['assigned','Назначено',filtered.filter(x=>x.status!=='graded'),Layers],
          ['done','Выполнено',filtered.filter(x=>x.status==='graded'),CircleCheck],
        ] as const).map(([id,title,cards,Icon])=><section className={`task-column task-${id}`} key={id}><h2><Icon size={23}/>{title} <span>{isStaticPreview&&id==="assigned"&&filter==="all"&&!subject&&!studentIdFilter&&!expanded?3:cards.length}</span></h2>{cards.length?(isStaticPreview&&filter==="all"&&!subject&&!studentIdFilter&&!expanded?cards.slice(0,2):cards).map(renderTask):<p>Нет заданий</p>}{isStaticPreview&&filter==="all"&&!subject&&!studentIdFilter&&cards.length>2&&id==="assigned"&&<Button className="photo-homework-summary" variant="secondary" size="sm" onClick={()=>setExpanded(v=>!v)}>{expanded?"Свернуть":"Показать все"}</Button>}</section>)}</div> :
        <div className={view==='calendar'?'homework-date-list':'homework-grid'}>{view==='calendar'?[...new Set([...filtered].sort((a,b)=>a.dueAt.localeCompare(b.dueAt)).map(x=>formatDate(x.dueAt,auth.organization.timezone)))].map(day=><section key={day}><h2>{day}</h2>{filtered.filter(x=>formatDate(x.dueAt,auth.organization.timezone)===day).map(renderTask)}</section>):filtered.map(renderTask)}</div>

      )}

      <Modal open={!!task && !selectedHomework} onClose={closeTask} title={task?.title??'Задание'} description={task?.studentName}>
        {task&&<div className="modal-form"><StatusPill tone={homeworkStatus[task.status].tone}>{homeworkStatus[task.status].label}</StatusPill><p>{task.description||'Инструкция не добавлена.'}</p><p>Срок: {formatDate(task.dueAt,auth.organization.timezone)} · максимум {task.maxScore} баллов</p>{task.score!==null&&<p>Оценка: {task.score}/{task.maxScore}</p>}{task.feedback&&<p>{task.feedback}</p>}
          <div className="modal-actions"><Button variant="secondary" onClick={closeTask}>Закрыть</Button>{task.status==='in_review'&&<Button onClick={()=>{setSelectedHomework(task);setReviewError(null);}}>Проверить</Button>}{['assigned','overdue','revision'].includes(task.status)&&<Button disabled={isStaticPreview||submitMutation.isPending} onClick={()=>submitMutation.mutate(task.id)}>Отметить получение</Button>}</div>
        </div>}
      </Modal>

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
