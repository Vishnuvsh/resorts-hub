import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { DistrictsView } from './components/DistrictsView';
import { FilterSidebar } from './components/FilterSidebar';
import { Navbar } from './components/Navbar';
import { OwnerDashboard } from './components/OwnerDashboard';
import { ResortCard } from './components/ResortCard';
import { ResortDetailView } from './components/ResortDetailView';
import { ResortImage } from './components/ResortImage';
import { SavedView } from './components/SavedView';
import { RESORT_MEDIA, SEED_RESORTS } from './data/keralaResorts';
import { auth, googleProvider } from './lib/firebase';
import {
  deleteResortFromFirestore,
  fetchFirestoreResorts,
  fetchUserFavoriteIds,
  fetchUserInquiries,
  saveResortToFirestore,
  submitInquiryToFirestore,
  toggleUserFavoriteInFirestore,
  updateInquiryStatusInFirestore,
  upsertUserProfile,
} from './lib/firestoreService';
import {
  GROUP_TYPES,
  type ActiveView,
  type FilterState,
  type GroupType,
  type Inquiry,
  type InquiryStatus,
  type KeralaDistrict,
  type Resort,
  type SortOption,
  type UserProfile,
} from './types/resort';
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterAndSortResorts,
  getDistrictCounts,
  slugifyResortId,
  type InquiryFormInput,
  type ResortFormInput,
} from './utils/resortFilters';

