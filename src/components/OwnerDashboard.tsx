import React, { useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { RESORT_MEDIA } from '../data/keralaResorts';
import { uploadResortImageToStorage } from '../lib/firestoreService';
import {
  AMENITIES_LIST,
  GROUP_TYPES,
  KERALA_DISTRICTS,
  type GroupType,
  type Inquiry,
  type InquiryStatus,
  type KeralaDistrict,
  type Resort,
  type RoomType,
  type UserProfile,
} from '../types/resort';
import {
  formatINR,
  validateResortPayload,
  type ResortFormInput,
} from '../utils/resortFilters';
import { AmenityIcon, GroupIcon } from './AmenityIcon';
import { ResortImage } from './ResortImage';
import { ResortMap } from './ResortMap';

interface OwnerDashboardProps {
  canManageCatalog: boolean;
  resorts: Resort[];
  inquiries: Inquiry[];
  user: UserProfile | null;
  onSignIn: () => void;
  onSaveResort: (input: ResortFormInput, existingId?: string) => Promise<{ syncedToFirestore: boolean }>;
  onDeleteResort: (resort: Resort) => Promise<void>;
  onUpdateInquiryStatus: (inquiry: Inquiry, status: Exclude<InquiryStatus, 'pending'>) => Promise<void>;
  onSyncCuratedToFirestore: () => Promise<number>;
  onViewResort: (resortId: string) => void;
}

const DISTRICT_COORDS: Record<KeralaDistrict, { lat: number; lng: number }> = {
  Wayanad: { lat: 11.605, lng: 76.083 },
  Munnar: { lat: 10.0889, lng: 77.0595 },
  Idukki: { lat: 9.8494, lng: 76.971 },
  Alleppey: { lat: 9.4981, lng: 76.3388 },
  Kumarakom: { lat: 9.6175, lng: 76.4301 },
  Kozhikode: { lat: 11.2588, lng: 75.7804 },
  Varkala: { lat: 8.7379, lng: 76.7163 },
  Athirappilly: { lat: 10.2851, lng: 76.5698 },
  Thekkady: { lat: 9.6031, lng: 77.1615 },
  Kovalam: { lat: 8.4004, lng: 76.9787 },
};

const PRESET_GALLERY_OPTIONS = [
  { label: 'Wayanad Rainforest Villa', url: RESORT_MEDIA.wayanad },
  { label: 'Munnar Tea Hills', url: RESORT_MEDIA.munnar },
  { label: 'Idukki Infinity Pool', url: RESORT_MEDIA.idukki },
  { label: 'Backwater Nalukettu', url: RESORT_MEDIA.alleppey },
  { label: 'Malabar Coastal Courtyard', url: RESORT_MEDIA.kozhikode },
  { label: 'Highland Pool Deck', url: RESORT_MEDIA.hero },
];

function createBlankForm(): ResortFormInput {
  return {
    name: '',
    district: 'Wayanad',
    locationLabel: '',
    tagline: '',
    description: '',
    vibe: '',
    startingPrice: 6500,
    maxGuests: 16,
    petFriendly: false,
    groupTypes: ['Family Friendly'],
    amenities: ['Campfire', 'WiFi', 'Parking'],
    activities: ['Evening Campfire', 'Guided Nature Walk'],
    tags: ['Best for Families'],
    images: [RESORT_MEDIA.wayanad],
    rooms: [
      {
        id: 'room-1',
        name: 'Deluxe Garden Villa',
        capacity: 4,
        pricePerNight: 6500,
        beds: '1 King Bed + Sofa Bed',
        highlights: 'Private sit-out, breakfast included',
      },
    ],
    contactPhone: '',
    whatsappNumber: '',
    coordinates: DISTRICT_COORDS.Wayanad,
  };
}

export function OwnerDashboard({
  canManageCatalog,
  resorts,
  inquiries,
  user,
  onSignIn,
  onSaveResort,
  onDeleteResort,
  onUpdateInquiryStatus,
  onSyncCuratedToFirestore,
  onViewResort,
}: OwnerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'properties' | 'editor' | 'inquiries'>('properties');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<ResortFormInput>(createBlankForm());
  const [activitiesInput, setActivitiesInput] = useState('Evening Campfire, Guided Nature Walk');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [syncingSeed, setSyncingSeed] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const openNewResortForm = () => {
    setEditingId(undefined);
    const blank = createBlankForm();
    setForm(blank);
    setActivitiesInput(blank.activities.join(', '));
    setFieldErrors({});
    setStatusBanner(null);
    setActiveTab('editor');
  };

  const openEditResortForm = (resort: Resort) => {
    setEditingId(resort.id);
    setForm({
      name: resort.name,
      district: resort.district,
      locationLabel: resort.locationLabel,
      tagline: resort.tagline,
      description: resort.description,
      vibe: resort.vibe,
      startingPrice: resort.startingPrice,
      maxGuests: resort.maxGuests,
      petFriendly: resort.petFriendly,
      groupTypes: [...resort.groupTypes],
      amenities: [...resort.amenities],
      activities: [...resort.activities],
      tags: [...resort.tags],
      images: [...resort.images],
      rooms: resort.rooms.map((r) => ({ ...r })),
      contactPhone: resort.contactPhone,
      whatsappNumber: resort.whatsappNumber,
      coordinates: { ...resort.coordinates },
    });
    setActivitiesInput(resort.activities.join(', '));
    setFieldErrors({});
    setStatusBanner(null);
    setActiveTab('editor');
  };

  const toggleGroupType = (groupType: GroupType) => {
    setForm((prev) => {
      const exists = prev.groupTypes.includes(groupType);
      return {
        ...prev,
        groupTypes: exists
          ? prev.groupTypes.filter((g) => g !== groupType)
          : [...prev.groupTypes, groupType],
      };
    });
  };

  const toggleAmenity = (amenity: string) => {
    setForm((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity],
      };
    });
  };

  const togglePresetImage = (url: string) => {
    setForm((prev) => {
      const exists = prev.images.includes(url);
      if (exists && prev.images.length === 1) return prev;
      return {
        ...prev,
        images: exists
          ? prev.images.filter((img) => img !== url)
          : [...prev.images, url].slice(0, 8),
      };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      setStatusBanner('Sign in with Google to upload custom photos to Firebase Storage.');
      return;
    }
    setUploadingImage(true);
    setStatusBanner(null);
    try {
      const downloadUrl = await uploadResortImageToStorage(file, user.uid);
      setForm((prev) => ({
        ...prev,
        images: [downloadUrl, ...prev.images].slice(0, 8),
      }));
      setStatusBanner('Photo uploaded to Firebase Storage.');
    } catch (error) {
      setStatusBanner(
        error instanceof Error
          ? `Photo upload note: ${error.message}. You can select from the curated Kerala photos below.`
          : 'Could not upload photo. You can select from the curated Kerala photos below.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const updateRoom = (idx: number, patch: Partial<RoomType>) => {
    setForm((prev) => {
      const nextRooms = prev.rooms.map((r, i) => (i === idx ? { ...r, ...patch } : r));
      const lowestRate = Math.min(...nextRooms.map((r) => Number(r.pricePerNight) || prev.startingPrice));
      return {
        ...prev,
        rooms: nextRooms,
        startingPrice: Number.isFinite(lowestRate) && lowestRate >= 500 ? lowestRate : prev.startingPrice,
      };
    });
  };

  const addRoomRow = () => {
    if (form.rooms.length >= 10) return;
    setForm((prev) => ({
      ...prev,
      rooms: [
        ...prev.rooms,
        {
          id: `room-${Date.now()}`,
          name: '',
          capacity: 4,
          pricePerNight: prev.startingPrice,
          beds: '2 Queen Beds',
          highlights: 'Breakfast included',
        },
      ],
    }));
  };

  const removeRoomRow = (idx: number) => {
    if (form.rooms.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmitResort = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);

    const parsedActivities = activitiesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    const derivedTags: string[] = [];
    if (form.groupTypes.includes('Family Friendly')) derivedTags.push('Best for Families');
    if (form.groupTypes.includes('Bachelors/Friends')) derivedTags.push('Best for Friends');
    if (form.petFriendly) derivedTags.push('Pet Friendly');

    const payload: ResortFormInput = {
      ...form,
      activities: parsedActivities,
      tags: derivedTags.slice(0, 6),
    };

    const validation = validateResortPayload(payload);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const result = await onSaveResort(payload, editingId);
      setStatusBanner(
        result.syncedToFirestore
          ? `"${payload.name}" published live to Firestore and added to the Kerala catalog.`
          : `"${payload.name}" saved to this browser’s local catalog.`
      );
      setActiveTab('properties');
    } catch (error) {
      setStatusBanner(error instanceof Error ? error.message : 'Unable to save resort listing.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedSync = async () => {
    setSyncingSeed(true);
    setStatusBanner(null);
    try {
      const count = await onSyncCuratedToFirestore();
      setStatusBanner(`Synced ${count} curated Kerala resort listings to Firestore.`);
    } catch (error) {
      setStatusBanner(error instanceof Error ? error.message : 'Could not sync resorts to Firestore.');
    } finally {
      setSyncingSeed(false);
    }
  };

  const performAction = async (id: string, action: () => Promise<void>) => {
    if (pendingAction) return;
    setPendingAction(id);
    setStatusBanner(null);
    try {
      await action();
    } catch (error) {
      setStatusBanner(error instanceof Error ? error.message : 'The change could not be saved.');
    } finally {
      setPendingAction(null);
    }
  };

  const pendingInquiriesCount = inquiries.filter((i) => i.status === 'pending').length;
  const totalGuestCapacity = resorts.reduce((sum, r) => sum + r.maxGuests, 0);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Studio Header Card */}
      <div className="owner-cover rounded-3xl text-white p-7 sm:p-10 shadow-luxury-md flex flex-col items-start justify-end gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#E8C88A] text-xs font-semibold mb-3">
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            {user ? 'Cloud Host Studio' : 'Local Preview Mode'}
          </span>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold text-white tracking-tight">
            Owner Portal
          </h1>
          <p className="text-sm sm:text-base text-white/95 mt-3 max-w-md leading-relaxed break-words">
            {user
              ? `Signed in as ${user.displayName} (${user.email}). Listings and replies sync straight with Firestore.`
              : 'Add your resort, set room tariffs, and preview how guests see it. Sign in with Google to publish live.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="px-5 py-3 text-sm font-semibold text-[#0F3D2E] bg-white hover:bg-[#F2EFE7] rounded-full transition-colors whitespace-nowrap cursor-pointer shadow-luxury-sm"
            >
              Sign in with Google
            </button>
          ) : canManageCatalog ? (
            <button
              type="button"
              onClick={handleSeedSync}
              disabled={syncingSeed}
              className="px-4 py-3 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-full transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {syncingSeed ? 'Syncing…' : 'Sync Curated Stays'}
            </button>
          ) : null}

          <button
            type="button"
            onClick={openNewResortForm}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B85D32] hover:bg-[#9C4B24] rounded-full transition-colors whitespace-nowrap cursor-pointer shadow-luxury-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add New Resort
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="owner-stats grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E4DFD3] rounded-2xl p-5 shadow-luxury-sm">
          <Building2 className="w-5 h-5 text-[#0F3D2E] mb-3" aria-hidden="true" />
          <span className="block text-xs font-medium text-[#4E5D55]">Listed Properties</span>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#15211B] tabular-nums">
            {resorts.length}
          </p>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-2xl p-5 shadow-luxury-sm">
          <Clock className="w-5 h-5 text-[#B85D32] mb-3" aria-hidden="true" />
          <span className="block text-xs font-medium text-[#4E5D55]">Pending Inquiries</span>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#B85D32] tabular-nums">
            {pendingInquiriesCount}
          </p>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-2xl p-5 shadow-luxury-sm">
          <MapPin className="w-5 h-5 text-[#0F3D2E] mb-3" aria-hidden="true" />
          <span className="block text-xs font-medium text-[#4E5D55]">Districts Covered</span>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#15211B] tabular-nums">
            {new Set(resorts.map((r) => r.district)).size}
          </p>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-2xl p-5 shadow-luxury-sm">
          <Users className="w-5 h-5 text-[#0F3D2E] mb-3" aria-hidden="true" />
          <span className="block text-xs font-medium text-[#4E5D55]">Total Capacity</span>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#15211B] tabular-nums">
            {totalGuestCapacity}
          </p>
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="px-5 py-3.5 rounded-2xl bg-[#EAF3EE] border border-[#BFD9CA] text-sm text-[#15211B] flex items-center justify-between gap-4 shadow-luxury-sm"
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-semibold text-[#0F3D2E] hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pill Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1.5 bg-[#F2EFE7] border border-[#E4DFD3] rounded-full">
        <button
          type="button"
          onClick={() => setActiveTab('properties')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'properties'
              ? 'bg-white text-[#0F3D2E] shadow-luxury-sm'
              : 'text-[#4E5D55] hover:text-[#15211B]'
          }`}
        >
          <Building2 className="w-4 h-4" aria-hidden="true" />
          Properties ({resorts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'editor'
              ? 'bg-white text-[#0F3D2E] shadow-luxury-sm'
              : 'text-[#4E5D55] hover:text-[#15211B]'
          }`}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {editingId ? 'Edit Resort' : 'Add Resort'}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'inquiries'
              ? 'bg-white text-[#0F3D2E] shadow-luxury-sm'
              : 'text-[#4E5D55] hover:text-[#15211B]'
          }`}
        >
          <Inbox className="w-4 h-4" aria-hidden="true" />
          Inquiries ({inquiries.length})
          {pendingInquiriesCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#B85D32] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
              {pendingInquiriesCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Properties */}
      {activeTab === 'properties' && (
        <div className="space-y-4">
          {resorts.length === 0 ? (
            <div className="owner-empty border border-[#E4DFD3] rounded-3xl p-7 sm:p-10 shadow-luxury-sm">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF3EE] text-[#0F3D2E] flex items-center justify-center mb-4">
                <Building2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#15211B]">No properties yet</h2>
              <p className="text-sm text-[#4E5D55] mt-2 mb-6 max-w-md">
                Add your first Kerala resort listing with room categories, photos, and direct WhatsApp contact details.
              </p>
              <button
                type="button"
                onClick={openNewResortForm}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-full cursor-pointer shadow-luxury-sm"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add Your First Resort
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {resorts.map((resort) => (
                <div
                  key={resort.id}
                  className="p-5 bg-white border border-[#E4DFD3] rounded-2xl shadow-luxury-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#F2EFE7] shrink-0">
                      <ResortImage src={resort.images[0] || ''} alt={resort.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4E5D55] mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3EE] text-[#0F3D2E] font-semibold">
                          {resort.district}
                        </span>
                        <span className="tabular-nums font-medium text-[#15211B]">
                          From {formatINR(resort.startingPrice)}/night
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Up to {resort.maxGuests} guests</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewResort(resort.id)}
                        className="font-display text-xl font-semibold text-[#15211B] hover:text-[#0F3D2E] text-left truncate block cursor-pointer"
                      >
                        {resort.name}
                      </button>
                      <p className="text-xs text-[#4E5D55] mt-1 truncate">
                        {resort.groupTypes.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewResort(resort.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F3D2E] bg-[#EAF3EE] hover:bg-[#DCECE3] rounded-full transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditResortForm(resort)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#15211B] bg-[#F2EFE7] hover:bg-[#E4DFD3] rounded-full transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pendingAction !== null}
                      onClick={() => { if (window.confirm('Remove ' + resort.name + ' from your listings?')) void performAction(resort.id, () => onDeleteResort(resort)); }}
                      aria-label={`Remove ${resort.name}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#A33B2E] hover:bg-[#FDF2F2] rounded-full transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Numbered Guided Resort Editor */}
      {activeTab === 'editor' && (
        <form
          onSubmit={handleSubmitResort}
          noValidate
          className="bg-white border border-[#E4DFD3] rounded-3xl p-6 sm:p-9 shadow-luxury-sm space-y-9"
        >
          <div className="pb-5 border-b border-[#ECE7DC]">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B]">
              {editingId ? 'Edit Resort Listing' : 'Add a New Kerala Resort'}
            </h2>
            <p className="text-sm text-[#4E5D55] mt-1">
              Clear details on rooms, group capacity, and amenities help travelers book without back-and-forth calls.
            </p>
          </div>

          {/* Step 1 */}
          <fieldset className="space-y-4">
            <legend className="flex items-center gap-2.5 text-base font-bold text-[#15211B] mb-2">
              <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white text-xs flex items-center justify-center tabular-nums">1</span>
              Basic Property Details
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="owner-resort-name" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                  Resort Name
                </label>
                <input
                  id="owner-resort-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Meppadi Mist Plantation Villas"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
                />
                {fieldErrors.name && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.name}</p>}
              </div>

              <div>
                <label htmlFor="owner-resort-district" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                  Kerala District
                </label>
                <select
                  id="owner-resort-district"
                  value={form.district}
                  onChange={(e) => {
                    const district = e.target.value as KeralaDistrict;
                    setForm({ ...form, district, coordinates: DISTRICT_COORDS[district] });
                  }}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
                >
                  {KERALA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="owner-location-label" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                  Neighborhood / Locality
                </label>
                <input
                  id="owner-location-label"
                  type="text"
                  value={form.locationLabel}
                  onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
                  placeholder="e.g. Kalpetta Coffee Hills, Wayanad"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
                />
                {fieldErrors.locationLabel && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.locationLabel}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="owner-starting-price" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                    Starting Tariff (₹)
                  </label>
                  <input
                    id="owner-starting-price"
                    type="number"
                    min={500}
                    max={250000}
                    value={form.startingPrice}
                    onChange={(e) => setForm({ ...form, startingPrice: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl tabular-nums focus:outline-none focus:border-[#0F3D2E]"
                  />
                  {fieldErrors.startingPrice && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.startingPrice}</p>}
                </div>

                <div>
                  <label htmlFor="owner-max-guests" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                    Max Guests
                  </label>
                  <input
                    id="owner-max-guests"
                    type="number"
                    min={2}
                    max={200}
                    value={form.maxGuests}
                    onChange={(e) => setForm({ ...form, maxGuests: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl tabular-nums focus:outline-none focus:border-[#0F3D2E]"
                  />
                  {fieldErrors.maxGuests && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.maxGuests}</p>}
                </div>
              </div>
            </div>
          </fieldset>

          {/* Step 2 */}
          <fieldset className="pt-7 border-t border-[#ECE7DC] space-y-4">
            <legend className="flex items-center gap-2.5 text-base font-bold text-[#15211B] mb-2">
              <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white text-xs flex items-center justify-center tabular-nums">2</span>
              Story &amp; Atmosphere
            </legend>
            <div>
              <label htmlFor="owner-tagline" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                Short Headline / Tagline
              </label>
              <input
                id="owner-tagline"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="One-line summary shown on resort cards"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
              />
              {fieldErrors.tagline && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.tagline}</p>}
            </div>

            <div>
              <label htmlFor="owner-description" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                Full Property Description
              </label>
              <textarea
                id="owner-description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe architecture, landscape setting, meal style, and privacy…"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
              />
              {fieldErrors.description && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.description}</p>}
            </div>

            <div>
              <label htmlFor="owner-vibe" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                Property Vibe
              </label>
              <input
                id="owner-vibe"
                type="text"
                value={form.vibe}
                onChange={(e) => setForm({ ...form, vibe: e.target.value })}
                placeholder="e.g. Peaceful mornings in mist, lively acoustic campfire nights"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
              />
              {fieldErrors.vibe && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.vibe}</p>}
            </div>
          </fieldset>

          {/* Step 3 */}
          <fieldset className="pt-7 border-t border-[#ECE7DC] space-y-4">
            <legend className="flex items-center gap-2.5 text-base font-bold text-[#15211B] mb-2">
              <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white text-xs flex items-center justify-center tabular-nums">3</span>
              Who It’s Ideal For &amp; Amenities
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {GROUP_TYPES.map((g) => {
                const active = form.groupTypes.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGroupType(g)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-full border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                        : 'bg-[#F9F7F2] text-[#15211B] border-[#E4DFD3] hover:bg-[#F2EFE7]'
                    }`}
                  >
                    <GroupIcon groupType={g} className="w-3.5 h-3.5" />
                    {g}
                  </button>
                );
              })}
            </div>
            {fieldErrors.groupTypes && <p className="text-xs text-[#A33B2E]">{fieldErrors.groupTypes}</p>}

            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#15211B] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.petFriendly}
                onChange={(e) => setForm({ ...form, petFriendly: e.target.checked })}
                className="w-4 h-4 accent-[#B85D32]"
              />
              <span>Property welcomes pets</span>
            </label>

            <div className="pt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {AMENITIES_LIST.map((amenity) => {
                const checked = form.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleAmenity(amenity)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${
                      checked
                        ? 'bg-[#EAF3EE] text-[#0F3D2E] border-[#0F3D2E] font-semibold'
                        : 'bg-[#F9F7F2] text-[#15211B] border-[#E4DFD3] hover:bg-[#F2EFE7]'
                    }`}
                  >
                    <AmenityIcon name={amenity} className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{amenity}</span>
                  </button>
                );
              })}
            </div>
            {fieldErrors.amenities && <p className="text-xs text-[#A33B2E]">{fieldErrors.amenities}</p>}

            <div>
              <label htmlFor="owner-activities" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                On-Site Activities (comma-separated)
              </label>
              <input
                id="owner-activities"
                type="text"
                value={activitiesInput}
                onChange={(e) => setActivitiesInput(e.target.value)}
                placeholder="Guided Plantation Trek, Evening Campfire, Bamboo Rafting"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl focus:outline-none focus:border-[#0F3D2E]"
              />
            </div>
          </fieldset>

          {/* Step 4: Rooms */}
          <fieldset className="pt-7 border-t border-[#ECE7DC] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <legend className="flex items-center gap-2.5 text-base font-bold text-[#15211B]">
                <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white text-xs flex items-center justify-center tabular-nums">4</span>
                Room Categories &amp; Pricing
              </legend>
              <button
                type="button"
                onClick={addRoomRow}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F3D2E] bg-[#EAF3EE] hover:bg-[#DCECE3] rounded-full cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Room Type
              </button>
            </div>

            <div className="space-y-3">
              {form.rooms.map((room, idx) => (
                <div
                  key={room.id}
                  className="p-4 rounded-2xl bg-[#F9F7F2] border border-[#E4DFD3] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-[#4E5D55] mb-1">Room Name</label>
                    <input
                      type="text"
                      value={room.name}
                      onChange={(e) => updateRoom(idx, { name: e.target.value })}
                      placeholder="Forest Pool Villa"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4DFD3] rounded-xl"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-[#4E5D55] mb-1">Price / Night (₹)</label>
                    <input
                      type="number"
                      min={500}
                      value={room.pricePerNight}
                      onChange={(e) => updateRoom(idx, { pricePerNight: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4DFD3] rounded-xl tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-[#4E5D55] mb-1">Max Guests</label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={room.capacity}
                      onChange={(e) => updateRoom(idx, { capacity: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4DFD3] rounded-xl tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold text-[#4E5D55] mb-1">Highlights &amp; Bedding</label>
                    <input
                      type="text"
                      value={room.highlights}
                      onChange={(e) => updateRoom(idx, { highlights: e.target.value })}
                      placeholder="Private deck, breakfast included"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4DFD3] rounded-xl"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeRoomRow(idx)}
                      disabled={form.rooms.length <= 1}
                      aria-label={`Remove room ${idx + 1}`}
                      className="p-2 text-[#A33B2E] hover:bg-[#FDF2F2] disabled:opacity-30 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {fieldErrors.rooms && <p className="text-xs text-[#A33B2E]">{fieldErrors.rooms}</p>}
          </fieldset>

          {/* Step 5: Photos */}
          <fieldset className="pt-7 border-t border-[#ECE7DC] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <legend className="flex items-center gap-2.5 text-base font-bold text-[#15211B]">
                  <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white text-xs flex items-center justify-center tabular-nums">5</span>
                  Property Photos
                </legend>
                <span className="text-xs text-[#4E5D55] block mt-1">
                  Pick from curated Kerala scenes or upload a JPEG/PNG/WebP image (max 5 MB).
                </span>
              </div>

              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F3D2E] bg-[#EAF3EE] hover:bg-[#DCECE3] rounded-full cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                {uploadingImage ? 'Uploading…' : 'Upload Image'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {PRESET_GALLERY_OPTIONS.map((preset) => {
                const selected = form.images.includes(preset.url);
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => togglePresetImage(preset.url)}
                    className={`relative rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                      selected ? 'border-[#0F3D2E] shadow-luxury-sm' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full">
                      <ResortImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </div>
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center shadow-sm">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {fieldErrors.images && <p className="text-xs text-[#A33B2E]">{fieldErrors.images}</p>}
          </fieldset>

          {/* Step 6: Contact & Map */}
          <fieldset className="pt-7 border-t border-[#ECE7DC]">
            <legend className="flex items-center gap-2.5 text-base font-bold text-[#15211B] mb-4">
              <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white text-xs flex items-center justify-center tabular-nums">6</span>
              Direct Contact &amp; Map Location
            </legend>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div>
                  <label htmlFor="owner-contact-phone" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="owner-contact-phone"
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl"
                  />
                  {fieldErrors.contactPhone && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.contactPhone}</p>}
                </div>

                <div>
                  <label htmlFor="owner-whatsapp" className="block text-xs font-semibold text-[#15211B] mb-1.5">
                    WhatsApp Number (digits with country code, e.g. 919847012345)
                  </label>
                  <input
                    id="owner-whatsapp"
                    type="text"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl tabular-nums"
                  />
                  {fieldErrors.whatsappNumber && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.whatsappNumber}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="owner-lat" className="block text-xs font-semibold text-[#15211B] mb-1.5">Latitude</label>
                    <input
                      id="owner-lat"
                      type="number"
                      step="0.0001"
                      value={form.coordinates.lat}
                      onChange={(e) => setForm({ ...form, coordinates: { ...form.coordinates, lat: Number(e.target.value) } })}
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-lng" className="block text-xs font-semibold text-[#15211B] mb-1.5">Longitude</label>
                    <input
                      id="owner-lng"
                      type="number"
                      step="0.0001"
                      value={form.coordinates.lng}
                      onChange={(e) => setForm({ ...form, coordinates: { ...form.coordinates, lng: Number(e.target.value) } })}
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl tabular-nums"
                    />
                  </div>
                </div>
                {fieldErrors.coordinates && <p className="text-xs text-[#A33B2E]">{fieldErrors.coordinates}</p>}
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#15211B] mb-1">Pin Exact Resort Location</span>
                <p className="text-xs text-[#4E5D55] mb-3">
                  Click anywhere on the map below (when Maps key is set) to update coordinates.
                </p>
                <ResortMap
                  resortName={form.name || 'New Resort Pin'}
                  locationLabel={form.locationLabel || form.district}
                  coordinates={form.coordinates}
                  interactivePicker
                  heightClassName="h-[240px]"
                  onPickCoordinates={(coords) => setForm({ ...form, coordinates: coords })}
                />
              </div>
            </div>
          </fieldset>

          <div className="pt-6 border-t border-[#ECE7DC] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className="px-5 py-3 text-sm font-medium text-[#4E5D55] hover:text-[#15211B] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="px-7 py-3 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] disabled:opacity-60 rounded-full transition-colors cursor-pointer shadow-luxury-sm"
            >
              {saving
                ? 'Saving…'
                : editingId
                  ? 'Save Resort Changes'
                  : user ? 'Publish Resort Listing' : 'Save Listing on Device'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Incoming Guest Inquiries */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          {inquiries.length === 0 ? (
            <div className="bg-white border border-[#E4DFD3] rounded-3xl p-12 text-center shadow-luxury-sm">
              <Inbox className="w-8 h-8 text-[#718077] mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm text-[#4E5D55]">
                No availability inquiries received yet. Requests for your properties will appear here.
              </p>
            </div>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-5 sm:p-6 bg-white border border-[#E4DFD3] rounded-2xl shadow-luxury-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-semibold text-[#15211B]">
                      {inq.resortName}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-xs font-semibold">
                      {inq.guestName}
                    </span>
                    <a
                      href={`tel:${inq.guestPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F3D2E] hover:underline tabular-nums"
                    >
                      <Phone className="w-3 h-3" aria-hidden="true" />
                      {inq.guestPhone}
                    </a>
                  </div>
                  <p className="text-sm text-[#4E5D55] tabular-nums">
                    <strong className="text-[#15211B]">{inq.checkIn} → {inq.checkOut}</strong> · {inq.guests} guests ({inq.groupType}) · {inq.roomType}
                  </p>
                  {inq.message && (
                    <p className="text-xs text-[#4E5D55] italic bg-[#F9F7F2] px-3 py-1.5 rounded-lg inline-block">
                      “{inq.message}”
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {inq.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        disabled={pendingAction !== null}
                        onClick={() => void performAction(inq.id, () => onUpdateInquiryStatus(inq, 'confirmed'))}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-full cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Confirm Dates
                      </button>
                      <button
                        type="button"
                        disabled={pendingAction !== null}
                        onClick={() => void performAction(inq.id, () => onUpdateInquiryStatus(inq, 'declined'))}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#A33B2E] bg-[#FDF2F2] hover:bg-[#FAE5E5] rounded-full cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Decline
                      </button>
                    </>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                        inq.status === 'confirmed'
                          ? 'bg-[#EAF3EE] text-[#0F3D2E]'
                          : 'bg-[#FDF2F2] text-[#A33B2E]'
                      }`}
                    >
                      {inq.status === 'confirmed' ? (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                      )}
                      {inq.status === 'confirmed' ? 'Confirmed' : 'Declined'}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
import './OwnerDashboard.css';
