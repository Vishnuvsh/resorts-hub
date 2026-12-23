import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_RESORTS } from '../data/keralaResorts';
import type { Inquiry } from '../types/resort';
import { accountKey, isResort, loadDrafts, migrateLegacyDrafts, ownedInquiries, readList } from './accountData';
import { readRoute } from './navigation';
import { DEFAULT_FILTERS, filterAndSortResorts, validateInquiryPayload } from './resortFilters';
import { addDays, calendarDay, estimateStay, keralaToday } from './stay';

const resort = SEED_RESORTS[0];
const room = { ...resort.rooms[0], capacity: 4, pricePerNight: 6500 };
const input = {
  guestName: 'Test Guest', guestPhone: '+91 90000 00000', guestEmail: 'guest@example.org',
  checkIn: '2028-02-28', checkOut: '2028-03-01', guests: 5,
  groupType: resort.groupTypes[0], roomType: resort.rooms[0].name, message: '',
};

test('Kerala calendar rolls over at local midnight and includes leap day', () => {
  assert.equal(keralaToday(new Date('2027-12-31T19:00:00Z')), '2028-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(calendarDay('2027-02-29'), null);
  assert.equal(calendarDay('2028-02-31'), null);
});

test('group estimate rounds rooms up, reads selected tariff and counts calendar nights', () => {
  assert.deepEqual(estimateStay(input.checkIn, input.checkOut, 5, room), { rooms: 2, nights: 2, total: 26000 });
  assert.deepEqual(estimateStay(input.checkIn, input.checkOut, 4, room), { rooms: 1, nights: 2, total: 13000 });
  assert.equal(estimateStay(input.checkIn, input.checkIn, 4, room), null);
  assert.equal(estimateStay(input.checkIn, input.checkOut, 1.5, room), null);
  assert.equal(estimateStay(input.checkIn, input.checkOut, 1, undefined), null);
});

test('inquiries check the property, real dates, whole guests and phone digits', () => {
  const validate = (changes: Partial<typeof input>) => validateInquiryPayload({ ...input, ...changes }, resort, '2028-02-28');
  assert.equal(validate({}).valid, true);
  for (const change of [{ checkIn: '2028-02-27' }, { checkOut: '2028-02-31' }, { guests: resort.maxGuests + 1 },
    { guests: 1.5 }, { roomType: 'Unknown' }, { guestPhone: '-------' }]) assert.equal(validate(change).valid, false);
});

test('default catalog includes the entire publishable price range', () => {
  assert.equal(filterAndSortResorts([500, 250000].map(startingPrice => ({ ...resort, startingPrice })), DEFAULT_FILTERS).length, 2);
});

test('shared links, primary views and invalid paths resolve consistently', () => {
  assert.deepEqual(readRoute('#/stay/' + resort.id), { view: 'detail', resortId: resort.id });
  assert.equal(readRoute('#/saved').view, 'saved');
  assert.equal(readRoute('#/stay/%xx').view, 'explore');
});

test('malformed catalog entries are excluded before rendering', () => {
  assert.ok(SEED_RESORTS.every(isResort));
  assert.equal(isResort({ ...resort, amenities: [{}] }), false);
  assert.equal(isResort({ ...resort, coordinates: { lat: '10', lng: 76 } }), false);
});

test('legacy drafts migrate by sender and synced contact details leave browser storage', t => {
  const data = new Map<string, string>();
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  } });
  t.after(() => { if (prior) Object.defineProperty(globalThis, 'localStorage', prior); else Reflect.deleteProperty(globalThis, 'localStorage'); });
  const draft = (userId: string, syncedToFirestore = false): Inquiry => ({
    ...input, id: 'inq-' + userId, userId, resortId: resort.id, resortName: resort.name,
    resortOwnerId: 'host', createdAt: '2028-01-01', updatedAt: '2028-01-01', status: 'pending', syncedToFirestore,
  });
  data.set('malabar_haven_inquiries_v1', JSON.stringify([draft('a'), draft('b'), draft('guest-local'), draft('sent', true)]));
  migrateLegacyDrafts();
  migrateLegacyDrafts();
  assert.deepEqual(loadDrafts('a').map(item => item.userId), ['a']);
  assert.deepEqual(loadDrafts(null).map(item => item.userId), ['guest-local']);
  assert.equal(readList(accountKey('drafts', 'sent')).length, 0);
  assert.equal(data.has('malabar_haven_inquiries_v1'), false);
  const received = draft('traveler', true);
  assert.deepEqual(ownedInquiries([received, draft('a')], 'host'), [received]);
  assert.deepEqual(ownedInquiries([received], 'traveler'), []);
  assert.deepEqual(ownedInquiries([received], null), []);
});
