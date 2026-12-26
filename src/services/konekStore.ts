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
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ACTION_URL_REGEX,
  DEFAULT_PROFILE,
  DEFAULT_SOCIALS,
  LIMITS,
  isValidImageSource,
  normalizeUrl,
  sanitizeId,
} from '../data/defaultSocials';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { BrandProfile, SocialLinkItem } from '../types/social';

export function userPagePath(uid: string): string {
  return `users/${uid}/page/main`;
}

export function userSocialsPath(uid: string): string {
  return `users/${uid}/socials`;
}

function sanitizeProfilePayload(profile: BrandProfile) {
  const name = profile.name.trim().slice(0, LIMITS.NAME_MAX) || 'Konek';
  const tagline = profile.tagline.trim().slice(0, LIMITS.TAGLINE_MAX);
  const photoUrl = profile.photoUrl.trim();
  if (!isValidImageSource(photoUrl, LIMITS.PHOTO_URL_MAX)) {
    throw new Error('Profile picture must be an HTTPS image link or uploaded photo under 180 KB.');
  }
  return { name, tagline, photoUrl };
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

/**
 * Seeds a brand-new user's personal cloud space from their current browser draft
 * (or defaults) ONLY if their cloud page does not already exist.
 */
export async function initializeUserSpaceIfNeeded(
  uid: string,
  seedProfile: BrandProfile,
  seedSocials: SocialLinkItem[]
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
  isInitialized: boolean
): Promise<void> {
  const clean = sanitizeProfilePayload(nextProfile);
  if (!isInitialized) {
    const created = await initializeUserSpaceIfNeeded(uid, clean, fallbackSocials);
    if (created) return;
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'page', 'main'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPagePath(uid));
  }
}

export async function saveUserSocial(
  uid: string,
  item: SocialLinkItem,
  currentProfile: BrandProfile,
  currentSocials: SocialLinkItem[],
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
    const created = await initializeUserSpaceIfNeeded(uid, currentProfile, seededList);
    if (created) return;
  }

  const targetRef = doc(db, 'users', uid, 'socials', id);
  try {
    await setDoc(targetRef, {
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
  isInitialized: boolean
): Promise<void> {
  const cleanId = sanitizeId(id);
  if (!isInitialized) {
    const remaining = currentSocials.filter((entry) => entry.id !== id);
    await initializeUserSpaceIfNeeded(uid, currentProfile, remaining);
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
  isInitialized: boolean
): Promise<void> {
  const reindexed = orderedItems.map((item, index) => ({ ...item, order: index }));
  if (!isInitialized) {
    await initializeUserSpaceIfNeeded(uid, currentProfile, reindexed);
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

export async function resetUserToDefaults(uid: string): Promise<void> {
  const pageRef = doc(db, 'users', uid, 'page', 'main');
  const existingSnap = await getDocs(
    query(collection(db, 'users', uid, 'socials'), limit(50))
  );

  const batch = writeBatch(db);
  existingSnap.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });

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

export function loadLocalProfile(): BrandProfile {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<BrandProfile>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : DEFAULT_PROFILE.name,
      tagline: typeof parsed.tagline === 'string' ? parsed.tagline : DEFAULT_PROFILE.tagline,
      photoUrl: typeof parsed.photoUrl === 'string' ? parsed.photoUrl : '',
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveLocalProfile(profile: BrandProfile): void {
  try {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    throw new Error('Could not save profile picture in this browser (storage may be full).');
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
