import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, ChevronRight, Plus, Search, Users, X } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { CustomerItem, CustomerType, PriceLevel } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

const INITIAL_CUSTOMERS: CustomerItem[] = [];

export const CustomersPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [customers, setCustomers] = useState<CustomerItem[]>(INITIAL_CUSTOMERS);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listCustomers()
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        setCustomers(
          rows.map((c: any) => ({
            id: String(c.id),
            name: String(c.name || ''),
            customerType: (c.customer_type || 'individual') as CustomerType,
            phone: String(c.phone || ''),
            address: String(c.address || ''),
            defaultPriceLevel: (c.default_price_level === 'wholesale' ? 'wholesale' : 'retail') as PriceLevel,
            creditLimitDzd: Number(c.credit_limit_dzd ?? 0),
            balanceDueDzd: Number(c.total_balance_due_dzd ?? 0),
            accountCreditDzd: Number(c.account_credit_dzd ?? 0),
          }))
        );
      })
      .catch(() => {});
  }, []);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [customerType, setCustomerType] = useState<CustomerType>('patisserie');
  const [phone, setPhone] = useState('');
  const [priceLevel, setPriceLevel] = useState<PriceLevel>('retail');
  const [creditLimit, setCreditLimit] = useState<number>(50000);

  const [payTarget, setPayTarget] = useState<CustomerItem | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'العملاء والديون',
            subtitle: 'إدارة ملفات العملاء، التسعير الافتراضي (تجزئة/جملة)، سقف الائتمان، وتحصيل الديون.',
            addCustomer: 'إضافة عميل',
            searchPlaceholder: 'البحث بالاسم أو الهاتف...',
            colName: 'العميل',
            colType: 'النوع',
            colPrice: 'التسعير',
            colLimit: 'سقف الائتمان',
            colBalance: 'الدين المستحق',
            colAction: 'تحصيل',
            payBtn: 'تسجيل دفعة',
            modalTitle: 'عميل جديد',
            payTitle: 'تحصيل دفعة عميل',
            labelName: 'الاسم / المحل',
            labelType: 'نوع العميل',
            labelPhone: 'الهاتف',
            labelPrice: 'مستوى السعر الافتراضي',
            labelLimit: 'سقف الائتمان (د.ج)',
            amountLabel: 'المبلغ المدفوع (د.ج)',
            save: 'حفظ',
            cancel: 'إلغاء',
          }
        : {
            home: 'Accueil',
            title: 'Clients & Crédits',
            subtitle: 'Profils clients, niveau de tarif par défaut (détail/gros), plafond crédit et recouvrement.',
            addCustomer: 'Ajouter un client',
            searchPlaceholder: 'Rechercher par nom ou téléphone...',
            colName: 'Client',
            colType: 'Type',
            colPrice: 'Tarif',
            colLimit: 'Plafond crédit',
            colBalance: 'Solde dû',
            colAction: 'Encaissement',
            payBtn: 'Encaisser',
            modalTitle: 'Nouveau client',
            payTitle: 'Encaisser un paiement client',
            labelName: 'Nom / Raison sociale',
            labelType: 'Type de client',
            labelPhone: 'Téléphone',
            labelPrice: 'Tarif par défaut',
            labelLimit: 'Plafond crédit (DZD)',
            amountLabel: 'Montant encaissé (DZD)',
            save: 'Enregistrer',
            cancel: 'Annuler',
          },
    [locale]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    let createdId = `cust-${Date.now()}`;
    if (getAuthToken()) {
      const created: any = await api
        .createCustomer({
          name: name.trim(),
          customer_type: customerType,
          phone: phone.trim() || null,
          default_price_level: priceLevel,
          credit_limit_dzd: creditLimit,
        })
        .catch(() => null);
      if (created?.id) createdId = String(created.id);
    }
    setCustomers((prev) => [
      {
        id: createdId,
        name: name.trim(),
        customerType,
        phone: phone.trim(),
        address: '',
        defaultPriceLevel: priceLevel,
        creditLimitDzd: creditLimit,
        balanceDueDzd: 0,
        accountCreditDzd: 0,
      },
      ...prev,
    ]);
    setName('');
    setPhone('');
    setCreateOpen(false);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget || payAmount <= 0) return;
    if (getAuthToken()) {
      await api
        .recordCustomerPayment(payTarget.id, {
          method: 'cash',
          amount_dzd: payAmount,
          as_account_credit: true,
        })
        .catch(() => {});
    }
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== payTarget.id) return c;
        const applied = Math.min(payAmount, c.balanceDueDzd);
        const surplus = Math.max(0, payAmount - applied);
        return {
          ...c,
          balanceDueDzd: Math.max(0, c.balanceDueDzd - applied),
          accountCreditDzd: c.accountCreditDzd + surplus,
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

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <CsvToolbar
            onExport={() =>
              downloadCsv(
                'fournia-customers.csv',
                ['Name', 'Type', 'Phone', 'Address', 'Price Level', 'Credit Limit DZD', 'Balance Due DZD'],
                customers.map((c) => [
                  c.name,
                  c.customerType,
                  c.phone,
                  c.address || '',
                  c.defaultPriceLevel,
                  c.creditLimitDzd ?? '',
                  c.balanceDueDzd,
                ])
              )
            }
            importHint="Format CSV : Name, Type (individual/patisserie/wedding/wholesaler), Phone, Address, Price Level (retail/wholesale), Credit Limit"
            onImportRows={async (rows) => {
              const start = rows[0]?.[0]?.toLowerCase().includes('name') ? 1 : 0;
              const added: CustomerItem[] = [];
              for (let i = start; i < rows.length; i += 1) {
                const cols = rows[i];
                const cName = cols[0]?.trim();
                if (!cName) continue;
                const cType = (['individual', 'patisserie', 'wedding', 'wholesaler', 'other'].includes(cols[1]?.trim())
                  ? cols[1].trim()
                  : 'patisserie') as CustomerType;
                const cPhone = cols[2]?.trim() || '';
                const cAddr = cols[3]?.trim() || '';
                const cTier = (cols[4]?.trim() === 'wholesale' ? 'wholesale' : 'retail') as PriceLevel;
                const cLimit = Number(cols[5]) || 0;
                let id = `cust-${Date.now()}-${i}`;
                if (getAuthToken()) {
                  const created: any = await api.createCustomer({
                    name: cName,
                    customer_type: cType,
                    phone: cPhone || null,
                    address: cAddr || null,
                    default_price_level: cTier,
                    credit_limit_dzd: cLimit,
                  });
                  if (created?.id) id = String(created.id);
                }
                added.push({
                  id,
                  name: cName,
                  customerType: cType,
                  phone: cPhone,
                  address: cAddr,
                  defaultPriceLevel: cTier,
                  creditLimitDzd: cLimit,
                  balanceDueDzd: 0,
                  accountCreditDzd: 0,
                });
              }
              if (added.length > 0) setCustomers((prev) => [...added, ...prev]);
              return added.length;
            }}
          />
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.addCustomer}</span>
          </button>
        </div>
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
                <th className="py-3 px-4">{copy.colName}</th>
                <th className="py-3 px-4">{copy.colType}</th>
                <th className="py-3 px-4">{copy.colPrice}</th>
                <th className="py-3 px-4">{copy.colLimit}</th>
                <th className="py-3 px-4">{copy.colBalance}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/40">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-on-surface">{c.name}</p>
                        <p className="text-xs text-on-surface-variant">{c.phone || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 capitalize text-xs text-on-surface-variant">{c.customerType}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-secondary-container text-on-secondary-container">
                      {c.defaultPriceLevel}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                    {c.creditLimitDzd ? formatDzd(c.creditLimitDzd, locale) : '—'}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold tabular-nums">
                    <span className={c.balanceDueDzd > 0 ? 'text-warning' : 'text-success'}>
                      {formatDzd(c.balanceDueDzd, locale)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right rtl:text-left">
                    <button
                      type="button"
                      onClick={() => {
                        setPayTarget(c);
                        setPayAmount(c.balanceDueDzd || 1000);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container-low"
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      <span>{copy.payBtn}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.modalTitle}</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3">
              <div>
                <label htmlFor="cust-name" className="block text-xs font-semibold mb-1">{copy.labelName}</label>
                <input
                  id="cust-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{copy.labelType}</label>
                  <select
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  >
                    <option value="individual">Individual</option>
                    <option value="patisserie">Pâtisserie</option>
                    <option value="wedding">Wedding</option>
                    <option value="wholesaler">Wholesaler</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{copy.labelPrice}</label>
                  <select
                    value={priceLevel}
                    onChange={(e) => setPriceLevel(e.target.value as PriceLevel)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  >
                    <option value="retail">Retail</option>
                    <option value="wholesale">Wholesale</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{copy.labelPhone}</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{copy.labelLimit}</label>
                  <input
                    type="number"
                    min={0}
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(Number(e.target.value))}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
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

      {payTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.payTitle}</h2>
              <button type="button" onClick={() => setPayTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-5 space-y-4">
              <p className="text-sm font-semibold">{payTarget.name}</p>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.amountLabel}</label>
                <input
                  type="number"
                  min={1}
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
