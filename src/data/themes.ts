import type {
  AvatarShape,
  BgPattern,
  CardShadow,
  CardStyle,
  CustomDesign,
  FontStyle,
  ThemePresetId,
} from '../types/social';

export interface ThemeTokens {
  id: ThemePresetId;
  label: string;
  isLight: boolean;
  canvas: string;
  surface: string;
  surfaceRgb: string;
  surfaceSoft: string;
  text: string;
  muted: string;
  subtle: string;
  border: string;
  borderStrong: string;
  btnBg: string;
  btnText: string;
  defaultAccent: string;
  scrimBase: string;
  headerBg: string;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemeTokens> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    isLight: false,
    canvas: '#09090B',
    surface: '#111114',
    surfaceRgb: '17, 17, 20',
    surfaceSoft: 'rgba(255, 255, 255, 0.04)',
    text: '#F4F4F5',
    muted: '#A1A1AA',
    subtle: '#71717A',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    btnBg: '#F4F4F5',
    btnText: '#09090B',
    defaultAccent: '#F59E0B',
    scrimBase: '9, 9, 11',
    headerBg: 'rgba(9, 9, 11, 0.88)',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    isLight: false,
    canvas: '#0B1020',
    surface: '#12192E',
    surfaceRgb: '18, 25, 46',
    surfaceSoft: 'rgba(148, 163, 184, 0.08)',
    text: '#F1F5F9',
    muted: '#94A3B8',
    subtle: '#64748B',
    border: 'rgba(148, 163, 184, 0.14)',
    borderStrong: 'rgba(148, 163, 184, 0.28)',
    btnBg: '#F1F5F9',
    btnText: '#0B1020',
    defaultAccent: '#38BDF8',
    scrimBase: '11, 16, 32',
    headerBg: 'rgba(11, 16, 32, 0.88)',
  },
  forest: {
    id: 'forest',
    label: 'Forest',
    isLight: false,
    canvas: '#0A1410',
    surface: '#11201A',
    surfaceRgb: '17, 32, 26',
    surfaceSoft: 'rgba(167, 243, 208, 0.06)',
    text: '#ECFDF5',
    muted: '#9EC5B3',
    subtle: '#6B907F',
    border: 'rgba(167, 243, 208, 0.12)',
    borderStrong: 'rgba(167, 243, 208, 0.26)',
    btnBg: '#ECFDF5',
    btnText: '#0A1410',
    defaultAccent: '#34D399',
    scrimBase: '10, 20, 16',
    headerBg: 'rgba(10, 20, 16, 0.88)',
  },
  espresso: {
    id: 'espresso',
    label: 'Espresso',
    isLight: false,
    canvas: '#140F0C',
    surface: '#1E1713',
    surfaceRgb: '30, 23, 19',
    surfaceSoft: 'rgba(245, 222, 195, 0.06)',
    text: '#FAF4ED',
    muted: '#C2B1A1',
    subtle: '#8F7E6E',
    border: 'rgba(245, 222, 195, 0.12)',
    borderStrong: 'rgba(245, 222, 195, 0.24)',
    btnBg: '#FAF4ED',
    btnText: '#140F0C',
    defaultAccent: '#E09F5A',
    scrimBase: '20, 15, 12',
    headerBg: 'rgba(20, 15, 12, 0.88)',
  },
  plum: {
    id: 'plum',
    label: 'Plum',
    isLight: false,
    canvas: '#140D1A',
    surface: '#1E1427',
    surfaceRgb: '30, 20, 39',
    surfaceSoft: 'rgba(233, 213, 255, 0.06)',
    text: '#FAF5FF',
    muted: '#C4B0D6',
    subtle: '#8E78A3',
    border: 'rgba(233, 213, 255, 0.12)',
    borderStrong: 'rgba(233, 213, 255, 0.25)',
    btnBg: '#FAF5FF',
    btnText: '#140D1A',
    defaultAccent: '#F472B6',
    scrimBase: '20, 13, 26',
    headerBg: 'rgba(20, 13, 26, 0.88)',
  },
  sand: {
    id: 'sand',
    label: 'Sand',
    isLight: true,
    canvas: '#F5EFE6',
    surface: '#FFFBF5',
    surfaceRgb: '255, 251, 245',
    surfaceSoft: 'rgba(28, 25, 23, 0.05)',
    text: '#1C1917',
    muted: '#57534E',
    subtle: '#78716C',
    border: 'rgba(28, 25, 23, 0.10)',
    borderStrong: 'rgba(28, 25, 23, 0.22)',
    btnBg: '#1C1917',
    btnText: '#FFFBF5',
    defaultAccent: '#B45309',
    scrimBase: '245, 239, 230',
    headerBg: 'rgba(245, 239, 230, 0.88)',
  },
  paper: {
    id: 'paper',
    label: 'Paper',
    isLight: true,
    canvas: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceRgb: '255, 255, 255',
    surfaceSoft: 'rgba(9, 9, 11, 0.04)',
    text: '#09090B',
    muted: '#52525B',
    subtle: '#71717A',
    border: 'rgba(9, 9, 11, 0.09)',
    borderStrong: 'rgba(9, 9, 11, 0.20)',
    btnBg: '#09090B',
    btnText: '#FAFAFA',
    defaultAccent: '#2563EB',
    scrimBase: '250, 250, 250',
    headerBg: 'rgba(250, 250, 250, 0.88)',
  },
};

