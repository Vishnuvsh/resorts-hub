export const KERALA_DISTRICTS = [
  'Wayanad',
  'Munnar',
  'Idukki',
  'Alleppey',
  'Kumarakom',
  'Kozhikode',
  'Varkala',
  'Athirappilly',
  'Thekkady',
  'Kovalam',
] as const;

export type KeralaDistrict = (typeof KERALA_DISTRICTS)[number];

export const GROUP_TYPES = [
  'Family Friendly',
  'Bachelors/Friends',
  'Couples',
  'Large Corporate Groups',
] as const;

export type GroupType = (typeof GROUP_TYPES)[number];

export const AMENITIES_LIST = [
  'Campfire',
  'Swimming Pool',
  'Trekking',
  'Spa',
  'Kids Play Area',
  'Boating',
  'BBQ',
  'WiFi',
  'Private Balcony',
  'Indoor Games',
  'Ayurveda Center',
  'Restaurant',
  'Parking',
  'Bonfire Music',
] as const;

export type AmenityName = (typeof AMENITIES_LIST)[number];

export interface RoomType {
  id: string;
  name: string;
  capacity: number;
  pricePerNight: number;
  beds: string;
  highlights: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Resort {
  id: string;
  name: string;
  district: KeralaDistrict;
  locationLabel: string;
  tagline: string;
  description: string;
  vibe: string;
  startingPrice: number;
  rating: number;
  reviewCount: number;
  maxGuests: number;
  petFriendly: boolean;
  featured: boolean;
  groupTypes: GroupType[];
  amenities: string[];
  activities: string[];
  tags: string[];
  images: string[];
  rooms: RoomType[];
  contactPhone: string;
  whatsappNumber: string;
  coordinates: Coordinates;
  ownerId: string;
  source?: 'seed' | 'firestore';
  createdAt?: string;
  updatedAt?: string;
}

export type SortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'capacity_desc';

export interface FilterState {
  searchQuery: string;
  districts: KeralaDistrict[];
  groupTypes: GroupType[];
  minPrice: number;
  maxPrice: number;
  amenities: string[];
  minGuests: number;
  petFriendlyOnly: boolean;
  sortBy: SortOption;
}

export type InquiryStatus = 'pending' | 'confirmed' | 'declined';

export interface Inquiry {
  id: string;
  resortId: string;
  resortName: string;
  resortOwnerId: string;
  userId: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  groupType: GroupType;
  roomType: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
  syncedToFirestore?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'owner';
}

export type ActiveView = 'explore' | 'districts' | 'saved' | 'owner' | 'detail';
