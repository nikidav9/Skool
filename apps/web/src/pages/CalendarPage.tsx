import { CreateLessonPreview } from './ReferenceRoster';
import { ReferenceLesson } from '../components/ReferenceLesson';
import { Mascot } from '../components/Mascot';
import { CalendarGrid } from './CalendarGrid';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, CircleAlert, Clock3, Plus, UserRound, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type { HomeworkItem, Lesson, Student } from '../../../../packages/contracts/src/index';
import { api, errorMessage, isStaticPreview } from '../api';
import { Button, EmptyState, FormError, InlineLoading, Modal, PageHeader, StatusPill, Toast } from '../components/ui';
import { formatDate, formatMoney, formatTime, localInputToIso, toLocalInputValue } from '../format';
import { CreateLink, type AuthPayload } from './shared';

const lessonStatusText: Record<Lesson['status'], string> = {
  scheduled: 'Запланирован', confirmed: 'Подтверждён', in_progress: 'Идёт', completed: 'Завершён', cancelled: 'Отменён',
  rescheduled: 'Перенесён', no_show_student: 'Ученик не пришёл', no_show_teacher: 'Преподаватель не пришёл',
};

export default function CalendarPage({ auth }: { auth: AuthPayload }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [startValue, setStartValue] = useState(() => toLocalInputValue(new Date(Date.now() + 2 * 60 * 60 * 1000)));
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const [showPast, setShowPast] = useState(false);

  useEffect(() => {
    if (!isStaticPreview && searchParams.get('new') === '1') {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const lessonsQuery = useQuery({ queryKey: ['lessons'], queryFn: () => api<{ items: Lesson[] }>('/lessons?limit=100') });
  const studentsQuery = useQuery({ queryKey: ['students', 'for-lessons'], queryFn: () => api<{ items: Student[] }>('/students?limit=100&status=active') });
  const students = studentsQuery.data?.items ?? [];
  const selectedStudent = students.find((student) => student.id === selectedStudentId);
  const lessonList = lessonsQuery.data?.items ?? [];
  const lessonHomework = useQuery({queryKey:['homework'],queryFn:()=>api<{items:HomeworkItem[]}>('/homework?limit=100'),enabled:!!searchParams.get('lesson')});
  const linkedLesson = lessonList.find(lesson => lesson.id === searchParams.get('lesson'));
  const now = Date.now();
  const visibleLessons = useMemo(() => lessonList.filter((lesson) => {
    const isPast = Date.parse(lesson.endAt) < now || lesson.status === 'completed' || lesson.status === 'cancelled';
    return showPast ? isPast : !isPast;
  }), [lessonList, showPast, now]);

  const createMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Lesson>('/lessons', { method: 'POST', body }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['lessons'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setCreateOpen(false);
      setFormError(null);
      setToast({ message: 'Урок добавлен в расписание.', tone: 'success' });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ lessonId, action }: { lessonId: string; action: 'complete' | 'cancel' }) => api<Lesson>(`/lessons/${lessonId}/${action}`, { method: 'POST', body: {} }),
    onSuccess: async (lesson, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['lessons'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['finance'] }),
        queryClient.invalidateQueries({ queryKey: ['students'] }),
      ]);
      setToast({ message: variables.action === 'complete' ? `Урок «${lesson.title}» завершён; начисление записано один раз.` : 'Урок отменён.', tone: 'success' });
    },
    onError: (error) => setToast({ message: errorMessage(error), tone: 'error' }),
  });

  function openCreate() {
    if(isStaticPreview){setSearchParams({new:'1'});return;}
    setFormError(null);
    setSelectedStudentId(students[0]?.id ?? '');
    setStartValue(toLocalInputValue(new Date(Date.now() + 2 * 60 * 60 * 1000)));
    setCreateOpen(true);
  }

  function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const data = new FormData(event.currentTarget);
    const studentId = String(data.get('studentId') ?? '');
    const startText = String(data.get('startAt') ?? '');
    const durationMinutes = Number(data.get('duration') ?? 60);
    const priceRubles = Number(data.get('price') ?? 0);
    const start = new Date(startText);
    if (!studentId || !Number.isFinite(start.getTime())) {
      setFormError('Выберите ученика и время урока.');
      return;
    }
    if (priceRubles < 0 || !Number.isFinite(priceRubles)) {
      setFormError('Стоимость должна быть неотрицательной.');
      return;
    }
    createMutation.mutate({
      studentId,
      title: String(data.get('title') ?? '').trim(),
      startAt: localInputToIso(startText),
      endAt: new Date(start.getTime() + durationMinutes * 60_000).toISOString(),
      priceMinor: Math.round(priceRubles * 100),
      notes: String(data.get('notes') ?? '').trim(),
    });
  }

  function updateLesson(lesson: Lesson, action: 'complete' | 'cancel') {
    const message = action === 'complete'
      ? `Завершить «${lesson.title}»? Будет создано начисление на ${formatMoney(lesson.priceMinor, auth.organization.currency)}.`
      : `Отменить «${lesson.title}»? Начисление не будет создано.`;
    if (window.confirm(message)) statusMutation.mutate({ lessonId: lesson.id, action });
  }

  const lessonGroups = useMemo(() => {
    const groups = new Map<string, Lesson[]>();
    for (const lesson of visibleLessons) {
      const key = formatDate(lesson.startAt, auth.organization.timezone, { weekday: 'long', day: 'numeric', month: 'long' });
      groups.set(key, [...(groups.get(key) ?? []), lesson]);
    }
    return Array.from(groups.entries());
  }, [visibleLessons, auth.organization.timezone]);

  if (linkedLesson&&!createOpen) return <>{toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}<ReferenceLesson key={linkedLesson.id} lesson={linkedLesson} zone={auth.organization.timezone} currency={auth.organization.currency} homework={lessonHomework.data?.items??[]} isDemo={isStaticPreview} status={linkedLesson.status} label={lessonStatusText[linkedLesson.status]} back={()=>{const next=new URLSearchParams(searchParams);next.delete('lesson');setSearchParams(next);}} controls={!isStaticPreview&&['scheduled','confirmed','in_progress'].includes(linkedLesson.status)?<>{Date.parse(linkedLesson.endAt)<=Date.now()&&<Button onClick={()=>updateLesson(linkedLesson,'complete')}>Завершить урок</Button>}<Button variant="secondary" onClick={()=>updateLesson(linkedLesson,'cancel')}>Отменить урок</Button></>:undefined}/></>;

  if(isStaticPreview&&searchParams.get('new')==='1')return <CreateLessonPreview students={students}/>;
  return (
    <div className="feature-page">
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <PageHeader
        title="Расписание"
        description={isStaticPreview?"План занятий, занятость и свободные окна":"Планируйте уроки в часовом поясе рабочего пространства и избегайте пересечений."}
        action={<div className="feature-mascot-action"><Mascot/><Button icon={<Plus size={17} />} onClick={openCreate}>Добавить занятие</Button></div>}
      />

      <CalendarGrid onAdd={openCreate} lessons={lessonList} zone={auth.organization.timezone} onLesson={id => {const next = new URLSearchParams(searchParams); next.set('lesson',id);setSearchParams(next);window.scrollTo(0,0);}} list={<>
      <div className="schedule-toolbar">
        <div className="schedule-tabs" role="tablist" aria-label="Период расписания">
          <button className={!showPast ? 'active' : ''} onClick={() => setShowPast(false)}>Предстоящие</button>
          <button className={showPast ? 'active' : ''} onClick={() => setShowPast(true)}>Прошедшие</button>
        </div>
        <div className="schedule-timezone"><Clock3 size={15} /> {auth.organization.timezone}</div>
      </div>

      {lessonsQuery.isPending ? <div className="panel-loading"><InlineLoading label="Загружаем расписание…" /></div> : lessonsQuery.error ? (
        <div className="page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить расписание</strong><span>{errorMessage(lessonsQuery.error)}</span></div><button onClick={() => void lessonsQuery.refetch()}>Повторить</button></div>
      ) : lessonGroups.length === 0 ? (
        <section className="panel schedule-empty-panel"><EmptyState icon={<CalendarDays size={21} />} title={showPast ? 'Завершённых уроков пока нет' : 'Расписание свободно'} description={showPast ? 'После завершения уроки появятся в этом списке.' : 'Запланируйте занятие. Перед сохранением система проверит пересечения.'} action={!showPast ? <Button onClick={openCreate} icon={<Plus size={16} />}>Запланировать урок</Button> : undefined} /></section>
      ) : (
        <div className="schedule-day-list">
          {lessonGroups.map(([day, lessons]) => (
            <section className="schedule-day-group" key={day}>
              <div className="schedule-day-heading"><span className="day-marker" /><h2>{day}</h2><span>{lessons.length} {lessons.length === 1 ? 'урок' : lessons.length < 5 ? 'урока' : 'уроков'}</span></div>
              {lessons.map((lesson) => (
                <article className={`lesson-card ${lesson.status === 'cancelled' ? 'lesson-card-muted' : ''}`} key={lesson.id}>
                  <div className="lesson-card-time"><strong>{formatTime(lesson.startAt, auth.organization.timezone)}</strong><span>{formatTime(lesson.endAt, auth.organization.timezone)}</span></div>
                  <div className="lesson-card-accent" />
                  <div className="lesson-card-main">
                    <div className="lesson-card-title-row"><h3>{lesson.title}</h3><StatusPill tone={lesson.status === 'completed' ? 'green' : lesson.status === 'cancelled' ? 'neutral' : 'blue'}>{lessonStatusText[lesson.status]}</StatusPill></div>
                    <div className="lesson-card-details"><span><UserRound size={14} />{lesson.studentName}</span><span><Clock3 size={14} />{Math.round((Date.parse(lesson.endAt) - Date.parse(lesson.startAt)) / 60_000)} мин</span><span>{formatMoney(lesson.priceMinor, auth.organization.currency)}</span></div>
                  </div>
                  <div className="lesson-card-actions">
                    {['scheduled', 'confirmed', 'in_progress'].includes(lesson.status) && <>
                      {Date.parse(lesson.endAt) <= Date.now()
                        ? <button className="icon-button lesson-complete" onClick={() => updateLesson(lesson, 'complete')} disabled={statusMutation.isPending} aria-label={`Завершить: ${lesson.title}`} title="Завершить урок"><Check size={17} /></button>
                        : <span className="lesson-not-finished" title="Завершение доступно после запланированного времени">после урока</span>}
                      <button className="icon-button lesson-cancel" onClick={() => updateLesson(lesson, 'cancel')} disabled={statusMutation.isPending} aria-label={`Отменить: ${lesson.title}`} title="Отменить урок"><X size={17} /></button>
                    </>}
                  </div>
                </article>
              ))}
            </section>
          ))}
        </div>
      )}

      <div className="schedule-note"><CircleAlert size={15} /><span>При создании занятия проверяются пересечения. Перетаскивание и повторяющиеся занятия пока не подключены.</span></div>

      </>} />

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); setFormError(null); }} title="Запланировать урок" description="Время сохраняется как UTC, отображение учитывает часовой пояс кабинета.">
        {studentsQuery.isPending ? <div className="modal-loading"><InlineLoading label="Загружаем учеников…" /></div> : students.length === 0 ? (
          <div className="modal-empty"><EmptyState icon={<UserRound size={20} />} title="Нет активных учеников" description="Сначала добавьте ученика или верните архивную карточку в активную базу." action={<CreateLink to="/students">Открыть базу учеников</CreateLink>} /></div>
        ) : (
          <form className="modal-form" onSubmit={submitCreate}>
            <div className="form-grid">
              <label className="field field-full"><span>Ученик <i>*</i></span><select name="studentId" value={selectedStudentId || students[0]?.id} onChange={(event) => setSelectedStudentId(event.target.value)} required>
                {students.map((student) => <option value={student.id} key={student.id}>{student.fullName} · {student.subject}</option>)}
              </select></label>
              <label className="field field-full"><span>Тема урока <i>*</i></span><input name="title" required minLength={2} maxLength={160} placeholder="Например, дроби и проценты" /></label>
              <label className="field"><span>Дата и время начала <i>*</i></span><input name="startAt" type="datetime-local" required value={startValue} onChange={(event) => setStartValue(event.target.value)} /></label>
              <label className="field"><span>Длительность</span><select name="duration" defaultValue="60"><option value="30">30 минут</option><option value="45">45 минут</option><option value="60">60 минут</option><option value="90">90 минут</option><option value="120">2 часа</option></select></label>
              <label className="field"><span>Стоимость, ₽</span><input name="price" type="number" min="0" step="50" defaultValue={selectedStudent ? selectedStudent.hourlyRateMinor / 100 : students[0]!.hourlyRateMinor / 100} key={selectedStudentId} /></label>
              <label className="field field-full"><span>Заметка</span><textarea name="notes" rows={2} maxLength={2000} placeholder="План, материалы или ссылка на видеовстречу" /></label>
            </div>
            <FormError message={formError} />
            <div className="modal-hint"><CircleAlert size={15} /> При совпадении с другим занятием сервер не сохранит новый урок.</div>
            <div className="modal-actions"><Button variant="secondary" onClick={() => setCreateOpen(false)}>Отмена</Button><Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Проверяем время…' : 'Добавить в расписание'}</Button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
