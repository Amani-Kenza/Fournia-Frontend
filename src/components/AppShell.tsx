import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  ChevronDown,
  // CreditCard, // Hidden while Paiements & Encaissements is commented out
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  User as UserIcon,
  Users,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import { FourniaMark } from './AuthSplitLayout';
import { useI18n } from '../i18n';
import { api, getAuthToken, subscribeApiLoading } from '../services/api';
import { NavSection, User } from '../types';

interface AppShellProps {
  user: User;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItemDef {
  id: NavSection;
  labelFr: string;
  labelAr: string;
  icon: React.ReactNode;
  badge?: string;
}

interface NavGroupDef {
  key: string;
  titleFr: string;
  titleAr: string;
  items: NavItemDef[];
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeSection,
  onSelectSection,
  onLogout,
  children,
}) => {
  const { locale, setLocale } = useI18n();
  const isAr = locale === 'ar';

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    catalog: true,
    purchasing: true,
    finance: true,
    admin: true,
  });
  const [openMenu, setOpenMenu] = useState<'quick' | 'lang' | 'notif' | 'profile' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [apiLoadingCount, setApiLoadingCount] = useState(0);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; kind: 'low_stock' | 'expiry'; title: string; detail: string; isExpired?: boolean }>
  >([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const prevNotifIdsRef = useRef<Set<string>>(new Set());

  const playNotificationSound = React.useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.001, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.24);
      });
      window.setTimeout(() => {
        ctx.close().catch(() => {});
      }, 600);
    } catch {
      // Ignore audio errors when autoplay is blocked or in headless test environments
    }
  }, []);

  useEffect(() => subscribeApiLoading(setApiLoadingCount), []);

  const loadNotifications = React.useCallback(() => {
    if (!getAuthToken()) return;
    api
      .listInventoryAlerts(10)
      .then((res) => {
        const items: Array<{ id: string; kind: 'low_stock' | 'expiry'; title: string; detail: string; isExpired?: boolean }> = [];

        const lowStock = Array.isArray(res?.low_stock) ? res.low_stock : [];
        lowStock.forEach((b: any) => {
          const prodName = isAr ? b.product?.name_ar || b.product?.name_fr : b.product?.name_fr;
          const qty = Number(b.quantity_base ?? 0);
          const min = Number(b.product?.min_stock ?? 0);
          const unit = b.product?.base_unit?.code || '';
          items.push({
            id: `low-${b.id || b.product_id}`,
            kind: 'low_stock',
            title: isAr ? 'تنبيه مخزون منخفض' : 'Alerte stock faible',
            detail: isAr
              ? `${prodName || 'منتج'} : ${qty} ${unit} (الحد الأدنى ${min})`
              : `${prodName || 'Produit'} : ${qty} ${unit} (min ${min})`,
          });
        });

        const batches = Array.isArray(res?.expiring_batches) ? res.expiring_batches : [];
        const todayMs = new Date().setHours(0, 0, 0, 0);
        batches.forEach((batch: any) => {
          const prodName = isAr ? batch.product?.name_ar || batch.product?.name_fr : batch.product?.name_fr;
          const expStr = String(batch.expiry_date || '').slice(0, 10);
          const expMs = expStr ? new Date(expStr).setHours(0, 0, 0, 0) : todayMs;
          const daysLeft = Math.ceil((expMs - todayMs) / (1000 * 60 * 60 * 24));
          const isExpired = daysLeft < 0;
          items.push({
            id: `exp-${batch.id}`,
            kind: 'expiry',
            isExpired,
            title: isExpired
              ? isAr
                ? 'منتج منتهي الصلاحية'
                : 'Produit expiré'
              : isAr
                ? `ينتهي خلال ${daysLeft} يوم`
                : `Expire dans ${daysLeft} j`,
            detail: `${prodName || 'Produit'} · Lot ${batch.batch_number || '-'} (${expStr})`,
          });
        });

        const hasNewAlert = items.some((it) => !prevNotifIdsRef.current.has(it.id));
        prevNotifIdsRef.current = new Set(items.map((it) => it.id));
        setNotifications(items);
        if (hasNewAlert && items.length > 0) {
          playNotificationSound();
        }
      })
      .catch(() => {});
  }, [isAr, playNotificationSound]);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 60000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    const onClickOutside = () => setOpenMenu(null);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onClickOutside);
    };
  }, []);

  const coreItems: NavItemDef[] = [
    { id: 'dashboard', labelFr: 'Tableau de bord', labelAr: 'لوحة القيادة', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
    { id: 'pos', labelFr: 'Point de Vente', labelAr: 'نقطة البيع', icon: <ShoppingCart className="w-[18px] h-[18px]" /> },
    { id: 'sales', labelFr: 'Ventes', labelAr: 'المبيعات', icon: <Receipt className="w-[18px] h-[18px]" /> },
  ];

  const groups: NavGroupDef[] = [
    {
      key: 'catalog',
      titleFr: 'Catalogue & Stock',
      titleAr: 'المنتجات والمخزون',
      items: [
        { id: 'products', labelFr: 'Produits', labelAr: 'المنتجات', icon: <Package className="w-[18px] h-[18px]" /> },
        { id: 'categories', labelFr: 'Catégories', labelAr: 'الفئات', icon: <FolderTree className="w-[18px] h-[18px]" /> },
        { id: 'inventory', labelFr: 'Inventaire', labelAr: 'المخزون', icon: <Warehouse className="w-[18px] h-[18px]" /> },
        { id: 'stock-movements', labelFr: 'Mouvements de stock', labelAr: 'حركات المخزون', icon: <ArrowLeftRight className="w-[18px] h-[18px]" /> },
      ],
    },
    {
      key: 'purchasing',
      titleFr: 'Achats & Partenaires',
      titleAr: 'المشتريات والشركاء',
      items: [
        { id: 'purchases', labelFr: 'Achats', labelAr: 'المشتريات', icon: <Truck className="w-[18px] h-[18px]" /> },
        { id: 'suppliers', labelFr: 'Fournisseurs', labelAr: 'الموردون', icon: <Store className="w-[18px] h-[18px]" /> },
        { id: 'customers', labelFr: 'Clients', labelAr: 'الزبائن', icon: <Users className="w-[18px] h-[18px]" /> },
      ],
    },
    {
      key: 'finance',
      titleFr: 'Finances',
      titleAr: 'المالية',
      items: [
        // Hidden for now: Paiements & Encaissements
        // { id: 'payments', labelFr: 'Paiements', labelAr: 'المدفوعات', icon: <CreditCard className="w-[18px] h-[18px]" /> },
        { id: 'expenses', labelFr: 'Dépenses', labelAr: 'المصاريف', icon: <Wallet className="w-[18px] h-[18px]" /> },
        { id: 'cash-register', labelFr: 'Caisse', labelAr: 'الصندوق', icon: <ShoppingCart className="w-[18px] h-[18px]" /> },
      ],
    },
    {
      key: 'admin',
      titleFr: 'Administration',
      titleAr: 'الإدارة',
      items: [
        { id: 'reports', labelFr: 'Rapports', labelAr: 'التقارير', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
        { id: 'users-roles', labelFr: 'Utilisateurs & Rôles', labelAr: 'المستخدمون والصلاحيات', icon: <ShieldCheck className="w-[18px] h-[18px]" /> },
        { id: 'settings', labelFr: 'Paramètres', labelAr: 'الإعدادات', icon: <Settings className="w-[18px] h-[18px]" /> },
      ],
    },
  ];

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'FN';

  const primaryRole = user.roles?.[0]?.name ?? (isAr ? 'مالك المتجر' : 'Propriétaire');

  const renderNavItem = (item: NavItemDef, compact = false) => {
    const active = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectSection(item.id);
          setSidebarOpen(false);
        }}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center justify-between px-3 ${
          compact ? 'py-1.5' : 'py-2'
        } rounded text-[14px] font-medium transition-colors cursor-pointer ${
          active
            ? 'bg-primary text-on-primary'
            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {item.icon}
          <span className="truncate">{isAr ? item.labelAr : item.labelFr}</span>
        </span>
        {item.badge && (
          <span className="rounded-full bg-warning-container text-on-warning-container px-2 py-0.5 text-[11px] font-semibold tabular-nums">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface font-body antialiased">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-charcoal/40 z-30 lg:hidden"
        />
      )}

      {/* Persistent Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 start-0 z-40 w-64 bg-surface-container-lowest border-e border-outline-variant flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:rtl:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : 'max-lg:-translate-x-full max-lg:rtl:translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-20 px-4 border-b border-outline-variant flex items-center justify-center relative shrink-0">
          <button
            type="button"
            onClick={() => onSelectSection('dashboard')}
            className="flex items-center justify-center cursor-pointer"
          >
            <FourniaMark size="lg" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden absolute end-3 p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            {coreItems.map((item) => renderNavItem(item))}
          </div>

          {groups.map((group) => {
            const expanded = openGroups[group.key] ?? true;
            return (
              <div key={group.key} className="flex flex-col gap-0.5">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setOpenGroups((prev) => ({ ...prev, [group.key]: !expanded }))
                  }
                  className="flex items-center justify-between px-3 py-1.5 text-on-surface-variant hover:text-on-surface rounded cursor-pointer"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    {isAr ? group.titleAr : group.titleFr}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${
                      expanded ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="flex flex-col gap-0.5">
                    {group.items.map((item) => renderNavItem(item, true))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {apiLoadingCount > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="sticky top-0 z-50 w-full bg-primary text-on-primary px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-2 shadow-sm"
          >
            <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-on-primary/30 border-t-on-primary animate-spin" />
            <span>
              {isAr ? 'جاري الاتصال بالخادم وتحديث البيانات...' : 'Connexion au serveur en cours...'}
            </span>
          </div>
        )}
        {/* Sticky Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface-container-lowest border-b border-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <div className="relative flex items-center w-full max-w-md">
              <Search className="w-4 h-4 text-on-surface-variant absolute start-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث عن منتج، رمز SKU، طلب أو زبون...'
                    : 'Rechercher produits, SKU, ventes ou clients...'
                }
                aria-label="Global search"
                className="h-9 w-full rounded bg-surface-container-low border border-outline-variant ps-9 pe-10 text-[12px] text-on-surface placeholder:text-on-surface-variant/75 focus:bg-surface-container-lowest focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-[11px] text-on-surface-variant absolute end-2">
                /
              </kbd>
            </div>
          </div>

          {/* Right Utility Cluster */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
            {/* Quick Action */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'quick' ? null : 'quick')}
                aria-haspopup="true"
                aria-expanded={openMenu === 'quick'}
                className="inline-flex items-center gap-1.5 rounded bg-primary text-on-primary px-3 py-2 text-[12px] font-medium hover:opacity-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {isAr ? 'إجراء سريع' : 'Action rapide'}
                </span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openMenu === 'quick' && (
                <div className="absolute end-0 mt-2 w-48 rounded-md bg-surface-container-lowest border border-outline-variant shadow-lg py-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('pos');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4 text-primary" />
                    <span>{isAr ? 'بيع جديد POS' : 'Nouvelle vente POS'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('products');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <Package className="w-4 h-4 text-primary" />
                    <span>{isAr ? 'إضافة منتج' : 'Ajouter un produit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('purchases');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <Truck className="w-4 h-4 text-primary" />
                    <span>{isAr ? 'طلب شراء جديد' : 'Nouvel achat fournisseur'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Language Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'lang' ? null : 'lang')}
                aria-haspopup="true"
                aria-expanded={openMenu === 'lang'}
                aria-label="Select language"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low text-[12px] font-medium cursor-pointer"
              >
                <Globe className="w-4 h-4 text-on-surface-variant" />
                <span>{locale.toUpperCase()}</span>
              </button>
              {openMenu === 'lang' && (
                <div className="absolute end-0 mt-2 w-36 rounded-md bg-surface-container-lowest border border-outline-variant shadow-lg py-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setLocale('fr');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <span>Français</span>
                    <span className="font-mono text-[11px] text-primary">FR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocale('ar');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <span>العربية</span>
                    <span className="font-mono text-[11px] text-on-surface-variant">AR</span>
                  </button>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = openMenu === 'notif' ? null : 'notif';
                  setOpenMenu(next);
                  if (next === 'notif') loadNotifications();
                }}
                aria-haspopup="true"
                aria-expanded={openMenu === 'notif'}
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {notifications.length > 0 && (
                  <span
                    aria-label={`${notifications.length} notifications`}
                    className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-on-error ring-2 ring-surface-container-lowest text-[10px] font-bold flex items-center justify-center tabular-nums"
                  >
                    {notifications.length > 99 ? '99+' : notifications.length}
                  </span>
                )}
              </button>
              {openMenu === 'notif' && (
                <div className="absolute end-0 mt-2 w-80 rounded-md bg-surface-container-lowest border border-outline-variant shadow-lg z-30 overflow-hidden">
                  <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-on-surface">
                      {isAr ? 'التنبيهات' : 'Notifications'}
                    </span>
                    <span className="text-[11px] font-semibold rounded-full bg-secondary-container text-on-secondary-container px-2 py-0.5 tabular-nums">
                      {isAr ? `${notifications.length} تنبيه` : `${notifications.length} alerte(s)`}
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-[12px] text-on-surface-variant">
                        {isAr ? 'لا توجد تنبيهات مخزون أو صلاحية.' : 'Aucune alerte de stock ou d’expiration.'}
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            onSelectSection('inventory');
                            setOpenMenu(null);
                          }}
                          className="w-full text-start px-4 py-3 hover:bg-surface-container-low/50 cursor-pointer block"
                        >
                          <p
                            className={`text-[13px] font-semibold ${
                              n.isExpired ? 'text-error' : n.kind === 'expiry' ? 'text-warning' : 'text-on-surface'
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-[12px] text-on-surface-variant mt-0.5">{n.detail}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
                aria-haspopup="true"
                aria-expanded={openMenu === 'profile'}
                className="inline-flex items-center gap-2.5 ps-1.5 pe-2.5 py-1 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 text-[11px] font-semibold">
                  {initials}
                </span>
                <span className="hidden md:flex flex-col items-start text-start">
                  <span className="text-[12px] font-medium text-on-surface leading-tight">
                    {user.name}
                  </span>
                  <span className="text-[11px] text-on-surface-variant leading-tight">
                    {primaryRole}
                  </span>
                </span>
                <ChevronDown className="w-4 h-4 text-on-surface-variant hidden md:inline" />
              </button>
              {openMenu === 'profile' && (
                <div className="absolute end-0 mt-2 w-48 rounded-md bg-surface-container-lowest border border-outline-variant shadow-lg py-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('settings');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-on-surface-variant" />
                    <span>{isAr ? 'ملفي الشخصي' : 'Mon profil'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('settings');
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-on-surface-variant" />
                    <span>{isAr ? 'الإعدادات' : 'Paramètres'}</span>
                  </button>
                  <div className="my-1 border-t border-outline-variant" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-error hover:bg-error-container/50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{isAr ? 'تسجيل الخروج' : 'Déconnexion'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto flex flex-col gap-6">
          {children}
        </main>
      </div>
    </div>
  );
};
