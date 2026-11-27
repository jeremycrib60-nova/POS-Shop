import React, { useState } from 'react';
import { X } from 'lucide-react';
import { round2 } from '../utils/posMath';

interface CustomItemModalProps {
  isOpen: boolean;
  currencySymbol: string;
  onClose: () => void;
  onAdd: (item: { name: string; price: number; cost: number; quantity: number }) => void;
}

export const CustomItemModal: React.FC<CustomItemModalProps> = ({
  isOpen,
  currencySymbol,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('Ítem Libre');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('0');
  const [quantity, setQuantity] = useState('1');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = round2(parseFloat(price) || 0);
    const numCost = round2(parseFloat(cost) || 0);
    const numQty = Math.max(1, parseInt(quantity, 10) || 1);
    if (numPrice <= 0) return;
    onAdd({
      name: name.trim() || 'Ítem Libre',
      price: numPrice,
      cost: Math.max(0, numCost),
      quantity: numQty,
    });
    setName('Ítem Libre');
    setPrice('');
    setCost('0');
    setQuantity('1');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/60 backdrop-blur-sm lg:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Agregar ítem libre a caja"
    >
      <div
        className="w-full lg:max-w-sm rounded-t-3xl lg:rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h3 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            + Ítem Libre
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de ítem libre"
            className="w-10 h-10 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="custom-item-name"
              className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
            >
              Concepto o descripción
            </label>
            <input
              id="custom-item-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="custom-item-price"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Precio ({currencySymbol})
              </label>
              <input
                id="custom-item-price"
                type="number"
                step="0.01"
                min="0.01"
                required
                autoFocus
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="custom-item-cost"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Costo ({currencySymbol})
              </label>
              <input
                id="custom-item-cost"
                type="number"
                step="0.01"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="custom-item-qty"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Cantidad
              </label>
              <input
                id="custom-item-qty"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium mt-2"
          >
            Agregar a Caja
          </button>
        </form>
      </div>
    </div>
  );
};
