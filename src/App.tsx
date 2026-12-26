import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  LayoutGrid,
  List,
  Maximize2,
  Pencil,
  Plus,
} from 'lucide-react';
import {
  DEFAULT_PROFILE,
  DEFAULT_SOCIALS,
  formatDisplayUrl,
  resolveQrPayload,
} from './data/defaultSocials';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  deleteUserSocial,
  loadLocalProfile,
  loadLocalSocials,
  reorderUserSocials,
  resetUserToDefaults,
  saveLocalProfile,
  saveLocalSocials,
  saveUserProfile,
  saveUserSocial,
  userPagePath,
  userSocialsPath,
} from './services/konekStore';
import { KonekMark, PlatformIcon } from './components/PlatformIcon';
import { SocialCard } from './components/SocialCard';
import { QrModal } from './components/QrModal';
import { QrDisplay } from './components/QrDisplay';
import { EditChannelModal } from './components/EditChannelModal';
import { ManageLinksDrawer } from './components/ManageLinksDrawer';
import type {
  BrandProfile,
  QrMode,
  QrPreviewTarget,
  SocialLinkItem,
  SocialPlatform,
} from './types/social';

const STORAGE_KEY_VIEW = 'konek_view_v1';

type ViewMode = 'grid' | 'list';

function loadViewMode(): ViewMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VIEW);
    if (raw === 'list' || raw === 'grid') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'grid';
}

function getSharedUidFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('p')?.trim() ?? '';
  if (raw && /^[a-zA-Z0-9_-]{1,128}$/.test(raw)) {
    return raw;
  }
  return null;
}

function mapSocialDoc(id: string, data: Record<string, unknown>, fallbackOrder: number): SocialLinkItem {
  const qrMode: QrMode =
    data.qrMode === 'custom_value' || data.qrMode === 'custom_image'
      ? data.qrMode
      : 'auto';
  return {
    id,
    platform: (typeof data.platform === 'string' ? data.platform : 'website') as SocialPlatform,
    label: typeof data.label === 'string' ? data.label : 'Link',
    handle: typeof data.handle === 'string' ? data.handle : '',
    url: typeof data.url === 'string' ? data.url : 'https://konek.co',
    qrMode,
    qrValue: typeof data.qrValue === 'string' ? data.qrValue : '',
    qrImageUrl: typeof data.qrImageUrl === 'string' ? data.qrImageUrl : '',
    visible: data.visible !== false,
    order: typeof data.order === 'number' ? data.order : fallbackOrder,
  };
}

interface SocialRowProps {
  item: SocialLinkItem;
  readOnly?: boolean;
  onExpand: (target: QrPreviewTarget) => void;
  onEdit?: (item: SocialLinkItem) => void;
}