export const THEME_LIST: ThemeTokens[] = Object.values(THEME_PRESETS);

export const ACCENT_SWATCHES = [
  '#F59E0B',
  '#F43F5E',
  '#F472B6',
  '#38BDF8',
  '#34D399',
  '#A78BFA',
  '#E09F5A',
  '#F4F4F5',
];

export const QR_INK_SWATCHES = [
  { label: 'Obsidian', hex: '#09090B' },
  { label: 'Navy', hex: '#0F172A' },
  { label: 'Forest', hex: '#064E3B' },
  { label: 'Espresso', hex: '#3B2314' },
  { label: 'Plum', hex: '#3B0764' },
  { label: 'Burgundy', hex: '#4C0519' },
];

export const QR_BG_SWATCHES = [
  { label: 'White', hex: '#FFFFFF' },
  { label: 'Cream', hex: '#FAF5EE' },
  { label: 'Blush', hex: '#FDF2F8' },
  { label: 'Sky', hex: '#F0F9FF' },
  { label: 'Mint', hex: '#ECFDF5' },
  { label: 'Butter', hex: '#FEFCE8' },
];

export const FONT_STYLE_OPTIONS: Array<{ id: FontStyle; label: string; className: string }> = [
  { id: 'modern', label: 'Modern', className: 'font-style-modern' },
  { id: 'editorial', label: 'Editorial', className: 'font-style-editorial' },
  { id: 'serif', label: 'Serif', className: 'font-style-serif' },
  { id: 'minimal', label: 'Minimal', className: 'font-style-minimal' },
  { id: 'condensed', label: 'Bold', className: 'font-style-condensed' },
  { id: 'handwritten', label: 'Script', className: 'font-style-handwritten' },
  { id: 'mono', label: 'Mono', className: 'font-style-mono' },
];

export const CARD_STYLE_OPTIONS: Array<{ id: CardStyle; label: string }> = [
  { id: 'matte', label: 'Matte' },
  { id: 'glass', label: 'Glass' },
  { id: 'outline', label: 'Outline' },
  { id: 'soft', label: 'Soft' },
];

export const CARD_SHADOW_OPTIONS: Array<{ id: CardShadow; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'soft', label: 'Soft' },
  { id: 'hard', label: 'Retro' },
];

export const PATTERN_OPTIONS: Array<{ id: BgPattern; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'dots', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
  { id: 'diagonal', label: 'Lines' },
  { id: 'waves', label: 'Check' },
];

export const AVATAR_SHAPE_OPTIONS: Array<{ id: AvatarShape; label: string; radiusClass: string }> = [
  { id: 'circle', label: 'Circle', radiusClass: 'rounded-full' },
  { id: 'rounded', label: 'Rounded', radiusClass: 'rounded-2xl' },
  { id: 'square', label: 'Square', radiusClass: 'rounded-none' },
];

export function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '17, 17, 20';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '17, 17, 20';
  return `${r}, ${g}, ${b}`;
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function getFontClass(fontStyle: FontStyle): string {
  switch (fontStyle) {
    case 'editorial':
      return 'font-style-editorial';
    case 'serif':
      return 'font-style-serif';
    case 'minimal':
      return 'font-style-minimal';
    case 'condensed':
      return 'font-style-condensed';
    case 'handwritten':
      return 'font-style-handwritten';
    case 'mono':
      return 'font-style-mono';
    case 'modern':
    default:
      return 'font-style-modern';
  }
}

export function getAvatarRadiusClass(shape: AvatarShape): string {
  switch (shape) {
    case 'rounded':
      return 'rounded-2xl';
    case 'square':
      return 'rounded-none';
    case 'circle':
    default:
      return 'rounded-full';
  }
}

/**
 * Resolves effective theme colors by layering user's custom colors (if enabled)
 * cleanly over their selected preset.
 */
export function resolveEffectiveTheme(
  base: ThemeTokens,
  design: CustomDesign
): ThemeTokens {
  let canvas = base.canvas;
  let scrimBase = base.scrimBase;
  let headerBg = base.headerBg;
  let isLight = base.isLight;

  if (design.bgMode === 'solid') {
    canvas = design.bgColor;
    scrimBase = hexToRgb(design.bgColor);
    headerBg = `rgba(${scrimBase}, 0.85)`;
    isLight = isLightHex(design.bgColor);
  } else if (design.bgMode === 'gradient') {
    canvas = design.bgGradientFrom;
    scrimBase = hexToRgb(design.bgGradientFrom);
    headerBg = `rgba(${scrimBase}, 0.78)`;
    isLight = isLightHex(design.bgGradientFrom) && isLightHex(design.bgGradientTo);
  }

  if (!design.useCustomColors) {
    return { ...base, canvas, scrimBase, headerBg, isLight };
  }

  const cardRgb = hexToRgb(design.cardBgColor);
  const borderRgb = hexToRgb(design.borderColor);
  return {
    ...base,
    canvas,
    scrimBase,
    headerBg,
    isLight,
    surface: design.cardBgColor,
    surfaceRgb: cardRgb,
    surfaceSoft: `rgba(${cardRgb}, 0.35)`,
    text: design.textColor,
    muted: design.mutedColor,
    subtle: design.mutedColor,
    border: `rgba(${borderRgb}, 0.45)`,
    borderStrong: design.borderColor,
    btnBg: design.textColor,
    btnText: design.cardBgColor,
  };
}

