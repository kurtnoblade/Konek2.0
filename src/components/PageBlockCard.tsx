import { useEffect, useState } from 'react';
import { ArrowUpRight, ImageIcon, Pencil } from 'lucide-react';
import {
  getCardSurfaceStyle,
  getFontClass,
  isLightHex,
  type ThemeTokens,
} from '../data/themes';
import type { CardStyle, CustomDesign, FontStyle, PageBlockItem } from '../types/social';

interface PageBlockCardProps {
  block: PageBlockItem;
  theme: ThemeTokens;
  fontStyle: FontStyle;
  cardStyle: CardStyle;
  design: CustomDesign;
  accentColor: string;
  readOnly?: boolean;
  onEdit?: (block: PageBlockItem) => void;
}

export function PageBlockCard({
  block,
  theme,
  fontStyle,
  cardStyle,
  design,
  accentColor,
  readOnly = false,
  onEdit,
}: PageBlockCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [block.imageUrl]);

  const fontClass = getFontClass(fontStyle);
  const baseSurfaceStyle = getCardSurfaceStyle(theme, cardStyle, design);
  const surfaceStyle = block.bgColor
    ? { ...baseSurfaceStyle, backgroundColor: block.bgColor }
    : baseSurfaceStyle;
  const headingColor = block.textColor || theme.text;
  const bodyColor = block.textColor || theme.muted;
  const bodyOpacity = block.textColor ? 0.85 : 1;
  const btnTextOnAccent = isLightHex(accentColor) ? '#09090B' : '#FFFFFF';
  const alignClass = block.align === 'center' ? 'text-center items-center' : 'text-left items-start';

  const editButton =
    !readOnly && onEdit ? (
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onEdit(block);
        }}
        aria-label={`Edit ${block.type} block`}
        title="Edit block"
        className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg border bg-black/55 text-white opacity-0 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2"
        style={{ borderColor: 'rgba(255,255,255,0.2)', outlineColor: accentColor }}
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    ) : null;

  if (block.type === 'divider') {
    return (
      <div className="group relative flex items-center gap-4 py-3">
        <div className="h-px flex-1" style={{ backgroundColor: theme.borderStrong }} />
        {block.title && (
          <span
            className="text-xs font-medium tracking-wide"
            style={{ color: theme.subtle }}
          >
            {block.title}
          </span>
        )}
        <div className="h-px flex-1" style={{ backgroundColor: theme.borderStrong }} />
        {editButton}
      </div>
    );
  }

  if (block.type === 'image') {
    const aspectClass =
      block.imageAspect === 'wide'
        ? 'aspect-[16/9]'
        : block.imageAspect === 'square'
          ? 'aspect-square max-w-md mx-auto'
          : block.imageAspect === 'portrait'
            ? 'aspect-[3/4] max-w-sm mx-auto'
            : 'max-h-[520px]';

    const mediaContent = (
      <div
        className={`relative overflow-hidden ${aspectClass} w-full`}
        style={surfaceStyle}
      >
        {block.imageUrl && !imgFailed ? (
          <img
            src={block.imageUrl}
            alt={block.title || 'Custom image'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={
              block.imageAspect === 'auto'
                ? 'block max-h-[520px] w-full object-cover'
                : 'h-full w-full object-cover'
            }
          />
        ) : (
          <div
            className="flex min-h-[180px] flex-col items-center justify-center gap-2 p-6"
            style={{ color: theme.subtle }}
          >
            <ImageIcon className="h-7 w-7 opacity-60" />
            <span className="text-xs">No image added yet</span>
          </div>
        )}

        {(block.title || block.body) && block.imageUrl && !imgFailed && (
          <div
            className={`absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-5 text-white ${
              block.align === 'center' ? 'items-center text-center' : 'items-start text-left'
            }`}
          >
            {block.title && (
              <h3 className={`${fontClass} text-lg font-semibold leading-snug tracking-tight`}>
                {block.title}
              </h3>
            )}
            {block.body && (
              <p className="max-w-2xl text-sm leading-relaxed text-white/85">
                {block.body}
              </p>
            )}
          </div>
        )}
      </div>
    );

    return (
      <div className="group relative">
        {editButton}
        {block.linkUrl ? (
          <a
            href={block.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block transition-transform duration-200 hover:scale-[1.008]"
          >
            {mediaContent}
          </a>
        ) : (
          mediaContent
        )}
      </div>
    );
  }

  if (block.type === 'quote') {
    return (
      <blockquote
        className={`group relative flex flex-col gap-3 px-6 py-8 sm:px-10 ${alignClass}`}
        style={surfaceStyle}
      >
        {editButton}
        {block.body && (
          <p
            className={`${fontClass} max-w-2xl text-[clamp(1.25rem,2.4vw,1.65rem)] font-medium leading-snug text-balance`}
            style={{ color: headingColor }}
          >
            “{block.body}”
          </p>
        )}
        {block.title && (
          <footer
            className="text-sm font-medium"
            style={{ color: bodyColor, opacity: bodyOpacity }}
          >
            — {block.title}
          </footer>
        )}
      </blockquote>
    );
  }

  if (block.type === 'callout') {
    const inner = (
      <div
        className="group relative flex flex-col justify-between gap-4 p-6 transition-transform duration-200 hover:scale-[1.008] sm:flex-row sm:items-center"
        style={surfaceStyle}
      >
        {editButton}
        <div className={`flex min-w-0 flex-1 flex-col gap-1.5 ${alignClass}`}>
          {block.title && (
            <h3
              className={`${fontClass} text-xl font-semibold tracking-tight`}
              style={{ color: headingColor }}
            >
              {block.title}
            </h3>
          )}
          {block.body && (
            <p
              className="max-w-2xl text-sm leading-relaxed"
              style={{ color: bodyColor, opacity: bodyOpacity }}
            >
              {block.body}
            </p>
          )}
        </div>
        {block.linkUrl && (
          <span
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-lg px-5 text-sm font-semibold transition-opacity hover:opacity-90 sm:self-center"
            style={{ backgroundColor: accentColor, color: btnTextOnAccent }}
          >
            <span>Open</span>
            <ArrowUpRight className="h-4 w-4" />
          </span>
        )}
      </div>
    );

    return block.linkUrl ? (
      <a href={block.linkUrl} target="_blank" rel="noopener noreferrer" className="block">
        {inner}
      </a>
    ) : (
      inner
    );
  }

  // Default: text block
  return (
    <section
      className={`group relative flex flex-col gap-2.5 p-6 sm:p-8 ${alignClass}`}
      style={surfaceStyle}
    >
      {editButton}
      {block.title && (
        <h3
          className={`${fontClass} text-2xl font-semibold tracking-tight text-balance`}
          style={{ color: headingColor }}
        >
          {block.title}
        </h3>
      )}
      {block.body && (
        <p
          className="max-w-3xl whitespace-pre-line text-[15px] leading-relaxed"
          style={{ color: bodyColor, opacity: bodyOpacity }}
        >
          {block.body}
        </p>
      )}
      {block.linkUrl && (
        <a
          href={block.linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4 transition-opacity hover:opacity-80"
          style={{ color: block.textColor || accentColor }}
        >
          <span>Learn more</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      )}
    </section>
  );
}
