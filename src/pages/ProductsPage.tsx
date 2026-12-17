import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  Upload,
  Plus,
  Search,
  ArrowUpDown,
  Eye,
  Pencil,
  Trash2,
  Package,
  Layers,
  Sparkles,
  Wrench,
  Cookie,
  X,
} from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { Product, ProductCategory } from '../types';
import { ProductFormPage } from './ProductFormPage';

const INITIAL_PRODUCTS: Product[] = [];

const CATEGORIES: ProductCategory[] = [
  'Packaging',
  'Fondant & Paste',
  'Chocolate',
  'Cake Decoration',
  'Tools & Moulds',
];

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type StatusFilter = 'all' | 'Active' | 'Inactive';
type ViewMode = 'list' | 'create' | 'edit';

const getCategoryMeta = (category: ProductCategory) => {
  switch (category) {
    case 'Packaging':
      return {
        fr: 'Emballage',
        ar: 'التغليف',
        bg: 'bg-warning-container text-on-warning-container',
        Icon: Package,
      };
    case 'Fondant & Paste':
      return {
        fr: 'Pâte à sucre & Pâtes',
        ar: 'عجينة السكر والمعاجين',
        bg: 'bg-primary-container text-on-primary-container',
        Icon: Layers,
      };
    case 'Chocolate':
      return {
        fr: 'Chocolat',
        ar: 'الشوكولاتة',
        bg: 'bg-secondary-container text-on-secondary-container',
        Icon: Cookie,
      };
    case 'Cake Decoration':
      return {
        fr: 'Décoration Gâteaux',
        ar: 'تزيين الكعك',
        bg: 'bg-tertiary-container text-on-tertiary-container',
        Icon: Sparkles,
      };
    case 'Tools & Moulds':
      return {
        fr: 'Outils & Moules',
        ar: 'الأدوات والقوالب',
        bg: 'bg-surface-container-high text-on-surface',
        Icon: Wrench,
      };
    default:
      return {
        fr: String(category || 'Catégorie'),
        ar: String(category || 'الفئة'),
        bg: 'bg-primary-container text-on-primary-container',
        Icon: Package,
      };
  }
};

