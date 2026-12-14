import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';

const INITIAL_PAYMENTS: Array<{
  id: string;
  date: string;
  party: string;
  type: 'client' | 'fournisseur';
  method: string;
  allocation: string;
  amountDzd: number;
}> = [];

export const PaymentsPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [payments, setPayments] = useState(INITIAL_PAYMENTS);

  useEffect(() => {
    if (!getAuthToken()) return;
    Promise.all([api.listSales().catch(() => []), api.listPurchases().catch(() => [])]).then(
      ([salesRows, purchaseRows]) => {
        const list: typeof INITIAL_PAYMENTS = [];
        if (Array.isArray(salesRows)) {
          salesRows.forEach((s: any) => {
            if (Array.isArray(s.payments)) {
              s.payments.forEach((p: any) => {
                list.push({
                  id: String(p.id),
                  date: String(p.paid_at || s.created_at || '').slice(0, 16).replace('T', ' '),
                  party: String(s.customer_name || 'Client comptoir'),
                  type: 'client',
                  method: String(p.method || 'cash'),
                  allocation: String(s.invoice_number || ''),
                  amountDzd: Number(p.amount_dzd ?? 0),
                });
              });
            }
          });
        }
        if (Array.isArray(purchaseRows)) {
          purchaseRows.forEach((pur: any) => {
            if (Array.isArray(pur.payments)) {
              pur.payments.forEach((p: any) => {
                list.push({
                  id: String(p.id),
                  date: String(p.paid_at || pur.created_at || '').slice(0, 16).replace('T', ' '),
                  party: String(pur.supplier?.company_name || 'Fournisseur'),
                  type: 'fournisseur',
                  method: String(p.method || 'cash'),
                  allocation: String(pur.reference_number || ''),
                  amountDzd: Number(p.amount_dzd ?? 0),
                });
              });
            }
          });
        }
        setPayments(list.sort((a, b) => b.date.localeCompare(a.date)));
      }
    );
  }, []);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'المدفوعات والتحصيلات',
            subtitle: 'سجل مدفوعات العملاء، تخصيص الفواتير، ومدفوعات الموردين.',
            colDate: 'التاريخ',
            colParty: 'الطرف',
            colMethod: 'الطريقة',
            colRef: 'التخصيص',
            colAmount: 'المبلغ',
          }
        : {
            home: 'Accueil',
            title: 'Paiements & Encaissements',
            subtitle: 'Historique des règlements clients, allocations sur factures et paiements fournisseurs.',
            colDate: 'Date',
            colParty: 'Tiers',
            colMethod: 'Mode',
            colRef: 'Imputation',
            colAmount: 'Montant',
          },
    [locale]
  );

  return (
    <div className="space-y-6">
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

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">{copy.colDate}</th>
                <th className="py-3 px-4">{copy.colParty}</th>
                <th className="py-3 px-4">{copy.colMethod}</th>
                <th className="py-3 px-4">{copy.colRef}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-low/40">
                  <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant">{p.date}</td>
                  <td className="py-3.5 px-4 font-semibold text-on-surface">{p.party}</td>
                  <td className="py-3.5 px-4 text-xs text-on-surface-variant">{p.method}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-primary">{p.allocation}</td>
                  <td
                    className={`py-3.5 px-4 text-right rtl:text-left font-mono font-bold tabular-nums ${
                      p.type === 'client' ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {p.type === 'client' ? '+' : '-'}
                    {formatDzd(p.amountDzd, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
