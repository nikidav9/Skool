import { DemoPortrait, ReferenceIncome } from '../components/ReferenceParts';
import { useEffect, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, CircleAlert, CreditCard, ReceiptText, Wallet, UsersRound, Ellipsis } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { FinanceSummary, LedgerEntry, Lesson, Student } from '../../../../packages/contracts/src/index';
import { api, errorMessage, isStaticPreview } from '../api';
import { Button, EmptyState, FormError, InlineLoading, Modal, PageHeader, StatusPill, Toast } from '../components/ui';
import { formatDateTime, formatMoney, formatMoneyExact } from '../format';
import { photoFinanceRows } from '../staticPreview';
import { CreateLink, type AuthPayload } from './shared';

const entryLabels: Record<LedgerEntry['type'], string> = {
  charge: 'Начисление',
  payment: 'Оплата',
  refund: 'Возврат',
  expense: 'Расход',
};
const methodLabels: Record<NonNullable<LedgerEntry['method']>, string> = {
  cash: 'Наличные',
  bank_transfer: 'Перевод',
  sandbox: 'Sandbox',
};

function EntryIcon({ type }: { type: LedgerEntry['type'] }) {
  if (type === 'payment') return <ArrowDownLeft size={16} />;
  if (type === 'refund' || type === 'expense') return <ArrowUpRight size={16} />;
  return <ReceiptText size={16} />;
}

