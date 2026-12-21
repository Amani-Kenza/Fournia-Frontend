import React, { useEffect, useMemo, useState } from 'react';
import { Ban, ChevronRight, Printer, RotateCcw, Search, X } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { ReturnCondition, SaleRecord } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

const INITIAL_SALES: SaleRecord[] = [];

interface SalesPageProps {
  sales?: SaleRecord[];
  onSalesChange?: (sales: SaleRecord[]) => void;
}

export const SalesPage: React.FC<SalesPageProps> = ({ sales: controlledSales, onSalesChange }) => {
  const { locale, isRtl } = useI18n();
  const [internalSales, setInternalSales] = useState<SaleRecord[]>(INITIAL_SALES);
  const sales = controlledSales ?? internalSales;

  useEffect(() => {
    if (controlledSales || !getAuthToken()) return;
    api
      .listSales()
      .then((rows) => {
        if (!Array.isArray(rows)) return;
        const mapped: SaleRecord[] = rows.map((s: any) => ({
          id: String(s.id),
          invoiceNumber: String(s.invoice_number || ''),
          customerName: String(s.customer_name || 'Client comptoir'),
          priceLevel: s.price_level === 'wholesale' ? 'wholesale' : 'retail',
          status: s.status === 'cancelled' ? 'cancelled' : 'completed',
          paymentStatus: s.payment_status || 'paid',
          subtotalDzd: Number(s.subtotal_dzd ?? 0),
          discountDzd: Number(s.discount_dzd ?? 0),
          totalDzd: Number(s.total_dzd ?? 0),
          paidDzd: Number(s.paid_dzd ?? 0),
          balanceDueDzd: Number(s.balance_due_dzd ?? 0),
          payments: Array.isArray(s.payments)
            ? s.payments.map((p: any) => ({ method: p.method || 'cash', amountDzd: Number(p.amount_dzd ?? 0) }))
            : [],
          items: Array.isArray(s.items)
            ? s.items.map((it: any) => ({
                id: String(it.id),
                productId: String(it.product_id || ''),
                sku: String(it.product?.sku || (it.custom_name ? 'LIBRE' : '')),
                nameFr: String(it.product?.name_fr || it.custom_name || ''),
                nameAr: String(it.product?.name_ar || it.custom_name || ''),
                unitLabel: String(it.unit?.code || 'pcs'),
                quantity: Number(it.quantity_entered ?? it.quantity_base ?? 1),
                unitPriceDzd: Number(it.unit_price_dzd ?? 0),
                discountDzd: Number(it.discount_dzd ?? 0),
                lineTotalDzd: Number(it.line_total_dzd ?? 0),
              }))
            : [],
          cancellationReason: s.cancellation_reason || undefined,
          createdAt: String(s.created_at || '').slice(0, 16).replace('T', ' '),
        }));
        setInternalSales(mapped);
      })
      .catch(() => {});
  }, [controlledSales]);

  const updateSales = (updater: (prev: SaleRecord[]) => SaleRecord[]) => {
    const next = updater(sales);
    if (onSalesChange) {
      onSalesChange(next);
    } else {
      setInternalSales(next);
    }
  };

  const [search, setSearch] = useState('');
  const [reprintSale, setReprintSale] = useState<SaleRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SaleRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [returnTarget, setReturnTarget] = useState<SaleRecord | null>(null);
  const [returnQty, setReturnQty] = useState<number>(1);
  const [returnCondition, setReturnCondition] = useState<ReturnCondition>('resalable');
  const [returnReason, setReturnReason] = useState('');
  const [returnSuccess, setReturnSuccess] = useState<string | null>(null);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'المبيعات والمرتجعات',
            subtitle: 'سجل الفواتير، إعادة طباعة الوصولات، الإلغاء المبرر، وإدارة المرتجعات.',
            searchPlaceholder: 'البحث برقم الفاتورة أو اسم العميل...',
            colInvoice: 'الفاتورة',
            colCustomer: 'العميل',
            colTotal: 'الإجمالي',
            colPaidDue: 'المدفوع / المتبقي',
            colStatus: 'الحالة',
            colActions: 'إجراءات',
            completed: 'مكتملة',
            cancelled: 'ملغاة',
            paid: 'مدفوعة',
            partial: 'دفع جزئي',
            unpaid: 'غير مدفوعة',
            reprint: 'إعادة الطباعة',
            processReturn: 'مرتجع',
            cancelSale: 'إلغاء الفاتورة',
            reason: 'السبب',
            condition: 'حالة المنتج المرتجع',
            resalable: 'صالح لإعادة البيع (إرجاع للمخزون)',
            damaged: 'تالف (لا يعود للمخزون القابل للبيع)',
            unavailable: 'غير متاح / مفقود',
            confirm: 'تأكيد',
            close: 'إغلاق',
          }
        : {
            home: 'Accueil',
            title: 'Ventes & Retours',
            subtitle: 'Historique des factures, réimpression de tickets, annulations et retours classifiés.',
            searchPlaceholder: 'Rechercher par N° facture ou client...',
            colInvoice: 'Facture',
            colCustomer: 'Client',
            colTotal: 'Total',
            colPaidDue: 'Payé / Reste dû',
            colStatus: 'Statut',
            colActions: 'Actions',
            completed: 'Validée',
            cancelled: 'Annulée',
            paid: 'Payée',
            partial: 'Partiel',
            unpaid: 'Impayée',
            reprint: 'Réimprimer',
            processReturn: 'Retour',
            cancelSale: 'Annuler',
            reason: 'Motif',
            condition: 'État de l’article retourné',
            resalable: 'Revendable (retour en stock)',
            damaged: 'Endommagé (exclu du stock vendable)',
            unavailable: 'Indisponible',
            confirm: 'Confirmer',
            close: 'Fermer',
          },
    [locale]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter(
      (s) => s.invoiceNumber.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q)
    );
  }, [sales, search]);

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget || !cancelReason.trim()) return;
    if (getAuthToken()) {
      await api.cancelSale(cancelTarget.id, cancelReason.trim()).catch(() => {});
    }
    updateSales((prev) =>
      prev.map((s) =>
        s.id === cancelTarget.id ? { ...s, status: 'cancelled', cancellationReason: cancelReason.trim() } : s
      )
    );
    setCancelTarget(null);
    setCancelReason('');
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    if (getAuthToken() && returnTarget.items.length > 0) {
      await api
        .processSaleReturn(returnTarget.id, {
          reason: returnReason.trim() || undefined,
          items: [
            {
              sale_item_id: returnTarget.items[0].id,
              quantity_base: returnQty,
              condition: returnCondition,
            },
          ],
        })
        .catch(() => {});
    }
    setReturnSuccess(
      locale === 'ar'
        ? `تم تسجيل مرتجع (${returnCondition}) للفاتورة ${returnTarget.invoiceNumber}.`
        : `Retour enregistré (${returnCondition}) pour ${returnTarget.invoiceNumber}.`
    );
    setReturnTarget(null);
    setReturnReason('');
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

        <CsvToolbar
          onExport={() =>
            downloadCsv(
              'fournia-sales.csv',
              ['Invoice', 'Date', 'Customer', 'Price Level', 'Status', 'Payment Status', 'Total DZD', 'Paid DZD', 'Balance Due DZD'],
              sales.map((s) => [
                s.invoiceNumber,
                s.createdAt,
                s.customerName,
                s.priceLevel,
                s.status,
                s.paymentStatus,
                s.totalDzd,
                s.paidDzd,
                s.balanceDueDzd,
              ])
            )
          }
        />
      </div>

      {returnSuccess && (
        <div className="rounded-lg bg-success-container text-on-success-container px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
          <span>{returnSuccess}</span>
          <button type="button" onClick={() => setReturnSuccess(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
        <div className="p-4 border-b border-outline-variant">
          <div className="relative max-w-md">
            <Search className={`w-4 h-4 text-on-surface-variant absolute top-1/2 -translate-y-1/2 ${isRtl ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className={`w-full rounded-lg border border-outline-variant bg-surface-container-low/50 py-2 text-sm ${
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">{copy.colInvoice}</th>
                <th className="py-3 px-4">{copy.colCustomer}</th>
                <th className="py-3 px-4">{copy.colTotal}</th>
                <th className="py-3 px-4">{copy.colPaidDue}</th>
                <th className="py-3 px-4">{copy.colStatus}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.map((sale) => (
                <tr key={sale.id} className="hover:bg-surface-container-low/40">
                  <td className="py-3 px-4">
                    <p className="font-mono font-bold text-primary">{sale.invoiceNumber}</p>
                    <p className="text-[11px] text-on-surface-variant">{sale.createdAt}</p>
                  </td>
                  <td className="py-3 px-4 font-medium text-on-surface">{sale.customerName}</td>
                  <td className="py-3 px-4 font-mono font-bold tabular-nums">{formatDzd(sale.totalDzd, locale)}</td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums">
                    <span className="text-success font-semibold">{formatDzd(sale.paidDzd, locale)}</span>
                    {sale.balanceDueDzd > 0 && (
                      <span className="block text-warning font-semibold">{formatDzd(sale.balanceDueDzd, locale)}</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          sale.status === 'completed'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {sale.status === 'completed' ? copy.completed : copy.cancelled}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-surface-container-high text-on-surface">
                        {sale.paymentStatus === 'paid'
                          ? copy.paid
                          : sale.paymentStatus === 'partial'
                            ? copy.partial
                            : copy.unpaid}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right rtl:text-left whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReprintSale(sale)}
                        aria-label={`${copy.reprint} ${sale.invoiceNumber}`}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      {sale.status === 'completed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setReturnTarget(sale);
                              setReturnQty(1);
                              setReturnCondition('resalable');
                            }}
                            aria-label={`${copy.processReturn} ${sale.invoiceNumber}`}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCancelTarget(sale)}
                            aria-label={`${copy.cancelSale} ${sale.invoiceNumber}`}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/40"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cancel Sale Modal */}
      {cancelTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-error">{copy.cancelSale} — {cancelTarget.invoiceNumber}</h2>
              <button type="button" onClick={() => setCancelTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmCancel} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.reason}</label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCancelTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  {copy.close}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-error text-on-error text-sm font-semibold">
                  {copy.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {returnTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.processReturn} — {returnTarget.invoiceNumber}</h2>
              <button type="button" onClick={() => setReturnTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmReturn} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.condition}</label>
                <select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value as ReturnCondition)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                >
                  <option value="resalable">{copy.resalable}</option>
                  <option value="damaged">{copy.damaged}</option>
                  <option value="unavailable">{copy.unavailable}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Qté</label>
                <input
                  type="number"
                  min={1}
                  max={returnTarget.items[0]?.quantity ?? 1}
                  value={returnQty}
                  onChange={(e) => setReturnQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.reason}</label>
                <input
                  type="text"
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReturnTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  {copy.close}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
                  {copy.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Reprint Modal */}
      {reprintSale && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant">
              <h2 className="font-display font-bold text-sm text-primary">{reprintSale.invoiceNumber}</h2>
              <button type="button" onClick={() => setReprintSale(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 font-mono text-xs space-y-2">
              <p className="font-bold">{reprintSale.customerName}</p>
              {reprintSale.items.map((i) => (
                <div key={i.id} className="flex justify-between">
                  <span>{i.quantity}x {locale === 'ar' ? i.nameAr : i.nameFr}</span>
                  <span>{formatDzd(i.lineTotalDzd, locale)}</span>
                </div>
              ))}
              <div className="border-t border-dashed border-outline pt-2 flex justify-between font-bold">
                <span>TOTAL</span>
                <span>{formatDzd(reprintSale.totalDzd, locale)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-outline-variant">
              <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold">
                {copy.reprint}
              </button>
              <button type="button" onClick={() => setReprintSale(null)} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold">
                {copy.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
