import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Calculator,
  Moon,
  Plus,
  ShoppingCart,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import type {
  AppDatabase,
  CartItem,
  CentroSubView,
  DesktopModule,
  KardexMovement,
  Layaway,
  MobileTab,
  PaymentBreakdown,
  Product,
  Sale,
  StoreSettings,
  ThemeMode,
} from './types/pos';
import {
  calculateCPP,
  calculateCartTotals,
  calculateExpectedCash,
  formatCurrency,
  round2,
} from './utils/posMath';
import { playErrorDoubleTone, playSuccessBeep } from './utils/audioAndImage';
import {
  loadDatabase,
  loadThemePreference,
  saveDatabaseAtomic,
  savePreventiveBackup,
  saveThemePreference,
} from './utils/storage';
import { useUsbBarcodeScanner } from './hooks/useUsbBarcodeScanner';
import { PosWorkspace } from './components/PosWorkspace';
import { InventoryView } from './components/InventoryView';
import { LabelsView } from './components/LabelsView';
import { CashControlView } from './components/CashControlView';
import { SummaryAndBackupView } from './components/SummaryAndBackupView';
import {
  MobileBottomDock,
  MobileCentroContainer,
} from './components/MobileNavAndCentro';
import { ProductLightboxModal } from './components/ProductLightboxModal';
import { CameraScannerModal } from './components/CameraScannerModal';
import { ProductFormModal } from './components/ProductFormModal';
import { RestockAndKardexModal } from './components/RestockAndKardexModal';
import { CustomItemModal } from './components/CustomItemModal';
import { CheckoutReceiptModal } from './components/CheckoutReceiptModal';
import { OfflineBanner, PWAInstallButton } from './components/PWAStatusAndInstall';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isDesktop;
}

