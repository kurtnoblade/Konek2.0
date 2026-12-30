import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ACTION_URL_REGEX,
  DEFAULT_BLOCKS,
  DEFAULT_CUSTOM_DESIGN,
  DEFAULT_PROFILE,
  DEFAULT_SOCIALS,
  HEX_COLOR_REGEX,
  LIMITS,
  OPTIONAL_ACTION_URL_REGEX,
  OPTIONAL_HEX_COLOR_REGEX,
  coerceProfile,
  isValidImageSource,
  normalizeUrl,
  sanitizeId,
} from '../data/defaultSocials';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { BrandProfile, PageBlockItem, SocialLinkItem } from '../types/social';

export function userPagePath(uid: string): string {
  return `users/${uid}/page/main`;
}

export function userSocialsPath(uid: string): string {
  return `users/${uid}/socials`;
}

export function userBlocksPath(uid: string): string {
  return `users/${uid}/blocks`;
}

function sanitizeProfilePayload(profile: BrandProfile) {
  const safe = coerceProfile(profile as unknown as Record<string, unknown>);
  const name = safe.name.trim().slice(0, LIMITS.NAME_MAX) || 'Konek';
  const tagline = safe.tagline.trim().slice(0, LIMITS.TAGLINE_MAX);
  const photoUrl = safe.photoUrl.trim();
  const bannerUrl = safe.bannerUrl.trim();
  const backgroundImageUrl = safe.backgroundImageUrl.trim();

  if (!isValidImageSource(photoUrl, LIMITS.PHOTO_URL_MAX)) {
    throw new Error('Profile picture must be an HTTPS image link or uploaded photo under 180 KB.');
  }
  if (!isValidImageSource(bannerUrl, LIMITS.BANNER_URL_MAX)) {
    throw new Error('Cover banner must be an HTTPS image link or uploaded photo under 220 KB.');
  }
  if (!isValidImageSource(backgroundImageUrl, LIMITS.BG_IMAGE_URL_MAX)) {
    throw new Error('Background image must be an HTTPS image link or uploaded photo under 220 KB.');
  }

  const accentColor = HEX_COLOR_REGEX.test(safe.accentColor) ? safe.accentColor : '#F59E0B';
  const qrFgColor = HEX_COLOR_REGEX.test(safe.qrFgColor) ? safe.qrFgColor : '#09090B';
  const d = safe.design;

  return {
    name,
    tagline,
    photoUrl,
    bannerUrl,
    backgroundImageUrl,
    theme: safe.theme,
    accentColor,
    fontStyle: safe.fontStyle,
    cardStyle: safe.cardStyle,
    avatarShape: safe.avatarShape,
    qrFgColor,
    bgDim: safe.bgDim,
    bgBlur: safe.bgBlur,
    design: {
      bgMode: d.bgMode,
      bgColor: HEX_COLOR_REGEX.test(d.bgColor) ? d.bgColor : DEFAULT_CUSTOM_DESIGN.bgColor,
      bgGradientFrom: HEX_COLOR_REGEX.test(d.bgGradientFrom)
        ? d.bgGradientFrom
        : DEFAULT_CUSTOM_DESIGN.bgGradientFrom,
      bgGradientTo: HEX_COLOR_REGEX.test(d.bgGradientTo)
        ? d.bgGradientTo
        : DEFAULT_CUSTOM_DESIGN.bgGradientTo,
      bgGradientAngle: Math.max(0, Math.min(360, Math.round(d.bgGradientAngle))),
      bgGradientType: d.bgGradientType,
      bgPattern: d.bgPattern,
      patternOpacity: Math.max(0, Math.min(60, Math.round(d.patternOpacity))),
      useCustomColors: Boolean(d.useCustomColors),
      cardBgColor: HEX_COLOR_REGEX.test(d.cardBgColor)
        ? d.cardBgColor
        : DEFAULT_CUSTOM_DESIGN.cardBgColor,
      cardOpacity: Math.max(0, Math.min(100, Math.round(d.cardOpacity))),
      textColor: HEX_COLOR_REGEX.test(d.textColor) ? d.textColor : DEFAULT_CUSTOM_DESIGN.textColor,
      mutedColor: HEX_COLOR_REGEX.test(d.mutedColor)
        ? d.mutedColor
        : DEFAULT_CUSTOM_DESIGN.mutedColor,
      borderColor: HEX_COLOR_REGEX.test(d.borderColor)
        ? d.borderColor
        : DEFAULT_CUSTOM_DESIGN.borderColor,
      cardRadius: Math.max(0, Math.min(36, Math.round(d.cardRadius))),
      cardBorderWidth: Math.max(0, Math.min(3, Math.round(d.cardBorderWidth))),
      cardShadow: d.cardShadow,
      qrBgColor: HEX_COLOR_REGEX.test(d.qrBgColor) ? d.qrBgColor : DEFAULT_CUSTOM_DESIGN.qrBgColor,
      headerAlign: d.headerAlign,
      gridColumns: Math.max(1, Math.min(3, Math.round(d.gridColumns))),
    },
  };
}

