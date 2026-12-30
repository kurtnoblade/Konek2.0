import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  LogIn,
  LogOut,
  Minus,
  Pencil,
  Plus,
  Quote,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  ACTION_URL_REGEX,
  LIMITS,
  PLATFORM_PRESETS,
  isValidImageSource,
  normalizeUrl,
} from '../data/defaultSocials';
import {
  ACCENT_SWATCHES,
  AVATAR_SHAPE_OPTIONS,
  CARD_SHADOW_OPTIONS,
  CARD_STYLE_OPTIONS,
  FONT_STYLE_OPTIONS,
  PATTERN_OPTIONS,
  QR_BG_SWATCHES,
  QR_INK_SWATCHES,
  THEME_LIST,
  THEME_PRESETS,
  getAvatarRadiusClass,
  isLightHex,
} from '../data/themes';
import type {
  AvatarShape,
  BgGradientType,
  BgMode,
  BgPattern,
  BlockType,
  BrandProfile,
  CardShadow,
  CardStyle,
  CustomDesign,
  FontStyle,
  HeaderAlign,
  PageBlockItem,
  QrMode,
  SocialLinkItem,
  SocialPlatform,
  ThemePresetId,
} from '../types/social';
import {
  compressAvatarFile,
  compressBackgroundFile,
  compressBannerFile,
  compressQrImageFile,
} from '../utils/imageCompress';
import { KonekMark, PlatformIcon } from './PlatformIcon';

export type DrawerTab = 'profile' | 'design' | 'blocks' | 'socials';

