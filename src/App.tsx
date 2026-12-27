import React, { useEffect, lazy, Suspense, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Calculator,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  PawPrint,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AmenityIcon, GroupIcon, shortGroupLabel } from './components/AmenityIcon';
import { DistrictsView } from './components/DistrictsView';
import { FilterSidebar } from './components/FilterSidebar';
import { Navbar } from './components/Navbar';
import { ResortCard } from './components/ResortCard';
import { ResortImage } from './components/ResortImage';
import hillsPhoto from './assets/images/resort_munnar_hills_1796659412260.webp';
import backwatersPhoto from './assets/images/resort_alleppey_backwaters_1796659404793.webp';
import { SavedView } from './components/SavedView';
import { RESORT_MEDIA, SEED_RESORTS } from './data/keralaResorts';
import {
  GROUP_TYPES,
  KERALA_DISTRICTS,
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
  PRICE_BOUNDS,
  countActiveFilters,
  filterAndSortResorts,
  formatINR,
  getDistrictCounts,
  slugifyResortId,
  type InquiryFormInput,
  type ResortFormInput,
} from './utils/resortFilters';

import { accountKey, isResort, loadDrafts, migrateLegacyDrafts, ownedInquiries, readList, writeList } from './utils/accountData';
import { readRoute } from './utils/navigation';

const loadServices = () => import('./lib/firestoreService');
const loadAuth = () => import('./lib/accountAuth');
const OwnerDashboard = lazy(() => import('./components/OwnerDashboard').then(m => ({ default: m.OwnerDashboard })));
const ResortDetailView = lazy(() => import('./components/ResortDetailView').then(m => ({ default: m.ResortDetailView })));

const QUICK_AMENITIES = ['Swimming Pool', 'Campfire', 'Boating', 'Trekking', 'BBQ', 'Spa', 'Ayurveda Center'] as const;

const REGION_HIGHLIGHTS: { district: KeralaDistrict; label: string; image: string }[] = [
  { district: 'Wayanad', label: 'Misty forests', image: RESORT_MEDIA.wayanad },
  { district: 'Munnar', label: 'Tea slopes', image: RESORT_MEDIA.munnar },
  { district: 'Idukki', label: 'Cliff views', image: RESORT_MEDIA.idukki },
  { district: 'Alleppey', label: 'Backwaters', image: RESORT_MEDIA.alleppey },
  { district: 'Kozhikode', label: 'Coastal calm', image: RESORT_MEDIA.kozhikode },
];

const BUDGET_CHIPS = [
  { id: 'under-5k', label: 'Under ₹5K', min: PRICE_BOUNDS.min, max: 5000 },
  { id: '5k-8k', label: '₹5K – ₹8K', min: 5000, max: 8000 },
  { id: 'over-8k', label: '₹8K+', min: 8000, max: PRICE_BOUNDS.max },
] as const;

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => { migrateLegacyDrafts(); }, []);
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void loadAuth().then(({ observeAccount }) => {
      if (!active) return;
      unsubscribe = observeAccount(profile => { setUser(profile); setAuthReady(true); });
    }).catch(() => { if (active) setAuthReady(true); });
    return () => { active = false; unsubscribe?.(); };
  }, []);
  return <ResortDirectory key={user ? 'user:' + user.uid : 'guest'} user={user} authReady={authReady} />;
}

