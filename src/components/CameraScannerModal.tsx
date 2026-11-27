import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Flashlight, Keyboard, X } from 'lucide-react';

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
  title?: string;
}

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.QR_CODE,
];

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  onClose,
  onDetected,
  title = 'Escáner de Código de Barras',
}) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let mounted = true;
    setCameraError(null);
    setTorchOn(false);
    setTorchSupported(false);

    const startScanner = async () => {
      try {
        const qr = new Html5Qrcode('pos-camera-reader', {
          formatsToSupport: SUPPORTED_FORMATS,
          verbose: false,
        });
        scannerRef.current = qr;

        await qr.start(
          { facingMode: 'environment' },
          {
            fps: 12,
            qrbox: { width: 250, height: 140 },
            aspectRatio: 1.333,
          },
          (decodedText) => {
            const now = Date.now();
            // 1.5 second cooldown lock to prevent accidental duplicate scans
            if (now - lastScanTimeRef.current < 1500) {
              return;
            }
            lastScanTimeRef.current = now;
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(60);
            }
            setLastScannedCode(decodedText);
            onDetectedRef.current(decodedText);
          },
          () => {
            // Ignore per-frame decode misses
          }
        );

        if (!mounted) {
          await qr.stop().catch(() => {});
          qr.clear();
          return;
        }

        try {
          const capabilities = qr.getRunningTrackCameraCapabilities();
          if (capabilities.torchFeature().isSupported()) {
            setTorchSupported(true);
          }
        } catch {
          // Torch capability check optional
        }
      } catch (err) {
        if (!mounted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo acceder a la cámara trasera.';
        setCameraError(
          `Cámara no disponible (${msg}). Usa la entrada manual o de prueba debajo.`
        );
      }
    };

    const timer = setTimeout(startScanner, 80);

    return () => {
      mounted = false;
      clearTimeout(timer);
      const qr = scannerRef.current;
      scannerRef.current = null;
      if (qr) {
        qr.stop()
          .then(() => {
            try {
              qr.clear();
            } catch {
              // Ignore
            }
          })
          .catch(() => {
            try {
              qr.clear();
            } catch {
              // Ignore
            }
          });
      }
    };
  }, [isOpen]);

  const toggleTorch = async () => {
    const qr = scannerRef.current;
    if (!qr || !torchSupported) return;
    try {
      const next = !torchOn;
      await qr.getRunningTrackCameraCapabilities().torchFeature().apply(next);
      setTorchOn(next);
    } catch {
      // Ignore torch toggle failure
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setLastScannedCode(cleaned);
    onDetected(cleaned);
    setManualCode('');
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {title}
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            {torchSupported && (
              <button
                type="button"
                onClick={toggleTorch}
                aria-label={torchOn ? 'Apagar linterna' : 'Encender linterna'}
                className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center ${
                  torchOn
                    ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                    : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Flashlight size={18} strokeWidth={1.5} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar escáner"
              className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="relative rounded-xl overflow-hidden bg-[#0B0F19] border border-[#1E293B] min-h-[220px] flex items-center justify-center">
            <div id="pos-camera-reader" className="w-full" />
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-[#0B0F19]/95 text-[#F1F5F9]">
                <Keyboard size={28} strokeWidth={1.5} className="text-[#38BDF8] mb-2" />
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {cameraError}
                </p>
              </div>
            )}
          </div>

          {lastScannedCode && (
            <div className="px-3 py-2 rounded-lg bg-[#10B981]/10 border border-[#10B981]/30 text-xs text-[#10B981] dark:text-[#34D399] tabular-nums truncate">
              Última lectura: {lastScannedCode}
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label
              htmlFor="manual-barcode-input"
              className="block text-xs text-[#64748B] dark:text-[#94A3B8]"
            >
              Entrada manual o lectura de prueba (EAN-13, CODE128, INT-)
            </label>
            <div className="flex gap-2">
              <input
                id="manual-barcode-input"
                type="text"
                data-barcode-input="true"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Ej. 7501020304011 o INT-48291"
                className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm text-[#0F172A] dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium shrink-0"
              >
                Aplicar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
