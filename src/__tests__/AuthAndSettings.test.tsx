import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../i18n';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { SessionExpiredPage } from '../pages/SessionExpiredPage';
import { UnauthorizedAccessPage } from '../pages/UnauthorizedAccessPage';
import { SettingsPage } from '../pages/SettingsPage';
import { api } from '../services/api';

describe('Auth & Settings Component Unit Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('renders AuthSplitLayout with portal label, headline, and child content', () => {
    render(
      <I18nProvider>
        <AuthSplitLayout
          portalLabel="Portail Test"
          heroHeadline="Titre Hero"
          heroSubtext="Description Hero"
        >
          <div>Formulaire Enfant</div>
        </AuthSplitLayout>
      </I18nProvider>
    );

    expect(screen.getByText('Portail Test')).toBeInTheDocument();
    expect(screen.getByText('Titre Hero')).toBeInTheDocument();
    expect(screen.getByText('Formulaire Enfant')).toBeInTheDocument();
  });

  it('validates ResetPasswordPage minimum length and updates password', () => {
    const onBack = vi.fn();
    render(
      <I18nProvider>
        <ResetPasswordPage onBackToLogin={onBack} />
      </I18nProvider>
    );

    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'short' } });
    fireEvent.change(inputs[1], { target: { value: 'short' } });
    fireEvent.submit(inputs[0].closest('form')!);
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.change(inputs[0], { target: { value: 'Fournia2026!' } });
    fireEvent.change(inputs[1], { target: { value: 'Fournia2026!' } });
    fireEvent.submit(inputs[0].closest('form')!);
    expect(screen.getByRole('button', { name: /Se connecter|Connexion/i })).toBeInTheDocument();
  });

  it('renders SessionExpiredPage and triggers sign in and reset callbacks', () => {
    const onSignIn = vi.fn();
    const onReset = vi.fn();
    render(
      <I18nProvider>
        <SessionExpiredPage
          workspaceName="Boutique Alger"
          onSignInAgain={onSignIn}
          onResetPassword={onReset}
        />
      </I18nProvider>
    );

    expect(screen.getByText(/Boutique Alger/i)).toBeInTheDocument();
    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 2]);
    fireEvent.click(buttons[buttons.length - 1]);
    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('renders UnauthorizedAccessPage and invokes return/switch callbacks', () => {
    const onReturn = vi.fn();
    const onSwitch = vi.fn();
    render(
      <I18nProvider>
        <UnauthorizedAccessPage onReturnToDashboard={onReturn} onSwitchAccount={onSwitch} />
      </I18nProvider>
    );

    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 2]);
    fireEvent.click(buttons[buttons.length - 1]);
    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });

  it('renders SettingsPage, loads shop settings, and saves updates', async () => {
    vi.spyOn(api, 'getSettings').mockResolvedValue({
      id: 's1',
      shop_name: 'Fournia, Fournitures & Ingrédients de Gâteaux',
      phone: '+213 555 00 00 00',
      address: 'Alger',
      currency: 'DZD',
      timezone: 'Africa/Algiers',
      default_locale: 'fr',
      allow_negative_stock: false,
      expiry_alert_days: 15,
    });
    const updateSpy = vi.spyOn(api, 'updateSettings').mockResolvedValue({
      id: 's1',
      shop_name: 'Fournia Alger Centre',
      phone: '+213 555 00 00 00',
      address: 'Alger',
      currency: 'DZD',
      timezone: 'Africa/Algiers',
      default_locale: 'fr',
      allow_negative_stock: false,
      expiry_alert_days: 15,
    });

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <SettingsPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Fournia, Fournitures & Ingrédients de Gâteaux')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByDisplayValue('Fournia, Fournitures & Ingrédients de Gâteaux'), {
      target: { value: 'Fournia Alger Centre' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });
  });
});
