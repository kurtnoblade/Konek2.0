import { useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, Maximize2, Pencil } from 'lucide-react';
import { formatDisplayUrl, resolveQrPayload } from '../data/defaultSocials';
import type { QrPreviewTarget, SocialLinkItem } from '../types/social';
import { downloadQrCardPng } from '../utils/qrDownload';
import { PlatformIcon } from './PlatformIcon';
import { QrDisplay } from './QrDisplay';

interface SocialCardProps {
  brandName: string;
  item: SocialLinkItem;
  readOnly?: boolean;
  onExpand: (target: QrPreviewTarget) => void;
  onEdit?: (item: SocialLinkItem) => void;
}

export function SocialCard({
  brandName,
  item,
  readOnly = false,
  onExpand,
  onEdit,
}: SocialCardProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const displayUrl = formatDisplayUrl(item.url);
  const qrPayload = resolveQrPayload(item);
  const customImageUrl =
    item.qrMode === 'custom_image' && item.qrImageUrl ? item.qrImageUrl : undefined;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(item.url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = item.url;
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
    if (downloading) return;
    const svgEl = qrContainerRef.current?.querySelector('svg') ?? null;
    if (!svgEl && !customImageUrl) return;
    setDownloading(true);
    try {
      await downloadQrCardPng({
        svgElement: svgEl,
        qrImageUrl: customImageUrl,
        brandName,
        title: item.label,
        subtitle: item.handle || displayUrl,
        url: item.url,
      });
    } finally {
      setDownloading(false);
    }
  }

  function handleExpand() {
    onExpand({
      title: item.label,
      subtitle: item.handle || displayUrl,
      url: item.url,
      qrValue: qrPayload,
      qrImageUrl: customImageUrl,
      platform: item.platform,
    });
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-white/[0.08] bg-[#111114] p-5 transition-colors duration-200 hover:border-white/[0.18]">
      {/* Header row */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-[#F4F4F5] transition-colors duration-200 group-hover:border-white/[0.16]">
            <PlatformIcon platform={item.platform} className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-[17px] font-semibold leading-tight tracking-tight text-[#F4F4F5]">
              {item.label}
            </h2>
            <p className="truncate text-[13px] leading-snug text-[#A1A1AA]">
              {item.handle || displayUrl}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!readOnly && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(item)}
              aria-label={`Edit ${item.label} link and QR code`}
              title="Edit link & QR"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors duration-150 hover:bg-white/[0.06] hover:text-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleExpand}
            aria-label={`Enlarge ${item.label} QR code`}
            title="Enlarge QR code"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors duration-150 hover:bg-white/[0.06] hover:text-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Crisp high-contrast scannable QR plate */}
      <button
        type="button"
        onClick={handleExpand}
        aria-label={`Open large QR code for ${item.label}`}
        className="mb-5 flex w-full items-center justify-center rounded-xl bg-white p-5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.015] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111114]"
      >
        <div ref={qrContainerRef} className="flex items-center justify-center">
          <QrDisplay
            value={qrPayload}
            imageUrl={customImageUrl}
            size={180}
            alt={`${item.label} QR code`}
          />
        </div>
      </button>

      {/* Direct URL line */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block min-w-0 truncate text-[13px] text-[#A1A1AA] underline-offset-4 transition-colors duration-150 hover:text-[#F4F4F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
        >
          {displayUrl}
        </a>
        {item.qrMode !== 'auto' && (
          <span className="shrink-0 text-[11px] text-[#71717A]">
            {item.qrMode === 'custom_image' ? 'Custom QR' : 'Custom code'}
          </span>
        )}
      </div>

      {/* Action bar */}
      <div className="mt-auto flex items-center gap-2 pt-1">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F4F4F5] px-4 text-[13px] font-semibold text-[#09090B] transition-colors duration-150 hover:bg-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111114]"
        >
          <span>Open link</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${item.label} link`}
          title={copied ? 'Copied link' : 'Copy link'}
          className={`inline-flex h-10 min-w-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
            copied
              ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FBBF24]'
              : 'border-white/[0.1] bg-transparent text-[#D4D4D8] hover:border-white/[0.22] hover:text-white'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span className="sr-only sm:not-sr-only">Copied</span>
            </>
          ) : (
            <Copy className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          aria-label={`Download ${item.label} QR code as PNG`}
          title="Download QR PNG"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-transparent text-[#D4D4D8] transition-colors duration-150 hover:border-white/[0.22] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
