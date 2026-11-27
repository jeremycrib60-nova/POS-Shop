import React, { useMemo, useState } from 'react';
import {
  Camera,
  ChevronUp,
  Minus,
  Moon,
  Plus,
  Search,
  ShoppingBag,
  Sun,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  PaymentBreakdown,
  PaymentMethod,
  Product,
  RegisterSession,
  StoreSettings,
  ThemeMode,
} from '../types/pos';
import {
  calculateCartTotals,
  formatCurrency,
  round2,
} from '../utils/posMath';
import { ProductThumbnail } from './ProductThumbnail';
import { PWAInstallButton } from './PWAStatusAndInstall';

interface PosWorkspaceProps {
  products: Product[];
  cart: CartItem[];
  settings: StoreSettings;
  activeSession: RegisterSession | undefined;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddProduct: (product: Product) => void;
  onUpdateCartQty: (cartItemId: string, delta: number) => void;
  onRemoveCartItem: (cartItemId: string) => void;
  onClearCart: () => void;
  onOpenCustomItem: () => void;
  onOpenCameraScanner: () => void;
  onOpenLightbox: (product: Product) => void;
  onCompleteSale: (discount: number, payment: PaymentBreakdown) => void;
  onCreateLayaway: (data: {
    customerName: string;
    customerPhone: string;
    initialDeposit: number;
    method: 'Efectivo' | 'Transferencia' | 'Tarjeta';
  }) => void;
}

