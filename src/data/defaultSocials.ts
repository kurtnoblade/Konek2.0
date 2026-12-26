import type { BrandProfile, SocialLinkItem, SocialPlatform } from '../types/social';

export const LIMITS = {
  NAME_MAX: 80,
  TAGLINE_MAX: 240,
  PHOTO_URL_MAX: 180000,
  LABEL_MAX: 60,
  HANDLE_MAX: 80,
  URL_MAX: 500,
  QR_VALUE_MAX: 500,
  QR_IMAGE_URL_MAX: 220000,
  ORDER_MAX: 1000,
} as const;

export const ACTION_URL_REGEX = /^(https?:\/\/|mailto:|tel:).+$/;
export const IMAGE_SOURCE_REGEX =
  /^(|https?:\/\/.+|data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

export const DEFAULT_PROFILE: BrandProfile = {
  name: 'Konek',
  tagline: 'Scan a code or tap any link to connect with us everywhere.',
  photoUrl: '',
};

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
