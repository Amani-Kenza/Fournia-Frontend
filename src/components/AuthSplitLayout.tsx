import React from 'react';
import { useI18n } from '../i18n';

const HERO_IMAGE_URL = './hero-pastry-supplies.jpg';

export const FourniaMark: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const imgCls = size === 'sm' ? 'h-9' : size === 'lg' ? 'h-14' : 'h-11';

  return (
    <img
      src="./fournia-logo.png"
      alt="Fournia"
      className={`${imgCls} w-auto object-contain shrink-0`}
    />
  );
};

interface AuthSplitLayoutProps {
  heroHeadline: string;
  heroSubtext: string;
  portalLabel: string;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  heroHeadline,
  heroSubtext,
  portalLabel,
  children,
}) => {
  const { locale, setLocale } = useI18n();

  return (
    <main className="min-h-screen lg:h-screen lg:overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-surface text-on-surface font-body antialiased">
      {/* Left Visual Panel (fixed to viewport, non-scrollable) */}
      <section className="relative hidden lg:flex lg:h-full flex-col justify-between p-10 bg-deep-cocoa overflow-hidden">
        <img
          src={HERO_IMAGE_URL}
          alt="Artisanal pastry-making supplies and cake-decorating tools on a warm cream marble counter"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-cocoa/95 via-deep-cocoa/45 to-deep-cocoa/20" />

        <div className="relative z-10 inline-flex items-center bg-white/95 border border-outline-variant rounded-md px-3.5 py-1.5 w-fit shadow-sm">
          <FourniaMark size="sm" />
        </div>

        <div className="relative z-10 max-w-md flex flex-col gap-3">
          <p className="font-headline text-[22px] leading-[28px] font-semibold text-on-primary text-balance">
            {heroHeadline}
          </p>
          <p className="font-body text-[14px] leading-[20px] text-on-primary/85 text-pretty">
            {heroSubtext}
          </p>
        </div>
      </section>

      {/* Right Form / Status Panel (independently scrollable) */}
      <section className="flex flex-col justify-between p-6 sm:p-10 lg:p-16 bg-surface lg:h-full lg:overflow-y-auto">
        <div className="flex items-center justify-between lg:justify-end gap-4">
          <div className="flex items-center lg:hidden">
            <FourniaMark size="md" />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[12px] font-medium text-on-surface-variant">{portalLabel}</span>
            <div className="inline-flex items-center rounded border border-outline-variant bg-surface-container-lowest p-0.5">
              <button
                type="button"
                onClick={() => setLocale('fr')}
                className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold cursor-pointer transition-colors ${
                  locale === 'fr' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLocale('ar')}
                className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold cursor-pointer transition-colors ${
                  locale === 'ar' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                العربية
              </button>
            </div>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">{children}</div>

        <div className="text-center lg:text-start">
          <p className="text-[12px] text-on-surface-variant">
            © 2026 Fournia · Fournitures &amp; Ingrédients de Gâteaux
          </p>
        </div>
      </section>
    </main>
  );
};