export function getPageBackgroundStyle(
  base: ThemeTokens,
  design: CustomDesign
): React.CSSProperties {
  if (design.bgMode === 'solid') {
    return { backgroundColor: design.bgColor };
  }
  if (design.bgMode === 'gradient') {
    const bg =
      design.bgGradientType === 'radial'
        ? `radial-gradient(circle at 50% 0%, ${design.bgGradientFrom}, ${design.bgGradientTo})`
        : `linear-gradient(${design.bgGradientAngle}deg, ${design.bgGradientFrom}, ${design.bgGradientTo})`;
    return { backgroundColor: design.bgGradientFrom, backgroundImage: bg };
  }
  return { backgroundColor: base.canvas };
}

export function getPatternStyle(
  pattern: BgPattern,
  opacityPercent: number,
  isLightCanvas: boolean
): React.CSSProperties | null {
  if (pattern === 'none' || opacityPercent <= 0) return null;
  const alpha = Math.max(0.02, Math.min(0.6, opacityPercent / 100));
  const ink = isLightCanvas ? `rgba(15, 15, 20, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;

  switch (pattern) {
    case 'dots':
      return {
        backgroundImage: `radial-gradient(${ink} 1.25px, transparent 1.25px)`,
        backgroundSize: '20px 20px',
      };
    case 'grid':
      return {
        backgroundImage: `linear-gradient(to right, ${ink} 1px, transparent 1px), linear-gradient(to bottom, ${ink} 1px, transparent 1px)`,
        backgroundSize: '32px 32px',
      };
    case 'diagonal':
      return {
        backgroundImage: `repeating-linear-gradient(45deg, ${ink} 0px, ${ink} 1px, transparent 1px, transparent 14px)`,
      };
    case 'waves':
      return {
        backgroundImage: `linear-gradient(45deg, ${ink} 25%, transparent 25%), linear-gradient(-45deg, ${ink} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${ink} 75%), linear-gradient(-45deg, transparent 75%, ${ink} 75%)`,
        backgroundSize: '28px 28px',
        backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0px',
      };
    default:
      return null;
  }
}

export function getCardSurfaceStyle(
  theme: ThemeTokens,
  cardStyle: CardStyle,
  design?: CustomDesign
): React.CSSProperties {
  const radius = design ? design.cardRadius : 16;
  const borderWidth = design ? design.cardBorderWidth : 1;
  const opacity = design ? design.cardOpacity / 100 : 1;
  const shadow = design
    ? design.cardShadow === 'soft'
      ? theme.isLight
        ? '0 14px 36px -12px rgba(0, 0, 0, 0.14)'
        : '0 18px 42px -14px rgba(0, 0, 0, 0.55)'
      : design.cardShadow === 'hard'
        ? `5px 5px 0px ${theme.borderStrong}`
        : 'none'
    : 'none';

  const baseBorder =
    borderWidth === 0
      ? '0px solid transparent'
      : `${borderWidth}px solid ${cardStyle === 'outline' || cardStyle === 'glass' ? theme.borderStrong : theme.border}`;

  switch (cardStyle) {
    case 'glass':
      return {
        backgroundColor: `rgba(${theme.surfaceRgb}, ${Math.min(0.85, opacity * 0.65)})`,
        border: baseBorder,
        borderRadius: `${radius}px`,
        boxShadow: shadow,
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      };
    case 'outline':
      return {
        backgroundColor: `rgba(${theme.surfaceRgb}, ${Math.min(0.25, opacity * 0.1)})`,
        border: borderWidth === 0 ? `1px solid ${theme.borderStrong}` : baseBorder,
        borderRadius: `${radius}px`,
        boxShadow: shadow,
      };
    case 'soft':
      return {
        backgroundColor: `rgba(${theme.surfaceRgb}, ${Math.max(0.18, opacity * 0.55)})`,
        border: borderWidth > 1 ? baseBorder : '0px solid transparent',
        borderRadius: `${radius}px`,
        boxShadow: shadow,
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      };
    case 'matte':
    default:
      return {
        backgroundColor: `rgba(${theme.surfaceRgb}, ${opacity})`,
        border: baseBorder,
        borderRadius: `${radius}px`,
        boxShadow: shadow,
      };
  }
}
