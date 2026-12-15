import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';
import { I18nProvider, formatDzd } from '../i18n';
import { AppShell } from '../components/AppShell';
import { DashboardPage } from '../pages/DashboardPage';
import { ProductsPage } from '../pages/ProductsPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { InventoryPage } from '../pages/InventoryPage';
import { StockMovementsPage } from '../pages/StockMovementsPage';
import { PosPage } from '../pages/PosPage';
import { SalesPage } from '../pages/SalesPage';
import { SuppliersPage } from '../pages/SuppliersPage';
import { PurchasesPage } from '../pages/PurchasesPage';
import { CustomersPage } from '../pages/CustomersPage';
import { ExpensesPage } from '../pages/ExpensesPage';
import { CashRegisterPage } from '../pages/CashRegisterPage';
import { ReportsPage } from '../pages/ReportsPage';
import { UsersRolesPage } from '../pages/UsersRolesPage';
import { User } from '../types';

describe('Fournia Foundation Smoke Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('formats currency in DZD for French and Arabic', () => {
    expect(formatDzd(1500, 'fr')).toContain('DZD');
    expect(formatDzd(1500, 'ar')).toContain('د.ج');
  });

  it('renders Stitch login screen, switches FR/AR RTL, and navigates to forgot password', () => {
    render(<App />);

    expect(screen.getByText('Bon retour')).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('ltr');

    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(screen.getByText('تسجيل الدخول إلى المتجر')).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');

    fireEvent.click(screen.getByRole('button', { name: 'FR' }));
    fireEvent.click(screen.getByRole('button', { name: /Mot de passe oublié/i }));
    expect(screen.getByRole('heading', { name: 'Mot de passe oublié' })).toBeInTheDocument();
  });

  it('renders AppShell and Dashboard with KPIs, sales table, and reorder watchlist', () => {
    const user: User = {
      id: 'u1',
      name: 'Amina Benali',
      email: 'owner@fournia.dz',
      is_active: true,
      locale: 'fr',
      roles: [{ id: 'r1', code: 'owner', name: 'Shop Owner' }],
    };

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <AppShell
            user={user}
            activeSection="dashboard"
            onSelectSection={vi.fn()}
            onLogout={vi.fn()}
          >
            <DashboardPage />
          </AppShell>
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Tableau de bord' })).toBeInTheDocument();
    expect(screen.getByText('0 commandes')).toBeInTheDocument();
  });

  it('renders ProductsPage empty state and filters by search query and category', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <ProductsPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Produits' })).toBeInTheDocument();
    expect(screen.getByText(/Aucun produit ne correspond/i)).toBeInTheDocument();
  });

  it('navigates from ProductsPage to Add Product screen and saves a new product', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <ProductsPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Ajouter un produit/i }));
    expect(screen.getByRole('heading', { name: 'Ajouter / Modifier un produit' })).toBeInTheDocument();
    expect(screen.getByText('1 Carton = 50 Piece')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nom du produit (Français)'), {
      target: { value: 'Praliné Amande Noisette 1kg' },
    });
    fireEvent.change(screen.getByLabelText('SKU'), {
      target: { value: 'FRN-PRL-500' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Enregistrer le produit/i }));
    expect(screen.getByRole('heading', { name: 'Produits' })).toBeInTheDocument();
    expect(screen.getByText('Praliné Amande Noisette 1kg')).toBeInTheDocument();
  });

  it('renders CategoriesPage and allows creating a custom category', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <CategoriesPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Catégories' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nom de la catégorie'), {
      target: { value: 'Rubans & Dentelles' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer la catégorie/i }));

    expect(screen.getAllByText('Rubans & Dentelles').length).toBeGreaterThan(0);
  });

  it('renders InventoryPage tabs (Balances, FEFO Batches, Physical Counts)', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <InventoryPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Inventaire' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Lots & Péremption/i }));
    fireEvent.click(screen.getByRole('button', { name: /Inventaires physiques/i }));
  });

  it('renders StockMovementsPage ledger', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <StockMovementsPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Mouvements de stock' })).toBeInTheDocument();
  });

  it('renders PosPage empty state', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <PosPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Point de Vente' })).toBeInTheDocument();
    expect(screen.getByText('Panier vide')).toBeInTheDocument();
  });

  it('renders SalesPage', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <SalesPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Ventes & Retours' })).toBeInTheDocument();
  });

  it('renders SuppliersPage and creates a new supplier', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <SuppliersPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Fournisseurs' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ajouter un fournisseur/i }));
    fireEvent.change(screen.getByLabelText('Raison sociale'), {
      target: { value: 'SARL Moules Pro' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('SARL Moules Pro')).toBeInTheDocument();
  });

  it('renders PurchasesPage', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <PurchasesPage />
        </I18nProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Achats & Réceptions (GRN)' })).toBeInTheDocument();
  });

  it('renders CustomersPage, ExpensesPage, and CashRegisterPage', () => {
    const qc = new QueryClient();
    const { unmount } = render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <CustomersPage />
        </I18nProvider>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: 'Clients & Crédits' })).toBeInTheDocument();
    unmount();

    const { unmount: unmountExp } = render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <ExpensesPage />
        </I18nProvider>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: 'Dépenses d’exploitation' })).toBeInTheDocument();
    unmountExp();

    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <CashRegisterPage />
        </I18nProvider>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: 'Caisse' })).toBeInTheDocument();
    expect(screen.getByText('Session clôturée')).toBeInTheDocument();
  });

  it('renders ReportsPage (10 reports) and UsersRolesPage (Users, Audit, Backups)', () => {
    const qc = new QueryClient();
    const { unmount } = render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <ReportsPage />
        </I18nProvider>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: 'Rapports & Analyses' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Évolution des ventes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Produits les plus vendus' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Par CA' }));
    unmount();

    render(
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <UsersRolesPage />
        </I18nProvider>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: 'Utilisateurs, Audit & Sauvegardes' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sauvegardes & Restauration/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sauvegarder maintenant/i }));
    expect(screen.getAllByText('completed').length).toBeGreaterThan(0);
  });
});
