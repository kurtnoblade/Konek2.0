import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ACTION_URL_REGEX,
  LIMITS,
  PLATFORM_PRESETS,
  isValidImageSource,
  normalizeUrl,
} from '../data/defaultSocials';
import type { BrandProfile, QrMode, SocialLinkItem, SocialPlatform } from '../types/social';
import { compressAvatarFile, compressQrImageFile } from '../utils/imageCompress';
import { KonekMark, PlatformIcon } from './PlatformIcon';

interface ManageLinksDrawerProps {
  isOpen: boolean;
  focusSection?: 'profile' | 'channels';
  user: User | null;
  shareUrl: string;
  profile: BrandProfile;
  socials: SocialLinkItem[];
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (profile: BrandProfile) => Promise<void>;
  onSaveSocial: (item: SocialLinkItem) => Promise<void>;
  onDeleteSocial: (id: string) => Promise<void>;
  onReorderSocials: (ordered: SocialLinkItem[]) => Promise<void>;
  onEditChannel: (item: SocialLinkItem) => void;
  onResetDefaults: () => Promise<void>;
}

export function ManageLinksDrawer({
  isOpen,
  focusSection = 'profile',
  user,
  shareUrl,
  profile,
  socials,
  onClose,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onSaveSocial,
  onDeleteSocial,
  onReorderSocials,
  onEditChannel,
  onResetDefaults,
}: ManageLinksDrawerProps) {
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [taglineDraft, setTaglineDraft] = useState(profile.tagline);
  const [photoDraft, setPhotoDraft] = useState(profile.photoUrl);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileProcessing, setProfileProcessing] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');

  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('whatsapp');
  const [newLabel, setNewLabel] = useState('WhatsApp');
  const [newHandle, setNewHandle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newQrMode, setNewQrMode] = useState<QrMode>('auto');
  const [newQrValue, setNewQrValue] = useState('');
  const [newQrImageUrl, setNewQrImageUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [qrProcessing, setQrProcessing] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const qrFileInputRef = useRef<HTMLInputElement>(null);
  const profileSectionRef = useRef<HTMLElement>(null);
  const channelsSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      setProfileError('');
      setProfileMessage('');
      setFormError('');
      return;
    }

    setNameDraft(profile.name);
    setTaglineDraft(profile.tagline);
    setPhotoDraft(profile.photoUrl);
    setShowPhotoUrlInput(Boolean(profile.photoUrl && !profile.photoUrl.startsWith('data:')));

    window.setTimeout(() => {
      if (focusSection === 'channels') {
        channelsSectionRef.current?.scrollIntoView({ block: 'start' });
      } else {
        profileSectionRef.current?.scrollIntoView({ block: 'start' });
      }
    }, 30);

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
  }, [isOpen, focusSection, profile.name, profile.tagline, profile.photoUrl, onClose]);

  if (!isOpen) return null;

  const selectedPreset =
    PLATFORM_PRESETS.find((preset) => preset.id === newPlatform) ?? PLATFORM_PRESETS[0];

  const profileDirty =
    nameDraft !== profile.name ||
    taglineDraft !== profile.tagline ||
    photoDraft !== profile.photoUrl;

  async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProfileProcessing(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const compressed = await compressAvatarFile(file);
      setPhotoDraft(compressed);
      setShowPhotoUrlInput(false);
      setProfileSaving(true);
      await onSaveProfile({
        name: nameDraft.trim() || 'Konek',
        tagline: taglineDraft.trim(),
        photoUrl: compressed,
      });
      setProfileMessage('Profile picture updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile picture.');
    } finally {
      setProfileProcessing(false);
      setProfileSaving(false);
    }
  }

  async function handleRemovePhoto() {
    setPhotoDraft('');
    setProfileError('');
    setProfileMessage('');
    setProfileSaving(true);
    try {
      await onSaveProfile({
        name: nameDraft.trim() || 'Konek',
        tagline: taglineDraft.trim(),
        photoUrl: '',
      });
      setProfileMessage('Profile picture removed.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not remove photo.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleProfileSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (profileSaving) return;

    const cleanName = nameDraft.trim().slice(0, LIMITS.NAME_MAX);
    if (!cleanName) {
      setProfileError('Business name is required.');
      return;
    }
    if (!isValidImageSource(photoDraft, LIMITS.PHOTO_URL_MAX)) {
      setProfileError('Profile photo must be an uploaded image or HTTPS image URL.');
      return;
    }

    setProfileSaving(true);
    setProfileError('');
    setProfileMessage('');
    try {
      await onSaveProfile({
        name: cleanName,
        tagline: taglineDraft.trim().slice(0, LIMITS.TAGLINE_MAX),
        photoUrl: photoDraft.trim(),
      });
      setProfileMessage('Saved to your page.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setProfileSaving(false);
    }
  }

  function handlePlatformChange(platform: SocialPlatform) {
    setNewPlatform(platform);
    const preset = PLATFORM_PRESETS.find((p) => p.id === platform);
    if (preset) {
      setNewLabel(preset.label);
    }
    setFormError('');
  }

  async function handleNewQrFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setQrProcessing(true);
    setFormError('');
    try {
      const compressed = await compressQrImageFile(file);
      setNewQrImageUrl(compressed);
      setNewQrMode('custom_image');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not process QR image.');
    } finally {
      setQrProcessing(false);
    }
  }

  async function handleAddSocial(event: React.FormEvent) {
    event.preventDefault();
    if (adding) return;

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

    setAdding(true);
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
      setAdding(false);
    }
  }

  async function toggleVisibility(item: SocialLinkItem) {
    try {
      await onSaveSocial({ ...item, visible: !item.visible });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not update visibility.');
    }
  }

  async function moveItem(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= socials.length) return;
    const copy = [...socials];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    await onReorderSocials(copy);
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
    } finally {
      setResetting(false);
    }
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
    setProfileError('');
    try {
      await onSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (!message.includes('popup-closed-by-user')) {
        setProfileError(message);
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleAuthSignOut() {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await onSignOut();
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-white/[0.1] bg-[#0E0E11]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2
              id="manage-drawer-title"
              className="font-display text-lg font-semibold tracking-tight text-[#F4F4F5]"
            >
              Edit your page
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              {user
                ? 'Private to your account — never affects anyone else.'
                : 'Saved privately in this browser — never affects anyone else.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          {/* Personal account / share link box */}
          <section className="rounded-xl border border-white/[0.08] bg-[#141418] p-4">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F4F4F5]">
                      {user.displayName || 'Signed in'}
                    </p>
                    <p className="truncate text-xs text-[#A1A1AA]">
                      {user.email || 'Synced to your account'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAuthSignOut}
                    disabled={authBusy}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-white/[0.24] hover:text-white disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>

                {shareUrl && (
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      shareCopied
                        ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FBBF24]'
                        : 'border-white/[0.12] bg-[#09090B] text-[#F4F4F5] hover:border-white/[0.26]'
                    }`}
                  >
                    {shareCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Share link copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy your personal share link</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-[#A1A1AA]">
                  Sign in with Google to save your page across devices and get a
                  shareable link only you can edit.
                </p>
                <button
                  type="button"
                  onClick={handleAuthSignIn}
                  disabled={authBusy}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F4F4F5] px-3.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] disabled:opacity-50"
                >
                  {authBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogIn className="h-3.5 w-3.5" />
                  )}
                  <span>Sign in</span>
                </button>
              </div>
            )}
          </section>

          {/* Profile picture & brand details */}
          <section ref={profileSectionRef} className="space-y-4">
            <h3 className="text-sm font-semibold text-[#F4F4F5]">Profile</h3>

            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-white/[0.14] bg-[#18181B]">
                {photoDraft ? (
                  <img
                    src={photoDraft}
                    alt={`${nameDraft || 'Konek'} profile`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#F59E0B]">
                    <KonekMark className="h-7 w-7" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={profileProcessing || profileSaving}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] transition-colors hover:border-white/[0.26] hover:bg-white/[0.08] disabled:opacity-50"
                  >
                    {profileProcessing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{photoDraft ? 'Change photo' : 'Upload photo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPhotoUrlInput((prev) => !prev)}
                    className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-white"
                  >
                    Use URL
                  </button>

                  {photoDraft && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      disabled={profileSaving}
                      className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#F87171]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showPhotoUrlInput && (
              <div>
                <label
                  htmlFor="profile-photo-url"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  Profile picture URL
                </label>
                <input
                  id="profile-photo-url"
                  type="text"
                  value={photoDraft.startsWith('data:') ? '' : photoDraft}
                  onChange={(event) => {
                    setPhotoDraft(event.target.value);
                    setProfileError('');
                    setProfileMessage('');
                  }}
                  placeholder="https://example.com/photo.jpg"
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  Business name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={LIMITS.NAME_MAX}
                  value={nameDraft}
                  onChange={(event) => {
                    setNameDraft(event.target.value);
                    setProfileMessage('');
                  }}
                  placeholder="Konek"
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-tagline"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  Short line
                </label>
                <input
                  id="profile-tagline"
                  type="text"
                  maxLength={LIMITS.TAGLINE_MAX}
                  value={taglineDraft}
                  onChange={(event) => {
                    setTaglineDraft(event.target.value);
                    setProfileMessage('');
                  }}
                  placeholder="Scan a code or tap any link to connect with us."
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              {profileError && (
                <p className="text-xs text-[#F87171]">{profileError}</p>
              )}
              {profileMessage && (
                <p className="text-xs text-[#FBBF24]">{profileMessage}</p>
              )}

              <button
                type="submit"
                disabled={profileSaving || (!profileDirty && !profileError)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#F4F4F5] px-4 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] disabled:opacity-40"
              >
                {profileSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{profileSaving ? 'Saving...' : 'Save profile'}</span>
              </button>
            </form>
          </section>

          <hr className="border-white/[0.08]" />

          {/* Existing social channels */}
          <section ref={channelsSectionRef} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4F4F5]">
                Your socials
              </h3>
              <span className="text-xs tabular-nums text-[#A1A1AA]">
                {socials.length} total
              </span>
            </div>

            {socials.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/[0.12] px-4 py-6 text-center text-sm text-[#A1A1AA]">
                No channels yet. Add your first link below.
              </p>
            ) : (
              <div className="space-y-2.5">
                {socials.map((item, index) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 transition-colors ${
                      item.visible
                        ? 'border-white/[0.09] bg-[#141418]'
                        : 'border-white/[0.05] bg-[#111114] opacity-65'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onEditChannel(item)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#F4F4F5]">
                        <PlatformIcon platform={item.platform} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F4F4F5]">
                          {item.label}
                        </p>
                        <p className="truncate text-xs text-[#A1A1AA]">
                          {item.handle || item.url}
                          {item.qrMode !== 'auto'
                            ? ` · ${item.qrMode === 'custom_image' ? 'Custom QR' : 'Custom code'}`
                            : ''}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditChannel(item)}
                        aria-label={`Edit ${item.label}`}
                        title="Edit link & QR"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${item.label} up`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, 1)}
                        disabled={index === socials.length - 1}
                        aria-label={`Move ${item.label} down`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(item)}
                        aria-label={
                          item.visible ? `Hide ${item.label}` : `Show ${item.label}`
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
                      >
                        {item.visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSocial(item.id)}
                        aria-label={`Remove ${item.label}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-red-500/15 hover:text-[#F87171]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <hr className="border-white/[0.08]" />

          {/* Add new channel form */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F4F4F5]">
              Add a channel
            </h3>
            <form onSubmit={handleAddSocial} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-platform"
                    className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                  >
                    Platform
                  </label>
                  <select
                    id="new-platform"
                    value={newPlatform}
                    onChange={(event) =>
                      handlePlatformChange(event.target.value as SocialPlatform)
                    }
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
                  >
                    {PLATFORM_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="new-label"
                    className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                  >
                    Display name
                  </label>
                  <input
                    id="new-label"
                    type="text"
                    maxLength={LIMITS.LABEL_MAX}
                    value={newLabel}
                    onChange={(event) => setNewLabel(event.target.value)}
                    placeholder={selectedPreset.label}
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-handle"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  Handle (optional)
                </label>
                <input
                  id="new-handle"
                  type="text"
                  maxLength={LIMITS.HANDLE_MAX}
                  value={newHandle}
                  onChange={(event) => setNewHandle(event.target.value)}
                  placeholder={selectedPreset.handlePlaceholder}
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-url"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  Link URL
                </label>
                <input
                  id="new-url"
                  type="text"
                  maxLength={LIMITS.URL_MAX}
                  value={newUrl}
                  onChange={(event) => {
                    setNewUrl(event.target.value);
                    setFormError('');
                  }}
                  placeholder={selectedPreset.urlPlaceholder}
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#A1A1AA]">QR code</span>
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
                        className={`h-7 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                          newQrMode === tab.id
                            ? 'bg-white/[0.14] text-[#F4F4F5]'
                            : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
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
                    onChange={(event) => {
                      setNewQrValue(event.target.value);
                      setFormError('');
                    }}
                    placeholder="Custom URL or text to encode in QR"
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
                        disabled={qrProcessing}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] hover:border-white/[0.26]"
                      >
                        {qrProcessing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>{newQrImageUrl ? 'Replace QR image' : 'Upload QR image'}</span>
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
                      onChange={(event) => {
                        setNewQrImageUrl(event.target.value);
                        setFormError('');
                      }}
                      placeholder="Or paste QR image URL (https://...)"
                      aria-label="New QR image URL"
                      className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-xs text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {formError && <p className="text-xs text-[#F87171]">{formError}</p>}

              <button
                type="submit"
                disabled={adding || qrProcessing}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#F4F4F5] px-4 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                {adding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{adding ? 'Adding...' : 'Add channel'}</span>
              </button>
            </form>
          </section>
        </div>

        {/* Drawer footer */}
        <div className="flex items-center justify-between border-t border-white/[0.08] px-6 py-4">
          <button
            type="button"
            onClick={handleResetClick}
            disabled={resetting}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors disabled:opacity-50 ${
              confirmReset
                ? 'bg-red-500/15 text-[#F87171] hover:bg-red-500/25'
                : 'text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            {resetting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" />
            )}
            <span>{confirmReset ? 'Confirm reset' : 'Reset defaults'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg border border-white/[0.14] px-4 text-xs font-medium text-[#F4F4F5] transition-colors hover:border-white/[0.28]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
