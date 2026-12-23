import { GROUP_TYPES, KERALA_DISTRICTS, type Inquiry, type Resort } from '../types/resort';

const LEGACY_INQUIRIES = 'malabar_haven_inquiries_v1';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

export function isResort(value: unknown): value is Resort {
  if (!record(value)) return false;
  return ['id', 'name', 'locationLabel', 'tagline', 'description', 'vibe', 'contactPhone', 'whatsappNumber', 'ownerId']
    .every(key => typeof value[key] === 'string') &&
    KERALA_DISTRICTS.some(district => district === value.district) &&
    ['startingPrice', 'maxGuests', 'rating', 'reviewCount'].every(key => Number.isFinite(value[key])) &&
    typeof value.petFriendly === 'boolean' && typeof value.featured === 'boolean' &&
    ['amenities', 'activities', 'tags', 'images'].every(key => strings(value[key])) &&
    Array.isArray(value.groupTypes) && value.groupTypes.every(group => GROUP_TYPES.includes(group)) &&
    record(value.coordinates) && Number.isFinite(value.coordinates.lat) && Number.isFinite(value.coordinates.lng) &&
    Array.isArray(value.rooms) && value.rooms.length > 0 && value.rooms.every(room =>
      record(room) && ['id', 'name', 'beds', 'highlights'].every(key => typeof room[key] === 'string') &&
      Number.isInteger(room.capacity) && Number(room.capacity) > 0 && Number.isFinite(room.pricePerNight)
    );
}

function isDraft(value: unknown): value is Inquiry {
  return record(value) && value.syncedToFirestore !== true &&
    ['id', 'resortId', 'resortName', 'resortOwnerId', 'userId', 'guestName', 'guestEmail', 'guestPhone',
      'checkIn', 'checkOut', 'roomType', 'message', 'createdAt', 'updatedAt'].every(key => typeof value[key] === 'string') &&
    GROUP_TYPES.some(group => group === value.groupType) && Number.isInteger(value.guests) &&
    ['pending', 'confirmed', 'declined'].some(status => status === value.status);
}

export function readList(key: string): unknown[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeList(key: string, values: unknown[]): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(values));
    return true;
  } catch {
    return false;
  }
}

export function accountKey(kind: 'drafts' | 'favorites', uid: string | null) {
  return 'malabar_haven_v2:' + kind + ':' + (uid === null ? 'guest' : 'user:' + uid);
}

export function migrateLegacyDrafts(): void {
  const legacy = readList(LEGACY_INQUIRIES);
  if (!legacy.length) return;
  const draftsByKey = new Map<string, Inquiry[]>();
  for (const draft of legacy.filter(isDraft)) {
    const key = accountKey('drafts', draft.userId === 'guest-local' ? null : draft.userId);
    const bucket = draftsByKey.get(key) ?? [];
    bucket.push(draft);
    draftsByKey.set(key, bucket);
  }
  for (const [key, drafts] of draftsByKey) {
    const merged = [...drafts, ...readList(key).filter(isDraft)];
    if (!writeList(key, [...new Map(merged.map(item => [item.id, item])).values()])) return;
  }
  try { localStorage.removeItem(LEGACY_INQUIRIES); } catch { /* Storage may be read-only. */ }
}

export function loadDrafts(uid: string | null): Inquiry[] {
  const owner = uid ?? 'guest-local';
  const key = accountKey('drafts', uid);
  const items = [...readList(LEGACY_INQUIRIES), ...readList(key)].filter(isDraft)
    .filter(inquiry => inquiry.userId === owner);
  return [...new Map(items.map(item => [item.id, item])).values()];
}

export function ownedInquiries(inquiries: Inquiry[], uid: string | null): Inquiry[] {
  return inquiries.filter(item => uid ? item.syncedToFirestore && item.resortOwnerId === uid :
    !item.syncedToFirestore && item.userId === 'guest-local' && item.resortOwnerId === 'local-owner');
}
