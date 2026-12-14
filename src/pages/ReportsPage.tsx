import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, ChevronRight, Download, Printer } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';

type ReportKey =
  | 'sales'
  | 'product_performance'
  | 'gross_profit'
  | 'inventory_valuation'
  | 'stock_alerts'
  | 'purchases'
  | 'customer_balances'
  | 'supplier_balances'
  | 'expenses'
  | 'cash_register';

const REPORT_DEFS: Array<{ key: ReportKey; fr: string; ar: string }> = [
  { key: 'sales', fr: 'Ventes journalières / mensuelles', ar: 'المبيعات اليومية / الشهرية' },
  { key: 'product_performance', fr: 'Performance produits', ar: 'أداء المنتجات' },
  { key: 'gross_profit', fr: 'Marge brute (COGS)', ar: 'الربح الإجمالي (COGS)' },
  { key: 'inventory_valuation', fr: 'Valorisation stock (CMP)', ar: 'تقييم المخزون (WAC)' },
  { key: 'stock_alerts', fr: 'Alertes stock & péremption', ar: 'تنبيهات المخزون والصلاحية' },
  { key: 'purchases', fr: 'Achats & Réceptions', ar: 'المشتريات والاستلام' },
  { key: 'customer_balances', fr: 'Soldes clients', ar: 'أرصدة العملاء' },
  { key: 'supplier_balances', fr: 'Soldes fournisseurs', ar: 'أرصدة الموردين' },
  { key: 'expenses', fr: 'Dépenses', ar: 'المصاريف' },
  { key: 'cash_register', fr: 'Sessions de caisse', ar: 'جلسات الصندوق' },
];

export const ReportsPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'last_7_days' | 'this_month' | 'custom'>('this_month');
  const [activeReport, setActiveReport] = useState<ReportKey>('sales');
  const [reportRows, setReportRows] = useState<Array<{ label: string; metric: string; amountDzd: number }>>([]);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .getReport(activeReport, period)
      .then((res: any) => {
        if (activeReport === 'gross_profit' && res && typeof res === 'object' && !Array.isArray(res)) {
          const rev = Number(res.revenue_dzd ?? 0);
          const cogs = Number(res.cogs_dzd ?? 0);
          setReportRows([
            { label: 'Chiffre d’affaires', metric: 'Ventes complétées', amountDzd: rev },
            { label: 'Coût des marchandises (COGS)', metric: 'Coût pondéré', amountDzd: cogs },
            { label: 'Marge brute', metric: 'Net', amountDzd: Math.round((rev - cogs) * 100) / 100 },
          ]);
          return;
        }
        if (!Array.isArray(res)) {
          setReportRows([]);
          return;
        }
        setReportRows(
          res.map((r: any) => ({
            label: String(
              r.invoice_number ||
                r.reference_number ||
                r.product?.name_fr ||
                r.name ||
                r.company_name ||
                r.title ||
                r.opened_at ||
                r.id ||
                '-'
            ),
            metric: String(r.status || r.payment_status || r.qty_base || r.quantity_base || r.category?.name_fr || '-'),
            amountDzd: Number(
              r.total_dzd ?? r.revenue_dzd ?? r.valuation_dzd ?? r.balance_due_dzd ?? r.amount_dzd ?? r.expected_cash_dzd ?? 0
            ),
          }))
        );
      })
      .catch(() => setReportRows([]));
  }, [activeReport, period]);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'التقارير والتحليلات',
            subtitle: '10 تقارير تشغيلية ومالية أساسية مع التصدير CSV وطباعة PDF.',
            exportCsv: 'تصدير CSV',
            printPdf: 'طباعة / PDF',
            today: 'اليوم',
            yesterday: 'أمس',
            last7: 'آخر 7 أيام',
            thisMonth: 'هذا الشهر',
            custom: 'مخصص',
            colLabel: 'البيان',
            colMetric: 'المؤشر',
            colAmount: 'القيمة (د.ج)',
          }
        : {
            home: 'Accueil',
            title: 'Rapports & Analyses',
            subtitle: 'Les 10 rapports clés d’activité avec export CSV et impression PDF.',
            exportCsv: 'Exporter CSV',
            printPdf: 'Imprimer / PDF',
            today: 'Aujourd’hui',
            yesterday: 'Hier',
            last7: '7 derniers jours',
            thisMonth: 'Ce mois',
            custom: 'Personnalisé',
            colLabel: 'Libellé',
            colMetric: 'Indicateur',
            colAmount: 'Montant (DZD)',
          },
    [locale]
  );



  const handleExportCsv = () => {
    const header = ['Report', 'Period', 'Label', 'Metric', 'Amount DZD'];
    const lines = reportRows.map((r) => [
      activeReport,
      period,
      `"${r.label.replace(/"/g, '""')}"`,
      `"${r.metric.replace(/"/g, '""')}"`,
      r.amountDzd,
    ]);
    const csv = [header.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fournia-report-${activeReport}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-primary hover:bg-surface-container-low"
          >
            <Download className="w-4 h-4" />
            <span>{copy.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
          >
            <Printer className="w-4 h-4" />
            <span>{copy.printPdf}</span>
          </button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['today', copy.today],
            ['yesterday', copy.yesterday],
            ['last_7_days', copy.last7],
            ['this_month', copy.thisMonth],
            ['custom', copy.custom],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPeriod(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              period === key
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 10 Reports Grid + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-1.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
          {REPORT_DEFS.map((rep) => (
            <button
              key={rep.key}
              type="button"
              onClick={() => setActiveReport(rep.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left rtl:text-right text-xs font-semibold transition-colors ${
                activeReport === rep.key
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>{locale === 'ar' ? rep.ar : rep.fr}</span>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left rtl:text-right border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <tr>
                  <th className="py-3 px-4">{copy.colLabel}</th>
                  <th className="py-3 px-4">{copy.colMetric}</th>
                  <th className="py-3 px-4 text-right rtl:text-left">{copy.colAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {reportRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4 font-semibold text-on-surface">{row.label}</td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant">{row.metric}</td>
                    <td className="py-3.5 px-4 text-right rtl:text-left font-mono font-bold text-primary tabular-nums">
                      {formatDzd(row.amountDzd, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
