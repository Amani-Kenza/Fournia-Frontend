import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Cake,
  CheckCircle2,
  ChevronRight,
  Cookie,
  History,
  Layers,
  Package,
  PauseCircle,
  Plus,
  QrCode,
  Search,
  SearchX,
  ShoppingCart,
  Sparkles,
  Trash2,
  UserPlus,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { PaymentMethod, PriceLevel, SaleRecord } from '../types';

type PosIconKind = 'fondant' | 'chocolate' | 'packaging' | 'decor' | 'tools';

interface PosCategoryItem {
  id: string;
  nameFr: string;
  nameAr: string;
}

interface PosUnit {
  id: string;
  label: string;
  factor: number;
  retail: number;
  wholesale: number;
}

interface PosProduct {
  id: string;
  nameFr: string;
  nameAr: string;
  sku: string;
  barcode: string;
  categoryId: string;
  category: PosIconKind;
  stock: number;
  stockUnit: string;
  soldQty: number;
  imageUrl?: string;
  units: PosUnit[];
}

interface CartLine {
  productId: string;
  unitId: string;
  qty: number;
  discount: number;
  isCustom?: boolean;
  customName?: string;
  customPrice?: number;
}

const POS_PRODUCTS: PosProduct[] = [];

const POS_CUSTOMERS: Array<{ id: string; name: string; defaultTier: PriceLevel }> = [
  { id: 'walkin', name: 'Client comptoir', defaultTier: 'retail' },
];

type PosPayMethod = 'Cash' | 'Card (CIB)' | 'Bank Transfer' | 'Mixed' | 'Partial' | 'Customer Credit';

const getCatIcon = (category: PosIconKind) => {
  switch (category) {
    case 'packaging':
      return { Icon: Package, cls: 'bg-primary-container text-on-primary-container' };
    case 'fondant':
      return { Icon: Layers, cls: 'bg-secondary-container text-on-secondary-container' };
    case 'chocolate':
      return { Icon: Cookie, cls: 'bg-primary-container text-on-primary-container' };
    case 'decor':
      return { Icon: Sparkles, cls: 'bg-tertiary-container text-on-tertiary-container' };
    case 'tools':
      return { Icon: Wrench, cls: 'bg-surface-container-high text-on-surface' };
  }
};

interface PosPageProps {
  onSaleCompleted?: (sale: SaleRecord) => void;
}

