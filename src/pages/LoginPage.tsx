import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthSplitLayout, FourniaMark } from '../components/AuthSplitLayout';
import { useI18n } from '../i18n';
import { api } from '../services/api';
import { User } from '../types';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Veuillez saisir votre email ou identifiant.').email('Email invalide.'),
  password: z.string().min(1, 'Veuillez saisir votre mot de passe.'),
  remember: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LoginPageProps {
  onSuccess: (user: User) => void;
  onForgotPassword: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onForgotPassword }) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { remember: false },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const res = await api.login(values.email, values.password);
      onSuccess(res.user);
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
            : 'Email ou mot de passe incorrect.'
      );
    }
  };

  return (
    <AuthSplitLayout
      portalLabel={isAr ? 'بوابة التاجر' : 'Portail Marchand'}
      heroHeadline={
        isAr
          ? 'إدارة دقيقة للمخزون ومبيعات الجملة والتجزئة لمستلزمات الحلويات.'
          : 'Gestion précise du stock et des ventes gros & détail pour les fournitures et ingrédients de gâteaux.'
      }
      heroSubtext={
        isAr
          ? 'تابع دفعات الشوكولاتة، علب التغليف، أدوات التزيين وطلبات الزبائن من مساحة عمل واحدة هادئة.'
          : 'Suivez vos lots de couverture, boîtes pâtissières, décorations de mariage et comptes clients depuis un seul espace.'
      }
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <FourniaMark size="md" />
            <span className="font-headline text-[16px] font-semibold text-primary">Fournia</span>
          </div>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-on-surface mt-2">
            {isAr ? 'تسجيل الدخول إلى المتجر' : 'Bon retour'}
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            {isAr
              ? 'إدارة متجرك والمبيعات والمخزون في مكان واحد.'
              : 'Gérez votre boutique, vos ventes et votre stock en un seul endroit.'}
          </p>
        </header>

        {serverError && (
          <div
            role="alert"
            className="rounded bg-error-container border border-error/25 px-3.5 py-3 flex items-start gap-2.5"
          >
            <AlertCircle className="w-[18px] h-[18px] text-on-error-container shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <span className="text-[14px] font-semibold text-on-error-container">
                {isAr ? 'بيانات الدخول غير صالحة' : 'Identifiants invalides'}
              </span>
              <span className="text-[12px] text-on-error-container">{serverError}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface">
              {isAr ? 'البريد الإلكتروني' : 'Email'}
            </span>
            <input
              type="email"
              autoComplete="username"
              placeholder="amina@fournia.dz"
              {...register('email')}
              aria-invalid={errors.email ? 'true' : undefined}
              className={`h-10 w-full rounded bg-surface-container-lowest border px-3 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.email ? 'border-error' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.email && (
              <span role="alert" className="text-[12px] text-error">
                {errors.email.message}
              </span>
            )}
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password-input" className="text-[12px] font-medium text-on-surface">
              {isAr ? 'كلمة المرور' : 'Mot de passe'}
            </label>
            <div className="relative flex items-center">
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={isAr ? 'أدخل كلمة المرور' : 'Entrez votre mot de passe'}
                {...register('password')}
                aria-invalid={errors.password ? 'true' : undefined}
                className={`h-10 w-full rounded bg-surface-container-lowest border ps-3 pe-10 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.password ? 'border-error' : 'border-outline-variant focus:border-primary'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={showPassword}
                className="absolute end-2.5 inline-flex items-center justify-center w-7 h-7 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <span role="alert" className="text-[12px] text-error">
                {errors.password.message}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...register('remember')}
                className="w-4 h-4 rounded-sm border-outline text-primary focus:ring-primary/30"
              />
              <span className="text-[12px] text-on-surface">
                {isAr ? 'تذكرني' : 'Se souvenir de moi'}
              </span>
            </label>

            <button
              type="button"
              onClick={onForgotPassword}
              className="text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {isAr ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded bg-primary text-on-primary px-4 py-2.5 text-[14px] font-medium transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {isSubmitting
                ? isAr
                  ? 'جاري الدخول...'
                  : 'Connexion...'
                : isAr
                  ? 'تسجيل الدخول'
                  : 'Se connecter'}
            </span>
          </button>
        </form>

        <footer className="pt-4 border-t border-outline-variant text-center">
          <p className="text-[12px] text-on-surface-variant">
            {isAr
              ? 'يتم إنشاء الحسابات من قبل مالك المتجر أو المسؤول.'
              : 'Les comptes sont créés par le propriétaire ou l’administrateur de la boutique.'}
          </p>
        </footer>
      </div>
    </AuthSplitLayout>
  );
};
