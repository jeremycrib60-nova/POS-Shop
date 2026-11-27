import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  History,
  PackagePlus,
  Plus,
  Search,
} from 'lucide-react';
import type { Product } from '../types/pos';
import { calculateMargin, formatCurrency } from '../utils/posMath';
import { ProductThumbnail } from './ProductThumbnail';

interface InventoryViewProps {
  products: Product[];
  currencySymbol: string;
  onNewProduct: () => void;
  onEditProduct: (product: Product) => void;
  onOpenRestock: (product: Product) => void;
  onOpenKardex: (product: Product) => void;
  onOpenLightbox: (product: Product) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  currencySymbol,
  onNewProduct,
  onEditProduct,
  onOpenRestock,
  onOpenKardex,
  onOpenLightbox,
}) => {
  const [search, setSearch] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const s = currencySymbol;

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (onlyLowStock && p.stock > p.minStock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, onlyLowStock]);

  return (
    <div className="h-full flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* Header & Controls */}
      <div className="px-4 lg:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h1 className="text-lg font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
            Inventario y Kardex
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {products.length} productos · {lowStockCount} con stock bajo
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProduct}
          className="min-h-[44px] px-4 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus size={17} strokeWidth={1.5} />
          Nuevo Producto
        </button>
      </div>

      {/* Filters */}
      <div className="px-4 lg:px-6 py-3 flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={16}
            strokeWidth={1.5}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, código o categoría..."
            aria-label="Buscar en inventario"
            className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyLowStock(!onlyLowStock)}
          className={`min-h-[44px] px-3.5 rounded-xl border text-xs flex items-center gap-1.5 whitespace-nowrap ${
            onlyLowStock
              ? 'border-[#F43F5E] bg-[#F43F5E]/10 text-[#F43F5E] dark:text-[#FB7185] font-medium'
              : 'border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          <AlertTriangle size={15} strokeWidth={1.5} />
          Stock bajo ({lowStockCount})
        </button>
      </div>

      {/* Content: Desktop Table + Mobile Touch Cards */}
      <div className="flex-1 overflow-y-auto px-4 lg:px-6 pb-28 lg:pb-6 min-h-0">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-8 text-center">
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              No hay productos que coincidan con el filtro.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table (>= lg) */}
            <div className="hidden lg:block rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-3 px-4 font-normal">Producto</th>
                    <th className="py-3 px-3 font-normal">Código</th>
                    <th className="py-3 px-3 font-normal text-right">Costo CPP</th>
                    <th className="py-3 px-3 font-normal text-right">Precio</th>
                    <th className="py-3 px-3 font-normal text-right">Margen</th>
                    <th className="py-3 px-3 font-normal text-right">Stock</th>
                    <th className="py-3 px-4 font-normal text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                  {filtered.map((p) => {
                    const margin = calculateMargin(p.price, p.cost);
                    const isLow = p.stock <= p.minStock;
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]/60"
                      >
                        <td className="py-2.5 px-4 max-w-[260px]">
                          <div className="flex items-center gap-3 min-w-0">
                            <ProductThumbnail
                              product={p}
                              sizeClass="w-10 h-10"
                              onOpenLightbox={() => onOpenLightbox(p)}
                            />
                            <div className="min-w-0">
                              <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                {p.name}
                              </p>
                              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                                {p.category}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                          {p.barcode}
                        </td>
                        <td className="py-2.5 px-3 text-right text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                          {formatCurrency(p.cost, s)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                          {formatCurrency(p.price, s)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-xs tabular-nums">
                          <span
                            className={
                              margin >= 20
                                ? 'text-[#10B981] dark:text-[#34D399]'
                                : 'text-[#F43F5E] dark:text-[#FB7185]'
                            }
                          >
                            {margin.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right text-sm tabular-nums">
                          <span
                            className={
                              isLow
                                ? 'text-[#F43F5E] dark:text-[#FB7185] font-medium'
                                : 'text-[#0F172A] dark:text-[#F1F5F9]'
                            }
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenRestock(p)}
                              aria-label={`Reponer ${p.name}`}
                              className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0EA5E9] dark:text-[#38BDF8] flex items-center gap-1 hover:bg-[#0EA5E9]/10"
                            >
                              <PackagePlus size={14} strokeWidth={1.5} />
                              Reponer
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenKardex(p)}
                              aria-label={`Ver Kardex de ${p.name}`}
                              className="h-9 w-9 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center hover:text-[#0F172A]"
                            >
                              <History size={14} strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditProduct(p)}
                              aria-label={`Editar ${p.name}`}
                              className="h-9 w-9 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center hover:text-[#0F172A]"
                            >
                              <Edit3 size={14} strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Touch List (< lg) */}
            <div className="lg:hidden space-y-2.5">
              {filtered.map((p) => {
                const margin = calculateMargin(p.price, p.cost);
                const isLow = p.stock <= p.minStock;
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-3.5 space-y-3 min-w-0"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <ProductThumbnail
                        product={p}
                        sizeClass="w-11 h-11"
                        onOpenLightbox={() => onOpenLightbox(p)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {p.name}
                          </h3>
                          <span className="text-base font-light text-[#0F172A] dark:text-[#F1F5F9] tabular-nums shrink-0">
                            {formatCurrency(p.price, s)}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums truncate">
                          {p.barcode} · {p.category}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-xs tabular-nums">
                          <span className="text-[#64748B] dark:text-[#94A3B8]">
                            CPP: {formatCurrency(p.cost, s)}
                          </span>
                          <span
                            className={
                              margin >= 20
                                ? 'text-[#10B981] dark:text-[#34D399]'
                                : 'text-[#F43F5E] dark:text-[#FB7185]'
                            }
                          >
                            {margin.toFixed(1)}% margen
                          </span>
                          <span
                            className={
                              isLow
                                ? 'text-[#F43F5E] dark:text-[#FB7185] font-medium'
                                : 'text-[#0F172A] dark:text-[#F1F5F9]'
                            }
                          >
                            Stock: {p.stock}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                      <button
                        type="button"
                        onClick={() => onOpenRestock(p)}
                        className="min-h-[40px] rounded-xl bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] text-xs font-medium flex items-center justify-center gap-1"
                      >
                        <PackagePlus size={14} strokeWidth={1.5} />
                        Reponer
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenKardex(p)}
                        className="min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center gap-1"
                      >
                        <History size={14} strokeWidth={1.5} />
                        Kardex
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditProduct(p)}
                        className="min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-1"
                      >
                        <Edit3 size={14} strokeWidth={1.5} />
                        Editar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
