import { CategoryItem, Product, ShopSettings, User } from '../types';

export const API_BASE_URL = (
  (import.meta as any).env?.VITE_API_BASE_URL || 'https://fournia-backend.onrender.com/api/v1'
).replace(/\/+$/, '');

const TOKEN_KEY = 'fournia_token';
let inMemoryToken: string | null = null;

export function getAuthToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  try {
    inMemoryToken = window.sessionStorage?.getItem(TOKEN_KEY) ?? null;
    return inMemoryToken;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
  try {
    const hw = (window as any).fourniaHardware;
    if (hw && typeof hw.setAuthToken === 'function') {
      void hw.setAuthToken(token);
    }
    if (window.sessionStorage) {
      if (token) {
        window.sessionStorage.setItem(TOKEN_KEY, token);
      } else {
        window.sessionStorage.removeItem(TOKEN_KEY);
      }
    }
  } catch {
    // ignore
  }
}

let activeRequestCount = 0;
const loadingListeners = new Set<(count: number) => void>();

function notifyLoadingListeners(): void {
  loadingListeners.forEach((fn) => {
    try {
      fn(activeRequestCount);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeApiLoading(listener: (activeCount: number) => void): () => void {
  loadingListeners.add(listener);
  listener(activeRequestCount);
  return () => {
    loadingListeners.delete(listener);
  };
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  activeRequestCount += 1;
  notifyLoadingListeners();
  try {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options?.headers || {}),
      },
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      const validationMsg = payload?.validation_errors
        ? (Object.values(payload.validation_errors).flat()[0] as string | undefined)
        : undefined;
      throw new Error(validationMsg || payload?.error || payload?.message || `Erreur API (${res.status})`);
    }
    return payload?.data !== undefined ? payload.data : payload;
  } finally {
    activeRequestCount = Math.max(0, activeRequestCount - 1);
    notifyLoadingListeners();
  }
}

const DEV_OWNER_USER: User = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Propriétaire Fournia',
  email: 'owner@fournia.dz',
  is_active: true,
  locale: 'fr',
  roles: [{ id: 'role-owner', code: 'owner', name: 'Propriétaire / Administrateur' }],
  permissions: ['*'],
};

const DEV_DEFAULT_SETTINGS: ShopSettings = {
  id: '00000000-0000-4000-8000-000000000010',
  shop_name: 'Fournia, Fournitures & Ingrédients de Gâteaux',
  phone: '+213 550 00 00 00',
  address: 'Alger, Algérie',
  currency: 'DZD',
  timezone: 'Africa/Algiers',
  default_locale: 'fr',
  allow_negative_stock: false,
  expiry_alert_days: 15,
};

