import { formatDisplayUrl } from '../data/defaultSocials';

interface DownloadQrCardOptions {
  svgElement: SVGSVGElement | null;
  qrImageUrl?: string;
  brandName: string;
  title: string;
  subtitle: string;
  url: string;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadBitmap(
  src: string,
  crossOrigin?: 'anonymous' | 'use-credentials'
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load QR image'));
    img.src = src;
  });
}

export async function downloadQrCardPng({
  svgElement,
  qrImageUrl,
  brandName,
  title,
  subtitle,
  url,
}: DownloadQrCardOptions): Promise<void> {
  if (!svgElement && !qrImageUrl) return;

  let blobUrl: string | null = null;

  try {
    let img: HTMLImageElement;

    if (qrImageUrl) {
      try {
        img = await loadBitmap(
          qrImageUrl,
          qrImageUrl.startsWith('data:') ? undefined : 'anonymous'
        );
      } catch {
        // Fallback: open original image in a new tab if cross-origin canvas export is blocked
        const link = document.createElement('a');
        link.href = qrImageUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }
    } else if (svgElement) {
      const serializer = new XMLSerializer();
      const cloned = svgElement.cloneNode(true) as SVGSVGElement;
      cloned.setAttribute('width', '640');
      cloned.setAttribute('height', '640');
      const svgString = serializer.serializeToString(cloned);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      blobUrl = URL.createObjectURL(svgBlob);
      img = await loadBitmap(blobUrl);
    } else {
      return;
    }

    const width = 900;
    const height = 1120;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#111114';
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 2;
    roundRect(ctx, 48, 48, width - 96, height - 96, 40);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(brandName, width / 2, 132);

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 54px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.fillText(title, width / 2, 200);

    const plateSize = 620;
    const plateX = (width - plateSize) / 2;
    const plateY = 250;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, plateX, plateY, plateSize, plateSize, 32);
    ctx.fill();

    const qrInset = 44;
    const innerSize = plateSize - qrInset * 2;
    const aspect = img.width / Math.max(1, img.height);
    let drawW = innerSize;
    let drawH = innerSize;
    if (aspect > 1) {
      drawH = innerSize / aspect;
    } else {
      drawW = innerSize * aspect;
    }
    const drawX = plateX + qrInset + (innerSize - drawW) / 2;
    const drawY = plateY + qrInset + (innerSize - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, width / 2, 946);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const displayUrl = formatDisplayUrl(url);
    const trimmed = displayUrl.length > 48 ? `${displayUrl.slice(0, 45)}...` : displayUrl;
    ctx.fillText(trimmed, width / 2, 996);

    const safeSlug = `${brandName}-${title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const pngUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    anchor.href = pngUrl;
    anchor.download = `${safeSlug || 'konek'}-qr.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
    }
  }
}
