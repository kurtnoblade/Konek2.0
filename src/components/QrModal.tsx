import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, QrCode, X } from 'lucide-react';
import { formatDisplayUrl } from '../data/defaultSocials';
import type { QrPreviewTarget } from '../types/social';
import { downloadQrCardPng } from '../utils/qrDownload';
import { PlatformIcon } from './PlatformIcon';
import { QrDisplay } from './QrDisplay';

interface QrModalProps {
  brandName: string;
  target: QrPreviewTarget | null;
  onClose: () => void;
}

export function QrModal({ brandName, target, onClose }: QrModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!target) return;
    setCopied(false);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [target, onClose]);

  if (!target) return null;

  const displayUrl = formatDisplayUrl(target.url);

  async function handleCopy() {
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target.url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = target.url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function handleDownload() {
    if (!target || downloading) return;
    const svgEl = qrContainerRef.current?.querySelector('svg') ?? null;
    if (!svgEl && !target.qrImageUrl) return;
    setDownloading(true);
    try {
      await downloadQrCardPng({
        svgElement: svgEl,
        qrImageUrl: target.qrImageUrl,
        brandName,
        title: target.title,
        subtitle: target.subtitle,
        url: target.url,
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#111114] p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#18181B] text-[#F4F4F5]">
              {target.platform ? (
                <PlatformIcon platform={target.platform} className="h-5 w-5" />
              ) : (
                <QrCode className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="qr-modal-title"
                className="truncate font-display text-xl font-semibold tracking-tight text-[#F4F4F5]"
              >
                {target.title}
              </h2>
              <p className="truncate text-sm text-[#A1A1AA]">{target.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR preview"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="mb-5 flex items-center justify-center rounded-2xl p-6"
          style={{ backgroundColor: target.qrBgColor || '#FFFFFF' }}
        >
          <div ref={qrContainerRef}>
            <QrDisplay
              value={target.qrValue}
              imageUrl={target.qrImageUrl}
              size={256}
              alt={`${target.title} QR code`}
              fgColor={target.qrFgColor}
              bgColor={target.qrBgColor}
            />
          </div>
        </div>

        <p className="mb-5 truncate text-center text-sm text-[#A1A1AA]">
          {displayUrl}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={target.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#F4F4F5] px-4 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <span>Open link</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
              copied
                ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FBBF24]'
                : 'border-white/[0.12] text-[#E4E4E7] hover:border-white/[0.24] hover:text-white'
            }`}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            aria-label="Download QR card as PNG"
            className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] px-4 text-sm font-medium text-[#E4E4E7] transition-colors hover:border-white/[0.24] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <Download className="h-4 w-4" />
            <span>Save PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