export default function App() {
  const isDesktop = useIsDesktop();
  const [db, setDb] = useState<AppDatabase | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemePreference());
  const [desktopModule, setDesktopModule] = useState<DesktopModule>('pos');
  const [mobileTab, setMobileTab] = useState<MobileTab>('pos');
  const [centroSubView, setCentroSubView] = useState<CentroSubView>('grid');
  const [cart, setCart] = useState<CartItem[]>([]);

  // Modal states
  const [lightboxProduct, setLightboxProduct] = useState<Product | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const cameraCallbackRef = useRef<((code: string) => void) | null>(null);

  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prefilledBarcode, setPrefilledBarcode] = useState<string | undefined>(
    undefined
  );

  const [restockKardexState, setRestockKardexState] = useState<{
    product: Product;
    mode: 'restock' | 'kardex';
  } | null>(null);

  const [customItemOpen, setCustomItemOpen] = useState(false);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);

  // Non-intrusive toast / unknown barcode action prompt
  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'error';
    unknownBarcode?: string;
  } | null>(null);

  const dbRef = useRef<AppDatabase | null>(null);
  dbRef.current = db;

  const showToast = useCallback(
    (message: string, tone: 'info' | 'error' = 'info', unknownBarcode?: string) => {
      setToast({ message, tone, unknownBarcode });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.unknownBarcode ? 6500 : 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Load IndexedDB + localStorage mirror on boot
  useEffect(() => {
    let active = true;
    loadDatabase().then((loaded) => {
      if (active) setDb(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  // Atomic commit helper
  const commitDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveDatabaseAtomic(next);
      return next;
    });
  }, []);

  // Listen to online, offline, visibilitychange, beforeunload for continuous auto-save
  useEffect(() => {
    const flushNow = () => {
      if (dbRef.current) {
        saveDatabaseAtomic(dbRef.current);
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('online', flushNow);
    window.addEventListener('offline', flushNow);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', flushNow);

    return () => {
      window.removeEventListener('online', flushNow);
      window.removeEventListener('offline', flushNow);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'day' ? 'night' : 'day'));
  }, []);

  const addProductToCart = useCallback(
    (product: Product) => {
      setCart((prev) => {
        const existing = prev.find((it) => it.productId === product.id);
        if (existing) {
          return prev.map((it) =>
            it.id === existing.id ? { ...it, quantity: it.quantity + 1 } : it
          );
        }
        return [
          ...prev,
          {
            id: uid('ci'),
            productId: product.id,
            name: product.name,
            barcode: product.barcode,
            cost: product.cost,
            price: product.price,
            quantity: 1,
            image: product.image,
          },
        ];
      });
      playSuccessBeep();
    },
    []
  );

  const handleBarcodeLookupAndAdd = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code || !dbRef.current) return;
      const match = dbRef.current.products.find(
        (p) => p.barcode.toLowerCase() === code.toLowerCase()
      );
      if (match) {
        addProductToCart(match);
        showToast(`Agregado: ${match.name}`, 'info');
      } else {
        playErrorDoubleTone();
        showToast(
          `Código "${code}" no encontrado en catálogo`,
          'error',
          code
        );
      }
    },
    [addProductToCart, showToast]
  );

  // USB HID global scanner listener
  const isAnyFormModalOpen =
    productFormOpen ||
    Boolean(restockKardexState) ||
    customItemOpen ||
    Boolean(receiptSale);

  useUsbBarcodeScanner({
    enabled: Boolean(db),
    isModalFormOpen: isAnyFormModalOpen,
    onScan: handleBarcodeLookupAndAdd,
  });

  const handleUpdateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) =>
          it.id === cartItemId
            ? { ...it, quantity: it.quantity + delta }
            : it
        )
        .filter((it) => it.quantity > 0)
    );
  }, []);

  const handleRemoveCartItem = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((it) => it.id !== cartItemId));
  }, []);

  const handleAddCustomItem = useCallback(
    (item: { name: string; price: number; cost: number; quantity: number }) => {
      setCart((prev) => [
        ...prev,
        {
          id: uid('ci'),
          name: item.name,
          cost: item.cost,
          price: item.price,
          quantity: item.quantity,
          isCustom: true,
        },
      ]);
      playSuccessBeep();
    },
    []
  );

  const handleCompleteSale = useCallback(
    (discount: number, payment: PaymentBreakdown) => {
      if (!dbRef.current || cart.length === 0) return;
      const nowIso = new Date().toISOString();
      const totals = calculateCartTotals(
        cart,
        discount,
        dbRef.current.settings.taxRate,
        dbRef.current.settings.taxActive
      );
      const nextFolioNum = dbRef.current.sales.length + 1;
      const folio = `T-${String(nextFolioNum).padStart(4, '0')}`;

      const newSale: Sale = {
        id: uid('sale'),
        folio,
        createdAt: nowIso,
        items: cart.map((it) => ({
          productId: it.productId,
          name: it.name,
          barcode: it.barcode,
          cost: it.cost,
          price: it.price,
          quantity: it.quantity,
          isCustom: it.isCustom,
        })),
        subtotalBeforeDiscount: totals.subtotalBeforeDiscount,
        discount: totals.discount,
        total: totals.total,
        taxBase: totals.taxBase,
        taxAmount: totals.taxAmount,
        taxApplied: dbRef.current.settings.taxActive,
        taxRate: dbRef.current.settings.taxRate,
        payment,
        status: 'completed',
      };

      commitDb((prev) => {
        const newKardex: KardexMovement[] = [];
        const updatedProducts = prev.products.map((prod) => {
          const soldQty = cart
            .filter((c) => c.productId === prod.id)
            .reduce((acc, c) => acc + c.quantity, 0);
          if (soldQty <= 0) return prod;
          const nextStock = Math.max(0, prod.stock - soldQty);
          newKardex.push({
            id: uid('k'),
            productId: prod.id,
            productName: prod.name,
            type: 'sale',
            quantityDelta: -soldQty,
            previousStock: prod.stock,
            newStock: nextStock,
            unitCost: prod.cost,
            previousCost: prod.cost,
            newCost: prod.cost,
            note: `Venta ${folio}`,
            createdAt: nowIso,
          });
          return { ...prod, stock: nextStock, updatedAt: nowIso };
        });

        return {
          ...prev,
          products: updatedProducts,
          sales: [...prev.sales, newSale],
          kardex: [...prev.kardex, ...newKardex],
        };
      });

      setCart([]);
      setReceiptSale(newSale);
    },
    [cart, commitDb]
  );

  const handleCreateLayaway = useCallback(
    (data: {
      customerName: string;
      customerPhone: string;
      initialDeposit: number;
      method: 'Efectivo' | 'Transferencia' | 'Tarjeta';
    }) => {
      if (!dbRef.current || cart.length === 0) return;
      const nowIso = new Date().toISOString();
      const totals = calculateCartTotals(
        cart,
        0,
        dbRef.current.settings.taxRate,
        dbRef.current.settings.taxActive
      );
      const activeSession = dbRef.current.registerSessions.find(
        (ses) => ses.status === 'open'
      );
      const folio = `AP-${String(dbRef.current.layaways.length + 1).padStart(3, '0')}`;
      const paid = round2(data.initialDeposit);
      const balance = round2(totals.total - paid);

      const newLayaway: Layaway = {
        id: uid('lay'),
        folio,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        items: cart.map((c) => ({
          productId: c.productId,
          name: c.name,
          barcode: c.barcode,
          cost: c.cost,
          price: c.price,
          quantity: c.quantity,
          isCustom: c.isCustom,
        })),
        total: totals.total,
        paidAmount: paid,
        balance,
        status: balance <= 0 ? 'completed' : 'active',
        payments:
          paid > 0
            ? [
                {
                  id: uid('lp'),
                  amount: paid,
                  method: data.method,
                  createdAt: nowIso,
                  sessionId: activeSession?.id,
                },
              ]
            : [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      commitDb((prev) => {
        const newKardex: KardexMovement[] = [];
        const updatedProducts = prev.products.map((prod) => {
          const qty = cart
            .filter((c) => c.productId === prod.id)
            .reduce((acc, c) => acc + c.quantity, 0);
          if (qty <= 0) return prod;
          const nextStock = Math.max(0, prod.stock - qty);
          newKardex.push({
            id: uid('k'),
            productId: prod.id,
            productName: prod.name,
            type: 'sale',
            quantityDelta: -qty,
            previousStock: prod.stock,
            newStock: nextStock,
            unitCost: prod.cost,
            previousCost: prod.cost,
            newCost: prod.cost,
            note: `Apartado ${folio}`,
            createdAt: nowIso,
          });
          return { ...prod, stock: nextStock, updatedAt: nowIso };
        });

        return {
          ...prev,
          products: updatedProducts,
          kardex: [...prev.kardex, ...newKardex],
          layaways: [...prev.layaways, newLayaway],
        };
      });

      setCart([]);
      showToast(`Apartado ${folio} creado para ${data.customerName}`, 'info');
    },
    [cart, commitDb, showToast]
  );

  const handleSaveProduct = useCallback(
    (data: {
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
    }) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        if (data.id) {
          return {
            ...prev,
            products: prev.products.map((p) =>
              p.id === data.id
                ? {
                    ...p,
                    name: data.name,
                    barcode: data.barcode,
                    category: data.category,
                    cost: data.cost,
                    price: data.price,
                    minStock: data.minStock,
                    image: data.image,
                    isQuickAccess: data.isQuickAccess,
                    updatedAt: nowIso,
                  }
                : p
            ),
          };
        }

        const newId = uid('prod');
        const newProd: Product = {
          id: newId,
          name: data.name,
          barcode: data.barcode,
          category: data.category,
          cost: data.cost,
          price: data.price,
          stock: data.stock,
          minStock: data.minStock,
          image: data.image,
          isQuickAccess: data.isQuickAccess,
          updatedAt: nowIso,
        };
        const initKardex: KardexMovement = {
          id: uid('k'),
          productId: newId,
          productName: data.name,
          type: 'initial',
          quantityDelta: data.stock,
          previousStock: 0,
          newStock: data.stock,
          unitCost: data.cost,
          previousCost: data.cost,
          newCost: data.cost,
          note: 'Registro inicial',
          createdAt: nowIso,
        };
        return {
          ...prev,
          products: [newProd, ...prev.products],
          kardex: [...prev.kardex, initKardex],
        };
      });
      setProductFormOpen(false);
      setEditingProduct(null);
      setPrefilledBarcode(undefined);
      showToast(
        data.id ? 'Producto actualizado' : 'Producto registrado en inventario',
        'info'
      );
    },
    [commitDb, showToast]
  );

  const handleUpdateProductPhoto = useCallback(
    (productId: string, imageDataUrl: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, image: imageDataUrl, updatedAt: nowIso } : p
        ),
      }));
      setLightboxProduct((prev) =>
        prev && prev.id === productId ? { ...prev, image: imageDataUrl } : prev
      );
      showToast('Fotografía actualizada', 'info');
    },
    [commitDb, showToast]
  );

  const handleConfirmRestock = useCallback(
    (productId: string, addedQty: number, unitCost: number, note: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.products.find((p) => p.id === productId);
        if (!target) return prev;
        const newCPP = calculateCPP(target.stock, target.cost, addedQty, unitCost);
        const newStock = target.stock + addedQty;
        const movement: KardexMovement = {
          id: uid('k'),
          productId: target.id,
          productName: target.name,
          type: 'restock',
          quantityDelta: addedQty,
          previousStock: target.stock,
          newStock,
          unitCost,
          previousCost: target.cost,
          newCost: newCPP,
          note,
          createdAt: nowIso,
        };
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === productId
              ? { ...p, stock: newStock, cost: newCPP, updatedAt: nowIso }
              : p
          ),
          kardex: [...prev.kardex, movement],
        };
      });
      showToast('Inventario actualizado con Costo Promedio Ponderado', 'info');
    },
    [commitDb, showToast]
  );

  const handleVoidSale = useCallback(
    (saleId: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        const targetSale = prev.sales.find((sl) => sl.id === saleId);
        if (!targetSale || targetSale.status === 'voided') return prev;

        const returnKardex: KardexMovement[] = [];
        const restoredProducts = prev.products.map((prod) => {
          const soldQty = targetSale.items
            .filter((it) => it.productId === prod.id)
            .reduce((acc, it) => acc + it.quantity, 0);
          if (soldQty <= 0) return prod;
          const nextStock = prod.stock + soldQty;
          returnKardex.push({
            id: uid('k'),
            productId: prod.id,
            productName: prod.name,
            type: 'void_return',
            quantityDelta: soldQty,
            previousStock: prod.stock,
            newStock: nextStock,
            unitCost: prod.cost,
            previousCost: prod.cost,
            newCost: prod.cost,
            note: `Devolución / Anulación ${targetSale.folio}`,
            createdAt: nowIso,
          });
          return { ...prod, stock: nextStock, updatedAt: nowIso };
        });

        return {
          ...prev,
          products: restoredProducts,
          kardex: [...prev.kardex, ...returnKardex],
          sales: prev.sales.map((sl) =>
            sl.id === saleId
              ? { ...sl, status: 'voided', voidedAt: nowIso }
              : sl
          ),
        };
      });
      showToast('Venta anulada y stock reintegrado al inventario', 'info');
    },
    [commitDb, showToast]
  );

  const handleOpenRegister = useCallback(
    (initialFloat: number, notes: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        registerSessions: [
          ...prev.registerSessions,
          {
            id: uid('ses'),
            status: 'open',
            openedAt: nowIso,
            initialFloat,
            notes,
          },
        ],
      }));
      showToast('Turno de caja iniciado', 'info');
    },
    [commitDb, showToast]
  );

  const handleAddCashMovement = useCallback(
    (type: 'in' | 'out', amount: number, reason: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        const active = prev.registerSessions.find((s) => s.status === 'open');
        if (!active) return prev;
        return {
          ...prev,
          cashMovements: [
            ...prev.cashMovements,
            {
              id: uid('cm'),
              sessionId: active.id,
              type,
              amount,
              reason,
              createdAt: nowIso,
            },
          ],
        };
      });
      showToast('Movimiento de caja registrado', 'info');
    },
    [commitDb, showToast]
  );

  const handleCloseRegister = useCallback(
    (countedCash: number, notes: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        const active = prev.registerSessions.find((s) => s.status === 'open');
        if (!active) return prev;
        const rec = calculateExpectedCash(
          active,
          prev.sales,
          prev.cashMovements,
          prev.layaways
        );
        const discrepancy = round2(countedCash - rec.expectedCash);
        return {
          ...prev,
          registerSessions: prev.registerSessions.map((ses) =>
            ses.id === active.id
              ? {
                  ...ses,
                  status: 'closed',
                  closedAt: nowIso,
                  countedCash,
                  expectedCashAtClose: rec.expectedCash,
                  discrepancy,
                  notes: notes || ses.notes,
                }
              : ses
          ),
        };
      });
      showToast('Corte de caja guardado', 'info');
    },
    [commitDb, showToast]
  );

  const handleAddLayawayPayment = useCallback(
    (
      layawayId: string,
      amount: number,
      method: 'Efectivo' | 'Transferencia' | 'Tarjeta'
    ) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        const active = prev.registerSessions.find((s) => s.status === 'open');
        return {
          ...prev,
          layaways: prev.layaways.map((lay) => {
            if (lay.id !== layawayId) return lay;
            const nextPaid = round2(lay.paidAmount + amount);
            const nextBalance = Math.max(0, round2(lay.total - nextPaid));
            return {
              ...lay,
              paidAmount: nextPaid,
              balance: nextBalance,
              status: nextBalance <= 0.01 ? 'completed' : 'active',
              updatedAt: nowIso,
              payments: [
                ...lay.payments,
                {
                  id: uid('lp'),
                  amount,
                  method,
                  createdAt: nowIso,
                  sessionId: active?.id,
                },
              ],
            };
          }),
        };
      });
      showToast('Abono registrado correctamente', 'info');
    },
    [commitDb, showToast]
  );

  const handleCancelLayaway = useCallback(
    (layawayId: string) => {
      const nowIso = new Date().toISOString();
      commitDb((prev) => {
        const lay = prev.layaways.find((l) => l.id === layawayId);
        if (!lay || lay.status !== 'active') return prev;
        const returnKardex: KardexMovement[] = [];
        const updatedProducts = prev.products.map((prod) => {
          const qty = lay.items
            .filter((it) => it.productId === prod.id)
            .reduce((acc, it) => acc + it.quantity, 0);
          if (qty <= 0) return prod;
          const nextStock = prod.stock + qty;
          returnKardex.push({
            id: uid('k'),
            productId: prod.id,
            productName: prod.name,
            type: 'void_return',
            quantityDelta: qty,
            previousStock: prod.stock,
            newStock: nextStock,
            unitCost: prod.cost,
            previousCost: prod.cost,
            newCost: prod.cost,
            note: `Cancelación apartado ${lay.folio}`,
            createdAt: nowIso,
          });
          return { ...prod, stock: nextStock, updatedAt: nowIso };
        });

        return {
          ...prev,
          products: updatedProducts,
          kardex: [...prev.kardex, ...returnKardex],
          layaways: prev.layaways.map((l) =>
            l.id === layawayId
              ? { ...l, status: 'cancelled', updatedAt: nowIso }
              : l
          ),
        };
      });
      showToast('Apartado cancelado y stock reintegrado', 'info');
    },
    [commitDb, showToast]
  );

  const handleUpdateSettings = useCallback(
    (nextSettings: StoreSettings) => {
      commitDb((prev) => ({ ...prev, settings: nextSettings }));
      showToast('Configuración actualizada', 'info');
    },
    [commitDb, showToast]
  );

  const handleExportJson = useCallback(() => {
    if (!dbRef.current) return;
    const blob = new Blob([JSON.stringify(dbRef.current, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PuntoVentaPro_Respaldo_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo .json exportado', 'info');
  }, [showToast]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as AppDatabase;
        if (
          !parsed ||
          !Array.isArray(parsed.products) ||
          !Array.isArray(parsed.sales) ||
          !parsed.settings
        ) {
          showToast('El archivo .json no tiene un formato válido', 'error');
          return;
        }
        if (dbRef.current) {
          savePreventiveBackup(dbRef.current);
        }
        await saveDatabaseAtomic(parsed);
        setDb(parsed);
        setCart([]);
        showToast(
          'Respaldo importado (se guardó copia preventiva previa)',
          'info'
        );
      } catch {
        showToast('Error al leer el archivo .json', 'error');
      }
    },
    [showToast]
  );

  const activeSession = useMemo(
    () => db?.registerSessions.find((ses) => ses.status === 'open'),
    [db]
  );

  const cashSummaryText = useMemo(() => {
    if (!db) return 'Cargando...';
    if (!activeSession) return 'Turno cerrado';
    const rec = calculateExpectedCash(
      activeSession,
      db.sales,
      db.cashMovements,
      db.layaways
    );
    return `Esperado: ${formatCurrency(rec.expectedCash, db.settings.currencySymbol)}`;
  }, [db, activeSession]);

  const receivableText = useMemo(() => {
    if (!db) return '$0.00';
    const total = round2(
      db.layaways
        .filter((l) => l.status === 'active')
        .reduce((acc, l) => acc + l.balance, 0)
    );
    return formatCurrency(total, db.settings.currencySymbol);
  }, [db]);

  if (!db) {
    return (
      <div className="h-dvh w-full flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#64748B] dark:text-[#94A3B8] text-sm">
        Cargando base de datos local...
      </div>
    );
  }

  const desktopNavItems: {
    id: DesktopModule;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'pos',
      label: 'Caja POS',
      icon: <ShoppingCart size={18} strokeWidth={1.5} />,
    },
    {
      id: 'inventory',
      label: 'Inventario',
      icon: <Boxes size={18} strokeWidth={1.5} />,
    },
    {
      id: 'labels',
      label: 'Etiquetas CODE128',
      icon: <Tag size={18} strokeWidth={1.5} />,
    },
    {
      id: 'cash',
      label: 'Control de Caja',
      icon: <Calculator size={18} strokeWidth={1.5} />,
    },
    {
      id: 'summary',
      label: 'Resumen y Respaldo',
      icon: <BarChart3 size={18} strokeWidth={1.5} />,
    },
  ];

  const openPosCamera = () => {
    cameraCallbackRef.current = null;
    setCameraOpen(true);
  };

  return (
    <div className="h-[100vh] h-[100dvh] w-full overflow-x-hidden flex bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#0F172A] dark:text-[#F1F5F9]">
      <OfflineBanner />

      {/* DESKTOP WINDOWS 10 FIXED 220px SIDEBAR (>= lg) */}
      {isDesktop && (
        <aside
          aria-label="Navegación principal"
          className="no-print flex w-[220px] shrink-0 flex-col justify-between border-r border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827]"
        >
          <div className="p-4 space-y-5 min-w-0">
            <div className="min-w-0">
              <h1 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {db.settings.storeName}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                {activeSession ? 'Caja abierta' : 'Caja cerrada'}
              </p>
            </div>

            <nav className="space-y-1">
              {desktopNavItems.map((item) => {
                const active = desktopModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDesktopModule(item.id)}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-xs flex items-center gap-2.5 text-left whitespace-nowrap ${
                      active
                        ? 'bg-[#0EA5E9]/10 text-[#0EA5E9] dark:text-[#38BDF8] font-medium border border-[#0EA5E9]/30'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] border border-transparent'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'day' ? 'Cambiar a modo noche' : 'Cambiar a modo día'
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-between hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F19]"
            >
              <span>{theme === 'day' ? 'Modo Día' : 'Modo Noche'}</span>
              {theme === 'day' ? (
                <Moon size={15} strokeWidth={1.5} />
              ) : (
                <Sun size={15} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </aside>
      )}

      {/* MAIN RESPONSIVE VIEWPORT */}
      <main className="no-print flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* Desktop View Router (>= lg) */}
        {isDesktop ? (
          <div className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
            {desktopModule === 'pos' && (
              <PosWorkspace
                products={db.products}
                cart={cart}
                settings={db.settings}
                activeSession={activeSession}
                theme={theme}
                onToggleTheme={toggleTheme}
                onAddProduct={addProductToCart}
                onUpdateCartQty={handleUpdateCartQty}
                onRemoveCartItem={handleRemoveCartItem}
                onClearCart={() => setCart([])}
                onOpenCustomItem={() => setCustomItemOpen(true)}
                onOpenCameraScanner={openPosCamera}
                onOpenLightbox={(p) => setLightboxProduct(p)}
                onCompleteSale={handleCompleteSale}
                onCreateLayaway={handleCreateLayaway}
              />
            )}
            {desktopModule === 'inventory' && (
              <InventoryView
                products={db.products}
                currencySymbol={db.settings.currencySymbol}
                onNewProduct={() => {
                  setEditingProduct(null);
                  setPrefilledBarcode(undefined);
                  setProductFormOpen(true);
                }}
                onEditProduct={(p) => {
                  setEditingProduct(p);
                  setPrefilledBarcode(undefined);
                  setProductFormOpen(true);
                }}
                onOpenRestock={(p) =>
                  setRestockKardexState({ product: p, mode: 'restock' })
                }
                onOpenKardex={(p) =>
                  setRestockKardexState({ product: p, mode: 'kardex' })
                }
                onOpenLightbox={(p) => setLightboxProduct(p)}
              />
            )}
            {desktopModule === 'labels' && (
              <LabelsView
                products={db.products}
                currencySymbol={db.settings.currencySymbol}
              />
            )}
            {desktopModule === 'cash' && (
              <CashControlView
                sessions={db.registerSessions}
                sales={db.sales}
                cashMovements={db.cashMovements}
                layaways={db.layaways}
                currencySymbol={db.settings.currencySymbol}
                onOpenRegister={handleOpenRegister}
                onAddCashMovement={handleAddCashMovement}
                onCloseRegister={handleCloseRegister}
              />
            )}
            {desktopModule === 'summary' && (
              <SummaryAndBackupView
                db={db}
                focusSection="all"
                onVoidSale={handleVoidSale}
                onAddLayawayPayment={handleAddLayawayPayment}
                onCancelLayaway={handleCancelLayaway}
                onUpdateSettings={handleUpdateSettings}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onViewSaleReceipt={(sale) => setReceiptSale(sale)}
              />
            )}
          </div>
        ) : (
          /* Mobile Android View Router (< lg) */
          <div className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
            {mobileTab === 'pos' && (
              <PosWorkspace
                products={db.products}
                cart={cart}
                settings={db.settings}
                activeSession={activeSession}
                theme={theme}
                onToggleTheme={toggleTheme}
                onAddProduct={addProductToCart}
                onUpdateCartQty={handleUpdateCartQty}
                onRemoveCartItem={handleRemoveCartItem}
                onClearCart={() => setCart([])}
                onOpenCustomItem={() => setCustomItemOpen(true)}
                onOpenCameraScanner={openPosCamera}
                onOpenLightbox={(p) => setLightboxProduct(p)}
                onCompleteSale={handleCompleteSale}
                onCreateLayaway={handleCreateLayaway}
              />
            )}
            {mobileTab === 'inventory' && (
              <InventoryView
                products={db.products}
                currencySymbol={db.settings.currencySymbol}
                onNewProduct={() => {
                  setEditingProduct(null);
                  setPrefilledBarcode(undefined);
                  setProductFormOpen(true);
                }}
                onEditProduct={(p) => {
                  setEditingProduct(p);
                  setPrefilledBarcode(undefined);
                  setProductFormOpen(true);
                }}
                onOpenRestock={(p) =>
                  setRestockKardexState({ product: p, mode: 'restock' })
                }
                onOpenKardex={(p) =>
                  setRestockKardexState({ product: p, mode: 'kardex' })
                }
                onOpenLightbox={(p) => setLightboxProduct(p)}
              />
            )}
            {mobileTab === 'centro' && (
              <MobileCentroContainer
                subView={centroSubView}
                onSelectSubView={setCentroSubView}
                cashSummaryText={cashSummaryText}
                productCount={db.products.length}
                salesCount={db.sales.length}
                receivableText={receivableText}
              >
                {centroSubView === 'cash' && (
                  <CashControlView
                    sessions={db.registerSessions}
                    sales={db.sales}
                    cashMovements={db.cashMovements}
                    layaways={db.layaways}
                    currencySymbol={db.settings.currencySymbol}
                    onOpenRegister={handleOpenRegister}
                    onAddCashMovement={handleAddCashMovement}
                    onCloseRegister={handleCloseRegister}
                  />
                )}
                {centroSubView === 'labels' && (
                  <LabelsView
                    products={db.products}
                    currencySymbol={db.settings.currencySymbol}
                  />
                )}
                {centroSubView === 'history' && (
                  <SummaryAndBackupView
                    db={db}
                    focusSection="history"
                    onVoidSale={handleVoidSale}
                    onAddLayawayPayment={handleAddLayawayPayment}
                    onCancelLayaway={handleCancelLayaway}
                    onUpdateSettings={handleUpdateSettings}
                    onExportJson={handleExportJson}
                    onImportJson={handleImportJson}
                    onViewSaleReceipt={(sale) => setReceiptSale(sale)}
                  />
                )}
                {centroSubView === 'finance' && (
                  <SummaryAndBackupView
                    db={db}
                    focusSection="finance"
                    onVoidSale={handleVoidSale}
                    onAddLayawayPayment={handleAddLayawayPayment}
                    onCancelLayaway={handleCancelLayaway}
                    onUpdateSettings={handleUpdateSettings}
                    onExportJson={handleExportJson}
                    onImportJson={handleImportJson}
                    onViewSaleReceipt={(sale) => setReceiptSale(sale)}
                  />
                )}
              </MobileCentroContainer>
            )}
          </div>
        )}
      </main>

      {/* Mobile Floating Capsule Dock & Sky-Blue Squircle Camera FAB */}
      {!isDesktop && (
        <MobileBottomDock
          activeTab={mobileTab}
          onSelectTab={(tab) => {
            setMobileTab(tab);
            if (tab === 'centro') setCentroSubView('grid');
          }}
          onOpenCameraScanner={openPosCamera}
        />
      )}

      {/* Toast / Unknown Barcode Instant Register Prompt */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed top-4 right-4 left-4 lg:left-auto lg:w-96 z-50 rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
            toast.tone === 'error'
              ? 'border-[#F43F5E]/40 bg-[#FFFFFF] dark:bg-[#111827] text-[#F43F5E] dark:text-[#FB7185]'
              : 'border-[#0EA5E9]/40 bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9]'
          }`}
        >
          <span className="text-xs min-w-0 truncate">{toast.message}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {toast.unknownBarcode && (
              <button
                type="button"
                onClick={() => {
                  const code = toast.unknownBarcode;
                  setToast(null);
                  setEditingProduct(null);
                  setPrefilledBarcode(code);
                  setProductFormOpen(true);
                }}
                className="min-h-[32px] px-2.5 rounded-lg bg-[#0EA5E9] text-white text-xs font-medium flex items-center gap-1"
              >
                <Plus size={13} strokeWidth={1.5} />
                Registrar
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Cerrar aviso"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#64748B]"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <ProductLightboxModal
        product={lightboxProduct}
        currencySymbol={db.settings.currencySymbol}
        onClose={() => setLightboxProduct(null)}
        onAddToCart={addProductToCart}
        onUpdatePhoto={handleUpdateProductPhoto}
      />

      <CameraScannerModal
        isOpen={cameraOpen}
        onClose={() => {
          setCameraOpen(false);
          cameraCallbackRef.current = null;
        }}
        onDetected={(code) => {
          if (cameraCallbackRef.current) {
            cameraCallbackRef.current(code);
            cameraCallbackRef.current = null;
            setCameraOpen(false);
          } else {
            handleBarcodeLookupAndAdd(code);
          }
        }}
      />

      <ProductFormModal
        isOpen={productFormOpen}
        editingProduct={editingProduct}
        prefilledBarcode={prefilledBarcode}
        existingBarcodes={db.products.map((p) => p.barcode)}
        desiredMargin={db.settings.desiredMargin}
        currencySymbol={db.settings.currencySymbol}
        onClose={() => {
          setProductFormOpen(false);
          setEditingProduct(null);
          setPrefilledBarcode(undefined);
        }}
        onSave={handleSaveProduct}
        onOpenBarcodeCamera={(cb) => {
          cameraCallbackRef.current = cb;
          setCameraOpen(true);
        }}
        onOpenLightbox={(p) => setLightboxProduct(p)}
      />

      <RestockAndKardexModal
        product={restockKardexState?.product || null}
        mode={restockKardexState?.mode || 'restock'}
        kardexEntries={db.kardex}
        currencySymbol={db.settings.currencySymbol}
        onClose={() => setRestockKardexState(null)}
        onConfirmRestock={handleConfirmRestock}
      />

      <CustomItemModal
        isOpen={customItemOpen}
        currencySymbol={db.settings.currencySymbol}
        onClose={() => setCustomItemOpen(false)}
        onAdd={handleAddCustomItem}
      />

      <CheckoutReceiptModal
        sale={receiptSale}
        settings={db.settings}
        onClose={() => setReceiptSale(null)}
      />
    </div>
  );
}
