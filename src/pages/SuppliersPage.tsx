import React, { useEffect, useMemo, useState } from 'react';
import { Building2, ChevronRight, Phone, Plus, Search, X } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { SupplierItem } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

const INITIAL_SUPPLIERS: SupplierItem[] = [];

export const SuppliersPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [suppliers, setSuppliers] = useState<SupplierItem[]>(INITIAL_SUPPLIERS);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listSuppliers()
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        setSuppliers(
          rows.map((s: any) => ({
            id: String(s.id),
            companyName: String(s.company_name || ''),
            contactPerson: String(s.contact_person || ''),
            phone: String(s.phone || ''),
            address: String(s.address || ''),
            notes: String(s.notes || ''),
            totalPurchasedDzd: Number(s.total_purchased_dzd ?? 0),
            balanceDueDzd: Number(s.balance_due_dzd ?? 0),
            purchasesCount: Number(s.purchases_count ?? 0),
            isActive: s.is_active !== false,
          }))
        );
      })
      .catch(() => {});
  }, []);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'الموردون',
            subtitle: 'إدارة ملفات الموردين، إجمالي المشتريات، والرصيد المستحق للدفع.',
            addSupplier: 'إضافة مورد',
            searchPlaceholder: 'البحث بالشركة، جهة الاتصال أو الهاتف...',
            colCompany: 'المورد',
            colContact: 'جهة الاتصال',
            colOrders: 'الطلبيات',
            colTotal: 'إجمالي المشتريات',
            colBalance: 'الرصيد المستحق',
            modalTitle: 'مورد جديد',
            labelCompany: 'اسم الشركة',
            labelContact: 'الشخص المسؤول',
            labelPhone: 'الهاتف',
            labelAddress: 'العنوان',
            labelNotes: 'ملاحظات',
            cancel: 'إلغاء',
            save: 'حفظ المورد',
          }
        : {
            home: 'Accueil',
            title: 'Fournisseurs',
            subtitle: 'Répertoire fournisseurs, historique des achats et soldes restants à payer.',
            addSupplier: 'Ajouter un fournisseur',
            searchPlaceholder: 'Rechercher par société, contact ou téléphone...',
            colCompany: 'Fournisseur',
            colContact: 'Contact',
            colOrders: 'Commandes',
            colTotal: 'Total acheté',
            colBalance: 'Solde dû',
            modalTitle: 'Nouveau fournisseur',
            labelCompany: 'Raison sociale',
            labelContact: 'Personne de contact',
            labelPhone: 'Téléphone',
            labelAddress: 'Adresse',
            labelNotes: 'Notes',
            cancel: 'Annuler',
            save: 'Enregistrer',
          },
    [locale]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    let createdId = `sup-${Date.now()}`;
    if (getAuthToken()) {
      const created: any = await api
        .createSupplier({
          company_name: companyName.trim(),
          contact_person: contactPerson.trim() || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          notes: notes.trim() || null,
        })
        .catch(() => null);
      if (created?.id) createdId = String(created.id);
    }
    setSuppliers((prev) => [
      {
        id: createdId,
        companyName: companyName.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        totalPurchasedDzd: 0,
        balanceDueDzd: 0,
        purchasesCount: 0,
        isActive: true,
      },
      ...prev,
    ]);
    setCompanyName('');
    setContactPerson('');
    setPhone('');
    setAddress('');
    setNotes('');
    setModalOpen(false);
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
                'fournia-suppliers.csv',
                ['Company Name', 'Contact Person', 'Phone', 'Address', 'Balance Due DZD', 'Notes'],
                suppliers.map((s) => [
                  s.companyName,
                  s.contactPerson || '',
                  s.phone || '',
                  s.address || '',
                  s.balanceDueDzd,
                  s.notes || '',
                ])
              )
            }
            importHint="Format CSV : Company Name, Contact Person, Phone, Address, Notes"
            onImportRows={async (rows) => {
              const start = rows[0]?.[0]?.toLowerCase().includes('company') || rows[0]?.[0]?.toLowerCase().includes('nom') ? 1 : 0;
              const added: SupplierItem[] = [];
              for (let i = start; i < rows.length; i += 1) {
                const cols = rows[i];
                const comp = cols[0]?.trim();
                if (!comp) continue;
                const contact = cols[1]?.trim() || '';
                const ph = cols[2]?.trim() || '';
                const addr = cols[3]?.trim() || '';
                const nts = cols[4]?.trim() || '';
                let id = `sup-${Date.now()}-${i}`;
                if (getAuthToken()) {
                  const created: any = await api.createSupplier({
                    company_name: comp,
                    contact_person: contact || null,
                    phone: ph || null,
                    address: addr || null,
                    notes: nts || null,
                  });
                  if (created?.id) id = String(created.id);
                }
                added.push({
                  id,
                  companyName: comp,
                  contactPerson: contact,
                  phone: ph,
                  address: addr,
                  notes: nts || undefined,
                  totalPurchasedDzd: 0,
                  balanceDueDzd: 0,
                  purchasesCount: 0,
                  isActive: true,
                });
              }
              if (added.length > 0) setSuppliers((prev) => [...added, ...prev]);
              return added.length;
            }}
          />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.addSupplier}</span>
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
                <th className="py-3 px-4">{copy.colCompany}</th>
                <th className="py-3 px-4">{copy.colContact}</th>
                <th className="py-3 px-4">{copy.colOrders}</th>
                <th className="py-3 px-4">{copy.colTotal}</th>
                <th className="py-3 px-4">{copy.colBalance}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-surface-container-low/40">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-on-surface">{s.companyName}</p>
                        <p className="text-xs text-on-surface-variant">{s.address || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-on-surface">{s.contactPerson || '—'}</p>
                    <p className="text-xs text-on-surface-variant inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {s.phone}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">{s.purchasesCount}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">{formatDzd(s.totalPurchasedDzd, locale)}</td>
                  <td className="py-3.5 px-4 font-mono font-bold tabular-nums">
                    <span className={s.balanceDueDzd > 0 ? 'text-warning' : 'text-success'}>
                      {formatDzd(s.balanceDueDzd, locale)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.modalTitle}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3">
              <div>
                <label htmlFor="sup-company" className="block text-xs font-semibold mb-1">{copy.labelCompany}</label>
                <input
                  id="sup-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sup-contact" className="block text-xs font-semibold mb-1">{copy.labelContact}</label>
                <input
                  id="sup-contact"
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sup-phone" className="block text-xs font-semibold mb-1">{copy.labelPhone}</label>
                <input
                  id="sup-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sup-addr" className="block text-xs font-semibold mb-1">{copy.labelAddress}</label>
                <input
                  id="sup-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sup-notes" className="block text-xs font-semibold mb-1">{copy.labelNotes}</label>
                <textarea
                  id="sup-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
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
