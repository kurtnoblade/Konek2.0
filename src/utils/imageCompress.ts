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
      ];

  for (const { mime, quality } of candidates) {
    const encoded = canvas.toDataURL(mime, quality);
    if (encoded.length <= maxChars && encoded.startsWith('data:image/')) {
      return encoded;
    }
  }

  throw new Error('Image is too large after compression. Try a smaller image or paste an HTTPS URL.');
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

  const sizes = [256, 192, 160];
  for (const targetSize of sizes) {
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
      // Try a smaller resolution
    }
  }

  throw new Error('Profile picture is too large. Please try another image or paste an image URL.');
}

export async function compressQrImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP QR code image.');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  const maxDims = [520, 420, 320];
  for (const maxDim of maxDims) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not available in this browser.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    try {
      return encodeCanvasUnderLimit(canvas, LIMITS.QR_IMAGE_URL_MAX, true);
    } catch {
      // Try a smaller resolution
    }
  }

  throw new Error('QR image is too large. Please try a cleaner image or paste an image URL.');
}
