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
  where,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from './firebase';
import type { Inquiry, InquiryStatus, Resort, UserProfile } from '../types/resort';
import { slugifyResortId, type InquiryFormInput, type ResortFormInput } from '../utils/resortFilters';

function timestampToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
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
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchFirestoreResorts(): Promise<Resort[]> {
  const path = 'resorts';
  try {
    const q = query(
      collection(db, path),
      where('startingPrice', '>=', 500),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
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
        rating: Number(data.rating || 4.7),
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
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveResortToFirestore(
  input: ResortFormInput,
  existingId?: string
): Promise<Resort> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in with Google to publish resorts to Firestore.');
  }
  const resortId = existingId || slugifyResortId(input.name);
  const path = `resorts/${resortId}`;

  const sanitizedPayload = {
    name: input.name.trim().slice(0, 120),
    district: input.district,
    locationLabel: input.locationLabel.trim().slice(0, 120),
    tagline: input.tagline.trim().slice(0, 180),
    description: input.description.trim().slice(0, 2000),
    vibe: input.vibe.trim().slice(0, 300),
    startingPrice: Number(input.startingPrice),
    rating: 4.8,
    reviewCount: 1,
    maxGuests: Number(input.maxGuests),
    petFriendly: Boolean(input.petFriendly),
    featured: false,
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
    const existingSnap = existingId ? await getDoc(resortRef) : null;

    if (existingSnap && existingSnap.exists()) {
      await updateDoc(resortRef, {
        name: sanitizedPayload.name,
        district: sanitizedPayload.district,
        locationLabel: sanitizedPayload.locationLabel,
        tagline: sanitizedPayload.tagline,
        description: sanitizedPayload.description,
        vibe: sanitizedPayload.vibe,
        startingPrice: sanitizedPayload.startingPrice,
        maxGuests: sanitizedPayload.maxGuests,
        petFriendly: sanitizedPayload.petFriendly,
        groupTypes: sanitizedPayload.groupTypes,
        amenities: sanitizedPayload.amenities,
        activities: sanitizedPayload.activities,
        tags: sanitizedPayload.tags,
        images: sanitizedPayload.images,
        rooms: sanitizedPayload.rooms,
        contactPhone: sanitizedPayload.contactPhone,
        whatsappNumber: sanitizedPayload.whatsappNumber,
        coordinates: sanitizedPayload.coordinates,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(resortRef, {
        ...sanitizedPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: resortId,
      ...sanitizedPayload,
      source: 'firestore',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteResortFromFirestore(resortId: string): Promise<void> {
  const path = `resorts/${resortId}`;
  try {
    await deleteDoc(doc(db, 'resorts', resortId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserFavoriteIds(uid: string): Promise<string[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(collection(db, 'users', uid, 'favorites'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserFavoriteInFirestore(
  uid: string,
  resort: Resort,
  shouldSave: boolean
): Promise<void> {
  const path = `users/${uid}/favorites/${resort.id}`;
  try {
    const favRef = doc(db, 'users', uid, 'favorites', resort.id);
    if (shouldSave) {
      await setDoc(favRef, {
        resortId: resort.id,
        resortName: resort.name.slice(0, 120),
        district: resort.district,
        startingPrice: resort.startingPrice,
        thumbnail: (resort.images[0] || '').slice(0, 500),
        savedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(favRef);
    }
  } catch (error) {
    handleFirestoreError(error, shouldSave ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function submitInquiryToFirestore(
  resort: Resort,
  input: InquiryFormInput
): Promise<Inquiry> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required for Firestore inquiry.');
  }
  const inquiryId = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `inquiries/${inquiryId}`;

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
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserInquiries(uid: string): Promise<Inquiry[]> {
  const path = 'inquiries';
  try {
    const [guestSnap, ownerSnap] = await Promise.all([
      getDocs(query(collection(db, path), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, path), where('resortOwnerId', '==', uid), limit(50))),
    ]);

    const merged: Record<string, Inquiry> = {};
    for (const snap of [guestSnap, ownerSnap]) {
      for (const docSnap of snap.docs) {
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
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryStatusInFirestore(
  inquiryId: string,
  status: Exclude<InquiryStatus, 'pending'>
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadResortImageToStorage(file: File, uid: string): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `resorts/${uid}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
