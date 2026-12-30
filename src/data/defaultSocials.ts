import type {
  BgGradientType,
  BgMode,
  BgPattern,
  BrandProfile,
  CardShadow,
  CustomDesign,
  HeaderAlign,
  PageBlockItem,
  SocialLinkItem,
  SocialPlatform,
} from '../types/social';

export const LIMITS = {
  NAME_MAX: 80,
  TAGLINE_MAX: 240,
  PHOTO_URL_MAX: 180000,
  BANNER_URL_MAX: 220000,
  BG_IMAGE_URL_MAX: 220000,
  BG_DIM_MAX: 90,
  BG_BLUR_MAX: 20,
  LABEL_MAX: 60,
  HANDLE_MAX: 80,
  URL_MAX: 500,
  QR_VALUE_MAX: 500,
  QR_IMAGE_URL_MAX: 220000,
  BLOCK_TITLE_MAX: 100,
  BLOCK_BODY_MAX: 1200,
  BLOCK_IMAGE_URL_MAX: 240000,
  ORDER_MAX: 1000,
} as const;

export const ACTION_URL_REGEX = /^(https?:\/\/|mailto:|tel:).+$/;
export const OPTIONAL_ACTION_URL_REGEX = /^(|(https?:\/\/|mailto:|tel:).+)$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const OPTIONAL_HEX_COLOR_REGEX = /^(|#[0-9a-fA-F]{6})$/;
export const IMAGE_SOURCE_REGEX =
  /^(|https?:\/\/.+|data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

export const DEFAULT_CUSTOM_DESIGN: CustomDesign = {
  bgMode: 'preset',
  bgColor: '#09090B',
  bgGradientFrom: '#0F172A',
  bgGradientTo: '#312E81',
  bgGradientAngle: 135,
  bgGradientType: 'linear',
  bgPattern: 'none',
  patternOpacity: 16,
  useCustomColors: false,
  cardBgColor: '#111114',
  cardOpacity: 100,
  textColor: '#F4F4F5',
  mutedColor: '#A1A1AA',
  borderColor: '#27272A',
  cardRadius: 16,
  cardBorderWidth: 1,
  cardShadow: 'none',
  qrBgColor: '#FFFFFF',
  headerAlign: 'center',
  gridColumns: 3,
};

export const DEFAULT_PROFILE: BrandProfile = {
  name: 'Konek',
  tagline: 'Scan a code or tap any link to connect with us everywhere.',
  photoUrl: '',
  bannerUrl: '',
  backgroundImageUrl: '',
  theme: 'obsidian',
  accentColor: '#F59E0B',
  fontStyle: 'modern',
  cardStyle: 'matte',
  avatarShape: 'circle',
  qrFgColor: '#09090B',
  bgDim: 55,
  bgBlur: 0,
  design: DEFAULT_CUSTOM_DESIGN,
};

export const DEFAULT_BLOCKS: PageBlockItem[] = [];

export const DEFAULT_SOCIALS: SocialLinkItem[] = [
  {
    id: 'konek-instagram',
    platform: 'instagram',
    label: 'Instagram',
    handle: '@konek.official',
    url: 'https://instagram.com/konek.official',
    qrMode: 'auto',
    qrValue: '',
    qrImageUrl: '',
    visible: true,
    order: 0,
  },
  {
    id: 'konek-facebook',
    platform: 'facebook',
    label: 'Facebook',
    handle: 'fb.com/konekofficial',
    url: 'https://facebook.com/konekofficial',
    qrMode: 'auto',
    qrValue: '',
    qrImageUrl: '',
    visible: true,
    order: 1,
  },
  {
    id: 'konek-tiktok',
    platform: 'tiktok',
    label: 'TikTok',
    handle: '@konek',
    url: 'https://tiktok.com/@konek',
    qrMode: 'auto',
    qrValue: '',
    qrImageUrl: '',
    visible: true,
    order: 2,
  },
  {
    id: 'konek-x',
    platform: 'x',
    label: 'X',
    handle: '@konek',
    url: 'https://x.com/konek',
    qrMode: 'auto',
    qrValue: '',
    qrImageUrl: '',
    visible: true,
    order: 3,
  },
  {
    id: 'konek-youtube',
    platform: 'youtube',
    label: 'YouTube',
    handle: '@konek',
    url: 'https://youtube.com/@konek',
    qrMode: 'auto',
    qrValue: '',
    qrImageUrl: '',
    visible: true,
    order: 4,
  },
  {
    id: 'konek-linkedin',
    platform: 'linkedin',
    label: 'LinkedIn',
    handle: 'company/konek',
    url: 'https://linkedin.com/company/konek',
    qrMode: 'auto',
    qrValue: '',
    qrImageUrl: '',
    visible: true,
    order: 5,
  },
];

export interface PlatformPreset {
  id: SocialPlatform;
  label: string;
  handlePlaceholder: string;
  urlPlaceholder: string;
}

export const PLATFORM_PRESETS: PlatformPreset[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    handlePlaceholder: '@konek.official',
    urlPlaceholder: 'https://instagram.com/yourhandle',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    handlePlaceholder: 'fb.com/konek',
    urlPlaceholder: 'https://facebook.com/yourpage',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    handlePlaceholder: '@konek',
    urlPlaceholder: 'https://tiktok.com/@yourhandle',
  },
  {
    id: 'x',
    label: 'X',
    handlePlaceholder: '@konek',
    urlPlaceholder: 'https://x.com/yourhandle',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handlePlaceholder: '@konek',
    urlPlaceholder: 'https://youtube.com/@yourchannel',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handlePlaceholder: 'company/konek',
    urlPlaceholder: 'https://linkedin.com/company/yourbusiness',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handlePlaceholder: '+1 555 019 2834',
    urlPlaceholder: 'https://wa.me/15550192834',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    handlePlaceholder: '@konek',
    urlPlaceholder: 'https://t.me/yourhandle',
  },
  {
    id: 'threads',
    label: 'Threads',
    handlePlaceholder: '@konek',
    urlPlaceholder: 'https://threads.net/@yourhandle',
  },
  {
    id: 'discord',
    label: 'Discord',
    handlePlaceholder: 'Konek Community',
    urlPlaceholder: 'https://discord.gg/yourinvite',
  },
  {
    id: 'github',
    label: 'GitHub',
    handlePlaceholder: 'konek',
    urlPlaceholder: 'https://github.com/yourorg',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    handlePlaceholder: 'Konek',
    urlPlaceholder: 'https://open.spotify.com/artist/...',
  },
  {
    id: 'email',
    label: 'Email',
    handlePlaceholder: 'hello@konek.co',
    urlPlaceholder: 'mailto:hello@konek.co',
  },
  {
    id: 'website',
    label: 'Website',
    handlePlaceholder: 'konek.co',
    urlPlaceholder: 'https://konek.co',
  },
];

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  return `https://${trimmed}`;
}