function SocialRow({ item, readOnly = false, onExpand, onEdit }: SocialRowProps) {
  const [copied, setCopied] = useState(false);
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
    <article className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-4 transition-colors duration-200 hover:border-white/[0.18] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={handleExpand}
          aria-label={`Enlarge ${item.label} QR code`}
          className="shrink-0 rounded-xl bg-white p-2 transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
        >
          <QrDisplay
            value={qrPayload}
            imageUrl={customImageUrl}
            size={76}
            alt={`${item.label} QR code`}
          />
        </button>

        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-[#F4F4F5]">
            <PlatformIcon platform={item.platform} className="h-4 w-4 shrink-0" />
            <h2 className="truncate font-display text-lg font-semibold tracking-tight">
              {item.label}
            </h2>
          </div>
          {item.handle && (
            <p className="truncate text-sm text-[#D4D4D8]">{item.handle}</p>
          )}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-xs text-[#A1A1AA] underline-offset-4 hover:text-[#F4F4F5] hover:underline"
          >
            {displayUrl}
          </a>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F4F4F5] px-4 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] sm:flex-initial"
        >
          <span>Open link</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
        {!readOnly && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={`Edit ${item.label} link and QR code`}
            title="Edit link & QR"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.1] text-[#D4D4D8] transition-colors hover:border-white/[0.22] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${item.label} link`}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
            copied
              ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FBBF24]'
              : 'border-white/[0.1] text-[#D4D4D8] hover:border-white/[0.22] hover:text-white'
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={handleExpand}
          aria-label={`Enlarge ${item.label} QR code`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.1] text-[#D4D4D8] transition-colors hover:border-white/[0.22] hover:text-white"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}

export default function App() {
  const [sharedUid, setSharedUid] = useState<string | null>(() => getSharedUidFromUrl());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [profile, setProfile] = useState<BrandProfile>(() =>
    getSharedUidFromUrl() ? DEFAULT_PROFILE : loadLocalProfile()
  );
  const [socials, setSocials] = useState<SocialLinkItem[]>(() =>
    getSharedUidFromUrl() ? [] : loadLocalSocials()
  );
  const [isCloudInitialized, setIsCloudInitialized] = useState(false);
  const [sharedLoading, setSharedLoading] = useState(() => Boolean(getSharedUidFromUrl()));
  const [sharedNotFound, setSharedNotFound] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(loadViewMode);
  const [activeQr, setActiveQr] = useState<QrPreviewTarget | null>(null);
  const [editingChannel, setEditingChannel] = useState<SocialLinkItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFocus, setDrawerFocus] = useState<'profile' | 'channels'>('profile');
  const [syncError, setSyncError] = useState('');

  const isViewingSomeoneElse = Boolean(sharedUid && (!user || sharedUid !== user.uid));
  const canEdit = !isViewingSomeoneElse;

  const personalShareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    if (user) {
      return `${window.location.origin}/?p=${encodeURIComponent(user.uid)}`;
    }
    if (sharedUid) {
      return `${window.location.origin}/?p=${encodeURIComponent(sharedUid)}`;
    }
    return window.location.origin;
  }, [user, sharedUid]);

  const visibleSocials = useMemo(
    () => socials.filter((item) => item.visible),
    [socials]
  );

  // Sync browser back/forward navigation for ?p=<uid>
  useEffect(() => {
    function handlePopState() {
      setSharedUid(getSharedUidFromUrl());
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auth readiness gate + connectivity check
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load data for the active mode:
  // 1) Read-only shared page (?p=<otherUid>)
  // 2) Signed-in user's own private cloud page (users/{uid})
  // 3) Signed-out guest's private browser-only workspace (localStorage)
  useEffect(() => {
    if (!authReady) return;

    setSyncError('');
    setSharedNotFound(false);

    // Mode 1: Viewing another person's shared link (read-only)
    if (sharedUid && (!user || sharedUid !== user.uid)) {
      let cancelled = false;
      setSharedLoading(true);
      setIsCloudInitialized(false);

      async function fetchSharedPage(targetUid: string) {
        try {
          const pageSnap = await getDoc(doc(db, 'users', targetUid, 'page', 'main'));
          if (cancelled) return;
          if (!pageSnap.exists()) {
            setSharedNotFound(true);
            setProfile(DEFAULT_PROFILE);
            setSocials([]);
            return;
          }
          const data = pageSnap.data();
          setProfile({
            name: typeof data.name === 'string' && data.name.trim() ? data.name : 'Konek',
            tagline: typeof data.tagline === 'string' ? data.tagline : '',
            photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
          });

          const socialsSnap = await getDocs(
            query(
              collection(db, 'users', targetUid, 'socials'),
              where('visible', '==', true),
              limit(50)
            )
          );
          if (cancelled) return;
          const items = socialsSnap.docs
            .map((docSnap, idx) => mapSocialDoc(docSnap.id, docSnap.data(), idx))
            .sort((a, b) => a.order - b.order);
          setSocials(items);
        } catch (error) {
          if (!cancelled) {
            setSyncError('Could not load this shared page right now.');
            handleFirestoreError(error, OperationType.GET, userPagePath(targetUid));
          }
        } finally {
          if (!cancelled) {
            setSharedLoading(false);
          }
        }
      }

      void fetchSharedPage(sharedUid);
      return () => {
        cancelled = true;
      };
    }

    setSharedLoading(false);

    // Mode 2: Signed-in owner viewing their own personal cloud page
    if (user) {
      const uid = user.uid;
      let hasCloudProfile = false;

      const unsubProfile = onSnapshot(
        doc(db, 'users', uid, 'page', 'main'),
        (snapshot) => {
          if (snapshot.exists()) {
            hasCloudProfile = true;
            setIsCloudInitialized(true);
            const data = snapshot.data();
            setProfile({
              name: typeof data.name === 'string' && data.name.trim() ? data.name : 'Konek',
              tagline: typeof data.tagline === 'string' ? data.tagline : '',
              photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
            });
          } else {
            hasCloudProfile = false;
            setIsCloudInitialized(false);
            setProfile(loadLocalProfile());
          }
        },
        (error) => {
          setSyncError('Could not sync your profile right now.');
          handleFirestoreError(error, OperationType.GET, userPagePath(uid));
        }
      );

      const unsubSocials = onSnapshot(
        query(collection(db, 'users', uid, 'socials'), limit(50)),
        (snapshot) => {
          if (!snapshot.empty) {
            const items = snapshot.docs
              .map((docSnap, idx) => mapSocialDoc(docSnap.id, docSnap.data(), idx))
              .sort((a, b) => a.order - b.order);
            setSocials(items);
            setIsCloudInitialized(true);
          } else if (hasCloudProfile) {
            setSocials([]);
          } else {
            setSocials(loadLocalSocials());
          }
        },
        (error) => {
          setSyncError('Could not sync your social channels right now.');
          handleFirestoreError(error, OperationType.LIST, userSocialsPath(uid));
        }
      );

      return () => {
        unsubProfile();
        unsubSocials();
      };
    }

    // Mode 3: Signed-out guest — private browser workspace only
    setIsCloudInitialized(false);
    setProfile(loadLocalProfile());
    setSocials(loadLocalSocials());
    return undefined;
  }, [authReady, user, sharedUid]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [profile.photoUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VIEW, viewMode);
    } catch {
      // Ignore storage write errors
    }
  }, [viewMode]);

  useEffect(() => {
    document.title = `${profile.name || 'Konek'} — Socials & QR Codes`;
  }, [profile.name]);

  function openDrawer(section: 'profile' | 'channels') {
    setDrawerFocus(section);
    setDrawerOpen(true);
  }

  function goToOwnPage() {
    window.history.pushState({}, '', '/');
    setSharedUid(null);
    setSharedNotFound(false);
    setSyncError('');
  }

  function openPageQr() {
    const shareTarget = personalShareUrl || window.location.href;
    setActiveQr({
      title: profile.name || 'Konek',
      subtitle: user ? 'Your personal socials page' : 'All social links on one page',
      url: shareTarget,
      qrValue: shareTarget,
    });
  }

  async function handleSignIn() {
    await signInWithGoogle();
  }

  async function handleSignOut() {
    await signOutUser();
    setDrawerOpen(false);
    setEditingChannel(null);
  }

  async function handleSaveProfile(nextProfile: BrandProfile) {
    setSyncError('');
    if (user) {
      await saveUserProfile(user.uid, nextProfile, socials, isCloudInitialized);
      setIsCloudInitialized(true);
      setProfile(nextProfile);
      return;
    }
    // Guest: private localStorage only (never touches anyone else)
    saveLocalProfile(nextProfile);
    setProfile(nextProfile);
  }

  async function handleSaveSocial(item: SocialLinkItem) {
    setSyncError('');
    if (user) {
      await saveUserSocial(user.uid, item, profile, socials, isCloudInitialized);
      setIsCloudInitialized(true);
      setSocials((prev) => {
        const exists = prev.some((entry) => entry.id === item.id);
        const updated = exists
          ? prev.map((entry) => (entry.id === item.id ? item : entry))
          : [...prev, item];
        return updated.sort((a, b) => a.order - b.order);
      });
      return;
    }
    const exists = socials.some((entry) => entry.id === item.id);
    const updated = (
      exists
        ? socials.map((entry) => (entry.id === item.id ? item : entry))
        : [...socials, item]
    ).sort((a, b) => a.order - b.order);
    saveLocalSocials(updated);
    setSocials(updated);
  }

  async function handleDeleteSocial(id: string) {
    setSyncError('');
    if (user) {
      await deleteUserSocial(user.uid, id, profile, socials, isCloudInitialized);
      setIsCloudInitialized(true);
      setSocials((prev) => prev.filter((entry) => entry.id !== id));
      return;
    }
    const updated = socials.filter((entry) => entry.id !== id);
    saveLocalSocials(updated);
    setSocials(updated);
  }

  async function handleReorderSocials(ordered: SocialLinkItem[]) {
    setSyncError('');
    const reindexed = ordered.map((item, idx) => ({ ...item, order: idx }));
    setSocials(reindexed);
    if (user) {
      await reorderUserSocials(user.uid, reindexed, profile, isCloudInitialized);
      setIsCloudInitialized(true);
      return;
    }
    saveLocalSocials(reindexed);
  }

  async function handleResetDefaults() {
    setSyncError('');
    if (user) {
      await resetUserToDefaults(user.uid);
      setIsCloudInitialized(true);
    } else {
      saveLocalProfile(DEFAULT_PROFILE);
      saveLocalSocials(DEFAULT_SOCIALS);
    }
    setProfile(DEFAULT_PROFILE);
    setSocials(DEFAULT_SOCIALS);
  }

  const brandName = profile.name.trim() || 'Konek';
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F5]">
      {/* Minimal 3-zone top bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-8 px-5 sm:px-6">
          <a
            href="#top"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-lg font-bold tracking-tight text-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <KonekMark className="h-5 w-5 text-[#F59E0B]" />
            <span>{brandName}</span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-[#A1A1AA] sm:flex"
          >
            <a
              href="#channels"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F4F4F5]"
            >
              Channels
            </a>
            <button
              type="button"
              onClick={openPageQr}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F4F4F5]"
            >
              Page QR
            </button>
          </nav>

          {canEdit ? (
            <button
              type="button"
              onClick={() => openDrawer('profile')}
              className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-white/[0.14] bg-white/[0.04] px-4 text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-white/[0.28] hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              Edit page
            </button>
          ) : (
            <button
              type="button"
              onClick={goToOwnPage}
              className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#F4F4F5] px-4 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              Create yours
            </button>
          )}
        </div>
      </header>

      <main id="top" className="mx-auto max-w-5xl px-5 pb-20 pt-12 sm:px-6 sm:pt-14">
        {syncError && (
          <div
            role="alert"
            className="mx-auto mb-8 max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-xs text-[#FCA5A5]"
          >
            {syncError}
          </div>
        )}

        {sharedLoading ? (
          <div className="mx-auto max-w-md py-20 text-center text-sm text-[#A1A1AA]">
            Loading page...
          </div>
        ) : sharedNotFound ? (
          <div className="mx-auto max-w-md rounded-2xl border border-white/[0.1] bg-[#111114] px-6 py-12 text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F4F5]">
              Page not found
            </h1>
            <p className="mt-3 text-sm text-[#A1A1AA]">
              This link has not been published yet. You can create your own page with
              custom QR codes and links.
            </p>
            <button
              type="button"
              onClick={goToOwnPage}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#F4F4F5] px-5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B]"
            >
              Create your own page
            </button>
          </div>
        ) : (
          <>
            {/* Centered brand intro with profile picture */}
            <section className="mx-auto mb-12 max-w-2xl text-center">
              <div className="mb-5 flex justify-center">
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => openDrawer('profile')}
                    aria-label="Change profile picture"
                    title="Change profile picture"
                    className="group relative h-24 w-24 overflow-hidden rounded-full border border-white/[0.14] bg-[#141418] transition-colors duration-200 hover:border-[#F59E0B]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
                  >
                    {profile.photoUrl && !avatarFailed ? (
                      <img
                        src={profile.photoUrl}
                        alt={brandName}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#F59E0B]">
                        <KonekMark className="h-10 w-10" />
                      </div>
                    )}

                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Camera className="h-5 w-5 text-white" />
                    </span>
                  </button>
                ) : (
                  <div className="h-24 w-24 overflow-hidden rounded-full border border-white/[0.14] bg-[#141418]">
                    {profile.photoUrl && !avatarFailed ? (
                      <img
                        src={profile.photoUrl}
                        alt={brandName}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#F59E0B]">
                        <KonekMark className="h-10 w-10" />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <h1 className="font-display text-[clamp(2.5rem,5vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-balance text-[#FAFAFA]">
                {brandName}
              </h1>

              {profile.tagline && (
                <p className="mx-auto mt-4 max-w-lg text-[16px] leading-relaxed text-[#A1A1AA]">
                  {profile.tagline}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[13px] text-[#71717A]">
                <span className="tabular-nums">
                  {visibleSocials.length}{' '}
                  {visibleSocials.length === 1 ? 'channel' : 'channels'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isViewingSomeoneElse
                    ? 'View-only shared page'
                    : user
                      ? 'Saved to your account'
                      : 'Private to this browser'}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <button
                  type="button"
                  onClick={openPageQr}
                  className="hidden underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F4F4F5] hover:decoration-white/60 sm:inline"
                >
                  Share this page
                </button>
              </div>
            </section>

            {/* Channels toolbar & grid/list */}
            <section id="channels" className="scroll-mt-24">
              {visibleSocials.length > 0 && (
                <div className="mb-6 flex items-center justify-between gap-4">
                  <p className="text-sm font-medium text-[#D4D4D8]">
                    Social channels
                  </p>

                  <div
                    role="group"
                    aria-label="Layout view"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111114] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-pressed={viewMode === 'grid'}
                      className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-white/[0.12] text-[#F4F4F5]'
                          : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      aria-pressed={viewMode === 'list'}
                      className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors ${
                        viewMode === 'list'
                          ? 'bg-white/[0.12] text-[#F4F4F5]'
                          : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                      <span>List</span>
                    </button>
                  </div>
                </div>
              )}

              {visibleSocials.length === 0 ? (
                <div className="mx-auto max-w-md rounded-2xl border border-dashed border-white/[0.14] bg-[#111114] px-6 py-12 text-center">
                  <p className="font-display text-lg font-semibold text-[#F4F4F5]">
                    No visible channels
                  </p>
                  <p className="mt-2 text-sm text-[#A1A1AA]">
                    {canEdit
                      ? 'Add a social link or unhide an existing one to display its QR code here.'
                      : 'This page does not have any public channels yet.'}
                  </p>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openDrawer('channels')}
                      className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#F4F4F5] px-5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add a link</span>
                    </button>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleSocials.map((item) => (
                    <SocialCard
                      key={item.id}
                      brandName={brandName}
                      item={item}
                      readOnly={!canEdit}
                      onExpand={setActiveQr}
                      onEdit={canEdit ? setEditingChannel : undefined}
                    />
                  ))}
                </div>
              ) : (
                <div className="mx-auto flex max-w-3xl flex-col gap-3.5">
                  {visibleSocials.map((item) => (
                    <SocialRow
                      key={item.id}
                      item={item}
                      readOnly={!canEdit}
                      onExpand={setActiveQr}
                      onEdit={canEdit ? setEditingChannel : undefined}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Quiet footer */}
      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 py-7 text-[13px] text-[#71717A] sm:flex-row sm:px-6">
          <p className="tabular-nums">
            © {currentYear} {brandName}
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={openPageQr}
              className="transition-colors hover:text-[#F4F4F5]"
            >
              Page QR
            </button>
            {canEdit ? (
              <button
                type="button"
                onClick={() => openDrawer('profile')}
                className="transition-colors hover:text-[#F4F4F5]"
              >
                Edit page
              </button>
            ) : (
              <button
                type="button"
                onClick={goToOwnPage}
                className="transition-colors hover:text-[#F4F4F5]"
              >
                Create yours
              </button>
            )}
          </div>
        </div>
      </footer>

      <QrModal
        brandName={brandName}
        target={activeQr}
        onClose={() => setActiveQr(null)}
      />

      {canEdit && (
        <>
          <EditChannelModal
            item={editingChannel}
            onClose={() => setEditingChannel(null)}
            onSave={handleSaveSocial}
            onDelete={handleDeleteSocial}
          />

          <ManageLinksDrawer
            isOpen={drawerOpen}
            focusSection={drawerFocus}
            user={user}
            shareUrl={user ? personalShareUrl : ''}
            profile={profile}
            socials={socials}
            onClose={() => setDrawerOpen(false)}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSaveProfile={handleSaveProfile}
            onSaveSocial={handleSaveSocial}
            onDeleteSocial={handleDeleteSocial}
            onReorderSocials={handleReorderSocials}
            onEditChannel={(item) => setEditingChannel(item)}
            onResetDefaults={handleResetDefaults}
          />
        </>
      )}
    </div>
  );
}
