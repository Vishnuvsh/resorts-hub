import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore,
  query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore/lite';
import { SEED_RESORTS } from '../src/data/keralaResorts';
import { addDays, keralaToday } from '../src/utils/stay';

test('published listings, favorites, guest inquiries and host replies use the Firestore rules', async t => {
  const projectId = 'demo-malabar-haven';
  const port = Number(process.env.FIRESTORE_TEST_PORT ?? 8080);
  const suffix = randomUUID();
  function client(role: string) {
    const uid = role + '-' + suffix;
    const app = initializeApp({ projectId, apiKey: 'local-test' }, uid);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, '127.0.0.1', port, {
      mockUserToken: { sub: uid, email: uid + '@example.test', email_verified: true },
    });
    t.after(() => deleteApp(app));
    return { db, uid };
  }

  const host = client('host');
  const guest = client('guest');
  const { id, source, createdAt, updatedAt, ...fields } = SEED_RESORTS[0];
  const listing = { ...fields, ownerId: host.uid, rating: 0, reviewCount: 0, featured: false,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  const resortId = 'resort-' + suffix;
  await setDoc(doc(host.db, 'resorts', resortId), listing);
  assert.equal((await getDoc(doc(guest.db, 'resorts', resortId))).data()?.name, listing.name);

  const favorite = doc(guest.db, 'users', guest.uid, 'favorites', resortId);
  await setDoc(favorite, { resortId, resortName: listing.name, district: listing.district,
    startingPrice: listing.startingPrice, thumbnail: listing.images[0], savedAt: serverTimestamp() });
  assert.ok((await getDoc(favorite)).exists());
  await assert.rejects(getDoc(doc(host.db, 'users', guest.uid, 'favorites', resortId)), { code: 'permission-denied' });

  const inquiryId = 'inquiry-' + suffix;
  const checkIn = addDays(keralaToday(), 7);
  await setDoc(doc(guest.db, 'inquiries', inquiryId), {
    resortId, resortName: listing.name, resortOwnerId: host.uid, userId: guest.uid,
    guestName: 'Test Traveler', guestEmail: 'guest@example.test', guestPhone: '+91 90000 00000',
    checkIn, checkOut: addDays(checkIn, 2), guests: 4, groupType: listing.groupTypes[0],
    roomType: listing.rooms[0].name, message: '', status: 'pending',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  const inbox = await getDocs(query(collection(host.db, 'inquiries'), where('resortOwnerId', '==', host.uid)));
  assert.deepEqual(inbox.docs.map(item => item.id), [inquiryId]);
  await updateDoc(doc(host.db, 'inquiries', inquiryId), { status: 'confirmed', updatedAt: serverTimestamp() });
  assert.equal((await getDoc(doc(guest.db, 'inquiries', inquiryId))).data()?.status, 'confirmed');
});
