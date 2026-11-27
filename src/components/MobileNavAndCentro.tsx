import React from 'react';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  Calculator,
  Camera,
  History,
  LayoutGrid,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import type { CentroSubView, MobileTab } from '../types/pos';
import { PWAInstallButton } from './PWAStatusAndInstall';

interface MobileBottomDockProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  onOpenCameraScanner: () => void;
}

/**
 * Mobile Android Thumb-Zone Navigation:
 * - Sky-blue Squircle FAB on bottom-left exclusively for live camera barcode scanner
 * - Translucent floating capsule dock (backdrop-blur) with 3 tabs: Caja, Inventario, Centro
 */
export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  activeTab,
  onSelectTab,
  onOpenCameraScanner,
}) => {
  const tabs: { id: MobileTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'pos',
      label: 'Caja',
      icon: <ShoppingCart size={20} strokeWidth={1.5} />,
    },
    {
      id: 'inventory',
      label: 'Inventario',
      icon: <Boxes size={20} strokeWidth={1.5} />,
    },
    {
      id: 'centro',
      label: 'Centro',
      icon: <LayoutGrid size={20} strokeWidth={1.5} />,
    },
  ];

  return (
    <div className="no-print lg:hidden fixed bottom-4 left-4 right-4 z-40 flex items-center gap-3 pointer-events-none">
      {/* Sky-blue Squircle Camera FAB in thumb zone */}
      <button
        type="button"
        onClick={onOpenCameraScanner}
        aria-label="Abrir escáner de cámara"
        className="pointer-events-auto w-14 h-14 shrink-0 rounded-2xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] flex items-center justify-center shadow-lg shadow-[#0EA5E9]/25 active:scale-95 transition-transform"
      >
        <Camera size={24} strokeWidth={1.5} />
      </button>

      {/* Floating Translucent Capsule Dock */}
      <nav
        aria-label="Navegación móvil"
        className="pointer-events-auto flex-1 h-14 rounded-full border border-[#E2E8F0]/90 dark:border-[#1E293B]/90 bg-[#FFFFFF]/85 dark:bg-[#111827]/85 backdrop-blur-md grid grid-cols-3 p-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`rounded-full flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                isActive
                  ? 'bg-[#0EA5E9]/12 text-[#0EA5E9] dark:text-[#38BDF8] font-medium'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

interface MobileCentroBentoProps {
  subView: CentroSubView;
  onSelectSubView: (view: CentroSubView) => void;
  cashSummaryText: string;
  productCount: number;
  salesCount: number;
  receivableText: string;
  children?: React.ReactNode;
}

export const MobileCentroContainer: React.FC<MobileCentroBentoProps> = ({
  subView,
  onSelectSubView,
  cashSummaryText,
  productCount,
  salesCount,
  receivableText,
  children,
}) => {
  if (subView !== 'grid') {
    return (
      <div className="h-full flex flex-col min-h-0 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectSubView('grid')}
            className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            Centro
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
      </div>
    );
  }

  const cards: {
    id: CentroSubView;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'cash',
      title: 'Arqueo de Caja',
      subtitle: cashSummaryText,
      icon: <Calculator size={22} strokeWidth={1.5} className="text-[#0EA5E9] dark:text-[#38BDF8]" />,
    },
    {
      id: 'labels',
      title: 'Etiquetas CODE128',
      subtitle: `${productCount} productos disponibles`,
      icon: <Tag size={22} strokeWidth={1.5} className="text-[#0EA5E9] dark:text-[#38BDF8]" />,
    },
    {
      id: 'history',
      title: 'Historial y Devoluciones',
      subtitle: `${salesCount} tickets registrados`,
      icon: <History size={22} strokeWidth={1.5} className="text-[#0EA5E9] dark:text-[#38BDF8]" />,
    },
    {
      id: 'finance',
      title: 'Finanzas y Respaldo',
      subtitle: `Apartados: ${receivableText}`,
      icon: <BarChart3 size={22} strokeWidth={1.5} className="text-[#0EA5E9] dark:text-[#38BDF8]" />,
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 pb-28 space-y-4">
      <div>
        <h1 className="text-lg font-medium text-[#0F172A] dark:text-[#F1F5F9]">
          Centro Operativo
        </h1>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          Administración, impresión y respaldo offline
        </p>
      </div>

      {/* 2x2 Bento Grid */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectSubView(card.id)}
            className="min-h-[144px] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-4 flex flex-col justify-between text-left hover:border-[#0EA5E9] active:scale-[0.98] transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0EA5E9]/10 flex items-center justify-center">
              {card.icon}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                {card.title}
              </h2>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] truncate tabular-nums">
                {card.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Native PWA Download & Install Card */}
      <PWAInstallButton variant="centro-card" />
    </div>
  );
};