function ResortDirectory({ user, authReady }: { user: UserProfile | null; authReady: boolean }) {
  const uid = user?.uid ?? null;
  const [route, setRoute] = useState(() => readRoute(window.location.hash));
  const { view: activeView, resortId: selectedResortId } = route;
  useEffect(() => {
    const refresh = () => {
      setRoute(readRoute(window.location.hash));
      setFilterDrawerOpen(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', refresh);
    return () => window.removeEventListener('hashchange', refresh);
  }, []);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const filterDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!filterDrawerOpen) return;
    const dialog = filterDialog.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [filterDrawerOpen]);

  const [authLoading, setAuthLoading] = useState(false);
  const accountDialog = useRef<HTMLDialogElement>(null);
  const [register, setRegister] = useState(false);
  const [accountError, setAccountError] = useState('');
  function openAccount() {
    setRegister(false);
    setAccountError('');
    accountDialog.current?.showModal();
  }
  async function submitAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authLoading) return;
    const data = new FormData(event.currentTarget);
    setAuthLoading(true);
    setAccountError('');
    try {
      await (await loadAuth()).emailAccount(String(data.get('email')).trim(), String(data.get('password')), register);
      accountDialog.current?.close();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      const messages: Record<string, string> = {
        'auth/operation-not-allowed': 'Email accounts are disabled. Ask the project administrator to enable Email/Password in Firebase Authentication.',
        'auth/email-already-in-use': 'This email already has an account. Select Log in to continue.',
        'auth/weak-password': 'Choose a stronger password and try again.',
        'auth/network-request-failed': 'Check your connection and try again.',
        'auth/too-many-requests': 'Too many attempts. Please try again later.',
        'auth/invalid-credential': 'Check your email and password and try again.',
      };
      setAccountError(messages[code] || 'Could not complete your request. Check your details and try again.');
    } finally {
      setAuthLoading(false);
    }
  }
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const [firestoreResorts, setFirestoreResorts] = useState<Resort[]>([]);
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [canManageCatalog, setCanManageCatalog] = useState(false);
  const [localResorts, setLocalResorts] = useState(() =>
    readList('malabar_haven_custom_resorts_v1').filter(isResort)
  );
  const [favoriteIds, setFavoriteIds] = useState(() =>
    readList(accountKey('favorites', uid)).filter((id): id is string => typeof id === 'string')
  );
  const [legacyFavorites, setLegacyFavorites] = useState(() =>
    uid ? [] : readList('malabar_haven_favorites_v1').filter((id): id is string => typeof id === 'string')
  );

  const recoverShortlist = () => {
    const merged = [...new Set([...favoriteIds, ...legacyFavorites])];
    if (!writeList(accountKey('favorites', null), merged)) {
      setAuthMessage('Device storage is unavailable. Please try again.');
      return;
    }
    setFavoriteIds(merged);
    setLegacyFavorites([]);
    try { localStorage.removeItem('malabar_haven_favorites_v1'); } catch { /* Already recovered */ }
  };

  const [inquiries, setInquiries] = useState<Inquiry[]>(() => loadDrafts(uid));
  const favoriteChanges = useRef(new Map<string, boolean>());
  const favoriteWrites = useRef(new Map<string, Promise<void>>());
  const catalogChanges = useRef(new Map<string, Resort | null>());
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    let active = true;
    loadServices().then(service => service.fetchFirestoreResorts())
      .then((docs) => {
        if (active) {
          const merged = new Map(docs.map(item => [item.id, item]));
          for (const [id, resort] of catalogChanges.current) {
            if (resort) merged.set(id, resort);
            else merged.delete(id);
          }
          setFirestoreResorts([...merged.values()]);
          setCatalogState('ready');
        }
      })
      .catch(() => {
        if (active) setCatalogState('offline');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void loadServices().then(service => service.upsertUserProfile(user)).catch(() => {
      if (active) setAuthMessage('Profile sync is unavailable. You can keep browsing.');
    });
    void loadServices().then(service => service.fetchCatalogAdmin(user.uid)).then(allowed => { if (active) setCanManageCatalog(allowed); }).catch(() => {});
    void loadServices().then(service => service.fetchUserFavoriteIds(user.uid)).then(remote => {
      if (!active) return;
      const ids = new Set(remote);
      for (const [id, saved] of favoriteChanges.current) {
        if (saved) ids.add(id);
        else ids.delete(id);
      }
      setFavoriteIds([...ids]);
    }).catch(() => { if (active) setAuthMessage('Showing the saved resorts available on this device.'); });
    void loadServices().then(service => service.fetchUserInquiries(user.uid)).then(remote => {
      if (!active) return;
      setInquiries(current => {
        const byId = new Map(remote.map(item => [item.id, item]));
        for (const item of current) {
          const latest = byId.get(item.id);
          if (!latest || item.updatedAt >= latest.updatedAt) byId.set(item.id, item);
        }
        return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      });
    }).catch(() => { if (active) setAuthMessage('Your online inquiries could not be loaded. Refresh to try again.'); });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    writeList(accountKey('favorites', uid), favoriteIds);
  }, [favoriteIds, uid]);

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
      await (await loadAuth()).signIn();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
      if (code === 'auth/unauthorized-domain') {
        setAuthMessage(`Google Sign-In is unavailable on ${window.location.hostname}. Ask the project administrator to add this host to Firebase Authentication’s authorized domains.`);
      } else if (code === 'auth/popup-blocked') {
        setAuthMessage('Allow pop-ups for this site, then select Sign In again.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthMessage('Google Sign-In could not complete. You can continue browsing and saving locally.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try { await (await loadAuth()).signOutAccount(); } catch { setAuthMessage('Sign-out failed. Please try again.'); }
  };

  const handleOpenResort = (id: string) => { window.location.hash = '/stay/' + encodeURIComponent(id); };
  const handleNavigate = (view: ActiveView) => { window.location.hash = '/' + view; };

  const scrollToCatalog = () => {
    const catalog = document.getElementById('resort-catalog');
    catalog?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectDistrictSpotlight = (district: KeralaDistrict) => {
    setFilters({ ...DEFAULT_FILTERS, districts: [district] });
    if (activeView === 'explore') {
      scrollToCatalog();
    } else {
      handleNavigate('explore');
    }
  };

  const handleToggleQuickGroup = (groupType: GroupType) => {
    setFilters((prev) => {
      const exists = prev.groupTypes.includes(groupType);
      return {
        ...prev,
        groupTypes: exists
          ? prev.groupTypes.filter((g) => g !== groupType)
          : [...prev.groupTypes, groupType],
      };
    });
  };

  const handleToggleQuickAmenity = (amenity: string) => {
    setFilters((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity],
      };
    });
  };

  const handleToggleSave = async (resort: Resort) => {
    const currentlySaved = favoriteChanges.current.get(resort.id) ?? favoriteIds.includes(resort.id);
    const shouldSave = !currentlySaved;
    favoriteChanges.current.set(resort.id, shouldSave);

    setFavoriteIds((prev) =>
      shouldSave ? Array.from(new Set([...prev, resort.id])) : prev.filter((id) => id !== resort.id)
    );

    if (authReady && user) {
      try {
        const previous = favoriteWrites.current.get(resort.id) ?? Promise.resolve();
        const write = previous.catch(() => {}).then(loadServices).then(service => service.toggleUserFavoriteInFirestore(user.uid, resort, shouldSave));
        favoriteWrites.current.set(resort.id, write);
        try { await write; }
        finally { if (favoriteWrites.current.get(resort.id) === write) favoriteWrites.current.delete(resort.id); }
      } catch {
        setAuthMessage('Your shortlist changed on this device. Account sync failed.');
      }
    }
  };

  const handleSubmitInquiry = async (
    resort: Resort,
    input: InquiryFormInput
  ): Promise<{ syncedToFirestore: boolean }> => {
    const isInFirestore = resort.source === 'firestore';
    if (authReady && user && isInFirestore) {
      const savedInquiry = await (await loadServices()).submitInquiryToFirestore(user.uid, resort, input);
      setInquiries((prev) => [savedInquiry, ...prev]);
      return { syncedToFirestore: true };
    }

    const now = new Date().toISOString();
    const localInquiry: Inquiry = {
      id: 'local-inq-' + crypto.randomUUID(),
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
    const drafts = [localInquiry, ...loadDrafts(uid)];
    if (!writeList(accountKey('drafts', uid), drafts)) throw new Error('Device storage is full or unavailable. Contact the host directly.');
    setInquiries((prev) => [localInquiry, ...prev]);
    return { syncedToFirestore: false };
  };

  const handleSaveResort = async (
    input: ResortFormInput,
    existingId?: string
  ): Promise<{ syncedToFirestore: boolean }> => {
    if (authReady && user) {
      const saved = await (await loadServices()).saveResortToFirestore(user.uid, input, existingId);
      catalogChanges.current.set(saved.id, saved);
      setFirestoreResorts((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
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
      rating: 0,
      reviewCount: 0,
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

    const next = [localResort, ...localResorts.filter(r => r.id !== id)];
    if (!writeList('malabar_haven_custom_resorts_v1', next)) throw new Error('Unable to save this listing on your device.');
    setLocalResorts(next);
    return { syncedToFirestore: false };
  };

  const handleDeleteResort = async (resort: Resort) => {
    if (resort.source === 'firestore') {
      if (!user || resort.ownerId !== user.uid) throw new Error('Only the listing owner can remove this resort.');
      await (await loadServices()).deleteResortFromFirestore(resort.id);
      catalogChanges.current.set(resort.id, null);
      setFirestoreResorts(prev => prev.filter(item => item.id !== resort.id));
    } else {
      if (user || resort.ownerId !== 'local-owner') throw new Error('This listing cannot be removed here.');
      const next = localResorts.filter(item => item.id !== resort.id);
      if (!writeList('malabar_haven_custom_resorts_v1', next)) throw new Error('Unable to remove this local listing.');
      setLocalResorts(next);
    }
  };

  const handleUpdateInquiryStatus = async (
    inquiry: Inquiry,
    status: Exclude<InquiryStatus, 'pending'>
  ) => {
    if (!ownedInquiries([inquiry], uid).length || inquiry.status !== 'pending') {
      throw new Error('Only the host can respond to a pending inquiry.');
    }
    if (inquiry.syncedToFirestore) await (await loadServices()).updateInquiryStatusInFirestore(inquiry.id, status);
    const updated = { ...inquiry, status, updatedAt: new Date().toISOString() };
    if (!inquiry.syncedToFirestore && !writeList(accountKey('drafts', uid),
      loadDrafts(uid).map(item => item.id === inquiry.id ? updated : item))) {
      throw new Error('Unable to update this local inquiry.');
    }
    setInquiries(prev => prev.map(item => item.id === inquiry.id ? updated : item));
  };

  const handleSyncCuratedToFirestore = async (): Promise<number> => {
    let synced = 0;
    if (!user || !canManageCatalog || catalogState !== 'ready') throw new Error('Catalog administration is unavailable.');
    for (const seed of SEED_RESORTS) {
      if (firestoreResorts.some(item => item.id === seed.id)) continue;
      const saved = await (await loadServices()).saveResortToFirestore(
        user.uid, {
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
        seed.id, seed
      );
      if (!saved) continue;
      catalogChanges.current.set(saved.id, saved);
      setFirestoreResorts(prev => [saved, ...prev.filter(item => item.id !== saved.id)]);
      synced += 1;
    }
    return synced;
  };

  const minCatalogPrice = allResorts.length > 0 ? Math.min(...allResorts.map(r => r.startingPrice)) : 3900;
  const activeDistrictCount = Object.values(districtCounts).filter(c => c > 0).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F7F2] text-[#15211B] pb-20 md:pb-0">
      <a
        href="#main-content"
        onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0F3D2E] focus:text-white"
      >
        Skip to main content
      </a>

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
        savedCount={savedResorts.length}
        user={user}
        authLoading={authLoading || !authReady}
        onNavigate={handleNavigate}
        onSignIn={openAccount}
        onSignOut={handleSignOut}
      />

      <dialog ref={accountDialog} aria-labelledby="account-title" onClose={event => event.currentTarget.querySelector('form')?.reset()} className="m-auto w-[min(92vw,26rem)] rounded-3xl bg-white p-7 shadow-xl backdrop:bg-black/50">
        <div className="flex items-center justify-between mb-5">
          <h2 id="account-title" className="font-display text-3xl">{register ? 'Create an account' : 'Log in'}</h2>
          <button type="button" aria-label="Close account form" onClick={() => accountDialog.current?.close()}><X size={20} /></button>
        </div>
        <form onSubmit={submitAccount} className="grid gap-4">
          <label className="grid gap-1 text-sm">Email address<input name="email" type="email" autoComplete="email" required className="border rounded-xl px-3 py-2" /></label>
          <label className="grid gap-1 text-sm">Password<input key={String(register)} name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 6 : undefined} required className="border rounded-xl px-3 py-2" /></label>
          {accountError && <p role="alert" className="text-sm text-red-800">{accountError}</p>}
          <button disabled={authLoading} className="rounded-full bg-[#0F3D2E] py-3 font-semibold text-white">{authLoading ? 'Connecting…' : register ? 'Create account' : 'Log in'}</button>
          <button type="button" disabled={authLoading} className="text-sm underline" onClick={() => { setRegister(!register); setAccountError(''); }}>{register ? 'Already registered? Log in' : 'New here? Register'}</button>
          <button type="button" disabled={authLoading} className="border rounded-full py-2" onClick={() => { accountDialog.current?.close(); void handleSignIn(); }}>Continue with Google</button>
        </form>
      </dialog>
      {authMessage && (
        <div role="status" className="bg-[#EAF3EE] border-b border-[#CFE0D6] px-4 py-2.5 text-center text-xs sm:text-sm text-[#15211B]">
          <span>{authMessage}</span>{' '}
          <button
            type="button"
            onClick={() => setAuthMessage(null)}
            className="underline font-semibold text-[#0F3D2E] ml-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Suspense fallback={<p role="status" className="p-12 text-center text-sm text-[#4E5D55]">Loading view…</p>}>
          {!authReady && (activeView === 'owner' || activeView === 'saved') && (
            <p className="p-12 text-center text-sm text-[#4E5D55]" role="status">Loading your account…</p>
          )}

          {/* VIEW 1: EXPLORE — Immersive Hero + Guided Search + Ribbon Filters + Full-Width Grid */}
          {activeView === 'explore' && (
            <>
              {/* Cinematic Full-Bleed Kerala Hero */}
              <section className="relative overflow-hidden bg-[#0F3D2E]">
                <div className="absolute inset-0">
                  <ResortImage
                    priority
                    src={RESORT_MEDIA.hero}
                    alt="Kerala infinity pool resort overlooking misty Western Ghats hills at sunrise"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-linear-to-r from-[#09291f]/95 via-[#09291f]/70 to-[#09291f]/25" />
                </div>

                <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-14 sm:pb-16 lg:pb-20">
                  <div className="max-w-2xl animate-fade-up">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-semibold text-[#F6E6C6] mb-5">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {allResorts.length} handpicked stays across {activeDistrictCount} Kerala districts
                    </span>

                    <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-semibold text-white leading-[1.08] tracking-tight text-balance">
                      Find your stay in Kerala.
                    </h1>

                    <p className="mt-4 text-base sm:text-lg text-white leading-relaxed max-w-[46ch]">
                      Compare resorts for your group, estimate your stay, and chat directly with hosts on WhatsApp.
                    </p>
                  </div>

                  {/* Unified Floating Search Capsule — 3 Simple Questions */}
                  <div className="mt-7 max-w-[1040px] bg-white rounded-2xl p-3 shadow-luxury-lg animate-fade-up">
                    <div className="grid grid-cols-2 lg:grid-cols-12 gap-2 items-center">
                      {/* 1. Where / Search */}
                      <div className="col-span-2 lg:col-span-5 relative rounded-lg bg-[#F6F7F3] px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#37654E]">
                        <label
                          htmlFor="hero-resort-search"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D2E] mb-0.5"
                        >
                          Destination or amenity
                        </label>
                        <div className="relative flex items-center">
                          <Search className="w-4 h-4 text-[#718077] mr-2 shrink-0" aria-hidden="true" />
                          <input
                            id="hero-resort-search"
                            type="text"
                            value={filters.searchQuery}
                            onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
                            onKeyDown={(e) => { if (e.key === 'Enter') scrollToCatalog(); }}
                            placeholder="Wayanad, campfire, boating…"
                            className="w-full text-sm font-medium text-[#15211B] placeholder:text-[#718077] bg-transparent focus:outline-none"
                          />
                          {filters.searchQuery && (
                            <button
                              type="button"
                              onClick={() => setFilters({ ...filters, searchQuery: '' })}
                              aria-label="Clear search"
                              className="p-1 text-[#718077] hover:text-[#15211B]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 2. Who's going? */}
                      <div className="lg:col-span-2 rounded-lg bg-[#F6F7F3] px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#37654E]">
                        <label
                          htmlFor="hero-group-select"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D2E] mb-0.5"
                        >
                          Group type
                        </label>
                        <select
                          id="hero-group-select"
                          value={filters.groupTypes[0] || ''}
                          onChange={(e) => {
                            const val = e.target.value as GroupType | '';
                            setFilters({
                              ...filters,
                              groupTypes: val ? [val] : [],
                            });
                          }}
                          className="w-full text-sm font-medium text-[#15211B] bg-transparent focus:outline-none cursor-pointer"
                        >
                          <option value="">Any group</option>
                          {GROUP_TYPES.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                      </div>

                      {/* 3. Guests stepper */}
                      <div className="lg:col-span-3 px-2 py-1">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D2E] mb-0.5">
                          Guests
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={filters.minGuests <= 1}
                            onClick={() => setFilters({ ...filters, minGuests: Math.max(1, filters.minGuests - 1) })}
                            aria-label="Decrease guests"
                            className="w-6 h-6 rounded-full border border-[#E4DFD3] bg-[#F9F7F2] hover:bg-[#EAF3EE] flex items-center justify-center text-[#15211B]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-semibold text-[#15211B] tabular-nums min-w-[28px] text-center">
                            {filters.minGuests}+
                          </span>
                          <button
                            type="button"
                            disabled={filters.minGuests >= 200}
                            onClick={() => setFilters({ ...filters, minGuests: Math.min(200, filters.minGuests + 1) })}
                            aria-label="Increase guests"
                            className="w-6 h-6 rounded-full border border-[#E4DFD3] bg-[#F9F7F2] hover:bg-[#EAF3EE] flex items-center justify-center text-[#15211B]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* CTA */}
                      <div className="col-span-2">
                        <button
                          type="button"
                          onClick={scrollToCatalog}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#B85D32] hover:bg-[#9C4B24] rounded-2xl sm:rounded-full transition-all shadow-luxury-sm whitespace-nowrap"
                        >
                          <Search className="w-4 h-4" aria-hidden="true" />
                          Find Stays
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick Trust Strip */}
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-white/85">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#E8C88A]" aria-hidden="true" />
                      From {formatINR(minCatalogPrice)}/night
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-[#E8C88A]" aria-hidden="true" />
                      Direct host WhatsApp &amp; phone
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#E8C88A]" aria-hidden="true" />
                      Zero booking commission
                    </span>
                  </div>
                </div>
              </section>

              {/* Sticky Quick-Filter Ribbon — Effortless One-Tap Discovery */}
              <div className="sticky top-[72px] z-30 bg-[#F9F7F2]/96 backdrop-blur-md border-b border-[#E4DFD3]">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
                  <div className="relative flex-1 min-w-0">
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 pr-10">
                      {/* Group chips */}
                      {GROUP_TYPES.map((groupType) => {
                        const active = filters.groupTypes.includes(groupType);
                        return (
                          <button
                            key={`ribbon-${groupType}`}
                            type="button"
                            onClick={() => handleToggleQuickGroup(groupType)}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-1.5 py-2 text-xs rounded-full border transition-all duration-200 active:scale-[0.95] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                              active
                                ? 'pl-3.5 pr-2 bg-[#0F3D2E] text-white border-[#0F3D2E] font-semibold ring-2 ring-[#0F3D2E]/15 shadow-[0_6px_16px_-6px_rgba(15,61,46,0.55)] animate-chip-pop'
                                : 'px-3.5 bg-white text-[#15211B] border-[#E0DAD0] font-semibold hover:-translate-y-[1px] hover:border-[#0F3D2E]/35 hover:shadow-luxury-sm'
                            }`}
                          >
                            <GroupIcon
                              groupType={groupType}
                              className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#E8C88A]' : 'text-[#0F3D2E]'}`}
                            />
                            <span>{shortGroupLabel(groupType)}</span>
                            {active && (
                              <span className="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-white/20 text-white" aria-hidden="true">
                                <X className="w-2.5 h-2.5 stroke-[2.6]" />
                              </span>
                            )}
                          </button>
                        );
                      })}

                      <span className="h-5 w-px bg-[#DFD9CC] shrink-0 mx-1" aria-hidden="true" />

                      {/* Top Amenity chips */}
                      {QUICK_AMENITIES.map((amenity) => {
                        const active = filters.amenities.includes(amenity);
                        const label = amenity === 'Swimming Pool' ? 'Pool' : amenity === 'Ayurveda Center' ? 'Ayurveda' : amenity;
                        return (
                          <button
                            key={`ribbon-${amenity}`}
                            type="button"
                            onClick={() => handleToggleQuickAmenity(amenity)}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-1.5 py-2 text-xs rounded-full border transition-all duration-200 active:scale-[0.95] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                              active
                                ? 'pl-3.5 pr-2 bg-[#0F3D2E] text-white border-[#0F3D2E] font-semibold ring-2 ring-[#0F3D2E]/15 shadow-[0_6px_16px_-6px_rgba(15,61,46,0.55)] animate-chip-pop'
                                : 'px-3.5 bg-white text-[#3E4C44] border-[#E0DAD0] font-medium hover:-translate-y-[1px] hover:text-[#15211B] hover:border-[#0F3D2E]/35 hover:shadow-luxury-sm'
                            }`}
                          >
                            <AmenityIcon
                              name={amenity}
                              className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#E8C88A]' : 'text-[#5A6B61]'}`}
                            />
                            <span>{label}</span>
                            {active && (
                              <span className="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-white/20 text-white" aria-hidden="true">
                                <X className="w-2.5 h-2.5 stroke-[2.6]" />
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {/* Pet Friendly chip */}
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, petFriendlyOnly: !filters.petFriendlyOnly })}
                        aria-pressed={filters.petFriendlyOnly}
                        className={`inline-flex items-center gap-1.5 py-2 text-xs rounded-full border transition-all duration-200 active:scale-[0.95] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D32] ${
                          filters.petFriendlyOnly
                            ? 'pl-3.5 pr-2 bg-[#B85D32] text-white border-[#B85D32] font-semibold ring-2 ring-[#B85D32]/15 shadow-[0_6px_16px_-6px_rgba(184,93,50,0.5)] animate-chip-pop'
                            : 'px-3.5 bg-white text-[#3E4C44] border-[#E0DAD0] font-medium hover:-translate-y-[1px] hover:text-[#15211B] hover:border-[#B85D32]/40 hover:shadow-luxury-sm'
                        }`}
                      >
                        <PawPrint
                          className={`w-3.5 h-3.5 shrink-0 ${filters.petFriendlyOnly ? 'text-[#F6E6C6]' : 'text-[#B85D32]'}`}
                          aria-hidden="true"
                        />
                        <span>Pet Friendly</span>
                        {filters.petFriendlyOnly && (
                          <span className="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-white/20 text-white" aria-hidden="true">
                            <X className="w-2.5 h-2.5 stroke-[2.6]" />
                          </span>
                        )}
                      </button>
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 inset-y-0 w-10 bg-gradient-to-l from-[#F9F7F2] via-[#F9F7F2]/80 to-transparent"
                    />
                  </div>

                  {/* All Filters Trigger Button (Always accessible on desktop & mobile!) */}
                  <button
                    type="button"
                    onClick={() => setFilterDrawerOpen(true)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-full border transition-all whitespace-nowrap shrink-0 shadow-luxury-sm ${
                      activeFilterCount > 0
                        ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                        : 'bg-white text-[#15211B] border-[#CFC8B8] hover:border-[#0F3D2E]'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                    <span>Filters</span>
                    {activeFilterCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#B85D32] text-white text-[11px] font-bold tabular-nums">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Compact Visual Districts Strip */}
              <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-2">
                <div className="flex items-end justify-between gap-4 mb-4">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#15211B]">
                      Browse by Kerala region
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4E5D55] mt-0.5">
                      Tap a destination to filter stays immediately
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('districts')}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F3D2E] hover:text-[#B85D32] transition-colors whitespace-nowrap shrink-0"
                  >
                    All districts
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {REGION_HIGHLIGHTS.map((region) => {
                    const count = districtCounts[region.district] || 0;
                    const active = filters.districts.includes(region.district);
                    return (
                      <button
                        key={region.district}
                        type="button"
                        onClick={() => {
                          setFilters((prev) => ({
                            ...prev,
                            districts: prev.districts.includes(region.district)
                              ? prev.districts.filter((d) => d !== region.district)
                              : [region.district],
                          }));
                          scrollToCatalog();
                        }}
                        aria-pressed={active}
                        className={`group relative aspect-[16/10] rounded-2xl overflow-hidden text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                          active
                            ? 'ring-3 ring-[#0F3D2E] ring-offset-2 ring-offset-[#F9F7F2] shadow-luxury-md'
                            : 'shadow-luxury-sm hover:shadow-luxury-md'
                        }`}
                      >
                        <ResortImage
                          src={region.image}
                          alt={`${region.district} resorts`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A251B]/88 via-[#0A251B]/25 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5 text-white">
                          <p className="font-display text-base font-semibold leading-tight flex items-center justify-between gap-1">
                            <span>{region.district}</span>
                            {active && <CheckCircle2 className="w-4 h-4 text-[#E8C88A] shrink-0" aria-hidden="true" />}
                          </p>
                          <p className="text-[11px] text-white/85 tabular-nums mt-0.5">
                            {region.label} · {count} {count === 1 ? 'stay' : 'stays'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Main Full-Width Resort Catalog */}
              <section
                id="resort-catalog"
                className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-11 scroll-mt-[132px]"
              >
                {/* Toolbar */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-6 border-b border-[#E4DFD3]">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B]">
                      {filters.districts.length === 1
                        ? `Resorts in ${filters.districts[0]}`
                        : 'Curated Kerala Resorts'}
                    </h2>
                    <p
                      data-testid="results-count"
                      aria-live="polite"
                      className="text-sm text-[#4E5D55] tabular-nums mt-1"
                    >
                      {catalogState === 'offline' && 'Live listings unavailable. '}
                      Showing <strong className="text-[#15211B]">{filteredResorts.length}</strong> of {allResorts.length} stays
                      {filters.districts.length > 0 && ` in ${filters.districts.join(', ')}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Quick Budget Chips */}
                    <div className="hidden sm:flex items-center gap-1.5 mr-1">
                      {BUDGET_CHIPS.map((chip) => {
                        const active = filters.minPrice === chip.min && filters.maxPrice === chip.max;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() =>
                              setFilters({
                                ...filters,
                                minPrice: active ? PRICE_BOUNDS.min : chip.min,
                                maxPrice: active ? PRICE_BOUNDS.max : chip.max,
                              })
                            }
                            aria-pressed={active}
                            className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors tabular-nums ${
                              active
                                ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                                : 'bg-white text-[#4E5D55] border-[#E4DFD3] hover:text-[#15211B]'
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Sort Control */}
                    <div className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-[#E4DFD3] rounded-full shadow-luxury-sm">
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#0F3D2E]" aria-hidden="true" />
                      <label htmlFor="sort-resorts-select" className="sr-only">
                        Sort resorts
                      </label>
                      <select
                        id="sort-resorts-select"
                        value={filters.sortBy}
                        onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as SortOption })}
                        className="text-xs sm:text-sm font-medium bg-transparent text-[#15211B] focus:outline-none cursor-pointer pr-1"
                      >
                        <option value="featured">Recommended</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                        <option value="rating_desc">Highest Rated</option>
                        <option value="capacity_desc">Largest Group</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Active Filter Removable Pills */}
                {activeFilterCount > 0 && (
                  <div className="flex flex-wrap items-center gap-2 mb-6">
                    <span className="text-xs font-medium text-[#4E5D55] mr-1">Active:</span>
                    {filters.searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, searchQuery: '' })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF3EE] text-[#0F3D2E] rounded-full hover:bg-[#DCECE3]"
                      >
                        “{filters.searchQuery.trim()}”
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    {filters.districts.map((d) => (
                      <button
                        key={`active-dist-${d}`}
                        type="button"
                        onClick={() => setFilters({ ...filters, districts: filters.districts.filter((x) => x !== d) })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF3EE] text-[#0F3D2E] rounded-full hover:bg-[#DCECE3]"
                      >
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        {d}
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    ))}
                    {filters.groupTypes.map((g) => (
                      <button
                        key={`active-group-${g}`}
                        type="button"
                        onClick={() => setFilters({ ...filters, groupTypes: filters.groupTypes.filter((x) => x !== g) })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF3EE] text-[#0F3D2E] rounded-full hover:bg-[#DCECE3]"
                      >
                        {shortGroupLabel(g)}
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    ))}
                    {filters.amenities.map((a) => (
                      <button
                        key={`active-amenity-${a}`}
                        type="button"
                        onClick={() => setFilters({ ...filters, amenities: filters.amenities.filter((x) => x !== a) })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF3EE] text-[#0F3D2E] rounded-full hover:bg-[#DCECE3]"
                      >
                        {a}
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    ))}
                    {(filters.minPrice > PRICE_BOUNDS.min || filters.maxPrice < PRICE_BOUNDS.max) && (
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, minPrice: PRICE_BOUNDS.min, maxPrice: PRICE_BOUNDS.max })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF3EE] text-[#0F3D2E] rounded-full hover:bg-[#DCECE3] tabular-nums"
                      >
                        {formatINR(filters.minPrice)}–{formatINR(filters.maxPrice)}
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    {filters.minGuests > DEFAULT_FILTERS.minGuests && (
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, minGuests: DEFAULT_FILTERS.minGuests })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF3EE] text-[#0F3D2E] rounded-full hover:bg-[#DCECE3] tabular-nums"
                      >
                        {filters.minGuests}+ guests
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    {filters.petFriendlyOnly && (
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, petFriendlyOnly: false })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FBF1EB] text-[#B85D32] rounded-full hover:bg-[#F5E2D7]"
                      >
                        Pet Friendly
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="text-xs font-semibold text-[#B85D32] hover:underline px-2 py-1"
                    >
                      Clear all
                    </button>
                  </div>
                )}

                {/* Resort Grid or Empty State */}
                {filteredResorts.length === 0 ? (
                  <div
                    data-testid="empty-catalog-state"
                    className="grid sm:grid-cols-[2fr_3fr] overflow-hidden bg-white border border-[#E4DFD3] rounded-3xl shadow-luxury-sm max-w-4xl mx-auto my-6"
                  >
                    <div className="relative h-40 sm:h-auto">
                      <img src={hillsPhoto} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                    <div className="p-6 sm:p-10">
                    <h3 className="font-display text-2xl font-semibold text-[#15211B]">
                      No stays match every filter
                    </h3>
                    <p className="text-sm text-[#4E5D55] mt-2 mb-6 leading-relaxed">
                      Try removing an amenity, increasing your nightly budget, or switching districts to see more Kerala resorts.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setFilterDrawerOpen(true)}
                        className="px-5 py-2.5 text-sm font-semibold text-[#0F3D2E] bg-[#EAF3EE] hover:bg-[#DCECE3] rounded-full transition-colors"
                      >
                        Adjust Filters
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilters(DEFAULT_FILTERS)}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-full transition-colors"
                      >
                        Reset All Filters
                      </button>
                    </div>
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="resort-grid"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 xl:gap-7"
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
              </section>

              {/* Feature Spotlight Band — Clearly Highlights What Malabar Haven Does */}
              <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
                <div className="rounded-3xl bg-[#0F3D2E] bg-cover bg-center text-white p-7 sm:p-10 lg:p-12 overflow-hidden relative shadow-luxury-md" style={{ backgroundImage: `linear-gradient(110deg, rgba(8,43,32,.96), rgba(8,43,32,.82) 48%, rgba(8,43,32,.66)), url(${backwatersPhoto})` }}>
                  <div className="max-w-2xl mb-8">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#E8C88A] mb-2">
                      Designed for Easy Group Planning
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white leading-tight text-balance">
                      Everything you need to pick the right stay in minutes.
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="rounded-2xl bg-white/8 border border-white/15 p-6 backdrop-blur-sm">
                      <span className="w-10 h-10 rounded-xl bg-[#E8C88A]/20 text-[#E8C88A] flex items-center justify-center mb-4">
                        <Users className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-semibold text-base text-white">Filter by exact vibe &amp; size</h3>
                      <p className="text-sm text-white/75 mt-1.5 leading-relaxed">
                        Instantly match Family, Friends, Couple, or Corporate retreats with campfire, pool, boating, BBQ, and pet policies.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/8 border border-white/15 p-6 backdrop-blur-sm">
                      <span className="w-10 h-10 rounded-xl bg-[#E8C88A]/20 text-[#E8C88A] flex items-center justify-center mb-4">
                        <Calculator className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-semibold text-base text-white">Side-by-side compare &amp; estimate</h3>
                      <p className="text-sm text-white/75 mt-1.5 leading-relaxed">
                        Save 2 or more resorts to unlock a comparison table, and let each stay page auto-calculate rooms needed and estimated cost.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleNavigate('saved')}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8C88A] hover:underline"
                      >
                        Open Saved Shortlist {savedResorts.length > 0 ? `(${savedResorts.length})` : ''}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="rounded-2xl bg-white/8 border border-white/15 p-6 backdrop-blur-sm">
                      <span className="w-10 h-10 rounded-xl bg-[#E8C88A]/20 text-[#E8C88A] flex items-center justify-center mb-4">
                        <MessageCircle className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-semibold text-base text-white">Talk straight to the host</h3>
                      <p className="text-sm text-white/75 mt-1.5 leading-relaxed">
                        Call, open WhatsApp with your resort name pre-filled, or send a structured inquiry directly—with zero platform markup.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Unified Slide-Over Filter Drawer (Desktop & Mobile) */}
              {filterDrawerOpen && (
                <dialog
                  ref={filterDialog}
                  onCancel={() => setFilterDrawerOpen(false)}
                  onClick={e => { if (e.target === e.currentTarget) setFilterDrawerOpen(false); }}
                  aria-label="Filter Kerala resorts"
                  className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0"
                >
                  <div className="w-full max-w-md bg-white h-full ml-auto shadow-luxury-lg animate-slide-in-right overflow-hidden">
                    <FilterSidebar
                      filters={filters}
                      districtCounts={districtCounts}
                      totalMatches={filteredResorts.length}
                      onChange={setFilters}
                      onReset={() => setFilters(DEFAULT_FILTERS)}
                      onCloseMobile={() => setFilterDrawerOpen(false)}
                    />
                  </div>
                </dialog>
              )}
            </>
          )}

          {/* VIEW 2: DISTRICTS */}
          {activeView === 'districts' && (
            <DistrictsView
              resorts={allResorts}
              onSelectDistrict={handleSelectDistrictSpotlight}
            />
          )}

          {/* VIEW 3: SAVED & COMPARISON */}
          {authReady && activeView === 'saved' && (
            <SavedView
              savedResorts={savedResorts}
              onRecoverShortlist={legacyFavorites.length && !uid ? recoverShortlist : undefined}
              inquiries={inquiries.filter(item => item.userId === (uid ?? 'guest-local'))}
              onSelectResort={handleOpenResort}
              onToggleSave={handleToggleSave}
              onExplore={() => handleNavigate('explore')}
            />
          )}

          {/* VIEW 4: OWNER STUDIO */}
          {authReady && activeView === 'owner' && (
            <OwnerDashboard
              resorts={allResorts.filter(item => uid ? item.source === 'firestore' && item.ownerId === uid : item.ownerId === 'local-owner')}
              canManageCatalog={canManageCatalog && catalogState === 'ready'}
              inquiries={ownedInquiries(inquiries, uid)}
              user={user}
              onSignIn={openAccount}
              onSaveResort={handleSaveResort}
              onDeleteResort={handleDeleteResort}
              onUpdateInquiryStatus={handleUpdateInquiryStatus}
              onSyncCuratedToFirestore={handleSyncCuratedToFirestore}
              onViewResort={handleOpenResort}
            />
          )}

          {/* VIEW 5: RESORT DETAIL */}
          {activeView === 'detail' && !selectedResort && (
            <section className="max-w-xl mx-auto px-4 py-20 text-center" role="status">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B] mb-3">
                {catalogState === 'loading'
                  ? 'Finding this resort…'
                  : catalogState === 'offline'
                    ? 'This listing could not be loaded while offline.'
                    : 'This resort is no longer listed.'}
              </h1>
              <button
                type="button"
                onClick={() => handleNavigate('explore')}
                className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-full"
              >
                Browse all resorts
              </button>
            </section>
          )}

          {activeView === 'detail' && selectedResort && (
            <ResortDetailView
              key={selectedResort.id + ':' + String(authReady)}
              authReady={authReady}
              resort={selectedResort}
              isSaved={favoriteIds.includes(selectedResort.id)}
              user={user}
              onBack={() => handleNavigate('explore')}
              onToggleSave={handleToggleSave}
              onSubmitInquiry={handleSubmitInquiry}
            />
          )}
        </Suspense>
      </main>

      {/* Rich Editorial Footer */}
      <footer className="mt-10 border-t border-[#E4DFD3] bg-[#F2EFE7]/75">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E4DFD3]">
            <div className="md:col-span-5">
              <p className="font-display text-2xl font-semibold text-[#15211B]">
                Malabar Haven
              </p>
              <p className="text-sm text-[#4E5D55] mt-2 leading-relaxed max-w-sm">
                Curated Kerala stays for family reunions, friends’ escapes, couples, and corporate offsites—with transparent host tariffs and direct contact.
              </p>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E] mb-3">
                Popular Destinations
              </p>
              <div className="flex flex-wrap gap-2">
                {KERALA_DISTRICTS.slice(0, 6).map((district) => (
                  <button
                    key={`footer-${district}`}
                    type="button"
                    onClick={() => handleSelectDistrictSpotlight(district)}
                    className="px-3 py-1.5 text-xs font-medium bg-white hover:bg-[#0F3D2E] hover:text-white text-[#15211B] border border-[#E4DFD3] rounded-full transition-colors"
                  >
                    {district}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E] mb-3">
                Explore
              </p>
              <ul className="space-y-2 text-sm text-[#4E5D55]">
                <li>
                  <button type="button" onClick={() => handleNavigate('explore')} className="hover:text-[#0F3D2E]">
                    All Resorts
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNavigate('districts')} className="hover:text-[#0F3D2E]">
                    Kerala Districts
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNavigate('saved')} className="hover:text-[#0F3D2E]">
                    Saved &amp; Compare ({savedResorts.length})
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNavigate('owner')} className="hover:text-[#0F3D2E] font-medium text-[#B85D32]">
                    List Your Resort →
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#4E5D55]">
            <span>© {new Date().getFullYear()} Malabar Haven. All tariffs are confirmed directly by property hosts.</span>
            <span>Crafted for effortless Kerala travel</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
