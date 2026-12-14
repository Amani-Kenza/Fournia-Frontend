import React, { useState } from 'react';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { useI18n } from '../i18n';

interface ForgotPasswordPageProps {
  onBackToLogin: () => void;
  onSimulateResetLink?: () => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onBackToLogin,
  onSimulateResetLink,
}) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(false);
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError(isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Veuillez saisir une adresse email valide.');
      return;
    }
    setError(null);
    setSent(true);
  };

  return (
    <AuthSplitLayout
      portalLabel={isAr ? 'استعادة الحساب' : 'Récupération du compte'}
      heroHeadline={
        isAr
          ? 'استعادة آمنة لحسابات فريق المتجر.'
          : 'Récupération sécurisée pour l’équipe de votre boutique.'
      }
      heroSubtext={
        isAr
          ? 'تنتهي صلاحية روابط إعادة التعيين بعد 30 دقيقة لحماية المخزون والأسعار وسجلات البيع.'
          : 'Les liens de réinitialisation expirent après 30 minutes pour protéger votre stock, vos tarifs gros et vos ventes.'
      }
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onBackToLogin}
            className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary w-fit text-[12px] font-medium cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAr ? 'العودة إلى تسجيل الدخول' : 'Retour à la connexion'}</span>
          </button>

          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-on-surface mt-2">
            {isAr ? 'نسيت كلمة المرور' : 'Mot de passe oublié'}
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            {isAr
              ? 'أدخل بريدك الإلكتروني المسجل وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.'
              : 'Entrez votre adresse email enregistrée et nous vous enverrons un lien de réinitialisation.'}
          </p>
        </header>

        {sent && (
          <div
            role="status"
            className="rounded bg-success-container border border-success/30 px-3.5 py-3 flex items-start gap-2.5"
          >
            <MailCheck className="w-[18px] h-[18px] text-on-success-container shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <span className="text-[14px] font-semibold text-on-success-container">
                {isAr ? 'تم إرسال الرابط' : 'Lien envoyé'}
              </span>
              <span className="text-[12px] text-on-success-container">
                {isAr
                  ? 'إذا كان هناك حساب مطابق لهذا البريد، سيتم إرسال رابط إعادة التعيين.'
                  : 'Si un compte correspond à cet email, un lien de réinitialisation a été envoyé.'}
              </span>
              {onSimulateResetLink && (
                <button
                  type="button"
                  onClick={onSimulateResetLink}
                  className="text-[12px] font-semibold text-primary hover:underline w-fit mt-1 cursor-pointer"
                >
                  {isAr ? 'فتح شاشة تعيين كلمة المرور →' : 'Ouvrir l’écran de nouveau mot de passe →'}
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface">
              {isAr ? 'البريد الإلكتروني' : 'Adresse email'}
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="amina@fournia.dz"
              aria-invalid={error ? 'true' : undefined}
              className={`h-10 w-full rounded bg-surface-container-lowest border px-3 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                error ? 'border-error' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {error && (
              <span role="alert" className="text-[12px] text-error">
                {error}
              </span>
            )}
          </label>

          <button
            type="submit"
            className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded bg-primary text-on-primary px-4 py-2.5 text-[14px] font-medium transition-opacity hover:opacity-95 cursor-pointer"
          >
            {isAr ? 'إرسال رابط إعادة التعيين' : 'Envoyer le lien'}
          </button>
        </form>

        <footer className="pt-4 border-t border-outline-variant text-center">
          <p className="text-[12px] text-on-surface-variant">
            {isAr
              ? 'هل تحتاج إلى مساعدة؟ تواصل مع مالك المتجر أو المسؤول.'
              : 'Besoin d’aide ? Contactez le propriétaire ou l’administrateur.'}
          </p>
        </footer>
      </div>
    </AuthSplitLayout>
  );
};