const STORAGE_KEYS = {
  favorites: 'malabar_haven_favorites_v1',
  inquiries: 'malabar_haven_inquiries_v1',
  customResorts: 'malabar_haven_custom_resorts_v1',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('explore');
  const [selectedResortId, setSelectedResortId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const [firestoreResorts, setFirestoreResorts] = useState<Resort[]>([]);
  const [localResorts, setLocalResorts] = useState<Resort[]>(() =>
    readStorage<Resort[]>(STORAGE_KEYS.customResorts, [])
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favorites, [])
  );
  const [inquiries, setInquiries] = useState<Inquiry[]>(() =>
    readStorage<Inquiry[]>(STORAGE_KEYS.inquiries, [])
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Listen for Google Maps Platform quota exhaustion event
  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Load public Firestore resorts catalog once on mount
  useEffect(() => {
    let active = true;
    fetchFirestoreResorts()
      .then((docs) => {
        if (active) setFirestoreResorts(docs);
      })
      .catch((err) => {
        console.warn('Catalog loaded from curated local listings:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const profile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Kerala Traveler',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || undefined,
          role: 'owner',
        };
        setUser(profile);
        setAuthReady(true);

        try {
          await upsertUserProfile(profile);
        } catch (err) {
          console.warn('Could not sync user profile:', err);
        }

        try {
          const [remoteFavs, remoteInquiries] = await Promise.all([
            fetchUserFavoriteIds(firebaseUser.uid),
            fetchUserInquiries(firebaseUser.uid),
          ]);
          if (remoteFavs.length > 0) {
            setFavoriteIds((prev) => Array.from(new Set([...prev, ...remoteFavs])));
          }
          if (remoteInquiries.length > 0) {
            setInquiries((prev) => {
              const byId: Record<string, Inquiry> = {};
              for (const i of prev) byId[i.id] = i;
              for (const i of remoteInquiries) byId[i.id] = i;
              return Object.values(byId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            });
          }
        } catch (err) {
          console.warn('Could not load signed-in Firestore data:', err);
        }
      } else {
        setUser(null);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Mirror favorites, inquiries, and local owner listings to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage quota issues
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.inquiries, JSON.stringify(inquiries));
    } catch {
      // ignore storage quota issues
    }
  }, [inquiries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customResorts, JSON.stringify(localResorts));
    } catch {
      // ignore storage quota issues
    }
  }, [localResorts]);

  // Merge Firestore resorts, local custom resorts, and curated Kerala seed resorts
  const allResorts = useMemo(() => {
    const byId: Record<string, Resort> = {};
    for (const seed of SEED_RESORTS) byId[seed.id] = seed;
    for (const local of localResorts) byId[local.id] = local;
    for (const remote of firestoreResorts) byId[remote.id] = remote;
    return Object.values(byId);
  }, [firestoreResorts, localResorts]);

  const filteredResorts = useMemo(
    () => filterAndSortResorts(allResorts, filters),
    [allResorts, filters]
  );

  const districtCounts = useMemo(() => getDistrictCounts(allResorts), [allResorts]);

  const savedResorts = useMemo(
    () => allResorts.filter((r) => favoriteIds.includes(r.id)),
    [allResorts, favoriteIds]
  );

  const selectedResort = useMemo(
    () => allResorts.find((r) => r.id === selectedResortId) || null,
    [allResorts, selectedResortId]
  );

  const activeFilterCount = countActiveFilters(filters);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthMessage('Google Sign-In could not complete. You can continue browsing and saving locally.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleOpenResort = (resortId: string) => {
    setSelectedResortId(resortId);
    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: ActiveView) => {
    setActiveView(view);
    if (view !== 'detail') {
      setSelectedResortId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDistrictSpotlight = (district: KeralaDistrict) => {
    setFilters({
      ...DEFAULT_FILTERS,
      districts: [district],
    });
    setActiveView('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSave = async (resort: Resort) => {
    const currentlySaved = favoriteIds.includes(resort.id);
    const shouldSave = !currentlySaved;

    setFavoriteIds((prev) =>
      shouldSave ? Array.from(new Set([...prev, resort.id])) : prev.filter((id) => id !== resort.id)
    );

    if (authReady && user) {
      try {
        await toggleUserFavoriteInFirestore(user.uid, resort, shouldSave);
      } catch (err) {
        console.warn('Saved locally; Firestore favorite sync skipped:', err);
      }
    }
  };

  const handleSubmitInquiry = async (
    resort: Resort,
    input: InquiryFormInput
  ): Promise<{ syncedToFirestore: boolean }> => {
    const isInFirestore = resort.source === 'firestore';
    if (authReady && user && isInFirestore) {
      const savedInquiry = await submitInquiryToFirestore(resort, input);
      setInquiries((prev) => [savedInquiry, ...prev]);
      return { syncedToFirestore: true };
    }

    const now = new Date().toISOString();
    const localInquiry: Inquiry = {
      id: `local-inq-${Date.now()}`,
      resortId: resort.id,
      resortName: resort.name,
      resortOwnerId: resort.ownerId,
      userId: user?.uid || 'guest-local',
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
      syncedToFirestore: false,
    };
    setInquiries((prev) => [localInquiry, ...prev]);
    return { syncedToFirestore: false };
  };

  const handleSaveResort = async (
    input: ResortFormInput,
    existingId?: string
  ): Promise<{ syncedToFirestore: boolean }> => {
    if (authReady && user) {
      const saved = await saveResortToFirestore(input, existingId);
      setFirestoreResorts((prev) => {
        const filtered = prev.filter((r) => r.id !== saved.id);
        return [saved, ...filtered];
      });
      return { syncedToFirestore: true };
    }

    const id = existingId || slugifyResortId(input.name);
    const now = new Date().toISOString();
    const localResort: Resort = {
      id,
      name: input.name.trim(),
      district: input.district,
      locationLabel: input.locationLabel.trim(),
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      vibe: input.vibe.trim(),
      startingPrice: Number(input.startingPrice),
      rating: 4.8,
      reviewCount: 1,
      maxGuests: Number(input.maxGuests),
      petFriendly: Boolean(input.petFriendly),
      featured: false,
      groupTypes: input.groupTypes,
      amenities: input.amenities,
      activities: input.activities,
      tags: input.tags,
      images: input.images,
      rooms: input.rooms,
      contactPhone: input.contactPhone.trim(),
      whatsappNumber: input.whatsappNumber.replace(/[^0-9]/g, ''),
      coordinates: input.coordinates,
      ownerId: 'local-owner',
      source: 'seed',
      createdAt: now,
      updatedAt: now,
    };

    setLocalResorts((prev) => {
      const filtered = prev.filter((r) => r.id !== id);
      return [localResort, ...filtered];
    });
    return { syncedToFirestore: false };
  };

  const handleDeleteResort = async (resort: Resort) => {
    if (resort.source === 'firestore' && user) {
      try {
        await deleteResortFromFirestore(resort.id);
        setFirestoreResorts((prev) => prev.filter((r) => r.id !== resort.id));
      } catch (err) {
        console.warn('Could not delete Firestore resort:', err);
      }
    }
    setLocalResorts((prev) => prev.filter((r) => r.id !== resort.id));
  };

  const handleUpdateInquiryStatus = async (
    inquiry: Inquiry,
    status: Exclude<InquiryStatus, 'pending'>
  ) => {
    if (inquiry.syncedToFirestore && user) {
      try {
        await updateInquiryStatusInFirestore(inquiry.id, status);
      } catch (err) {
        console.warn('Could not update Firestore inquiry status:', err);
      }
    }
    setInquiries((prev) =>
      prev.map((item) =>
        item.id === inquiry.id
          ? { ...item, status, updatedAt: new Date().toISOString() }
          : item
      )
    );
  };

  const handleSyncCuratedToFirestore = async (): Promise<number> => {
    let synced = 0;
    const newlySaved: Resort[] = [];
    for (const seed of SEED_RESORTS) {
      const saved = await saveResortToFirestore(
        {
          name: seed.name,
          district: seed.district,
          locationLabel: seed.locationLabel,
          tagline: seed.tagline,
          description: seed.description,
          vibe: seed.vibe,
          startingPrice: seed.startingPrice,
          maxGuests: seed.maxGuests,
          petFriendly: seed.petFriendly,
          groupTypes: seed.groupTypes,
          amenities: seed.amenities,
          activities: seed.activities,
          tags: seed.tags,
          images: seed.images,
          rooms: seed.rooms,
          contactPhone: seed.contactPhone,
          whatsappNumber: seed.whatsappNumber,
          coordinates: seed.coordinates,
        },
        seed.id
      );
      newlySaved.push(saved);
      synced += 1;
    }
    setFirestoreResorts((prev) => {
      const byId: Record<string, Resort> = {};
      for (const item of prev) byId[item.id] = item;
      for (const item of newlySaved) byId[item.id] = item;
      return Object.values(byId);
    });
    return synced;
  };

  const handleHeroQuickGroup = (groupType: GroupType) => {
    setFilters((prev) => {
      const exists = prev.groupTypes.includes(groupType);
      return {
        ...prev,
        groupTypes: exists
          ? prev.groupTypes.filter((g) => g !== groupType)
          : [groupType],
      };
    });
    const catalog = document.getElementById('resort-catalog');
    catalog?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF8] text-[#1C2520]">
      {/* Google Maps Platform Demo Quota Banner (triggered only if quota exceeded) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        activeView={activeView}
        savedCount={favoriteIds.length}
        user={user}
        authLoading={authLoading}
        onNavigate={handleNavigate}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {authMessage && (
        <div className="bg-[#F2F4F0] border-b border-[#E4E2DA] px-4 py-2 text-center text-xs text-[#1C2520]">
          <span>{authMessage}</span>{' '}
          <button
            type="button"
            onClick={() => setAuthMessage(null)}
            className="underline font-medium text-[#1E4D3B] ml-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1">
        {/* View 1: Homepage & Filterable Resort Catalog */}
        {activeView === 'explore' && (
          <>
            {/* Editorial Split Hero Section */}
            <section className="border-b border-[#E4E2DA] bg-[#F5F6F1]">
              <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  {/* Left Editorial Copy & Smart Search */}
                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-[#1E4D3B] mb-3">
                      Curated Group Stays Across Kerala
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1C2520] leading-[1.12] tracking-tight text-balance">
                      Find the right Kerala resort without endless phone calls.
                    </h1>
                    <p className="mt-4 text-base text-[#57635B] leading-relaxed max-w-[54ch]">
                      Filter verified Wayanad villas, Munnar tea cottages, Vagamon cliff retreats, and Alleppey backwater sanctuaries by group type, nightly budget, campfire, pool, and capacity.
                    </p>

                    {/* Primary Smart Search Input */}
                    <div className="mt-7 flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <label htmlFor="hero-resort-search" className="sr-only">
                          Search Kerala resorts by district, name, or activity
                        </label>
                        <Search
                          className="w-4 h-4 text-[#57635B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="hero-resort-search"
                          type="text"
                          value={filters.searchQuery}
                          onChange={(e) =>
                            setFilters({ ...filters, searchQuery: e.target.value })
                          }
                          placeholder="Try Wayanad campfire, Munnar family, or Alleppey boating…"
                          className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-[#DCDAD1] rounded-lg text-[#1C2520] placeholder:text-[#8A948D] focus:outline-none focus:border-[#1E4D3B] focus:ring-1 focus:ring-[#1E4D3B]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('resort-catalog');
                          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="px-6 py-3 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Search Stays
                      </button>
                    </div>

                    {/* Interactive Group Quick-Filter Controls */}
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[#57635B] mr-1">Quick filter:</span>
                      {GROUP_TYPES.map((groupType) => {
                        const active = filters.groupTypes.includes(groupType);
                        return (
                          <button
                            key={groupType}
                            type="button"
                            onClick={() => handleHeroQuickGroup(groupType)}
                            aria-pressed={active}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                                : 'bg-white text-[#1C2520] border-[#E4E2DA] hover:bg-[#F2F4F0]'
                            }`}
                          >
                            {groupType}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Focal Photography Frame */}
                  <div className="lg:col-span-6">
                    <div className="relative h-full min-h-[260px] lg:min-h-[380px] aspect-[16/10] lg:aspect-auto w-full rounded-2xl overflow-hidden border border-[#E4E2DA] bg-[#E9EFEA]">
                      <ResortImage
                        src={RESORT_MEDIA.hero}
                        alt="Luxury Kerala eco-resort infinity pool overlooking misty Western Ghats hills at sunrise"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 sm:p-6 pt-12">
                        <p className="text-xs font-medium text-white/90">
                          Wayanad · Munnar · Idukki · Alleppey · Kozhikode
                        </p>
                        <p className="font-display text-lg sm:text-xl text-white mt-1 text-balance leading-snug">
                          Direct host tariffs, verified group policies & live location maps.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Catalog + Sticky Filter Sidebar */}
            <section
              id="resort-catalog"
              className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12"
            >
              <div className="flex flex-col lg:flex-row gap-8 items-start">
                {/* Desktop Sticky Sidebar */}
                <div className="hidden lg:block w-[300px] shrink-0 sticky top-24">
                  <FilterSidebar
                    filters={filters}
                    districtCounts={districtCounts}
                    totalMatches={filteredResorts.length}
                    onChange={setFilters}
                    onReset={() => setFilters(DEFAULT_FILTERS)}
                  />
                </div>

                {/* Right Results Area */}
                <div className="flex-1 min-w-0 w-full">
                  {/* Catalog Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E4E2DA]">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
                        Kerala Resorts Directory
                      </h2>
                      <p
                        data-testid="results-count"
                        className="text-sm text-[#57635B] tabular-nums mt-0.5"
                      >
                        Showing {filteredResorts.length} of {allResorts.length} verified stays
                        {filters.districts.length > 0 && ` in ${filters.districts.join(', ')}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Mobile Filter Drawer Trigger */}
                      <button
                        type="button"
                        onClick={() => setMobileFilterOpen(true)}
                        className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C2520] bg-white border border-[#E4E2DA] hover:bg-[#F2F4F0] rounded-lg cursor-pointer"
                      >
                        <SlidersHorizontal className="w-4 h-4 text-[#1E4D3B]" aria-hidden="true" />
                        Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                      </button>

                      {/* Sort Selector */}
                      <div className="inline-flex items-center gap-2">
                        <ArrowUpDown className="w-4 h-4 text-[#57635B] hidden sm:block" aria-hidden="true" />
                        <label htmlFor="sort-resorts-select" className="sr-only">
                          Sort resorts
                        </label>
                        <select
                          id="sort-resorts-select"
                          value={filters.sortBy}
                          onChange={(e) =>
                            setFilters({ ...filters, sortBy: e.target.value as SortOption })
                          }
                          className="px-3.5 py-2.5 text-sm bg-white border border-[#E4E2DA] rounded-lg text-[#1C2520] focus:outline-none focus:border-[#1E4D3B] cursor-pointer"
                        >
                          <option value="featured">Recommended</option>
                          <option value="price_asc">Price: Low to High</option>
                          <option value="price_desc">Price: High to Low</option>
                          <option value="rating_desc">Highest Rated</option>
                          <option value="capacity_desc">Largest Group Capacity</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Active Filter Summary Strip (interactive removable controls) */}
                  {activeFilterCount > 0 && (
                    <div className="flex flex-wrap items-center gap-2 mb-6">
                      {filters.districts.map((d) => (
                        <button
                          key={`active-dist-${d}`}
                          type="button"
                          onClick={() =>
                            setFilters({
                              ...filters,
                              districts: filters.districts.filter((x) => x !== d),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F2F4F0] hover:bg-[#E5E9E2] text-[#1C2520] border border-[#E4E2DA] rounded-lg cursor-pointer"
                        >
                          {d}
                          <X className="w-3 h-3 text-[#57635B]" aria-hidden="true" />
                        </button>
                      ))}
                      {filters.groupTypes.map((g) => (
                        <button
                          key={`active-group-${g}`}
                          type="button"
                          onClick={() =>
                            setFilters({
                              ...filters,
                              groupTypes: filters.groupTypes.filter((x) => x !== g),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F2F4F0] hover:bg-[#E5E9E2] text-[#1C2520] border border-[#E4E2DA] rounded-lg cursor-pointer"
                        >
                          {g}
                          <X className="w-3 h-3 text-[#57635B]" aria-hidden="true" />
                        </button>
                      ))}
                      {filters.amenities.map((a) => (
                        <button
                          key={`active-amenity-${a}`}
                          type="button"
                          onClick={() =>
                            setFilters({
                              ...filters,
                              amenities: filters.amenities.filter((x) => x !== a),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F2F4F0] hover:bg-[#E5E9E2] text-[#1C2520] border border-[#E4E2DA] rounded-lg cursor-pointer"
                        >
                          {a}
                          <X className="w-3 h-3 text-[#57635B]" aria-hidden="true" />
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFilters(DEFAULT_FILTERS)}
                        className="text-xs font-medium text-[#8C5A3C] hover:underline px-2 py-1 cursor-pointer"
                      >
                        Clear all
                      </button>
                    </div>
                  )}

                  {/* Resort Cards Grid or Empty State */}
                  {filteredResorts.length === 0 ? (
                    <div
                      data-testid="empty-catalog-state"
                      className="bg-white border border-[#E4E2DA] rounded-xl p-12 text-center"
                    >
                      <h3 className="font-display text-xl font-semibold text-[#1C2520]">
                        No resorts match all selected filters
                      </h3>
                      <p className="text-sm text-[#57635B] mt-2 mb-6 max-w-md mx-auto leading-relaxed">
                        Try widening your nightly budget, lowering minimum guest capacity, or unchecking one of the activity filters.
                      </p>
                      <button
                        type="button"
                        onClick={() => setFilters(DEFAULT_FILTERS)}
                        className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors cursor-pointer"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  ) : (
                    <div
                      data-testid="resort-grid"
                      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6"
                    >
                      {filteredResorts.map((resort) => (
                        <ResortCard
                          key={resort.id}
                          resort={resort}
                          isSaved={favoriteIds.includes(resort.id)}
                          onSelect={handleOpenResort}
                          onToggleSave={handleToggleSave}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Mobile Filter Slide-Over Sheet */}
            {mobileFilterOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Filter Kerala resorts"
                className="fixed inset-0 z-50 lg:hidden flex"
              >
                <div
                  className="fixed inset-0 bg-black/40"
                  onClick={() => setMobileFilterOpen(false)}
                />
                <div className="relative z-10 w-full max-w-sm bg-[#FBFBF8] h-full overflow-y-auto p-4 ml-auto">
                  <FilterSidebar
                    filters={filters}
                    districtCounts={districtCounts}
                    totalMatches={filteredResorts.length}
                    onChange={setFilters}
                    onReset={() => setFilters(DEFAULT_FILTERS)}
                    onCloseMobile={() => setMobileFilterOpen(false)}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* View 2: Districts Spotlight */}
        {activeView === 'districts' && (
          <DistrictsView
            resorts={allResorts}
            onSelectDistrict={handleSelectDistrictSpotlight}
          />
        )}

        {/* View 3: Saved Resorts & Guest Inquiries */}
        {activeView === 'saved' && (
          <SavedView
            savedResorts={savedResorts}
            inquiries={inquiries}
            onSelectResort={handleOpenResort}
            onToggleSave={handleToggleSave}
            onExplore={() => handleNavigate('explore')}
          />
        )}

        {/* View 4: Resort Owner Portal (Admin Dashboard) */}
        {activeView === 'owner' && (
          <OwnerDashboard
            resorts={allResorts}
            inquiries={inquiries}
            user={user}
            onSignIn={handleSignIn}
            onSaveResort={handleSaveResort}
            onDeleteResort={handleDeleteResort}
            onUpdateInquiryStatus={handleUpdateInquiryStatus}
            onSyncCuratedToFirestore={handleSyncCuratedToFirestore}
            onViewResort={handleOpenResort}
          />
        )}

        {/* View 5: Detailed Resort Profile Page */}
        {activeView === 'detail' && selectedResort && (
          <ResortDetailView
            resort={selectedResort}
            isSaved={favoriteIds.includes(selectedResort.id)}
            user={user}
            onBack={() => handleNavigate('explore')}
            onToggleSave={handleToggleSave}
            onSubmitInquiry={handleSubmitInquiry}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-[#E4E2DA] bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-[#1C2520]">
              Malabar Haven
            </p>
            <p className="text-xs text-[#57635B] mt-1">
              Curated Kerala resorts for family reunions, friends’ getaways, couples, and corporate offsites.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#57635B]">
            <button
              type="button"
              onClick={() => handleNavigate('explore')}
              className="hover:text-[#1C2520] cursor-pointer"
            >
              Explore Stays
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('districts')}
              className="hover:text-[#1C2520] cursor-pointer"
            >
              Kerala Districts
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('owner')}
              className="hover:text-[#1C2520] cursor-pointer"
            >
              List Your Resort
            </button>
            <span>© {new Date().getFullYear()} Malabar Haven</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
