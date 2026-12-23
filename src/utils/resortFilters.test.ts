import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_RESORTS } from '../data/keralaResorts';
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterAndSortResorts,
  formatINR,
  sanitizeWhatsAppUrl,
  slugifyResortId,
  validateInquiryPayload,
  validateResortPayload,
} from './resortFilters';

test('filterAndSortResorts returns all seeded resorts with default filters', () => {
  const results = filterAndSortResorts(SEED_RESORTS, DEFAULT_FILTERS);
  assert.equal(results.length, SEED_RESORTS.length);
  assert.equal(results[0].featured, true);
});

test('filterAndSortResorts filters accurately by district and group type', () => {
  const wayanadFamily = filterAndSortResorts(SEED_RESORTS, {
    ...DEFAULT_FILTERS,
    districts: ['Wayanad'],
    groupTypes: ['Family Friendly'],
  });
  assert.equal(wayanadFamily.length, 1);
  assert.equal(wayanadFamily[0].id, 'vythiri-mist-teak-villas');
});

test('filterAndSortResorts enforces AND logic across multiple selected amenities', () => {
  const campfireAndBoating = filterAndSortResorts(SEED_RESORTS, {
    ...DEFAULT_FILTERS,
    amenities: ['Campfire', 'Boating'],
  });
  assert.equal(campfireAndBoating.length, 0);

  const campfireAndPool = filterAndSortResorts(SEED_RESORTS, {
    ...DEFAULT_FILTERS,
    amenities: ['Campfire', 'Swimming Pool', 'BBQ'],
  });
  assert.ok(campfireAndPool.length >= 3);
  for (const resort of campfireAndPool) {
    assert.ok(resort.amenities.includes('Campfire'));
    assert.ok(resort.amenities.includes('Swimming Pool'));
    assert.ok(resort.amenities.includes('BBQ'));
  }
});

test('filterAndSortResorts filters by price range, guest capacity, and pet friendly', () => {
  const results = filterAndSortResorts(SEED_RESORTS, {
    ...DEFAULT_FILTERS,
    minPrice: 3500,
    maxPrice: 6000,
    minGuests: 20,
    petFriendlyOnly: true,
    sortBy: 'price_asc',
  });
  assert.ok(results.length >= 2);
  for (let i = 0; i < results.length; i++) {
    assert.ok(results[i].startingPrice >= 3500 && results[i].startingPrice <= 6000);
    assert.ok(results[i].maxGuests >= 20);
    assert.equal(results[i].petFriendly, true);
    if (i > 0) {
      assert.ok(results[i].startingPrice >= results[i - 1].startingPrice);
    }
  }
});

test('filterAndSortResorts handles multi-token smart text search', () => {
  const results = filterAndSortResorts(SEED_RESORTS, {
    ...DEFAULT_FILTERS,
    searchQuery: 'wayanad rainforest campfire',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].name, 'Vythiri Mist Teak Villas');
});

test('countActiveFilters tracks active criteria cleanly', () => {
  assert.equal(countActiveFilters(DEFAULT_FILTERS), 0);
  assert.equal(
    countActiveFilters({
      ...DEFAULT_FILTERS,
      districts: ['Wayanad', 'Munnar'],
      amenities: ['Campfire'],
      minGuests: 8,
      petFriendlyOnly: true,
    }),
    5
  );
});

test('formatINR and WhatsApp URL sanitization format properly', () => {
  assert.equal(formatINR(14200), '₹14,200');
  const waUrl = sanitizeWhatsAppUrl('+91 4936-255-410', 'Vythiri Mist');
  assert.ok(waUrl.startsWith('https://wa.me/914936255410?text='));
});

test('slugifyResortId produces valid Firestore path IDs', () => {
  const id = slugifyResortId('Munnar Misty Tea & Spice Villa!!!');
  assert.match(id, /^[a-zA-Z0-9_\-]+$/);
  assert.ok(id.length <= 128);
});

test('validateInquiryPayload rejects invalid dates/phones and accepts clean payloads', () => {
  const invalid = validateInquiryPayload({
    guestName: 'A',
    guestPhone: 'abc',
    guestEmail: 'not-an-email',
    checkIn: '2026-12-20',
    checkOut: '2026-12-18',
    guests: 0,
    groupType: 'Family Friendly',
    roomType: '',
    message: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.guestName);
  assert.ok(invalid.errors.guestPhone);
  assert.ok(invalid.errors.guestEmail);
  assert.ok(invalid.errors.checkOut);
  assert.ok(invalid.errors.guests);

  const valid = validateInquiryPayload({
    guestName: 'Arjun Menon',
    guestPhone: '+91 98470 55412',
    guestEmail: 'arjun@example.com',
    checkIn: '2026-12-20',
    checkOut: '2026-12-23',
    guests: 8,
    groupType: 'Family Friendly',
    roomType: 'Two-Bedroom Family Villa',
    message: 'Requesting early check-in and evening campfire.',
  }, undefined, '2026-12-01');
  assert.equal(valid.valid, true);
});

test('validateResortPayload enforces Kerala coordinates and schema constraints', () => {
  const bad = validateResortPayload({
    name: 'X',
    district: 'Wayanad',
    locationLabel: 'W',
    tagline: 'Hi',
    description: 'Too short',
    vibe: 'ok',
    startingPrice: 100,
    maxGuests: 1,
    petFriendly: false,
    groupTypes: [],
    amenities: [],
    activities: [],
    tags: [],
    images: [],
    rooms: [],
    contactPhone: '12',
    whatsappNumber: 'bad',
    coordinates: { lat: 40.7, lng: -74.0 },
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.coordinates);
  assert.ok(bad.errors.startingPrice);
  assert.ok(bad.errors.rooms);

  const good = validateResortPayload({
    name: 'Meppadi Spice Courtyard',
    district: 'Wayanad',
    locationLabel: 'Meppadi Hills, Wayanad',
    tagline: 'Boutique spice plantation resort with mist views and private bonfire.',
    description:
      'Nestled among organic pepper and cardamom estates in Meppadi, this family-run courtyard resort offers spacious timber cottages and guided hillside treks.',
    vibe: 'Warm plantation hospitality with mist-filled mornings and acoustic bonfire evenings.',
    startingPrice: 6500,
    maxGuests: 18,
    petFriendly: true,
    groupTypes: ['Family Friendly', 'Couples'],
    amenities: ['Campfire', 'WiFi', 'Trekking'],
    activities: ['Spice Walk', 'Campfire'],
    tags: ['Best for Families'],
    images: ['/src/assets/images/resort_wayanad_forest_1796659402738.jpg'],
    rooms: [
      {
        id: 'room-1',
        name: 'Spice Cottage',
        capacity: 4,
        pricePerNight: 6500,
        beds: '2 Queen Beds',
        highlights: 'Garden deck, breakfast included',
      },
    ],
    contactPhone: '+91 98470 11223',
    whatsappNumber: '919847011223',
    coordinates: { lat: 11.558, lng: 76.135 },
  });
  assert.equal(good.valid, true);
});
