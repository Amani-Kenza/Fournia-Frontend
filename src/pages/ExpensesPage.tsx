import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus, Receipt, X } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { ExpenseItem } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

const INITIAL_EXPENSES: ExpenseItem[] = [];

const EXPENSE_CATEGORIES = [
  { code: 'rent', fr: 'Loyer', ar: 'الإيجار' },
  { code: 'electricity', fr: 'Électricité & Gaz', ar: 'الكهرباء والغاز' },
  { code: 'water', fr: 'Eau', ar: 'الماء' },
  { code: 'transport', fr: 'Transport', ar: 'النقل' },
  { code: 'delivery', fr: 'Livraison', ar: 'التوصيل' },
  { code: 'salaries', fr: 'Salaires', ar: 'الرواتب' },
  { code: 'maintenance', fr: 'Maintenance', ar: 'الصيانة' },
];

export const ExpensesPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [expenses, setExpenses] = useState<ExpenseItem[]>(INITIAL_EXPENSES);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listExpenses()
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        setExpenses(
          rows.map((e: any) => ({
            id: String(e.id),
            categoryCode: String(e.category?.code || 'other'),
            categoryLabelFr: String(e.category?.name_fr || 'Autre'),
            categoryLabelAr: String(e.category?.name_ar || 'أخرى'),
            title: String(e.title || ''),
            amountDzd: Number(e.amount_dzd ?? 0),
            paymentMethod: e.payment_method || 'cash',
            expenseDate: String(e.expense_date || '').slice(0, 10),
          }))
        );
      })
      .catch(() => {});
  }, []);

  const [categoryCode, setCategoryCode] = useState('transport');
  const [title, setTitle] = useState('');
  const [amountDzd, setAmountDzd] = useState<number>(0);
  const [expenseDate, setExpenseDate] = useState('2026-12-11');

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'المصاريف التشغيلية',
            subtitle: 'تتبع مصاريف الإيجار، الكهرباء، النقل، الرواتب والصيانة.',
            addBtn: 'إضافة مصروف',
            totalLabel: 'إجمالي المصاريف المسجلة',
            colDate: 'التاريخ',
            colTitle: 'البيان',
            colCategory: 'الفئة',
            colAmount: 'المبلغ',
            modalTitle: 'تسجيل مصروف جديد',
            labelTitle: 'البيان',
            labelCat: 'الفئة',
            labelAmount: 'المبلغ (د.ج)',
            labelDate: 'التاريخ',
            save: 'حفظ',
            cancel: 'إلغاء',
          }
        : {
            home: 'Accueil',
            title: 'Dépenses d’exploitation',
            subtitle: 'Suivi du loyer, électricité, transport, livraison, salaires et maintenance.',
            addBtn: 'Nouvelle dépense',
            totalLabel: 'Total des dépenses enregistrées',
            colDate: 'Date',
            colTitle: 'Libellé',
            colCategory: 'Catégorie',
            colAmount: 'Montant',
            modalTitle: 'Enregistrer une dépense',
            labelTitle: 'Libellé',
            labelCat: 'Catégorie',
            labelAmount: 'Montant (DZD)',
            labelDate: 'Date',
            save: 'Enregistrer',
            cancel: 'Annuler',
          },
    [locale]
  );

  const totalDzd = useMemo(() => expenses.reduce((sum, e) => sum + e.amountDzd, 0), [expenses]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amountDzd <= 0) return;
    const cat = EXPENSE_CATEGORIES.find((c) => c.code === categoryCode) ?? EXPENSE_CATEGORIES[0];
    let createdId = `exp-${Date.now()}`;
    if (getAuthToken()) {
      const cats: any[] = await api.listExpenseCategories().catch(() => []);
      const matched = cats.find((c: any) => c.code === cat.code) || cats[0];
      if (matched?.id) {
        const created: any = await api
          .createExpense({
            expense_category_id: matched.id,
            title: title.trim(),
            amount_dzd: amountDzd,
            payment_method: 'cash',
            expense_date: expenseDate,
          })
          .catch(() => null);
        if (created?.id) createdId = String(created.id);
      }
    }
    setExpenses((prev) => [
      {
        id: createdId,
        categoryCode: cat.code,
        categoryLabelFr: cat.fr,
        categoryLabelAr: cat.ar,
        title: title.trim(),
        amountDzd,
        paymentMethod: 'cash',
        expenseDate,
      },
      ...prev,
    ]);
    setTitle('');
    setAmountDzd(0);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-on-surface-variant mb-1">
            <span>{copy.home}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            <span className="font-semibold text-primary">{copy.title}</span>
          </nav>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.25px] text-primary">
            {copy.title}
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <CsvToolbar
            onExport={() =>
              downloadCsv(
                'fournia-expenses.csv',
                ['Date', 'Title', 'Category', 'Amount DZD', 'Notes'],
                expenses.map((ex) => [ex.expenseDate, ex.title, ex.categoryLabelFr, ex.amountDzd, ex.notes || ''])
              )
            }
            importHint="Format CSV : Date (YYYY-MM-DD), Title, Amount DZD, Notes"
            onImportRows={async (rows) => {
              const start = rows[0]?.[0]?.toLowerCase().includes('date') ? 1 : 0;
              const added: ExpenseItem[] = [];
              for (let i = start; i < rows.length; i += 1) {
                const cols = rows[i];
                const expTitle = cols[1]?.trim();
                const expAmt = Number(cols[2]);
                if (!expTitle || !(expAmt > 0)) continue;
                const expDateVal = cols[0]?.trim() || new Date().toISOString().slice(0, 10);
                const expNotes = cols[3]?.trim() || '';
                let id = `exp-${Date.now()}-${i}`;
                if (getAuthToken()) {
                  const created: any = await api.createExpense({
                    title: expTitle,
                    amount_dzd: expAmt,
                    expense_date: expDateVal,
                    notes: expNotes || null,
                  });
                  if (created?.id) id = String(created.id);
                }
                added.push({
                  id,
                  categoryCode: 'general',
                  categoryLabelFr: 'Général',
                  categoryLabelAr: 'عام',
                  title: expTitle,
                  amountDzd: expAmt,
                  paymentMethod: 'cash',
                  expenseDate: expDateVal,
                  notes: expNotes || undefined,
                });
              }
              if (added.length > 0) setExpenses((prev) => [...added, ...prev]);
              return added.length;
            }}
          />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.addBtn}</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex items-center justify-between">
        <span className="text-sm font-medium text-on-surface-variant">{copy.totalLabel}</span>
        <span className="font-headline text-xl font-bold text-primary tabular-nums">{formatDzd(totalDzd, locale)}</span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">{copy.colDate}</th>
                <th className="py-3 px-4">{copy.colTitle}</th>
                <th className="py-3 px-4">{copy.colCategory}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-surface-container-low/40">
                  <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant">{exp.expenseDate}</td>
                  <td className="py-3.5 px-4 font-semibold text-on-surface inline-flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-tertiary" />
                    {exp.title}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                    {locale === 'ar' ? exp.categoryLabelAr : exp.categoryLabelFr}
                  </td>
                  <td className="py-3.5 px-4 text-right rtl:text-left font-mono font-bold text-error tabular-nums">
                    -{formatDzd(exp.amountDzd, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.modalTitle}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3">
              <div>
                <label htmlFor="exp-title" className="block text-xs font-semibold mb-1">{copy.labelTitle}</label>
                <input
                  id="exp-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.labelCat}</label>
                <select
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {locale === 'ar' ? c.ar : c.fr}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-amt" className="block text-xs font-semibold mb-1">{copy.labelAmount}</label>
                  <input
                    id="exp-amt"
                    type="number"
                    min={1}
                    required
                    value={amountDzd}
                    onChange={(e) => setAmountDzd(Number(e.target.value))}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{copy.labelDate}</label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  {copy.cancel}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
                  {copy.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
