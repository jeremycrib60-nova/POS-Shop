import React, { useMemo, useState } from 'react';
import { Minus, Plus, Printer, Tag } from 'lucide-react';
import type { Product } from '../types/pos';
import { formatCurrency } from '../utils/posMath';
import { BarcodeSvg } from './BarcodeSvg';

interface LabelsViewProps {
  products: Product[];
  currencySymbol: string;
}

export const LabelsView: React.FC<LabelsViewProps> = ({
  products,
  currencySymbol,
}) => {
  const [copiesById, setCopiesById] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    products.slice(0, 3).forEach((p) => {
      init[p.id] = 2;
    });
    return init;
  });
  const [paperSize, setPaperSize] = useState<'Carta' | 'A4'>('Carta');

  const setCopies = (productId: string, next: number) => {
    setCopiesById((prev) => ({
      ...prev,
      [productId]: Math.max(0, Math.min(60, next)),
    }));
  };

  const labelQueue = useMemo(() => {
    const list: { key: string; product: Product }[] = [];
    for (const p of products) {
      const count = copiesById[p.id] || 0;
      for (let i = 0; i < count; i++) {
        list.push({ key: `${p.id}-${i}`, product: p });
      }
    }
    return list;
  }, [products, copiesById]);

  return (
    <>
      <div className="no-print h-full flex flex-col min-w-0 min-h-0 overflow-hidden">
        <div className="px-4 lg:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h1 className="text-lg font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
              Etiquetas CODE128
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {labelQueue.length} etiquetas seleccionadas · Hoja {paperSize}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19]">
              {(['Carta', 'A4'] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setPaperSize(size)}
                  className={`h-8 px-3 rounded-lg text-xs ${
                    paperSize === size
                      ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] font-medium border border-[#E2E8F0] dark:border-[#1E293B]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={labelQueue.length === 0}
              onClick={() => window.print()}
              className="min-h-[44px] px-4 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium flex items-center gap-2 disabled:opacity-40 whitespace-nowrap"
            >
              <Printer size={16} strokeWidth={1.5} />
              Imprimir hoja
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 lg:p-6 pb-28 lg:pb-6 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-0">
          {/* Selector de productos y copias */}
          <div className="lg:col-span-5 space-y-2">
            <h2 className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-2">
              Selecciona productos y copias
            </h2>
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {products.map((p) => {
                const count = copiesById[p.id] || 0;
                return (
                  <div
                    key={p.id}
                    className="p-3 flex items-center justify-between gap-3 min-w-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums truncate">
                        {p.barcode} · {formatCurrency(p.price, currencySymbol)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCopies(p.id, count - 1)}
                        aria-label={`Menos copias de ${p.name}`}
                        className="w-9 h-9 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        <Minus size={14} strokeWidth={1.5} />
                      </button>
                      <span className="w-8 text-center text-sm tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCopies(p.id, count + 1)}
                        aria-label={`Más copias de ${p.name}`}
                        className="w-9 h-9 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        <Plus size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Vista Previa Hoja Carta / A4 */}
          <div className="lg:col-span-7">
            <h2 className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-2">
              Vista previa de impresión ({paperSize})
            </h2>
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white p-5 text-[#0F172A]">
              {labelQueue.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center text-[#64748B]">
                  <Tag size={28} strokeWidth={1.5} className="mb-2" />
                  <p className="text-sm">
                    Agrega copias desde la lista para previsualizar etiquetas.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {labelQueue.map((item) => (
                    <div
                      key={item.key}
                      className="border border-dashed border-[#CBD5E1] rounded-lg p-2.5 flex flex-col items-center text-center bg-white"
                    >
                      <p className="text-[11px] font-medium text-[#0F172A] truncate w-full">
                        {item.product.name}
                      </p>
                      <div className="my-1 w-full flex justify-center">
                        <BarcodeSvg
                          value={item.product.barcode}
                          height={34}
                          width={1.35}
                          fontSize={10}
                        />
                      </div>
                      <p className="text-xs font-medium text-[#0F172A] tabular-nums">
                        {formatCurrency(item.product.price, currencySymbol)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Isolated High-Contrast Black & White Print Stage */}
      <div className="hidden print-only-container bg-white text-black p-4">
        <div className="grid grid-cols-3 gap-3">
          {labelQueue.map((item) => (
            <div
              key={item.key}
              className="print-label-card p-2.5 flex flex-col items-center text-center"
            >
              <div className="text-[11px] font-medium truncate w-full">
                {item.product.name}
              </div>
              <div className="my-1">
                <BarcodeSvg
                  value={item.product.barcode}
                  height={36}
                  width={1.4}
                  fontSize={10}
                />
              </div>
              <div className="text-xs font-medium tabular-nums">
                {formatCurrency(item.product.price, currencySymbol)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
