export type ThemeMode = 'day' | 'night';

export type PaymentMethod = 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Mixto';

export type DesktopModule =
  | 'pos'
  | 'inventory'
  | 'labels'
  | 'cash'
  | 'summary';

export type MobileTab = 'pos' | 'inventory' | 'centro';

export type CentroSubView = 'grid' | 'cash' | 'labels' | 'history' | 'finance';

export interface Product {
  id: string;
  name: string;
  barcode: string;
  category: string;
  cost: number;
  price: number;
  stock: number;
  minStock: number;
  image?: string;
  isQuickAccess?: boolean;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  productId?: string; // undefined for custom "+ Ítem Libre"
  name: string;
  barcode?: string;
  cost: number;
  price: number;
  quantity: number;
  image?: string;
  isCustom?: boolean;
}

export interface PaymentBreakdown {
  method: PaymentMethod;
  cashAmount: number;
  transferAmount: number;
  cardAmount: number;
  receivedAmount: number;
  changeAmount: number;
}

export interface SaleItem {
  productId?: string;
  name: string;
  barcode?: string;
  cost: number;
  price: number;
  quantity: number;
  isCustom?: boolean;
}

export interface Sale {
  id: string;
  folio: string;
  createdAt: string;
  items: SaleItem[];
  subtotalBeforeDiscount: number;
  discount: number;
  total: number;
  taxBase: number;
  taxAmount: number;
  taxApplied: boolean;
  taxRate: number;
  payment: PaymentBreakdown;
  status: 'completed' | 'voided';
  voidedAt?: string;
  voidReason?: string;
  customerNote?: string;
}

export interface KardexMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'initial' | 'sale' | 'restock' | 'void_return' | 'adjustment';
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  unitCost: number;
  previousCost: number;
  newCost: number;
  note: string;
  createdAt: string;
}

export interface CashMovement {
  id: string;
  sessionId: string;
  type: 'in' | 'out';
  amount: number;
  reason: string;
  createdAt: string;
}

export interface RegisterSession {
  id: string;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  initialFloat: number;
  countedCash?: number;
  expectedCashAtClose?: number;
  discrepancy?: number;
  notes?: string;
}

export interface LayawayPayment {
  id: string;
  amount: number;
  method: 'Efectivo' | 'Transferencia' | 'Tarjeta';
  createdAt: string;
  sessionId?: string;
}

export interface Layaway {
  id: string;
  folio: string;
  customerName: string;
  customerPhone: string;
  items: SaleItem[];
  total: number;
  paidAmount: number;
  balance: number;
  status: 'active' | 'completed' | 'cancelled';
  payments: LayawayPayment[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  currencySymbol: string;
  taxActive: boolean;
  taxRate: number; // e.g., 16 for 16%
  desiredMargin: number; // e.g., 35 for 35%
  receiptFooter: string;
  whatsappCountryCode: string;
}

export interface AppDatabase {
  version: number;
  updatedAt: string;
  products: Product[];
  sales: Sale[];
  kardex: KardexMovement[];
  registerSessions: RegisterSession[];
  cashMovements: CashMovement[];
  layaways: Layaway[];
  settings: StoreSettings;
}
