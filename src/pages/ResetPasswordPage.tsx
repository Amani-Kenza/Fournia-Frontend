import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { useI18n } from '../i18n';

interface ResetPasswordPageProps {
  onBackToLogin: () => void;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onBackToLogin }) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError(
        isAr
          ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
          : 'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Les mots de passe ne correspondent pas.');
      return;
    }
    setError(null);
    setUpdated(true);
  };

  return (
    <AuthSplitLayout
      portalLabel={isAr ? 'تعيين كلمة مرور جديدة' : 'Nouveau mot de passe'}
      heroHeadline={
        isAr
          ? 'حافظ على أمان بيانات متجرك بكلمة مرور قوية.'
          : 'Protégez vos accès boutique avec un mot de passe robuste.'
      }
      heroSubtext={
        isAr
          ? 'استخدم كلمة مرور فريدة لا تشاركها مع أي تطبيقات أخرى.'
          : 'Utilisez un mot de passe unique, distinct de vos autres portails fournisseurs.'
      }
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-on-surface">
            {isAr ? 'إنشاء كلمة مرور جديدة' : 'Créer un nouveau mot de passe'}
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            {isAr
              ? 'اختر كلمة مرور جديدة لحساب متجرك في Fournia.'
              : 'Choisissez un nouveau mot de passe pour votre compte Fournia.'}
          </p>
        </header>

        {updated && (
          <div
            role="status"
            className="rounded bg-success-container border border-success/30 px-3.5 py-3 text-[12px] font-semibold text-on-success-container"
          >
            {isAr ? 'تم تحديث كلمة المرور بنجاح.' : 'Mot de passe mis à jour avec succès.'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-password" className="text-[12px] font-medium text-on-surface">
              {isAr ? 'كلمة المرور الجديدة' : 'Nouveau mot de passe'}
            </label>
            <div className="relative flex items-center">
              <input
                id="new-password"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={isAr ? '8 أحرف على الأقل' : 'Au moins 8 caractères'}
                className="h-10 w-full rounded bg-surface-container-lowest border border-outline-variant ps-3 pe-10 text-[14px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                aria-label="Afficher le nouveau mot de passe"
                className="absolute end-2.5 inline-flex items-center justify-center w-7 h-7 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <span className="text-[12px] text-on-surface-variant">
              {isAr ? '8 أحرف على الأقل مع رقم واحد.' : 'Minimum 8 caractères dont au moins un chiffre.'}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password" className="text-[12px] font-medium text-on-surface">
              {isAr ? 'تأكيد كلمة المرور' : 'Confirmer le mot de passe'}
            </label>
            <div className="relative flex items-center">
              <input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={isAr ? 'أعد إدخال كلمة المرور' : 'Confirmez le mot de passe'}
                className="h-10 w-full rounded bg-surface-container-lowest border border-outline-variant ps-3 pe-10 text-[14px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                aria-label="Afficher la confirmation"
                className="absolute end-2.5 inline-flex items-center justify-center w-7 h-7 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && (
              <span role="alert" className="text-[12px] text-error">
                {error}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded bg-primary text-on-primary px-4 py-2.5 text-[14px] font-medium transition-opacity hover:opacity-95 cursor-pointer"
          >
            {isAr ? 'تحديث كلمة المرور' : 'Mettre à jour le mot de passe'}
          </button>
        </form>

        <footer className="pt-4 border-t border-outline-variant text-center">
          <button
            type="button"
            onClick={onBackToLogin}
            className="text-[12px] font-medium text-primary hover:underline cursor-pointer"
          >
            {isAr ? 'العودة إلى تسجيل الدخول' : 'Retour à la connexion'}
          </button>
        </footer>
      </div>
    </AuthSplitLayout>
  );
};