interface ManageLinksDrawerProps {
  isOpen: boolean;
  initialTab?: DrawerTab;
  user: User | null;
  shareUrl: string;
  profile: BrandProfile;
  socials: SocialLinkItem[];
  blocks: PageBlockItem[];
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onPreviewProfile: (profile: BrandProfile) => void;
  onSaveProfile: (profile: BrandProfile) => Promise<void>;
  onSaveSocial: (item: SocialLinkItem) => Promise<void>;
  onDeleteSocial: (id: string) => Promise<void>;
  onReorderSocials: (ordered: SocialLinkItem[]) => Promise<void>;
  onEditChannel: (item: SocialLinkItem) => void;
  onCreateBlock: (type: BlockType) => void;
  onEditBlock: (block: PageBlockItem) => void;
  onSaveBlock: (block: PageBlockItem) => Promise<void>;
  onDeleteBlock: (id: string) => Promise<void>;
  onReorderBlocks: (ordered: PageBlockItem[]) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

export function ManageLinksDrawer({
  isOpen,
  initialTab = 'profile',
  user,
  shareUrl,
  profile,
  socials,
  blocks,
  onClose,
  onSignIn,
  onSignOut,
  onPreviewProfile,
  onSaveProfile,
  onSaveSocial,
  onDeleteSocial,
  onReorderSocials,
  onEditChannel,
  onCreateBlock,
  onEditBlock,
  onSaveBlock,
  onDeleteBlock,
  onReorderBlocks,
  onResetDefaults,
}: ManageLinksDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>(initialTab);
  const [draft, setDraft] = useState<BrandProfile>(profile);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);
  const [showBannerUrlInput, setShowBannerUrlInput] = useState(false);
  const [showBgUrlInput, setShowBgUrlInput] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [processingMedia, setProcessingMedia] = useState<'avatar' | 'banner' | 'bg' | 'qr' | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('whatsapp');
  const [newLabel, setNewLabel] = useState('WhatsApp');
  const [newHandle, setNewHandle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newQrMode, setNewQrMode] = useState<QrMode>('auto');
  const [newQrValue, setNewQrValue] = useState('');
  const [newQrImageUrl, setNewQrImageUrl] = useState('');
  const [addingSocial, setAddingSocial] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const qrFileInputRef = useRef<HTMLInputElement>(null);
  const savedSnapshotRef = useRef<BrandProfile>(profile);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      setErrorMessage('');
      setStatusMessage('');
      setFormError('');
      return;
    }

    setActiveTab(initialTab);
    setDraft(profile);
    savedSnapshotRef.current = profile;
    setShowPhotoUrlInput(Boolean(profile.photoUrl && !profile.photoUrl.startsWith('data:')));
    setShowBannerUrlInput(Boolean(profile.bannerUrl && !profile.bannerUrl.startsWith('data:')));
    setShowBgUrlInput(
      Boolean(profile.backgroundImageUrl && !profile.backgroundImageUrl.startsWith('data:'))
    );

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        handleCloseDrawer();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedSnapshotRef.current);
  const selectedPreset =
    PLATFORM_PRESETS.find((preset) => preset.id === newPlatform) ?? PLATFORM_PRESETS[0];

  function updateDraft(patch: Partial<BrandProfile>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    setStatusMessage('');
    setErrorMessage('');
    onPreviewProfile(next);
  }

  function updateDesign(patch: Partial<CustomDesign>) {
    const next = { ...draft, design: { ...draft.design, ...patch } };
    setDraft(next);
    setStatusMessage('');
    setErrorMessage('');
    onPreviewProfile(next);
  }

  function handleCloseDrawer() {
    if (isDirty) {
      onPreviewProfile(savedSnapshotRef.current);
    }
    onClose();
  }

  async function persistProfile(next: BrandProfile, successText: string) {
    setSavingProfile(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await onSaveProfile(next);
      savedSnapshotRef.current = next;
      setDraft(next);
      onPreviewProfile(next);
      setStatusMessage(successText);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessingMedia('avatar');
    setErrorMessage('');
    try {
      const compressed = await compressAvatarFile(file);
      const next = { ...draft, photoUrl: compressed };
      setShowPhotoUrlInput(false);
      setDraft(next);
      onPreviewProfile(next);
      await persistProfile(next, 'Profile picture saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not process profile picture.');
    } finally {
      setProcessingMedia(null);
    }
  }

  async function handleBannerUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessingMedia('banner');
    setErrorMessage('');
    try {
      const compressed = await compressBannerFile(file);
      const next = { ...draft, bannerUrl: compressed };
      setShowBannerUrlInput(false);
      setDraft(next);
      onPreviewProfile(next);
      await persistProfile(next, 'Cover banner saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not process cover banner.');
    } finally {
      setProcessingMedia(null);
    }
  }

  async function handleBgUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessingMedia('bg');
    setErrorMessage('');
    try {
      const compressed = await compressBackgroundFile(file);
      const next = { ...draft, backgroundImageUrl: compressed };
      setShowBgUrlInput(false);
      setDraft(next);
      onPreviewProfile(next);
      await persistProfile(next, 'Background image saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not process background image.');
    } finally {
      setProcessingMedia(null);
    }
  }

  async function handleSaveDraftClick() {
    const cleanName = draft.name.trim().slice(0, LIMITS.NAME_MAX);
    if (!cleanName) {
      setErrorMessage('Display name is required.');
      return;
    }
    if (!isValidImageSource(draft.photoUrl, LIMITS.PHOTO_URL_MAX)) {
      setErrorMessage('Profile photo must be an uploaded image or HTTPS URL.');
      return;
    }
    if (!isValidImageSource(draft.bannerUrl, LIMITS.BANNER_URL_MAX)) {
      setErrorMessage('Cover banner must be an uploaded image or HTTPS URL.');
      return;
    }
    if (!isValidImageSource(draft.backgroundImageUrl, LIMITS.BG_IMAGE_URL_MAX)) {
      setErrorMessage('Background image must be an uploaded image or HTTPS URL.');
      return;
    }
    await persistProfile({ ...draft, name: cleanName }, 'Saved to your page.');
  }

  function handleSelectThemePreset(presetId: ThemePresetId) {
    const preset = THEME_LIST.find((t) => t.id === presetId);
    if (!preset) return;
    updateDraft({
      theme: presetId,
      accentColor: preset.defaultAccent,
      design: {
        ...draft.design,
        bgMode: 'preset',
        useCustomColors: false,
      },
    });
  }

  function handleToggleCustomColors(enabled: boolean) {
    if (!enabled) {
      updateDesign({ useCustomColors: false });
      return;
    }
    const preset = THEME_PRESETS[draft.theme] ?? THEME_PRESETS.obsidian;
    updateDesign({
      useCustomColors: true,
      cardBgColor: draft.design.useCustomColors ? draft.design.cardBgColor : preset.surface,
      textColor: draft.design.useCustomColors ? draft.design.textColor : preset.text,
      mutedColor: draft.design.useCustomColors ? draft.design.mutedColor : preset.muted,
      borderColor: draft.design.useCustomColors
        ? draft.design.borderColor
        : preset.isLight
          ? '#D6D3D1'
          : '#2E2E35',
    });
  }

  function handlePlatformChange(platform: SocialPlatform) {
    setNewPlatform(platform);
    const preset = PLATFORM_PRESETS.find((p) => p.id === platform);
    if (preset) setNewLabel(preset.label);
    setFormError('');
  }

  async function handleNewQrFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessingMedia('qr');
    setFormError('');
    try {
      const compressed = await compressQrImageFile(file);
      setNewQrImageUrl(compressed);
      setNewQrMode('custom_image');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not process QR image.');
    } finally {
      setProcessingMedia(null);
    }
  }

  async function handleAddSocial(event: React.FormEvent) {
    event.preventDefault();
    if (addingSocial) return;

    const normalized = normalizeUrl(newUrl);
    if (!normalized || !ACTION_URL_REGEX.test(normalized) || normalized.length > LIMITS.URL_MAX) {
      setFormError('Enter a valid URL, email, or link.');
      return;
    }
    if (newQrMode === 'custom_value' && !newQrValue.trim()) {
      setFormError('Enter custom text/URL for the QR code or pick From link.');
      return;
    }
    if (newQrMode === 'custom_image') {
      if (!newQrImageUrl.trim()) {
        setFormError('Upload a QR image or paste an HTTPS image URL.');
        return;
      }
      if (!isValidImageSource(newQrImageUrl, LIMITS.QR_IMAGE_URL_MAX)) {
        setFormError('QR image must be an uploaded file or valid HTTPS image URL.');
        return;
      }
    }

    const cleanLabel = (newLabel.trim() || selectedPreset.label).slice(0, LIMITS.LABEL_MAX);
    const item: SocialLinkItem = {
      id: `konek-${newPlatform}-${Date.now()}`,
      platform: newPlatform,
      label: cleanLabel,
      handle: newHandle.trim().slice(0, LIMITS.HANDLE_MAX),
      url: normalized,
      qrMode: newQrMode,
      qrValue: newQrValue.trim().slice(0, LIMITS.QR_VALUE_MAX),
      qrImageUrl: newQrMode === 'custom_image' ? newQrImageUrl.trim() : '',
      visible: true,
      order: socials.length,
    };

    setAddingSocial(true);
    setFormError('');
    try {
      await onSaveSocial(item);
      setNewHandle('');
      setNewUrl('');
      setNewQrMode('auto');
      setNewQrValue('');
      setNewQrImageUrl('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not add channel.');
    } finally {
      setAddingSocial(false);
    }
  }

  async function moveSocial(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= socials.length) return;
    const copy = [...socials];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    await onReorderSocials(copy);
  }

  async function moveBlock(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= blocks.length) return;
    const copy = [...blocks];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    await onReorderBlocks(copy);
  }

  async function handleCopyShareLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
  }

  async function handleAuthSignIn() {
    if (authBusy) return;
    setAuthBusy(true);
    setErrorMessage('');
    try {
      await onSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (!message.includes('popup-closed-by-user')) {
        setErrorMessage(message);
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleResetClick() {
    if (resetting) return;
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setResetting(true);
    try {
      await onResetDefaults();
      setConfirmReset(false);
      onClose();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={handleCloseDrawer}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-white/[0.1] bg-[#0E0E11] text-[#F4F4F5]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2
              id="manage-drawer-title"
              className="font-display text-lg font-semibold tracking-tight"
            >
              Customize page
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              {user
                ? 'Private to your account — changes only affect your page.'
                : 'Saved privately in this browser — never affects others.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close editor"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Account bar */}
        <div className="border-b border-white/[0.08] bg-[#141418] px-6 py-3">
          {user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#F4F4F5]">
                  {user.displayName || user.email || 'Signed in'}
                </p>
                <p className="truncate text-[11px] text-[#A1A1AA]">
                  {user.email}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {shareUrl && (
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      shareCopied
                        ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FBBF24]'
                        : 'border-white/[0.12] text-[#E4E4E7] hover:border-white/[0.24]'
                    }`}
                  >
                    {shareCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{shareCopied ? 'Copied' : 'Share'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.1] px-2.5 text-xs font-medium text-[#A1A1AA] hover:text-white"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-[#A1A1AA]">
                Sign in to save online & get a shareable link.
              </p>
              <button
                type="button"
                onClick={handleAuthSignIn}
                disabled={authBusy}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F4F4F5] px-3 text-xs font-semibold text-[#09090B] hover:bg-[#F59E0B] disabled:opacity-50"
              >
                {authBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <LogIn className="h-3 w-3" />}
                <span>Sign in</span>
              </button>
            </div>
          )}
        </div>

        {/* Tab bar */}
        <div className="border-b border-white/[0.08] px-6 py-2.5">
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
            {(
              [
                { id: 'profile', label: 'Profile' },
                { id: 'design', label: 'Design' },
                { id: 'blocks', label: 'Blocks' },
                { id: 'socials', label: 'Socials' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setStatusMessage('');
                  setErrorMessage('');
                }}
                className={`h-8 whitespace-nowrap rounded-md text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white/[0.14] text-[#F4F4F5]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable tab body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* TAB 1: PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Avatar */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[#F4F4F5]">Profile picture</span>
                <div className="flex items-center gap-4">
                  <div
                    className={`relative h-16 w-16 shrink-0 overflow-hidden border border-white/[0.14] bg-[#18181B] ${getAvatarRadiusClass(draft.avatarShape)}`}
                  >
                    {draft.photoUrl ? (
                      <img
                        src={draft.photoUrl}
                        alt="Avatar preview"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{ color: draft.accentColor }}
                      >
                        <KonekMark className="h-7 w-7" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={processingMedia === 'avatar' || savingProfile}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] hover:border-white/[0.26] disabled:opacity-50"
                    >
                      {processingMedia === 'avatar' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{draft.photoUrl ? 'Change' : 'Upload'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPhotoUrlInput((prev) => !prev)}
                      className="h-9 px-2 text-xs text-[#A1A1AA] hover:text-white"
                    >
                      URL
                    </button>
                    {draft.photoUrl && (
                      <button
                        type="button"
                        onClick={() => void persistProfile({ ...draft, photoUrl: '' }, 'Photo removed.')}
                        className="h-9 px-2 text-xs text-[#A1A1AA] hover:text-[#F87171]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {showPhotoUrlInput && (
                  <input
                    type="text"
                    value={draft.photoUrl.startsWith('data:') ? '' : draft.photoUrl}
                    onChange={(event) => updateDraft({ photoUrl: event.target.value })}
                    placeholder="https://example.com/photo.jpg"
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#A1A1AA]">Frame shape</span>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
                    {AVATAR_SHAPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateDraft({ avatarShape: opt.id as AvatarShape })}
                        className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${
                          draft.avatarShape === opt.id
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              {/* Cover banner */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[#F4F4F5]">Cover banner</span>
                {draft.bannerUrl && (
                  <div className="overflow-hidden rounded-xl border border-white/[0.1]">
                    <img
                      src={draft.bannerUrl}
                      alt="Cover banner preview"
                      referrerPolicy="no-referrer"
                      className="h-24 w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBannerUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => bannerInputRef.current?.click()}
                    disabled={processingMedia === 'banner' || savingProfile}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] hover:border-white/[0.26] disabled:opacity-50"
                  >
                    {processingMedia === 'banner' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="h-3.5 w-3.5" />
                    )}
                    <span>{draft.bannerUrl ? 'Change banner' : 'Upload banner'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBannerUrlInput((prev) => !prev)}
                    className="h-9 px-2 text-xs text-[#A1A1AA] hover:text-white"
                  >
                    URL
                  </button>
                  {draft.bannerUrl && (
                    <button
                      type="button"
                      onClick={() => void persistProfile({ ...draft, bannerUrl: '' }, 'Banner removed.')}
                      className="h-9 px-2 text-xs text-[#A1A1AA] hover:text-[#F87171]"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {showBannerUrlInput && (
                  <input
                    type="text"
                    value={draft.bannerUrl.startsWith('data:') ? '' : draft.bannerUrl}
                    onChange={(event) => updateDraft({ bannerUrl: event.target.value })}
                    placeholder="https://example.com/banner.jpg"
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                )}
              </div>

              <hr className="border-white/[0.08]" />

              {/* Name & bio */}
              <div className="space-y-3">
                <div>
                  <label htmlFor="profile-name" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                    Display name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    maxLength={LIMITS.NAME_MAX}
                    value={draft.name}
                    onChange={(event) => updateDraft({ name: event.target.value })}
                    placeholder="Konek"
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="profile-tagline" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                    Bio / short line
                  </label>
                  <textarea
                    id="profile-tagline"
                    rows={3}
                    maxLength={LIMITS.TAGLINE_MAX}
                    value={draft.tagline}
                    onChange={(event) => updateDraft({ tagline: event.target.value })}
                    placeholder="Write anything about yourself or your business..."
                    className="w-full resize-none rounded-lg border border-white/[0.1] bg-[#16161A] p-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DESIGN */}
          {activeTab === 'design' && (
            <div className="space-y-6">
              {/* Theme Presets */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[#F4F4F5]">Starter theme</span>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {THEME_LIST.map((preset) => {
                    const selected =
                      draft.theme === preset.id &&
                      draft.design.bgMode === 'preset' &&
                      !draft.design.useCustomColors;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectThemePreset(preset.id)}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                          selected
                            ? 'border-[#F59E0B] bg-white/[0.06]'
                            : 'border-white/[0.08] bg-[#141418] hover:border-white/[0.22]'
                        }`}
                      >
                        <span
                          className="h-7 w-7 shrink-0 rounded-lg border border-white/15"
                          style={{
                            background: `linear-gradient(135deg, ${preset.canvas} 55%, ${preset.defaultAccent} 100%)`,
                          }}
                        />
                        <span className="truncate text-xs font-medium text-[#F4F4F5]">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F4F4F5]">Accent color</span>
                  <span className="text-[11px] tabular-nums text-[#A1A1AA]">{draft.accentColor}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateDraft({ accentColor: hex })}
                      aria-label={`Select accent color ${hex}`}
                      className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                        draft.accentColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-white scale-105'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <label
                    title="Pick custom accent color"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/25 bg-[#18181B]"
                  >
                    <input
                      type="color"
                      value={draft.accentColor}
                      onChange={(event) => updateDraft({ accentColor: event.target.value })}
                      className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              {/* Custom Background (Preset / Solid / Gradient + Pattern) */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#F4F4F5]">Background style</span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/[0.08] bg-[#09090B] p-1">
                    {(
                      [
                        { id: 'preset', label: 'Theme' },
                        { id: 'solid', label: 'Solid color' },
                        { id: 'gradient', label: 'Gradient' },
                      ] as Array<{ id: BgMode; label: string }>
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateDesign({ bgMode: mode.id })}
                        className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                          draft.design.bgMode === mode.id
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {draft.design.bgMode === 'solid' && (
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#141418] p-3">
                    <span className="text-xs text-[#D4D4D8]">Page background color</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] tabular-nums text-[#A1A1AA]">
                        {draft.design.bgColor}
                      </span>
                      <label className="flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/25 bg-[#18181B]">
                        <input
                          type="color"
                          value={draft.design.bgColor}
                          onChange={(event) => updateDesign({ bgColor: event.target.value })}
                          aria-label="Page background color"
                          className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {draft.design.bgMode === 'gradient' && (
                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#141418] p-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#A1A1AA]">Start</span>
                        <label className="flex h-8 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/20">
                          <input
                            type="color"
                            value={draft.design.bgGradientFrom}
                            onChange={(event) =>
                              updateDesign({ bgGradientFrom: event.target.value })
                            }
                            aria-label="Gradient start color"
                            className="h-10 w-12 cursor-pointer border-0 bg-transparent p-0"
                          />
                        </label>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#A1A1AA]">End</span>
                        <label className="flex h-8 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/20">
                          <input
                            type="color"
                            value={draft.design.bgGradientTo}
                            onChange={(event) =>
                              updateDesign({ bgGradientTo: event.target.value })
                            }
                            aria-label="Gradient end color"
                            className="h-10 w-12 cursor-pointer border-0 bg-transparent p-0"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
                        {(['linear', 'radial'] as BgGradientType[]).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => updateDesign({ bgGradientType: type })}
                            className={`h-7 rounded-md px-2.5 text-[11px] font-medium capitalize transition-colors ${
                              draft.design.bgGradientType === type
                                ? 'bg-white/[0.14] text-white'
                                : 'text-[#A1A1AA] hover:text-white'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                      {draft.design.bgGradientType === 'linear' && (
                        <div className="flex-1">
                          <div className="mb-1 flex justify-between text-[11px] text-[#A1A1AA]">
                            <span>Angle</span>
                            <span className="tabular-nums">{draft.design.bgGradientAngle}°</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={360}
                            value={draft.design.bgGradientAngle}
                            onChange={(event) =>
                              updateDesign({ bgGradientAngle: Number(event.target.value) })
                            }
                            className="w-full accent-[#F59E0B]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Pattern overlay */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#A1A1AA]">Pattern overlay</span>
                  <div className="grid grid-cols-5 gap-1 rounded-xl border border-white/[0.08] bg-[#09090B] p-1">
                    {PATTERN_OPTIONS.map((pat) => (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() => updateDesign({ bgPattern: pat.id as BgPattern })}
                        className={`h-8 rounded-lg text-[11px] font-medium transition-colors ${
                          draft.design.bgPattern === pat.id
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {pat.label}
                      </button>
                    ))}
                  </div>
                  {draft.design.bgPattern !== 'none' && (
                    <div className="pt-1">
                      <div className="mb-1 flex justify-between text-xs text-[#A1A1AA]">
                        <span>Pattern intensity</span>
                        <span className="tabular-nums">{draft.design.patternOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        value={draft.design.patternOpacity}
                        onChange={(event) =>
                          updateDesign({ patternOpacity: Number(event.target.value) })
                        }
                        className="w-full accent-[#F59E0B]"
                      />
                    </div>
                  )}
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              {/* Custom Palette Override */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-semibold text-[#F4F4F5]">
                      Custom card & text colors
                    </span>
                    <span className="block text-[11px] text-[#A1A1AA]">
                      Pick your own exact palette
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.design.useCustomColors}
                    onClick={() => handleToggleCustomColors(!draft.design.useCustomColors)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      draft.design.useCustomColors ? 'bg-[#F59E0B]' : 'bg-white/[0.14]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                        draft.design.useCustomColors ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {draft.design.useCustomColors && (
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.08] bg-[#141418] p-3.5">
                    {(
                      [
                        { key: 'cardBgColor', label: 'Card color' },
                        { key: 'borderColor', label: 'Border color' },
                        { key: 'textColor', label: 'Text color' },
                        { key: 'mutedColor', label: 'Subtle text' },
                      ] as const
                    ).map(({ key, label }) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#D4D4D8]">{label}</span>
                        <label className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/20">
                          <input
                            type="color"
                            value={draft.design[key]}
                            onChange={(event) =>
                              updateDesign({ [key]: event.target.value })
                            }
                            aria-label={label}
                            className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <hr className="border-white/[0.08]" />

              {/* Card Style & Geometry */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#F4F4F5]">Card style</span>
                  <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/[0.08] bg-[#09090B] p-1">
                    {CARD_STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateDraft({ cardStyle: opt.id as CardStyle })}
                        className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                          draft.cardStyle === opt.id
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-[#A1A1AA]">
                      <span>Corners</span>
                      <span className="tabular-nums">{draft.design.cardRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={36}
                      value={draft.design.cardRadius}
                      onChange={(event) =>
                        updateDesign({ cardRadius: Number(event.target.value) })
                      }
                      className="w-full accent-[#F59E0B]"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-[#A1A1AA]">
                      <span>Card opacity</span>
                      <span className="tabular-nums">{draft.design.cardOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.design.cardOpacity}
                      onChange={(event) =>
                        updateDesign({ cardOpacity: Number(event.target.value) })
                      }
                      className="w-full accent-[#F59E0B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-[#A1A1AA]">
                      <span>Border</span>
                      <span className="tabular-nums">{draft.design.cardBorderWidth}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={1}
                      value={draft.design.cardBorderWidth}
                      onChange={(event) =>
                        updateDesign({ cardBorderWidth: Number(event.target.value) })
                      }
                      className="w-full accent-[#F59E0B]"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-xs text-[#A1A1AA]">Shadow</span>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-0.5">
                      {CARD_SHADOW_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateDesign({ cardShadow: opt.id as CardShadow })}
                          className={`h-7 rounded-md text-[11px] font-medium transition-colors ${
                            draft.design.cardShadow === opt.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-[#A1A1AA] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              {/* Layout */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#F4F4F5]">Header align</span>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#09090B] p-1">
                    {(['center', 'left'] as HeaderAlign[]).map((align) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() => updateDesign({ headerAlign: align })}
                        className={`h-8 rounded-lg text-xs font-medium capitalize transition-colors ${
                          draft.design.headerAlign === align
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {align}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#F4F4F5]">Grid columns</span>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#09090B] p-1">
                    {[1, 2, 3].map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => updateDesign({ gridColumns: cols })}
                        className={`h-8 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                          draft.design.gridColumns === cols
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {cols}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              {/* Font Style (7 fonts) */}
              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-[#F4F4F5]">Heading font</span>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_STYLE_OPTIONS.map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => updateDraft({ fontStyle: font.id as FontStyle })}
                      className={`flex h-12 items-center justify-between rounded-xl border px-3.5 transition-colors ${
                        draft.fontStyle === font.id
                          ? 'border-[#F59E0B] bg-white/[0.06] text-white'
                          : 'border-white/[0.08] bg-[#141418] text-[#D4D4D8] hover:border-white/[0.22]'
                      }`}
                    >
                      <span className={`${font.className} text-base font-semibold`}>Aa</span>
                      <span className="text-xs">{font.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              {/* Full-page Background Photo */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[#F4F4F5]">Background image</span>
                {draft.backgroundImageUrl && (
                  <div className="overflow-hidden rounded-xl border border-white/[0.1]">
                    <img
                      src={draft.backgroundImageUrl}
                      alt="Background preview"
                      referrerPolicy="no-referrer"
                      className="h-24 w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={bgInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBgUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => bgInputRef.current?.click()}
                    disabled={processingMedia === 'bg' || savingProfile}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] hover:border-white/[0.26] disabled:opacity-50"
                  >
                    {processingMedia === 'bg' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{draft.backgroundImageUrl ? 'Change image' : 'Upload background'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBgUrlInput((prev) => !prev)}
                    className="h-9 px-2 text-xs text-[#A1A1AA] hover:text-white"
                  >
                    URL
                  </button>
                  {draft.backgroundImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        void persistProfile(
                          { ...draft, backgroundImageUrl: '' },
                          'Background removed.'
                        )
                      }
                      className="h-9 px-2 text-xs text-[#A1A1AA] hover:text-[#F87171]"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {showBgUrlInput && (
                  <input
                    type="text"
                    value={draft.backgroundImageUrl.startsWith('data:') ? '' : draft.backgroundImageUrl}
                    onChange={(event) => updateDraft({ backgroundImageUrl: event.target.value })}
                    placeholder="https://example.com/wallpaper.jpg"
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                )}

                {draft.backgroundImageUrl && (
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-[#A1A1AA]">
                        <span>Dim</span>
                        <span className="tabular-nums">{draft.bgDim}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={LIMITS.BG_DIM_MAX}
                        value={draft.bgDim}
                        onChange={(event) => updateDraft({ bgDim: Number(event.target.value) })}
                        className="w-full accent-[#F59E0B]"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-[#A1A1AA]">
                        <span>Blur</span>
                        <span className="tabular-nums">{draft.bgBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={LIMITS.BG_BLUR_MAX}
                        value={draft.bgBlur}
                        onChange={(event) => updateDraft({ bgBlur: Number(event.target.value) })}
                        className="w-full accent-[#F59E0B]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <hr className="border-white/[0.08]" />

              {/* QR Code Colors (Ink + Plate) */}
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F4F4F5]">QR code ink color</span>
                    <span className="text-[11px] tabular-nums text-[#A1A1AA]">{draft.qrFgColor}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {QR_INK_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => updateDraft({ qrFgColor: swatch.hex })}
                        title={swatch.label}
                        aria-label={`QR ink color ${swatch.label}`}
                        className={`h-8 w-8 rounded-lg border-2 bg-white p-1 transition-transform hover:scale-105 ${
                          draft.qrFgColor.toLowerCase() === swatch.hex.toLowerCase()
                            ? 'border-[#F59E0B]'
                            : 'border-white/20'
                        }`}
                      >
                        <span
                          className="block h-full w-full rounded-sm"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      </button>
                    ))}
                    <label
                      title="Pick custom QR ink color"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/25 bg-[#18181B]"
                    >
                      <input
                        type="color"
                        value={draft.qrFgColor}
                        onChange={(event) => updateDraft({ qrFgColor: event.target.value })}
                        className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F4F4F5]">QR plate background</span>
                    <span className="text-[11px] tabular-nums text-[#A1A1AA]">
                      {draft.design.qrBgColor}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {QR_BG_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => updateDesign({ qrBgColor: swatch.hex })}
                        title={swatch.label}
                        aria-label={`QR plate color ${swatch.label}`}
                        className={`h-8 w-8 rounded-lg border-2 transition-transform hover:scale-105 ${
                          draft.design.qrBgColor.toLowerCase() === swatch.hex.toLowerCase()
                            ? 'border-[#F59E0B]'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    ))}
                    <label
                      title="Pick custom QR plate color"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/25 bg-[#18181B]"
                    >
                      <input
                        type="color"
                        value={draft.design.qrBgColor}
                        onChange={(event) => updateDesign({ qrBgColor: event.target.value })}
                        className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>

                {(isLightHex(draft.qrFgColor) && isLightHex(draft.design.qrBgColor)) ||
                (!isLightHex(draft.qrFgColor) && !isLightHex(draft.design.qrBgColor)) ? (
                  <p className="text-[11px] text-[#FBBF24]">
                    Keep strong contrast between QR ink and plate so phone cameras can scan easily.
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {/* TAB 3: BLOCKS */}
          {activeTab === 'blocks' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <p className="text-xs text-[#A1A1AA]">
                  Add photos, custom text, quotes, or featured link cards anywhere on your page.
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { type: 'image', label: 'Photo', icon: ImageIcon },
                      { type: 'text', label: 'Text', icon: Type },
                      { type: 'quote', label: 'Quote', icon: Quote },
                      { type: 'callout', label: 'Feature card', icon: Sparkles },
                      { type: 'divider', label: 'Divider', icon: Minus },
                    ] as const
                  ).map(({ type, label, icon: Icon }) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onCreateBlock(type)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#141418] px-3 text-xs font-medium text-[#F4F4F5] transition-colors hover:border-[#F59E0B]/60 hover:bg-white/[0.06]"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#F59E0B]" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-white/[0.08]" />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#F4F4F5]">Your blocks</h3>
                  <span className="text-xs tabular-nums text-[#A1A1AA]">
                    {blocks.length} total
                  </span>
                </div>

                {blocks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/[0.12] px-4 py-8 text-center text-xs text-[#A1A1AA]">
                    No custom blocks yet. Tap any option above to add pictures, text, or quotes.
                  </p>
                ) : (
                  blocks.map((block, index) => (
                    <div
                      key={block.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                        block.visible
                          ? 'border-white/[0.09] bg-[#141418]'
                          : 'border-white/[0.05] bg-[#111114] opacity-60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onEditBlock(block)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-medium capitalize text-[#F4F4F5]">
                          {block.title || block.body.slice(0, 32) || `${block.type} block`}
                        </p>
                        <p className="text-[11px] text-[#A1A1AA]">
                          {block.type} · {block.placement === 'above' ? 'Above socials' : 'Below socials'}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onEditBlock(block)}
                          aria-label="Edit block"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveBlock(index, -1)}
                          disabled={index === 0}
                          aria-label="Move block up"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveBlock(index, 1)}
                          disabled={index === blocks.length - 1}
                          aria-label="Move block down"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onSaveBlock({ ...block, visible: !block.visible })}
                          aria-label={block.visible ? 'Hide block' : 'Show block'}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                        >
                          {block.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteBlock(block.id)}
                          aria-label="Remove block"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-red-500/15 hover:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SOCIALS */}
          {activeTab === 'socials' && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#F4F4F5]">Your socials</h3>
                  <span className="text-xs tabular-nums text-[#A1A1AA]">{socials.length} total</span>
                </div>

                {socials.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/[0.12] px-4 py-6 text-center text-xs text-[#A1A1AA]">
                    No channels yet. Add one below.
                  </p>
                ) : (
                  socials.map((item, index) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                        item.visible
                          ? 'border-white/[0.09] bg-[#141418]'
                          : 'border-white/[0.05] bg-[#111114] opacity-60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onEditChannel(item)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#F4F4F5]">
                          <PlatformIcon platform={item.platform} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#F4F4F5]">{item.label}</p>
                          <p className="truncate text-xs text-[#A1A1AA]">
                            {item.handle || item.url}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onEditChannel(item)}
                          aria-label={`Edit ${item.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveSocial(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move ${item.label} up`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveSocial(index, 1)}
                          disabled={index === socials.length - 1}
                          aria-label={`Move ${item.label} down`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onSaveSocial({ ...item, visible: !item.visible })}
                          aria-label={item.visible ? `Hide ${item.label}` : `Show ${item.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                        >
                          {item.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteSocial(item.id)}
                          aria-label={`Remove ${item.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-red-500/15 hover:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <hr className="border-white/[0.08]" />

              <form onSubmit={handleAddSocial} className="space-y-3">
                <h3 className="text-xs font-semibold text-[#F4F4F5]">Add a channel</h3>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newPlatform}
                    onChange={(event) => handlePlatformChange(event.target.value as SocialPlatform)}
                    aria-label="Platform"
                    className="h-10 rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
                  >
                    {PLATFORM_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={LIMITS.LABEL_MAX}
                    value={newLabel}
                    onChange={(event) => setNewLabel(event.target.value)}
                    placeholder={selectedPreset.label}
                    aria-label="Display name"
                    className="h-10 rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  maxLength={LIMITS.HANDLE_MAX}
                  value={newHandle}
                  onChange={(event) => setNewHandle(event.target.value)}
                  placeholder={selectedPreset.handlePlaceholder}
                  aria-label="Handle"
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={LIMITS.URL_MAX}
                  value={newUrl}
                  onChange={(event) => {
                    setNewUrl(event.target.value);
                    setFormError('');
                  }}
                  placeholder={selectedPreset.urlPlaceholder}
                  aria-label="Link URL"
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#A1A1AA]">QR code</span>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
                    {(
                      [
                        { id: 'auto', label: 'From link' },
                        { id: 'custom_value', label: 'Custom' },
                        { id: 'custom_image', label: 'Upload' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setNewQrMode(tab.id);
                          setFormError('');
                        }}
                        className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${
                          newQrMode === tab.id ? 'bg-white/[0.14] text-white' : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {newQrMode === 'custom_value' && (
                  <input
                    type="text"
                    maxLength={LIMITS.QR_VALUE_MAX}
                    value={newQrValue}
                    onChange={(event) => setNewQrValue(event.target.value)}
                    placeholder="Custom URL or text for QR"
                    aria-label="Custom QR value"
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                )}

                {newQrMode === 'custom_image' && (
                  <div className="space-y-2">
                    <input
                      ref={qrFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleNewQrFile}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => qrFileInputRef.current?.click()}
                        disabled={processingMedia === 'qr'}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5]"
                      >
                        {processingMedia === 'qr' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>{newQrImageUrl ? 'Replace QR' : 'Upload QR'}</span>
                      </button>
                      {newQrImageUrl && (
                        <button
                          type="button"
                          onClick={() => setNewQrImageUrl('')}
                          className="text-xs text-[#A1A1AA] hover:text-white"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={newQrImageUrl.startsWith('data:') ? '' : newQrImageUrl}
                      onChange={(event) => setNewQrImageUrl(event.target.value)}
                      placeholder="Or paste QR image URL (https://...)"
                      aria-label="QR image URL"
                      className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-xs text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                )}

                {formError && <p className="text-xs text-[#F87171]">{formError}</p>}

                <button
                  type="submit"
                  disabled={addingSocial || processingMedia === 'qr'}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#F4F4F5] px-4 text-sm font-semibold text-[#09090B] hover:bg-[#F59E0B] disabled:opacity-50"
                >
                  {addingSocial ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  <span>{addingSocial ? 'Adding...' : 'Add channel'}</span>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Sticky footer with Save button for Profile & Design tabs */}
        <div className="space-y-2 border-t border-white/[0.08] px-6 py-4">
          {errorMessage && <p className="text-xs text-[#F87171]">{errorMessage}</p>}
          {statusMessage && <p className="text-xs text-[#FBBF24]">{statusMessage}</p>}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleResetClick}
              disabled={resetting}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                confirmReset
                  ? 'bg-red-500/15 text-[#F87171] hover:bg-red-500/25'
                  : 'text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {resetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
              <span>{confirmReset ? 'Confirm reset' : 'Reset'}</span>
            </button>

            <div className="flex items-center gap-2">
              {(activeTab === 'profile' || activeTab === 'design') && (
                <button
                  type="button"
                  onClick={() => void handleSaveDraftClick()}
                  disabled={savingProfile || !isDirty}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#F4F4F5] px-4 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] disabled:opacity-40"
                >
                  {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{savingProfile ? 'Saving...' : 'Save changes'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="inline-flex h-9 items-center rounded-lg border border-white/[0.14] px-4 text-xs font-medium text-[#F4F4F5] hover:border-white/[0.28]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
