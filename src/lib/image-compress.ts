import { IMAGE_MAX_WIDTH, IMAGE_TARGET_MAX_BYTES } from '@/lib/constants';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const QUALITY_STEPS = [0.85, 0.78, 0.7, 0.62, 0.54, 0.45];

export interface CompressedImageResult {
  file: File;
  blob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
  originalSizeBytes: number;
  mimeType: string;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadImageSource(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image file.'));
      el.src = objectUrl;
    });

    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function compressImageToWebP(
  file: File,
  options?: { maxWidth?: number; targetMaxBytes?: number }
): Promise<CompressedImageResult> {
  if (typeof document === 'undefined') {
    throw new Error('Image compression can only run in the browser.');
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }

  const maxWidth = options?.maxWidth ?? IMAGE_MAX_WIDTH;
  const targetMaxBytes = options?.targetMaxBytes ?? IMAGE_TARGET_MAX_BYTES;

  const source = await loadImageSource(file);

  try {
    let targetWidth = Math.min(source.width, maxWidth);
    let targetHeight = Math.max(
      1,
      Math.round((source.height / source.width) * targetWidth)
    );

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    source.draw(ctx, targetWidth, targetHeight);

    const probeWebP = await canvasToBlob(canvas, 'image/webp', 0.85);
    const mimeType =
      probeWebP && probeWebP.type === 'image/webp'
        ? 'image/webp'
        : 'image/jpeg';

    let bestBlob: Blob | null =
      mimeType === 'image/webp' ? probeWebP : null;

    if (!bestBlob) {
      bestBlob = await canvasToBlob(canvas, mimeType, QUALITY_STEPS[0]);
    }

    if (bestBlob && bestBlob.size > targetMaxBytes) {
      for (const quality of QUALITY_STEPS.slice(1)) {
        const candidate = await canvasToBlob(canvas, mimeType, quality);
        if (!candidate) continue;
        bestBlob = candidate;
        if (candidate.size <= targetMaxBytes) {
          break;
        }
      }
    }

    // Gentle dimension fallback if still over budget after min quality.
    let shrinkPass = 0;
    while (
      bestBlob &&
      bestBlob.size > targetMaxBytes &&
      targetWidth > 480 &&
      shrinkPass < 2
    ) {
      shrinkPass += 1;
      targetWidth = Math.max(480, Math.round(targetWidth * 0.82));
      targetHeight = Math.max(
        1,
        Math.round((source.height / source.width) * targetWidth)
      );
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      source.draw(ctx, targetWidth, targetHeight);

      const candidate = await canvasToBlob(canvas, mimeType, 0.5);
      if (candidate) {
        bestBlob = candidate;
      } else {
        break;
      }
    }

    if (!bestBlob) {
      throw new Error('Failed to encode compressed image.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '').trim() || 'dish-image';
    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
    const compressedFile = new File([bestBlob], `${baseName}.${ext}`, {
      type: mimeType,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      blob: bestBlob,
      width: targetWidth,
      height: targetHeight,
      sizeBytes: bestBlob.size,
      originalSizeBytes: file.size,
      mimeType,
    };
  } finally {
    source.cleanup();
  }
}
