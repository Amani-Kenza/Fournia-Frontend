import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Package, Save, Upload } from 'lucide-react';
import { useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { Product, ProductCategory } from '../types';

const CATEGORIES: ProductCategory[] = [
  'Packaging',
  'Fondant & Paste',
  'Chocolate',
  'Cake Decoration',
  'Tools & Moulds',
];

interface ProductFormPageProps {
  initialProduct?: Product | null;
  onCancel: () => void;
  onSave: (product: Product) => void;
}

const generateSku = (catName: string): string => {
  const prefix =
    catName
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'PRD';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `FRN-${prefix}-${num}`;
};

export const ProductFormPage: React.FC<ProductFormPageProps> = ({
  initialProduct,
  onCancel,
  onSave,
}) => {
  const { locale, isRtl } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isEditing = Boolean(initialProduct);

  const [nameFr, setNameFr] = useState(initialProduct?.nameFr ?? '');
  const [nameAr, setNameAr] = useState(initialProduct?.nameAr ?? '');
  const [description, setDescription] = useState(
    initialProduct?.description ??
      'Carton alimentaire kraft blanc 350g avec fenêtre PET transparente, adapté aux entremets et gâteaux.'
  );
  const [sku, setSku] = useState(() => initialProduct?.sku ?? generateSku(initialProduct?.category ?? 'PRD'));
  const [barcode, setBarcode] = useState(initialProduct?.barcode ?? '');
  const [category, setCategory] = useState<ProductCategory>(initialProduct?.category ?? 'Packaging');
  const [dynamicCategories, setDynamicCategories] = useState<Array<{ id: string; nameFr: string; nameAr: string }>>([]);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listCategories()
      .then((rows: any[]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const mapped = rows
          .filter((c: any) => c.is_active !== false)
          .map((c: any) => ({
            id: String(c.id),
            nameFr: String(c.name_fr || c.name || ''),
            nameAr: String(c.name_ar || c.name_fr || ''),
          }));
        if (mapped.length > 0) {
          setDynamicCategories(mapped);
          if (!initialProduct) {
            setCategory(mapped[0].nameFr);
          }
        }
      })
      .catch(() => {});
  }, [initialProduct]);
  const [brand, setBrand] = useState(initialProduct?.brand ?? '');

  const [costDzd, setCostDzd] = useState<number>(initialProduct?.costDzd ?? 65);
  const [retailPriceDzd, setRetailPriceDzd] = useState<number>(initialProduct?.retailPriceDzd ?? 95);
  const [wholesalePriceDzd, setWholesalePriceDzd] = useState<number>(initialProduct?.wholesalePriceDzd ?? 80);
  const [minPriceDzd, setMinPriceDzd] = useState<number>(initialProduct?.minPriceDzd ?? 75);
  const [taxRate, setTaxRate] = useState<'19%' | '9%' | '0%'>(initialProduct?.taxRate ?? '19%');

  const [baseUnit, setBaseUnit] = useState(initialProduct?.baseUnit ?? 'Piece');
  const [purchaseUnit, setPurchaseUnit] = useState(initialProduct?.purchaseUnit ?? 'Carton');
  const [conversionFactor, setConversionFactor] = useState<number>(initialProduct?.conversionFactor ?? 50);
  const [retailUnit, setRetailUnit] = useState(initialProduct?.retailUnit ?? 'Piece');
  const [wholesaleUnit, setWholesaleUnit] = useState(initialProduct?.wholesaleUnit ?? 'Carton');

  const [isActive, setIsActive] = useState<boolean>((initialProduct?.status ?? 'Active') === 'Active');
  const [imageUrl, setImageUrl] = useState<string | undefined>(initialProduct?.imageUrl);
  const [imageName, setImageName] = useState<string>(initialProduct ? `${initialProduct.sku.toLowerCase()}.jpg` : 'prod_cake_box.jpg');

  const [stock, setStock] = useState<number>(initialProduct?.stock ?? 180);
  const [minStock, setMinStock] = useState<number>(initialProduct?.minStock ?? 50);
  const [maxStock, setMaxStock] = useState<number>(initialProduct?.maxStock ?? 500);
  const [location, setLocation] = useState<string>(initialProduct?.location ?? 'Allée B · Étagère 3');

  const [batchNumber, setBatchNumber] = useState<string>(initialProduct?.batchNumber ?? '');
  const [mfgDate, setMfgDate] = useState<string>(initialProduct?.mfgDate ?? '');
  const [expDate, setExpDate] = useState<string>(initialProduct?.expDate ?? '');

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            back: 'العودة إلى المنتجات',
            title: isEditing ? 'تعديل المنتج' : 'إضافة / تعديل منتج',
            subtitle: 'إعداد تفاصيل المنتج ثنائية اللغة، تحويل الوحدات، مستويات الأسعار، وتتبع الدفعات.',
            cancel: 'إلغاء',
            save: 'حفظ المنتج',
            basicInfo: 'المعلومات الأساسية',
            nameFr: 'اسم المنتج (بالفرنسية)',
            nameAr: 'اسم المنتج (بالعربية)',
            description: 'الوصف',
            sku: 'رمز SKU',
            barcode: 'الباركود',
            category: 'الفئة',
            brand: 'العلامة التجارية',
            pricing: 'التسعير',
            purchasePrice: 'سعر الشراء (د.ج)',
            retailPrice: 'سعر التجزئة (د.ج)',
            wholesalePrice: 'سعر الجملة (د.ج)',
            minPrice: 'الحد الأدنى للسعر (د.ج)',
            tax: 'الضريبة (TVA)',
            tax19: '19% قياسي',
            tax9: '9% مخفض',
            tax0: '0% معفى',
            unitsTitle: 'الوحدات والتحويلات',
            baseUnit: 'الوحدة الأساسية',
            purchaseUnit: 'وحدة الشراء',
            conversion: 'معامل التحويل',
            retailUnit: 'وحدة التجزئة',
            wholesaleUnit: 'وحدة الجملة',
            imageStatus: 'الصورة والحالة',
            active: 'نشط',
            inactive: 'غير نشط',
            replaceImage: 'استبدال صورة المنتج',
            inventory: 'المخزون',
            initialQty: 'الكمية الأولية',
            minAlert: 'تنبيه الحد الأدنى',
            maxStock: 'الحد الأقصى (اختياري)',
            location: 'الموقع',
            batchTitle: 'تتبع الدفعة وتاريخ الصلاحية',
            optional: 'اختياري',
            batchNum: 'رقم الدفعة',
            batchPlaceholder: 'مثال: B-2026-114',
            mfgDate: 'تاريخ الإنتاج',
            expDate: 'تاريخ الانتهاء',
          }
        : {
            back: 'Retour aux produits',
            title: isEditing ? 'Modifier le produit' : 'Ajouter / Modifier un produit',
            subtitle: 'Configurez les informations bilingues, conversions d’unités, tarifs et traçabilité par lot.',
            cancel: 'Annuler',
            save: 'Enregistrer le produit',
            basicInfo: 'Informations de base',
            nameFr: 'Nom du produit (Français)',
            nameAr: 'Nom du produit (Arabe)',
            description: 'Description',
            sku: 'SKU',
            barcode: 'Code-barres',
            category: 'Catégorie',
            brand: 'Marque',
            pricing: 'Tarification',
            purchasePrice: 'Achat (DZD)',
            retailPrice: 'Détail (DZD)',
            wholesalePrice: 'Gros (DZD)',
            minPrice: 'Prix min. (DZD)',
            tax: 'TVA',
            tax19: '19% Standard',
            tax9: '9% Réduit',
            tax0: '0% Exonéré',
            unitsTitle: 'Unités & conversions',
            baseUnit: 'Unité de base',
            purchaseUnit: 'Unité d’achat',
            conversion: 'Conversion',
            retailUnit: 'Unité détail',
            wholesaleUnit: 'Unité gros',
            imageStatus: 'Image & statut',
            active: 'Actif',
            inactive: 'Inactif',
            replaceImage: 'Remplacer l’image produit',
            inventory: 'Inventaire',
            initialQty: 'Qté initiale',
            minAlert: 'Seuil alerte stock',
            maxStock: 'Stock max (opt.)',
            location: 'Emplacement',
            batchTitle: 'Suivi lot & péremption',
            optional: 'Optionnel',
            batchNum: 'Numéro de lot',
            batchPlaceholder: 'ex. B-2026-114',
            mfgDate: 'Date fab.',
            expDate: 'Date exp.',
          },
    [locale, isEditing]
  );

  const unitLabel = (unit: string) => {
    if (locale === 'ar') {
      if (unit === 'Piece') return 'قطعة';
      if (unit === 'Carton') return 'كرتون';
      if (unit === 'Package') return 'علبة';
      if (unit === 'Kilogram (kg)') return 'كغ';
      if (unit === 'Gram (g)') return 'غ';
      if (unit === 'Bottle') return 'قارورة';
    }
    return unit;
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageName(file.name);
    setImageUrl(URL.createObjectURL(file));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameFr.trim() || !sku.trim()) return;

    const shortUnit =
      baseUnit === 'Kilogram (kg)'
        ? 'kg'
        : baseUnit === 'Gram (g)'
          ? 'g'
          : baseUnit === 'Bottle'
            ? 'btl'
            : initialProduct?.unit ?? 'pcs';

    onSave({
      id: initialProduct?.id ?? `prod-${Date.now()}`,
      nameFr: nameFr.trim(),
      nameAr: nameAr.trim() || nameFr.trim(),
      description: description.trim(),
      sku: sku.trim(),
      barcode: barcode.trim(),
      category,
      brand: brand.trim() || 'Fournia',
      unit: shortUnit,
      costDzd,
      retailPriceDzd,
      wholesalePriceDzd,
      minPriceDzd,
      taxRate,
      baseUnit,
      purchaseUnit,
      conversionFactor,
      retailUnit,
      wholesaleUnit,
      stock,
      minStock,
      maxStock,
      location: location.trim(),
      batchNumber: batchNumber.trim() || undefined,
      mfgDate: mfgDate || undefined,
      expDate: expDate || undefined,
      imageUrl,
      status: isActive ? 'Active' : 'Inactive',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Contextual Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-primary hover:underline w-fit text-xs font-medium"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
            <span>{copy.back}</span>
          </button>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.25px] text-on-surface">
            {copy.title}
          </h1>
          <p className="text-sm text-on-surface-variant">{copy.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface px-4 py-2 text-sm font-medium hover:bg-surface-container-low transition-colors"
          >
            {copy.cancel}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-primary text-on-primary px-5 py-2 text-sm font-semibold hover:opacity-95 transition-opacity shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{copy.save}</span>
          </button>
        </div>
      </div>

      {/* Form Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Main Column (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* 1. Basic Information */}
          <section
            aria-label={copy.basicInfo}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.basicInfo}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name-fr" className="text-xs font-medium text-on-surface">
                  {copy.nameFr}
                </label>
                <input
                  id="name-fr"
                  type="text"
                  required
                  value={nameFr}
                  onChange={(e) => setNameFr(e.target.value)}
                  placeholder="Boîte à Gâteau 30×30cm Fenêtre"
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name-ar" className="text-xs font-medium text-on-surface">
                  {copy.nameAr}
                </label>
                <input
                  id="name-ar"
                  dir="rtl"
                  type="text"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="علبة كعك 30×30 سم بنافذة"
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="prod-desc" className="text-xs font-medium text-on-surface">
                {copy.description}
              </label>
              <textarea
                id="prod-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="rounded-lg bg-surface-container-lowest border border-outline-variant p-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prod-sku" className="text-xs font-medium text-on-surface">
                  {copy.sku}
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="prod-sku"
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="FRN-PKG-301"
                    className="h-10 flex-1 min-w-0 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="button"
                    onClick={() => setSku(generateSku(String(category)))}
                    className="h-10 px-2.5 rounded-lg border border-outline-variant bg-surface-container-low text-xs font-semibold text-primary hover:bg-surface-container-high shrink-0 cursor-pointer"
                  >
                    Auto
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prod-barcode" className="text-xs font-medium text-on-surface">
                  {copy.barcode}
                </label>
                <input
                  id="prod-barcode"
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="6130041200301"
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prod-cat" className="text-xs font-medium text-on-surface">
                  {copy.category}
                </label>
                <select
                  id="prod-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {dynamicCategories.length > 0
                    ? dynamicCategories.map((c) => (
                        <option key={c.id} value={c.nameFr}>
                          {locale === 'ar' ? c.nameAr : c.nameFr}
                        </option>
                      ))
                    : CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prod-brand" className="text-xs font-medium text-on-surface">
                  {copy.brand}
                </label>
                <input
                  id="prod-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Atlas Pack DZ"
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          </section>

          {/* 2. Pricing */}
          <section
            aria-label={copy.pricing}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.pricing}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="price-cost" className="text-xs font-medium text-on-surface">
                  {copy.purchasePrice}
                </label>
                <input
                  id="price-cost"
                  type="number"
                  min={0}
                  value={costDzd}
                  onChange={(e) => setCostDzd(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="price-retail" className="text-xs font-medium text-on-surface">
                  {copy.retailPrice}
                </label>
                <input
                  id="price-retail"
                  type="number"
                  min={0}
                  value={retailPriceDzd}
                  onChange={(e) => setRetailPriceDzd(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="price-whl" className="text-xs font-medium text-on-surface">
                  {copy.wholesalePrice}
                </label>
                <input
                  id="price-whl"
                  type="number"
                  min={0}
                  value={wholesalePriceDzd}
                  onChange={(e) => setWholesalePriceDzd(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="price-min" className="text-xs font-medium text-on-surface">
                  {copy.minPrice}
                </label>
                <input
                  id="price-min"
                  type="number"
                  min={0}
                  value={minPriceDzd}
                  onChange={(e) => setMinPriceDzd(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="price-tax" className="text-xs font-medium text-on-surface">
                  {copy.tax}
                </label>
                <select
                  id="price-tax"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value as '19%' | '9%' | '0%')}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="19%">{copy.tax19}</option>
                  <option value="9%">{copy.tax9}</option>
                  <option value="0%">{copy.tax0}</option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. Units & Conversions */}
          <section
            aria-label={copy.unitsTitle}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.unitsTitle}</h2>
              <span className="text-xs font-semibold rounded-full bg-secondary-container text-on-secondary-container px-2.5 py-0.5 tabular-nums">
                1 {unitLabel(purchaseUnit)} = {conversionFactor} {unitLabel(baseUnit)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="unit-base" className="text-xs font-medium text-on-surface">
                  {copy.baseUnit}
                </label>
                <select
                  id="unit-base"
                  value={baseUnit}
                  onChange={(e) => setBaseUnit(e.target.value)}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="Piece">{unitLabel('Piece')}</option>
                  <option value="Kilogram (kg)">{unitLabel('Kilogram (kg)')}</option>
                  <option value="Gram (g)">{unitLabel('Gram (g)')}</option>
                  <option value="Bottle">{unitLabel('Bottle')}</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="unit-purchase" className="text-xs font-medium text-on-surface">
                  {copy.purchaseUnit}
                </label>
                <select
                  id="unit-purchase"
                  value={purchaseUnit}
                  onChange={(e) => setPurchaseUnit(e.target.value)}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="Carton">{unitLabel('Carton')}</option>
                  <option value="Package">{unitLabel('Package')}</option>
                  <option value="Piece">{unitLabel('Piece')}</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="unit-factor" className="text-xs font-medium text-on-surface">
                  {copy.conversion}
                </label>
                <input
                  id="unit-factor"
                  type="number"
                  min={1}
                  value={conversionFactor}
                  onChange={(e) => setConversionFactor(Math.max(1, Number(e.target.value)))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="unit-retail" className="text-xs font-medium text-on-surface">
                  {copy.retailUnit}
                </label>
                <select
                  id="unit-retail"
                  value={retailUnit}
                  onChange={(e) => setRetailUnit(e.target.value)}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="Piece">{unitLabel('Piece')}</option>
                  <option value="Package">{unitLabel('Package')}</option>
                  <option value="Carton">{unitLabel('Carton')}</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="unit-whl" className="text-xs font-medium text-on-surface">
                  {copy.wholesaleUnit}
                </label>
                <select
                  id="unit-whl"
                  value={wholesaleUnit}
                  onChange={(e) => setWholesaleUnit(e.target.value)}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="Carton">{unitLabel('Carton')}</option>
                  <option value="Package">{unitLabel('Package')}</option>
                  <option value="Piece">{unitLabel('Piece')}</option>
                </select>
              </div>
            </div>
          </section>
        </div>

        {/* Right Sidebar Column (4 cols) */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          {/* Image & Status */}
          <section
            aria-label={copy.imageStatus}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.imageStatus}</h2>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-outline text-primary focus:ring-primary/30"
                />
                <span className={`text-xs font-medium ${isActive ? 'text-on-success-container' : 'text-on-surface-variant'}`}>
                  {isActive ? copy.active : copy.inactive}
                </span>
              </label>
            </div>

            <div className="rounded-lg border border-dashed border-outline bg-surface-container-low/50 p-4 flex items-center gap-4">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={nameFr || imageName}
                  className="w-16 h-16 rounded-lg object-cover border border-outline-variant shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-warning-container text-on-warning-container flex items-center justify-center border border-outline-variant shrink-0">
                  <Package className="w-7 h-7" />
                </div>
              )}
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-sm font-semibold text-on-surface truncate">{imageName}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-left text-xs font-medium text-primary hover:underline"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{copy.replaceImage}</span>
                </button>
              </div>
            </div>
          </section>

          {/* 4. Inventory */}
          <section
            aria-label={copy.inventory}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.inventory}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inv-init" className="text-xs font-medium text-on-surface">
                  {copy.initialQty}
                </label>
                <input
                  id="inv-init"
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inv-min" className="text-xs font-medium text-on-surface">
                  {copy.minAlert}
                </label>
                <input
                  id="inv-min"
                  type="number"
                  min={0}
                  value={minStock}
                  onChange={(e) => setMinStock(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inv-max" className="text-xs font-medium text-on-surface">
                  {copy.maxStock}
                </label>
                <input
                  id="inv-max"
                  type="number"
                  min={0}
                  value={maxStock}
                  onChange={(e) => setMaxStock(Number(e.target.value))}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inv-loc" className="text-xs font-medium text-on-surface">
                  {copy.location}
                </label>
                <input
                  id="inv-loc"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          </section>

          {/* 5. Batch & Expiry Tracking */}
          <section
            aria-label={copy.batchTitle}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.batchTitle}</h2>
              <span className="text-xs text-on-surface-variant">{copy.optional}</span>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="batch-num" className="text-xs font-medium text-on-surface">
                  {copy.batchNum}
                </label>
                <input
                  id="batch-num"
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder={copy.batchPlaceholder}
                  className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-[13px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="mfg-date" className="text-xs font-medium text-on-surface">
                    {copy.mfgDate}
                  </label>
                  <input
                    id="mfg-date"
                    type="date"
                    value={mfgDate}
                    onChange={(e) => setMfgDate(e.target.value)}
                    className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="exp-date" className="text-xs font-medium text-on-surface">
                    {copy.expDate}
                  </label>
                  <input
                    id="exp-date"
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
};
