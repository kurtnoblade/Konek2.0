import { useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, Maximize2, Pencil } from 'lucide-react';
import { formatDisplayUrl, resolveQrPayload } from '../data/defaultSocials';
import {
  getCardSurfaceStyle,
  getFontClass,
  isLightHex,
  type ThemeTokens,
} from '../data/themes';
import type {
  CardStyle,
  CustomDesign,
  FontStyle,
  QrPreviewTarget,
  SocialLinkItem,
} from '../types/social';
import { downloadQrCardPng } from '../utils/qrDownload';
import { PlatformIcon } from './PlatformIcon';
import { QrDisplay } from './QrDisplay';

interface SocialCardProps {
  brandName: string;
  item: SocialLinkItem;
  theme: ThemeTokens;
  fontStyle: FontStyle;
  cardStyle: CardStyle;
  design: CustomDesign;
  accentColor: string;
  qrFgColor: string;
  readOnly?: boolean;
  onExpand: (target: QrPreviewTarget) => void;
  onEdit?: (item: SocialLinkItem) => void;
}

export function SocialCard({
  brandName,
  item,
  theme,
  fontStyle,
  cardStyle,
  design,
  accentColor,
  qrFgColor,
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
  const fontClass = getFontClass(fontStyle);
  const surfaceStyle = getCardSurfaceStyle(theme, cardStyle, design);
  const btnTextOnAccent = isLightHex(accentColor) ? '#09090B' : '#FFFFFF';
  const qrBgColor = design.qrBgColor || '#FFFFFF';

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
      qrFgColor,
      qrBgColor,
    });
  }

  return (
    <article
      className="group flex flex-col p-5 transition-colors duration-200"
      style={surfaceStyle}
    >
      {/* Header row */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200"
            style={{
              borderColor: theme.border,
              backgroundColor: theme.surfaceSoft,
              color: theme.text,
            }}
          >
            <PlatformIcon platform={item.platform} className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2
              className={`truncate ${fontClass} text-[17px] font-semibold leading-tight tracking-tight`}
              style={{ color: theme.text }}
            >
              {item.label}
            </h2>
            <p className="truncate text-[13px] leading-snug" style={{ color: theme.muted }}>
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
              className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150 hover:opacity-100 opacity-70 focus-visible:outline-none focus-visible:ring-2"
              style={{ color: theme.text }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleExpand}
            aria-label={`Enlarge ${item.label} QR code`}
            title="Enlarge QR code"
            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150 hover:opacity-100 opacity-70 focus-visible:outline-none focus-visible:ring-2"
            style={{ color: theme.text }}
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
        className="mb-5 flex w-full items-center justify-center rounded-xl p-5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.015] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2"
        style={{ backgroundColor: qrBgColor, outlineColor: accentColor }}
      >
        <div ref={qrContainerRef} className="flex items-center justify-center">
          <QrDisplay
            value={qrPayload}
            imageUrl={customImageUrl}
            size={180}
            alt={`${item.label} QR code`}
            fgColor={qrFgColor}
            bgColor={qrBgColor}
          />
        </div>
      </button>

      {/* Direct URL line */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block min-w-0 truncate text-[13px] underline-offset-4 transition-opacity duration-150 hover:underline focus-visible:outline-none"
          style={{ color: theme.muted }}
        >
          {displayUrl}
        </a>
        {item.qrMode !== 'auto' && (
          <span className="shrink-0 text-[11px]" style={{ color: theme.subtle }}>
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
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-[13px] font-semibold transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none"
          style={{ backgroundColor: accentColor, color: btnTextOnAccent }}
        >
          <span>Open link</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${item.label} link`}
          title={copied ? 'Copied link' : 'Copy link'}
          className="inline-flex h-10 min-w-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium transition-opacity duration-150 hover:opacity-100 opacity-85"
          style={{
            borderColor: copied ? accentColor : theme.borderStrong,
            color: copied ? accentColor : theme.text,
            backgroundColor: 'transparent',
          }}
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
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-opacity duration-150 hover:opacity-100 opacity-85 disabled:opacity-40"
          style={{
            borderColor: theme.borderStrong,
            color: theme.text,
            backgroundColor: 'transparent',
          }}
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
