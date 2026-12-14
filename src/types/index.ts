export type Locale = 'fr' | 'ar';

export type RoleCode = 'owner' | 'cashier' | 'stock_manager';

export interface Role {
  id: string;
  code: RoleCode;
  name: string;
  description?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  is_active: boolean;
  locale: Locale;
  roles: Role[];
  permissions?: string[];
}

export interface ShopSettings {
  id: string;
  shop_name: string;
  phone?: string | null;
  address?: string | null;
  currency: 'DZD';
  timezone: string;
  default_locale: Locale;
  receipt_header?: string | null;
  receipt_footer?: string | null;
  allow_negative_stock: boolean;
  expiry_alert_days: number;
}

export type NavSection =
  | 'dashboard'
  | 'pos'
  | 'sales'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'stock-movements'
  | 'purchases'
  | 'suppliers'
  | 'customers'
  | 'payments'
  | 'expenses'
  | 'cash-register'
  | 'reports'
  | 'users-roles'
  | 'settings';

export type ProductCategory =
  | 'Packaging'
  | 'Fondant & Paste'
  | 'Chocolate'
  | 'Cake Decoration'
  | 'Tools & Moulds'
  | (string & {});

export type ProductStatus = 'Active' | 'Inactive';

export interface CategoryItem {
  id: string;
  nameFr: string;
  nameAr: string;
  slug: string;
  parentName?: string;
  description?: string;
  isSystem: boolean;
  isActive: boolean;
  productsCount: number;
}

export interface Product {
  id: string;
  nameFr: string;
  nameAr: string;
  description?: string;
  sku: string;
  barcode: string;
  category: ProductCategory;
  brand: string;
  unit: string;
  costDzd: number;
  retailPriceDzd: number;
  wholesalePriceDzd: number;
  minPriceDzd?: number;
  taxRate?: '19%' | '9%' | '0%';
  baseUnit?: string;
  purchaseUnit?: string;
  conversionFactor?: number;
  retailUnit?: string;
  wholesaleUnit?: string;
  stock: number;
  minStock: number;
  maxStock?: number;
  location?: string;
  batchNumber?: string;
  mfgDate?: string;
  expDate?: string;
  imageUrl?: string;
  status: ProductStatus;
}

export type StockMovementType =
  | 'purchase'
  | 'sale'
  | 'return'
  | 'adjustment'
  | 'damage'
  | 'expiry'
  | 'count_reconciliation';

export interface StockBalanceItem {
  id: string;
  productId: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  unit: string;
  sellingUnitLabel?: string;
  sellingUnitFactor?: number;
  location: string;
  quantityBase: number;
  minStock: number;
  wacCostDzd: number;
  trackExpiry: boolean;
}

export interface StockBatchItem {
  id: string;
  productId: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  batchNumber: string;
  expiryDate: string;
  quantityBase: number;
  unit: string;
  location: string;
}

export interface StockMovementItem {
  id: string;
  productId: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  unit: string;
  movementType: StockMovementType;
  reason: string;
  userName: string;
  quantityDeltaBase: number;
  beforeQtyBase: number;
  afterQtyBase: number;
  createdAt: string;
}

export interface InventoryCountRecord {
  id: string;
  referenceCode: string;
  location: string;
  status: 'pending_approval' | 'approved';
  notes: string;
  createdAt: string;
  items: Array<{
    productId: string;
    sku: string;
    nameFr: string;
    nameAr: string;
    unit: string;
    expectedQtyBase: number;
    countedQtyBase: number;
    varianceQtyBase: number;
  }>;
}

export type PriceLevel = 'retail' | 'wholesale';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'other';
export type ReturnCondition = 'resalable' | 'damaged' | 'unavailable';

export interface SaleRecordItem {
  id: string;
  productId: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  unitLabel: string;
  quantity: number;
  unitPriceDzd: number;
  discountDzd: number;
  lineTotalDzd: number;
}

export interface SaleRecord {
  id: string;
  invoiceNumber: string;
  customerName: string;
  priceLevel: PriceLevel;
  status: 'completed' | 'cancelled';
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  subtotalDzd: number;
  discountDzd: number;
  totalDzd: number;
  paidDzd: number;
  balanceDueDzd: number;
  payments: Array<{ method: PaymentMethod; amountDzd: number }>;
  items: SaleRecordItem[];
  createdAt: string;
  cancellationReason?: string;
}

export interface SupplierItem {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  address: string;
  notes?: string;
  totalPurchasedDzd: number;
  balanceDueDzd: number;
  purchasesCount: number;
  isActive: boolean;
}

export interface PurchaseItemLine {
  id: string;
  productId: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  unitLabel: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitCostDzd: number;
  lineTotalDzd: number;
}

export interface PurchaseRecord {
  id: string;
  referenceNumber: string;
  supplierId: string;
  supplierName: string;
  status: 'draft' | 'partial' | 'received';
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  totalDzd: number;
  paidDzd: number;
  balanceDueDzd: number;
  createdAt: string;
  items: PurchaseItemLine[];
}

export type CustomerType = 'individual' | 'patisserie' | 'wedding' | 'wholesaler' | 'other';

export interface CustomerItem {
  id: string;
  name: string;
  customerType: CustomerType;
  phone: string;
  address: string;
  defaultPriceLevel: PriceLevel;
  creditLimitDzd: number | null;
  balanceDueDzd: number;
  accountCreditDzd: number;
}

export interface ExpenseItem {
  id: string;
  categoryCode: string;
  categoryLabelFr: string;
  categoryLabelAr: string;
  title: string;
  amountDzd: number;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  notes?: string;
}

export interface CashSessionRecord {
  id: string;
  status: 'open' | 'closed';
  openingFloatDzd: number;
  expectedCashDzd: number;
  countedCashDzd?: number;
  varianceDzd?: number;
  openedAt: string;
  closedAt?: string;
  movements: Array<{
    id: string;
    direction: 'inflow' | 'outflow';
    amountDzd: number;
    reason: string;
    createdAt: string;
  }>;
}
