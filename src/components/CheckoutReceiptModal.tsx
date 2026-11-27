import React, { useState } from 'react';
import { CheckCircle2, Copy, MessageCircle, Printer, X } from 'lucide-react';
import type { Sale, StoreSettings } from '../types/pos';
import { buildWhatsAppReceiptText, formatCurrency } from '../utils/posMath';

interface CheckoutReceiptModalProps {
  sale: Sale | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const CheckoutReceiptModal: React.FC<CheckoutReceiptModalProps> = ({
  sale,
  settings,
  onClose,
}) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [copied, setCopied] = useState(false);

  if (!sale) return null;

  const s = settings.currencySymbol;
  const receiptText = buildWhatsAppReceiptText(sale, settings);

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const cleanDigits = phoneInput.replace(/\D/g, '');
  const fullPhone = cleanDigits
    ? cleanDigits.length <= 10
      ? `${settings.whatsappCountryCode}${cleanDigits}`
      : cleanDigits
    : '';
  const waHref = `https://wa.me/${fullPhone}?text=${encodeURIComponent(receiptText)}`;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/60 backdrop-blur-sm lg:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={`Recibo de venta ${sale.folio}`}
      >
        <div
          className="w-full lg:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl lg:rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
            <div className="flex items-center gap-2 text-[#10B981] dark:text-[#34D399]">
              <CheckCircle2 size={20} strokeWidth={1.5} />
              <h3 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Venta completada · {sale.folio}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar recibo"
              className="w-10 h-10 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          {/* Thermal Receipt Preview */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] p-4 text-xs space-y-2 mb-4">
            <div className="text-center border-b border-dashed border-[#CBD5E1] dark:border-[#334155] pb-2">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {settings.storeName}
              </p>
              <p className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                Ticket {sale.folio} · {new Date(sale.createdAt).toLocaleString('es-MX')}
              </p>
            </div>

            <div className="space-y-1.5 border-b border-dashed border-[#CBD5E1] dark:border-[#334155] pb-2">
              {sale.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span className="text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {item.quantity}× {item.name}
                  </span>
                  <span className="text-[#0F172A] dark:text-[#F1F5F9] tabular-nums shrink-0">
                    {formatCurrency(item.price * item.quantity, s)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 tabular-nums">
              {sale.discount > 0 && (
                <>
                  <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(sale.subtotalBeforeDiscount, s)}</span>
                  </div>
                  <div className="flex justify-between text-[#F43F5E] dark:text-[#FB7185]">
                    <span>Descuento</span>
                    <span>-{formatCurrency(sale.discount, s)}</span>
                  </div>
                </>
              )}
              {sale.taxApplied && sale.taxAmount > 0 && (
                <>
                  <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                    <span>Base gravable</span>
                    <span>{formatCurrency(sale.taxBase, s)}</span>
                  </div>
                  <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                    <span>Impuesto ({sale.taxRate}%)</span>
                    <span>{formatCurrency(sale.taxAmount, s)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between items-baseline pt-1 text-[#0F172A] dark:text-[#F1F5F9]">
                <span className="text-sm font-medium">Total</span>
                <span className="text-xl font-light">
                  {formatCurrency(sale.total, s)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span>Método: {sale.payment.method}</span>
                {sale.payment.changeAmount > 0 && (
                  <span>Cambio: {formatCurrency(sale.payment.changeAmount, s)}</span>
                )}
              </div>
            </div>
          </div>

          {/* WhatsApp Phone + Actions */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="wa-phone"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                WhatsApp del cliente (opcional)
              </label>
              <input
                id="wa-phone"
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Ej. 5512345678"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-sm text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-2 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
              >
                <Printer size={16} strokeWidth={1.5} />
                Imprimir ticket
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 rounded-xl bg-[#10B981] dark:bg-[#34D399] text-white dark:text-[#0B0F19] text-sm font-medium flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} strokeWidth={1.5} />
                WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center gap-1.5"
              >
                <Copy size={14} strokeWidth={1.5} />
                {copied ? 'Texto copiado' : 'Copiar recibo'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-3 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium"
              >
                Nueva venta
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Isolated B&W @media print thermal receipt stage */}
      <div className="hidden print-only-container font-mono text-xs p-2 max-w-[80mm] mx-auto text-black bg-white">
        <div className="text-center border-b border-black pb-2 mb-2">
          <div className="text-sm font-medium">{settings.storeName}</div>
          <div>Ticket {sale.folio}</div>
          <div>{new Date(sale.createdAt).toLocaleString('es-MX')}</div>
        </div>
        <div className="space-y-1 border-b border-black pb-2 mb-2">
          {sale.items.map((it, i) => (
            <div key={i} className="flex justify-between">
              <span>
                {it.quantity}x {it.name}
              </span>
              <span>{formatCurrency(it.price * it.quantity, s)}</span>
            </div>
          ))}
        </div>
        {sale.discount > 0 && (
          <div className="flex justify-between">
            <span>Descuento:</span>
            <span>-{formatCurrency(sale.discount, s)}</span>
          </div>
        )}
        {sale.taxApplied && (
          <>
            <div className="flex justify-between">
              <span>Base:</span>
              <span>{formatCurrency(sale.taxBase, s)}</span>
            </div>
            <div className="flex justify-between">
              <span>Impuesto ({sale.taxRate}%):</span>
              <span>{formatCurrency(sale.taxAmount, s)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between text-sm font-medium mt-1 pt-1 border-t border-black">
          <span>TOTAL</span>
          <span>{formatCurrency(sale.total, s)}</span>
        </div>
        <div className="mt-1">Pago: {sale.payment.method}</div>
        {sale.payment.changeAmount > 0 && (
          <div>Cambio: {formatCurrency(sale.payment.changeAmount, s)}</div>
        )}
        {settings.receiptFooter && (
          <div className="text-center mt-3 pt-2 border-t border-black">
            {settings.receiptFooter}
          </div>
        )}
      </div>
    </>
  );
};
