import type { AppDatabase, ThemeMode } from '../types/pos';

const DB_NAME = 'RetailPOS_ProDB';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const RECORD_KEY = 'primary';
const LS_MIRROR_KEY = 'RetailPOS_ProDB_mirror';
const LS_PRE_IMPORT_BACKUP_KEY = 'RetailPOS_ProDB_pre_import_backup';
const LS_THEME_KEY = 'RetailPOS_ProDB_theme';

export function createSeedDatabase(): AppDatabase {
  const now = new Date();
  const earlierToday = new Date(now.getTime() - 1000 * 60 * 95).toISOString();
  const openTime = new Date(now.getTime() - 1000 * 60 * 180).toISOString();
  const nowIso = now.toISOString();

  return {
    version: 1,
    updatedAt: nowIso,
    settings: {
      storeName: 'Mercado Central',
      currencySymbol: '$',
      taxActive: true,
      taxRate: 16,
      desiredMargin: 35,
      receiptFooter: 'Gracias por su compra. Conserve su ticket para cambios.',
      whatsappCountryCode: '52',
    },
    products: [
      {
        id: 'prod-coffee',
        name: 'Café Molido Artesanal 340g',
        barcode: '7501020304011',
        category: 'Abarrotes',
        cost: 115.0,
        price: 185.0,
        stock: 24,
        minStock: 6,
        image: '/src/assets/images/product_coffee_bag_1795235418054.jpg',
        isQuickAccess: true,
        updatedAt: nowIso,
      },
      {
        id: 'prod-thermos',
        name: 'Termo Térmico Acero 750ml',
        barcode: 'INT-48291',
        category: 'Hogar',
        cost: 210.0,
        price: 360.0,
        stock: 14,
        minStock: 4,
        image: '/src/assets/images/product_thermos_bottle_1795235417363.jpg',
        isQuickAccess: true,
        updatedAt: nowIso,
      },
      {
        id: 'prod-notebook',
        name: 'Cuaderno Lino Tapa Dura A5',
        barcode: '7509988776612',
        category: 'Papelería',
        cost: 78.0,
        price: 145.0,
        stock: 19,
        minStock: 5,
        image: '/src/assets/images/product_notebook_minimal_1795235417438.jpg',
        isQuickAccess: true,
        updatedAt: nowIso,
      },
      {
        id: 'prod-olive',
        name: 'Aceite de Oliva Extra Virgen 500ml',
        barcode: '8001122334455',
        category: 'Despensa',
        cost: 165.0,
        price: 275.0,
        stock: 4,
        minStock: 5,
        image: '/src/assets/images/product_olive_oil_1795235417454.jpg',
        isQuickAccess: true,
        updatedAt: nowIso,
      },
      {
        id: 'prod-tea',
        name: 'Té Verde Matcha Orgánico 100g',
        barcode: 'INT-73104',
        category: 'Abarrotes',
        cost: 92.0,
        price: 160.0,
        stock: 11,
        minStock: 4,
        isQuickAccess: false,
        updatedAt: nowIso,
      },
      {
        id: 'prod-tote',
        name: 'Bolsa Reutilizable Lona Gruesa',
        barcode: 'INT-19402',
        category: 'Hogar',
        cost: 42.0,
        price: 85.0,
        stock: 3,
        minStock: 6,
        isQuickAccess: false,
        updatedAt: nowIso,
      },
    ],
    registerSessions: [
      {
        id: 'ses-initial',
        status: 'open',
        openedAt: openTime,
        initialFloat: 1000.0,
        notes: 'Apertura inicial de turno',
      },
    ],
    cashMovements: [
      {
        id: 'cm-1',
        sessionId: 'ses-initial',
        type: 'out',
        amount: 45.0,
        reason: 'Compra de rollos térmicos',
        createdAt: earlierToday,
      },
    ],
    sales: [
      {
        id: 'sale-seed-1',
        folio: 'T-0001',
        createdAt: earlierToday,
        items: [
          {
            productId: 'prod-coffee',
            name: 'Café Molido Artesanal 340g',
            barcode: '7501020304011',
            cost: 115.0,
            price: 185.0,
            quantity: 2,
          },
          {
            productId: 'prod-notebook',
            name: 'Cuaderno Lino Tapa Dura A5',
            barcode: '7509988776612',
            cost: 78.0,
            price: 145.0,
            quantity: 1,
          },
        ],
        subtotalBeforeDiscount: 515.0,
        discount: 0,
        total: 515.0,
        taxBase: 443.97,
        taxAmount: 71.03,
        taxApplied: true,
        taxRate: 16,
        payment: {
          method: 'Efectivo',
          cashAmount: 515.0,
          transferAmount: 0,
          cardAmount: 0,
          receivedAmount: 600.0,
          changeAmount: 85.0,
        },
        status: 'completed',
      },
    ],
    kardex: [
      {
        id: 'k-seed-1',
        productId: 'prod-coffee',
        productName: 'Café Molido Artesanal 340g',
        type: 'initial',
        quantityDelta: 26,
        previousStock: 0,
        newStock: 26,
        unitCost: 115.0,
        previousCost: 115.0,
        newCost: 115.0,
        note: 'Inventario inicial',
        createdAt: openTime,
      },
      {
        id: 'k-seed-2',
        productId: 'prod-coffee',
        productName: 'Café Molido Artesanal 340g',
        type: 'sale',
        quantityDelta: -2,
        previousStock: 26,
        newStock: 24,
        unitCost: 115.0,
        previousCost: 115.0,
        newCost: 115.0,
        note: 'Venta T-0001',
        createdAt: earlierToday,
      },
    ],
    layaways: [
      {
        id: 'lay-seed-1',
        folio: 'AP-001',
        customerName: 'Sofía Mendoza',
        customerPhone: '5512345678',
        items: [
          {
            productId: 'prod-thermos',
            name: 'Termo Térmico Acero 750ml',
            barcode: 'INT-48291',
            cost: 210.0,
            price: 360.0,
            quantity: 1,
          },
        ],
        total: 360.0,
        paidAmount: 150.0,
        balance: 210.0,
        status: 'active',
        payments: [
          {
            id: 'lp-1',
            amount: 150.0,
            method: 'Efectivo',
            createdAt: earlierToday,
            sessionId: 'ses-initial',
          },
        ],
        createdAt: earlierToday,
        updatedAt: earlierToday,
      },
    ],
  };
}

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function loadDatabase(): Promise<AppDatabase> {
  try {
    const db = await openIndexedDB();
    const record = await new Promise<AppDatabase | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as AppDatabase | undefined);
      req.onerror = () => reject(req.error);
    });
    if (record && Array.isArray(record.products)) {
      // Sync localStorage mirror
      try {
        localStorage.setItem(LS_MIRROR_KEY, JSON.stringify(record));
      } catch {
        // Ignore quota warnings
      }
      return record;
    }
  } catch {
    // Fallback to localStorage mirror
  }

  try {
    const raw = localStorage.getItem(LS_MIRROR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDatabase;
      if (parsed && Array.isArray(parsed.products)) {
        await saveDatabaseAtomic(parsed);
        return parsed;
      }
    }
  } catch {
    // Corrupted mirror fallback
  }

  const seed = createSeedDatabase();
  await saveDatabaseAtomic(seed);
  return seed;
}

export async function saveDatabaseAtomic(dbState: AppDatabase): Promise<void> {
  const payload: AppDatabase = {
    ...dbState,
    updatedAt: new Date().toISOString(),
  };

  // Synchronous mirror to localStorage first (survives abrupt beforeunload)
  try {
    localStorage.setItem(LS_MIRROR_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }

  // Atomic IndexedDB write
  try {
    const db = await openIndexedDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(payload, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable in private contexts; localStorage mirror remains active
  }
}

export function savePreventiveBackup(currentDb: AppDatabase): void {
  try {
    localStorage.setItem(
      LS_PRE_IMPORT_BACKUP_KEY,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        data: currentDb,
      })
    );
  } catch {
    // Ignore quota limits
  }
}

export function loadThemePreference(): ThemeMode {
  try {
    const val = localStorage.getItem(LS_THEME_KEY);
    return val === 'night' ? 'night' : 'day';
  } catch {
    return 'day';
  }
}

export function saveThemePreference(mode: ThemeMode): void {
  try {
    localStorage.setItem(LS_THEME_KEY, mode);
  } catch {
    // Ignore
  }
}
