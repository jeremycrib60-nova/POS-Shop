import test from 'node:test';
import assert from 'node:assert/strict';
import {
  round2,
  calculateCPP,
  calculateMargin,
  calculateSuggestedPrice,
  calculateTaxBreakdown,
  calculateCartTotals,
  calculateNetProfit,
  calculateExpectedCash,
  generateUniqueInternalBarcode,
} from './posMath';
import type { CashMovement, Layaway, RegisterSession, Sale } from '../types/pos';

test('round2 eliminates floating-point precision drift', () => {
  assert.equal(round2(0.1 + 0.2), 0.3);
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2(19.995), 20);
});

test('calculateCPP computes Weighted Average Cost accurately', () => {
  // 10 units at $50 + 10 units at $70 => $60.00
  assert.equal(calculateCPP(10, 50, 10, 70), 60);
  // 0 existing stock + 5 units at $42.55 => $42.55
  assert.equal(calculateCPP(0, 100, 5, 42.55), 42.55);
  // 3 units at $10 + 7 units at $15 => (30+105)/10 = 13.5
  assert.equal(calculateCPP(3, 10, 7, 15), 13.5);
});

test('calculateMargin and calculateSuggestedPrice are exact inverses', () => {
  // Cost 65, desired margin 35% => 65 / 0.65 = 100
  const suggested = calculateSuggestedPrice(65, 35);
  assert.equal(suggested, 100);
  assert.equal(calculateMargin(suggested, 65), 35);
});

test('calculateTaxBreakdown splits tax-inclusive final price correctly', () => {
  const res = calculateTaxBreakdown(116, 16, true);
  assert.equal(res.base, 100);
  assert.equal(res.tax, 16);

  const inactive = calculateTaxBreakdown(116, 16, false);
  assert.equal(inactive.base, 116);
  assert.equal(inactive.tax, 0);
});

test('calculateCartTotals handles discount and tax breakdown', () => {
  const totals = calculateCartTotals(
    [
      { id: '1', name: 'A', cost: 50, price: 100, quantity: 2 },
      { id: '2', name: 'B', cost: 20, price: 50, quantity: 1 },
    ],
    18,
    16,
    true
  );
  assert.equal(totals.subtotalBeforeDiscount, 250);
  assert.equal(totals.discount, 18);
  assert.equal(totals.total, 232);
  assert.equal(totals.taxBase, 200);
  assert.equal(totals.taxAmount, 32);
  assert.equal(totals.itemCount, 3);
});

test('calculateNetProfit excludes voided sales and subtracts discounts and cash outflows', () => {
  const sales: Sale[] = [
    {
      id: 's1',
      folio: 'V-001',
      createdAt: '2026-11-20T10:00:00Z',
      items: [{ name: 'Café', cost: 60, price: 100, quantity: 2 }],
      subtotalBeforeDiscount: 200,
      discount: 10,
      total: 190,
      taxBase: 190,
      taxAmount: 0,
      taxApplied: false,
      taxRate: 16,
      payment: {
        method: 'Efectivo',
        cashAmount: 190,
        transferAmount: 0,
        cardAmount: 0,
        receivedAmount: 200,
        changeAmount: 10,
      },
      status: 'completed',
    },
    {
      id: 's2',
      folio: 'V-002',
      createdAt: '2026-11-20T11:00:00Z',
      items: [{ name: 'Termo', cost: 100, price: 300, quantity: 1 }],
      subtotalBeforeDiscount: 300,
      discount: 0,
      total: 300,
      taxBase: 300,
      taxAmount: 0,
      taxApplied: false,
      taxRate: 16,
      payment: {
        method: 'Tarjeta',
        cashAmount: 0,
        transferAmount: 0,
        cardAmount: 300,
        receivedAmount: 300,
        changeAmount: 0,
      },
      status: 'voided',
      voidedAt: '2026-11-20T11:05:00Z',
    },
  ];
  const movements: CashMovement[] = [
    {
      id: 'm1',
      sessionId: 'ses1',
      type: 'out',
      amount: 15,
      reason: 'Bolsas',
      createdAt: '2026-11-20T10:30:00Z',
    },
  ];
  // Gross margin from s1 = (100 - 60) * 2 = 80; minus discount 10 = 70; minus expense 15 = 55
  assert.equal(calculateNetProfit(sales, movements), 55);
});

