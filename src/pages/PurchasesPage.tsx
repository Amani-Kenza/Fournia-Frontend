import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, ChevronRight, Loader2, PackageCheck, Plus, Search, Trash2, Truck, X } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { PurchaseRecord } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

interface SupplierOption {
  id: string;
  name: string;
}

interface ProductOption {
  id: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  unitId?: string;
  unitLabel: string;
  defaultCostDzd: number;
}

interface DraftPurchaseLine {
  productId: string;
  quantityOrdered: number;
  unitCostDzd: number;
}

const mapBackendPurchase = (p: any): PurchaseRecord => ({
  id: String(p.id),
  referenceNumber: String(p.reference_number || ''),
  supplierId: String(p.supplier_id || ''),
  supplierName: String(p.supplier?.company_name || p.supplier?.name || ''),
  status: p.status || 'draft',
  paymentStatus: p.payment_status || 'unpaid',
  totalDzd: Number(p.total_dzd ?? 0),
  paidDzd: Number(p.paid_dzd ?? 0),
  balanceDueDzd: Number(p.balance_due_dzd ?? 0),
  createdAt: String(p.created_at || '').slice(0, 16).replace('T', ' '),
  items: Array.isArray(p.items)
    ? p.items.map((it: any) => ({
        id: String(it.id),
        productId: String(it.product_id),
        sku: String(it.product?.sku || ''),
        nameFr: String(it.product?.name_fr || ''),
        nameAr: String(it.product?.name_ar || ''),
        unitLabel: String(it.unit?.code || 'pcs'),
        quantityOrdered: Number(it.quantity_ordered ?? 0),
        quantityReceived: Number(it.quantity_received ?? 0),
        unitCostDzd: Number(it.unit_cost_dzd ?? 0),
        lineTotalDzd: Number(it.line_total_dzd ?? Number(it.quantity_ordered ?? 0) * Number(it.unit_cost_dzd ?? 0)),
      }))
    : [],
});

