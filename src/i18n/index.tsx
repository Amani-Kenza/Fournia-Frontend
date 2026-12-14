import React, { createContext, useContext, useEffect, useState } from 'react';
import { Locale } from '../types';

const translations = {
  fr: {
    brandTagline: 'Fournitures & Ingrédients de Gâteaux',
    loginTitle: 'Connexion à votre boutique',
    loginSubtitle: 'Accédez à la caisse, au stock et aux comptes clients.',
    emailLabel: 'Adresse email',
    passwordLabel: 'Mot de passe',
    signIn: 'Se connecter',
    signingIn: 'Connexion...',
    logout: 'Déconnexion',
    nav: {
      dashboard: 'Tableau de bord',
      pos: 'Point de Vente (POS)',
      sales: 'Ventes & Retours',
      products: 'Catalogue Produits',
      inventory: 'Stock & Lots',
      purchases: 'Achats & Réceptions',
      customers: 'Clients & Dettes',
      suppliers: 'Fournisseurs',
      finance: 'Caisse & Dépenses',
      reports: 'Rapports',
      settings: 'Paramètres',
    },
    dashboard: {
      title: 'Tableau de bord',
      subtitle: 'Vue opérationnelle de la boutique en temps réel',
      salesToday: 'Ventes complétées',
      grossProfit: 'Marge brute estimée',
      customerDebts: 'Créances clients',
      stockAlerts: 'Alertes stock & péremption',
      milestoneNotice: 'Socle Fondation (Jalon 1) actif — les modules Catalogue, Stock et POS suivront selon la feuille de route.',
    },
    settings: {
      title: 'Paramètres de la boutique',
      shopName: 'Nom de la boutique',
      phone: 'Téléphone',
      address: 'Adresse',
      defaultLocale: 'Langue par défaut',
      receiptHeader: 'En-tête du ticket',
      receiptFooter: 'Pied du ticket',
      allowNegativeStock: 'Autoriser le stock négatif',
      save: 'Enregistrer',
      saved: 'Paramètres enregistrés.',
    },
  },
  ar: {
    brandTagline: 'مستلزمات الحلويات، التغليف والأفراح',
    loginTitle: 'تسجيل الدخول إلى المتجر',
    loginSubtitle: 'الوصول إلى نقطة البيع، المخزون وحسابات الزبائن.',
    emailLabel: 'البريد الإلكتروني',
    passwordLabel: 'كلمة المرور',
    signIn: 'تسجيل الدخول',
    signingIn: 'جاري الدخول...',
    logout: 'تسجيل الخروج',
    nav: {
      dashboard: 'لوحة القيادة',
      pos: 'نقطة البيع',
      sales: 'المبيعات والمرتجعات',
      products: 'دليل المنتجات',
      inventory: 'المخزون والدفعات',
      purchases: 'المشتريات والاستلام',
      customers: 'الزبائن والديون',
      suppliers: 'الموردون',
      finance: 'الصندوق والمصاريف',
      reports: 'التقارير',
      settings: 'الإعدادات',
    },
    dashboard: {
      title: 'لوحة القيادة',
      subtitle: 'نظرة فورية على أداء المتجر',
      salesToday: 'المبيعات المكتملة',
      grossProfit: 'الربح الإجمالي التقديري',
      customerDebts: 'ديون الزبائن',
      stockAlerts: 'تنبيهات المخزون والصلاحية',
      milestoneNotice: 'المرحلة الأولى (الأساس) جاهزة — سيتم إضافة وحدات الدليل والمخزون ونقطة البيع تباعاً.',
    },
    settings: {
      title: 'إعدادات المتجر',
      shopName: 'اسم المتجر',
      phone: 'الهاتف',
      address: 'العنوان',
      defaultLocale: 'اللغة الافتراضية',
      receiptHeader: 'رأس الوصل',
      receiptFooter: 'تذييل الوصل',
      allowNegativeStock: 'السماح بالمخزون السالب',
      save: 'حفظ التغييرات',
      saved: 'تم حفظ الإعدادات.',
    },
  },
};

export function formatDzd(amount: number, locale: Locale = 'fr'): string {
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return locale === 'ar' ? `${formatted} د.ج` : `${formatted} DZD`;
}

interface I18nContextValue {
  locale: Locale;
  isRtl: boolean;
  setLocale: (locale: Locale) => void;
  t: (typeof translations)['fr'];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('fournia_locale') : null;
    return saved === 'ar' ? 'ar' : 'fr';
  });

  const isRtl = locale === 'ar';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('fournia_locale', locale);
    } catch {
      // ignore
    }
  }, [locale, isRtl]);

  return (
    <I18nContext.Provider
      value={{
        locale,
        isRtl,
        setLocale: setLocaleState,
        t: translations[locale],
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
