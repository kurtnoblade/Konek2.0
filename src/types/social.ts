export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'x'
  | 'youtube'
  | 'linkedin'
  | 'whatsapp'
  | 'telegram'
  | 'threads'
  | 'github'
  | 'discord'
  | 'spotify'
  | 'email'
  | 'website';

export type QrMode = 'auto' | 'custom_value' | 'custom_image';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  qrMode: QrMode;
  qrValue: string;
  qrImageUrl: string;
  visible: boolean;
  order: number;
}

export interface BrandProfile {
  name: string;
  tagline: string;
  photoUrl: string;
}

export interface QrPreviewTarget {
  title: string;
  subtitle: string;
  url: string;
  qrValue: string;
  qrImageUrl?: string;
  platform?: SocialPlatform;
}
