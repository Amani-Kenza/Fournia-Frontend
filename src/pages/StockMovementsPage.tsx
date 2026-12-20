import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Search } from 'lucide-react';
import { useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { StockMovementItem, StockMovementType } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

const INITIAL_MOVEMENTS: StockMovementItem[] = [];

export const StockMovementsPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [movements, setMovements] = useState<StockMovementItem[]>(INITIAL_MOVEMENTS);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listStockMovements()
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        setMovements(
          rows.map((m: any) => ({
            id: String(m.id),
            productId: String(m.product_id),
            sku: String(m.product?.sku || ''),
            nameFr: String(m.product?.name_fr || ''),
            nameAr: String(m.product?.name_ar || ''),
            movementType: (m.movement_type || 'adjustment') as StockMovementType,
            quantityDeltaBase: Number(m.quantity_delta_base ?? 0),
            beforeQtyBase: Number(m.before_quantity_base ?? 0),
            afterQtyBase: Number(m.after_quantity_base ?? 0),
            unit: String(m.product?.base_unit?.code || 'pcs'),
            userName: String(m.user?.name || 'Système'),
            reason: String(m.reason || ''),
            createdAt: String(m.created_at || '').slice(0, 16).replace('T', ' '),
          }))
        );
      })
      .catch(() => {});
  }, []);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'حركات المخزون',
            subtitle: 'سجل غير قابل للتعديل لجميع حركات الإدخال والإخراج والتعديلات.',
            searchPlaceholder: 'البحث بالمنتج، SKU أو السبب...',
            allTypes: 'كل أنواع الحركات',
            colDate: 'التاريخ',
            colProduct: 'المنتج',
            colType: 'النوع',
            colDelta: 'الكمية',
            colBeforeAfter: 'قبل ← بعد',
            colUser: 'المستخدم',
            colReason: 'السبب',
          }
        : {
            home: 'Accueil',
            title: 'Mouvements de stock',
            subtitle: 'Journal immuable de toutes les entrées, sorties, ventes et ajustements.',
            searchPlaceholder: 'Rechercher par produit, SKU ou motif...',
            allTypes: 'Tous les types',
            colDate: 'Date',
            colProduct: 'Produit',
            colType: 'Type',
            colDelta: 'Variation',
            colBeforeAfter: 'Avant → Après',
            colUser: 'Utilisateur',
            colReason: 'Motif',
          },
    [locale]
  );

  const typeLabel = (t: StockMovementType) => {
    const map: Record<StockMovementType, { fr: string; ar: string; badge: string }> = {
      purchase: { fr: 'Achat', ar: 'شراء', badge: 'bg-success-container text-on-success-container' },
      sale: { fr: 'Vente', ar: 'بيع', badge: 'bg-secondary-container text-on-secondary-container' },
      return: { fr: 'Retour', ar: 'مرتجع', badge: 'bg-primary-container text-on-primary-container' },
      adjustment: { fr: 'Ajustement', ar: 'تعديل', badge: 'bg-surface-container-high text-on-surface' },
      damage: { fr: 'Casse', ar: 'تلف', badge: 'bg-error-container text-on-error-container' },
      expiry: { fr: 'Péremption', ar: 'انتهاء صلاحية', badge: 'bg-warning-container text-on-warning-container' },
      count_reconciliation: { fr: 'Réconciliation', ar: 'تسوية جرد', badge: 'bg-primary-container text-on-primary-container' },
    };
    const item = map[t];
    return { text: locale === 'ar' ? item.ar : item.fr, badge: item.badge };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (typeFilter !== 'all' && m.movementType !== typeFilter) return false;
      if (!q) return true;
      return (
        m.nameFr.toLowerCase().includes(q) ||
        m.nameAr.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.reason.toLowerCase().includes(q)
      );
    });
  }, [movements, search, typeFilter]);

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
              'fournia-stock-movements.csv',
              ['Date', 'SKU', 'Product', 'Type', 'Delta', 'Unit', 'Reason', 'User'],
              movements.map((m) => [
                m.createdAt,
                m.sku,
                m.nameFr,
                m.movementType,
                m.quantityDeltaBase,
                m.unit,
                m.reason,
                m.userName,
              ])
            )
          }
        />
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
        <div className="p-4 border-b border-outline-variant flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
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
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm"
          >
            <option value="all">{copy.allTypes}</option>
            <option value="purchase">{typeLabel('purchase').text}</option>
            <option value="sale">{typeLabel('sale').text}</option>
            <option value="damage">{typeLabel('damage').text}</option>
            <option value="adjustment">{typeLabel('adjustment').text}</option>
            <option value="expiry">{typeLabel('expiry').text}</option>
            <option value="count_reconciliation">{typeLabel('count_reconciliation').text}</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">{copy.colDate}</th>
                <th className="py-3 px-4">{copy.colProduct}</th>
                <th className="py-3 px-4">{copy.colType}</th>
                <th className="py-3 px-4">{copy.colDelta}</th>
                <th className="py-3 px-4">{copy.colBeforeAfter}</th>
                <th className="py-3 px-4">{copy.colUser}</th>
                <th className="py-3 px-4">{copy.colReason}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.map((mov) => {
                const badge = typeLabel(mov.movementType);
                const isPositive = mov.quantityDeltaBase > 0;
                return (
                  <tr key={mov.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3 px-4 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      {mov.createdAt}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-on-surface">{locale === 'ar' ? mov.nameAr : mov.nameFr}</p>
                      <p className="font-mono text-xs text-primary">{mov.sku}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.badge}`}>
                        {badge.text}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono font-bold tabular-nums">
                      <span className={`inline-flex items-center gap-1 ${isPositive ? 'text-success' : 'text-error'}`}>
                        {isPositive ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                        {isPositive ? `+${mov.quantityDeltaBase}` : mov.quantityDeltaBase} {mov.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      {mov.beforeQtyBase} → <span className="font-semibold text-on-surface">{mov.afterQtyBase}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-on-surface">{mov.userName}</td>
                    <td className="py-3 px-4 text-xs text-on-surface-variant">{mov.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
