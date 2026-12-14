import React, { useEffect, useState } from 'react';
import { Calendar, ChevronRight } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { NavSection } from '../types';

export const DashboardPage: React.FC<{ onNavigate?: (section: NavSection) => void }> = ({
  onNavigate,
}) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';

  const [salesTodayDzd, setSalesTodayDzd] = useState(0);
  const [salesTodayCount, setSalesTodayCount] = useState(0);
  const [cashOpen, setCashOpen] = useState(false);
  const [cashExpectedDzd, setCashExpectedDzd] = useState(0);
  const [pendingPurchasesCount, setPendingPurchasesCount] = useState(0);
  const [recentSales, setRecentSales] = useState<Array<{ id: string; customer: string; status: string; total: number }>>([]);
  const [watchlist, setWatchlist] = useState<Array<{ name: string; sku: string; left: number; critical: boolean }>>([]);

  useEffect(() => {
    if (!getAuthToken()) return;
    Promise.all([
      api.getReportSummary('today').catch(() => null),
      api.listSales().catch(() => []),
      api.listInventoryAlerts().catch(() => []),
      api.listCashSessions().catch(() => []),
      api.listPurchases().catch(() => []),
    ]).then(([summaryRes, salesRows, alertRows, cashRows, purRows]) => {
      if (summaryRes && typeof summaryRes === 'object') {
        const s: any = summaryRes;
        setSalesTodayDzd(Number(s.sales_total_dzd ?? 0));
        setSalesTodayCount(Number(s.sales_count ?? 0));
      }
      if (Array.isArray(salesRows)) {
        setRecentSales(
          salesRows.slice(0, 6).map((s: any) => ({
            id: String(s.invoice_number || s.id),
            customer: String(s.customer_name || 'Client comptoir'),
            status: String(s.payment_status || s.status || 'paid'),
            total: Number(s.total_dzd ?? 0),
          }))
        );
      }
      if (Array.isArray(alertRows)) {
        setWatchlist(
          alertRows.slice(0, 6).map((a: any) => ({
            name: String(a.product?.name_fr || a.name_fr || ''),
            sku: String(a.product?.sku || a.sku || ''),
            left: Number(a.quantity_base ?? 0),
            critical: Number(a.quantity_base ?? 0) <= 0,
          }))
        );
      }
      if (Array.isArray(cashRows) && cashRows.length > 0) {
        const latest: any = cashRows[0];
        setCashOpen(latest.status === 'open');
        setCashExpectedDzd(Number(latest.expected_cash_dzd ?? 0));
      }
      if (Array.isArray(purRows)) {
        setPendingPurchasesCount(purRows.filter((p: any) => p.status !== 'received').length);
      }
    });
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb + Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant text-[12px]">
            <span>{isAr ? 'الرئيسية' : 'Accueil'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-medium text-on-surface">
              {isAr ? 'لوحة القيادة' : 'Tableau de bord'}
            </span>
          </nav>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-on-surface">
            {isAr ? 'لوحة القيادة' : 'Tableau de bord'}
          </h1>
          <p className="text-[14px] text-on-surface-variant">
            {isAr
              ? 'ملخص يومي للمبيعات، توفر المخزون ونشاط الصندوق.'
              : 'Aperçu quotidien des ventes, de la disponibilité du stock et de la caisse.'}
          </p>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded bg-surface-container-lowest border border-outline-variant text-on-surface px-3.5 py-2 text-[12px] font-medium hover:bg-surface-container-low w-fit cursor-pointer"
        >
          <Calendar className="w-4 h-4 text-on-surface-variant" />
          <span>{isAr ? 'اليوم · 08 ديسمبر 2026' : 'Aujourd’hui · 08 Déc 2026'}</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-on-surface-variant">
              {isAr ? 'مبيعات اليوم' : 'Ventes du jour'}
            </span>
            <span className="text-[11px] font-semibold rounded-full bg-surface-container-high text-on-surface-variant px-2 py-0.5 tabular-nums">
              0%
            </span>
          </div>
          <p className="font-headline text-[22px] font-semibold text-on-surface tabular-nums">
            {formatDzd(salesTodayDzd, locale)}
          </p>
          <p className="text-[12px] text-on-surface-variant">
            {isAr ? `${salesTodayCount} طلبيات` : `${salesTodayCount} commandes`}
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-on-surface-variant">
              {isAr ? 'الصندوق' : 'Caisse enregistreuse'}
            </span>
            <span className="text-[11px] font-semibold rounded-full bg-surface-container-high text-on-surface-variant px-2 py-0.5">
              {cashOpen ? (isAr ? 'مفتوح' : 'Ouverte') : (isAr ? 'مغلق' : 'Fermée')}
            </span>
          </div>
          <p className="font-headline text-[22px] font-semibold text-on-surface tabular-nums">
            {formatDzd(cashExpectedDzd, locale)}
          </p>
          <p className="text-[12px] text-on-surface-variant">
            {isAr ? 'الدرج #1' : 'Tiroir #1'}
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-on-surface-variant">
              {isAr ? 'منتجات قريبة النفاد' : 'Stock faible'}
            </span>
            <span className="text-[11px] font-semibold rounded-full bg-warning-container text-on-warning-container px-2 py-0.5">
              {isAr ? 'إعادة طلب' : 'À commander'}
            </span>
          </div>
          <p className="font-headline text-[22px] font-semibold text-on-surface tabular-nums">
            {watchlist.length} SKUs
          </p>
          <p className="text-[12px] text-on-surface-variant">
            {watchlist.length > 0 ? (isAr ? 'تنبيهات نشطة' : 'Alertes actives') : (isAr ? 'لا توجد تنبيهات' : 'Aucune alerte')}
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-on-surface-variant">
              {isAr ? 'طلبيات الموردين المعلقة' : 'Commandes fournisseurs'}
            </span>
            <span className="text-[11px] font-semibold rounded-full bg-secondary-container text-on-secondary-container px-2 py-0.5">
              {isAr ? 'في الطريق' : 'En transit'}
            </span>
          </div>
          <p className="font-headline text-[22px] font-semibold text-on-surface tabular-nums">
            {isAr ? `${pendingPurchasesCount} طلبيات` : `${pendingPurchasesCount} bon`}
          </p>
          <p className="text-[12px] text-on-surface-variant">
            {isAr ? 'لا توجد طلبيات معلقة' : 'Aucune réception en attente'}
          </p>
        </article>
      </section>

      {/* Workspace Modules Grid */}
      <section aria-label="Workspace modules" className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
        {/* Recent Sales Table */}
        <div className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-md p-5 flex flex-col gap-4">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                {isAr ? 'أحدث مبيعات التجزئة والجملة' : 'Ventes récentes comptoir & gros'}
              </h2>
              <p className="text-[12px] text-on-surface-variant">
                {isAr ? 'تحديث مباشر من متجر الجزائر الرئيسي' : 'Flux en direct — Boutique Principale Alger'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('sales')}
              className="text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {isAr ? 'عرض الكل' : 'Voir tout'}
            </button>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead className="bg-surface-container-low border-y border-outline-variant">
                <tr>
                  <th scope="col" className="py-2.5 px-3 text-[11px] font-semibold uppercase text-on-surface-variant">
                    {isAr ? 'الطلب' : 'Commande'}
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-[11px] font-semibold uppercase text-on-surface-variant">
                    {isAr ? 'الزبون' : 'Client'}
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-[11px] font-semibold uppercase text-on-surface-variant">
                    {isAr ? 'الحالة' : 'Statut'}
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-end text-[11px] font-semibold uppercase text-on-surface-variant">
                    {isAr ? 'المجموع' : 'Total'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-3 font-mono text-[13px] font-medium text-on-surface">
                      {sale.id}
                    </td>
                    <td className="py-3 px-3 text-[14px] text-on-surface">{sale.customer}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-semibold rounded-full px-2.5 py-0.5 ${
                          sale.status === 'paid'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-secondary-container text-on-secondary-container'
                        }`}
                      >
                        {sale.status === 'paid'
                          ? isAr
                            ? 'مدفوع'
                            : 'Payée'
                          : isAr
                            ? 'جزئي'
                            : 'Partiel'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-end text-[14px] text-on-surface tabular-nums">
                      {formatDzd(sale.total, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reorder Watchlist */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 flex flex-col gap-4">
          <header className="flex items-center justify-between">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              {isAr ? 'قائمة مراقبة المخزون' : 'À réapprovisionner'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate?.('inventory')}
              className="text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {isAr ? 'المخزون' : 'Inventaire'}
            </button>
          </header>

          <div className="flex flex-col divide-y divide-outline-variant">
            {watchlist.map((item) => (
              <div key={item.sku} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">{item.name}</p>
                  <p className="font-mono text-[12px] text-on-surface-variant">{item.sku}</p>
                </div>
                <span
                  className={`text-[11px] font-semibold rounded-full px-2.5 py-0.5 tabular-nums shrink-0 ${
                    item.critical
                      ? 'bg-error-container text-on-error-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {isAr ? `متبقي ${item.left}` : `${item.left} restants`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
