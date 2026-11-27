import type {
  CashMovement,
  CartItem,
  Layaway,
  RegisterSession,
  Sale,
  StoreSettings,
} from '../types/pos';

/**
 * Banker/epsilon-safe 2-decimal rounding to avoid IEEE-754 floating point drift.
 */
export function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Weighted Average Cost (Costo Promedio Ponderado - CPP)
 * CPP = round2(((Stock_actual * Costo_actual) + (Cantidad_nueva * Costo_nuevo)) / (Stock_actual + Cantidad_nueva))
 */
export function calculateCPP(
  currentStock: number,
  currentCost: number,
  addedQty: number,
  addedCost: number
): number {
  const safeCurrentStock = Math.max(0, currentStock);
  const safeAddedQty = Math.max(0, addedQty);
  const totalQty = safeCurrentStock + safeAddedQty;
  if (totalQty <= 0) return round2(addedCost >= 0 ? addedCost : currentCost);
  const totalValue = safeCurrentStock * currentCost + safeAddedQty * addedCost;
  return round2(totalValue / totalQty);
}

/**
 * Real Profit Margin (%) = round2(((Precio_Venta - Costo) / Precio_Venta) * 100)
 */
export function calculateMargin(salePrice: number, cost: number): number {
  if (salePrice <= 0) return 0;
  return round2(((salePrice - cost) / salePrice) * 100);
}

/**
 * Suggested Price = round2(Costo / (1 - Margen_Deseado_Decimal))
 */
export function calculateSuggestedPrice(
  cost: number,
  desiredMarginPercent: number
): number {
  if (cost <= 0) return 0;
  const clampedMargin = Math.min(Math.max(desiredMarginPercent, 0), 99);
  const marginDecimal = clampedMargin / 100;
  if (marginDecimal >= 1) return round2(cost);
  return round2(cost / (1 - marginDecimal));
}

/**
 * Tax breakdown when tax is active (tax included in final retail price):
 * Base = round2(Precio_Final / (1 + Tasa))
 * Impuesto = round2(Precio_Final - Base)
 */
export function calculateTaxBreakdown(
  finalPrice: number,
  taxRatePercent: number,
  taxActive: boolean
): { base: number; tax: number } {
  const safePrice = Math.max(0, round2(finalPrice));
  if (!taxActive || taxRatePercent <= 0) {
    return { base: safePrice, tax: 0 };
  }
  const rateDecimal = taxRatePercent / 100;
  const base = round2(safePrice / (1 + rateDecimal));
  const tax = round2(safePrice - base);
  return { base, tax };
}

export function calculateCartTotals(
  items: CartItem[],
  discountAmount: number,
  taxRatePercent: number,
  taxActive: boolean
) {
  const subtotalBeforeDiscount = round2(
    items.reduce((acc, item) => acc + item.price * item.quantity, 0)
  );
  const safeDiscount = Math.min(
    Math.max(0, round2(discountAmount)),
    subtotalBeforeDiscount
  );
  const total = round2(subtotalBeforeDiscount - safeDiscount);
  const { base: taxBase, tax: taxAmount } = calculateTaxBreakdown(
    total,
    taxRatePercent,
    taxActive
  );
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  return {
    subtotalBeforeDiscount,
    discount: safeDiscount,
    total,
    taxBase,
    taxAmount,
    itemCount,
  };
}

/**
 * Net Profit = round2(Sum(Precio_Venta_i - Costo_i) - Descuentos - Gastos_Caja)
 * Counts only completed sales (excludes voided sales).
 */
export function calculateNetProfit(
  sales: Sale[],
  cashMovements: CashMovement[]
): number {
  let grossItemMargin = 0;
  let totalDiscounts = 0;

  for (const sale of sales) {
    if (sale.status !== 'completed') continue;
    for (const item of sale.items) {
      grossItemMargin += (item.price - item.cost) * item.quantity;
    }
    totalDiscounts += sale.discount;
  }

  const cashExpenses = cashMovements
    .filter((m) => m.type === 'out')
    .reduce((acc, m) => acc + m.amount, 0);

  return round2(grossItemMargin - totalDiscounts - cashExpenses);
}

/**
 * Expected Cash in Register for a session:
 * Efectivo_Esperado = round2(
 *   Fondo_Inicial
 *   + Ventas_Efectivo
 *   + Fraccion_Efectivo_Pago_Mixto
 *   + Abonos_Efectivo
 *   - Salidas_Efectivo
 *   - Devoluciones_Efectivo
 * )
 */