function sanitizeSocialPayload(item: SocialLinkItem, fallbackOrder: number) {
  const label = item.label.trim().slice(0, LIMITS.LABEL_MAX);
  if (!label) {
    throw new Error('Display name is required.');
  }
  const handle = item.handle.trim().slice(0, LIMITS.HANDLE_MAX);
  const url = normalizeUrl(item.url).slice(0, LIMITS.URL_MAX);
  if (!ACTION_URL_REGEX.test(url)) {
    throw new Error('Enter a valid URL (https://...), email, or phone link.');
  }

  const qrValue = item.qrValue.trim().slice(0, LIMITS.QR_VALUE_MAX);
  const qrImageUrl = item.qrImageUrl.trim();
  if (qrImageUrl && !isValidImageSource(qrImageUrl, LIMITS.QR_IMAGE_URL_MAX)) {
    throw new Error('QR image must be an HTTPS image URL or uploaded image under 220 KB.');
  }

  const order = Math.max(
    0,
    Math.min(LIMITS.ORDER_MAX, Math.round(Number.isFinite(item.order) ? item.order : fallbackOrder))
  );

  return {
    platform: item.platform,
    label,
    handle,
    url,
    qrMode: item.qrMode,
    qrValue,
    qrImageUrl,
    visible: Boolean(item.visible),
    order,
  };
}

function sanitizeBlockPayload(block: PageBlockItem, fallbackOrder: number) {
  const title = block.title.trim().slice(0, LIMITS.BLOCK_TITLE_MAX);
  const body = block.body.trim().slice(0, LIMITS.BLOCK_BODY_MAX);
  const imageUrl = block.imageUrl.trim();
  if (imageUrl && !isValidImageSource(imageUrl, LIMITS.BLOCK_IMAGE_URL_MAX)) {
    throw new Error('Block photo must be an HTTPS image URL or uploaded photo under 240 KB.');
  }

  const rawLink = block.linkUrl.trim();
  const linkUrl = rawLink ? normalizeUrl(rawLink).slice(0, LIMITS.URL_MAX) : '';
  if (!OPTIONAL_ACTION_URL_REGEX.test(linkUrl)) {
    throw new Error('Enter a valid link URL (https://...) or leave it empty.');
  }

  const bgColor =
    typeof block.bgColor === 'string' && OPTIONAL_HEX_COLOR_REGEX.test(block.bgColor)
      ? block.bgColor
      : '';
  const textColor =
    typeof block.textColor === 'string' && OPTIONAL_HEX_COLOR_REGEX.test(block.textColor)
      ? block.textColor
      : '';

  const order = Math.max(
    0,
    Math.min(LIMITS.ORDER_MAX, Math.round(Number.isFinite(block.order) ? block.order : fallbackOrder))
  );

  return {
    type: block.type,
    placement: block.placement,
    title,
    body,
    imageUrl,
    imageAspect: block.imageAspect,
    linkUrl,
    align: block.align,
    bgColor,
    textColor,
    visible: Boolean(block.visible),
    order,
  };
}