test('calculateExpectedCash reconciles float, cash, mixed cash, layaway deposits, outflows, and cash voids', () => {
  const session: RegisterSession = {
    id: 'ses1',
    status: 'open',
    openedAt: '2026-11-20T08:00:00Z',
    initialFloat: 500,
  };
  const sales: Sale[] = [
    {
      id: 's1',
      folio: 'V-001',
      createdAt: '2026-11-20T09:00:00Z',
      items: [{ name: 'A', cost: 40, price: 100, quantity: 1 }],
      subtotalBeforeDiscount: 100,
      discount: 0,
      total: 100,
      taxBase: 100,
      taxAmount: 0,
      taxApplied: false,
      taxRate: 16,
      payment: {
        method: 'Efectivo',
        cashAmount: 100,
        transferAmount: 0,
        cardAmount: 0,
        receivedAmount: 100,
        changeAmount: 0,
      },
      status: 'completed',
    },
    {
      id: 's2',
      folio: 'V-002',
      createdAt: '2026-11-20T10:00:00Z',
      items: [{ name: 'B', cost: 100, price: 200, quantity: 1 }],
      subtotalBeforeDiscount: 200,
      discount: 0,
      total: 200,
      taxBase: 200,
      taxAmount: 0,
      taxApplied: false,
      taxRate: 16,
      payment: {
        method: 'Mixto',
        cashAmount: 75,
        transferAmount: 125,
        cardAmount: 0,
        receivedAmount: 200,
        changeAmount: 0,
      },
      status: 'completed',
    },
    {
      id: 's3',
      folio: 'V-003',
      createdAt: '2026-11-20T11:00:00Z',
      items: [{ name: 'C', cost: 20, price: 50, quantity: 1 }],
      subtotalBeforeDiscount: 50,
      discount: 0,
      total: 50,
      taxBase: 50,
      taxAmount: 0,
      taxApplied: false,
      taxRate: 16,
      payment: {
        method: 'Efectivo',
        cashAmount: 50,
        transferAmount: 0,
        cardAmount: 0,
        receivedAmount: 50,
        changeAmount: 0,
      },
      status: 'voided',
      voidedAt: '2026-11-20T11:30:00Z',
    },
  ];
  const movements: CashMovement[] = [
    {
      id: 'm1',
      sessionId: 'ses1',
      type: 'out',
      amount: 30,
      reason: 'Hielo',
      createdAt: '2026-11-20T12:00:00Z',
    },
  ];
  const layaways: Layaway[] = [
    {
      id: 'l1',
      folio: 'AP-001',
      customerName: 'Ana',
      customerPhone: '555',
      items: [{ name: 'Termo', cost: 100, price: 250, quantity: 1 }],
      total: 250,
      paidAmount: 100,
      balance: 150,
      status: 'active',
      payments: [
        {
          id: 'p1',
          amount: 100,
          method: 'Efectivo',
          createdAt: '2026-11-20T12:15:00Z',
          sessionId: 'ses1',
        },
      ],
      createdAt: '2026-11-20T12:15:00Z',
      updatedAt: '2026-11-20T12:15:00Z',
    },
  ];
  // 500 + (100 + 50) + 75 + 100 - 30 - 50 = 745
  const result = calculateExpectedCash(session, sales, movements, layaways);
  assert.equal(result.expectedCash, 745);
});

test('generateUniqueInternalBarcode produces INT-XXXXX without duplicates', () => {
  const existing = ['INT-10000', 'INT-54321'];
  const code = generateUniqueInternalBarcode(existing, () => 0.12345);
  assert.match(code, /^INT-\d{5}$/);
  assert.ok(!existing.includes(code));
});
