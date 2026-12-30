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
  DEFAULT_BLOCKS,
  DEFAULT_PROFILE,
  DEFAULT_SOCIALS,
  coerceProfile,
  formatDisplayUrl,
  resolveQrPayload,
} from './data/defaultSocials';
import {
  THEME_PRESETS,
  getAvatarRadiusClass,
  getCardSurfaceStyle,
  getFontClass,
  getPageBackgroundStyle,
  getPatternStyle,
  isLightHex,
  resolveEffectiveTheme,
} from './data/themes';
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
  deleteUserBlock,
  deleteUserSocial,
  loadLocalBlocks,
  loadLocalProfile,
  loadLocalSocials,
  reorderUserBlocks,
  reorderUserSocials,
  resetUserToDefaults,
  saveLocalBlocks,
  saveLocalProfile,
  saveLocalSocials,
  saveUserBlock,
  saveUserProfile,
  saveUserSocial,
  userBlocksPath,
  userPagePath,
  userSocialsPath,
} from './services/konekStore';
import { KonekMark, PlatformIcon } from './components/PlatformIcon';
import { SocialCard } from './components/SocialCard';
import { QrModal } from './components/QrModal';
import { QrDisplay } from './components/QrDisplay';
import { PageBlockCard } from './components/PageBlockCard';
import { EditChannelModal } from './components/EditChannelModal';
import { EditBlockModal } from './components/EditBlockModal';
import { ManageLinksDrawer, type DrawerTab } from './components/ManageLinksDrawer';
import type {
  BlockAlign,
  BlockPlacement,
  BlockType,
  BrandProfile,
  CardStyle,
  CustomDesign,
  FontStyle,
  ImageAspect,
  PageBlockItem,
  QrMode,
  QrPreviewTarget,
  SocialLinkItem,
  SocialPlatform,
} from './types/social';
import type { ThemeTokens } from './data/themes';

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

function mapBlockDoc(id: string, data: Record<string, unknown>, fallbackOrder: number): PageBlockItem {
  const validTypes = new Set(['text', 'image', 'quote', 'callout', 'divider']);
  const type = typeof data.type === 'string' && validTypes.has(data.type)
    ? (data.type as BlockType)
    : 'text';
  const placement: BlockPlacement = data.placement === 'below' ? 'below' : 'above';
  const validAspects = new Set(['wide', 'square', 'portrait', 'auto']);
  const imageAspect = typeof data.imageAspect === 'string' && validAspects.has(data.imageAspect)
    ? (data.imageAspect as ImageAspect)
    : 'wide';
  const align: BlockAlign = data.align === 'left' ? 'left' : 'center';

  return {
    id,
    type,
    placement,
    title: typeof data.title === 'string' ? data.title : '',
    body: typeof data.body === 'string' ? data.body : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    imageAspect,
    linkUrl: typeof data.linkUrl === 'string' ? data.linkUrl : '',
    align,
    bgColor: typeof data.bgColor === 'string' ? data.bgColor : '',
    textColor: typeof data.textColor === 'string' ? data.textColor : '',
    visible: data.visible !== false,
    order: typeof data.order === 'number' ? data.order : fallbackOrder,
  };
}