export async function initializeUserSpaceIfNeeded(
  uid: string,
  seedProfile: BrandProfile,
  seedSocials: SocialLinkItem[],
  seedBlocks: PageBlockItem[] = []
): Promise<boolean> {
  const pageRef = doc(db, 'users', uid, 'page', 'main');
  try {
    const snap = await getDoc(pageRef);
    if (snap.exists()) return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPagePath(uid));
  }

  const cleanProfile = sanitizeProfilePayload(seedProfile);
  const batch = writeBatch(db);
  batch.set(pageRef, {
    ownerId: uid,
    ...cleanProfile,
    updatedAt: serverTimestamp(),
  });

  seedSocials.slice(0, 50).forEach((item, index) => {
    const clean = sanitizeSocialPayload(item, index);
    const id = sanitizeId(item.id);
    batch.set(doc(db, 'users', uid, 'socials', id), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  });

  seedBlocks.slice(0, 30).forEach((block, index) => {
    const clean = sanitizeBlockPayload(block, index);
    const id = sanitizeId(block.id);
    batch.set(doc(db, 'users', uid, 'blocks', id), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPagePath(uid));
  }
}

export async function saveUserProfile(
  uid: string,
  nextProfile: BrandProfile,
  fallbackSocials: SocialLinkItem[],
  fallbackBlocks: PageBlockItem[],
  isInitialized: boolean
): Promise<void> {
  const clean = sanitizeProfilePayload(nextProfile);
  if (!isInitialized) {
    const created = await initializeUserSpaceIfNeeded(uid, { ...DEFAULT_PROFILE, ...clean }, fallbackSocials, fallbackBlocks);
    if (created) return;
  }

  // Always write full validated document so older accounts seamlessly upgrade to the latest schema
  try {
    await setDoc(doc(db, 'users', uid, 'page', 'main'), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPagePath(uid));
  }
}

export async function saveUserSocial(
  uid: string,
  item: SocialLinkItem,
  currentProfile: BrandProfile,
  currentSocials: SocialLinkItem[],
  currentBlocks: PageBlockItem[],
  isInitialized: boolean
): Promise<void> {
  const clean = sanitizeSocialPayload(item, currentSocials.length);
  const id = sanitizeId(item.id);

  if (!isInitialized) {
    const exists = currentSocials.some((entry) => entry.id === item.id);
    const seededList = exists
      ? currentSocials.map((entry) =>
          entry.id === item.id ? { ...item, ...clean, id } : entry
        )
      : [...currentSocials, { ...item, ...clean, id }];
    const created = await initializeUserSpaceIfNeeded(uid, currentProfile, seededList, currentBlocks);
    if (created) return;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'socials', id), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userSocialsPath(uid)}/${id}`);
  }
}

export async function deleteUserSocial(
  uid: string,
  id: string,
  currentProfile: BrandProfile,
  currentSocials: SocialLinkItem[],
  currentBlocks: PageBlockItem[],
  isInitialized: boolean
): Promise<void> {
  const cleanId = sanitizeId(id);
  if (!isInitialized) {
    const remaining = currentSocials.filter((entry) => entry.id !== id);
    await initializeUserSpaceIfNeeded(uid, currentProfile, remaining, currentBlocks);
    return;
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'socials', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${userSocialsPath(uid)}/${cleanId}`);
  }
}

export async function reorderUserSocials(
  uid: string,
  orderedItems: SocialLinkItem[],
  currentProfile: BrandProfile,
  currentBlocks: PageBlockItem[],
  isInitialized: boolean
): Promise<void> {
  const reindexed = orderedItems.map((item, index) => ({ ...item, order: index }));
  if (!isInitialized) {
    await initializeUserSpaceIfNeeded(uid, currentProfile, reindexed, currentBlocks);
    return;
  }

  const batch = writeBatch(db);
  reindexed.forEach((item, index) => {
    const clean = sanitizeSocialPayload(item, index);
    const id = sanitizeId(item.id);
    batch.update(doc(db, 'users', uid, 'socials', id), {
      order: clean.order,
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userSocialsPath(uid));
  }
}

export async function saveUserBlock(
  uid: string,
  block: PageBlockItem,
  currentProfile: BrandProfile,
  currentSocials: SocialLinkItem[],
  currentBlocks: PageBlockItem[],
  isInitialized: boolean
): Promise<void> {
  const clean = sanitizeBlockPayload(block, currentBlocks.length);
  const id = sanitizeId(block.id);

  if (!isInitialized) {
    const exists = currentBlocks.some((entry) => entry.id === block.id);
    const seededBlocks = exists
      ? currentBlocks.map((entry) => (entry.id === block.id ? { ...block, ...clean, id } : entry))
      : [...currentBlocks, { ...block, ...clean, id }];
    const created = await initializeUserSpaceIfNeeded(uid, currentProfile, currentSocials, seededBlocks);
    if (created) return;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'blocks', id), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userBlocksPath(uid)}/${id}`);
  }
}

export async function deleteUserBlock(
  uid: string,
  id: string,
  currentProfile: BrandProfile,
  currentSocials: SocialLinkItem[],
  currentBlocks: PageBlockItem[],
  isInitialized: boolean
): Promise<void> {
  const cleanId = sanitizeId(id);
  if (!isInitialized) {
    const remaining = currentBlocks.filter((entry) => entry.id !== id);
    await initializeUserSpaceIfNeeded(uid, currentProfile, currentSocials, remaining);
    return;
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'blocks', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${userBlocksPath(uid)}/${cleanId}`);
  }
}

