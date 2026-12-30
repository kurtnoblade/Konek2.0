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

export type ThemePresetId =
  | 'obsidian'
  | 'midnight'
  | 'forest'
  | 'espresso'
  | 'plum'
  | 'sand'
  | 'paper';

export type FontStyle =
  | 'modern'
  | 'editorial'
  | 'minimal'
  | 'condensed'
  | 'serif'
  | 'handwritten'
  | 'mono';

export type CardStyle = 'matte' | 'glass' | 'outline' | 'soft';
export type AvatarShape = 'circle' | 'rounded' | 'square';

export type BgMode = 'preset' | 'solid' | 'gradient';
export type BgGradientType = 'linear' | 'radial';
export type BgPattern = 'none' | 'dots' | 'grid' | 'diagonal' | 'waves';
export type CardShadow = 'none' | 'soft' | 'hard';
export type HeaderAlign = 'center' | 'left';

export interface CustomDesign {
  bgMode: BgMode;
  bgColor: string;
  bgGradientFrom: string;
  bgGradientTo: string;
  bgGradientAngle: number;
  bgGradientType: BgGradientType;
  bgPattern: BgPattern;
  patternOpacity: number;
  useCustomColors: boolean;
  cardBgColor: string;
  cardOpacity: number;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  cardRadius: number;
  cardBorderWidth: number;
  cardShadow: CardShadow;
  qrBgColor: string;
  headerAlign: HeaderAlign;
  gridColumns: number;
}

export type BlockType = 'text' | 'image' | 'quote' | 'callout' | 'divider';
export type BlockPlacement = 'above' | 'below';
export type ImageAspect = 'wide' | 'square' | 'portrait' | 'auto';
export type BlockAlign = 'left' | 'center';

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

export interface PageBlockItem {
  id: string;
  type: BlockType;
  placement: BlockPlacement;
  title: string;
  body: string;
  imageUrl: string;
  imageAspect: ImageAspect;
  linkUrl: string;
  align: BlockAlign;
  bgColor: string;
  textColor: string;
  visible: boolean;
  order: number;
}

export interface BrandProfile {
  name: string;
  tagline: string;
  photoUrl: string;
  bannerUrl: string;
  backgroundImageUrl: string;
  theme: ThemePresetId;
  accentColor: string;
  fontStyle: FontStyle;
  cardStyle: CardStyle;
  avatarShape: AvatarShape;
  qrFgColor: string;
  bgDim: number;
  bgBlur: number;
  design: CustomDesign;
}

export interface QrPreviewTarget {
  title: string;
  subtitle: string;
  url: string;
  qrValue: string;
  qrImageUrl?: string;
  platform?: SocialPlatform;
  qrFgColor?: string;
  qrBgColor?: string;
}