export const PosWorkspace: React.FC<PosWorkspaceProps> = ({
  products,
  cart,
  settings,
  activeSession,
  theme,
  onToggleTheme,
  onAddProduct,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onOpenCustomItem,
  onOpenCameraScanner,
  onOpenLightbox,
  onCompleteSale,
  onCreateLayaway,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [cashReceivedInput, setCashReceivedInput] = useState('');
  const [mixCashInput, setMixCashInput] = useState('');
  const [mixTransferInput, setMixTransferInput] = useState('');
  const [mixCardInput, setMixCardInput] = useState('');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Layaway ("Apartado") inline mode inside checkout
  const [layawayMode, setLayawayMode] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [depositInput, setDepositInput] = useState('');
  const [depositMethod, setDepositMethod] = useState<
    'Efectivo' | 'Transferencia' | 'Tarjeta'
  >('Efectivo');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const s = settings.currencySymbol;

  const categories = useMemo(() => {
    const set = new Set<string>(['Todas']);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const quickAccessProducts = useMemo(
    () => products.filter((p) => p.isQuickAccess),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory =
        selectedCategory === 'Todas' || p.category === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory]);

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<string, { cartId: string; qty: number }>();
    for (const item of cart) {
      if (item.productId) {
        map.set(item.productId, { cartId: item.id, qty: item.quantity });
      }
    }
    return map;
  }, [cart]);

  const discountAmount = Math.max(0, parseFloat(discountInput) || 0);
  const totals = calculateCartTotals(
    cart,
    discountAmount,
    settings.taxRate,
    settings.taxActive
  );

  const cashReceivedNum = parseFloat(cashReceivedInput) || 0;
  const effectiveCashReceived =
    cashReceivedInput.trim() === '' ? totals.total : cashReceivedNum;
  const cashChange =
    paymentMethod === 'Efectivo'
      ? Math.max(0, round2(effectiveCashReceived - totals.total))
      : 0;

  const handleCheckoutSubmit = () => {
    setCheckoutError(null);
    if (cart.length === 0) return;

    if (layawayMode) {
      if (!customerName.trim()) {
        setCheckoutError('Ingresa el nombre del cliente para el apartado.');
        return;
      }
      const dep = round2(parseFloat(depositInput) || 0);
      if (dep < 0 || dep >= totals.total) {
        setCheckoutError(
          'El anticipo debe ser mayor o igual a 0 y menor al total.'
        );
        return;
      }
      onCreateLayaway({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        initialDeposit: dep,
        method: depositMethod,
      });
      setLayawayMode(false);
      setCustomerName('');
      setCustomerPhone('');
      setDepositInput('');
      setDiscountInput('');
      setMobileSheetOpen(false);
      return;
    }

    let breakdown: PaymentBreakdown;
    if (paymentMethod === 'Efectivo') {
      if (effectiveCashReceived < totals.total) {
        setCheckoutError('El monto recibido en efectivo es menor al total.');
        return;
      }
      breakdown = {
        method: 'Efectivo',
        cashAmount: totals.total,
        transferAmount: 0,
        cardAmount: 0,
        receivedAmount: round2(effectiveCashReceived),
        changeAmount: cashChange,
      };
    } else if (paymentMethod === 'Transferencia') {
      breakdown = {
        method: 'Transferencia',
        cashAmount: 0,
        transferAmount: totals.total,
        cardAmount: 0,
        receivedAmount: totals.total,
        changeAmount: 0,
      };
    } else if (paymentMethod === 'Tarjeta') {
      breakdown = {
        method: 'Tarjeta',
        cashAmount: 0,
        transferAmount: 0,
        cardAmount: totals.total,
        receivedAmount: totals.total,
        changeAmount: 0,
      };
    } else {
      const mCash = round2(parseFloat(mixCashInput) || 0);
      const mTransfer = round2(parseFloat(mixTransferInput) || 0);
      const mCard = round2(parseFloat(mixCardInput) || 0);
      const sumMix = round2(mCash + mTransfer + mCard);
      if (Math.abs(sumMix - totals.total) > 0.01) {
        setCheckoutError(
          `La suma del pago mixto (${formatCurrency(sumMix, s)}) debe igualar el total (${formatCurrency(totals.total, s)}).`
        );
        return;
      }
      breakdown = {
        method: 'Mixto',
        cashAmount: mCash,
        transferAmount: mTransfer,
        cardAmount: mCard,
        receivedAmount: sumMix,
        changeAmount: 0,
      };
    }

    onCompleteSale(totals.discount, breakdown);
    setDiscountInput('');
    setCashReceivedInput('');
    setMixCashInput('');
    setMixTransferInput('');
    setMixCardInput('');
    setMobileSheetOpen(false);
  };

  const renderCartContent = (isMobileSheet: boolean) => (
    <div className="flex flex-col h-full min-h-0">
      {/* Cart Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ShoppingBag
            size={18}
            strokeWidth={1.5}
            className="text-[#0EA5E9] dark:text-[#38BDF8] shrink-0"
          />
          <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
            Ticket actual ({totals.itemCount})
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              aria-label="Vaciar carrito"
              className="min-h-[36px] px-2.5 rounded-lg text-xs text-[#F43F5E] dark:text-[#FB7185] hover:bg-[#F43F5E]/10"
            >
              Vaciar
            </button>
          )}
          {isMobileSheet && (
            <button
              type="button"
              onClick={() => setMobileSheetOpen(false)}
              aria-label="Cerrar panel de cobro"
              className="w-9 h-9 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto px-4 py-2 divide-y divide-[#E2E8F0] dark:divide-[#1E293B] min-h-0">
        {cart.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center py-8">
            <ShoppingBag
              size={28}
              strokeWidth={1.5}
              className="text-[#64748B] dark:text-[#94A3B8] mb-2"
            />
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              Escanea o selecciona productos
            </p>
            <p className="text-xs text-[#64748B]/80 dark:text-[#94A3B8]/80 mt-0.5">
              Compatible con lector USB y cámara
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const matchedProduct = item.productId
              ? products.find((p) => p.id === item.productId)
              : undefined;
            return (
              <div
                key={item.id}
                className="py-2.5 flex items-center gap-2.5 min-w-0"
              >
                <ProductThumbnail
                  product={{ name: item.name, image: item.image }}
                  sizeClass="w-10 h-10"
                  onOpenLightbox={
                    matchedProduct
                      ? () => onOpenLightbox(matchedProduct)
                      : undefined
                  }
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {formatCurrency(item.price, s)} c/u
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateCartQty(item.id, -1)}
                    aria-label={`Restar ${item.name}`}
                    className="w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <Minus size={14} strokeWidth={1.5} />
                  </button>
                  <span className="w-6 text-center text-xs tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateCartQty(item.id, 1)}
                    aria-label={`Sumar ${item.name}`}
                    className="w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <Plus size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCartItem(item.id)}
                    aria-label={`Eliminar ${item.name}`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#F43F5E]"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checkout Footer Controls */}
      <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] p-4 space-y-3 bg-[#FFFFFF] dark:bg-[#111827] shrink-0">
        {/* Discount & Layaway toggle */}
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <label
              htmlFor={isMobileSheet ? 'm-discount' : 'd-discount'}
              className="text-xs text-[#64748B] dark:text-[#94A3B8] shrink-0"
            >
              Desc. ({s})
            </label>
            <input
              id={isMobileSheet ? 'm-discount' : 'd-discount'}
              type="number"
              min="0"
              step="0.01"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              placeholder="0.00"
              className="w-full min-w-0 h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
            />
          </div>
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => {
              setLayawayMode(!layawayMode);
              setCheckoutError(null);
            }}
            className={`h-9 px-2.5 rounded-lg border text-xs flex items-center gap-1.5 shrink-0 ${
              layawayMode
                ? 'border-[#0EA5E9] bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] font-medium'
                : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            <UserCheck size={14} strokeWidth={1.5} />
            Apartar
          </button>
        </div>

        {/* Payment Method / Layaway Form */}
        {cart.length > 0 && !layawayMode && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
              {(
                ['Efectivo', 'Transferencia', 'Tarjeta', 'Mixto'] as PaymentMethod[]
              ).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(m);
                    setCheckoutError(null);
                  }}
                  className={`h-8 rounded-lg text-[11px] truncate px-1 ${
                    paymentMethod === m
                      ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0EA5E9] dark:text-[#38BDF8] border border-[#E2E8F0] dark:border-[#1E293B] font-medium'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {m === 'Transferencia' ? 'Transf.' : m}
                </button>
              ))}
            </div>

            {paymentMethod === 'Efectivo' && (
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={isMobileSheet ? 'm-cash-in' : 'd-cash-in'}
                  className="text-xs text-[#64748B] dark:text-[#94A3B8] shrink-0"
                >
                  Recibido
                </label>
                <input
                  id={isMobileSheet ? 'm-cash-in' : 'd-cash-in'}
                  type="number"
                  step="0.01"
                  min="0"
                  value={cashReceivedInput}
                  onChange={(e) => setCashReceivedInput(e.target.value)}
                  placeholder={totals.total.toFixed(2)}
                  className="w-28 h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs text-right text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
                />
                <span className="text-xs text-[#10B981] dark:text-[#34D399] tabular-nums whitespace-nowrap">
                  Vuelto: {formatCurrency(cashChange, s)}
                </span>
              </div>
            )}

            {paymentMethod === 'Mixto' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-[#64748B] dark:text-[#94A3B8] mb-0.5">
                    Efectivo
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={mixCashInput}
                    onChange={(e) => setMixCashInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#64748B] dark:text-[#94A3B8] mb-0.5">
                    Transf.
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={mixTransferInput}
                    onChange={(e) => setMixTransferInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#64748B] dark:text-[#94A3B8] mb-0.5">
                    Tarjeta
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={mixCardInput}
                    onChange={(e) => setMixCardInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {cart.length > 0 && layawayMode && (
          <div className="space-y-2 p-2.5 rounded-xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nombre cliente"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs"
              />
              <input
                type="tel"
                placeholder="Teléfono"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Anticipo inicial"
                value={depositInput}
                onChange={(e) => setDepositInput(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs tabular-nums"
              />
              <select
                aria-label="Método de anticipo"
                value={depositMethod}
                onChange={(e) =>
                  setDepositMethod(
                    e.target.value as 'Efectivo' | 'Transferencia' | 'Tarjeta'
                  )
                }
                className="h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Transferencia">Transferencia</option>
                <option value="Tarjeta">Tarjeta</option>
              </select>
            </div>
          </div>
        )}

        {/* Totals Summary */}
        <div className="space-y-1 text-xs tabular-nums">
          {settings.taxActive && totals.total > 0 && (
            <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
              <span>
                Base: {formatCurrency(totals.taxBase, s)} · IVA ({settings.taxRate}%):{' '}
                {formatCurrency(totals.taxAmount, s)}
              </span>
            </div>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              Total a pagar
            </span>
            <span className="text-2xl font-light text-[#0F172A] dark:text-[#F1F5F9]">
              {formatCurrency(totals.total, s)}
            </span>
          </div>
        </div>

        {checkoutError && (
          <p className="text-xs text-[#F43F5E] dark:text-[#FB7185]">
            {checkoutError}
          </p>
        )}

        <button
          type="button"
          disabled={cart.length === 0}
          onClick={handleCheckoutSubmit}
          className="w-full min-h-[48px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] disabled:bg-[#E2E8F0] dark:disabled:bg-[#1E293B] disabled:text-[#64748B] dark:disabled:text-[#94A3B8] text-sm font-medium hover:opacity-95"
        >
          {layawayMode
            ? `Guardar Apartado · ${formatCurrency(totals.total, s)}`
            : `Cobrar ${formatCurrency(totals.total, s)}`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 min-w-0 overflow-hidden">
      {/* LEFT / MAIN CATALOG AREA */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* Mobile Minimalist Header (< lg) */}
        <header className="lg:hidden flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <h1 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {settings.storeName}
            </h1>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap shrink-0 border ${
                activeSession
                  ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981] dark:text-[#34D399]'
                  : 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E] dark:text-[#FB7185]'
              }`}
            >
              {activeSession ? 'Caja Activa' : 'Cerrada'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="header-compact" />
            <button
              type="button"
              onClick={onOpenCustomItem}
              aria-label="+ Ítem Libre"
              className="min-h-[38px] px-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
            >
              <span className="sm:hidden">+ Ítem</span>
              <span className="hidden sm:inline">+ Ítem Libre</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'day'
                  ? 'Cambiar a modo noche'
                  : 'Cambiar a modo día'
              }
              className="w-[38px] h-[38px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
            >
              {theme === 'day' ? (
                <Moon size={16} strokeWidth={1.5} />
              ) : (
                <Sun size={16} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </header>

        {/* Search + Desktop Toolbar */}
        <div className="px-4 pt-3 pb-2 space-y-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                size={16}
                strokeWidth={1.5}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
              />
              <input
                type="search"
                data-pos-search="true"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar producto o código de barras..."
                aria-label="Buscar producto o código de barras"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>

            <button
              type="button"
              onClick={onOpenCameraScanner}
              aria-label="Abrir escáner de cámara"
              className="hidden lg:flex min-h-[44px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs text-[#0F172A] dark:text-[#F1F5F9] items-center gap-2 hover:border-[#0EA5E9] shrink-0"
            >
              <Camera size={16} strokeWidth={1.5} />
              Escanear
            </button>

            <button
              type="button"
              onClick={onOpenCustomItem}
              className="hidden lg:flex min-h-[44px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs text-[#0F172A] dark:text-[#F1F5F9] items-center gap-1.5 hover:border-[#0EA5E9] whitespace-nowrap shrink-0"
            >
              + Ítem Libre
            </button>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] px-3 rounded-lg text-xs whitespace-nowrap shrink-0 border ${
                  selectedCategory === cat
                    ? 'border-[#0EA5E9] bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] font-medium'
                    : 'border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Quick Access + Product Grid */}
        <div className="flex-1 overflow-y-auto px-4 pb-36 lg:pb-6 space-y-4 min-h-0">
          {/* Quick Access Carousel */}
          {quickAccessProducts.length > 0 && !searchQuery.trim() && (
            <section aria-label="Acceso Rápido">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Acceso rápido
                </h2>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {quickAccessProducts.map((p) => (
                  <div
                    key={p.id}
                    className="min-w-[164px] max-w-[188px] shrink-0 p-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#0EA5E9] flex items-center gap-2.5"
                  >
                    <ProductThumbnail
                      product={p}
                      sizeClass="w-9 h-9"
                      onOpenLightbox={() => onOpenLightbox(p)}
                    />
                    <button
                      type="button"
                      onClick={() => onAddProduct(p)}
                      aria-label={`Agregar rápido ${p.name}`}
                      className="min-w-0 flex-1 text-left focus-visible:outline-none"
                    >
                      <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {p.name}
                      </p>
                      <p className="text-xs font-light text-[#0EA5E9] dark:text-[#38BDF8] tabular-nums">
                        {formatCurrency(p.price, s)}
                      </p>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Product Grid: 2 columns on Android mobile, 3-4 on Windows 10 desktop */}
          <section aria-label="Catálogo de productos">
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-8 text-center">
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                  No se encontraron productos que coincidan con tu búsqueda.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 lg:gap-3">
                {filteredProducts.map((product) => {
                  const inCart = cartQtyByProductId.get(product.id);
                  const lowStock = product.stock <= product.minStock;
                  return (
                    <div
                      key={product.id}
                      className={`rounded-2xl border bg-[#FFFFFF] dark:bg-[#111827] p-3 flex flex-col justify-between min-w-0 transition-colors ${
                        inCart
                          ? 'border-[#0EA5E9] dark:border-[#38BDF8]'
                          : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#0EA5E9]/60'
                      }`}
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <ProductThumbnail
                            product={product}
                            sizeClass="w-11 h-11"
                            onOpenLightbox={() => onOpenLightbox(product)}
                          />
                          <span
                            className={`text-[11px] tabular-nums ${
                              lowStock
                                ? 'text-[#F43F5E] dark:text-[#FB7185]'
                                : 'text-[#64748B] dark:text-[#94A3B8]'
                            }`}
                          >
                            {product.stock} uds
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddProduct(product)}
                          aria-label={`Agregar ${product.name} a caja`}
                          className="text-left w-full min-w-0 space-y-1 focus-visible:outline-none"
                        >
                          <h3 className="text-xs lg:text-sm text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {product.name}
                          </h3>
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate tabular-nums">
                            {product.category} · {product.barcode}
                          </p>
                          <div className="pt-1">
                            <span className="text-base lg:text-lg font-light text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                              {formatCurrency(product.price, s)}
                            </span>
                          </div>
                        </button>
                      </div>

                      {/* Integrated "- 1 +" stepper controls directly on card when added */}
                      {inCart && (
                        <div className="mt-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(inCart.cartId, -1)}
                            aria-label={`Quitar una unidad de ${product.name}`}
                            className="w-9 h-9 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#0F172A] dark:text-[#F1F5F9]"
                          >
                            <Minus size={14} strokeWidth={1.5} />
                          </button>
                          <span className="text-sm font-medium text-[#0EA5E9] dark:text-[#38BDF8] tabular-nums">
                            {inCart.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(inCart.cartId, 1)}
                            aria-label={`Agregar otra unidad de ${product.name}`}
                            className="w-9 h-9 rounded-lg bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] flex items-center justify-center"
                          >
                            <Plus size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* DESKTOP FIXED 360px RIGHT CART PANEL */}
      <aside
        aria-label="Panel de cobro"
        className="hidden lg:flex w-[360px] shrink-0 flex-col border-l border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] h-full min-h-0"
      >
        {renderCartContent(false)}
      </aside>

      {/* MOBILE FLOATING CART BAR ABOVE DOCK */}
      {cart.length > 0 && !mobileSheetOpen && (
        <div className="lg:hidden fixed left-4 right-4 bottom-[86px] z-30">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="w-full min-h-[52px] px-4 rounded-2xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] flex items-center justify-between shadow-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBag size={18} strokeWidth={1.5} />
              <span className="text-sm font-medium truncate">
                Ver ticket ({totals.itemCount})
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-base font-light tabular-nums">
                {formatCurrency(totals.total, s)}
              </span>
              <ChevronUp size={18} strokeWidth={1.5} />
            </div>
          </button>
        </div>
      )}

      {/* MOBILE BOTTOM SHEET CART DRAWER */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Resumen de cobro"
        >
          <div
            className="w-full h-[85dvh] rounded-t-3xl border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto mt-2.5 mb-1 shrink-0" />
            {renderCartContent(true)}
          </div>
        </div>
      )}
    </div>
  );
};