export async function reorderUserBlocks(
  uid: string,
  orderedBlocks: PageBlockItem[],
  currentProfile: BrandProfile,
  currentSocials: SocialLinkItem[],
  isInitialized: boolean
): Promise<void> {
  const reindexed = orderedBlocks.map((block, index) => ({ ...block, order: index }));
  if (!isInitialized) {
    await initializeUserSpaceIfNeeded(uid, currentProfile, currentSocials, reindexed);
    return;
  }

  const batch = writeBatch(db);
  reindexed.forEach((block, index) => {
    const clean = sanitizeBlockPayload(block, index);
    const id = sanitizeId(block.id);
    batch.update(doc(db, 'users', uid, 'blocks', id), {
      order: clean.order,
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userBlocksPath(uid));
  }
}

export async function resetUserToDefaults(uid: string): Promise<void> {
  const pageRef = doc(db, 'users', uid, 'page', 'main');
  const [existingSocials, existingBlocks] = await Promise.all([
    getDocs(query(collection(db, 'users', uid, 'socials'), limit(50))),
    getDocs(query(collection(db, 'users', uid, 'blocks'), limit(50))),
  ]);

  const batch = writeBatch(db);
  existingSocials.forEach((docSnap) => batch.delete(docSnap.ref));
  existingBlocks.forEach((docSnap) => batch.delete(docSnap.ref));

  batch.set(pageRef, {
    ownerId: uid,
    ...DEFAULT_PROFILE,
    updatedAt: serverTimestamp(),
  });

  DEFAULT_SOCIALS.forEach((item, index) => {
    const clean = sanitizeSocialPayload(item, index);
    batch.set(doc(db, 'users', uid, 'socials', sanitizeId(item.id)), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPagePath(uid));
  }
}

/* Private per-browser localStorage helpers for signed-out visitors */
const LOCAL_PROFILE_KEY = 'konek_local_profile_v2';
const LOCAL_SOCIALS_KEY = 'konek_local_socials_v2';
const LOCAL_BLOCKS_KEY = 'konek_local_blocks_v1';

export function loadLocalProfile(): BrandProfile {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return coerceProfile(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveLocalProfile(profile: BrandProfile): void {
  try {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    throw new Error('Could not save changes in this browser (storage may be full). Try smaller images.');
  }
}

export function loadLocalSocials(): SocialLinkItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_SOCIALS_KEY);
    if (!raw) return DEFAULT_SOCIALS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (entry): entry is SocialLinkItem =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.label === 'string' &&
          typeof entry.url === 'string'
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_SOCIALS;
}

export function saveLocalSocials(socials: SocialLinkItem[]): void {
  try {
    localStorage.setItem(LOCAL_SOCIALS_KEY, JSON.stringify(socials));
  } catch {
    throw new Error('Could not save changes in this browser (storage may be full).');
  }
}

export function loadLocalBlocks(): PageBlockItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_BLOCKS_KEY);
    if (!raw) return DEFAULT_BLOCKS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (entry): entry is PageBlockItem =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.type === 'string'
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_BLOCKS;
}

export function saveLocalBlocks(blocks: PageBlockItem[]): void {
  try {
    localStorage.setItem(LOCAL_BLOCKS_KEY, JSON.stringify(blocks));
  } catch {
    throw new Error('Could not save blocks in this browser (storage may be full). Try smaller images.');
  }
}
