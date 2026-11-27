import React, { useRef, useState } from 'react';
import { Camera, Package, Plus, X } from 'lucide-react';
import type { Product } from '../types/pos';
import { formatCurrency } from '../utils/posMath';
import { processProductImage } from '../utils/audioAndImage';

interface ProductLightboxModalProps {
  product: Product | null;
  currencySymbol: string;
  onClose: () => void;
  onAddToCart?: (product: Product) => void;
  onUpdatePhoto?: (productId: string, imageDataUrl: string) => void;
}

export const ProductLightboxModal: React.FC<ProductLightboxModalProps> = ({
  product,
  currencySymbol,
  onClose,
  onAddToCart,
  onUpdatePhoto,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);

  if (!product) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpdatePhoto) return;
    setProcessing(true);
    try {
      const compressed = await processProductImage(file);
      onUpdatePhoto(product.id, compressed);
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Vista ampliada de ${product.name}`}
    >
      <div
        className="w-full max-w-[340px] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between mb-3 min-w-0">
          <div className="min-w-0 pr-2">
            <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {product.name}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums truncate">
              {product.barcode} · Stock: {product.stock}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar visor"
            className="w-9 h-9 shrink-0 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="w-[280px] h-[280px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] flex items-center justify-center mb-4">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[#64748B] dark:text-[#94A3B8]">
              <Package size={40} strokeWidth={1.5} />
              <span className="text-xs">Sin fotografía registrada</span>
            </div>
          )}
        </div>

        <div className="w-full flex items-center justify-between mb-4 px-1">
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Precio de venta
          </span>
          <span className="text-xl font-light text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {formatCurrency(product.price, currencySymbol)}
          </span>
        </div>

        <div className="w-full flex flex-col gap-2">
          {onAddToCart && (
            <button
              type="button"
              onClick={() => {
                onAddToCart(product);
                onClose();
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] font-medium text-sm flex items-center justify-center gap-2 hover:opacity-90"
            >
              <Plus size={18} strokeWidth={1.5} />
              Agregar a Caja
            </button>
          )}

          {onUpdatePhoto && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                disabled={processing}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] text-sm flex items-center justify-center gap-2 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
              >
                <Camera size={16} strokeWidth={1.5} />
                {processing
                  ? 'Procesando imagen...'
                  : product.image
                  ? 'Cambiar fotografía'
                  : 'Añadir fotografía'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
