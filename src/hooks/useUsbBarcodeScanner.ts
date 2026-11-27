import { useEffect, useRef } from 'react';

const IGNORED_MODIFIERS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'NumLock',
  'ScrollLock',
  'Tab',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

interface UseUsbBarcodeScannerOptions {
  enabled: boolean;
  isModalFormOpen: boolean;
  onScan: (code: string) => void;
}

/**
 * Global USB HID barcode scanner listener:
 * - Detects rapid keystroke bursts (< 50ms between chars) ending in 'Enter'
 * - Requires >= 3 characters
 * - Ignores modifier keys (Shift, Control, Alt, Meta, CapsLock) so codes like 'INT-48291' stay intact
 * - Pauses capture when typing inside edit forms (except inputs with data-barcode-input="true")
 */
export function useUsbBarcodeScanner({
  enabled,
  isModalFormOpen,
  onScan,
}: UseUsbBarcodeScannerOptions) {
  const bufferRef = useRef('');
  const lastKeyTimeRef = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (IGNORED_MODIFIERS.has(e.key)) {
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      const isBarcodeInput = active?.dataset?.barcodeInput === 'true';
      const isTextInput =
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable);

      // Pause global capture inside forms unless user is inside a dedicated barcode field
      if (isModalFormOpen && !isBarcodeInput) {
        return;
      }
      if (isTextInput && !isBarcodeInput && active?.dataset?.posSearch !== 'true') {
        return;
      }

      const now = performance.now();
      const delta = now - lastKeyTimeRef.current;

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim();
        bufferRef.current = '';
        lastKeyTimeRef.current = 0;
        if (code.length >= 3 && delta <= 120) {
          e.preventDefault();
          onScanRef.current(code);
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (delta > 50) {
          bufferRef.current = e.key;
        } else {
          bufferRef.current += e.key;
        }
        lastKeyTimeRef.current = now;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, isModalFormOpen]);
}
