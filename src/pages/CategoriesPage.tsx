import React, { useEffect, useMemo, useState } from 'react';
import { Cake, ChevronRight, Cookie, Package, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { CategoryItem } from '../types';
import { CsvToolbar } from '../components/CsvTools';
import { downloadCsv } from '../utils/csv';

export const INITIAL_CATEGORIES: CategoryItem[] = [];

const getCategoryIcon = (slug: string, isActive: boolean) => {
  if (!isActive) {
    return {
      bg: 'bg-surface-container-low text-on-surface-variant',
      Icon: Sparkles,
    };
  }
  switch (slug) {
    case 'Fondant & Paste':
      return {
        bg: 'bg-secondary-container text-on-secondary-container',
        Icon: Cake,
      };
    case 'Chocolate':
      return {
        bg: 'bg-primary-container text-on-primary-container',
        Icon: Cookie,
      };
    default:
      return {
        bg: 'bg-primary-container text-on-primary-container',
        Icon: Package,
      };
  }
};

interface CategoriesPageProps {
  categories?: CategoryItem[];
  onCategoriesChange?: (categories: CategoryItem[]) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({
  categories: controlledCategories,
  onCategoriesChange,
}) => {
  const { locale, isRtl } = useI18n();
  const [internalCategories, setInternalCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const categories = controlledCategories ?? internalCategories;

  useEffect(() => {
    if (controlledCategories || !getAuthToken()) return;
    api
      .listCategories()
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return;
        setInternalCategories(
          rows.map((c: any) => ({
            id: String(c.id),
            nameFr: String(c.name_fr || c.name || ''),
            nameAr: String(c.name_ar || c.name_fr || ''),
            slug: String(c.code || c.slug || c.name_fr || ''),
            parentName: String(c.parent?.name_fr || ''),
            description: String(c.description || ''),
            isSystem: Boolean(c.is_system),
            isActive: c.is_active !== false,
            productsCount: Number(c.products_count ?? 0),
          }))
        );
      })
      .catch(() => {});
  }, [controlledCategories]);

  const updateCategories = (updater: (prev: CategoryItem[]) => CategoryItem[]) => {
    const next = updater(categories);
    if (onCategoriesChange) {
      onCategoriesChange(next);
    } else {
      setInternalCategories(next);
    }
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameFr, setNameFr] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [parentName, setParentName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            categories: 'الفئات',
            subtitle: 'تنظيم مستلزمات الحلويات في فئات رئيسية وفرعية ثنائية اللغة لنقطة البيع والكتالوج.',
            colCategory: 'الفئة',
            colArabic: 'الاسم بالعربية',
            colParent: 'الفئة الأب',
            colProducts: 'المنتجات',
            colStatus: 'الحالة',
            active: 'نشط',
            inactive: 'غير نشط',
            formAdd: 'إضافة فئة',
            formEdit: 'تعديل الفئة',
            labelName: 'اسم الفئة',
            placeholderName: 'مثال: قواعد الكعك',
            labelArabic: 'الاسم بالعربية',
            placeholderArabic: 'قواعد الكعك',
            labelParent: 'الفئة الأب',
            parentNone: 'بدون (مستوى رئيسي)',
            labelDesc: 'الوصف',
            placeholderDesc: 'وصف قصير للكتالوج...',
            labelActive: 'فئة نشطة',
            save: 'حفظ الفئة',
            cancelEdit: 'إلغاء التعديل',
          }
        : {
            home: 'Accueil',
            categories: 'Catégories',
            subtitle:
              'Organisez vos fournitures et ingrédients de gâteaux en catégories parentes et enfants bilingues pour le POS et le catalogue.',
            colCategory: 'Catégorie',
            colArabic: 'Nom arabe',
            colParent: 'Parent',
            colProducts: 'Produits',
            colStatus: 'Statut',
            active: 'Actif',
            inactive: 'Inactif',
            formAdd: 'Ajouter une catégorie',
            formEdit: 'Modifier la catégorie',
            labelName: 'Nom de la catégorie',
            placeholderName: 'ex. Supports à gâteaux',
            labelArabic: 'Nom arabe',
            placeholderArabic: 'قواعد الكعك',
            labelParent: 'Catégorie parente',
            parentNone: 'Aucune (Niveau supérieur)',
            labelDesc: 'Description',
            placeholderDesc: 'Courte description pour le catalogue...',
            labelActive: 'Catégorie active',
            save: 'Enregistrer la catégorie',
            cancelEdit: 'Annuler',
          },
    [locale]
  );

  const resetForm = () => {
    setEditingId(null);
    setNameFr('');
    setNameAr('');
    setParentName('');
    setDescription('');
    setIsActive(true);
  };

  const selectForEdit = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setNameFr(cat.nameFr);
    setNameAr(cat.nameAr);
    setParentName(cat.parentName ?? '');
    setDescription(cat.description ?? '');
    setIsActive(cat.isActive);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameFr.trim() || isSaving) return;
    setCatError(null);
    setIsSaving(true);

    try {
      if (editingId) {
        if (getAuthToken()) {
          await api.updateCategory(editingId, {
            name_fr: nameFr.trim(),
            name_ar: nameAr.trim() || nameFr.trim(),
            description: description.trim() || null,
            is_active: isActive,
          } as any);
        }
        updateCategories((prev) =>
          prev.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  nameFr: nameFr.trim(),
                  nameAr: nameAr.trim() || nameFr.trim(),
                  parentName: parentName.trim(),
                  description: description.trim(),
                  isActive,
                }
              : c
          )
        );
        resetForm();
        return;
      }

      const slug = nameFr.trim();
      let createdId = `cat-${Date.now()}`;
      if (getAuthToken()) {
        const created: any = await api.createCategory({
          name_fr: nameFr.trim(),
          name_ar: nameAr.trim() || nameFr.trim(),
          code: slug.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 30) || `CAT_${Date.now()}`,
          description: description.trim() || null,
          is_active: isActive,
        } as any);
        if (created?.id) createdId = String(created.id);
      }
      updateCategories((prev) => [
        ...prev,
        {
          id: createdId,
          nameFr: nameFr.trim(),
          nameAr: nameAr.trim() || nameFr.trim(),
          slug,
          parentName: parentName.trim(),
          description: description.trim(),
          isSystem: false,
          isActive,
          productsCount: 0,
        },
      ]);
      resetForm();
    } catch (err: any) {
      setCatError(err?.message || 'Erreur lors de l’enregistrement de la catégorie.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, cat: CategoryItem) => {
    e.stopPropagation();
    if (cat.productsCount > 0) return;
    setCatError(null);
    try {
      if (getAuthToken()) {
        await api.deleteCategory(cat.id);
      }
      updateCategories((prev) => prev.filter((c) => c.id !== cat.id));
      if (editingId === cat.id) resetForm();
    } catch (err: any) {
      setCatError(err?.message || 'Impossible de supprimer la catégorie.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span>{copy.home}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            <span className="font-medium text-on-surface">{copy.categories}</span>
          </nav>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.25px] text-on-surface">
            {copy.categories}
          </h1>
          <p className="text-sm text-on-surface-variant">{copy.subtitle}</p>
        </div>

        <CsvToolbar
          onExport={() =>
            downloadCsv(
              'fournia-categories.csv',
              ['Name FR', 'Name AR', 'Description', 'Active'],
              categories.map((c) => [c.nameFr, c.nameAr, c.description || '', c.isActive ? '1' : '0'])
            )
          }
          importHint="Format CSV : Name FR, Name AR, Description"
          onImportRows={async (rows) => {
            const start = rows[0]?.[0]?.toLowerCase().includes('name') ? 1 : 0;
            let count = 0;
            const added: CategoryItem[] = [];
            for (let i = start; i < rows.length; i += 1) {
              const name = rows[i][0]?.trim();
              if (!name) continue;
              const nameArVal = rows[i][1]?.trim() || name;
              const descVal = rows[i][2]?.trim() || '';
              let id = `cat-${Date.now()}-${i}`;
              if (getAuthToken()) {
                const created: any = await api.createCategory({
                  name_fr: name,
                  name_ar: nameArVal,
                  code: name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 24) || `CAT_${i}`,
                  description: descVal || null,
                  is_active: true,
                } as any);
                if (created?.id) id = String(created.id);
              }
              added.push({
                id,
                nameFr: name,
                nameAr: nameArVal,
                slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${i}`,
                parentName: '',
                description: descVal,
                isSystem: false,
                isActive: true,
                productsCount: 0,
              });
              count += 1;
            }
            if (added.length > 0) updateCategories((prev) => [...prev, ...added]);
            return count;
          }}
        />
      </div>

      {catError && (
        <div role="alert" className="rounded-lg bg-error-container border border-error/25 text-on-error-container px-4 py-3 text-sm font-medium">
          {catError}
        </div>
      )}

      {/* Split Grid: Category Table (8 cols) + Add/Edit Category Form (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Category List */}
        <section
          aria-label="Category list"
          className="xl:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th scope="col" className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    {copy.colCategory}
                  </th>
                  <th scope="col" className="py-3 px-3 min-w-[120px] text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    {copy.colArabic}
                  </th>
                  <th scope="col" className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    {copy.colParent}
                  </th>
                  <th scope="col" className="py-3 px-3 text-right rtl:text-left text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    {copy.colProducts}
                  </th>
                  <th scope="col" className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    {copy.colStatus}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {categories.map((cat) => {
                  const { bg, Icon } = getCategoryIcon(cat.slug, cat.isActive);
                  const isSelected = editingId === cat.id;
                  return (
                    <tr
                      key={cat.id}
                      onClick={() => selectForEdit(cat)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary-container/35' : 'hover:bg-surface-container-low/50'
                      }`}
                    >
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${bg}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-on-surface">{cat.nameFr}</span>
                            <span className="text-xs text-on-surface-variant">{cat.description || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span dir="rtl" className="text-sm text-on-surface">
                          {cat.nameAr}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="text-xs text-on-surface-variant">{cat.parentName || '—'}</span>
                      </td>
                      <td className="py-3.5 px-3 text-right rtl:text-left">
                        <span className="font-mono text-[13px] font-medium text-on-surface tabular-nums">
                          {cat.productsCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              cat.isActive
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-error-container text-on-error-container'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                cat.isActive ? 'bg-on-success-container' : 'bg-on-error-container'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{cat.isActive ? copy.active : copy.inactive}</span>
                          </span>
                          {cat.productsCount === 0 && (
                            <button
                              type="button"
                              aria-label={`Delete ${cat.nameFr}`}
                              onClick={(e) => handleDelete(e, cat)}
                              className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-error-container/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </section>

        {/* Add / Edit Category Card */}
        <aside className="xl:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-[0_1px_3px_0_rgba(41,39,37,0.04)]">
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                {editingId ? copy.formEdit : copy.formAdd}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {copy.cancelEdit}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-name" className="text-xs font-medium text-on-surface">
                {copy.labelName}
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                placeholder={copy.placeholderName}
                className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-ar" className="text-xs font-medium text-on-surface">
                {copy.labelArabic}
              </label>
              <input
                id="cat-ar"
                dir="rtl"
                type="text"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder={copy.placeholderArabic}
                className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-parent" className="text-xs font-medium text-on-surface">
                {copy.labelParent}
              </label>
              <select
                id="cat-parent"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="h-10 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">{copy.parentNone}</option>
                <option value="Packaging">Packaging</option>
                <option value="Ingredients">Ingredients</option>
                <option value="Cake Decoration">Cake Decoration</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-desc" className="text-xs font-medium text-on-surface">
                {copy.labelDesc}
              </label>
              <textarea
                id="cat-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={copy.placeholderDesc}
                className="rounded-lg bg-surface-container-lowest border border-outline-variant p-3 text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-3 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-outline text-primary focus:ring-primary/30"
                />
                <span className="text-xs font-medium text-on-surface">{copy.labelActive}</span>
              </label>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-on-primary px-4 py-2.5 text-sm font-semibold hover:opacity-95 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                <span>{copy.save}</span>
              </button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
};
