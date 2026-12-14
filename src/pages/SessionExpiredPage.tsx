import React from 'react';
import { Clock } from 'lucide-react';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { useI18n } from '../i18n';

interface SessionExpiredPageProps {
  workspaceName?: string;
  onSignInAgain: () => void;
  onResetPassword: () => void;
}

export const SessionExpiredPage: React.FC<SessionExpiredPageProps> = ({
  workspaceName = 'Boutique Principale Alger',
  onSignInAgain,
  onResetPassword,
}) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';

  return (
    <AuthSplitLayout
      portalLabel={isAr ? 'حالة الجلسة' : 'État de session'}
      heroHeadline={
        isAr
          ? 'تسجيل الخروج التلقائي يحمي أجهزة نقاط البيع المشتركة.'
          : 'La déconnexion automatique protège les terminaux de caisse partagés.'
      }
      heroSubtext={
        isAr
          ? 'يتم قفل الجلسات الخاملة تلقائياً للحفاظ على خصوصية أسعار الجملة وفواتير الموردين.'
          : 'Les sessions inactives se verrouillent automatiquement pour préserver vos tarifs gros et factures fournisseurs.'
      }
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="w-12 h-12 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center">
          <Clock className="w-6 h-6" />
        </div>

        <header className="flex flex-col gap-2">
          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-on-surface">
            {isAr ? 'انتهت صلاحية جلستك' : 'Votre session a expiré'}
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            {isAr
              ? 'لأمان متجرك، تم تسجيل خروجك بعد فترة من عدم النشاط. سجل الدخول مجدداً للمتابعة.'
              : 'Pour la sécurité de votre boutique, vous avez été déconnecté après une période d’inactivité. Reconnectez-vous pour continuer.'}
          </p>
        </header>

        <div className="rounded bg-surface-container-low border border-outline-variant px-4 py-3 flex items-center justify-between">
          <span className="text-[12px] text-on-surface-variant">
            {isAr ? 'آخر مساحة عمل نشطة' : 'Dernier espace actif'}
          </span>
          <span className="font-mono text-[12px] font-medium text-on-surface">{workspaceName}</span>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onSignInAgain}
            className="w-full inline-flex items-center justify-center gap-2 rounded bg-primary text-on-primary px-4 py-2.5 text-[14px] font-medium transition-opacity hover:opacity-95 cursor-pointer"
          >
            {isAr ? 'تسجيل الدخول مجدداً' : 'Se reconnecter'}
          </button>

          <button
            type="button"
            onClick={onResetPassword}
            className="w-full inline-flex items-center justify-center gap-2 rounded bg-surface-container-lowest border border-outline-variant text-on-surface px-4 py-2.5 text-[14px] font-medium transition-colors hover:bg-surface-container-low cursor-pointer"
          >
            {isAr ? 'إعادة تعيين كلمة المرور' : 'Réinitialiser le mot de passe'}
          </button>
        </div>
      </div>
    </AuthSplitLayout>
  );
};
