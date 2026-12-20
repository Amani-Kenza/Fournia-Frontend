import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  PackageCheck,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { InventoryCountRecord, StockBalanceItem, StockBatchItem } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

const INITIAL_BALANCES: StockBalanceItem[] = [];

const INITIAL_BATCHES: StockBatchItem[] = [];

const INITIAL_COUNTS: InventoryCountRecord[] = [];

type InventoryTab = 'balances' | 'batches' | 'counts';

export const InventoryPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [tab, setTab] = useState<InventoryTab>('balances');
  const [search, setSearch] = useState('');
  const [balances, setBalances] = useState<StockBalanceItem[]>(INITIAL_BALANCES);
  const [batches, setBatches] = useState<StockBatchItem[]>(INITIAL_BATCHES);
  const [counts, setCounts] = useState<InventoryCountRecord[]>(INITIAL_COUNTS);

  useEffect(() => {
    if (!getAuthToken()) return;
    Promise.all([
      api.listInventoryBalances().catch(() => []),
      api.listInventoryBatches().catch(() => []),
      api.listInventoryCounts().catch(() => []),
    ]).then(([balRows, batchRows, countRows]) => {
      if (Array.isArray(balRows)) {
        setBalances(
          balRows.map((b: any) => ({
            id: String(b.id),
            productId: String(b.product_id),
            sku: String(b.product?.sku || ''),
            nameFr: String(b.product?.name_fr || ''),
            nameAr: String(b.product?.name_ar || ''),
            location: String(b.location?.name_fr || 'Magasin Principal'),
            quantityBase: Number(b.quantity_base ?? 0),
            unit: String(b.product?.base_unit?.code || 'pcs'),
            minStock: Number(b.product?.min_stock ?? 0),
            wacCostDzd: Number(b.weighted_avg_cost_dzd ?? 0),
            trackExpiry: Boolean(b.product?.track_expiry),
          }))
        );
      }
      if (Array.isArray(batchRows)) {
        setBatches(
          batchRows.map((bt: any) => ({
            id: String(bt.id),
            productId: String(bt.product_id),
            sku: String(bt.product?.sku || ''),
            nameFr: String(bt.product?.name_fr || ''),
            nameAr: String(bt.product?.name_ar || ''),
            batchNumber: String(bt.batch_number || ''),
            location: String(bt.location?.name_fr || 'Magasin Principal'),
            expiryDate: String(bt.expiry_date || ''),
            quantityBase: Number(bt.quantity_base ?? 0),
            unit: String(bt.product?.base_unit?.code || 'pcs'),
          }))
        );
      }
      if (Array.isArray(countRows)) {
        setCounts(
          countRows.map((c: any) => ({
            id: String(c.id),
            referenceCode: String(c.reference_code || ''),
            location: String(c.location?.name_fr || 'Magasin Principal'),
            status: c.status === 'approved' ? 'approved' : 'pending_approval',
            notes: String(c.notes || ''),
            createdAt: String(c.created_at || '').slice(0, 16).replace('T', ' '),
            items: Array.isArray(c.items)
              ? c.items.map((it: any) => ({
                  productId: String(it.product_id),
                  sku: String(it.product?.sku || ''),
                  nameFr: String(it.product?.name_fr || ''),
                  nameAr: String(it.product?.name_ar || ''),
                  unit: String(it.product?.base_unit?.code || 'pcs'),
                  expectedQtyBase: Number(it.expected_qty_base ?? 0),
                  countedQtyBase: Number(it.counted_qty_base ?? 0),
                  varianceQtyBase: Number(it.variance_qty_base ?? 0),
                }))
              : [],
          }))
        );
      }
    });
  }, []);

  const [adjustItem, setAdjustItem] = useState<StockBalanceItem | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const [newCountOpen, setNewCountOpen] = useState(false);
  const [countProductId, setCountProductId] = useState('prod-1');
  const [countedQty, setCountedQty] = useState<number>(175);
  const [countNote, setCountNote] = useState('');

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            inventory: 'المخزون',
            subtitle: 'تتبع الأرصدة الفعلية، الدفعات حسب FEFO، الجرد الفعلي، وتنبيهات النفاد والصلاحية.',
            tabBalances: 'أرصدة المخزون',
            tabBatches: 'الدفعات والصلاحية (FEFO)',
            tabCounts: 'الجرد الفعلي',
            valuation: 'قيمة المخزون (WAC)',
            lowStockAlerts: 'تنبيهات انخفاض المخزون',
            expiryAlerts: 'تنبيهات الصلاحية (FEFO)',
            pendingCounts: 'جرد بانتظار الاعتماد',
            searchPlaceholder: 'البحث بالاسم أو SKU...',
            product: 'المنتج',
            location: 'الموقع',
            onHand: 'المتوفر (وحدة أساسية)',
            equivalent: 'المعادل',
            wacValue: 'التكلفة المتوسطة / القيمة',
            status: 'الحالة',
            action: 'تعديل',
            ok: 'متوفر',
            low: 'مخزون منخفض',
            out: 'نفد',
            batchNum: 'رقم الدفعة',
            expiryDate: 'تاريخ الانتهاء',
            fefoOrder: 'ترتيب FEFO',
            newCount: 'جرد فعلي جديد',
            approveReconcile: 'اعتماد وتسوية المخزون',
            approved: 'معتمد',
            pending: 'بانتظار الاعتماد',
            expected: 'المتوقع',
            counted: 'المعدود',
            variance: 'الفارق',
            adjustTitle: 'تعديل يدوي للمخزون',
            deltaLabel: 'التغيير في الكمية (+/-)',
            reasonLabel: 'السبب',
            save: 'حفظ',
            cancel: 'إلغاء',
          }
        : {
            home: 'Accueil',
            inventory: 'Inventaire',
            subtitle: 'Suivi des niveaux de stock, lots FEFO, inventaires physiques et alertes seuils/péremption.',
            tabBalances: 'Niveaux de stock',
            tabBatches: 'Lots & Péremption (FEFO)',
            tabCounts: 'Inventaires physiques',
            valuation: 'Valorisation stock (CMP)',
            lowStockAlerts: 'Alertes stock faible',
            expiryAlerts: 'Lots proches péremption',
            pendingCounts: 'Inventaires à valider',
            searchPlaceholder: 'Rechercher par nom ou SKU...',
            product: 'Produit',
            location: 'Emplacement',
            onHand: 'En stock (unité base)',
            equivalent: 'Équivalent vente',
            wacValue: 'CMP / Valorisation',
            status: 'Statut',
            action: 'Ajuster',
            ok: 'OK',
            low: 'Stock faible',
            out: 'Rupture',
            batchNum: 'N° Lot',
            expiryDate: 'Date expiration',
            fefoOrder: 'Priorité FEFO',
            newCount: 'Nouvel inventaire physique',
            approveReconcile: 'Approuver & Réconcilier',
            approved: 'Approuvé',
            pending: 'En attente',
            expected: 'Attendu',
            counted: 'Compté',
            variance: 'Écart',
            adjustTitle: 'Ajustement manuel de stock',
            deltaLabel: 'Variation quantité (+/-)',
            reasonLabel: 'Motif',
            save: 'Enregistrer',
            cancel: 'Annuler',
          },
    [locale]
  );

  const totalValuation = useMemo(
    () => balances.reduce((acc, b) => acc + b.quantityBase * b.wacCostDzd, 0),
    [balances]
  );

  const lowStockCount = useMemo(
    () => balances.filter((b) => b.quantityBase <= b.minStock).length,
    [balances]
  );

  const pendingCountTotal = useMemo(
    () => counts.filter((c) => c.status === 'pending_approval').length,
    [counts]
  );

  const filteredBalances = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return balances;
    return balances.filter(
      (b) =>
        b.nameFr.toLowerCase().includes(q) ||
        b.nameAr.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q)
    );
  }, [balances, search]);

  const sortedBatches = useMemo(
    () => [...batches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
    [batches]
  );

  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || adjustDelta === 0 || !adjustReason.trim()) return;
    const nextQty = adjustItem.quantityBase + adjustDelta;
    if (nextQty < 0) {
      setAdjustError(
        locale === 'ar'
          ? 'لا يمكن أن يصبح الرصيد سالباً.'
          : 'Stock négatif interdit : la quantité finale ne peut pas être inférieure à 0.'
      );
      return;
    }
    if (getAuthToken()) {
      try {
        await api.adjustStock({
          product_id: adjustItem.productId,
          quantity_delta_base: adjustDelta,
          movement_type: 'adjustment',
          reason: adjustReason.trim(),
        });
      } catch (err: any) {
        setAdjustError(err?.message || 'Erreur lors de l’ajustement.');
        return;
      }
    }
    setBalances((prev) =>
      prev.map((b) => (b.id === adjustItem.id ? { ...b, quantityBase: nextQty } : b))
    );
    setAdjustItem(null);
    setAdjustError(null);
  };

  const handleApproveCount = async (countId: string) => {
    const target = counts.find((c) => c.id === countId);
    if (!target || target.status === 'approved') return;

    if (getAuthToken()) {
      await api.approveInventoryCount(countId).catch(() => {});
    }
    setBalances((prev) =>
      prev.map((bal) => {
        const line = target.items.find((i) => i.productId === bal.productId);
        return line ? { ...bal, quantityBase: line.countedQtyBase } : bal;
      })
    );
    setCounts((prev) => prev.map((c) => (c.id === countId ? { ...c, status: 'approved' } : c)));
  };

  const handleCreateCount = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = balances.find((b) => b.productId === countProductId);
    if (!target) return;
    const variance = countedQty - target.quantityBase;
    let createdId = `cnt-${Date.now()}`;
    if (getAuthToken()) {
      const created: any = await api
        .createInventoryCount({
          notes: countNote.trim() || 'Comptage manuel',
          items: [{ product_id: target.productId, counted_qty_base: countedQty }],
        })
        .catch(() => null);
      if (created?.id) createdId = String(created.id);
    }
    setCounts((prev) => [
      {
        id: createdId,
        referenceCode: `CNT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${prev.length + 1}`,
        location: target.location,
        status: 'pending_approval',
        notes: countNote.trim() || 'Comptage manuel',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        items: [
          {
            productId: target.productId,
            sku: target.sku,
            nameFr: target.nameFr,
            nameAr: target.nameAr,
            unit: target.unit,
            expectedQtyBase: target.quantityBase,
            countedQtyBase: countedQty,
            varianceQtyBase: variance,
          },
        ],
      },
      ...prev,
    ]);
    setNewCountOpen(false);
    setCountNote('');
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-on-surface-variant mb-1">
            <span>{copy.home}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            <span className="font-semibold text-primary">{copy.inventory}</span>
          </nav>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.25px] text-primary">
            {copy.inventory}
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <CsvToolbar
            onExport={() =>
              downloadCsv(
                'fournia-inventory.csv',
                ['SKU', 'Product', 'Quantity', 'Unit', 'Min Stock', 'WAC DZD', 'Valuation DZD'],
                balances.map((b) => [
                  b.sku,
                  b.nameFr,
                  b.quantityBase,
                  b.unit,
                  b.minStock,
                  b.wacCostDzd,
                  Math.round(b.quantityBase * b.wacCostDzd * 100) / 100,
                ])
              )
            }
          />
          <button
            type="button"
            onClick={() => setNewCountOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shadow-sm"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{copy.newCount}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.valuation}</p>
          <p className="font-headline text-xl font-bold text-primary mt-1 tabular-nums">
            {formatDzd(totalValuation, locale)}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.lowStockAlerts}</p>
          <p className="font-headline text-xl font-bold text-warning mt-1 tabular-nums">{lowStockCount}</p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.expiryAlerts}</p>
          <p className="font-headline text-xl font-bold text-tertiary mt-1 tabular-nums">{batches.length}</p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.pendingCounts}</p>
          <p className="font-headline text-xl font-bold text-on-surface mt-1 tabular-nums">{pendingCountTotal}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
        <button
          type="button"
          onClick={() => setTab('balances')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'balances'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          <span>{copy.tabBalances}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('batches')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'batches'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary'
          }`}
        >
          <CalendarClock className="w-4 h-4" />
          <span>{copy.tabBatches}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('counts')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'counts'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>{copy.tabCounts}</span>
        </button>
      </div>

      {/* Tab 1: Stock Balances */}
      {tab === 'balances' && (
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
                  <th className="py-3 px-4">{copy.product}</th>
                  <th className="py-3 px-4">{copy.location}</th>
                  <th className="py-3 px-4">{copy.onHand}</th>
                  <th className="py-3 px-4">{copy.equivalent}</th>
                  <th className="py-3 px-4">{copy.wacValue}</th>
                  <th className="py-3 px-4">{copy.status}</th>
                  <th className="py-3 px-4 text-right rtl:text-left">{copy.action}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredBalances.map((item) => {
                  const name = locale === 'ar' ? item.nameAr : item.nameFr;
                  const equiv =
                    item.sellingUnitFactor && item.sellingUnitLabel
                      ? `${(item.quantityBase / item.sellingUnitFactor).toFixed(1)} ${item.sellingUnitLabel}`
                      : '—';
                  const isOut = item.quantityBase === 0;
                  const isLow = item.quantityBase > 0 && item.quantityBase <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-surface-container-low/40">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-on-surface">{name}</p>
                        <p className="font-mono text-xs text-primary">{item.sku}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">{item.location}</td>
                      <td className="py-3 px-4 font-mono font-semibold tabular-nums">
                        {item.quantityBase} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant tabular-nums">{equiv}</td>
                      <td className="py-3 px-4 tabular-nums">
                        <p className="text-xs text-on-surface-variant">{formatDzd(item.wacCostDzd, locale)}</p>
                        <p className="font-semibold text-on-surface">
                          {formatDzd(item.quantityBase * item.wacCostDzd, locale)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            isOut
                              ? 'bg-error-container text-on-error-container'
                              : isLow
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {isLow || isOut ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          <span>{isOut ? copy.out : isLow ? copy.low : copy.ok}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right rtl:text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustItem(item);
                            setAdjustDelta(0);
                            setAdjustReason('');
                            setAdjustError(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-medium text-primary hover:bg-surface-container-low"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>{copy.action}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Batches & Expiry (FEFO) */}
      {tab === 'batches' && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left rtl:text-right border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <tr>
                  <th className="py-3 px-4">{copy.fefoOrder}</th>
                  <th className="py-3 px-4">{copy.product}</th>
                  <th className="py-3 px-4">{copy.batchNum}</th>
                  <th className="py-3 px-4">{copy.expiryDate}</th>
                  <th className="py-3 px-4">{copy.onHand}</th>
                  <th className="py-3 px-4">{copy.location}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {sortedBatches.map((batch, index) => (
                  <tr key={batch.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-secondary-container text-on-secondary-container">
                        #{index + 1} FEFO
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-on-surface">{locale === 'ar' ? batch.nameAr : batch.nameFr}</p>
                      <p className="font-mono text-xs text-primary">{batch.sku}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold">{batch.batchNumber}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">{batch.expiryDate}</td>
                    <td className="py-3 px-4 font-mono font-semibold tabular-nums">
                      {batch.quantityBase} {batch.unit}
                    </td>
                    <td className="py-3 px-4 text-xs text-on-surface-variant">{batch.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Physical Counts */}
      {tab === 'counts' && (
        <div className="space-y-4">
          {counts.map((cnt) => (
            <div
              key={cnt.id}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-primary">{cnt.referenceCode}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        cnt.status === 'approved'
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {cnt.status === 'approved' ? copy.approved : copy.pending}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {cnt.location} · {cnt.createdAt} — {cnt.notes}
                  </p>
                </div>

                {cnt.status === 'pending_approval' && (
                  <button
                    type="button"
                    onClick={() => handleApproveCount(cnt.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{copy.approveReconcile}</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left rtl:text-right border-collapse">
                  <thead className="bg-surface-container-low text-on-surface-variant uppercase">
                    <tr>
                      <th className="py-2 px-3">{copy.product}</th>
                      <th className="py-2 px-3">{copy.expected}</th>
                      <th className="py-2 px-3">{copy.counted}</th>
                      <th className="py-2 px-3">{copy.variance}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {cnt.items.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-2.5 px-3 font-medium">
                          {locale === 'ar' ? item.nameAr : item.nameFr} ({item.sku})
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums">
                          {item.expectedQtyBase} {item.unit}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums font-semibold">
                          {item.countedQtyBase} {item.unit}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono tabular-nums font-bold ${
                            item.varianceQtyBase < 0 ? 'text-error' : 'text-success'
                          }`}
                        >
                          {item.varianceQtyBase > 0 ? `+${item.varianceQtyBase}` : item.varianceQtyBase} {item.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Manual Adjust Modal */}
      {adjustItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.adjustTitle}</h2>
              <button type="button" onClick={() => setAdjustItem(null)} className="p-1.5 rounded-lg hover:bg-surface-container-low">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAdjust} className="p-5 space-y-4">
              <p className="text-sm font-semibold text-on-surface">
                {locale === 'ar' ? adjustItem.nameAr : adjustItem.nameFr} ({adjustItem.quantityBase} {adjustItem.unit})
              </p>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.deltaLabel}</label>
                <input
                  type="number"
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.reasonLabel}</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              {adjustError && <p className="text-xs font-medium text-error">{adjustError}</p>}
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button type="button" onClick={() => setAdjustItem(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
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

      {/* New Physical Count Modal */}
      {newCountOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.newCount}</h2>
              <button type="button" onClick={() => setNewCountOpen(false)} className="p-1.5 rounded-lg hover:bg-surface-container-low">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCount} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.product}</label>
                <select
                  value={countProductId}
                  onChange={(e) => setCountProductId(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                >
                  {balances.map((b) => (
                    <option key={b.productId} value={b.productId}>
                      {locale === 'ar' ? b.nameAr : b.nameFr} ({b.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.counted}</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={countedQty}
                  onChange={(e) => setCountedQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.reasonLabel}</label>
                <input
                  type="text"
                  value={countNote}
                  onChange={(e) => setCountNote(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button type="button" onClick={() => setNewCountOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  {copy.cancel}
                </button>
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
                  <Plus className="w-4 h-4" />
                  <span>{copy.save}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