interface SocialRowProps {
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

function SocialRow({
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
}: SocialRowProps) {
  const [copied, setCopied] = useState(false);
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
      className="flex flex-col gap-4 p-4 transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between"
      style={surfaceStyle}
    >
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={handleExpand}
          aria-label={`Enlarge ${item.label} QR code`}
          className="shrink-0 rounded-xl p-2 transition-transform duration-150 hover:scale-[1.03]"
          style={{ backgroundColor: qrBgColor }}
        >
          <QrDisplay
            value={qrPayload}
            imageUrl={customImageUrl}
            size={76}
            alt={`${item.label} QR code`}
            fgColor={qrFgColor}
            bgColor={qrBgColor}
          />
        </button>

        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2" style={{ color: theme.text }}>
            <PlatformIcon platform={item.platform} className="h-4 w-4 shrink-0" />
            <h2 className={`truncate ${fontClass} text-lg font-semibold tracking-tight`}>
              {item.label}
            </h2>
          </div>
          {item.handle && (
            <p className="truncate text-sm" style={{ color: theme.muted }}>
              {item.handle}
            </p>
          )}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-xs underline-offset-4 hover:underline"
            style={{ color: theme.subtle }}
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
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-opacity hover:opacity-90 sm:flex-initial"
          style={{ backgroundColor: accentColor, color: btnTextOnAccent }}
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border opacity-85 hover:opacity-100"
            style={{ borderColor: theme.borderStrong, color: theme.text }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${item.label} link`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border opacity-85 hover:opacity-100"
          style={{
            borderColor: copied ? accentColor : theme.borderStrong,
            color: copied ? accentColor : theme.text,
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={handleExpand}
          aria-label={`Enlarge ${item.label} QR code`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border opacity-85 hover:opacity-100"
          style={{ borderColor: theme.borderStrong, color: theme.text }}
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
  const [previewProfile, setPreviewProfile] = useState<BrandProfile | null>(null);
  const [socials, setSocials] = useState<SocialLinkItem[]>(() =>
    getSharedUidFromUrl() ? [] : loadLocalSocials()
  );
  const [blocks, setBlocks] = useState<PageBlockItem[]>(() =>
    getSharedUidFromUrl() ? [] : loadLocalBlocks()
  );

  const [isCloudInitialized, setIsCloudInitialized] = useState(false);
  const [sharedLoading, setSharedLoading] = useState(() => Boolean(getSharedUidFromUrl()));
  const [sharedNotFound, setSharedNotFound] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(loadViewMode);
  const [activeQr, setActiveQr] = useState<QrPreviewTarget | null>(null);
  const [editingChannel, setEditingChannel] = useState<SocialLinkItem | null>(null);
  const [editingBlock, setEditingBlock] = useState<PageBlockItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('profile');
  const [syncError, setSyncError] = useState('');

  const activeProfile = previewProfile ?? profile;
  const baseTheme = THEME_PRESETS[activeProfile.theme] ?? THEME_PRESETS.obsidian;
  const activeTheme = resolveEffectiveTheme(baseTheme, activeProfile.design);
  const pageBgStyle = getPageBackgroundStyle(baseTheme, activeProfile.design);
  const patternStyle = getPatternStyle(
    activeProfile.design.bgPattern,
    activeProfile.design.patternOpacity,
    activeTheme.isLight
  );
  const activeAccent = activeProfile.accentColor || activeTheme.defaultAccent;
  const activeFontClass = getFontClass(activeProfile.fontStyle);
  const avatarRadius = getAvatarRadiusClass(activeProfile.avatarShape);
  const isLeftHeader = activeProfile.design.headerAlign === 'left';
  const gridColsClass =
    activeProfile.design.gridColumns === 1
      ? 'grid-cols-1 max-w-xl mx-auto'
      : activeProfile.design.gridColumns === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  const isViewingSomeoneElse = Boolean(sharedUid && (!user || sharedUid !== user.uid));
  const canEdit = !isViewingSomeoneElse;

  const personalShareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    if (user) return `${window.location.origin}/?p=${encodeURIComponent(user.uid)}`;
    if (sharedUid) return `${window.location.origin}/?p=${encodeURIComponent(sharedUid)}`;
    return window.location.origin;
  }, [user, sharedUid]);

  const visibleSocials = useMemo(() => socials.filter((item) => item.visible), [socials]);
  const aboveBlocks = useMemo(
    () => blocks.filter((b) => b.visible && b.placement === 'above').sort((a, b) => a.order - b.order),
    [blocks]
  );
  const belowBlocks = useMemo(
    () => blocks.filter((b) => b.visible && b.placement === 'below').sort((a, b) => a.order - b.order),
    [blocks]
  );

  useEffect(() => {
    function handlePopState() {
      setSharedUid(getSharedUidFromUrl());
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    setSyncError('');
    setSharedNotFound(false);
    setPreviewProfile(null);

    if (sharedUid && (!user || sharedUid !== user.uid)) {
      let cancelled = false;
      setSharedLoading(true);
      setIsCloudInitialized(false);

      async function fetchShared(targetUid: string) {
        try {
          const pageSnap = await getDoc(doc(db, 'users', targetUid, 'page', 'main'));
          if (cancelled) return;
          if (!pageSnap.exists()) {
            setSharedNotFound(true);
            setProfile(DEFAULT_PROFILE);
            setSocials([]);
            setBlocks([]);
            return;
          }
          setProfile(coerceProfile(pageSnap.data()));

          const [socialsSnap, blocksSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, 'users', targetUid, 'socials'),
                where('visible', '==', true),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(db, 'users', targetUid, 'blocks'),
                where('visible', '==', true),
                limit(30)
              )
            ),
          ]);
          if (cancelled) return;
          setSocials(
            socialsSnap.docs
              .map((docSnap, idx) => mapSocialDoc(docSnap.id, docSnap.data(), idx))
              .sort((a, b) => a.order - b.order)
          );
          setBlocks(
            blocksSnap.docs
              .map((docSnap, idx) => mapBlockDoc(docSnap.id, docSnap.data(), idx))
              .sort((a, b) => a.order - b.order)
          );
        } catch (error) {
          if (!cancelled) {
            setSyncError('Could not load this shared page right now.');
            handleFirestoreError(error, OperationType.GET, userPagePath(targetUid));
          }
        } finally {
          if (!cancelled) setSharedLoading(false);
        }
      }

      void fetchShared(sharedUid);
      return () => {
        cancelled = true;
      };
    }

    setSharedLoading(false);

    if (user) {
      const uid = user.uid;
      let hasCloudProfile = false;

      const unsubProfile = onSnapshot(
        doc(db, 'users', uid, 'page', 'main'),
        (snapshot) => {
          if (snapshot.exists()) {
            hasCloudProfile = true;
            setIsCloudInitialized(true);
            setProfile(coerceProfile(snapshot.data()));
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
            setSocials(
              snapshot.docs
                .map((docSnap, idx) => mapSocialDoc(docSnap.id, docSnap.data(), idx))
                .sort((a, b) => a.order - b.order)
            );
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

      const unsubBlocks = onSnapshot(
        query(collection(db, 'users', uid, 'blocks'), limit(30)),
        (snapshot) => {
          if (!snapshot.empty) {
            setBlocks(
              snapshot.docs
                .map((docSnap, idx) => mapBlockDoc(docSnap.id, docSnap.data(), idx))
                .sort((a, b) => a.order - b.order)
            );
            setIsCloudInitialized(true);
          } else if (hasCloudProfile) {
            setBlocks([]);
          } else {
            setBlocks(loadLocalBlocks());
          }
        },
        (error) => {
          setSyncError('Could not sync your custom blocks right now.');
          handleFirestoreError(error, OperationType.LIST, userBlocksPath(uid));
        }
      );

      return () => {
        unsubProfile();
        unsubSocials();
        unsubBlocks();
      };
    }

    setIsCloudInitialized(false);
    setProfile(loadLocalProfile());
    setSocials(loadLocalSocials());
    setBlocks(loadLocalBlocks());
    return undefined;
  }, [authReady, user, sharedUid]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [activeProfile.photoUrl]);

  useEffect(() => {
    setBannerFailed(false);
  }, [activeProfile.bannerUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VIEW, viewMode);
    } catch {
      // Ignore storage write errors
    }
  }, [viewMode]);

  useEffect(() => {
    document.title = `${activeProfile.name || 'Konek'} — Socials & QR Codes`;
  }, [activeProfile.name]);

  function openDrawer(tab: DrawerTab) {
    setDrawerTab(tab);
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
      title: activeProfile.name || 'Konek',
      subtitle: user ? 'Your personal socials page' : 'All social links on one page',
      url: shareTarget,
      qrValue: shareTarget,
      qrFgColor: activeProfile.qrFgColor,
      qrBgColor: activeProfile.design.qrBgColor,
    });
  }

  function handleCreateBlock(type: BlockType) {
    const draftBlock: PageBlockItem = {
      id: `block-${type}-${Date.now()}`,
      type,
      placement: type === 'image' ? 'above' : 'below',
      title: '',
      body: '',
      imageUrl: '',
      imageAspect: 'wide',
      linkUrl: '',
      align: 'center',
      bgColor: '',
      textColor: '',
      visible: true,
      order: blocks.length,
    };
    setEditingBlock(draftBlock);
  }

  async function handleSaveProfile(nextProfile: BrandProfile) {
    setSyncError('');
    if (user) {
      await saveUserProfile(user.uid, nextProfile, socials, blocks, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      saveLocalProfile(nextProfile);
    }
    setProfile(nextProfile);
    setPreviewProfile(null);
  }

  async function handleSaveSocial(item: SocialLinkItem) {
    setSyncError('');
    if (user) {
      await saveUserSocial(user.uid, item, profile, socials, blocks, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      const exists = socials.some((entry) => entry.id === item.id);
      const updated = (
        exists ? socials.map((e) => (e.id === item.id ? item : e)) : [...socials, item]
      ).sort((a, b) => a.order - b.order);
      saveLocalSocials(updated);
    }
    setSocials((prev) => {
      const exists = prev.some((entry) => entry.id === item.id);
      return (exists ? prev.map((e) => (e.id === item.id ? item : e)) : [...prev, item]).sort(
        (a, b) => a.order - b.order
      );
    });
  }

  async function handleDeleteSocial(id: string) {
    setSyncError('');
    if (user) {
      await deleteUserSocial(user.uid, id, profile, socials, blocks, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      saveLocalSocials(socials.filter((e) => e.id !== id));
    }
    setSocials((prev) => prev.filter((e) => e.id !== id));
  }

  async function handleReorderSocials(ordered: SocialLinkItem[]) {
    const reindexed = ordered.map((item, idx) => ({ ...item, order: idx }));
    setSocials(reindexed);
    if (user) {
      await reorderUserSocials(user.uid, reindexed, profile, blocks, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      saveLocalSocials(reindexed);
    }
  }

  async function handleSaveBlock(block: PageBlockItem) {
    setSyncError('');
    if (user) {
      await saveUserBlock(user.uid, block, profile, socials, blocks, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      const exists = blocks.some((e) => e.id === block.id);
      const updated = (
        exists ? blocks.map((e) => (e.id === block.id ? block : e)) : [...blocks, block]
      ).sort((a, b) => a.order - b.order);
      saveLocalBlocks(updated);
    }
    setBlocks((prev) => {
      const exists = prev.some((e) => e.id === block.id);
      return (exists ? prev.map((e) => (e.id === block.id ? block : e)) : [...prev, block]).sort(
        (a, b) => a.order - b.order
      );
    });
  }

  async function handleDeleteBlock(id: string) {
    setSyncError('');
    if (user) {
      await deleteUserBlock(user.uid, id, profile, socials, blocks, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      saveLocalBlocks(blocks.filter((e) => e.id !== id));
    }
    setBlocks((prev) => prev.filter((e) => e.id !== id));
  }

  async function handleReorderBlocks(ordered: PageBlockItem[]) {
    const reindexed = ordered.map((block, idx) => ({ ...block, order: idx }));
    setBlocks(reindexed);
    if (user) {
      await reorderUserBlocks(user.uid, reindexed, profile, socials, isCloudInitialized);
      setIsCloudInitialized(true);
    } else {
      saveLocalBlocks(reindexed);
    }
  }

  async function handleResetDefaults() {
    setSyncError('');
    if (user) {
      await resetUserToDefaults(user.uid);
      setIsCloudInitialized(true);
    } else {
      saveLocalProfile(DEFAULT_PROFILE);
      saveLocalSocials(DEFAULT_SOCIALS);
      saveLocalBlocks(DEFAULT_BLOCKS);
    }
    setProfile(DEFAULT_PROFILE);
    setPreviewProfile(null);
    setSocials(DEFAULT_SOCIALS);
    setBlocks(DEFAULT_BLOCKS);
  }

  const brandName = activeProfile.name.trim() || 'Konek';
  const currentYear = new Date().getFullYear();

  return (
    <div
      className="relative min-h-screen transition-colors duration-200"
      style={{ ...pageBgStyle, color: activeTheme.text }}
    >
      {/* Optional custom geometric pattern overlay */}
      {patternStyle && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={patternStyle}
        />
      )}

      {/* Optional full-page aesthetic background photo with scrim & blur */}
      {activeProfile.backgroundImageUrl && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            src={activeProfile.backgroundImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full scale-105 object-cover"
            style={{
              filter: activeProfile.bgBlur > 0 ? `blur(${activeProfile.bgBlur}px)` : undefined,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: `rgba(${activeTheme.scrimBase}, ${activeProfile.bgDim / 100})`,
            }}
          />
        </div>
      )}

      {/* Content layer */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Minimal 3-zone top bar */}
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-md"
          style={{
            borderColor: activeTheme.border,
            backgroundColor: activeTheme.headerBg,
          }}
        >
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-8 px-5 sm:px-6">
            <a
              href="#top"
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap ${activeFontClass} text-lg font-bold tracking-tight`}
              style={{ color: activeTheme.text }}
            >
              <span className="inline-flex" style={{ color: activeAccent }}>
                <KonekMark className="h-5 w-5" />
              </span>
              <span>{brandName}</span>
            </a>

            <nav
              aria-label="Primary"
              className="hidden items-center gap-6 text-sm font-medium sm:flex"
              style={{ color: activeTheme.muted }}
            >
              <a
                href="#channels"
                className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-100"
              >
                Channels
              </a>
              <button
                type="button"
                onClick={openPageQr}
                className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-100"
              >
                Page QR
              </button>
            </nav>

            {canEdit ? (
              <button
                type="button"
                onClick={() => openDrawer('design')}
                className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-4 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  borderColor: activeTheme.borderStrong,
                  backgroundColor: activeTheme.surfaceSoft,
                  color: activeTheme.text,
                }}
              >
                Customize
              </button>
            ) : (
              <button
                type="button"
                onClick={goToOwnPage}
                className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: activeTheme.btnBg,
                  color: activeTheme.btnText,
                }}
              >
                Create yours
              </button>
            )}
          </div>
        </header>

        <main id="top" className="mx-auto w-full max-w-5xl flex-1 px-5 pb-20 pt-10 sm:px-6 sm:pt-12">
          {syncError && (
            <div
              role="alert"
              className="mx-auto mb-8 max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-xs text-[#FCA5A5]"
            >
              {syncError}
            </div>
          )}

          {sharedLoading ? (
            <div
              className="mx-auto max-w-md py-20 text-center text-sm"
              style={{ color: activeTheme.muted }}
            >
              Loading page...
            </div>
          ) : sharedNotFound ? (
            <div
              className="mx-auto max-w-md rounded-2xl border px-6 py-12 text-center"
              style={{ borderColor: activeTheme.border, backgroundColor: activeTheme.surface }}
            >
              <h1 className={`${activeFontClass} text-2xl font-bold tracking-tight`}>
                Page not found
              </h1>
              <p className="mt-3 text-sm" style={{ color: activeTheme.muted }}>
                This link has not been published yet. You can build and customize your own page.
              </p>
              <button
                type="button"
                onClick={goToOwnPage}
                className="mt-6 inline-flex h-10 items-center justify-center rounded-lg px-5 text-sm font-semibold"
                style={{ backgroundColor: activeTheme.btnBg, color: activeTheme.btnText }}
              >
                Create your own page
              </button>
            </div>
          ) : (
            <>
              {/* Optional Cover Banner */}
              {activeProfile.bannerUrl && !bannerFailed && (
                <div
                  className="mb-[-48px] overflow-hidden rounded-2xl border"
                  style={{ borderColor: activeTheme.border }}
                >
                  <img
                    src={activeProfile.bannerUrl}
                    alt={`${brandName} cover`}
                    referrerPolicy="no-referrer"
                    onError={() => setBannerFailed(true)}
                    className="h-44 w-full object-cover sm:h-56"
                  />
                </div>
              )}

              {/* Brand Intro */}
              <section
                className={`mb-12 ${isLeftHeader ? 'max-w-2xl text-left' : 'mx-auto max-w-2xl text-center'}`}
              >
                <div className={`mb-5 flex ${isLeftHeader ? 'justify-start' : 'justify-center'}`}>
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => openDrawer('profile')}
                      aria-label="Change profile picture"
                      title="Change profile picture"
                      className={`group relative h-24 w-24 overflow-hidden border-2 transition-transform duration-200 hover:scale-[1.03] ${avatarRadius}`}
                      style={{
                        borderColor: activeProfile.bannerUrl ? activeTheme.canvas : activeTheme.borderStrong,
                        backgroundColor: activeTheme.surface,
                      }}
                    >
                      {activeProfile.photoUrl && !avatarFailed ? (
                        <img
                          src={activeProfile.photoUrl}
                          alt={brandName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center"
                          style={{ color: activeAccent }}
                        >
                          <KonekMark className="h-10 w-10" />
                        </div>
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                        <Camera className="h-5 w-5 text-white" />
                      </span>
                    </button>
                  ) : (
                    <div
                      className={`h-24 w-24 overflow-hidden border-2 ${avatarRadius}`}
                      style={{
                        borderColor: activeProfile.bannerUrl ? activeTheme.canvas : activeTheme.borderStrong,
                        backgroundColor: activeTheme.surface,
                      }}
                    >
                      {activeProfile.photoUrl && !avatarFailed ? (
                        <img
                          src={activeProfile.photoUrl}
                          alt={brandName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center"
                          style={{ color: activeAccent }}
                        >
                          <KonekMark className="h-10 w-10" />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <h1
                  className={`${activeFontClass} text-[clamp(2.5rem,5vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-balance`}
                  style={{ color: activeTheme.text }}
                >
                  {brandName}
                </h1>

                {activeProfile.tagline && (
                  <p
                    className={`mt-4 max-w-lg whitespace-pre-line text-[16px] leading-relaxed ${
                      isLeftHeader ? '' : 'mx-auto'
                    }`}
                    style={{ color: activeTheme.muted }}
                  >
                    {activeProfile.tagline}
                  </p>
                )}

                <div
                  className={`mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] ${
                    isLeftHeader ? 'justify-start' : 'justify-center'
                  }`}
                  style={{ color: activeTheme.subtle }}
                >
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
                    className="hidden underline underline-offset-4 transition-opacity hover:opacity-100 sm:inline"
                    style={{ textDecorationColor: activeTheme.borderStrong }}
                  >
                    Share this page
                  </button>
                </div>
              </section>

              {/* Custom Aesthetic Blocks (Above socials) */}
              {aboveBlocks.length > 0 && (
                <div className="mb-12 space-y-5">
                  {aboveBlocks.map((block) => (
                    <PageBlockCard
                      key={block.id}
                      block={block}
                      theme={activeTheme}
                      fontStyle={activeProfile.fontStyle}
                      cardStyle={activeProfile.cardStyle}
                      design={activeProfile.design}
                      accentColor={activeAccent}
                      readOnly={!canEdit}
                      onEdit={canEdit ? setEditingBlock : undefined}
                    />
                  ))}
                </div>
              )}

              {/* Social Channels */}
              <section id="channels" className="scroll-mt-24">
                {visibleSocials.length > 0 && (
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <p className="text-sm font-medium" style={{ color: activeTheme.text }}>
                      Social channels
                    </p>

                    <div
                      role="group"
                      aria-label="Layout view"
                      className="inline-flex items-center gap-1 rounded-lg border p-1"
                      style={{
                        borderColor: activeTheme.border,
                        backgroundColor: activeTheme.surfaceSoft,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-pressed={viewMode === 'grid'}
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors"
                        style={{
                          backgroundColor: viewMode === 'grid' ? activeTheme.surface : 'transparent',
                          color: viewMode === 'grid' ? activeTheme.text : activeTheme.muted,
                        }}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        aria-pressed={viewMode === 'list'}
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors"
                        style={{
                          backgroundColor: viewMode === 'list' ? activeTheme.surface : 'transparent',
                          color: viewMode === 'list' ? activeTheme.text : activeTheme.muted,
                        }}
                      >
                        <List className="h-3.5 w-3.5" />
                        <span>List</span>
                      </button>
                    </div>
                  </div>
                )}

                {visibleSocials.length === 0 ? (
                  <div
                    className="mx-auto max-w-md rounded-2xl border border-dashed px-6 py-12 text-center"
                    style={{
                      borderColor: activeTheme.borderStrong,
                      backgroundColor: activeTheme.surfaceSoft,
                    }}
                  >
                    <p className={`${activeFontClass} text-lg font-semibold`}>
                      No visible channels
                    </p>
                    <p className="mt-2 text-sm" style={{ color: activeTheme.muted }}>
                      {canEdit
                        ? 'Add a social link or unhide an existing one to display its QR code here.'
                        : 'This page does not have any public channels yet.'}
                    </p>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openDrawer('socials')}
                        className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold"
                        style={{ backgroundColor: activeTheme.btnBg, color: activeTheme.btnText }}
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add a link</span>
                      </button>
                    )}
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className={`grid gap-5 ${gridColsClass}`}>
                    {visibleSocials.map((item) => (
                      <SocialCard
                        key={item.id}
                        brandName={brandName}
                        item={item}
                        theme={activeTheme}
                        fontStyle={activeProfile.fontStyle}
                        cardStyle={activeProfile.cardStyle}
                        design={activeProfile.design}
                        accentColor={activeAccent}
                        qrFgColor={activeProfile.qrFgColor}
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
                        theme={activeTheme}
                        fontStyle={activeProfile.fontStyle}
                        cardStyle={activeProfile.cardStyle}
                        design={activeProfile.design}
                        accentColor={activeAccent}
                        qrFgColor={activeProfile.qrFgColor}
                        readOnly={!canEdit}
                        onExpand={setActiveQr}
                        onEdit={canEdit ? setEditingChannel : undefined}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Custom Aesthetic Blocks (Below socials) */}
              {belowBlocks.length > 0 && (
                <div className="mt-12 space-y-5">
                  {belowBlocks.map((block) => (
                    <PageBlockCard
                      key={block.id}
                      block={block}
                      theme={activeTheme}
                      fontStyle={activeProfile.fontStyle}
                      cardStyle={activeProfile.cardStyle}
                      design={activeProfile.design}
                      accentColor={activeAccent}
                      readOnly={!canEdit}
                      onEdit={canEdit ? setEditingBlock : undefined}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </main>

        {/* Quiet footer */}
        <footer className="border-t" style={{ borderColor: activeTheme.border }}>
          <div
            className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 py-7 text-[13px] sm:flex-row sm:px-6"
            style={{ color: activeTheme.subtle }}
          >
            <p className="tabular-nums">
              © {currentYear} {brandName}
            </p>
            <div className="flex items-center gap-5">
              <button type="button" onClick={openPageQr} className="hover:opacity-100 opacity-80">
                Page QR
              </button>
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => openDrawer('design')}
                  className="hover:opacity-100 opacity-80"
                >
                  Customize
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goToOwnPage}
                  className="hover:opacity-100 opacity-80"
                >
                  Create yours
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>

      <QrModal brandName={brandName} target={activeQr} onClose={() => setActiveQr(null)} />

      {canEdit && (
        <>
          <EditChannelModal
            item={editingChannel}
            onClose={() => setEditingChannel(null)}
            onSave={handleSaveSocial}
            onDelete={handleDeleteSocial}
          />

          <EditBlockModal
            block={editingBlock}
            onClose={() => setEditingBlock(null)}
            onSave={handleSaveBlock}
            onDelete={handleDeleteBlock}
          />

          <ManageLinksDrawer
            isOpen={drawerOpen}
            initialTab={drawerTab}
            user={user}
            shareUrl={user ? personalShareUrl : ''}
            profile={profile}
            socials={socials}
            blocks={blocks}
            onClose={() => setDrawerOpen(false)}
            onSignIn={async () => {
              await signInWithGoogle();
            }}
            onSignOut={async () => {
              await signOutUser();
              setDrawerOpen(false);
              setEditingChannel(null);
              setEditingBlock(null);
            }}
            onPreviewProfile={setPreviewProfile}
            onSaveProfile={handleSaveProfile}
            onSaveSocial={handleSaveSocial}
            onDeleteSocial={handleDeleteSocial}
            onReorderSocials={handleReorderSocials}
            onEditChannel={setEditingChannel}
            onCreateBlock={handleCreateBlock}
            onEditBlock={setEditingBlock}
            onSaveBlock={handleSaveBlock}
            onDeleteBlock={handleDeleteBlock}
            onReorderBlocks={handleReorderBlocks}
            onResetDefaults={handleResetDefaults}
          />
        </>
      )}
    </div>
  );
}
