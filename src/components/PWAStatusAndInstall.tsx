import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'header-compact' | 'centro-card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'default',
}) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    appUrl,
    install,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Automatically suppress install UI when already running as an installed app
  if (isInstalled) return null;

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const renderTrigger = () => {
    if (variant === 'header-compact') {
      return (
        <button
          type="button"
          onClick={handleAction}
          aria-label="Instalar aplicación en el dispositivo"
          className="min-h-[38px] px-2.5 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] font-medium text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90"
        >
          <Download size={14} strokeWidth={1.5} />
          <span>Instalar</span>
        </button>
      );
    }

    if (variant === 'centro-card') {
      return (
        <div className="rounded-2xl border border-[#0EA5E9]/35 bg-[#FFFFFF] dark:bg-[#111827] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#0EA5E9]/10 flex items-center justify-center text-[#0EA5E9] dark:text-[#38BDF8]">
              <Smartphone size={20} strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                Descargar App Nativa
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                {isInstallable
                  ? 'Listo para instalar en Android y Windows'
                  : 'Instala en pantalla de inicio (100% offline)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAction}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90"
          >
            <Download size={15} strokeWidth={1.5} />
            Instalar
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={handleAction}
        className="w-full px-4 min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] font-medium text-xs hover:opacity-90 whitespace-nowrap shrink-0"
      >
        <Download size={15} strokeWidth={1.5} />
        Instalar App PWA
      </button>
    );
  };

  return (
    <>
      {renderTrigger()}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Instalar aplicación en tu teléfono o PC"
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                  <Smartphone size={18} strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    Instalar PuntoVenta Pro
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                    App independiente en pantalla de inicio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="w-9 h-9 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {isInIframe && (
              <div className="p-3 rounded-xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/5 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                Estás viendo la app dentro de una vista previa embebida. Ábrela directamente en Chrome o Safari para que el teléfono muestre la instalación nativa.
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                <li>1. Abre este enlace directamente en Safari.</li>
                <li>2. Toca el botón Compartir en la barra inferior.</li>
                <li>3. Selecciona &ldquo;Agregar a inicio&rdquo; y confirma en Agregar.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                <li>
                  1. Abre el enlace en{' '}
                  {isAndroid ? 'Google Chrome de tu Android' : 'Chrome o Edge'}.
                </li>
                <li>
                  2. Toca el botón <strong>Instalar</strong> o el menú superior{' '}
                  <strong>⋮ → Instalar aplicación</strong>.
                </li>
                <li>
                  3. Confirma en <strong>Instalar</strong> para usarla sin barra de navegador y sin conexión.
                </li>
              </ol>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check size={15} strokeWidth={1.5} className="text-[#10B981]" />
                    Enlace copiado
                  </>
                ) : (
                  <>
                    <Copy size={15} strokeWidth={1.5} />
                    Copiar enlace
                  </>
                )}
              </button>
              <a
                href={appUrl || '/'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <ExternalLink size={15} strokeWidth={1.5} />
                Abrir en navegador
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
    >
      <WifiOff size={14} strokeWidth={1.5} className="text-[#F43F5E]" />
      <span>Modo sin conexión — Autoguardado local activo</span>
    </div>
  );
};
