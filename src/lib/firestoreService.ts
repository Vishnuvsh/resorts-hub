import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  runTransaction,
  startAfter,
  type Query,
  type DocumentData,
  type QueryDocumentSnapshot,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore/lite';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { Inquiry, InquiryStatus, Resort, UserProfile } from '../types/resort';
import { slugifyResortId, type InquiryFormInput, type ResortFormInput } from '../utils/resortFilters';

import { isResort } from '../utils/accountData';

async function readPages(base: Query<DocumentData>) {
  const results: QueryDocumentSnapshot<DocumentData>[] = [];
  const pageSize = 50;
  let cursor: QueryDocumentSnapshot<DocumentData> | undefined;
  while (true) {
    const page = await getDocs(cursor ? query(base, startAfter(cursor), limit(pageSize)) : query(base, limit(pageSize)));
    results.push(...page.docs);
    if (page.size < pageSize) return results;
    cursor = page.docs[page.size - 1];
  }
}

export async function fetchCatalogAdmin(uid: string): Promise<boolean> {
  const identity = auth.currentUser;
  if (identity?.uid !== uid || !identity.emailVerified) return false;
  const token = await identity.getIdTokenResult();
  return token.claims.admin === true || (await getDoc(doc(db, 'admins', uid))).exists();
}

function timestampToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  try {
    const userRef = doc(db, 'users', profile.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: profile.uid,
        displayName: profile.displayName.slice(0, 100),
        email: profile.email.slice(0, 160),
        photoURL: (profile.photoURL || '').slice(0, 500),
        role: profile.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: profile.displayName.slice(0, 100),
        photoURL: (profile.photoURL || '').slice(0, 500),
        role: profile.role,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE);
  }
}

export async function fetchFirestoreResorts(): Promise<Resort[]> {
  const path = 'resorts';
  try {
    const q = query(
      collection(db, path),
      where('startingPrice', '>=', 500)
    );
    const docs = await readPages(q);
    return docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        name: String(data.name || ''),
        district: data.district,
        locationLabel: String(data.locationLabel || ''),
        tagline: String(data.tagline || ''),
        description: String(data.description || ''),
        vibe: String(data.vibe || ''),
        startingPrice: Number(data.startingPrice || 5000),
        rating: Number(data.rating ?? 0),
        reviewCount: Number(data.reviewCount || 0),
        maxGuests: Number(data.maxGuests || 12),
        petFriendly: Boolean(data.petFriendly),
        featured: Boolean(data.featured),
        groupTypes: Array.isArray(data.groupTypes) ? data.groupTypes : [],
        amenities: Array.isArray(data.amenities) ? data.amenities : [],
        activities: Array.isArray(data.activities) ? data.activities : [],
        tags: Array.isArray(data.tags) ? data.tags : [],
        images: Array.isArray(data.images) ? data.images : [],
        rooms: Array.isArray(data.rooms) ? data.rooms : [],
        contactPhone: String(data.contactPhone || ''),
        whatsappNumber: String(data.whatsappNumber || ''),
        coordinates: data.coordinates || { lat: 10.8505, lng: 76.2711 },
        ownerId: String(data.ownerId || ''),
        source: 'firestore',
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      } as Resort;
    }).filter(isResort);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST);
  }
}

export function saveResortToFirestore(uid: string, input: ResortFormInput, existingId?: string): Promise<Resort>;
export function saveResortToFirestore(uid: string, input: ResortFormInput, existingId: string, curated: Resort): Promise<Resort | null>;
export async function saveResortToFirestore(
  uid: string, input: ResortFormInput, existingId?: string, curated?: Resort
): Promise<Resort | null> {
  if (auth.currentUser?.uid !== uid) {
    throw new Error('Sign in with Google to publish resorts to Firestore.');
  }
  const resortId = existingId || slugifyResortId(input.name);

  const sanitizedPayload = {
    name: input.name.trim().slice(0, 120),
    district: input.district,
    locationLabel: input.locationLabel.trim().slice(0, 120),
    tagline: input.tagline.trim().slice(0, 180),
    description: input.description.trim().slice(0, 2000),
    vibe: input.vibe.trim().slice(0, 300),
    startingPrice: Number(input.startingPrice),
    rating: curated?.rating ?? 0,
    reviewCount: curated?.reviewCount ?? 0,
    maxGuests: Number(input.maxGuests),
    petFriendly: Boolean(input.petFriendly),
    featured: curated?.featured ?? false,
    groupTypes: input.groupTypes.slice(0, 4),
    amenities: input.amenities.slice(0, 20),
    activities: input.activities.slice(0, 20),
    tags: input.tags.slice(0, 6),
    images: input.images.slice(0, 8),
    rooms: input.rooms.slice(0, 10),
    contactPhone: input.contactPhone.trim().slice(0, 24),
    whatsappNumber: input.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20),
    coordinates: {
      lat: Number(input.coordinates.lat),
      lng: Number(input.coordinates.lng),
    },
    ownerId: uid,
  };

  try {
    const resortRef = doc(db, 'resorts', resortId);
    return await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(resortRef);
      const now = new Date().toISOString();
      if (snapshot.exists()) {
        if (curated) return null;
        if (!existingId) throw new Error('This listing already exists.');
        const previous = snapshot.data();
        const { ownerId, rating, reviewCount, featured, ...mutable } = sanitizedPayload;
        transaction.update(resortRef, { ...mutable, updatedAt: serverTimestamp() });
        return { ...mutable, ownerId: previous.ownerId, rating: previous.rating, reviewCount: previous.reviewCount,
          featured: previous.featured, id: resortId, source: 'firestore', createdAt: timestampToIso(previous.createdAt), updatedAt: now };
      }
      if (existingId && !curated) throw new Error('This listing is no longer available.');
      transaction.set(resortRef, { ...sanitizedPayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      return { ...sanitizedPayload, id: resortId, source: 'firestore', createdAt: now, updatedAt: now };
    });
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE);
  }
}

