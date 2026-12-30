import { LIMITS } from '../data/defaultSocials';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

function encodeCanvasUnderLimit(
  canvas: HTMLCanvasElement,
  maxChars: number,
  preferPng = false
): string {
  const candidates: Array<{ mime: string; quality?: number }> = preferPng
    ? [
        { mime: 'image/webp', quality: 0.9 },
        { mime: 'image/webp', quality: 0.78 },
        { mime: 'image/jpeg', quality: 0.85 },
        { mime: 'image/jpeg', quality: 0.72 },
        { mime: 'image/jpeg', quality: 0.58 },
        { mime: 'image/png' },
      ]
    : [
        { mime: 'image/webp', quality: 0.84 },
        { mime: 'image/webp', quality: 0.7 },
        { mime: 'image/jpeg', quality: 0.82 },
        { mime: 'image/jpeg', quality: 0.68 },
        { mime: 'image/jpeg', quality: 0.52 },
        { mime: 'image/jpeg', quality: 0.42 },
      ];

  for (const { mime, quality } of candidates) {
    const encoded = canvas.toDataURL(mime, quality);
    if (encoded.length <= maxChars && encoded.startsWith('data:image/')) {
      return encoded;
    }
  }

  throw new Error('Image is too large after compression. Try a smaller image or paste an HTTPS URL.');
}

async function compressProportional(
  file: File,
  maxDims: number[],
  maxChars: number,
  preferPng = false,
  fillBg?: string
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP image.');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  for (const maxDim of maxDims) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not available in this browser.');
    if (fillBg) {
      ctx.fillStyle = fillBg;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    try {
      return encodeCanvasUnderLimit(canvas, maxChars, preferPng);
    } catch {
      // Try next smaller size
    }
  }

  throw new Error('Image is too large. Please choose a smaller file or paste an image URL.');
}

export async function compressAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP image.');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = (img.height - side) / 2;

  for (const targetSize of [256, 192, 160]) {
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not available in this browser.');
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
    try {
      return encodeCanvasUnderLimit(canvas, LIMITS.PHOTO_URL_MAX, false);
    } catch {
      // Try next smaller size
    }
  }

  throw new Error('Profile picture is too large. Please try another image or paste an image URL.');
}

export async function compressQrImageFile(file: File): Promise<string> {
  return compressProportional(file, [520, 420, 320], LIMITS.QR_IMAGE_URL_MAX, true, '#FFFFFF');
}

export async function compressBannerFile(file: File): Promise<string> {
  return compressProportional(file, [1200, 960, 760, 640], LIMITS.BANNER_URL_MAX, false, '#111114');
}

export async function compressBackgroundFile(file: File): Promise<string> {
  return compressProportional(file, [1280, 1024, 840, 680], LIMITS.BG_IMAGE_URL_MAX, false, '#09090B');
}

export async function compressBlockImageFile(file: File): Promise<string> {
  return compressProportional(file, [1080, 860, 720, 560], LIMITS.BLOCK_IMAGE_URL_MAX, false, '#111114');
}
