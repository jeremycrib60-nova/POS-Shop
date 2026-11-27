import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, QrCode, Sparkles, Star, X } from 'lucide-react';
import type { Product } from '../types/pos';
import {
  calculateMargin,
  calculateSuggestedPrice,
  formatCurrency,
  generateUniqueInternalBarcode,
  round2,
} from '../utils/posMath';
import { processProductImage } from '../utils/audioAndImage';
import { BarcodeSvg } from './BarcodeSvg';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  prefilledBarcode?: string;
  existingBarcodes: string[];
  desiredMargin: number;
  currencySymbol: string;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    barcode: string;
    category: string;
    cost: number;
    price: number;
    stock: number;
    minStock: number;
    image?: string;
    isQuickAccess: boolean;
  }) => void;
  onOpenBarcodeCamera: (callback: (code: string) => void) => void;
  onOpenLightbox?: (product: Product) => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  editingProduct,
  prefilledBarcode,
  existingBarcodes,
  desiredMargin,
  currencySymbol,
  onClose,
  onSave,
  onOpenBarcodeCamera,
  onOpenLightbox,
}) => {
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraPhotoRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Abarrotes');
  const [cost, setCost] = useState('0');
  const [price, setPrice] = useState('0');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [image, setImage] = useState<string | undefined>(undefined);
  const [isQuickAccess, setIsQuickAccess] = useState(false);
  const [targetMargin, setTargetMargin] = useState(String(desiredMargin));
  const [processingImg, setProcessingImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setTargetMargin(String(desiredMargin));
    if (editingProduct) {
      setName(editingProduct.name);
      setBarcode(editingProduct.barcode);
      setCategory(editingProduct.category);
      setCost(String(editingProduct.cost));
      setPrice(String(editingProduct.price));
      setStock(String(editingProduct.stock));
      setMinStock(String(editingProduct.minStock));
      setImage(editingProduct.image);
      setIsQuickAccess(Boolean(editingProduct.isQuickAccess));
    } else {
      setName('');
      setBarcode(prefilledBarcode || '');
      setCategory('Abarrotes');
      setCost('');
      setPrice('');
      setStock('10');
      setMinStock('5');
      setImage(undefined);
      setIsQuickAccess(false);
    }
  }, [isOpen, editingProduct, prefilledBarcode, desiredMargin]);

  if (!isOpen) return null;

  const numCost = parseFloat(cost) || 0;
  const numPrice = parseFloat(price) || 0;
  const numMarginGoal = parseFloat(targetMargin) || desiredMargin;
  const realMargin = calculateMargin(numPrice, numCost);
  const suggestedPrice = calculateSuggestedPrice(numCost, numMarginGoal);

  const handleGenerateInternal = () => {
    const otherCodes = existingBarcodes.filter(
      (c) => c !== editingProduct?.barcode
    );
    const code = generateUniqueInternalBarcode(otherCodes);
    setBarcode(code);
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingImg(true);
    try {
      const compressed = await processProductImage(file);
      setImage(compressed);
    } catch {
      setErrorMsg('No se pudo procesar la fotografía seleccionada.');
    } finally {
      setProcessingImg(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedBarcode = barcode.trim();
    if (!trimmedName) {
      setErrorMsg('Ingresa el nombre del producto.');
      return;
    }
    if (!trimmedBarcode) {
      setErrorMsg('Ingresa o genera un código de barras.');
      return;
    }
    const duplicate = existingBarcodes.some(
      (c) =>
        c.toLowerCase() === trimmedBarcode.toLowerCase() &&
        c.toLowerCase() !== (editingProduct?.barcode || '').toLowerCase()
    );
    if (duplicate) {
      setErrorMsg('Este código de barras ya pertenece a otro producto.');
      return;
    }
    if (numPrice <= 0) {
      setErrorMsg('El precio de venta debe ser mayor a 0.');
      return;
    }

    onSave({
      id: editingProduct?.id,
      name: trimmedName,
      barcode: trimmedBarcode,
      category: category.trim() || 'General',
      cost: round2(Math.max(0, numCost)),
      price: round2(numPrice),
      stock: Math.max(0, parseInt(stock, 10) || 0),
      minStock: Math.max(0, parseInt(minStock, 10) || 0),
      image,
      isQuickAccess,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/60 backdrop-blur-sm lg:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Editar producto' : 'Nuevo producto'}
    >
      <div
        className="w-full lg:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl lg:rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            {editingProduct ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario de producto"
            className="w-10 h-10 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photography capture & compression */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (editingProduct && onOpenLightbox) {
                  onOpenLightbox({ ...editingProduct, image });
                } else {
                  galleryRef.current?.click();
                }
              }}
              aria-label="Vista previa de fotografía del producto"
              className="w-20 h-20 shrink-0 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] overflow-hidden flex items-center justify-center"
            >
              {image ? (
                <img
                  src={image}
                  alt="Vista previa"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImagePlus
                  size={24}
                  strokeWidth={1.5}
                  className="text-[#64748B] dark:text-[#94A3B8]"
                />
              )}
            </button>

            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Fotografía cuadrada 480×480px (JPEG 0.78 automático)
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={galleryRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoFile}
                />
                <input
                  ref={cameraPhotoRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handlePhotoFile}
                />
                <button
                  type="button"
                  disabled={processingImg}
                  onClick={() => galleryRef.current?.click()}
                  className="min-h-[40px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
                >
                  <ImagePlus size={15} strokeWidth={1.5} />
                  Galería
                </button>
                <button
                  type="button"
                  disabled={processingImg}
                  onClick={() => cameraPhotoRef.current?.click()}
                  className="min-h-[40px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
                >
                  <Camera size={15} strokeWidth={1.5} />
                  Tomar foto
                </button>
                {image && (
                  <button
                    type="button"
                    onClick={() => setImage(undefined)}
                    className="min-h-[40px] px-3 rounded-lg text-xs text-[#F43F5E] dark:text-[#FB7185]"
                  >
                    Quitar
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-name"
              className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
            >
              Nombre del producto
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Café Molido Artesanal 340g"
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          {/* Barcode input + camera + Generate INT- */}
          <div>
            <label
              htmlFor="prod-barcode"
              className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
            >
              Código de barras (de fábrica o interno CODE128)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="prod-barcode"
                type="text"
                data-barcode-input="true"
                required
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Escanea o genera INT-"
                className="flex-1 min-w-[160px] min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                onClick={() => onOpenBarcodeCamera((code) => setBarcode(code))}
                aria-label="Escanear código de barras con cámara"
                className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
              >
                <QrCode size={16} strokeWidth={1.5} />
                Cámara
              </button>
              <button
                type="button"
                onClick={handleGenerateInternal}
                className="min-h-[44px] px-3 rounded-xl border border-[#0EA5E9]/40 bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles size={14} strokeWidth={1.5} />
                Generar INT-
              </button>
            </div>
            {barcode.trim().length >= 3 && (
              <div className="mt-2 p-2 rounded-xl bg-white border border-[#E2E8F0] flex justify-center">
                <BarcodeSvg value={barcode.trim()} height={32} width={1.4} fontSize={10} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prod-category"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Categoría
              </label>
              <input
                id="prod-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Abarrotes"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setIsQuickAccess(!isQuickAccess)}
                className={`w-full min-h-[44px] px-3 rounded-xl border text-xs flex items-center justify-center gap-2 ${
                  isQuickAccess
                    ? 'border-[#0EA5E9] bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] font-medium'
                    : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Star size={15} strokeWidth={1.5} />
                Acceso Rápido
              </button>
            </div>
          </div>

          {/* Cost, Price & Margin Calculator */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] p-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prod-cost"
                  className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Costo unitario ({currencySymbol})
                </label>
                <input
                  id="prod-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
              <div>
                <label
                  htmlFor="prod-price"
                  className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Precio venta ({currencySymbol})
                </label>
                <input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#64748B] dark:text-[#94A3B8]">
                  Margen real:
                </span>
                <span
                  className={`tabular-nums font-medium ${
                    realMargin >= 20
                      ? 'text-[#10B981] dark:text-[#34D399]'
                      : 'text-[#F43F5E] dark:text-[#FB7185]'
                  }`}
                >
                  {realMargin.toFixed(2)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="prod-margin-goal"
                  className="text-[#64748B] dark:text-[#94A3B8]"
                >
                  Meta %:
                </label>
                <input
                  id="prod-margin-goal"
                  type="number"
                  min="1"
                  max="95"
                  value={targetMargin}
                  onChange={(e) => setTargetMargin(e.target.value)}
                  className="w-14 h-7 px-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] text-xs text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setPrice(String(suggestedPrice))}
                  className="h-7 px-2.5 rounded-lg bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] tabular-nums hover:bg-[#0EA5E9]/20"
                >
                  Sugerido {formatCurrency(suggestedPrice, currencySymbol)}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prod-stock"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Stock actual
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                disabled={Boolean(editingProduct)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums disabled:opacity-60"
              />
              {editingProduct && (
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Usa &ldquo;Reponer&rdquo; para sumar stock con CPP.
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="prod-min-stock"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Alerta stock mínimo
              </label>
              <input
                id="prod-min-stock"
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#F43F5E] dark:text-[#FB7185]">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-sm text-[#64748B] dark:text-[#94A3B8]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium"
            >
              {editingProduct ? 'Guardar cambios' : 'Registrar producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