export async function deleteResortFromFirestore(resortId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'resorts', resortId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE);
  }
}

export async function fetchUserFavoriteIds(uid: string): Promise<string[]> {
  try {
    const docs = await readPages(collection(db, 'users', uid, 'favorites'));
    return docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST);
  }
}

export async function toggleUserFavoriteInFirestore(
  uid: string,
  resort: Resort,
  shouldSave: boolean
): Promise<void> {
  try {
    const favRef = doc(db, 'users', uid, 'favorites', resort.id);
    if (shouldSave) {
      await runTransaction(db, async transaction => {
        if ((await transaction.get(favRef)).exists()) return;
        transaction.set(favRef, {
          resortId: resort.id,
          resortName: resort.name.slice(0, 120),
          district: resort.district,
          startingPrice: resort.startingPrice,
          thumbnail: (resort.images[0] || '').slice(0, 500),
          savedAt: serverTimestamp(),
        });
      });
    } else {
      await deleteDoc(favRef);
    }
  } catch (error) {
    handleFirestoreError(error, shouldSave ? OperationType.CREATE : OperationType.DELETE);
  }
}

export async function submitInquiryToFirestore(
  uid: string,
  resort: Resort,
  input: InquiryFormInput
): Promise<Inquiry> {
  if (auth.currentUser?.uid !== uid) {
    throw new Error('Authentication required for Firestore inquiry.');
  }
  const inquiryId = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      resortId: resort.id,
      resortName: resort.name.slice(0, 120),
      resortOwnerId: resort.ownerId,
      userId: uid,
      guestName: input.guestName.trim().slice(0, 100),
      guestPhone: input.guestPhone.trim().slice(0, 24),
      guestEmail: input.guestEmail.trim().slice(0, 160),
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: Number(input.guests),
      groupType: input.groupType,
      roomType: input.roomType.trim().slice(0, 100),
      message: input.message.trim().slice(0, 1000),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = new Date().toISOString();
    return {
      id: inquiryId,
      resortId: resort.id,
      resortName: resort.name,
      resortOwnerId: resort.ownerId,
      userId: uid,
      guestName: input.guestName.trim(),
      guestPhone: input.guestPhone.trim(),
      guestEmail: input.guestEmail.trim(),
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: Number(input.guests),
      groupType: input.groupType,
      roomType: input.roomType.trim(),
      message: input.message.trim(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      syncedToFirestore: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE);
  }
}

export async function fetchUserInquiries(uid: string): Promise<Inquiry[]> {
  const path = 'inquiries';
  try {
    const [guestSnap, ownerSnap] = await Promise.all([
      readPages(query(collection(db, path), where('userId', '==', uid))),
      readPages(query(collection(db, path), where('resortOwnerId', '==', uid))),
    ]);

    const merged: Record<string, Inquiry> = {};
    for (const snap of [guestSnap, ownerSnap]) {
      for (const docSnap of snap) {
        const d = docSnap.data();
        merged[docSnap.id] = {
          id: docSnap.id,
          resortId: String(d.resortId || ''),
          resortName: String(d.resortName || ''),
          resortOwnerId: String(d.resortOwnerId || ''),
          userId: String(d.userId || ''),
          guestName: String(d.guestName || ''),
          guestPhone: String(d.guestPhone || ''),
          guestEmail: String(d.guestEmail || ''),
          checkIn: String(d.checkIn || ''),
          checkOut: String(d.checkOut || ''),
          guests: Number(d.guests || 1),
          groupType: d.groupType,
          roomType: String(d.roomType || ''),
          message: String(d.message || ''),
          status: (d.status as InquiryStatus) || 'pending',
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          syncedToFirestore: true,
        };
      }
    }

    return Object.values(merged).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST);
  }
}

export async function updateInquiryStatusInFirestore(
  inquiryId: string,
  status: Exclude<InquiryStatus, 'pending'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE);
  }
}

export async function uploadResortImageToStorage(file: File, uid: string): Promise<string> {
  if (auth.currentUser?.uid !== uid) throw new Error('Sign in to upload property photos.');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG or WebP image up to 5 MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const { getStorage, getDownloadURL, ref, uploadBytes } = await import('firebase/storage');
  const storageRef = ref(getStorage(auth.app), `resorts/${uid}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
