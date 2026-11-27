import React, { useEffect, useState } from 'react';
import { History, PackagePlus, X } from 'lucide-react';
import type { KardexMovement, Product } from '../types/pos';
import { calculateCPP, formatCurrency, round2 } from '../utils/posMath';

interface RestockAndKardexModalProps {
  product: Product | null;
  mode: 'restock' | 'kardex';
  kardexEntries: KardexMovement[];
  currencySymbol: string;
  onClose: () => void;
  onConfirmRestock: (
    productId: string,
    addedQty: number,
    unitCost: number,
    note: string
  ) => void;
}

export const RestockAndKardexModal: React.FC<RestockAndKardexModalProps> = ({
  product,
  mode,
  kardexEntries,
  currencySymbol,
  onClose,
  onConfirmRestock,
}) => {
  const [activeTab, setActiveTab] = useState<'restock' | 'kardex'>(mode);
  const [addedQty, setAddedQty] = useState('10');
  const [unitCost, setUnitCost] = useState('');
  const [note, setNote] = useState('Compra a proveedor');

  useEffect(() => {
    setActiveTab(mode);
    if (product) {
      setUnitCost(String(product.cost));
      setAddedQty('10');
      setNote('Reposición de inventario');
    }
  }, [mode, product]);

  if (!product) return null;

  const qtyNum = Math.max(0, parseInt(addedQty, 10) || 0);
  const costNum = Math.max(0, parseFloat(unitCost) || 0);
  const newCPP = calculateCPP(product.stock, product.cost, qtyNum, costNum);
  const newStock = product.stock + qtyNum;

  const productHistory = kardexEntries
    .filter((k) => k.productId === product.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyNum <= 0) return;
    onConfirmRestock(product.id, qtyNum, round2(costNum), note.trim() || 'Reposición');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/60 backdrop-blur-sm lg:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Reposición y Kardex de ${product.name}`}
    >
      <div
        className="w-full lg:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl lg:rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="min-w-0 pr-3">
            <h2 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {product.name}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              Stock actual: {product.stock} · Costo CPP:{' '}
              {formatCurrency(product.cost, currencySymbol)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de reposición y kardex"
            className="w-10 h-10 shrink-0 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('restock')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${
              activeTab === 'restock'
                ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#1E293B]'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            <PackagePlus size={15} strokeWidth={1.5} />
            Reponer (CPP)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kardex')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${
              activeTab === 'kardex'
                ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#1E293B]'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            <History size={15} strokeWidth={1.5} />
            Kardex ({productHistory.length})
          </button>
        </div>

        {activeTab === 'restock' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="restock-qty"
                  className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Unidades nuevas
                </label>
                <input
                  id="restock-qty"
                  type="number"
                  min="1"
                  required
                  value={addedQty}
                  onChange={(e) => setAddedQty(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="restock-cost"
                  className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Costo unitario nuevo ({currencySymbol})
                </label>
                <input
                  id="restock-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="restock-note"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Motivo / Referencia
              </label>
              <input
                id="restock-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>

            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Nuevo stock total
                </span>
                <span className="text-lg font-light text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {newStock} uds
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Nuevo Costo Promedio (CPP)
                </span>
                <span className="text-lg font-light text-[#0EA5E9] dark:text-[#38BDF8] tabular-nums">
                  {formatCurrency(newCPP, currencySymbol)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={qtyNum <= 0}
              className="w-full min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium disabled:opacity-40"
            >
              Confirmar entrada al inventario
            </button>
          </form>
        ) : (
          <div className="space-y-2 max-h-[48dvh] overflow-y-auto">
            {productHistory.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                Sin movimientos registrados en Kardex para este producto.
              </p>
            ) : (
              productHistory.map((k) => (
                <div
                  key={k.id}
                  className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {k.note}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {new Date(k.createdAt).toLocaleString('es-MX')} · Stock:{' '}
                      {k.previousStock} → {k.newStock} · CPP:{' '}
                      {formatCurrency(k.newCost, currencySymbol)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-medium tabular-nums shrink-0 ${
                      k.quantityDelta >= 0
                        ? 'text-[#10B981] dark:text-[#34D399]'
                        : 'text-[#F43F5E] dark:text-[#FB7185]'
                    }`}
                  >
                    {k.quantityDelta >= 0
                      ? `+${k.quantityDelta}`
                      : k.quantityDelta}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