export function calculateExpectedCash(
  session: RegisterSession | undefined,
  sales: Sale[],
  cashMovements: CashMovement[],
  layaways: Layaway[]
): {
  initialFloat: number;
  cashSales: number;
  mixedCashFraction: number;
  layawayCashDeposits: number;
  cashInflows: number;
  cashOutflows: number;
  cashRefunds: number;
  expectedCash: number;
} {
  if (!session) {
    return {
      initialFloat: 0,
      cashSales: 0,
      mixedCashFraction: 0,
      layawayCashDeposits: 0,
      cashInflows: 0,
      cashOutflows: 0,
      cashRefunds: 0,
      expectedCash: 0,
    };
  }

  const openedTime = new Date(session.openedAt).getTime();
  const closedTime = session.closedAt
    ? new Date(session.closedAt).getTime()
    : Number.POSITIVE_INFINITY;

  const inSessionWindow = (isoDate: string) => {
    const t = new Date(isoDate).getTime();
    return t >= openedTime && t <= closedTime;
  };

  let cashSales = 0;
  let mixedCashFraction = 0;
  let cashRefunds = 0;

  for (const sale of sales) {
    if (inSessionWindow(sale.createdAt)) {
      if (sale.payment.method === 'Efectivo') {
        cashSales += sale.total;
      } else if (sale.payment.method === 'Mixto') {
        mixedCashFraction += sale.payment.cashAmount;
      }
    }
    // If voided within this session window, deduct cash portion refunded
    if (sale.status === 'voided' && sale.voidedAt && inSessionWindow(sale.voidedAt)) {
      if (sale.payment.method === 'Efectivo') {
        cashRefunds += sale.total;
      } else if (sale.payment.method === 'Mixto') {
        cashRefunds += sale.payment.cashAmount;
      }
    }
  }

  let layawayCashDeposits = 0;
  for (const layaway of layaways) {
    if (layaway.status === 'cancelled') continue;
    for (const p of layaway.payments) {
      if (
        p.method === 'Efectivo' &&
        (p.sessionId === session.id || (!p.sessionId && inSessionWindow(p.createdAt)))
      ) {
        layawayCashDeposits += p.amount;
      }
    }
  }

  const sessionMovements = cashMovements.filter((m) => m.sessionId === session.id);
  const cashInflows = round2(
    sessionMovements
      .filter((m) => m.type === 'in')
      .reduce((acc, m) => acc + m.amount, 0)
  );
  const cashOutflows = round2(
    sessionMovements
      .filter((m) => m.type === 'out')
      .reduce((acc, m) => acc + m.amount, 0)
  );

  const expectedCash = round2(
    session.initialFloat +
      cashSales +
      mixedCashFraction +
      layawayCashDeposits +
      cashInflows -
      cashOutflows -
      cashRefunds
  );

  return {
    initialFloat: round2(session.initialFloat),
    cashSales: round2(cashSales),
    mixedCashFraction: round2(mixedCashFraction),
    layawayCashDeposits: round2(layawayCashDeposits),
    cashInflows,
    cashOutflows,
    cashRefunds: round2(cashRefunds),
    expectedCash,
  };
}

/**
 * Generate a collision-free internal barcode: 'INT-' + 5 random digits.
 */
export function generateUniqueInternalBarcode(
  existingCodes: string[],
  rng: () => number = Math.random
): string {
  const used = new Set(existingCodes.map((c) => c.trim().toUpperCase()));
  for (let i = 0; i < 500; i++) {
    const digits = Math.floor(10000 + rng() * 90000);
    const candidate = `INT-${digits}`;
    if (!used.has(candidate)) return candidate;
  }
  const fallback = `INT-${String(Date.now()).slice(-5)}`;
  return fallback;
}

export function formatCurrency(amount: number, symbol = '$'): string {
  const safe = round2(amount);
  const formatted = Math.abs(safe).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function buildWhatsAppReceiptText(
  sale: Sale,
  settings: StoreSettings
): string {
  const s = settings.currencySymbol;
  const lines: string[] = [
    `*${settings.storeName}*`,
    `Ticket: ${sale.folio}`,
    `Fecha: ${new Date(sale.createdAt).toLocaleString('es-MX')}`,
    `------------------------`,
    ...sale.items.map(
      (item) =>
        `${item.quantity}x ${item.name} — ${formatCurrency(item.price * item.quantity, s)}`
    ),
    `------------------------`,
  ];
  if (sale.discount > 0) {
    lines.push(`Subtotal: ${formatCurrency(sale.subtotalBeforeDiscount, s)}`);
    lines.push(`Descuento: -${formatCurrency(sale.discount, s)}`);
  }
  if (sale.taxApplied && sale.taxAmount > 0) {
    lines.push(`Base Gravable: ${formatCurrency(sale.taxBase, s)}`);
    lines.push(`Impuesto (${sale.taxRate}%): ${formatCurrency(sale.taxAmount, s)}`);
  }
  lines.push(`*Total: ${formatCurrency(sale.total, s)}*`);
  lines.push(`Pago: ${sale.payment.method}`);
  if (sale.payment.changeAmount > 0) {
    lines.push(`Cambio: ${formatCurrency(sale.payment.changeAmount, s)}`);
  }
  if (settings.receiptFooter.trim()) {
    lines.push(``);
    lines.push(settings.receiptFooter.trim());
  }
  return lines.join('\n');
}
