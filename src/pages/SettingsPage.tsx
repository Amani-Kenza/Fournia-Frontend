import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useI18n } from '../i18n';
import { api } from '../services/api';
import { Locale } from '../types';

export const SettingsPage: React.FC = () => {
  const { t, setLocale } = useI18n();
  const queryClient = useQueryClient();
  const [savedNotice, setSavedNotice] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: api.getSettings,
  });

  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [defaultLocale, setDefaultLocale] = useState<Locale>('fr');
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);

  useEffect(() => {
    if (settings) {
      setShopName(settings.shop_name);
      setPhone(settings.phone || '');
      setAddress(settings.address || '');
      setDefaultLocale(settings.default_locale);
      setAllowNegativeStock(settings.allow_negative_stock);
    }
  }, [settings]);

  const mutation = useMutation({
    mutationFn: api.updateSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(['settings'], updated);
      setLocale(updated.default_locale);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    },
  });

  if (isLoading) {
    return <div className="text-sm text-[#667085]">Chargement...</div>;
  }

  return (
    <div className="max-w-2xl bg-white border border-[#E3EAF2] rounded-xl p-6 space-y-5">
      <h2 className="text-lg font-bold text-[#1D2939]">{t.settings.title}</h2>

      {savedNotice && (
        <div className="rounded-lg bg-[#20A88A]/10 border border-[#20A88A]/30 px-3.5 py-2.5 text-xs font-semibold text-[#20A88A]">
          {t.settings.saved}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#1D2939] mb-1">
            {t.settings.shopName}
          </label>
          <input
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E3EAF2] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1D2939] mb-1">
              {t.settings.phone}
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E3EAF2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1D2939] mb-1">
              {t.settings.defaultLocale}
            </label>
            <select
              value={defaultLocale}
              onChange={(e) => setDefaultLocale(e.target.value as Locale)}
              className="w-full h-10 px-3 rounded-lg border border-[#E3EAF2] text-sm bg-white"
            >
              <option value="fr">Français</option>
              <option value="ar">العربية (RTL)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1D2939] mb-1">
            {t.settings.address}
          </label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E3EAF2] text-sm"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#1D2939] cursor-pointer">
          <input
            type="checkbox"
            checked={allowNegativeStock}
            onChange={(e) => setAllowNegativeStock(e.target.checked)}
            className="w-4 h-4 rounded border-[#E3EAF2]"
          />
          <span>{t.settings.allowNegativeStock}</span>
        </label>
      </div>

      <button
        type="button"
        disabled={mutation.isPending}
        onClick={() =>
          mutation.mutate({
            shop_name: shopName,
            phone: phone || null,
            address: address || null,
            default_locale: defaultLocale,
            allow_negative_stock: allowNegativeStock,
          })
        }
        className="px-5 py-2.5 rounded-lg bg-[#3478C8] hover:bg-[#173B67] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
      >
        {t.settings.save}
      </button>
    </div>
  );
};
