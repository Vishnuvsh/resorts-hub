import { calendarDay, keralaToday } from './stay';
import {
  GROUP_TYPES,
  KERALA_DISTRICTS,
  type FilterState,
  type GroupType,
  type KeralaDistrict,
  type Resort,
  type RoomType,
} from '../types/resort';

export const PRICE_BOUNDS = {
  min: 500,
  max: 250000,
  step: 500,
} as const;

export const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  districts: [],
  groupTypes: [],
  minPrice: PRICE_BOUNDS.min,
  maxPrice: PRICE_BOUNDS.max,
  amenities: [],
  minGuests: 2,
  petFriendlyOnly: false,
  sortBy: 'featured',
};

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function filterAndSortResorts(resorts: Resort[], filters: FilterState): Resort[] {
  const normalizedQuery = filters.searchQuery.trim().toLowerCase();

  const filtered = resorts.filter((resort) => {
    // 1. District filter (OR among selected districts)
    if (filters.districts.length > 0 && !filters.districts.includes(resort.district)) {
      return false;
    }

    // 2. Group Type filter (OR among selected group types)
    if (
      filters.groupTypes.length > 0 &&
      !filters.groupTypes.some((groupType) => resort.groupTypes.includes(groupType))
    ) {
      return false;
    }

    // 3. Price range filter (startingPrice between minPrice and maxPrice)
    if (resort.startingPrice < filters.minPrice || resort.startingPrice > filters.maxPrice) {
      return false;
    }

    // 4. Guest capacity filter
    if (resort.maxGuests < filters.minGuests) {
      return false;
    }

    // 5. Pet friendly filter
    if (filters.petFriendlyOnly && !resort.petFriendly) {
      return false;
    }

    // 6. Amenities & Activities filter (AND — must include all checked amenities/activities)
    if (filters.amenities.length > 0) {
      const searchableFeatures = new Set([
        ...resort.amenities.map((a) => a.toLowerCase()),
        ...resort.activities.map((a) => a.toLowerCase()),
      ]);
      const matchesAll = filters.amenities.every((selected) => {
        const key = selected.toLowerCase();
        if (searchableFeatures.has(key)) return true;
        for (const feat of searchableFeatures) {
          if (feat.includes(key)) return true;
        }
        return false;
      });
      if (!matchesAll) return false;
    }

    // 7. Free-text smart search across name, location, district, tagline, amenities, activities, tags
    if (normalizedQuery.length > 0) {
      const haystack = [
        resort.name,
        resort.district,
        resort.locationLabel,
        resort.tagline,
        resort.vibe,
        ...resort.groupTypes,
        ...resort.amenities,
        ...resort.activities,
        ...resort.tags,
      ]
        .join(' ')
        .toLowerCase();

      const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
      const matchesQuery = tokens.every((token) => haystack.includes(token));
      if (!matchesQuery) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'price_asc':
        return a.startingPrice - b.startingPrice || b.rating - a.rating;
      case 'price_desc':
        return b.startingPrice - a.startingPrice || b.rating - a.rating;
      case 'rating_desc':
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      case 'capacity_desc':
        return b.maxGuests - a.maxGuests || b.rating - a.rating;
      case 'featured':
      default:
        return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
    }
  });

  return sorted;
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.searchQuery.trim().length > 0) count += 1;
  count += filters.districts.length;
  count += filters.groupTypes.length;
  count += filters.amenities.length;
  if (filters.minPrice > PRICE_BOUNDS.min || filters.maxPrice < PRICE_BOUNDS.max) count += 1;
  if (filters.minGuests > DEFAULT_FILTERS.minGuests) count += 1;
  if (filters.petFriendlyOnly) count += 1;
  return count;
}

export function getDistrictCounts(resorts: Resort[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const district of KERALA_DISTRICTS) {
    counts[district] = 0;
  }
  for (const resort of resorts) {
    counts[resort.district] = (counts[resort.district] || 0) + 1;
  }
  return counts;
}

export function slugifyResortId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'kerala-resort'}-${suffix}`;
}

export function sanitizeWhatsAppUrl(whatsappNumber: string, resortName: string): string {
  const digits = whatsappNumber.replace(/[^0-9]/g, '');
  const text = encodeURIComponent(
    `Hello! I found ${resortName} on Malabar Haven and would like to check room availability and group pricing.`
  );
  return `https://wa.me/${digits}?text=${text}`;
}