export default function FinancePage({ auth }: { auth: AuthPayload }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [balanceFilter, setBalanceFilter] = useState('all');
  const [financeStudent,setFinanceStudent]=useState('');
  const [selectedRows,setSelectedRows]=useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const financeQuery = useInfiniteQuery({
    queryKey: ['finance'],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '50' });
      if (pageParam) params.set('cursor', pageParam);
      return api<FinanceSummary>(`/finance/summary?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const studentsQuery = useQuery({ queryKey: ['students', 'for-finance'], queryFn: () => api<{ items: Student[] }>('/students?limit=100') });
  const students = studentsQuery.data?.items ?? [];
  const lessons = useQuery({queryKey:['lessons'],queryFn:()=>api<{items:Lesson[]}>('/lessons?limit=100')});

  const paymentMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<{ entry: LedgerEntry; idempotentReplay: boolean }>('/finance/payments', { method: 'POST', body }),
    onSuccess: async ({ idempotentReplay }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['finance'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['students'] }),
      ]);
      setCreateOpen(false);
      setFormError(null);
      setToast({ message: idempotentReplay ? 'Эта оплата уже была учтена — повторная запись не создана.' : 'Оплата записана в финансовый журнал.', tone: 'success' });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  function submitPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const data = new FormData(event.currentTarget);
    const amountRubles = Number(data.get('amountRubles'));
    if (!Number.isFinite(amountRubles) || amountRubles <= 0) {
      setFormError('Сумма оплаты должна быть больше нуля.');
      return;
    }
    paymentMutation.mutate({
      studentId: String(data.get('studentId') ?? ''),
      amountMinor: Math.round(amountRubles * 100),
      method: String(data.get('method') ?? 'cash'),
      note: String(data.get('note') ?? '').trim(),
      idempotencyKey: crypto.randomUUID(),
    });
  }

  const data = financeQuery.data?.pages[0];
  const entries = financeQuery.data?.pages.flatMap((page) => page.entries) ?? [];
  const visibleStudents = students.filter(student => (!isStaticPreview||photoFinanceRows.some(r=>r.id===student.id))&&(!financeStudent||financeStudent===student.id)&&student.fullName.toLocaleLowerCase('ru').includes(studentSearch.trim().toLocaleLowerCase('ru')) && (balanceFilter === 'all' || (balanceFilter === 'debt' ? student.balanceMinor > 0 : student.balanceMinor <= 0)));


  return (
    <div className={`feature-page ${isStaticPreview?"photo-finance":""}`}>
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <PageHeader
        title={isStaticPreview?"Обзор":"Финансы"}
        description={isStaticPreview?"Главная информация о занятиях, учениках и оплатах":"Оплаты учеников, задолженность и доход по месяцам."}
        action={isStaticPreview?undefined:<Button icon={<CreditCard size={17} />} onClick={() => { setFormError(null); setCreateOpen(true); }}>Записать оплату</Button>}
      />

      {financeQuery.isPending ? <div className="panel-loading"><InlineLoading label="Считаем финансовый обзор…" /></div> : financeQuery.error || !data ? (
        <div className="page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить финансовые данные</strong><span>{errorMessage(financeQuery.error)}</span></div><button onClick={() => void financeQuery.refetch()}>Повторить</button></div>
      ) : <>
        <section className="panel data-panel finance-students">
          <div className="data-toolbar"><h2>{isStaticPreview&&<UsersRound size={23}/>}Оплата от учеников</h2><div className="finance-filters"><label className="table-search"><input value={studentSearch} onChange={e=>setStudentSearch(e.target.value)} placeholder="Поиск ученика" aria-label="Поиск оплаты по ученику"/></label>{isStaticPreview&&<select className="reference-select" aria-label="Фильтр по ученику" value={financeStudent} onChange={e=>setFinanceStudent(e.target.value)}><option value="">Все ученики</option>{students.filter(s=>photoFinanceRows.some(r=>r.id===s.id)).map(s=><option value={s.id} key={s.id}>{s.fullName}</option>)}</select>}<label className="filter-select"><select aria-label="Статус баланса" value={balanceFilter} onChange={e=>setBalanceFilter(e.target.value)}><option value="all">Все статусы</option><option value="debt">Есть долг</option><option value="clear">Без долга</option></select></label></div></div>
          {studentsQuery.isPending ? <InlineLoading/> : studentsQuery.isError ? <p className="finance-filter-empty">Не удалось загрузить балансы.</p> : visibleStudents.length ? <div className="data-table-wrap"><table className="data-table reference-finance-table"><thead><tr>{isStaticPreview&&<th><input type="checkbox" aria-label="Выбрать всех видимых учеников" checked={visibleStudents.every(s=>selectedRows.includes(s.id))} onChange={e=>setSelectedRows(e.target.checked?visibleStudents.map(s=>s.id):[])}/></th>}<th>Ученик</th><th>Цена за занятие</th><th>Занятий{!isStaticPreview&&'*'}</th><th>Оплачено{!isStaticPreview&&'*'}</th><th>Задолженность</th><th>Статус</th>{isStaticPreview&&<th aria-label="Действия"/>}</tr></thead><tbody>
          {visibleStudents.map((student,i)=><tr key={student.id}>{isStaticPreview&&<td><input aria-label={`Выбрать: ${student.fullName}`} type="checkbox" checked={selectedRows.includes(student.id)} onChange={e=>setSelectedRows(rows=>e.target.checked?[...rows,student.id]:rows.filter(id=>id!==student.id))}/></td>}<td><Link className="student-name-link" to={`/students/${student.id}?tab=finance`}>{isStaticPreview&&<DemoPortrait name={student.fullName} variant={i}/>}<span>{student.fullName}</span></Link></td>
          <td><span className="pill rate-pill">{formatMoney(student.hourlyRateMinor,auth.organization.currency)}{isStaticPreview&&"/зан"}</span></td><td>{(isStaticPreview?photoFinanceRows.find(r=>r.id===student.id)?.count:lessons.data?.items.filter(l=>l.studentId===student.id&&l.status==='completed').length)??'—'}</td><td className="reference-paid">{formatMoney(entries.filter(e=>e.type==='payment'&&e.studentId===student.id).reduce((sum,e)=>sum+e.amountMinor,0),auth.organization.currency)}</td><td className={student.balanceMinor>0?'reference-debt':''}>{formatMoney(Math.max(0,student.balanceMinor),auth.organization.currency)}</td><td><StatusPill tone={student.balanceMinor>0?'red':'green'}>{student.balanceMinor>0?'Долг':isStaticPreview?'Оплачено':student.balanceMinor<0?'Аванс':'Без долга'}</StatusPill></td>{isStaticPreview&&<td><Link className="icon-button" aria-label={`Финансы: ${student.fullName}`} to={`/students/${student.id}?tab=finance`}><Ellipsis size={18}/></Link></td>}</tr>)}
          </tbody></table>{!isStaticPreview&&<p className="finance-table-note">* По загруженным занятиям и записям об оплате. Онлайн-платежи не подключены.</p>}</div>:<p className="finance-filter-empty">Нет учеников по этим фильтрам.</p>}
        </section>

        <ReferenceIncome series={data.monthlyIncome} currency={auth.organization.currency} full example={isStaticPreview} />
        <details className="finance-more"><summary>Сводка кабинета</summary>
        <section className="finance-summary-grid">
          <article className="finance-summary-card finance-summary-primary"><span className="finance-card-top"><span className="finance-summary-icon summary-green"><Wallet size={18} /></span><small>Фактические поступления · этот месяц</small></span><strong>{formatMoney(data.incomeMonthMinor, auth.organization.currency)}</strong><span className="finance-card-foot"><span className="positive-dot" />Записи типа «Оплата» минус возвраты</span></article>
          <article className="finance-summary-card"><span className="finance-card-top"><span className="finance-summary-icon summary-blue"><ReceiptText size={18} /></span><small>Начислено · этот месяц</small></span><strong>{formatMoney(data.chargesMonthMinor, auth.organization.currency)}</strong><span className="finance-card-foot">Завершённые уроки и корректировки</span></article>
          <article className="finance-summary-card"><span className="finance-card-top"><span className="finance-summary-icon summary-amber"><ArrowDownLeft size={18} /></span><small>Открытый баланс учеников</small></span><strong className={data.outstandingMinor > 0 ? 'balance-positive' : ''}>{formatMoney(data.outstandingMinor, auth.organization.currency)}</strong><span className="finance-card-foot">Суммируются только долги, не взаимозачёт</span></article>
          <article className="finance-summary-card"><span className="finance-card-top"><span className="finance-summary-icon summary-violet"><Wallet size={18} /></span><small>Авансы учеников</small></span><strong>{formatMoney(data.creditBalanceMinor, auth.organization.currency)}</strong><span className="finance-card-foot">Кредитный остаток хранится отдельно</span></article>
        </section>

        </details>

        <section className="panel data-panel finance-entries-panel">
          <div className="panel-heading finance-entries-heading"><div><span className="panel-eyebrow">История операций</span><h2>Последние записи</h2></div><Button variant="secondary" size="sm" onClick={() => { setFormError(null); setCreateOpen(true); }} icon={<CreditCard size={15} />}>Добавить оплату</Button></div>
          {entries.length === 0 ? (
            <EmptyState icon={<Wallet size={20} />} title="Финансовых записей пока нет" description="Завершите урок — появится начисление. Полученную оплату можно внести вручную." action={<CreateLink to="/calendar">Открыть расписание</CreateLink>} />
          ) : (
            <div className="data-table-wrap">
              <table className="data-table finance-table">
                <thead><tr><th>Операция</th><th>Ученик</th><th>Дата и время</th><th>Способ</th><th className="align-right">Сумма</th></tr></thead>
                <tbody>{entries.map((entry) => (
                  <tr key={entry.id}>
                    <td><div className="entry-type-cell"><span className={`entry-type-icon entry-${entry.type}`}><EntryIcon type={entry.type} /></span><span><strong>{entryLabels[entry.type]}</strong><small>{entry.note || 'Без комментария'}</small></span></div></td>
                    <td><strong className="table-primary-text">{entry.studentName}</strong></td>
                    <td>{formatDateTime(entry.createdAt, auth.organization.timezone)}</td>
                    <td>{entry.method ? <StatusPill tone="neutral">{methodLabels[entry.method]}</StatusPill> : <span className="muted-text">—</span>}</td>
                    <td className={`align-right amount-${entry.type}`}>{entry.type === 'charge' ? '+' : entry.type === 'payment' ? '−' : entry.type === 'refund' ? '+' : '−'}{formatMoneyExact(entry.amountMinor, entry.currency)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {financeQuery.hasNextPage && <div className="table-load-more"><Button variant="secondary" size="sm" disabled={financeQuery.isFetchingNextPage} onClick={() => void financeQuery.fetchNextPage()}>{financeQuery.isFetchingNextPage ? 'Загружаем…' : 'Показать ещё операции'}</Button></div>}
          {!financeQuery.hasNextPage && entries.length > 0 && <div className="finance-pagination-note">Показаны все операции текущей локальной выборки. CSV-экспорт будет добавлен отдельно.</div>}
        </section>
      </>}

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); setFormError(null); }} title="Записать оплату" description="Это запись в журнале учёта. Карта и платёжный провайдер не используются.">
        {studentsQuery.isPending ? <div className="modal-loading"><InlineLoading label="Загружаем учеников…" /></div> : students.length === 0 ? (
          <div className="modal-empty"><EmptyState icon={<Wallet size={20} />} title="Сначала добавьте ученика" description="Оплата всегда привязана к конкретной карточке ученика." action={<CreateLink to="/students">Открыть базу учеников</CreateLink>} /></div>
        ) : (
          <form className="modal-form" onSubmit={submitPayment}>
            <div className="form-grid">
              <label className="field field-full"><span>Ученик <i>*</i></span><select name="studentId" required defaultValue={students[0]!.id}>{students.map((student) => <option value={student.id} key={student.id}>{student.fullName} · {student.subject}</option>)}</select></label>
              <label className="field"><span>Сумма, ₽ <i>*</i></span><input name="amountRubles" type="number" min="0.01" step="0.01" required placeholder="Например, 2500" autoFocus /></label>
              <label className="field"><span>Способ <i>*</i></span><select name="method" defaultValue="cash"><option value="cash">Наличные</option><option value="bank_transfer">Банковский перевод</option><option value="sandbox">Sandbox</option></select></label>
              <label className="field field-full"><span>Комментарий</span><input name="note" maxLength={500} placeholder="Например, оплата за два урока" /></label>
            </div>
            <div className="modal-hint"><CircleAlert size={15} /> У операции есть ключ идемпотентности: случайный повтор запроса не создаст вторую запись.</div>
            <FormError message={formError} />
            <div className="modal-actions"><Button variant="secondary" onClick={() => setCreateOpen(false)}>Отмена</Button><Button type="submit" disabled={paymentMutation.isPending}>{paymentMutation.isPending ? 'Сохраняем…' : 'Сохранить в журнал'}</Button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
