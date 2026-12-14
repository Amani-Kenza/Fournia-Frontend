import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, ChevronRight, PackageCheck, Plus, Search, Truck, X } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { PurchaseRecord } from '../types';

const INITIAL_PURCHASES: PurchaseRecord[] = [];

export const PurchasesPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [purchases, setPurchases] = useState<PurchaseRecord[]>(INITIAL_PURCHASES);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listPurchases()
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        setPurchases(
          rows.map((p: any) => ({
            id: String(p.id),
            referenceNumber: String(p.reference_number || ''),
            supplierId: String(p.supplier_id || ''),
            supplierName: String(p.supplier?.company_name || ''),
            status: p.status || 'draft',
            paymentStatus: p.payment_status || 'unpaid',
            totalDzd: Number(p.total_dzd ?? 0),
            paidDzd: Number(p.paid_dzd ?? 0),
            balanceDueDzd: Number(p.balance_due_dzd ?? 0),
            expectedAt: String(p.expected_at || '').slice(0, 10),
            createdAt: String(p.created_at || '').slice(0, 16).replace('T', ' '),
            items: Array.isArray(p.items)
              ? p.items.map((it: any) => ({
                  id: String(it.id),
                  productId: String(it.product_id),
                  nameFr: String(it.product?.name_fr || ''),
                  nameAr: String(it.product?.name_ar || ''),
                  quantityOrdered: Number(it.quantity_ordered ?? 0),
                  quantityReceived: Number(it.quantity_received ?? 0),
                  unitLabel: String(it.unit?.code || 'pcs'),
                  unitCostDzd: Number(it.unit_cost_dzd ?? 0),
                }))
              : [],
          }))
        );
      })
      .catch(() => {});
  }, []);
  const [search, setSearch] = useState('');
  const [receiveTarget, setReceiveTarget] = useState<PurchaseRecord | null>(null);
  const [receiveQty, setReceiveQty] = useState<number>(1);
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const [payTarget, setPayTarget] = useState<PurchaseRecord | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'المشتريات والاستلام (GRN)',
            subtitle: 'فواتير الشراء، الاستلام الجزئي أو الكلي للمخزون، ومدفوعات الموردين.',
            newPurchase: 'طلب شراء جديد',
            searchPlaceholder: 'البحث بالمرجع أو المورد...',
            colRef: 'المرجع',
            colSupplier: 'المورد',
            colStatus: 'حالة الاستلام',
            colTotal: 'الإجمالي',
            colBalance: 'المتبقي للدفع',
            colActions: 'إجراءات',
            draft: 'مسودة',
            partial: 'استلام جزئي',
            received: 'مستلم بالكامل',
            receiveBtn: 'استلام (GRN)',
            payBtn: 'دفع',
            receiveTitle: 'استلام بضاعة (GRN)',
            qtyToReceive: 'الكمية المستلمة',
            batchLabel: 'رقم الدفعة (اختياري)',
            expiryLabel: 'تاريخ الانتهاء (اختياري)',
            payTitle: 'تسجيل دفعة للمورد',
            amountLabel: 'المبلغ المدفوع (د.ج)',
            confirm: 'تأكيد',
            cancel: 'إلغاء',
          }
        : {
            home: 'Accueil',
            title: 'Achats & Réceptions (GRN)',
            subtitle: 'Bons de commande, réceptions partielles/totales en stock et règlements fournisseurs.',
            newPurchase: 'Nouvel achat',
            searchPlaceholder: 'Rechercher par référence ou fournisseur...',
            colRef: 'Référence',
            colSupplier: 'Fournisseur',
            colStatus: 'Statut réception',
            colTotal: 'Total',
            colBalance: 'Reste à payer',
            colActions: 'Actions',
            draft: 'Brouillon',
            partial: 'Partiel',
            received: 'Reçu',
            receiveBtn: 'Réceptionner (GRN)',
            payBtn: 'Payer',
            receiveTitle: 'Réception de marchandises (GRN)',
            qtyToReceive: 'Quantité reçue',
            batchLabel: 'N° Lot (optionnel)',
            expiryLabel: 'Date expiration (optionnel)',
            payTitle: 'Enregistrer un paiement fournisseur',
            amountLabel: 'Montant payé (DZD)',
            confirm: 'Confirmer',
            cancel: 'Annuler',
          },
    [locale]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return purchases;
    return purchases.filter(
      (p) => p.referenceNumber.toLowerCase().includes(q) || p.supplierName.toLowerCase().includes(q)
    );
  }, [purchases, search]);

  const handleConfirmReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiveTarget) return;
    const item = receiveTarget.items[0];
    if (!item) return;

    if (getAuthToken()) {
      await api
        .receivePurchase(receiveTarget.id, {
          items: [
            {
              purchase_item_id: item.id,
              quantity_received: receiveQty,
              batch_number: batchNo.trim() || undefined,
              expiry_date: expiryDate || undefined,
            },
          ],
        })
        .catch(() => {});
    }

    setPurchases((prev) =>
      prev.map((p) => {
        if (p.id !== receiveTarget.id) return p;
        const nextReceived = Math.min(item.quantityOrdered, item.quantityReceived + receiveQty);
        const allReceived = nextReceived >= item.quantityOrdered;
        return {
          ...p,
          status: allReceived ? 'received' : 'partial',
          items: p.items.map((it) =>
            it.id === item.id ? { ...it, quantityReceived: nextReceived } : it
          ),
        };
      })
    );
    setReceiveTarget(null);
    setBatchNo('');
    setExpiryDate('');
  };

  const handleConfirmPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget || payAmount <= 0) return;

    if (getAuthToken()) {
      await api
        .recordPurchasePayment(payTarget.id, {
          amount_dzd: payAmount,
          method: 'cash',
        })
        .catch(() => {});
    }

    setPurchases((prev) =>
      prev.map((p) => {
        if (p.id !== payTarget.id) return p;
        const nextPaid = Math.min(p.totalDzd, p.paidDzd + payAmount);
        const nextBal = Math.max(0, p.totalDzd - nextPaid);
        return {
          ...p,
          paidDzd: nextPaid,
          balanceDueDzd: nextBal,
          paymentStatus: nextBal <= 0 ? 'paid' : 'partial',
        };
      })
    );
    setPayTarget(null);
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

        <button
          type="button"
          onClick={() =>
            setPurchases((prev) => [
              {
                id: `pur-${Date.now()}`,
                referenceNumber: `ACH-2026-0${16 + prev.length}`,
                supplierId: 'sup-1',
                supplierName: 'SARL Atlas Packaging DZ',
                status: 'draft',
                paymentStatus: 'unpaid',
                totalDzd: 60000,
                paidDzd: 0,
                balanceDueDzd: 60000,
                createdAt: new Date().toISOString().slice(0, 10),
                items: [
                  {
                    id: `pi-${Date.now()}`,
                    productId: 'prod-1',
                    sku: 'FRN-PKG-301',
                    nameFr: 'Boîte à gâteau 30×30cm',
                    nameAr: 'علبة كعك 30×30 سم',
                    unitLabel: 'Carton (50)',
                    quantityOrdered: 20,
                    quantityReceived: 0,
                    unitCostDzd: 3000,
                    lineTotalDzd: 60000,
                  },
                ],
              },
              ...prev,
            ])
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.newPurchase}</span>
        </button>
      </div>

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
                <th className="py-3 px-4">{copy.colRef}</th>
                <th className="py-3 px-4">{copy.colSupplier}</th>
                <th className="py-3 px-4">{copy.colStatus}</th>
                <th className="py-3 px-4">{copy.colTotal}</th>
                <th className="py-3 px-4">{copy.colBalance}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.map((pur) => {
                const statusLabel =
                  pur.status === 'received'
                    ? copy.received
                    : pur.status === 'partial'
                      ? copy.partial
                      : copy.draft;
                const statusBadge =
                  pur.status === 'received'
                    ? 'bg-success-container text-on-success-container'
                    : pur.status === 'partial'
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-surface-container-high text-on-surface-variant';
                return (
                  <tr key={pur.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-primary" />
                        <div>
                          <p className="font-mono font-bold text-primary">{pur.referenceNumber}</p>
                          <p className="text-[11px] text-on-surface-variant">{pur.createdAt}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-on-surface">{pur.supplierName}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold tabular-nums">
                      {formatDzd(pur.totalDzd, locale)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold tabular-nums">
                      <span className={pur.balanceDueDzd > 0 ? 'text-warning' : 'text-success'}>
                        {formatDzd(pur.balanceDueDzd, locale)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right rtl:text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {pur.status !== 'received' && (
                          <button
                            type="button"
                            onClick={() => {
                              const first = pur.items[0];
                              setReceiveTarget(pur);
                              setReceiveQty(first ? Math.max(1, first.quantityOrdered - first.quantityReceived) : 1);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container-low"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>{copy.receiveBtn}</span>
                          </button>
                        )}
                        {pur.balanceDueDzd > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(pur);
                              setPayAmount(pur.balanceDueDzd);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>{copy.payBtn}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* GRN Receive Modal */}
      {receiveTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">
                {copy.receiveTitle} — {receiveTarget.referenceNumber}
              </h2>
              <button type="button" onClick={() => setReceiveTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmReceive} className="p-5 space-y-4">
              <p className="text-xs font-medium text-on-surface-variant">
                {receiveTarget.items[0]?.nameFr} ({receiveTarget.items[0]?.quantityReceived}/
                {receiveTarget.items[0]?.quantityOrdered} {receiveTarget.items[0]?.unitLabel})
              </p>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.qtyToReceive}</label>
                <input
                  type="number"
                  min={1}
                  max={
                    receiveTarget.items[0]
                      ? receiveTarget.items[0].quantityOrdered - receiveTarget.items[0].quantityReceived
                      : 1
                  }
                  value={receiveQty}
                  onChange={(e) => setReceiveQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.batchLabel}</label>
                <input
                  type="text"
                  value={batchNo}
                  onChange={(e) => setBatchNo(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.expiryLabel}</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReceiveTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  {copy.cancel}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
                  {copy.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Payment Modal */}
      {payTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">
                {copy.payTitle} — {payTarget.referenceNumber}
              </h2>
              <button type="button" onClick={() => setPayTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmPay} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.amountLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={payTarget.balanceDueDzd}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  {copy.cancel}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
                  {copy.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
