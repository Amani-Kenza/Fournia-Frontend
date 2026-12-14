import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { useI18n } from '../i18n';

interface UnauthorizedAccessPageProps {
  onReturnToDashboard?: () => void;
  onSwitchAccount: () => void;
}

export const UnauthorizedAccessPage: React.FC<UnauthorizedAccessPageProps> = ({
  onReturnToDashboard,
  onSwitchAccount,
}) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';

  return (
    <AuthSplitLayout
      portalLabel={isAr ? 'صلاحيات الوصول' : 'Contrôle d’accès'}
      heroHeadline={
        isAr
          ? 'صلاحيات محددة لكل دور لحماية البيانات الحساسة.'
          : 'Des permissions par rôle pour protéger vos opérations sensibles.'
      }
      heroSubtext={
        isAr
          ? 'تتطلب الإجراءات الإدارية والخصومات وتعديلات المخزون صلاحيات المالك.'
          : 'Les paramètres boutique, remises exceptionnelles et clôtures de caisse nécessitent les droits propriétaire.'
      }
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="w-12 h-12 rounded-md bg-error-container text-on-error-container flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <header className="flex flex-col gap-2">
          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-on-surface">
            {isAr ? 'الوصول مقيد' : 'Accès restreint'}
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            {isAr
              ? 'ليس لدى حسابك الصلاحية المطلوبة للوصول إلى هذه الصفحة. تواصل مع مالك المتجر.'
              : 'Votre compte ne dispose pas des autorisations nécessaires pour accéder à cette section. Contactez le propriétaire.'}
          </p>
        </header>

        <div className="flex flex-col gap-3">
          {onReturnToDashboard && (
            <button
              type="button"
              onClick={onReturnToDashboard}
              className="w-full inline-flex items-center justify-center gap-2 rounded bg-primary text-on-primary px-4 py-2.5 text-[14px] font-medium transition-opacity hover:opacity-95 cursor-pointer"
            >
              {isAr ? 'العودة إلى لوحة القيادة' : 'Retour au tableau de bord'}
            </button>
          )}

          <button
            type="button"
            onClick={onSwitchAccount}
            className="w-full inline-flex items-center justify-center gap-2 rounded bg-surface-container-lowest border border-outline-variant text-on-surface px-4 py-2.5 text-[14px] font-medium transition-colors hover:bg-surface-container-low cursor-pointer"
          >
            {isAr ? 'تسجيل الدخول بحساب آخر' : 'Changer de compte'}
          </button>
        </div>
      </div>
    </AuthSplitLayout>
  );
};