export function formatDisplayUrl(rawUrl: string): string {
  return rawUrl
    .replace(/^mailto:/i, '')
    .replace(/^tel:/i, '')
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

export function resolveQrPayload(item: Pick<SocialLinkItem, 'url' | 'qrMode' | 'qrValue'>): string {
  if (item.qrMode === 'custom_value' && item.qrValue.trim()) {
    return item.qrValue.trim();
  }
  return item.url;
}

export function isValidImageSource(value: string, maxLen: number): boolean {
  const trimmed = value.trim();
  if (trimmed.length > maxLen) return false;
  return IMAGE_SOURCE_REGEX.test(trimmed);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  return cleaned || `konek-${Date.now()}`;
}

export function coerceCustomDesign(raw: unknown): CustomDesign {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const validBgModes = new Set<BgMode>(['preset', 'solid', 'gradient']);
  const validGradTypes = new Set<BgGradientType>(['linear', 'radial']);
  const validPatterns = new Set<BgPattern>(['none', 'dots', 'grid', 'diagonal', 'waves']);
  const validShadows = new Set<CardShadow>(['none', 'soft', 'hard']);
  const validAligns = new Set<HeaderAlign>(['center', 'left']);

  const pickHex = (value: unknown, fallback: string) =>
    typeof value === 'string' && HEX_COLOR_REGEX.test(value) ? value : fallback;

  const pickInt = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.max(min, Math.min(max, Math.round(value)))
      : fallback;

  return {
    bgMode:
      typeof input.bgMode === 'string' && validBgModes.has(input.bgMode as BgMode)
        ? (input.bgMode as BgMode)
        : DEFAULT_CUSTOM_DESIGN.bgMode,
    bgColor: pickHex(input.bgColor, DEFAULT_CUSTOM_DESIGN.bgColor),
    bgGradientFrom: pickHex(input.bgGradientFrom, DEFAULT_CUSTOM_DESIGN.bgGradientFrom),
    bgGradientTo: pickHex(input.bgGradientTo, DEFAULT_CUSTOM_DESIGN.bgGradientTo),
    bgGradientAngle: pickInt(
      input.bgGradientAngle,
      0,
      360,
      DEFAULT_CUSTOM_DESIGN.bgGradientAngle
    ),
    bgGradientType:
      typeof input.bgGradientType === 'string' &&
      validGradTypes.has(input.bgGradientType as BgGradientType)
        ? (input.bgGradientType as BgGradientType)
        : DEFAULT_CUSTOM_DESIGN.bgGradientType,
    bgPattern:
      typeof input.bgPattern === 'string' && validPatterns.has(input.bgPattern as BgPattern)
        ? (input.bgPattern as BgPattern)
        : DEFAULT_CUSTOM_DESIGN.bgPattern,
    patternOpacity: pickInt(input.patternOpacity, 0, 60, DEFAULT_CUSTOM_DESIGN.patternOpacity),
    useCustomColors:
      typeof input.useCustomColors === 'boolean'
        ? input.useCustomColors
        : DEFAULT_CUSTOM_DESIGN.useCustomColors,
    cardBgColor: pickHex(input.cardBgColor, DEFAULT_CUSTOM_DESIGN.cardBgColor),
    cardOpacity: pickInt(input.cardOpacity, 0, 100, DEFAULT_CUSTOM_DESIGN.cardOpacity),
    textColor: pickHex(input.textColor, DEFAULT_CUSTOM_DESIGN.textColor),
    mutedColor: pickHex(input.mutedColor, DEFAULT_CUSTOM_DESIGN.mutedColor),
    borderColor: pickHex(input.borderColor, DEFAULT_CUSTOM_DESIGN.borderColor),
    cardRadius: pickInt(input.cardRadius, 0, 36, DEFAULT_CUSTOM_DESIGN.cardRadius),
    cardBorderWidth: pickInt(input.cardBorderWidth, 0, 3, DEFAULT_CUSTOM_DESIGN.cardBorderWidth),
    cardShadow:
      typeof input.cardShadow === 'string' && validShadows.has(input.cardShadow as CardShadow)
        ? (input.cardShadow as CardShadow)
        : DEFAULT_CUSTOM_DESIGN.cardShadow,
    qrBgColor: pickHex(input.qrBgColor, DEFAULT_CUSTOM_DESIGN.qrBgColor),
    headerAlign:
      typeof input.headerAlign === 'string' && validAligns.has(input.headerAlign as HeaderAlign)
        ? (input.headerAlign as HeaderAlign)
        : DEFAULT_CUSTOM_DESIGN.headerAlign,
    gridColumns: pickInt(input.gridColumns, 1, 3, DEFAULT_CUSTOM_DESIGN.gridColumns),
  };
}

export function coerceProfile(raw: Partial<Record<string, unknown>>): BrandProfile {
  const validThemes = new Set(['obsidian', 'midnight', 'forest', 'espresso', 'plum', 'sand', 'paper']);
  const validFonts = new Set([
    'modern',
    'editorial',
    'minimal',
    'condensed',
    'serif',
    'handwritten',
    'mono',
  ]);
  const validCards = new Set(['matte', 'glass', 'outline', 'soft']);
  const validShapes = new Set(['circle', 'rounded', 'square']);

  const theme = typeof raw.theme === 'string' && validThemes.has(raw.theme)
    ? (raw.theme as BrandProfile['theme'])
    : DEFAULT_PROFILE.theme;

  const fontStyle = typeof raw.fontStyle === 'string' && validFonts.has(raw.fontStyle)
    ? (raw.fontStyle as BrandProfile['fontStyle'])
    : DEFAULT_PROFILE.fontStyle;

  const cardStyle = typeof raw.cardStyle === 'string' && validCards.has(raw.cardStyle)
    ? (raw.cardStyle as BrandProfile['cardStyle'])
    : DEFAULT_PROFILE.cardStyle;

  const avatarShape = typeof raw.avatarShape === 'string' && validShapes.has(raw.avatarShape)
    ? (raw.avatarShape as BrandProfile['avatarShape'])
    : DEFAULT_PROFILE.avatarShape;

  const accentColor =
    typeof raw.accentColor === 'string' && HEX_COLOR_REGEX.test(raw.accentColor)
      ? raw.accentColor
      : DEFAULT_PROFILE.accentColor;

  const qrFgColor =
    typeof raw.qrFgColor === 'string' && HEX_COLOR_REGEX.test(raw.qrFgColor)
      ? raw.qrFgColor
      : DEFAULT_PROFILE.qrFgColor;

  const bgDim =
    typeof raw.bgDim === 'number' && Number.isFinite(raw.bgDim)
      ? Math.max(0, Math.min(LIMITS.BG_DIM_MAX, Math.round(raw.bgDim)))
      : DEFAULT_PROFILE.bgDim;

  const bgBlur =
    typeof raw.bgBlur === 'number' && Number.isFinite(raw.bgBlur)
      ? Math.max(0, Math.min(LIMITS.BG_BLUR_MAX, Math.round(raw.bgBlur)))
      : DEFAULT_PROFILE.bgBlur;

  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : DEFAULT_PROFILE.name,
    tagline: typeof raw.tagline === 'string' ? raw.tagline : DEFAULT_PROFILE.tagline,
    photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : '',
    bannerUrl: typeof raw.bannerUrl === 'string' ? raw.bannerUrl : '',
    backgroundImageUrl: typeof raw.backgroundImageUrl === 'string' ? raw.backgroundImageUrl : '',
    theme,
    accentColor,
    fontStyle,
    cardStyle,
    avatarShape,
    qrFgColor,
    bgDim,
    bgBlur,
    design: coerceCustomDesign(raw.design),
  };
}