export const PurchasesPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [draftSupplierId, setDraftSupplierId] = useState('');
  const [draftDiscount, setDraftDiscount] = useState(0);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftLines, setDraftLines] = useState<DraftPurchaseLine[]>([]);

  const [receiveTarget, setReceiveTarget] = useState<PurchaseRecord | null>(null);
  const [receiveQty, setReceiveQty] = useState<number>(1);
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const [payTarget, setPayTarget] = useState<PurchaseRecord | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);

  useEffect(() => {
    if (!getAuthToken()) return;
    setIsLoading(true);
    setErrorMsg('');
    Promise.all([
      api.listPurchases().catch(() => []),
      api.listSuppliers().catch(() => []),
      api.listProducts().catch(() => ({ data: [] })),
    ])
      .then(([purRows, supRows, prodRes]) => {
        if (Array.isArray(purRows)) {
          setPurchases(purRows.map(mapBackendPurchase));
        }
        if (Array.isArray(supRows)) {
          setSuppliers(
            supRows.map((s: any) => ({
              id: String(s.id),
              name: String(s.company_name || s.name || ''),
            }))
          );
        }
        const rawProds = Array.isArray((prodRes as any)?.data)
          ? (prodRes as any).data
          : Array.isArray(prodRes)
            ? prodRes
            : [];
        setProducts(
          rawProds
            .filter((p: any) => p.is_active !== false && !p.is_archived)
            .map((p: any) => ({
              id: String(p.id),
              sku: String(p.sku || ''),
              nameFr: String(p.name_fr || p.name || ''),
              nameAr: String(p.name_ar || p.name_fr || ''),
              unitId: p.base_unit_id ? String(p.base_unit_id) : undefined,
              unitLabel: String(p.base_unit?.code || p.baseUnit?.code || 'pcs'),
              defaultCostDzd: Number(p.purchase_price_dzd ?? p.wholesale_price_dzd ?? 0),
            }))
        );
      })
      .finally(() => setIsLoading(false));
  }, []);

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
            loading: 'جاري تحميل المشتريات...',
            empty: 'لا توجد طلبات شراء مسجلة.',
            supplierLabel: 'المورد',
            productLabel: 'المنتج',
            qtyLabel: 'الكمية',
            unitCostLabel: 'سعر الشراء (د.ج)',
            addLine: 'إضافة منتج',
            discountLabel: 'الخصم (د.ج)',
            notesLabel: 'ملاحظات (اختياري)',
            estimatedTotal: 'الإجمالي التقديري',
            needSupplierProduct: 'يرجى إضافة مورد ومنتج واحد على الأقل قبل إنشاء طلب شراء.',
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
            loading: 'Chargement des achats...',
            empty: 'Aucun bon de commande enregistré.',
            supplierLabel: 'Fournisseur',
            productLabel: 'Produit',
            qtyLabel: 'Quantité',
            unitCostLabel: 'Coût unitaire (DZD)',
            addLine: 'Ajouter une ligne',
            discountLabel: 'Remise (DZD)',
            notesLabel: 'Notes (optionnel)',
            estimatedTotal: 'Total estimé',
            needSupplierProduct: 'Ajoutez au moins un fournisseur et un produit avant de créer un achat.',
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

  const openCreateModal = () => {
    setErrorMsg('');
    const firstSup = suppliers[0]?.id || '';
    const firstProd = products[0];
    setDraftSupplierId(firstSup);
    setDraftDiscount(0);
    setDraftNotes('');
    setDraftLines(
      firstProd
        ? [{ productId: firstProd.id, quantityOrdered: 1, unitCostDzd: firstProd.defaultCostDzd }]
        : []
    );
    setCreateOpen(true);
  };

  const draftEstimatedTotal = useMemo(() => {
    const sub = draftLines.reduce((acc, l) => acc + Math.max(0, l.quantityOrdered * l.unitCostDzd), 0);
    return Math.max(0, sub - draftDiscount);
  }, [draftLines, draftDiscount]);

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftSupplierId || draftLines.length === 0) return;

    setIsSaving(true);
    setErrorMsg('');
    try {
      if (getAuthToken()) {
        const created: any = await api.createPurchase({
          supplier_id: draftSupplierId,
          discount_dzd: draftDiscount || 0,
          notes: draftNotes.trim() || undefined,
          items: draftLines.map((l) => {
            const prod = products.find((p) => p.id === l.productId);
            return {
              product_id: l.productId,
              unit_id: prod?.unitId,
              quantity_ordered: l.quantityOrdered,
              unit_cost_dzd: l.unitCostDzd,
            };
          }),
        });
        setPurchases((prev) => [mapBackendPurchase(created), ...prev]);
      }
      setCreateOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur lors de la création de l’achat.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiveTarget) return;
    const item = receiveTarget.items[0];
    if (!item) return;

    setIsSaving(true);
    setErrorMsg('');
    try {
      if (getAuthToken()) {
        const res: any = await api.receivePurchase(receiveTarget.id, {
          items: [
            {
              purchase_item_id: item.id,
              quantity_received: receiveQty,
              batch_number: batchNo.trim() || undefined,
              expiry_date: expiryDate || undefined,
            },
          ],
        });
        if (res?.purchase) {
          const updated = mapBackendPurchase(res.purchase);
          setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          setReceiveTarget(null);
          setBatchNo('');
          setExpiryDate('');
          return;
        }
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
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur lors de la réception.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget || payAmount <= 0) return;

    setIsSaving(true);
    setErrorMsg('');
    try {
      if (getAuthToken()) {
        const updatedRaw: any = await api.recordPurchasePayment(payTarget.id, {
          amount_dzd: payAmount,
          method: 'cash',
        });
        if (updatedRaw?.id) {
          setPurchases((prev) =>
            prev.map((p) =>
              p.id === String(updatedRaw.id)
                ? {
                    ...p,
                    paidDzd: Number(updatedRaw.paid_dzd ?? p.paidDzd),
                    balanceDueDzd: Number(updatedRaw.balance_due_dzd ?? p.balanceDueDzd),
                    paymentStatus: updatedRaw.payment_status || p.paymentStatus,
                  }
                : p
            )
          );
          setPayTarget(null);
          return;
        }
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
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur lors du règlement fournisseur.');
    } finally {
      setIsSaving(false);
    }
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
                'fournia-purchases.csv',
                ['Reference', 'Date', 'Supplier', 'Status', 'Payment Status', 'Total DZD', 'Paid DZD', 'Balance Due DZD'],
                purchases.map((p) => [
                  p.referenceNumber,
                  p.createdAt,
                  p.supplierName,
                  p.status,
                  p.paymentStatus,
                  p.totalDzd,
                  p.paidDzd,
                  p.balanceDueDzd,
                ])
              )
            }
          />
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.newPurchase}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg bg-error-container border border-error/25 px-4 py-3 text-xs font-medium text-on-error-container">
          {errorMsg}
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
                <th className="py-3 px-4">{copy.colRef}</th>
                <th className="py-3 px-4">{copy.colSupplier}</th>
                <th className="py-3 px-4">{copy.colStatus}</th>
                <th className="py-3 px-4">{copy.colTotal}</th>
                <th className="py-3 px-4">{copy.colBalance}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-on-surface-variant">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {copy.loading}
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-on-surface-variant">
                    {copy.empty}
                  </td>
                </tr>
              ) : (
                filtered.map((pur) => {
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Purchase Modal */}
      {createOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.newPurchase}</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePurchase} className="p-5 space-y-4 overflow-y-auto">
              {suppliers.length === 0 || products.length === 0 ? (
                <div className="rounded-lg bg-warning-container border border-warning/25 px-4 py-3 text-xs text-on-warning-container">
                  {copy.needSupplierProduct}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{copy.supplierLabel}</label>
                    <select
                      required
                      value={draftSupplierId}
                      onChange={(e) => setDraftSupplierId(e.target.value)}
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm bg-surface-container-lowest"
                    >
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-on-surface">{copy.productLabel}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const firstProd = products[0];
                          if (!firstProd) return;
                          setDraftLines((prev) => [
                            ...prev,
                            { productId: firstProd.id, quantityOrdered: 1, unitCostDzd: firstProd.defaultCostDzd },
                          ]);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{copy.addLine}</span>
                      </button>
                    </div>

                    {draftLines.map((line, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-6">
                          <label className="block text-[11px] text-on-surface-variant mb-1">{copy.productLabel}</label>
                          <select
                            value={line.productId}
                            onChange={(e) => {
                              const p = products.find((x) => x.id === e.target.value);
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        productId: e.target.value,
                                        unitCostDzd: p ? p.defaultCostDzd : row.unitCostDzd,
                                      }
                                    : row
                                )
                              );
                            }}
                            className="w-full rounded-lg border border-outline-variant px-2.5 py-2 text-xs bg-surface-container-lowest"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {locale === 'ar' ? p.nameAr : p.nameFr} ({p.sku})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[11px] text-on-surface-variant mb-1">{copy.qtyLabel}</label>
                          <input
                            type="number"
                            min={0.01}
                            step="any"
                            value={line.quantityOrdered}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, quantityOrdered: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-outline-variant px-2.5 py-2 text-xs font-mono"
                          />
                        </div>
                        <div className="col-span-3">
                          <label className="block text-[11px] text-on-surface-variant mb-1">{copy.unitCostLabel}</label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={line.unitCostDzd}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, unitCostDzd: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-outline-variant px-2.5 py-2 text-xs font-mono"
                          />
                        </div>
                        <div className="col-span-1 flex justify-end pb-1">
                          {draftLines.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setDraftLines((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1.5 rounded text-on-surface-variant hover:text-error"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">{copy.discountLabel}</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={draftDiscount}
                        onChange={(e) => setDraftDiscount(Number(e.target.value) || 0)}
                        className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">{copy.notesLabel}</label>
                      <input
                        type="text"
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg bg-surface-container-low px-4 py-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface-variant">{copy.estimatedTotal}</span>
                    <span className="font-mono text-base font-bold text-primary tabular-nums">
                      {formatDzd(draftEstimatedTotal, locale)}
                    </span>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-sm"
                >
                  {copy.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || suppliers.length === 0 || products.length === 0 || draftLines.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold disabled:opacity-50"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{copy.confirm}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold disabled:opacity-50">
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{copy.confirm}</span>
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
                <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold disabled:opacity-50">
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{copy.confirm}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
