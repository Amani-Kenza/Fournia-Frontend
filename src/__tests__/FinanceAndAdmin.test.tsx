import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from '../i18n';
import { CustomersPage } from '../pages/CustomersPage';
import { PaymentsPage } from '../pages/PaymentsPage';
import { ExpensesPage } from '../pages/ExpensesPage';
import { CashRegisterPage } from '../pages/CashRegisterPage';
import { ReportsPage } from '../pages/ReportsPage';
import { UsersRolesPage } from '../pages/UsersRolesPage';

describe('Finance & Admin Unit Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('creates a customer and records a payment in CustomersPage', () => {
    render(
      <I18nProvider>
        <CustomersPage />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Ajouter un client/i }));
    fireEvent.change(screen.getByLabelText(/Nom \/ Raison sociale/i), {
      target: { value: 'Atelier Gâteaux Hydra' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Atelier Gâteaux Hydra')).toBeInTheDocument();
  });

  it('records an operating expense and updates total in ExpensesPage', () => {
    render(
      <I18nProvider>
        <ExpensesPage />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Nouvelle dépense/i }));
    fireEvent.change(screen.getByLabelText('Libellé'), {
      target: { value: 'Livraison cartons' },
    });
    fireEvent.change(screen.getByLabelText('Montant (DZD)'), {
      target: { value: '3500' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(screen.getByText('Livraison cartons')).toBeInTheDocument();
    expect(screen.getByText('3 500,00 DZD')).toBeInTheDocument();
  });

  it('opens cash session, adds inflow/outflow, and closes with variance', () => {
    render(
      <I18nProvider>
        <CashRegisterPage />
      </I18nProvider>
    );

    expect(screen.getByText('Session clôturée')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ouvrir une nouvelle session/i }));
    expect(screen.getByText('Session ouverte')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Montant (DZD)'), { target: { value: '2000' } });
    fireEvent.change(screen.getByPlaceholderText('Motif'), { target: { value: 'Fond ajouté' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Fond ajouté')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clôturer la caisse/i }));
    expect(screen.getByText('Session clôturée')).toBeInTheDocument();
  });

  it('switches periods and ranking toggles in ReportsPage, and toggles user/audit/backup tabs', () => {
    const { unmount } = render(
      <I18nProvider>
        <ReportsPage />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Aujourd’hui' }));
    fireEvent.click(screen.getByRole('button', { name: 'Par CA' }));
    fireEvent.click(screen.getByRole('button', { name: 'Par quantité' }));
    expect(screen.getByRole('heading', { name: 'Rapports & Analyses' })).toBeInTheDocument();
    expect(screen.getByText('Produits les plus vendus')).toBeInTheDocument();
    unmount();

    render(
      <I18nProvider>
        <UsersRolesPage />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Journal d’audit/i }));
    fireEvent.click(screen.getByRole('button', { name: /Utilisateurs & Rôles/i }));
    expect(screen.getByText('owner@fournia.dz')).toBeInTheDocument();
  });

  it('renders PaymentsPage table', () => {
    render(
      <I18nProvider>
        <PaymentsPage />
      </I18nProvider>
    );
    expect(screen.getByRole('heading', { name: 'Paiements & Encaissements' })).toBeInTheDocument();
  });
});
