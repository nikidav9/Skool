import { useEffect, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, CircleAlert, CreditCard, ReceiptText, Wallet } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { FinanceSummary, LedgerEntry, Student } from '../../../../packages/contracts/src/index';
import { api, errorMessage } from '../api';
import { Button, EmptyState, FormError, InlineLoading, Modal, PageHeader, StatusPill, Toast } from '../components/ui';
import { formatDateTime, formatMoney, formatMoneyExact } from '../format';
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
  const visibleStudents = students.filter(student => student.fullName.toLocaleLowerCase('ru').includes(studentSearch.trim().toLocaleLowerCase('ru')) && (balanceFilter === 'all' || (balanceFilter === 'debt' ? student.balanceMinor > 0 : student.balanceMinor <= 0)));
  const maxIncome = Math.max(...(data?.monthlyIncome.map((item) => item.amountMinor) ?? [1]), 1);

  return (
    <div className="feature-page">
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <PageHeader
        eyebrow="CRM · Финансовый журнал"
        title="Финансы"
        description="Фиксируйте начисления и полученные оплаты. Денежные значения хранятся в копейках."
        action={<Button icon={<CreditCard size={17} />} onClick={() => { setFormError(null); setCreateOpen(true); }}>Записать оплату</Button>}
      />

      {financeQuery.isPending ? <div className="panel-loading"><InlineLoading label="Считаем финансовый обзор…" /></div> : financeQuery.error || !data ? (
        <div className="page-error"><CircleAlert size={18} /><div><strong>Не удалось загрузить финансовые данные</strong><span>{errorMessage(financeQuery.error)}</span></div><button onClick={() => void financeQuery.refetch()}>Повторить</button></div>
      ) : <>
        <section className="finance-summary-grid">
          <article className="finance-summary-card finance-summary-primary"><span className="finance-card-top"><span className="finance-summary-icon summary-green"><Wallet size={18} /></span><small>Фактические поступления · этот месяц</small></span><strong>{formatMoney(data.incomeMonthMinor, auth.organization.currency)}</strong><span className="finance-card-foot"><span className="positive-dot" />Записи типа «Оплата» минус возвраты</span></article>
          <article className="finance-summary-card"><span className="finance-card-top"><span className="finance-summary-icon summary-blue"><ReceiptText size={18} /></span><small>Начислено · этот месяц</small></span><strong>{formatMoney(data.chargesMonthMinor, auth.organization.currency)}</strong><span className="finance-card-foot">Завершённые уроки и корректировки</span></article>
          <article className="finance-summary-card"><span className="finance-card-top"><span className="finance-summary-icon summary-amber"><ArrowDownLeft size={18} /></span><small>Открытый баланс учеников</small></span><strong className={data.outstandingMinor > 0 ? 'balance-positive' : ''}>{formatMoney(data.outstandingMinor, auth.organization.currency)}</strong><span className="finance-card-foot">Суммируются только долги, не взаимозачёт</span></article>
          <article className="finance-summary-card"><span className="finance-card-top"><span className="finance-summary-icon summary-violet"><Wallet size={18} /></span><small>Авансы учеников</small></span><strong>{formatMoney(data.creditBalanceMinor, auth.organization.currency)}</strong><span className="finance-card-foot">Кредитный остаток хранится отдельно</span></article>
        </section>

        <section className="panel data-panel finance-students">
          <div className="data-toolbar"><h2>Оплата от учеников</h2><div className="finance-filters"><label className="table-search"><input value={studentSearch} onChange={e=>setStudentSearch(e.target.value)} placeholder="Поиск ученика" aria-label="Поиск оплаты по ученику"/></label><label className="filter-select"><select aria-label="Статус баланса" value={balanceFilter} onChange={e=>setBalanceFilter(e.target.value)}><option value="all">Все статусы</option><option value="debt">Есть долг</option><option value="clear">Без долга</option></select></label></div></div>
          {studentsQuery.isPending ? <InlineLoading/> : studentsQuery.isError ? <p className="finance-filter-empty">Не удалось загрузить балансы.</p> : visibleStudents.length ? <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Ученик</th><th>Цена за занятие</th><th>Долг</th><th>Аванс</th><th>Статус</th></tr></thead><tbody>
          {visibleStudents.map(student=><tr key={student.id}><td><Link className="student-name-link" to={`/students/${student.id}?tab=finance`}>{student.fullName}</Link></td>
          <td>{formatMoney(student.hourlyRateMinor,auth.organization.currency)}</td><td>{formatMoney(Math.max(0,student.balanceMinor),auth.organization.currency)}</td><td>{formatMoney(Math.max(0,-student.balanceMinor),auth.organization.currency)}</td><td><StatusPill tone={student.balanceMinor>0?'red':'green'}>{student.balanceMinor>0?'Долг':student.balanceMinor<0?'Аванс':'Без долга'}</StatusPill></td></tr>)}
          </tbody></table></div>:<p className="finance-filter-empty">Нет учеников по этим фильтрам.</p>}
        </section>

        <div className="finance-content-grid">
          <section className="panel finance-chart-panel">
            <div className="panel-heading"><div><span className="panel-eyebrow">Динамика</span><h2>Поступления по месяцам</h2></div><StatusPill tone="blue">6 месяцев</StatusPill></div>
            <div className="finance-chart-amount">{formatMoney(data.incomeMonthMinor, auth.organization.currency)}<small> в текущем месяце</small></div>
            <div className="bar-chart finance-bar-chart" role="img" aria-label="Фактические поступления за шесть месяцев">
              {data.monthlyIncome.map((item, index) => (
                <div className="bar-chart-column" key={`${item.month}-${index}`}>
                  <div className="bar-chart-value">{item.amountMinor > 0 ? formatMoney(item.amountMinor, auth.organization.currency) : ''}</div>
                  <div className="bar-chart-track"><div className={`bar-chart-fill ${index === data.monthlyIncome.length - 1 ? 'bar-current' : ''}`} style={{ height: `${Math.max(item.amountMinor > 0 ? 6 : 3, item.amountMinor / maxIncome * 100)}%` }} /></div>
                  <span>{item.month}</span>
                </div>
              ))}
            </div>
          </section>
          <aside className="panel finance-note-panel">
            <div className="finance-note-icon"><CircleAlert size={18} /></div>
            <h2>Только учёт, не платёжный сервис</h2>
            <p>Запись оплаты сохраняется в журнале кабинета. Внешний эквайринг, банковские карты, счета и возврат у провайдера не подключены.</p>
            <div className="finance-note-divider" />
            <div className="finance-note-row"><span>Валюта пространства</span><strong>{auth.organization.currency}</strong></div>
            <div className="finance-note-row"><span>Способ оплаты</span><strong>Указывается вручную</strong></div>
          </aside>
        </div>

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
