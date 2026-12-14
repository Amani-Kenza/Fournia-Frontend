import React from 'react';
import { useI18n } from '../i18n';

const HERO_IMAGE_URL = './hero-pastry-supplies.jpg';

export const FourniaMark: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const boxCls = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-9 h-9' : 'w-8 h-8';
  const svgSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;

  return (
    <div className={`${boxCls} rounded bg-primary flex items-center justify-center shrink-0`}>
      <svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3C7.58 3 4 6.58 4 11V14H20V11C20 6.58 16.42 3 12 3Z" fill="#FFF7EF" />
        <rect x="3" y="16" width="18" height="3.5" rx="1.75" fill="#EFA875" />
      </svg>
    </div>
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

        <div className="relative z-10 inline-flex items-center gap-2.5 bg-surface-container-lowest/95 border border-outline-variant rounded-md px-3.5 py-2 w-fit shadow-sm">
          <FourniaMark size="sm" />
          <span className="font-headline text-[16px] font-semibold text-on-surface">Fournia</span>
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
          <div className="flex items-center gap-2.5 lg:hidden">
            <FourniaMark size="lg" />
            <span className="font-headline text-[18px] font-semibold text-on-surface">Fournia</span>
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
