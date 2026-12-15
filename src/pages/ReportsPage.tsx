import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronRight,
  Download,
  Loader2,
  Package,
  Printer,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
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

interface SummaryMetrics {
  salesTotalDzd: number;
  salesCount: number;
  cogsDzd: number;
  grossProfitDzd: number;
  stockValuationDzd: number;
  customerReceivablesDzd: number;
  supplierPayablesDzd: number;
  expensesTotalDzd: number;
}

interface TopProductRow {
  id: string;
  nameFr: string;
  nameAr: string;
  sku: string;
  qtySold: number;
  revenueDzd: number;
  cogsDzd: number;
}

interface DailySalesPoint {
  date: string;
  label: string;
  revenueDzd: number;
  count: number;
}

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

const EMPTY_SUMMARY: SummaryMetrics = {
  salesTotalDzd: 0,
  salesCount: 0,
  cogsDzd: 0,
  grossProfitDzd: 0,
  stockValuationDzd: 0,
  customerReceivablesDzd: 0,
  supplierPayablesDzd: 0,
  expensesTotalDzd: 0,
};

export const ReportsPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'last_7_days' | 'this_month' | 'custom'>('this_month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [activeReport, setActiveReport] = useState<ReportKey>('sales');
  const [topRankBy, setTopRankBy] = useState<'qty' | 'revenue'>('qty');

  const [summary, setSummary] = useState<SummaryMetrics>(EMPTY_SUMMARY);
  const [topProducts, setTopProducts] = useState<TopProductRow[]>([]);
  const [dailySeries, setDailySeries] = useState<DailySalesPoint[]>([]);
  const [reportRows, setReportRows] = useState<Array<{ label: string; metric: string; amountDzd: number }>>([]);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [isLoadingTable, setIsLoadingTable] = useState(false);

  // Fetch overview KPIs, daily sales chart, and top-selling products when period changes
  useEffect(() => {
    if (!getAuthToken()) return;
    if (period === 'custom' && (!customFrom || !customTo)) return;

    setIsLoadingAnalytics(true);
    const fromArg = period === 'custom' ? customFrom : undefined;
    const toArg = period === 'custom' ? customTo : undefined;

    Promise.all([
      api.getReportSummary(period, fromArg, toArg).catch(() => null),
      api.getReport('product_performance', period, fromArg, toArg).catch(() => []),
      api.getReport('sales', period, fromArg, toArg).catch(() => []),
    ])
      .then(([sumRes, prodPerfRes, salesRes]) => {
        if (sumRes && typeof sumRes === 'object') {
          const s = sumRes as any;
          setSummary({
            salesTotalDzd: Number(s.sales_total_dzd ?? 0),
            salesCount: Number(s.sales_count ?? 0),
            cogsDzd: Number(s.cogs_dzd ?? 0),
            grossProfitDzd: Number(s.gross_profit_dzd ?? 0),
            stockValuationDzd: Number(s.stock_valuation_dzd ?? 0),
            customerReceivablesDzd: Number(s.customer_receivables_dzd ?? 0),
            supplierPayablesDzd: Number(s.supplier_payables_dzd ?? 0),
            expensesTotalDzd: Number(s.expenses_total_dzd ?? 0),
          });
        } else {
          setSummary(EMPTY_SUMMARY);
        }

        if (Array.isArray(prodPerfRes)) {
          setTopProducts(
            prodPerfRes.map((r: any, idx: number) => ({
              id: String(r.product?.id || `pp-${idx}`),
              nameFr: String(r.product?.name_fr || r.product?.name || '-'),
              nameAr: String(r.product?.name_ar || r.product?.name_fr || '-'),
              sku: String(r.product?.sku || ''),
              qtySold: Number(r.qty_base ?? 0),
              revenueDzd: Number(r.revenue_dzd ?? 0),
              cogsDzd: Number(r.cogs_dzd ?? 0),
            }))
          );
        } else {
          setTopProducts([]);
        }

        if (Array.isArray(salesRes)) {
          const byDate = new Map<string, { revenue: number; count: number }>();
          salesRes.forEach((sale: any) => {
            const d = String(sale.created_at || '').slice(0, 10);
            if (!d) return;
            const prev = byDate.get(d) ?? { revenue: 0, count: 0 };
            byDate.set(d, {
              revenue: prev.revenue + Number(sale.total_dzd ?? 0),
              count: prev.count + 1,
            });
          });
          const sortedDates = Array.from(byDate.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-14)
            .map(([date, v]) => ({
              date,
              label: date.slice(5),
              revenueDzd: Math.round(v.revenue * 100) / 100,
              count: v.count,
            }));
          setDailySeries(sortedDates);
        } else {
          setDailySeries([]);
        }
      })
      .finally(() => setIsLoadingAnalytics(false));
  }, [period, customFrom, customTo]);

  // Fetch detailed table for the selected report type
  useEffect(() => {
    if (!getAuthToken()) return;
    if (period === 'custom' && (!customFrom || !customTo)) return;

    setIsLoadingTable(true);
    const fromArg = period === 'custom' ? customFrom : undefined;
    const toArg = period === 'custom' ? customTo : undefined;

    api
      .getReport(activeReport, period, fromArg, toArg)
      .then((res: any) => {
        if (activeReport === 'gross_profit' && res && typeof res === 'object' && !Array.isArray(res)) {
          const rev = Number(res.revenue_dzd ?? 0);
          const cogs = Number(res.cogs_dzd ?? 0);
          setReportRows([
            {
              label: locale === 'ar' ? 'إجمالي المبيعات' : 'Chiffre d’affaires',
              metric: locale === 'ar' ? 'مبيعات مكتملة' : 'Ventes complétées',
              amountDzd: rev,
            },
            {
              label: locale === 'ar' ? 'تكلفة البضاعة المباعة (COGS)' : 'Coût des marchandises (COGS)',
              metric: locale === 'ar' ? 'متوسط التكلفة المرجح' : 'Coût pondéré',
              amountDzd: cogs,
            },
            {
              label: locale === 'ar' ? 'الربح الإجمالي' : 'Marge brute',
              metric: rev > 0 ? `${Math.round(((rev - cogs) / rev) * 1000) / 10}%` : '0%',
              amountDzd: Math.round((rev - cogs) * 100) / 100,
            },
          ]);
          return;
        }
        if (!Array.isArray(res)) {
          setReportRows([]);
          return;
        }
        setReportRows(
          res.map((r: any) => {
            const label = String(
              r.invoice_number ||
                r.reference_number ||
                (locale === 'ar' ? r.product?.name_ar || r.product?.name_fr : r.product?.name_fr) ||
                r.name ||
                r.company_name ||
                r.title ||
                r.opened_at ||
                r.id ||
                '-'
            );
            let metric = '-';
            if (activeReport === 'product_performance') {
              metric = `${Number(r.qty_base ?? 0)} ${locale === 'ar' ? 'وحدة مباعة' : 'vendus'}`;
            } else if (activeReport === 'stock_alerts') {
              metric = `${Number(r.quantity_base ?? 0)} / min ${Number(r.product?.min_stock ?? 0)}`;
            } else if (activeReport === 'inventory_valuation') {
              metric = `${Number(r.quantity_base ?? 0)} × ${formatDzd(Number(r.wac_dzd ?? 0), locale)}`;
            } else {
              metric = String(
                r.status || r.payment_status || r.qty_base || r.quantity_base || r.category?.name_fr || '-'
              );
            }
            return {
              label,
              metric,
              amountDzd: Number(
                r.total_dzd ??
                  r.revenue_dzd ??
                  r.valuation_dzd ??
                  r.balance_due_dzd ??
                  r.amount_dzd ??
                  r.expected_cash_dzd ??
                  0
              ),
            };
          })
        );
      })
      .catch(() => setReportRows([]))
      .finally(() => setIsLoadingTable(false));
  }, [activeReport, period, customFrom, customTo, locale]);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'التقارير والتحليلات',
            subtitle: 'لوحة تحليلات المبيعات، المنتجات الأكثر مبيعاً، والتقارير المالية الـ 10.',
            exportCsv: 'تصدير CSV',
            printPdf: 'طباعة / PDF',
            today: 'اليوم',
            yesterday: 'أمس',
            last7: 'آخر 7 أيام',
            thisMonth: 'هذا الشهر',
            custom: 'مخصص',
            from: 'من',
            to: 'إلى',
            kpiRevenue: 'رقم الأعمال',
            kpiSalesCount: 'فاتورة مبيعات',
            kpiProfit: 'الربح الإجمالي',
            kpiMargin: 'هامش الربح',
            kpiExpenses: 'المصاريف التشغيلية',
            kpiNet: 'صافي تقديري',
            kpiStock: 'قيمة المخزون (CMP)',
            kpiReceivables: 'مستحقات العملاء',
            salesTrendTitle: 'تطور المبيعات اليومية',
            salesTrendSub: 'إجمالي المداخيل وعدد الطلبات حسب اليوم',
            topProductsTitle: 'المنتجات الأكثر مبيعاً',
            topProductsSub: 'أفضل 6 منتجات حسب الكمية أو رقم الأعمال',
            byQty: 'حسب الكمية',
            byRevenue: 'حسب المبلغ',
            soldUnit: 'وحدة مباعة',
            noChartData: 'لا توجد مبيعات مسجلة في هذه الفترة.',
            colLabel: 'البيان',
            colMetric: 'المؤشر',
            colAmount: 'القيمة (د.ج)',
            loading: 'جاري التحميل...',
            emptyTable: 'لا توجد بيانات لهذا التقرير في الفترة المحددة.',
          }
        : {
            home: 'Accueil',
            title: 'Rapports & Analyses',
            subtitle: 'Analytique des ventes, produits les plus vendus et les 10 rapports clés avec export CSV/PDF.',
            exportCsv: 'Exporter CSV',
            printPdf: 'Imprimer / PDF',
            today: 'Aujourd’hui',
            yesterday: 'Hier',
            last7: '7 derniers jours',
            thisMonth: 'Ce mois',
            custom: 'Personnalisé',
            from: 'Du',
            to: 'Au',
            kpiRevenue: 'Chiffre d’affaires',
            kpiSalesCount: 'ventes validées',
            kpiProfit: 'Marge brute',
            kpiMargin: 'taux de marge',
            kpiExpenses: 'Dépenses',
            kpiNet: 'résultat net est.',
            kpiStock: 'Valorisation stock',
            kpiReceivables: 'Créances clients',
            salesTrendTitle: 'Évolution des ventes',
            salesTrendSub: 'Revenu journalier (DZD) et volume de tickets',
            topProductsTitle: 'Produits les plus vendus',
            topProductsSub: 'Top 6 articles sur la période sélectionnée',
            byQty: 'Par quantité',
            byRevenue: 'Par CA',
            soldUnit: 'vendus',
            noChartData: 'Aucune vente enregistrée sur cette période.',
            colLabel: 'Libellé',
            colMetric: 'Indicateur',
            colAmount: 'Montant (DZD)',
            loading: 'Chargement...',
            emptyTable: 'Aucune donnée disponible pour ce rapport sur cette période.',
          },
    [locale]
  );

  const sortedTopProducts = useMemo(() => {
    return [...topProducts]
      .sort((a, b) => (topRankBy === 'qty' ? b.qtySold - a.qtySold : b.revenueDzd - a.revenueDzd))
      .slice(0, 6);
  }, [topProducts, topRankBy]);

  const maxTopValue = useMemo(() => {
    if (sortedTopProducts.length === 0) return 1;
    return Math.max(
      1,
      ...sortedTopProducts.map((p) => (topRankBy === 'qty' ? p.qtySold : p.revenueDzd))
    );
  }, [sortedTopProducts, topRankBy]);

  const maxDailyRevenue = useMemo(() => {
    if (dailySeries.length === 0) return 1;
    return Math.max(1, ...dailySeries.map((d) => d.revenueDzd));
  }, [dailySeries]);

  const marginPct =
    summary.salesTotalDzd > 0
      ? Math.round((summary.grossProfitDzd / summary.salesTotalDzd) * 1000) / 10
      : 0;
  const estNet = Math.round((summary.grossProfitDzd - summary.expensesTotalDzd) * 100) / 100;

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
      {/* Header */}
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
      <div className="flex flex-wrap items-center gap-2">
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

        {period === 'custom' && (
          <div className="flex items-center gap-2 ms-2">
            <label className="text-xs text-on-surface-variant flex items-center gap-1.5">
              <span>{copy.from}</span>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-xs"
              />
            </label>
            <label className="text-xs text-on-surface-variant flex items-center gap-1.5">
              <span>{copy.to}</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-xs"
              />
            </label>
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">{copy.kpiRevenue}</span>
            <div className="w-8 h-8 rounded-lg bg-primary-container text-primary flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-headline text-xl font-bold text-on-surface tabular-nums">
            {formatDzd(summary.salesTotalDzd, locale)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant tabular-nums">
            {summary.salesCount} {copy.kpiSalesCount}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">{copy.kpiProfit}</span>
            <div className="w-8 h-8 rounded-lg bg-success-container text-on-success-container flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-headline text-xl font-bold text-on-surface tabular-nums">
            {formatDzd(summary.grossProfitDzd, locale)}
          </p>
          <p className="mt-1 text-xs text-on-success-container font-medium tabular-nums">
            {marginPct}% {copy.kpiMargin}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">{copy.kpiExpenses}</span>
            <div className="w-8 h-8 rounded-lg bg-warning-container text-on-warning-container flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-headline text-xl font-bold text-on-surface tabular-nums">
            {formatDzd(summary.expensesTotalDzd, locale)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant tabular-nums">
            {copy.kpiNet}:{' '}
            <span className={`font-semibold ${estNet >= 0 ? 'text-success' : 'text-error'}`}>
              {formatDzd(estNet, locale)}
            </span>
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">{copy.kpiStock}</span>
            <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-headline text-xl font-bold text-on-surface tabular-nums">
            {formatDzd(summary.stockValuationDzd, locale)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant tabular-nums">
            {copy.kpiReceivables}: {formatDzd(summary.customerReceivablesDzd, locale)}
          </p>
        </div>
      </div>

      {/* Visual Analytics Row: Daily Sales Bar Chart + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Sales Trend Chart */}
        <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)] flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-headline text-base font-bold text-primary">{copy.salesTrendTitle}</h2>
              <p className="text-xs text-on-surface-variant">{copy.salesTrendSub}</p>
            </div>
            {isLoadingAnalytics && <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />}
          </div>

          {dailySeries.length === 0 ? (
            <div className="flex-1 min-h-[200px] flex items-center justify-center text-xs text-on-surface-variant bg-surface-container-low/40 rounded-lg">
              {copy.noChartData}
            </div>
          ) : (
            <div className="flex-1 min-h-[210px] flex items-end gap-2 pt-4 pb-1 px-2 border-b border-outline-variant">
              {dailySeries.map((pt) => {
                const heightPct = Math.max(8, Math.round((pt.revenueDzd / maxDailyRevenue) * 100));
                return (
                  <div key={pt.date} className="flex-1 flex flex-col items-center gap-1.5 group min-w-[26px]">
                    <div className="w-full flex flex-col items-center justify-end h-40">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono font-semibold text-primary whitespace-nowrap mb-1">
                        {formatDzd(pt.revenueDzd, locale)}
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        title={`${pt.date}: ${formatDzd(pt.revenueDzd, locale)} (${pt.count})`}
                        className="w-full max-w-[36px] rounded-t-md bg-primary/85 group-hover:bg-primary transition-all"
                      />
                    </div>
                    <span className="text-[10px] font-mono text-on-surface-variant">{pt.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Selling Products Chart */}
        <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)] flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-headline text-base font-bold text-primary">{copy.topProductsTitle}</h2>
              <p className="text-xs text-on-surface-variant">{copy.topProductsSub}</p>
            </div>
            <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setTopRankBy('qty')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  topRankBy === 'qty' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                {copy.byQty}
              </button>
              <button
                type="button"
                onClick={() => setTopRankBy('revenue')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  topRankBy === 'revenue' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                {copy.byRevenue}
              </button>
            </div>
          </div>

          {sortedTopProducts.length === 0 ? (
            <div className="flex-1 min-h-[200px] flex items-center justify-center text-xs text-on-surface-variant bg-surface-container-low/40 rounded-lg">
              {copy.noChartData}
            </div>
          ) : (
            <div className="space-y-3">
              {sortedTopProducts.map((prod, idx) => {
                const metricVal = topRankBy === 'qty' ? prod.qtySold : prod.revenueDzd;
                const widthPct = Math.max(6, Math.round((metricVal / maxTopValue) * 100));
                return (
                  <div key={prod.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-on-surface truncate">
                        {idx + 1}. {locale === 'ar' ? prod.nameAr : prod.nameFr}
                      </span>
                      <span className="font-mono font-bold text-primary shrink-0 tabular-nums">
                        {topRankBy === 'qty'
                          ? `${prod.qtySold} ${copy.soldUnit}`
                          : formatDzd(prod.revenueDzd, locale)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-secondary transition-all"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                      <span className="font-mono">{prod.sku}</span>
                      <span className="tabular-nums">
                        {topRankBy === 'qty'
                          ? formatDzd(prod.revenueDzd, locale)
                          : `${prod.qtySold} ${copy.soldUnit}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 10 Reports Selector + Detailed Table */}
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
                {isLoadingTable ? (
                  <tr>
                    <td colSpan={3} className="py-10 px-4 text-center text-xs text-on-surface-variant">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {copy.loading}
                      </span>
                    </td>
                  </tr>
                ) : reportRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-10 px-4 text-center text-xs text-on-surface-variant">
                      {copy.emptyTable}
                    </td>
                  </tr>
                ) : (
                  reportRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-surface-container-low/40">
                      <td className="py-3.5 px-4 font-semibold text-on-surface">{row.label}</td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">{row.metric}</td>
                      <td className="py-3.5 px-4 text-right rtl:text-left font-mono font-bold text-primary tabular-nums">
                        {formatDzd(row.amountDzd, locale)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
