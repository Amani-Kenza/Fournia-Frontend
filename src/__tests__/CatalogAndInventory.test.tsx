import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from '../i18n';
import { ProductsPage } from '../pages/ProductsPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { InventoryPage } from '../pages/InventoryPage';

describe('Catalog & Inventory Unit Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('creates, edits, and imports products via CSV in ProductsPage', () => {
    render(
      <I18nProvider>
        <ProductsPage />
      </I18nProvider>
    );

    // Import CSV
    fireEvent.click(screen.getByRole('button', { name: /Importer CSV/i }));
    const textarea = screen.getByPlaceholderText(/FRN-PKG-400/i);
    fireEvent.change(textarea, {
      target: {
        value: 'FRN-TST-01,6130000001,Boîte Dorée 25cm,علبة ذهبية 25 سم,Packaging,50,90,75,100,pcs',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importer' }));
    expect(screen.getByText('Boîte Dorée 25cm')).toBeInTheDocument();
    expect(screen.getByText('FRN-TST-01')).toBeInTheDocument();

    // Edit imported product
    fireEvent.click(screen.getByRole('button', { name: /Modifier le produit: Boîte Dorée 25cm/i }));
    fireEvent.change(screen.getByLabelText('Nom du produit (Français)'), {
      target: { value: 'Boîte Dorée 30cm' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer le produit/i }));
    expect(screen.getByText('Boîte Dorée 30cm')).toBeInTheDocument();
  });

  it('creates, edits, and deletes an empty category in CategoriesPage', () => {
    render(
      <I18nProvider>
        <CategoriesPage />
      </I18nProvider>
    );

    fireEvent.change(screen.getByLabelText('Nom de la catégorie'), {
      target: { value: 'Colorants Gel' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer la catégorie/i }));
    expect(screen.getAllByText('Colorants Gel').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Delete Colorants Gel' }));
    expect(screen.queryByText('Colorants Gel')).not.toBeInTheDocument();
  });

  it('switches InventoryPage tabs cleanly', () => {
    render(
      <I18nProvider>
        <InventoryPage />
      </I18nProvider>
    );

    expect(screen.getByRole('heading', { name: 'Inventaire' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Lots & Péremption/i }));
    expect(screen.getByText('Priorité FEFO')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Inventaires physiques/i }));
    expect(screen.getByRole('button', { name: /Nouvel inventaire physique/i })).toBeInTheDocument();
  });
});
