import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider, formatDzd } from '../i18n';
import { PosPage } from '../pages/PosPage';

describe('PosPage Unit Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders empty state, filters category tabs, and updates amount paid / change', () => {
    render(
      <I18nProvider>
        <PosPage />
      </I18nProvider>
    );

    expect(screen.getByRole('heading', { name: 'Point de Vente' })).toBeInTheDocument();
    expect(screen.getByText('Panier vide')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Encaisser la vente/i })).toBeDisabled();

    // Barcode not found triggers warning toast
    const barcodeInput = screen.getByPlaceholderText('Scanner code-barres + Entrée');
    fireEvent.change(barcodeInput, { target: { value: 'UNKNOWN-999' } });
    fireEvent.keyDown(barcodeInput, { key: 'Enter', code: 'Enter' });
    expect(screen.getByText(/not found in catalog/i)).toBeInTheDocument();

    // Amount paid input updates change due
    const paidInput = screen.getByLabelText(/Montant encaissé/i);
    fireEvent.change(paidInput, { target: { value: '2500' } });
    expect(screen.getByLabelText(/Monnaie à rendre/i)).toHaveValue(formatDzd(2500, 'fr'));
  });

  it('clears search from empty catalog state', () => {
    render(
      <I18nProvider>
        <PosPage />
      </I18nProvider>
    );

    const searchInput = screen.getByPlaceholderText('Rechercher par nom ou SKU...');
    fireEvent.change(searchInput, { target: { value: 'Chocolat' } });
    expect(screen.getByText('Produit introuvable')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }));
    expect(searchInput).toHaveValue('');
  });
});
