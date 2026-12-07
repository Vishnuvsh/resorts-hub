import React, { useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Inbox,
  Pencil,
  Plus,
  Trash2,
  Upload,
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
import { ResortImage } from './ResortImage';
import { ResortMap } from './ResortMap';

interface OwnerDashboardProps {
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
    contactPhone: '+91 98470 00000',
    whatsappNumber: '919847000000',
    coordinates: DISTRICT_COORDS.Wayanad,
  };
}

export function OwnerDashboard({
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
  const [activitiesInput, setActivitiesInput] = useState(
    'Evening Campfire, Guided Nature Walk'
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [syncingSeed, setSyncingSeed] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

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
          : `"${payload.name}" saved locally to the catalog. Sign in with Google to sync directly to Firestore.`
      );
      setActiveTab('properties');
    } catch (error) {
      setStatusBanner(
        error instanceof Error ? error.message : 'Unable to save resort listing.'
      );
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
      setStatusBanner(
        error instanceof Error ? error.message : 'Could not sync resorts to Firestore.'
      );
    } finally {
      setSyncingSeed(false);
    }
  };

  const pendingInquiriesCount = inquiries.filter((i) => i.status === 'pending').length;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Role Context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DA]">
        <div>
          <p className="text-xs font-semibold text-[#1E4D3B] mb-1.5">Resort Owner Portal</p>
          <h1 className="font-display text-3xl font-semibold text-[#1C2520] tracking-tight">
            Manage Properties, Tariffs & Guest Inquiries
          </h1>
          <p className="text-sm text-[#57635B] mt-1.5">
            {user
              ? `Signed in as ${user.displayName} (${user.email}). Changes sync directly with Firestore.`
              : 'Previewing Owner Studio locally. Sign in with Google to publish live listings to Firestore.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2.5 text-sm font-medium text-[#1E4D3B] bg-[#F2F4F0] hover:bg-[#E5E9E2] border border-[#E4E2DA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Sign in with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSeedSync}
              disabled={syncingSeed}
              className="px-4 py-2.5 text-sm font-medium text-[#1C2520] bg-[#F2F4F0] hover:bg-[#E5E9E2] border border-[#E4E2DA] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {syncingSeed ? 'Syncing…' : 'Sync Curated Stays to Firestore'}
            </button>
          )}

          <button
            type="button"
            onClick={openNewResortForm}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add New Resort
          </button>
        </div>
      </div>

      {/* Clean KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4E2DA] rounded-xl p-5">
          <span className="text-xs text-[#57635B]">Listed Properties</span>
          <p className="mt-1 text-2xl font-semibold text-[#1C2520] tabular-nums">
            {resorts.length}
          </p>
        </div>
        <div className="bg-white border border-[#E4E2DA] rounded-xl p-5">
          <span className="text-xs text-[#57635B]">Pending Availability Inquiries</span>
          <p className="mt-1 text-2xl font-semibold text-[#1E4D3B] tabular-nums">
            {pendingInquiriesCount}
          </p>
        </div>
        <div className="bg-white border border-[#E4E2DA] rounded-xl p-5">
          <span className="text-xs text-[#57635B]">Districts Covered</span>
          <p className="mt-1 text-2xl font-semibold text-[#1C2520] tabular-nums">
            {new Set(resorts.map((r) => r.district)).size}
          </p>
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#F2F4F0] border border-[#D4DFD7] text-sm text-[#1C2520] flex items-center justify-between gap-4"
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-medium text-[#1E4D3B] hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F0] border border-[#E4E2DA] rounded-lg">
        <button
          type="button"
          onClick={() => setActiveTab('properties')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'properties'
              ? 'bg-white text-[#1C2520] shadow-xs'
              : 'text-[#57635B] hover:text-[#1C2520]'
          }`}
        >
          <Building2 className="w-4 h-4" aria-hidden="true" />
          Properties ({resorts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'editor'
              ? 'bg-white text-[#1C2520] shadow-xs'
              : 'text-[#57635B] hover:text-[#1C2520]'
          }`}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {editingId ? 'Edit Resort' : 'Add Resort'}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'inquiries'
              ? 'bg-white text-[#1C2520] shadow-xs'
              : 'text-[#57635B] hover:text-[#1C2520]'
          }`}
        >
          <Inbox className="w-4 h-4" aria-hidden="true" />
          Inquiries ({inquiries.length})
        </button>
      </div>

      {/* Tab 1: Properties Directory */}
      {activeTab === 'properties' && (
        <div className="bg-white border border-[#E4E2DA] rounded-xl overflow-hidden divide-y divide-[#ECEAE3]">
          {resorts.map((resort) => (
            <div
              key={resort.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden bg-[#F2F4F0] shrink-0">
                  <ResortImage
                    src={resort.images[0] || ''}
                    alt={resort.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#57635B] mb-1">
                    <span className="font-medium text-[#1E4D3B]">{resort.district}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">From {formatINR(resort.startingPrice)}/night</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Up to {resort.maxGuests} guests</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewResort(resort.id)}
                    className="font-display text-lg font-semibold text-[#1C2520] hover:text-[#1E4D3B] text-left truncate block cursor-pointer"
                  >
                    {resort.name}
                  </button>
                  <p className="text-xs text-[#57635B] mt-0.5 truncate">
                    {resort.groupTypes.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditResortForm(resort)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C2520] bg-[#F2F4F0] hover:bg-[#E5E9E2] rounded-lg transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteResort(resort)}
                  aria-label={`Remove ${resort.name}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A33B2E] hover:bg-[#FDF2F2] rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Add / Edit Resort Form */}
      {activeTab === 'editor' && (
        <form
          onSubmit={handleSubmitResort}
          noValidate
          className="bg-white border border-[#E4E2DA] rounded-xl p-6 sm:p-8 space-y-8"
        >
          <div className="pb-4 border-b border-[#ECEAE3]">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              {editingId ? 'Edit Resort Listing' : 'Add a New Kerala Resort'}
            </h2>
            <p className="text-sm text-[#57635B] mt-1">
              Provide accurate group suitability, nightly room tariffs, and activities so guests can decide without phone back-and-forth.
            </p>
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="owner-resort-name" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                Resort Name
              </label>
              <input
                id="owner-resort-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Meppadi Mist Plantation Villas"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
              {fieldErrors.name && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="owner-resort-district" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                Kerala District
              </label>
              <select
                id="owner-resort-district"
                value={form.district}
                onChange={(e) => {
                  const district = e.target.value as KeralaDistrict;
                  setForm({
                    ...form,
                    district,
                    coordinates: DISTRICT_COORDS[district],
                  });
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              >
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="owner-location-label" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                Neighborhood / Locality
              </label>
              <input
                id="owner-location-label"
                type="text"
                value={form.locationLabel}
                onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
                placeholder="e.g. Kalpetta Coffee Hills, Wayanad"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
              {fieldErrors.locationLabel && (
                <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.locationLabel}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="owner-starting-price" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                  Starting Tariff (₹)
                </label>
                <input
                  id="owner-starting-price"
                  type="number"
                  min={500}
                  max={250000}
                  value={form.startingPrice}
                  onChange={(e) => setForm({ ...form, startingPrice: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg tabular-nums focus:outline-none focus:border-[#1E4D3B]"
                />
                {fieldErrors.startingPrice && (
                  <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.startingPrice}</p>
                )}
              </div>

              <div>
                <label htmlFor="owner-max-guests" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                  Max Group Capacity
                </label>
                <input
                  id="owner-max-guests"
                  type="number"
                  min={2}
                  max={200}
                  value={form.maxGuests}
                  onChange={(e) => setForm({ ...form, maxGuests: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg tabular-nums focus:outline-none focus:border-[#1E4D3B]"
                />
                {fieldErrors.maxGuests && (
                  <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.maxGuests}</p>
                )}
              </div>
            </div>
          </div>

          {/* Descriptions */}
          <div className="space-y-4">
            <div>
              <label htmlFor="owner-tagline" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                Short Headline / Tagline
              </label>
              <input
                id="owner-tagline"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="One-line summary shown on resort cards"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
              {fieldErrors.tagline && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.tagline}</p>}
            </div>

            <div>
              <label htmlFor="owner-description" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                Full Property Description
              </label>
              <textarea
                id="owner-description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe architecture, landscape setting, meal style, and privacy…"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.description}</p>
              )}
            </div>

            <div>
              <label htmlFor="owner-vibe" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                Property Vibe
              </label>
              <input
                id="owner-vibe"
                type="text"
                value={form.vibe}
                onChange={(e) => setForm({ ...form, vibe: e.target.value })}
                placeholder="e.g. Peaceful mornings in mist, lively acoustic campfire nights"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
              {fieldErrors.vibe && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.vibe}</p>}
            </div>
          </div>

          {/* Group Categories & Pet Policy */}
          <div className="pt-6 border-t border-[#ECEAE3] space-y-4">
            <span className="block text-sm font-semibold text-[#1C2520]">
              Suitable Group Categories
            </span>
            <div className="flex flex-wrap gap-2.5">
              {GROUP_TYPES.map((g) => {
                const active = form.groupTypes.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGroupType(g)}
                    aria-pressed={active}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                        : 'bg-[#FBFBF8] text-[#1C2520] border-[#E4E2DA] hover:bg-[#F2F4F0]'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
            {fieldErrors.groupTypes && (
              <p className="text-xs text-[#A33B2E]">{fieldErrors.groupTypes}</p>
            )}

            <label className="inline-flex items-center gap-2.5 text-sm text-[#1C2520] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.petFriendly}
                onChange={(e) => setForm({ ...form, petFriendly: e.target.checked })}
                className="w-4 h-4 accent-[#1E4D3B]"
              />
              <span>Property is Pet Friendly</span>
            </label>
          </div>

          {/* Amenities & Activities */}
          <div className="pt-6 border-t border-[#ECEAE3] space-y-4">
            <span className="block text-sm font-semibold text-[#1C2520]">
              Available Amenities
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {AMENITIES_LIST.map((amenity) => {
                const checked = form.amenities.includes(amenity);
                return (
                  <label
                    key={amenity}
                    className="flex items-center gap-2 text-sm text-[#1C2520] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAmenity(amenity)}
                      className="w-4 h-4 accent-[#1E4D3B]"
                    />
                    <span>{amenity}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.amenities && (
              <p className="text-xs text-[#A33B2E]">{fieldErrors.amenities}</p>
            )}

            <div>
              <label htmlFor="owner-activities" className="block text-sm font-medium text-[#1C2520] mb-1.5">
                On-Site Activities (comma-separated)
              </label>
              <input
                id="owner-activities"
                type="text"
                value={activitiesInput}
                onChange={(e) => setActivitiesInput(e.target.value)}
                placeholder="Guided Plantation Trek, Evening Campfire, Bamboo Rafting"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
            </div>
          </div>

          {/* Room Categories Builder */}
          <div className="pt-6 border-t border-[#ECEAE3] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-[#1C2520]">
                Room Categories & Pricing
              </span>
              <button
                type="button"
                onClick={addRoomRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E4D3B] bg-[#F2F4F0] hover:bg-[#E5E9E2] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Room Type
              </button>
            </div>

            <div className="space-y-3">
              {form.rooms.map((room, idx) => (
                <div
                  key={room.id}
                  className="p-4 rounded-xl bg-[#FBFBF8] border border-[#E4E2DA] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-[#57635B] mb-1">
                      Room Name
                    </label>
                    <input
                      type="text"
                      value={room.name}
                      onChange={(e) => updateRoom(idx, { name: e.target.value })}
                      placeholder="Forest Pool Villa"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFDDD4] rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-[#57635B] mb-1">
                      Price / Night (₹)
                    </label>
                    <input
                      type="number"
                      min={500}
                      value={room.pricePerNight}
                      onChange={(e) =>
                        updateRoom(idx, { pricePerNight: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFDDD4] rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-[#57635B] mb-1">
                      Max Guests
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={room.capacity}
                      onChange={(e) => updateRoom(idx, { capacity: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFDDD4] rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-medium text-[#57635B] mb-1">
                      Highlights & Bedding
                    </label>
                    <input
                      type="text"
                      value={room.highlights}
                      onChange={(e) => updateRoom(idx, { highlights: e.target.value })}
                      placeholder="Private deck, breakfast included"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFDDD4] rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeRoomRow(idx)}
                      disabled={form.rooms.length <= 1}
                      aria-label={`Remove room ${idx + 1}`}
                      className="p-2 text-[#A33B2E] hover:bg-[#FDF2F2] disabled:opacity-30 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {fieldErrors.rooms && <p className="text-xs text-[#A33B2E]">{fieldErrors.rooms}</p>}
          </div>

          {/* Photos & Firebase Storage Upload */}
          <div className="pt-6 border-t border-[#ECEAE3] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="block text-sm font-semibold text-[#1C2520]">
                  Property Photos
                </span>
                <span className="text-xs text-[#57635B]">
                  Upload to Firebase Storage or choose from verified Kerala architectural photography.
                </span>
              </div>

              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1E4D3B] bg-[#F2F4F0] hover:bg-[#E5E9E2] rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                {uploadingImage ? 'Uploading…' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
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
                    className={`relative rounded-lg overflow-hidden border-2 text-left transition-all cursor-pointer ${
                      selected ? 'border-[#1E4D3B]' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full">
                      <ResortImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1E4D3B] text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {fieldErrors.images && <p className="text-xs text-[#A33B2E]">{fieldErrors.images}</p>}
          </div>

          {/* Contact & Exact Map Coordinates */}
          <div className="pt-6 border-t border-[#ECEAE3] grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <span className="block text-sm font-semibold text-[#1C2520]">
                Direct Booking Contact
              </span>
              <div>
                <label htmlFor="owner-contact-phone" className="block text-xs font-medium text-[#57635B] mb-1">
                  Phone Number
                </label>
                <input
                  id="owner-contact-phone"
                  type="tel"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg"
                />
                {fieldErrors.contactPhone && (
                  <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.contactPhone}</p>
                )}
              </div>

              <div>
                <label htmlFor="owner-whatsapp" className="block text-xs font-medium text-[#57635B] mb-1">
                  WhatsApp Number (digits with country code, e.g. 919847012345)
                </label>
                <input
                  id="owner-whatsapp"
                  type="text"
                  value={form.whatsappNumber}
                  onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg tabular-nums"
                />
                {fieldErrors.whatsappNumber && (
                  <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.whatsappNumber}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="owner-lat" className="block text-xs font-medium text-[#57635B] mb-1">
                    Latitude
                  </label>
                  <input
                    id="owner-lat"
                    type="number"
                    step="0.0001"
                    value={form.coordinates.lat}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        coordinates: { ...form.coordinates, lat: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="owner-lng" className="block text-xs font-medium text-[#57635B] mb-1">
                    Longitude
                  </label>
                  <input
                    id="owner-lng"
                    type="number"
                    step="0.0001"
                    value={form.coordinates.lng}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        coordinates: { ...form.coordinates, lng: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg tabular-nums"
                  />
                </div>
              </div>
              {fieldErrors.coordinates && (
                <p className="text-xs text-[#A33B2E]">{fieldErrors.coordinates}</p>
              )}
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#1C2520] mb-1">
                Pin Exact Resort Location
              </span>
              <p className="text-xs text-[#57635B] mb-3">
                Click anywhere on the Kerala map below to position your property pin.
              </p>
              <ResortMap
                resortName={form.name || 'New Resort Pin'}
                locationLabel={form.locationLabel || form.district}
                coordinates={form.coordinates}
                interactivePicker
                heightClassName="h-[250px]"
                onPickCoordinates={(coords) => setForm({ ...form, coordinates: coords })}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#ECEAE3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className="px-4 py-2.5 text-sm font-medium text-[#57635B] hover:text-[#1C2520] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving
                ? 'Publishing…'
                : editingId
                  ? 'Save Resort Changes'
                  : 'Publish Resort Listing'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Incoming Guest Inquiries */}
      {activeTab === 'inquiries' && (
        <div className="bg-white border border-[#E4E2DA] rounded-xl overflow-hidden">
          {inquiries.length === 0 ? (
            <div className="p-10 text-center">
              <Inbox className="w-7 h-7 text-[#57635B] mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm text-[#57635B]">
                No availability inquiries received yet. Requests submitted from any resort profile will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#ECEAE3]">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold text-base text-[#1C2520]">
                        {inq.resortName}
                      </span>
                      <span aria-hidden="true" className="text-[#57635B]">·</span>
                      <span className="text-sm font-medium text-[#1E4D3B]">
                        {inq.guestName}
                      </span>
                      <span aria-hidden="true" className="text-[#57635B]">·</span>
                      <span className="text-xs text-[#57635B] tabular-nums">
                        {inq.guestPhone} · {inq.guestEmail}
                      </span>
                    </div>
                    <p className="text-sm text-[#57635B] tabular-nums">
                      {inq.checkIn} to {inq.checkOut} · {inq.guests} guests ({inq.groupType}) · {inq.roomType}
                    </p>
                    {inq.message && (
                      <p className="text-xs text-[#57635B]">Note: {inq.message}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {inq.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateInquiryStatus(inq, 'confirmed')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Confirm Dates
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateInquiryStatus(inq, 'declined')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#A33B2E] bg-[#FDF2F2] hover:bg-[#FAE5E5] rounded-lg cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Decline
                        </button>
                      </>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          inq.status === 'confirmed' ? 'text-[#1E4D3B]' : 'text-[#A33B2E]'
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
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
