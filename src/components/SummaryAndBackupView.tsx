import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  RotateCcw,
  Save,
  Upload,
  UserCheck,
} from 'lucide-react';
import type {
  AppDatabase,
  Layaway,
  Sale,
  StoreSettings,
} from '../types/pos';
import {
  calculateNetProfit,
  formatCurrency,
  round2,
} from '../utils/posMath';
import { PWAInstallButton } from './PWAStatusAndInstall';

interface SummaryAndBackupViewProps {
  db: AppDatabase;
  focusSection?: 'all' | 'history' | 'finance';
  onVoidSale: (saleId: string) => void;
  onAddLayawayPayment: (
    layawayId: string,
    amount: number,
    method: 'Efectivo' | 'Transferencia' | 'Tarjeta'
  ) => void;
  onCancelLayaway: (layawayId: string) => void;
  onUpdateSettings: (next: StoreSettings) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onViewSaleReceipt: (sale: Sale) => void;
}

export const SummaryAndBackupView: React.FC<SummaryAndBackupViewProps> = ({
  db,
  focusSection = 'all',
  onVoidSale,
  onAddLayawayPayment,
  onCancelLayaway,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onViewSaleReceipt,
}) => {
  const s = db.settings.currencySymbol;
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [storeName, setStoreName] = useState(db.settings.storeName);
  const [currencySymbol, setCurrencySymbol] = useState(db.settings.currencySymbol);
  const [taxActive, setTaxActive] = useState(db.settings.taxActive);
  const [taxRate, setTaxRate] = useState(String(db.settings.taxRate));
  const [desiredMargin, setDesiredMargin] = useState(String(db.settings.desiredMargin));
  const [receiptFooter, setReceiptFooter] = useState(db.settings.receiptFooter);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Payment modal state for Layaway partial payment
  const [payingLayaway, setPayingLayaway] = useState<Layaway | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'Efectivo' | 'Transferencia' | 'Tarjeta'
  >('Efectivo');

  const kpis = useMemo(() => {
    const completedSales = db.sales.filter((sl) => sl.status === 'completed');
    const grossSales = round2(
      completedSales.reduce((acc, sl) => acc + sl.total, 0)
    );
    const totalTax = round2(
      completedSales.reduce((acc, sl) => acc + (sl.taxApplied ? sl.taxAmount : 0), 0)
    );
    const netProfit = calculateNetProfit(db.sales, db.cashMovements);
    const inventoryValue = round2(
      db.products.reduce((acc, p) => acc + p.cost * p.stock, 0)
    );
    const lowStockProducts = db.products.filter((p) => p.stock <= p.minStock);
    const totalReceivable = round2(
      db.layaways
        .filter((l) => l.status === 'active')
        .reduce((acc, l) => acc + l.balance, 0)
    );
    return {
      completedCount: completedSales.length,
      grossSales,
      totalTax,
      netProfit,
      inventoryValue,
      lowStockProducts,
      totalReceivable,
    };
  }, [db]);

  const sortedSales = useMemo(
    () => [...db.sales].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.sales]
  );

  const sortedLayaways = useMemo(
    () => [...db.layaways].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.layaways]
  );

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...db.settings,
      storeName: storeName.trim() || 'Mi Tienda',
      currencySymbol: currencySymbol.trim() || '$',
      taxActive,
      taxRate: Math.max(0, round2(parseFloat(taxRate) || 0)),
      desiredMargin: Math.max(1, Math.min(95, round2(parseFloat(desiredMargin) || 35))),
      receiptFooter: receiptFooter.trim(),
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
  };

  const handleConfirmLayawayPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingLayaway) return;
    const amt = round2(parseFloat(paymentAmount) || 0);
    if (amt <= 0 || amt > payingLayaway.balance) return;
    onAddLayawayPayment(payingLayaway.id, amt, paymentMethod);
    setPayingLayaway(null);
    setPaymentAmount('');
  };

  const showHistory = focusSection === 'all' || focusSection === 'history';
  const showFinance = focusSection === 'all' || focusSection === 'finance';

  return (
    <div className="h-full flex flex-col min-w-0 min-h-0 overflow-hidden">
      <div className="px-4 lg:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h1 className="text-lg font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {focusSection === 'history'
              ? 'Historial y Devoluciones'
              : focusSection === 'finance'
              ? 'Finanzas, Apartados y Respaldo'
              : 'Resumen, Apartados y Respaldo'}
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Indicadores netos, cuentas por cobrar y respaldo JSON local
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 lg:p-6 pb-28 lg:pb-6 space-y-6 min-h-0">
        {/* Financial KPIs */}
        {showFinance && (
          <section aria-label="Indicadores financieros" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-4">
              <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                Ventas completadas ({kpis.completedCount})
              </span>
              <span className="mt-1 block text-2xl font-light text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {formatCurrency(kpis.grossSales, s)}
              </span>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-4">
              <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                Utilidad neta real
              </span>
              <span
                className={`mt-1 block text-2xl font-light tabular-nums ${
                  kpis.netProfit >= 0
                    ? 'text-[#10B981] dark:text-[#34D399]'
                    : 'text-[#F43F5E] dark:text-[#FB7185]'
                }`}
              >
                {formatCurrency(kpis.netProfit, s)}
              </span>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-4">
              <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                Valor inventario (CPP)
              </span>
              <span className="mt-1 block text-2xl font-light text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {formatCurrency(kpis.inventoryValue, s)}
              </span>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-4">
              <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                Por cobrar (Apartados)
              </span>
              <span className="mt-1 block text-2xl font-light text-[#0EA5E9] dark:text-[#38BDF8] tabular-nums">
                {formatCurrency(kpis.totalReceivable, s)}
              </span>
            </div>
          </section>
        )}

        {/* Low Stock Alerts */}
        {showFinance && kpis.lowStockProducts.length > 0 && (
          <section className="rounded-2xl border border-[#F43F5E]/30 bg-[#F43F5E]/5 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F43F5E] dark:text-[#FB7185]">
              <AlertTriangle size={16} strokeWidth={1.5} />
              Alertas de stock bajo ({kpis.lowStockProducts.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {kpis.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex items-center justify-between text-xs gap-2"
                >
                  <span className="text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {p.name}
                  </span>
                  <span className="text-[#F43F5E] dark:text-[#FB7185] tabular-nums shrink-0">
                    {p.stock} / mín {p.minStock}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Sales History with Void / Return */}
        {showHistory && (
          <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-3">
            <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Historial de ventas y anulaciones
            </h2>
            {sortedSales.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4">
                Aún no hay ventas registradas.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {sortedSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewSaleReceipt(sale)}
                          className="text-sm font-medium text-[#0EA5E9] dark:text-[#38BDF8] hover:underline tabular-nums"
                        >
                          {sale.folio}
                        </button>
                        <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          · {sale.payment.method} ·{' '}
                          {new Date(sale.createdAt).toLocaleString('es-MX')}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {sale.items
                          .map((it) => `${it.quantity}× ${it.name}`)
                          .join(', ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-base font-light tabular-nums ${
                          sale.status === 'voided'
                            ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                            : 'text-[#0F172A] dark:text-[#F1F5F9]'
                        }`}
                      >
                        {formatCurrency(sale.total, s)}
                      </span>

                      {sale.status === 'completed' ? (
                        <button
                          type="button"
                          onClick={() => onVoidSale(sale.id)}
                          aria-label={`Anular o devolver ${sale.folio}`}
                          className="min-h-[36px] px-3 rounded-lg border border-[#F43F5E]/40 text-xs text-[#F43F5E] dark:text-[#FB7185] flex items-center gap-1 hover:bg-[#F43F5E]/10"
                        >
                          <RotateCcw size={13} strokeWidth={1.5} />
                          Anular / Devolver
                        </button>
                      ) : (
                        <span className="text-xs text-[#F43F5E] dark:text-[#FB7185]">
                          Anulada
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Layaways / Apartados */}
        {showFinance && (
          <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <UserCheck
                size={17}
                strokeWidth={1.5}
                className="text-[#0EA5E9] dark:text-[#38BDF8]"
              />
              <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Apartados y cuentas por cobrar
              </h2>
            </div>

            {sortedLayaways.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                No hay apartados registrados. Puedes crear uno desde Caja con el botón &ldquo;Apartar&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {sortedLayaways.map((lay) => (
                  <div
                    key={lay.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {lay.folio} · {lay.customerName}{' '}
                        {lay.customerPhone ? `(${lay.customerPhone})` : ''}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        Total: {formatCurrency(lay.total, s)} · Abonado:{' '}
                        {formatCurrency(lay.paidAmount, s)} · Saldo:{' '}
                        <span className="text-[#0EA5E9] dark:text-[#38BDF8]">
                          {formatCurrency(lay.balance, s)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {lay.status === 'active' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPayingLayaway(lay);
                              setPaymentAmount(String(lay.balance));
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-xs font-medium"
                          >
                            Registrar abono
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancelLayaway(lay.id)}
                            className="min-h-[36px] px-2.5 rounded-lg border border-[#F43F5E]/40 text-xs text-[#F43F5E] dark:text-[#FB7185]"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-xs ${
                            lay.status === 'completed'
                              ? 'text-[#10B981] dark:text-[#34D399]'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {lay.status === 'completed' ? 'Liquidado' : 'Cancelado'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Settings + JSON Backup + PWA Install */}
        {showFinance && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-3"
            >
              <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Configuración del negocio
              </h2>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label
                    htmlFor="set-store"
                    className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Nombre de tienda
                  </label>
                  <input
                    id="set-store"
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-currency"
                    className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Moneda
                  </label>
                  <input
                    id="set-currency"
                    type="text"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 items-end">
                <button
                  type="button"
                  onClick={() => setTaxActive(!taxActive)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs ${
                    taxActive
                      ? 'border-[#0EA5E9] bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] font-medium'
                      : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {taxActive ? 'IVA Activo' : 'Sin IVA'}
                </button>
                <div>
                  <label
                    htmlFor="set-tax"
                    className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Tasa IVA %
                  </label>
                  <input
                    id="set-tax"
                    type="number"
                    step="0.1"
                    min="0"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-margin"
                    className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Margen meta %
                  </label>
                  <input
                    id="set-margin"
                    type="number"
                    min="1"
                    max="95"
                    value={desiredMargin}
                    onChange={(e) => setDesiredMargin(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="set-footer"
                  className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Pie de ticket
                </label>
                <input
                  id="set-footer"
                  type="text"
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium flex items-center justify-center gap-2"
              >
                <Save size={16} strokeWidth={1.5} />
                {settingsSaved ? 'Ajustes guardados' : 'Guardar configuración'}
              </button>
            </form>

            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  Respaldo JSON y aplicación offline
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Tus datos se guardan automáticamente en IndexedDB y espejo localStorage tras cada operación. Exporta una copia completa en .json incluyendo fotografías comprimidas y ajustes.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-sm text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-2 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
                >
                  <Download size={16} strokeWidth={1.5} />
                  Exportar respaldo .json
                </button>

                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportJson(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-sm text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-2 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
                >
                  <Upload size={16} strokeWidth={1.5} />
                  Importar respaldo .json
                </button>

                <PWAInstallButton />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de abono a apartado */}
      {payingLayaway && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPayingLayaway(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Registrar abono a ${payingLayaway.folio}`}
        >
          <form
            onSubmit={handleConfirmLayawayPay}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4"
          >
            <h3 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Abonar a {payingLayaway.folio} ({payingLayaway.customerName})
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              Saldo pendiente: {formatCurrency(payingLayaway.balance, s)}
            </p>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={payingLayaway.balance}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
            />
            <select
              aria-label="Método de abono"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value as 'Efectivo' | 'Transferencia' | 'Tarjeta'
                )
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
            >
              <option value="Efectivo">Efectivo</option>
              <option value="Transferencia">Transferencia</option>
              <option value="Tarjeta">Tarjeta</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPayingLayaway(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-sm text-[#64748B]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium"
              >
                Confirmar abono
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