// Validation helpers synchronized verbatim with firebase-blueprint.json & firestore.rules
const PHONE_REGEX = /^\+?[0-9\s\-]{7,24}$/;
const WHATSAPP_REGEX = /^[0-9]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface InquiryFormInput {
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  groupType: GroupType;
  roomType: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateInquiryPayload(
  input: InquiryFormInput,
  resort?: Pick<Resort, 'maxGuests' | 'rooms' | 'groupTypes'>,
  today = keralaToday()
): ValidationResult {
  const errors: Record<string, string> = {};

  const name = input.guestName.trim();
  if (name.length < 2 || name.length > 100) {
    errors.guestName = 'Enter a full name between 2 and 100 characters.';
  }

  const phone = input.guestPhone.trim();
  if (!PHONE_REGEX.test(phone) || phone.replace(/\D/g, '').length < 7) {
    errors.guestPhone = 'Enter a valid phone number (e.g. +91 98470 12345).';
  }

  const email = input.guestEmail.trim();
  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    errors.guestEmail = 'Enter a valid email address.';
  }

  if (calendarDay(input.checkIn) === null || input.checkIn < today) {
    errors.checkIn = 'Choose today or a future check-in date in Kerala.';
  }
  if (calendarDay(input.checkOut) === null || input.checkOut <= input.checkIn) {
    errors.checkOut = 'Choose a check-out date after check-in.';
  }
  const capacity = resort?.maxGuests ?? 200;
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > capacity) {
    errors.guests = 'Enter a whole guest count between 1 and ' + capacity + '.';
  }

  if (!(resort?.groupTypes ?? GROUP_TYPES).includes(input.groupType)) {
    errors.groupType = 'Choose a valid group category.';
  }

  if (input.roomType.trim().length < 2 || input.roomType.trim().length > 100 ||
      (resort && !resort.rooms.some(room => room.name === input.roomType))) {
    errors.roomType = 'Select a room category.';
  }

  if (input.message.trim().length > 1000) {
    errors.message = 'Notes must be 1000 characters or fewer.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export interface ResortFormInput {
  name: string;
  district: KeralaDistrict;
  locationLabel: string;
  tagline: string;
  description: string;
  vibe: string;
  startingPrice: number;
  maxGuests: number;
  petFriendly: boolean;
  groupTypes: GroupType[];
  amenities: string[];
  activities: string[];
  tags: string[];
  images: string[];
  rooms: RoomType[];
  contactPhone: string;
  whatsappNumber: string;
  coordinates: { lat: number; lng: number };
}

export function validateResortPayload(input: ResortFormInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.name.trim().length < 2 || input.name.trim().length > 120) {
    errors.name = 'Resort name must be between 2 and 120 characters.';
  }
  if (!KERALA_DISTRICTS.includes(input.district)) {
    errors.district = 'Select a valid Kerala district.';
  }
  if (input.locationLabel.trim().length < 2 || input.locationLabel.trim().length > 120) {
    errors.locationLabel = 'Location label must be between 2 and 120 characters.';
  }
  if (input.tagline.trim().length < 5 || input.tagline.trim().length > 180) {
    errors.tagline = 'Tagline must be between 5 and 180 characters.';
  }
  if (input.description.trim().length < 20 || input.description.trim().length > 2000) {
    errors.description = 'Description must be at least 20 characters (max 2000).';
  }
  if (input.vibe.trim().length < 5 || input.vibe.trim().length > 300) {
    errors.vibe = 'Describe the property vibe (5–300 characters).';
  }
  if (!Number.isFinite(input.startingPrice) || input.startingPrice < 500 || input.startingPrice > 250000) {
    errors.startingPrice = 'Starting price must be between ₹500 and ₹2,50,000.';
  }
  if (!Number.isInteger(input.maxGuests) || input.maxGuests < 2 || input.maxGuests > 200) {
    errors.maxGuests = 'Maximum guest capacity must be between 2 and 200.';
  }
  if (input.groupTypes.length < 1 || input.groupTypes.length > 4) {
    errors.groupTypes = 'Select at least one group category.';
  }
  if (input.amenities.length < 1 || input.amenities.length > 20) {
    errors.amenities = 'Select at least one amenity (max 20).';
  }
  if (input.images.length < 1 || input.images.length > 8) {
    errors.images = 'Include at least one property photo (max 8).';
  }
  if (input.rooms.length < 1 || input.rooms.length > 10) {
    errors.rooms = 'Add at least one room category (max 10).';
  } else {
    const invalidRoom = input.rooms.find(
      (r) => r.name.trim().length < 2 || r.name.trim().length > 100 || !Number.isFinite(r.pricePerNight) ||
        r.pricePerNight < 500 || r.pricePerNight > 250000 || !Number.isInteger(r.capacity) ||
        r.capacity < 1 || r.capacity > input.maxGuests
    );
    if (new Set(input.rooms.map(room => room.name.trim().toLowerCase())).size !== input.rooms.length) {
      errors.rooms = 'Give each room category a distinct name.';
    } else if (invalidRoom) {
      errors.rooms = 'Every room type needs a name, valid capacity, and nightly rate (≥ ₹500).';
    }
  }
  if (!PHONE_REGEX.test(input.contactPhone.trim())) {
    errors.contactPhone = 'Enter a valid contact phone number.';
  }
  if (!WHATSAPP_REGEX.test(input.whatsappNumber.replace(/[^0-9]/g, ''))) {
    errors.whatsappNumber = 'Enter WhatsApp number with country code digits only (e.g. 919847012345).';
  }
  if (
    !Number.isFinite(input.coordinates.lat) ||
    !Number.isFinite(input.coordinates.lng) ||
    input.coordinates.lat < 8.0 ||
    input.coordinates.lat > 13.0 ||
    input.coordinates.lng < 74.5 ||
    input.coordinates.lng > 78.0
  ) {
    errors.coordinates = 'Coordinates must fall within Kerala (lat 8.0–13.0, lng 74.5–78.0).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