export const ProductsPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [dynamicCategories, setDynamicCategories] = useState<Array<{ id: string; nameFr: string; nameAr: string }>>([]);

  const mapBackendProduct = (p: any): Product => {
    const catName = String(p.category?.name_fr || p.category?.code || 'Packaging');
    const balances = Array.isArray(p.stock_balances) ? p.stock_balances : Array.isArray(p.stockBalances) ? p.stockBalances : [];
    const totalStock =
      balances.length > 0
        ? balances.reduce((sum: number, b: any) => sum + Number(b.quantity_base ?? 0), 0)
        : Number(p.stock_balance ?? p.stock ?? 0);
    const batches = Array.isArray(p.stock_batches) ? p.stock_batches : Array.isArray(p.stockBatches) ? p.stockBatches : [];
    const latestBatch = batches[0];
    return {
      id: String(p.id),
      sku: String(p.sku || ''),
      barcode: String(p.barcode || ''),
      nameFr: String(p.name_fr || ''),
      nameAr: String(p.name_ar || p.name_fr || ''),
      category: catName,
      brand: String(p.brand?.name || 'Fournia'),
      costDzd: Number(p.cost_dzd ?? 0),
      retailPriceDzd: Number(p.retail_price_dzd ?? 0),
      wholesalePriceDzd: Number(p.wholesale_price_dzd ?? 0),
      minPriceDzd: Number(p.min_price_dzd ?? 0),
      stock: totalStock,
      unit: String(p.base_unit?.code || p.baseUnit?.code || 'pcs'),
      minStock: Number(p.min_stock ?? 0),
      maxStock: p.max_stock != null ? Number(p.max_stock) : undefined,
      location: p.location || undefined,
      batchNumber: latestBatch?.batch_number || undefined,
      mfgDate: latestBatch?.mfg_date ? String(latestBatch.mfg_date).slice(0, 10) : undefined,
      expDate: latestBatch?.expiry_date ? String(latestBatch.expiry_date).slice(0, 10) : undefined,
      imageUrl: p.image_url || undefined,
      status: p.is_active === false ? 'Inactive' : 'Active',
      description: p.description || undefined,
    };
  };

  useEffect(() => {
    if (!getAuthToken()) return;
    Promise.all([
      api.listProducts().catch(() => null),
      api.listCategories().catch(() => []),
    ]).then(([res, cats]) => {
      if (res) {
        const rows = Array.isArray((res as any)?.data) ? (res as any).data : Array.isArray(res) ? res : [];
        setProducts(rows.map(mapBackendProduct));
      }
      if (Array.isArray(cats) && cats.length > 0) {
        setDynamicCategories(
          cats
            .filter((c: any) => c.is_active !== false)
            .map((c: any) => ({
              id: String(c.id),
              nameFr: String(c.name_fr || c.name || ''),
              nameAr: String(c.name_ar || c.name_fr || ''),
            }))
        );
      }
    });
  }, []);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            products: 'المنتجات',
            subtitle: 'إدارة كتالوج مستلزمات الحلويات، الأسعار (تجزئة/جملة)، وحالة المخزون.',
            exportCsv: 'تصدير CSV',
            importCsv: 'استيراد CSV',
            importTitle: 'استيراد المنتجات عبر CSV',
            importHint: 'الصق محتوى CSV أو اختر ملفاً (SKU, Barcode, Name FR, Name AR, Category, Cost, Retail, Wholesale, Stock, Unit)',
            importSubmit: 'استيراد الآن',
            addProduct: 'إضافة منتج',
            searchPlaceholder: 'البحث بالاسم، رمز SKU أو الباركود...',
            allCategories: 'كل الفئات',
            allStock: 'كل مستويات المخزون',
            inStock: 'متوفر في المخزون',
            lowStock: 'مخزون منخفض',
            outOfStock: 'نفد من المخزون',
            allStatuses: 'كل الحالات',
            activeOnly: 'النشطة فقط',
            inactiveOnly: 'غير النشطة فقط',
            colProduct: 'المنتج',
            colSku: 'SKU / الباركود',
            colCategory: 'الفئة',
            colCost: 'التكلفة',
            colRetail: 'التجزئة',
            colWholesale: 'الجملة',
            colStock: 'المخزون',
            colStatus: 'الحالة',
            colActions: 'إجراءات',
            active: 'نشط',
            inactive: 'غير نشط',
            noResults: 'لا توجد منتجات مطابقة لمعايير البحث.',
            modalCreate: 'إضافة منتج جديد',
            modalEdit: 'تعديل المنتج',
            modalView: 'تفاصيل المنتج',
            nameFr: 'الاسم (فرنسية)',
            nameAr: 'الاسم (عربية)',
            sku: 'رمز SKU',
            barcode: 'الباركود',
            category: 'الفئة',
            brand: 'العلامة التجارية',
            unit: 'الوحدة',
            cost: 'سعر التكلفة (د.ج)',
            retail: 'سعر التجزئة (د.ج)',
            wholesale: 'سعر الجملة (د.ج)',
            stock: 'الكمية الحالية',
            minStock: 'الحد الأدنى للتنبيه',
            status: 'الحالة',
            cancel: 'إلغاء',
            save: 'حفظ',
            close: 'إغلاق',
            deleteLabel: 'حذف المنتج',
            deleteConfirmTitle: 'تأكيد حذف المنتج',
            deleteConfirmDesc: 'سيتم أرشفة هذا المنتج وإخفاؤه من الكتالوج ونقطة البيع مع الحفاظ على سجل المبيعات.',
            confirmDelete: 'حذف',
          }
        : {
            home: 'Accueil',
            products: 'Produits',
            subtitle: 'Gérez votre catalogue de fournitures et ingrédients de gâteaux, tarifs détail/gros et niveaux de stock.',
            exportCsv: 'Exporter CSV',
            importCsv: 'Importer CSV',
            importTitle: 'Importer des produits (CSV)',
            importHint: 'Collez le CSV ou sélectionnez un fichier (SKU, Barcode, Name FR, Name AR, Category, Cost, Retail, Wholesale, Stock, Unit)',
            importSubmit: 'Importer',
            addProduct: 'Ajouter un produit',
            searchPlaceholder: 'Rechercher par nom, SKU ou code-barres...',
            allCategories: 'Toutes les catégories',
            allStock: 'Tous les niveaux de stock',
            inStock: 'En stock',
            lowStock: 'Stock faible',
            outOfStock: 'Rupture de stock',
            allStatuses: 'Tous les statuts',
            activeOnly: 'Actifs uniquement',
            inactiveOnly: 'Inactifs uniquement',
            colProduct: 'Produit',
            colSku: 'SKU / Code-barres',
            colCategory: 'Catégorie',
            colCost: 'Coût',
            colRetail: 'Détail',
            colWholesale: 'Gros',
            colStock: 'Stock',
            colStatus: 'Statut',
            colActions: 'Actions',
            active: 'Actif',
            inactive: 'Inactif',
            noResults: 'Aucun produit ne correspond aux filtres sélectionnés.',
            modalCreate: 'Ajouter un produit',
            modalEdit: 'Modifier le produit',
            modalView: 'Détails du produit',
            nameFr: 'Nom (Français)',
            nameAr: 'Nom (Arabe)',
            sku: 'SKU',
            barcode: 'Code-barres',
            category: 'Catégorie',
            brand: 'Marque',
            unit: 'Unité de base',
            cost: 'Coût (DZD)',
            retail: 'Prix Détail (DZD)',
            wholesale: 'Prix Gros (DZD)',
            stock: 'Stock actuel',
            minStock: 'Seuil alerte stock',
            status: 'Statut',
            cancel: 'Annuler',
            save: 'Enregistrer',
            close: 'Fermer',
            deleteLabel: 'Supprimer le produit',
            deleteConfirmTitle: 'Supprimer ce produit ?',
            deleteConfirmDesc: 'Le produit sera archivé et masqué du catalogue et du POS tout en conservant l’historique des ventes.',
            confirmDelete: 'Supprimer',
          },
    [locale]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchesQuery =
          !q ||
          p.nameFr.toLowerCase().includes(q) ||
          p.nameAr.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q);
        if (!matchesQuery) return false;

        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;

        if (stockFilter === 'out_of_stock' && p.stock > 0) return false;
        if (stockFilter === 'low_stock' && (p.stock === 0 || p.stock > p.minStock)) return false;
        if (stockFilter === 'in_stock' && p.stock <= p.minStock) return false;

        return true;
      })
      .sort((a, b) => {
        const nameA = locale === 'ar' ? a.nameAr : a.nameFr;
        const nameB = locale === 'ar' ? b.nameAr : b.nameFr;
        return sortAsc ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      });
  }, [products, search, categoryFilter, stockFilter, statusFilter, sortAsc, locale]);

  const openCreatePage = () => {
    setEditingProduct(null);
    setViewMode('create');
  };

  const openEditPage = (product: Product) => {
    setEditingProduct(product);
    setViewMode('edit');
  };

  const handleSaveProduct = async (saved: Product) => {
    let finalProduct = saved;
    if (getAuthToken()) {
      const [cats, units]: [any[], any[]] = await Promise.all([
        api.listCategories(),
        api.listUnits().catch(() => []),
      ]);
      const matchedCat =
        cats.find((c: any) => String(c.name_fr || '').toLowerCase() === String(saved.category || '').toLowerCase()) ||
        cats.find((c: any) => String(c.name_fr || '').toLowerCase().includes(String(saved.category || '').toLowerCase().split(' ')[0])) ||
        cats[0];
      if (!matchedCat?.id) {
        throw new Error(locale === 'ar' ? 'يرجى إنشاء فئة أولاً.' : 'Veuillez créer une catégorie avant d’ajouter un produit.');
      }
      const matchedUnit =
        units.find((u: any) => String(u.code || '').toLowerCase() === String(saved.unit || 'pcs').toLowerCase()) ||
        units[0];
      const payload = {
        sku: saved.sku,
        barcode: saved.barcode || null,
        name_fr: saved.nameFr,
        name_ar: saved.nameAr || saved.nameFr,
        description: saved.description || null,
        category_id: matchedCat.id,
        base_unit_id: matchedUnit?.id || undefined,
        cost_dzd: saved.costDzd,
        retail_price_dzd: saved.retailPriceDzd,
        wholesale_price_dzd: saved.retailPriceDzd,
        min_stock: saved.minStock,
        max_stock: saved.maxStock,
        location: saved.location || null,
        image_url: saved.imageUrl || null,
        initial_stock: saved.stock,
        batch_number: saved.batchNumber || null,
        mfg_date: saved.mfgDate || null,
        exp_date: saved.expDate || null,
        track_expiry: Boolean(saved.expDate || saved.batchNumber),
        is_active: saved.status === 'Active',
      };
      const existsInList = products.some((p) => p.id === saved.id);
      const resp: any = existsInList
        ? await api.updateProduct(saved.id, payload)
        : await api.createProduct(payload);
      if (resp?.id) {
        finalProduct = mapBackendProduct(resp);
      }
    }
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id || p.id === finalProduct.id);
      return exists
        ? prev.map((p) => (p.id === saved.id || p.id === finalProduct.id ? finalProduct : p))
        : [finalProduct, ...prev];
    });
    setEditingProduct(null);
    setViewMode('list');
  };

  const handleExportCsv = () => {
    const header = ['SKU', 'Barcode', 'Name FR', 'Name AR', 'Category', 'Cost DZD', 'Retail DZD', 'Wholesale DZD', 'Stock', 'Unit', 'Status'];
    const rows = filteredProducts.map((p) => [
      p.sku,
      p.barcode,
      `"${p.nameFr.replace(/"/g, '""')}"`,
      `"${p.nameAr.replace(/"/g, '""')}"`,
      p.category,
      p.costDzd,
      p.retailPriceDzd,
      p.wholesalePriceDzd,
      p.stock,
      p.unit,
      p.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fournia-products.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    if (getAuthToken()) {
      try {
        await api.importProductsCsv(csvText);
        const res: any = await api.listProducts();
        const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setProducts(rows.map(mapBackendProduct));
        setCsvText('');
        setImportMessage(null);
        setImportOpen(false);
        return;
      } catch {
        // fallback to client parsing below
      }
    }

    const startIdx = lines[0].toLowerCase().includes('sku') ? 1 : 0;
    const imported: Product[] = [];

    for (let i = startIdx; i < lines.length; i += 1) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length < 3 || !cols[0] || !cols[2]) continue;
      const categoryCandidate = CATEGORIES.includes(cols[4] as ProductCategory)
        ? (cols[4] as ProductCategory)
        : 'Packaging';
      imported.push({
        id: `prod-csv-${Date.now()}-${i}`,
        sku: cols[0],
        barcode: cols[1] || '',
        nameFr: cols[2],
        nameAr: cols[3] || cols[2],
        category: categoryCandidate,
        brand: 'Fournia',
        costDzd: Number(cols[5]) || 0,
        retailPriceDzd: Number(cols[6]) || 0,
        wholesalePriceDzd: Number(cols[7]) || 0,
        stock: Number(cols[8]) || 0,
        unit: cols[9] || 'pcs',
        minStock: 10,
        status: 'Active',
      });
    }

    if (imported.length > 0) {
      setProducts((prev) => [...imported, ...prev]);
      setCsvText('');
      setImportMessage(null);
      setImportOpen(false);
    } else {
      setImportMessage(locale === 'ar' ? 'لم يتم العثور على صفوف صالحة.' : 'Aucune ligne valide détectée.');
    }
  };

  const renderStockBadge = (p: Product) => {
    if (p.stock === 0) {
      return (
        <div className="inline-flex flex-col items-start gap-0.5">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-error-container text-on-error-container tabular-nums">
            0 {p.unit}
          </span>
          <span className="text-[11px] font-medium text-error">{copy.outOfStock}</span>
        </div>
      );
    }
    if (p.stock <= p.minStock) {
      return (
        <div className="inline-flex flex-col items-start gap-0.5">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-warning-container text-on-warning-container tabular-nums">
            {p.stock} {p.unit}
          </span>
          <span className="text-[11px] font-medium text-warning">{copy.lowStock}</span>
        </div>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-success-container text-on-success-container tabular-nums">
        {p.stock} {p.unit}
      </span>
    );
  };

  if (viewMode === 'create' || viewMode === 'edit') {
    return (
      <ProductFormPage
        initialProduct={viewMode === 'edit' ? editingProduct : null}
        onCancel={() => {
          setEditingProduct(null);
          setViewMode('list');
        }}
        onSave={handleSaveProduct}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
        <span>{copy.home}</span>
        <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
        <span className="text-primary font-semibold">{copy.products}</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-[26px] text-primary tracking-tight">
            {copy.products}
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportMessage(null);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-sm font-medium text-primary transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>{copy.importCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-sm font-medium text-primary transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{copy.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={openCreatePage}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-deep-cocoa/90 text-on-primary text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.addProduct}</span>
          </button>
        </div>
      </div>

      {/* Product Table Card */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-[0_1px_3px_0_rgba(41,39,37,0.06)] overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-outline-variant bg-surface-container-lowest flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className={`w-4 h-4 text-on-surface-variant absolute top-1/2 -translate-y-1/2 ${isRtl ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchPlaceholder}
              className={`w-full rounded-lg border border-outline-variant bg-surface-container-low/50 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary ${
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              aria-label={copy.allCategories}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:ring-primary"
            >
              <option value="all">{copy.allCategories}</option>
              {dynamicCategories.length > 0
                ? dynamicCategories.map((cat) => (
                    <option key={cat.id} value={cat.nameFr}>
                      {locale === 'ar' ? cat.nameAr : cat.nameFr}
                    </option>
                  ))
                : CATEGORIES.map((cat) => {
                    const meta = getCategoryMeta(cat);
                    return (
                      <option key={cat} value={cat}>
                        {locale === 'ar' ? meta.ar : meta.fr}
                      </option>
                    );
                  })}
            </select>

            <select
              aria-label={copy.allStock}
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:ring-primary"
            >
              <option value="all">{copy.allStock}</option>
              <option value="in_stock">{copy.inStock}</option>
              <option value="low_stock">{copy.lowStock}</option>
              <option value="out_of_stock">{copy.outOfStock}</option>
            </select>

            <select
              aria-label={copy.allStatuses}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:ring-primary"
            >
              <option value="all">{copy.allStatuses}</option>
              <option value="Active">{copy.activeOnly}</option>
              <option value="Inactive">{copy.inactiveOnly}</option>
            </select>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/70 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => setSortAsc((prev) => !prev)}
                    className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                  >
                    <span>{copy.colProduct}</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-4">{copy.colSku}</th>
                <th className="py-3 px-4">{copy.colCategory}</th>
                <th className="py-3 px-4">{copy.colCost}</th>
                <th className="py-3 px-4">{copy.colRetail}</th>
                <th className="py-3 px-4">{copy.colStock}</th>
                <th className="py-3 px-4">{copy.colStatus}</th>
                <th className="py-3 px-4 text-right rtl:text-left">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 px-4 text-center text-sm text-on-surface-variant">
                    {copy.noResults}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const catMeta = getCategoryMeta(product.category);
                  const Icon = catMeta.Icon;
                  const displayName = locale === 'ar' ? product.nameAr : product.nameFr;
                  return (
                    <tr key={product.id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={displayName}
                              className="w-10 h-10 rounded-lg object-cover border border-outline-variant shrink-0"
                            />
                          ) : (
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${catMeta.bg}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-on-surface truncate">{displayName}</p>
                            <p className="text-xs text-on-surface-variant truncate">{product.brand}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-primary">{product.sku}</p>
                        <p className="font-mono text-[11px] text-on-surface-variant">{product.barcode}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-on-surface">
                        {locale === 'ar' ? catMeta.ar : catMeta.fr}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums text-on-surface-variant">
                        {formatDzd(product.costDzd, locale)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums font-semibold text-on-surface">
                        {formatDzd(product.retailPriceDzd, locale)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{renderStockBadge(product)}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            product.status === 'Active'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {product.status === 'Active' ? copy.active : copy.inactive}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right rtl:text-left">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`${copy.modalView}: ${displayName}`}
                            onClick={() => setViewingProduct(product)}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${copy.modalEdit}: ${displayName}`}
                            onClick={() => openEditPage(product)}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${copy.deleteLabel}: ${displayName}`}
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(product);
                            }}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Product Quick View Modal */}
      {importOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.importTitle}</h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImportCsv} className="p-5 space-y-4">
              <p className="text-xs text-on-surface-variant">{copy.importHint}</p>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setCsvText(String(reader.result ?? ''));
                  reader.readAsText(file);
                }}
                className="block w-full text-xs text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-outline-variant file:bg-surface-container-low file:text-primary file:font-medium"
              />
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="FRN-PKG-400,6130041200400,Boîte Cupcake 6 pièces,علبة كب كيك 6 قطع,Packaging,45,75,60,120,pcs"
                className="w-full rounded-lg border border-outline-variant p-3 font-mono text-xs"
              />
              {importMessage && <p className="text-xs text-error font-medium">{importMessage}</p>}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium"
                >
                  {copy.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold"
                >
                  {copy.importSubmit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Quick View Modal */}
      {viewingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.modalView}</h2>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-on-surface-variant">{copy.nameFr}</p>
                <p className="font-semibold text-on-surface">{viewingProduct.nameFr}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">{copy.nameAr}</p>
                <p className="font-semibold text-on-surface" dir="rtl">{viewingProduct.nameAr}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">{copy.sku}</p>
                <p className="font-mono font-semibold text-primary">{viewingProduct.sku}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">{copy.barcode}</p>
                <p className="font-mono text-on-surface">{viewingProduct.barcode}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">{copy.retail}</p>
                <p className="font-semibold tabular-nums">{formatDzd(viewingProduct.retailPriceDzd, locale)}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container-low"
              >
                {copy.close}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingProduct;
                  setViewingProduct(null);
                  openEditPage(target);
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-deep-cocoa/90"
              >
                {copy.modalEdit}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-error">{copy.deleteConfirmTitle}</h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1 rounded hover:bg-surface-container-low text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <p className="font-semibold text-on-surface">
                {locale === 'ar' ? deleteTarget.nameAr : deleteTarget.nameFr}{' '}
                <span className="font-mono text-xs text-on-surface-variant">({deleteTarget.sku})</span>
              </p>
              <p className="text-xs text-on-surface-variant">{copy.deleteConfirmDesc}</p>
              {deleteError && (
                <p className="text-xs text-error font-medium">{deleteError}</p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container-low"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  setDeleteError(null);
                  try {
                    if (getAuthToken()) {
                      await api.archiveProduct(deleteTarget.id);
                    }
                    setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
                    setDeleteTarget(null);
                  } catch (err: any) {
                    setDeleteError(err?.message || 'Erreur lors de la suppression.');
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-error text-on-error text-sm font-semibold hover:opacity-95 disabled:opacity-50"
              >
                {copy.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