export const PosPage: React.FC<PosPageProps> = ({ onSaleCompleted }) => {
  const { locale, isRtl } = useI18n();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const barcodeRef = useRef<HTMLInputElement | null>(null);
  const customerRef = useRef<HTMLSelectElement | null>(null);

  const [products, setProducts] = useState<PosProduct[]>(POS_PRODUCTS);
  const [backendCategories, setBackendCategories] = useState<PosCategoryItem[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; defaultTier: PriceLevel }>>(POS_CUSTOMERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [activeCat, setActiveCat] = useState<string>('all');
  const [priceTier, setPriceTier] = useState<PriceLevel>('retail');
  const [customerId, setCustomerId] = useState('walkin');
  const [orderDiscount, setOrderDiscount] = useState(0);
  const paymentMethod: PosPayMethod = 'Cash';
  const [amountPaid, setAmountPaid] = useState<number>(0);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [cashSessionStatus, setCashSessionStatus] = useState<'open' | 'closed' | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickPrice, setQuickPrice] = useState<string>('');
  const [quickQty, setQuickQty] = useState<number>(1);

  const [heldSales, setHeldSales] = useState<Array<{ id: string; items: CartLine[] }>>([]);

  const [toast, setToast] = useState<{ msg: string; type: 'warning' | 'success' | 'error' } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Confirmation & print modal disabled for now (no printer connected)
  // const [dialogOpen, setDialogOpen] = useState(false);
  // const [dialogSuccess, setDialogSuccess] = useState(false);
  // const [dialogFailed, setDialogFailed] = useState(false);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'نقطة البيع',
            searchPlaceholder: 'البحث بالاسم أو رمز SKU...',
            barcodePlaceholder: 'مسح الباركود + Enter',
            all: 'الكل',
            fondant: 'عجينة السكر',
            chocolate: 'الشوكولاتة',
            packaging: 'التغليف',
            decor: 'تزيين الكعك',
            tools: 'الأدوات والقوالب',
            outOfStock: 'نفد المخزون',
            add: 'إضافة',
            notFoundTitle: 'المنتج غير موجود',
            notFoundDesc: 'لا يوجد منتج مطابق لهذا الاسم أو رمز SKU أو الباركود.',
            clearSearch: 'مسح البحث',
            retail: 'تجزئة',
            wholesale: 'جملة',
            holdSale: 'تعليق',
            held: 'معلق',
            clearCart: 'إفراغ',
            emptyCart: 'السلة فارغة',
            emptyCartDesc: 'امسح الباركود أو انقر على منتج لبدء طلب جديد.',
            subtotal: 'المجموع الفرعي',
            discount: 'تخفيض الطلب',
            total: 'الإجمالي',
            payMethod: 'طريقة الدفع',
            amountPaid: 'المبلغ المدفوع (د.ج)',
            changeDue: 'الباقي للعميل',
            remaining: 'المتبقي (دين)',
            completePay: 'إتمام الدفع',
            confirmTitle: 'تأكيد الدفع',
            customer: 'العميل',
            method: 'الطريقة',
            totalDue: 'المبلغ المستحق',
            cancel: 'إلغاء',
            confirmPrint: 'تأكيد وطباعة',
            saleDone: 'تم البيع بنجاح · #REC-4109',
            saleDoneDesc: 'تم تحديث المخزون وإرسال الوصل للطابعة الحرارية.',
            newSale: 'بدء بيع جديد',
          }
        : {
            home: 'Accueil',
            title: 'Point de Vente',
            searchPlaceholder: 'Rechercher par nom ou SKU...',
            barcodePlaceholder: 'Scanner code-barres + Entrée',
            all: 'Tous',
            fondant: 'Pâte à sucre',
            chocolate: 'Chocolat',
            packaging: 'Emballage',
            decor: 'Décoration',
            tools: 'Outils & Moules',
            outOfStock: 'Rupture',
            add: 'Ajouter',
            notFoundTitle: 'Produit introuvable',
            notFoundDesc: 'Aucun article ne correspond à ce nom, SKU ou code-barres.',
            clearSearch: 'Effacer la recherche',
            retail: 'Détail',
            wholesale: 'Gros',
            holdSale: 'Mettre en attente',
            held: 'En attente',
            clearCart: 'Vider panier',
            emptyCart: 'Panier vide',
            emptyCartDesc: 'Scannez un code-barres ou cliquez sur un produit pour démarrer.',
            subtotal: 'Sous-total',
            discount: 'Remise commande',
            total: 'Total',
            payMethod: 'Mode de paiement',
            amountPaid: 'Montant encaissé (DZD)',
            changeDue: 'Monnaie à rendre',
            remaining: 'Reste dû',
            completePay: 'Encaisser la vente',
            confirmTitle: 'Confirmer le paiement',
            customer: 'Client',
            method: 'Mode',
            totalDue: 'Total dû',
            cancel: 'Annuler',
            confirmPrint: 'Confirmer & imprimer',
            saleDone: 'Vente validée · #REC-4109',
            saleDoneDesc: 'Stock mis à jour et ticket envoyé à l’imprimante thermique.',
            newSale: 'Nouvelle vente',
          },
    [locale]
  );

  useEffect(() => {
    barcodeRef.current?.focus();
    if (!getAuthToken()) return;

    Promise.all([
      api.listProducts().catch(() => ({ data: [] })),
      api.listInventoryBalances().catch(() => []),
      api.listCustomers().catch(() => []),
      api.listCategories().catch(() => []),
      api.listCashSessions().catch(() => []),
      api.getReport('product_performance', 'this_month').catch(() => []),
    ]).then(([prodRes, balRes, custRes, catRes, cashRes, perfRes]) => {
      const soldMap = new Map<string, number>();
      if (Array.isArray(perfRes)) {
        perfRes.forEach((r: any) => {
          const pid = String(r.product?.id || r.product_id || '');
          if (pid) soldMap.set(pid, Number(r.qty_base ?? 0));
        });
      }
      if (Array.isArray(cashRes) && cashRes.length > 0) {
        setCashSessionStatus((cashRes[0] as any)?.status === 'open' ? 'open' : 'closed');
      } else {
        setCashSessionStatus('closed');
      }
      if (Array.isArray(catRes)) {
        setBackendCategories(
          catRes
            .filter((c: any) => c.is_active !== false)
            .map((c: any) => ({
              id: String(c.id),
              nameFr: String(c.name_fr || c.name || ''),
              nameAr: String(c.name_ar || c.name_fr || ''),
            }))
        );
      }
      const balMap = new Map<string, number>();
      if (Array.isArray(balRes)) {
        balRes.forEach((b: any) => {
          const pid = String(b.product_id || b.product?.id || '');
          if (pid) balMap.set(pid, (balMap.get(pid) ?? 0) + Number(b.quantity_base ?? 0));
        });
      }
      const rawProds = Array.isArray((prodRes as any)?.data) ? (prodRes as any).data : Array.isArray(prodRes) ? prodRes : [];
      const mapped: PosProduct[] = rawProds
        .filter((p: any) => p.is_active !== false && !p.is_archived)
        .map((p: any) => {
          const unitLabel = p.base_unit?.code || p.baseUnit?.code || 'pcs';
          const catRaw = String(p.category?.code || '').toLowerCase();
          const category: PosIconKind =
            catRaw.includes('fond') ? 'fondant'
            : catRaw.includes('choc') ? 'chocolate'
            : catRaw.includes('dec') ? 'decor'
            : catRaw.includes('tool') || catRaw.includes('outil') ? 'tools'
            : 'packaging';
          return {
            id: String(p.id),
            nameFr: String(p.name_fr || p.name || ''),
            nameAr: String(p.name_ar || p.name_fr || ''),
            sku: String(p.sku || ''),
            barcode: String(p.barcode || ''),
            categoryId: String(p.category_id || p.category?.id || ''),
            category,
            stock: balMap.get(String(p.id)) ?? 0,
            stockUnit: unitLabel,
            soldQty: soldMap.get(String(p.id)) ?? 0,
            imageUrl: p.image_url || undefined,
            units: [
              {
                id: String(p.base_unit_id || 'base'),
                label: unitLabel,
                retail: Number(p.retail_price_dzd ?? 0),
                wholesale: Number(p.wholesale_price_dzd ?? p.retail_price_dzd ?? 0),
              },
            ],
          };
        });
      mapped.sort((a, b) => b.soldQty - a.soldQty);
      setProducts(mapped);

      if (Array.isArray(custRes) && custRes.length > 0) {
        setCustomers([
          { id: 'walkin', name: 'Client comptoir', defaultTier: 'retail' },
          ...custRes.map((c: any) => ({
            id: String(c.id),
            name: String(c.name || ''),
            defaultTier: (c.default_price_level === 'wholesale' ? 'wholesale' : 'retail') as PriceLevel,
          })),
        ]);
      }
    });
  }, []);

  const TOP_DEFAULT_LIMIT = 12;
  const isDefaultBrowse = !searchQuery.trim() && activeCat === 'all';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = activeCat === 'all' || p.categoryId === activeCat;
      const matchQ =
        !q ||
        p.nameFr.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return matchCat && matchQ;
    });
    return isDefaultBrowse ? list.slice(0, TOP_DEFAULT_LIMIT) : list;
  }, [products, activeCat, searchQuery, isDefaultBrowse]);

  const addToCart = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    if (prod.stock <= 0) {
      setToast({
        msg:
          locale === 'ar'
            ? `المخزون غير كافٍ: ${prod.nameAr} (0 ${prod.stockUnit})`
            : `Stock insuffisant : ${prod.nameFr} (0 ${prod.stockUnit} disponible).`,
        type: 'error',
      });
      return;
    }

    setCart((prev) => {
      const existing = prev.find((l) => l.productId === prod.id);
      if (existing) {
        return prev.map((l) => (l.productId === prod.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { productId: prod.id, unitId: prod.units[0].id, qty: 1, discount: 0 }];
    });
  };

  const handleAddQuickItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = quickName.trim();
    const price = Number(quickPrice);
    if (!name || Number.isNaN(price) || price < 0 || quickQty <= 0) return;

    setCart((prev) => [
      ...prev,
      {
        productId: `custom-${Date.now()}`,
        unitId: 'custom',
        qty: quickQty,
        discount: 0,
        isCustom: true,
        customName: name,
        customPrice: price,
      },
    ]);
    setQuickName('');
    setQuickPrice('');
    setQuickQty(1);
    setQuickOpen(false);
  };

  const subtotalDzd = useMemo(
    () =>
      cart.reduce((sum, item) => {
        if (item.isCustom) {
          return sum + Math.max(0, (item.customPrice ?? 0) * item.qty - item.discount);
        }
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) return sum;
        const unit = prod.units.find((u) => u.id === item.unitId) ?? prod.units[0];
        const unitPrice = priceTier === 'retail' ? unit.retail : unit.wholesale;
        return sum + Math.max(0, unitPrice * item.qty - item.discount);
      }, 0),
    [cart, priceTier, products]
  );

  const totalDzd = Math.max(0, subtotalDzd - orderDiscount);
  const diffDzd = amountPaid - totalDzd;

  const handleConfirmSale = async () => {
    if (cart.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    const customer = customers.find((c) => c.id === customerId) ?? customers[0];
    const methodMapped: PaymentMethod = 'cash';
    const effectivePaidDzd = amountPaid > 0 ? Math.min(amountPaid, totalDzd) : totalDzd;

    const finalizeLocalSale = (saleRecord: SaleRecord) => {
      const soldByProduct = new Map<string, number>();
      cart.forEach((line) => {
        if (!line.isCustom) {
          soldByProduct.set(line.productId, (soldByProduct.get(line.productId) ?? 0) + line.qty);
        }
      });
      setProducts((prev) =>
        prev.map((p) => {
          const sold = soldByProduct.get(p.id);
          return sold ? { ...p, stock: Math.max(0, p.stock - sold) } : p;
        })
      );
      onSaleCompleted?.(saleRecord);
      setCart([]);
      setOrderDiscount(0);
      setAmountPaid(0);
      setToast({ msg: copy.saleDone, type: 'success' });
    };

    if (getAuthToken()) {
      try {
        const created: any = await api.createSale({
          customer_id: customer.id !== 'walkin' ? customer.id : null,
          customer_name: customer.name,
          price_level: priceTier,
          discount_dzd: orderDiscount,
          items: cart.map((line) =>
            line.isCustom
              ? {
                  custom_name: line.customName,
                  unit_price_dzd: line.customPrice ?? 0,
                  price_level: priceTier,
                  quantity: line.qty,
                  discount_dzd: line.discount,
                }
              : {
                  product_id: line.productId,
                  unit_id: line.unitId !== 'base' ? line.unitId : undefined,
                  price_level: priceTier,
                  quantity: line.qty,
                  discount_dzd: line.discount,
                }
          ),
          payments: effectivePaidDzd > 0 ? [{ method: methodMapped, amount_dzd: effectivePaidDzd }] : [],
        });

        const saleRecord: SaleRecord = {
          id: String(created?.id || `sale-${Date.now()}`),
          invoiceNumber: String(created?.invoice_number || 'FAC-NEW'),
          customerName: String(created?.customer_name || customer.name),
          priceLevel: priceTier,
          status: 'completed',
          paymentStatus: (created?.payment_status || (effectivePaidDzd >= totalDzd ? 'paid' : effectivePaidDzd > 0 ? 'partial' : 'unpaid')) as any,
          subtotalDzd: Number(created?.subtotal_dzd ?? subtotalDzd),
          discountDzd: Number(created?.discount_dzd ?? orderDiscount),
          totalDzd: Number(created?.total_dzd ?? totalDzd),
          paidDzd: Number(created?.paid_dzd ?? effectivePaidDzd),
          balanceDueDzd: Number(created?.balance_due_dzd ?? Math.max(0, totalDzd - effectivePaidDzd)),
          payments: [{ method: methodMapped, amountDzd: effectivePaidDzd }],
          items: cart.map((line, i) => {
            if (line.isCustom) {
              const unitPrice = line.customPrice ?? 0;
              return {
                id: `si-${Date.now()}-${i}`,
                productId: line.productId,
                sku: 'LIBRE',
                nameFr: line.customName || 'Article',
                nameAr: line.customName || 'منتج',
                unitLabel: 'pcs',
                quantity: line.qty,
                unitPriceDzd: unitPrice,
                discountDzd: line.discount,
                lineTotalDzd: Math.max(0, unitPrice * line.qty - line.discount),
              };
            }
            const prod = products.find((p) => p.id === line.productId)!;
            const unit = prod.units.find((u) => u.id === line.unitId) ?? prod.units[0];
            const unitPrice = priceTier === 'retail' ? unit.retail : unit.wholesale;
            return {
              id: `si-${Date.now()}-${i}`,
              productId: prod.id,
              sku: prod.sku,
              nameFr: prod.nameFr,
              nameAr: prod.nameAr,
              unitLabel: unit.label,
              quantity: line.qty,
              unitPriceDzd: unitPrice,
              discountDzd: line.discount,
              lineTotalDzd: Math.max(0, unitPrice * line.qty - line.discount),
            };
          }),
          createdAt: String(created?.created_at || new Date().toISOString()).slice(0, 16).replace('T', ' '),
        };
        finalizeLocalSale(saleRecord);
        setIsSubmitting(false);
        return;
      } catch (err: any) {
        setToast({ msg: err?.message || 'Erreur lors de la validation de la vente.', type: 'error' });
        setIsSubmitting(false);
        return;
      }
    }

    const saleRecord: SaleRecord = {
      id: `sale-${Date.now()}`,
      invoiceNumber: 'REC-4109',
      customerName: customer.name,
      priceLevel: priceTier,
      status: 'completed',
      paymentStatus: effectivePaidDzd >= totalDzd ? 'paid' : effectivePaidDzd > 0 ? 'partial' : 'unpaid',
      subtotalDzd,
      discountDzd: orderDiscount,
      totalDzd,
      paidDzd: effectivePaidDzd,
      balanceDueDzd: Math.max(0, totalDzd - effectivePaidDzd),
      payments: [{ method: methodMapped, amountDzd: effectivePaidDzd }],
      items: cart.map((line, i) => {
        if (line.isCustom) {
          const unitPrice = line.customPrice ?? 0;
          return {
            id: `si-${Date.now()}-${i}`,
            productId: line.productId,
            sku: 'LIBRE',
            nameFr: line.customName || 'Article',
            nameAr: line.customName || 'منتج',
            unitLabel: 'pcs',
            quantity: line.qty,
            unitPriceDzd: unitPrice,
            discountDzd: line.discount,
            lineTotalDzd: Math.max(0, unitPrice * line.qty - line.discount),
          };
        }
        const prod = products.find((p) => p.id === line.productId)!;
        const unit = prod.units.find((u) => u.id === line.unitId) ?? prod.units[0];
        const unitPrice = priceTier === 'retail' ? unit.retail : unit.wholesale;
        return {
          id: `si-${Date.now()}-${i}`,
          productId: prod.id,
          sku: prod.sku,
          nameFr: prod.nameFr,
          nameAr: prod.nameAr,
          unitLabel: unit.label,
          quantity: line.qty,
          unitPriceDzd: unitPrice,
          discountDzd: line.discount,
          lineTotalDzd: Math.max(0, unitPrice * line.qty - line.discount),
        };
      }),
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    finalizeLocalSale(saleRecord);
    setIsSubmitting(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        customerRef.current?.focus();
      } else if (e.key === 'F8') {
        e.preventDefault();
        handleConfirmSale();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const categories: Array<{ key: string; label: string }> = [
    { key: 'all', label: copy.all },
    ...backendCategories.map((c) => ({
      key: c.id,
      label: locale === 'ar' ? c.nameAr : c.nameFr,
    })),
  ];

  return (
    <div className="-m-4 lg:-m-6 grid grid-cols-1 xl:grid-cols-12 items-stretch xl:h-[calc(100vh-64px)] xl:overflow-hidden">
      {/* LEFT / MAIN AREA (7 cols) */}
      <section aria-label="Product catalog" className="xl:col-span-7 p-4 lg:p-5 flex flex-col gap-4 xl:h-full xl:min-h-0 xl:overflow-hidden">
        {/* Compact Header + Inline Toast */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-on-surface-variant">
              <span>{copy.home}</span>
              <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
              <span className="font-medium text-on-surface">{copy.title}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                {copy.title}
              </h1>
              {cashSessionStatus && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    cashSessionStatus === 'open'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      cashSessionStatus === 'open' ? 'bg-success' : 'bg-warning'
                    }`}
                  />
                  {cashSessionStatus === 'open'
                    ? locale === 'ar'
                      ? 'الصندوق مفتوح'
                      : 'Caisse ouverte'
                    : locale === 'ar'
                      ? 'الصندوق مغلق'
                      : 'Caisse fermée'}
                </span>
              )}
            </div>
          </div>

          {toast && (
            <div
              role="status"
              className={`flex items-center gap-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant border-l-4 px-3.5 py-2 shadow-sm ${
                toast.type === 'success'
                  ? 'border-l-success'
                  : toast.type === 'error'
                    ? 'border-l-error'
                    : 'border-l-warning'
              }`}
            >
              <AlertCircle
                className={`w-4 h-4 shrink-0 ${
                  toast.type === 'success'
                    ? 'text-on-success-container'
                    : toast.type === 'error'
                      ? 'text-error'
                      : 'text-on-warning-container'
                }`}
              />
              <span className="text-xs font-medium text-on-surface">{toast.msg}</span>
              <button type="button" onClick={() => setToast(null)} className="text-on-surface-variant hover:text-on-surface">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Search & Barcode Scanner Bar + Quick Add Button */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex flex-col gap-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 relative flex items-center">
              <Search className={`w-4 h-4 text-on-surface-variant absolute ${isRtl ? 'right-3' : 'left-3'} pointer-events-none`} />
              <input
                ref={searchRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchPlaceholder}
                className={`h-10 w-full rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>
            <div className="sm:col-span-4 relative flex items-center">
              <QrCode className={`w-4 h-4 text-primary absolute ${isRtl ? 'right-3' : 'left-3'} pointer-events-none`} />
              <input
                ref={barcodeRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const code = barcodeInput.trim();
                    const found = products.find(
                      (p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase()
                    );
                    if (found) {
                      addToCart(found.id);
                      setBarcodeInput('');
                    } else if (code) {
                      setToast({ msg: `Barcode "${code}" not found in catalog.`, type: 'warning' });
                    }
                  }
                }}
                placeholder={copy.barcodePlaceholder}
                aria-label={copy.barcodePlaceholder}
                className={`h-10 w-full rounded-lg bg-surface-container-low border border-outline-variant font-mono text-[13px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="h-10 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary-container/60 text-primary px-3 text-xs font-semibold hover:bg-primary-container"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{locale === 'ar' ? 'منتج سريع' : 'Article rapide'}</span>
              </button>
            </div>
          </div>

          {quickOpen && (
            <form onSubmit={handleAddQuickItem} className="pt-2 border-t border-outline-variant grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {locale === 'ar' ? 'اسم المنتج' : 'Nom du produit'}
                </label>
                <input
                  type="text"
                  required
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder={locale === 'ar' ? 'مثال: علبة تغليف' : 'Ex: Emballage spécial'}
                  className="h-9 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {locale === 'ar' ? 'السعر (د.ج)' : 'Prix (DZD)'}
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={quickPrice}
                  onChange={(e) => setQuickPrice(e.target.value)}
                  placeholder="0"
                  className="h-9 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {locale === 'ar' ? 'الكمية' : 'Qté'}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step="any"
                  value={quickQty}
                  onChange={(e) => setQuickQty(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="h-9 w-full rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
                >
                  {copy.add}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div role="tablist" aria-label="Product categories" className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCat(cat.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeCat === cat.key
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product Grid or Empty State (independently scrollable) */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          {isDefaultBrowse && products.length > TOP_DEFAULT_LIMIT && (
            <p className="text-[11px] text-on-surface-variant mb-2.5">
              {locale === 'ar'
                ? `عرض أكثر ${TOP_DEFAULT_LIMIT} منتجاً استخداماً من أصل ${products.length} — استخدم البحث لعرض الكل.`
                : `Affichage des ${TOP_DEFAULT_LIMIT} produits les plus utilisés sur ${products.length} — utilisez la recherche ou les catégories pour voir plus.`}
            </p>
          )}
          {filteredProducts.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center">
              <SearchX className="w-5 h-5" />
            </div>
            <p className="font-headline text-base font-semibold text-on-surface">{copy.notFoundTitle}</p>
            <p className="text-xs text-on-surface-variant">{copy.notFoundDesc}</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCat('all');
              }}
              className="mt-1 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface px-3.5 py-1.5 text-xs font-medium hover:bg-surface-container-low"
            >
              {copy.clearSearch}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredProducts.map((p) => {
              const unit = p.units[0];
              const outOfStock = p.stock <= 0;
              const { Icon, cls } = getCatIcon(p.category);
              const name = locale === 'ar' ? p.nameAr : p.nameFr;
              return (
                <article
                  key={p.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex flex-col gap-2.5"
                >
                  <div className="flex items-start gap-3">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={name}
                        className="w-12 h-12 rounded-lg object-cover border border-outline-variant shrink-0"
                      />
                    ) : (
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center border border-outline-variant shrink-0 ${cls}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-on-surface leading-snug truncate">{name}</h3>
                      <p className="font-mono text-xs text-on-surface-variant mt-0.5">{p.sku}</p>
                      <span
                        className={`inline-block mt-1 text-[11px] font-semibold rounded-full px-2 py-0.5 ${
                          outOfStock
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-success-container text-on-success-container'
                        }`}
                      >
                        {outOfStock ? copy.outOfStock : `${p.stock} ${p.stockUnit}`}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                    <div>
                      <p className="text-sm font-bold text-primary tabular-nums">
                        {formatDzd(priceTier === 'retail' ? unit.retail : unit.wholesale, locale)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(p.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        outOfStock
                          ? 'bg-surface-container text-on-surface-variant'
                          : 'bg-primary text-on-primary hover:opacity-95'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{copy.add}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </div>
      </section>

      {/* RIGHT / ORDER PANEL (5 cols, fixed full-height, non-scrollable sidebar) */}
      <aside
        aria-label="Current order"
        className="xl:col-span-5 bg-surface-container-lowest border-t xl:border-t-0 xl:border-l border-outline-variant flex flex-col justify-between xl:h-full xl:min-h-0 overflow-hidden"
      >
        {/* Cart Utility Actions */}
        <div className="p-3.5 border-b border-outline-variant flex flex-col gap-3 bg-surface-container-low/40 shrink-0">

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) return;
                  setHeldSales((prev) => [...prev, { id: `HOLD-0${prev.length + 1}`, items: cart }]);
                  setCart([]);
                  setToast({ msg: 'Current sale placed on hold.', type: 'success' });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface px-2.5 py-1 text-xs font-medium hover:bg-surface-container-low"
              >
                <PauseCircle className="w-3.5 h-3.5 text-on-surface-variant" />
                <span>{copy.holdSale}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (heldSales.length === 0) return;
                  const last = heldSales[heldSales.length - 1];
                  setCart(last.items);
                  setHeldSales((prev) => prev.slice(0, -1));
                  setToast({ msg: `Restored held sale ${last.id}.`, type: 'success' });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-secondary-container text-on-secondary-container px-2.5 py-1 text-xs font-semibold hover:opacity-90"
              >
                <History className="w-3.5 h-3.5" />
                <span>
                  {copy.held} ({heldSales.length})
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setCart([]);
                setOrderDiscount(0);
              }}
              className="inline-flex items-center gap-1 rounded-lg text-error hover:bg-error-container/50 px-2 py-1 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{copy.clearCart}</span>
            </button>
          </div>
        </div>

        {/* Cart Items List */}
        {cart.length === 0 ? (
          <div className="flex-1 py-10 px-4 text-center flex flex-col items-center justify-center gap-2">
            <div className="w-11 h-11 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-on-surface">{copy.emptyCart}</p>
            <p className="text-xs text-on-surface-variant">{copy.emptyCartDesc}</p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 divide-y divide-outline-variant overflow-y-auto px-3.5">
            {cart.map((item, idx) => {
              if (item.isCustom) {
                const unitPrice = item.customPrice ?? 0;
                const lineTotal = Math.max(0, unitPrice * item.qty - item.discount);
                return (
                  <div key={`${item.productId}-${idx}`} className="py-3 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface">{item.customName}</p>
                        <p className="text-xs text-on-surface-variant tabular-nums">
                          {formatDzd(unitPrice, locale)} / pcs
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-on-surface-variant hover:text-error p-1 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-container-low text-on-surface-variant">
                        {locale === 'ar' ? 'سريع' : 'Article rapide'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((l, i) => (i === idx && l.qty > 1 ? { ...l, qty: l.qty - 1 } : l))
                            )
                          }
                          className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low flex items-center justify-center"
                        >
                          -
                        </button>
                        <span className="font-mono text-xs w-7 text-center tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, qty: l.qty + 1 } : l))
                            )
                          }
                          className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-bold text-on-surface tabular-nums">
                        {formatDzd(lineTotal, locale)}
                      </span>
                    </div>
                  </div>
                );
              }
              const p = products.find((x) => x.id === item.productId);
              if (!p) return null;
              const unit = p.units.find((u) => u.id === item.unitId) ?? p.units[0];
              const unitPrice = priceTier === 'retail' ? unit.retail : unit.wholesale;
              const lineTotal = Math.max(0, unitPrice * item.qty - item.discount);
              return (
                <div key={`${item.productId}-${idx}`} className="py-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface">
                        {locale === 'ar' ? p.nameAr : p.nameFr}
                      </p>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {formatDzd(unitPrice, locale)} / {unit.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-on-surface-variant hover:text-error p-1 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <select
                      aria-label="Selling unit"
                      value={unit.id}
                      onChange={(e) =>
                        setCart((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, unitId: e.target.value } : l))
                        )
                      }
                      className="h-8 rounded-lg bg-surface-container-low border border-outline-variant px-2 text-xs text-on-surface"
                    >
                      {p.units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((l, i) => (i === idx && l.qty > 1 ? { ...l, qty: l.qty - 1 } : l))
                          )
                        }
                        className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low flex items-center justify-center"
                      >
                        -
                      </button>
                      <span className="font-mono text-xs w-7 text-center tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((l, i) => (i === idx ? { ...l, qty: l.qty + 1 } : l))
                          )
                        }
                        className="w-7 h-7 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-sm font-bold text-on-surface tabular-nums">
                      {formatDzd(lineTotal, locale)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Order Summary & Payment */}
        <div className="p-3.5 border-t border-outline-variant bg-surface-container-low/30 flex flex-col gap-3 shrink-0">
          <div className="flex items-center justify-between">
            <span className="font-headline text-base font-semibold text-on-surface">{copy.total}</span>
            <span className="font-headline text-[22px] font-bold text-primary tabular-nums">
              {formatDzd(totalDzd, locale)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-on-surface">
                {copy.amountPaid}
              </span>
              <input
                type="number"
                min={0}
                step={50}
                value={amountPaid}
                onChange={(e) => setAmountPaid(Number(e.target.value || 0))}
                className="h-12 rounded-lg bg-surface-container-lowest border-2 border-primary/50 px-3.5 font-mono text-lg font-bold text-primary tabular-nums shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-on-surface">
                {diffDzd >= 0 ? copy.changeDue : copy.remaining}
              </span>
              <input
                type="text"
                readOnly
                value={formatDzd(Math.abs(diffDzd), locale)}
                className={`h-12 rounded-lg bg-surface-container-low/60 border-2 border-outline-variant px-3.5 font-mono text-lg font-bold tabular-nums focus:outline-none ${
                  diffDzd >= 0 ? 'text-on-success-container' : 'text-error'
                }`}
              />
            </label>
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || isSubmitting}
            onClick={handleConfirmSale}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-on-primary px-4 py-3 text-sm font-semibold hover:opacity-95 disabled:opacity-50"
          >
            <Wallet className="w-5 h-5" />
            <span>{copy.completePay}</span>
          </button>
        </div>
      </aside>

      {/* Payment Confirmation & Print Dialog — commented out for now (no printer connected)
      {dialogOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xl w-full max-w-md overflow-hidden">
            <header className="px-6 pt-5 pb-4 border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-base font-semibold text-on-surface">{copy.confirmTitle}</h2>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="w-8 h-8 rounded-lg text-on-surface-variant hover:bg-surface-container-low flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {!dialogSuccess ? (
              <>
                <div className="px-6 py-5 flex flex-col gap-4">
                  <div className="rounded-lg bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-on-surface-variant">{copy.customer}</span>
                      <span className="font-semibold text-on-surface">
                        {POS_CUSTOMERS.find((c) => c.id === customerId)?.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-on-surface-variant">{copy.method}</span>
                      <span className="font-semibold text-on-surface">{paymentMethod}</span>
                    </div>
                    <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
                      <span className="text-sm font-semibold text-on-surface">{copy.totalDue}</span>
                      <span className="font-headline text-lg font-bold text-primary tabular-nums">
                        {formatDzd(totalDzd, locale)}
                      </span>
                    </div>
                  </div>

                  {dialogFailed && (
                    <div className="rounded-lg bg-error-container border border-error/25 px-3.5 py-3 flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-on-error-container shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-on-error-container">Payment authorization failed</p>
                        <p className="text-xs text-on-error-container">Card terminal timed out. Retry or switch to Cash.</p>
                      </div>
                    </div>
                  )}
                </div>

                <footer className="px-6 py-4 bg-surface-container-low/50 border-t border-outline-variant flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDialogFailed(true)}
                    className="text-xs font-semibold text-error hover:underline px-2 py-1"
                  >
                    Simulate failure
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDialogOpen(false)}
                      className="rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface px-4 py-2 text-xs font-semibold hover:bg-surface-container-low"
                    >
                      {copy.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmSale}
                      className="rounded-lg bg-primary text-on-primary px-4 py-2 text-xs font-semibold hover:opacity-95"
                    >
                      {copy.confirmPrint}
                    </button>
                  </div>
                </footer>
              </>
            ) : (
              <>
                <div className="px-6 py-6 text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-headline text-lg font-semibold text-on-surface">{copy.saleDone}</h3>
                  <p className="text-xs text-on-surface-variant">{copy.saleDoneDesc}</p>
                </div>
                <footer className="px-6 py-4 bg-surface-container-low/50 border-t border-outline-variant flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDialogOpen(false);
                      setCart([]);
                      setOrderDiscount(0);
                      setToast({ msg: copy.saleDone, type: 'success' });
                    }}
                    className="rounded-lg bg-primary text-on-primary px-4 py-2 text-xs font-semibold hover:opacity-95"
                  >
                    {copy.newSale}
                  </button>
                </footer>
              </>
            )}
          </div>
        </div>
      )}
      */}
    </div>
  );
};
