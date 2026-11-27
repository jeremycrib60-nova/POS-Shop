let audioCtxSingleton: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtxSingleton) {
    audioCtxSingleton = new Ctx();
  }
  if (audioCtxSingleton.state === 'suspended') {
    audioCtxSingleton.resume().catch(() => {});
  }
  return audioCtxSingleton;
}

/**
 * Clean high-pitched confirmation beep (880Hz, 80ms) on product scan/add.
 */
export function playSuccessBeep(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.085);
  } catch {
    // Ignore audio context block before user gesture
  }
}

/**
 * Double low-pitched alert tone (220Hz) when barcode is not found.
 */
export function playErrorDoubleTone(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const playPulse = (offsetSec: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime + offsetSec);
      gain.gain.setValueAtTime(0.11, ctx.currentTime + offsetSec);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + offsetSec + 0.1
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offsetSec);
      osc.stop(ctx.currentTime + offsetSec + 0.11);
    };
    playPulse(0);
    playPulse(0.14);
  } catch {
    // Ignore audio context block before user gesture
  }
}

/**
 * Processes any uploaded or captured photo via HTML5 Canvas:
 * Centered square crop + resize to 480x480px JPEG at quality 0.78 (~30-40KB).
 */
export function processProductImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido.'));
      img.onload = () => {
        const size = 480;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D no disponible.'));
          return;
        }
        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = Math.floor((img.naturalWidth - minSide) / 2);
        const sy = Math.floor((img.naturalHeight - minSide) / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