export const api = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    try {
      const data = await requestJson<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(data.token);
      return data;
    } catch (err) {
      if (
        import.meta.env.DEV &&
        err instanceof TypeError &&
        email.trim().toLowerCase() === 'owner@fournia.dz' &&
        password === 'Fournia2026!'
      ) {
        const devToken = 'dev-preview-token';
        setAuthToken(devToken);
        return { token: devToken, user: DEV_OWNER_USER };
      }
      throw err;
    }
  },

  async me(): Promise<User> {
    if (import.meta.env.DEV && getAuthToken() === 'dev-preview-token') {
      return DEV_OWNER_USER;
    }
    return requestJson<User>('/auth/me');
  },

  async logout(): Promise<void> {
    if (import.meta.env.DEV && getAuthToken() === 'dev-preview-token') {
      setAuthToken(null);
      return;
    }
    try {
      await requestJson('/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async getSettings(): Promise<ShopSettings> {
    if (import.meta.env.DEV && getAuthToken() === 'dev-preview-token') {
      return DEV_DEFAULT_SETTINGS;
    }
    return requestJson<ShopSettings>('/settings');
  },

  async updateSettings(payload: Partial<ShopSettings>): Promise<ShopSettings> {
    if (import.meta.env.DEV && getAuthToken() === 'dev-preview-token') {
      return { ...DEV_DEFAULT_SETTINGS, ...payload };
    }
    return requestJson<ShopSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async listCategories(): Promise<CategoryItem[]> {
    return requestJson<CategoryItem[]>('/categories');
  },

  async createCategory(payload: Partial<CategoryItem>): Promise<CategoryItem> {
    return requestJson<CategoryItem>('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateCategory(id: string, payload: Partial<CategoryItem>): Promise<CategoryItem> {
    return requestJson<CategoryItem>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteCategory(id: string): Promise<void> {
    await requestJson(`/categories/${id}`, { method: 'DELETE' });
  },

  async listProducts(params?: Record<string, string>): Promise<{ data: Product[] }> {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return requestJson<{ data: Product[] }>(`/products${qs}`);
  },

  async createProduct(payload: Record<string, unknown>): Promise<Product> {
    return requestJson<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateProduct(id: string, payload: Record<string, unknown>): Promise<Product> {
    return requestJson<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async archiveProduct(id: string): Promise<Product> {
    return requestJson<Product>(`/products/${id}/archive`, { method: 'POST' });
  },

  async importProductsCsv(csv: string): Promise<{ imported: number }> {
    return requestJson<{ imported: number }>('/products/import-csv', {
      method: 'POST',
      body: JSON.stringify({ csv }),
    });
  },

  async listInventoryBalances(): Promise<unknown[]> {
    return requestJson<unknown[]>('/inventory/balances');
  },

  async listStockMovements(params?: Record<string, string>): Promise<unknown[]> {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return requestJson<unknown[]>(`/inventory/movements${qs}`);
  },

  async adjustStock(payload: {
    product_id: string;
    movement_type: 'adjustment' | 'damage' | 'expiry';
    quantity_delta_base: number;
    reason: string;
  }): Promise<unknown> {
    return requestJson('/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listInventoryBatches(): Promise<unknown[]> {
    return requestJson<unknown[]>('/inventory/batches');
  },

  async listInventoryCounts(): Promise<unknown[]> {
    return requestJson<unknown[]>('/inventory/counts');
  },

  async createInventoryCount(payload: {
    notes?: string;
    items: Array<{ product_id: string; counted_qty_base: number; note?: string }>;
  }): Promise<unknown> {
    return requestJson('/inventory/counts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async approveInventoryCount(id: string): Promise<unknown> {
    return requestJson(`/inventory/counts/${id}/approve`, { method: 'POST' });
  },

  async listSales(params?: Record<string, string>): Promise<unknown[]> {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return requestJson<unknown[]>(`/sales${qs}`);
  },

  async createSale(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/sales', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async cancelSale(id: string, reason: string): Promise<unknown> {
    return requestJson(`/sales/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async processSaleReturn(
    id: string,
    payload: {
      reason?: string;
      items: Array<{ sale_item_id: string; quantity_base: number; condition: 'resalable' | 'damaged' | 'unavailable' }>;
    }
  ): Promise<unknown> {
    return requestJson(`/sales/${id}/returns`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listSuppliers(): Promise<unknown[]> {
    return requestJson<unknown[]>('/suppliers');
  },

  async createSupplier(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/suppliers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listPurchases(): Promise<unknown[]> {
    return requestJson<unknown[]>('/purchases');
  },

  async createPurchase(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/purchases', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async receivePurchase(id: string, payload: Record<string, unknown>): Promise<unknown> {
    return requestJson(`/purchases/${id}/receive`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async recordPurchasePayment(id: string, payload: Record<string, unknown>): Promise<unknown> {
    return requestJson(`/purchases/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listCustomers(): Promise<unknown[]> {
    return requestJson<unknown[]>('/customers');
  },

  async createCustomer(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async recordCustomerPayment(id: string, payload: Record<string, unknown>): Promise<unknown> {
    return requestJson(`/customers/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listExpenses(): Promise<unknown[]> {
    return requestJson<unknown[]>('/expenses');
  },

  async createExpense(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listCashSessions(): Promise<unknown[]> {
    return requestJson<unknown[]>('/cash-sessions');
  },

  async openCashSession(opening_float_dzd: number): Promise<unknown> {
    return requestJson('/cash-sessions/open', {
      method: 'POST',
      body: JSON.stringify({ opening_float_dzd }),
    });
  },

  async addCashMovement(id: string, payload: { direction: 'inflow' | 'outflow'; amount_dzd: number; reason: string }): Promise<unknown> {
    return requestJson(`/cash-sessions/${id}/movements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async closeCashSession(id: string, payload: { counted_cash_dzd: number; closing_note?: string }): Promise<unknown> {
    return requestJson(`/cash-sessions/${id}/close`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getReportSummary(period = 'this_month', from?: string, to?: string): Promise<unknown> {
    const params = new URLSearchParams({ period });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return requestJson(`/reports/summary?${params.toString()}`);
  },

  async getReport(reportType: string, period = 'this_month', from?: string, to?: string): Promise<unknown> {
    const params = new URLSearchParams({ period });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return requestJson(`/reports/${reportType}?${params.toString()}`);
  },

  async listBackups(): Promise<unknown[]> {
    return requestJson<unknown[]>('/backups');
  },

  async triggerBackup(): Promise<unknown> {
    return requestJson('/backups', { method: 'POST' });
  },

  async restoreBackup(id: string): Promise<unknown> {
    return requestJson(`/backups/${id}/restore`, { method: 'POST' });
  },

  async exportBackupJson(): Promise<Record<string, unknown>> {
    return requestJson<Record<string, unknown>>('/backups/export-json');
  },

  async importBackupJson(payload: Record<string, unknown>): Promise<{ restored: number }> {
    return requestJson<{ restored: number }>('/backups/import-json', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listUnits(): Promise<unknown[]> {
    return requestJson<unknown[]>('/units');
  },

  async createUnit(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/units', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listBrands(): Promise<unknown[]> {
    return requestJson<unknown[]>('/brands');
  },

  async listInventoryAlerts(days?: number): Promise<{ expiry_alert_days?: number; low_stock?: any[]; expiring_batches?: any[] }> {
    const query = days ? `?days=${encodeURIComponent(String(days))}` : '';
    return requestJson(`/inventory/alerts${query}`);
  },

  async listExpenseCategories(): Promise<unknown[]> {
    return requestJson<unknown[]>('/expense-categories');
  },

  async listUsers(): Promise<unknown[]> {
    return requestJson<unknown[]>('/users');
  },

  async createUser(payload: Record<string, unknown>): Promise<unknown> {
    return requestJson('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async toggleUserStatus(id: string): Promise<unknown> {
    return requestJson(`/users/${id}/toggle-status`, {
      method: 'PATCH',
    });
  },

  async listRoles(): Promise<unknown[]> {
    return requestJson<unknown[]>('/roles');
  },

  async listAuditLogs(): Promise<unknown[]> {
    return requestJson<unknown[]>('/audit-logs');
  },
};
