import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  Users,
} from 'lucide-react';
import {
  GROUP_TYPES,
  type GroupType,
  type Resort,
  type UserProfile,
} from '../types/resort';
import {
  formatINR,
  sanitizeWhatsAppUrl,
  validateInquiryPayload,
  type InquiryFormInput,
} from '../utils/resortFilters';
import { ResortImage } from './ResortImage';
import { ResortMap } from './ResortMap';

interface ResortDetailViewProps {
  resort: Resort;
  isSaved: boolean;
  user: UserProfile | null;
  onBack: () => void;
  onToggleSave: (resort: Resort) => void;
  onSubmitInquiry: (resort: Resort, input: InquiryFormInput) => Promise<{ syncedToFirestore: boolean }>;
}

function getDefaultDates(): { checkIn: string; checkOut: string } {
  const start = new Date();
  start.setDate(start.getDate() + 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 2);
  return {
    checkIn: start.toISOString().slice(0, 10),
    checkOut: end.toISOString().slice(0, 10),
  };
}

export function ResortDetailView({
  resort,
  isSaved,
  user,
  onBack,
  onToggleSave,
  onSubmitInquiry,
}: ResortDetailViewProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const defaults = getDefaultDates();

  const [form, setForm] = useState<InquiryFormInput>({
    guestName: user?.displayName || '',
    guestPhone: '',
    guestEmail: user?.email || '',
    checkIn: defaults.checkIn,
    checkOut: defaults.checkOut,
    guests: Math.min(6, resort.maxGuests),
    groupType: (resort.groupTypes[0] as GroupType) || 'Family Friendly',
    roomType: resort.rooms[0]?.name || 'Standard Villa',
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitReceipt, setSubmitReceipt] = useState<{
    guestName: string;
    roomType: string;
    checkIn: string;
    checkOut: string;
    syncedToFirestore: boolean;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const photos = resort.images.length > 0 ? resort.images : [''];
  const currentPhoto = photos[activePhotoIndex] || photos[0];

  const handlePrevPhoto = () => {
    setActivePhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNextPhoto = () => {
    setActivePhotoIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  const handleSelectRoom = (roomName: string) => {
    setForm((prev) => ({ ...prev, roomType: roomName }));
    const inquiryEl = document.getElementById('availability-form-panel');
    inquiryEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateInquiryPayload(form);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await onSubmitInquiry(resort, form);
      setSubmitReceipt({
        guestName: form.guestName.trim(),
        roomType: form.roomType,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        syncedToFirestore: result.syncedToFirestore,
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to send inquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = sanitizeWhatsAppUrl(resort.whatsappNumber, resort.name);
  const telHref = `tel:${resort.contactPhone.replace(/\s+/g, '')}`;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#57635B] hover:text-[#1C2520] transition-colors cursor-pointer py-1.5"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to all resorts
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(resort)}
          aria-pressed={isSaved}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
              : 'bg-white text-[#1C2520] border-[#E4E2DA] hover:bg-[#F2F4F0]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          {isSaved ? 'Saved to Favorites' : 'Save Resort'}
        </button>
      </div>

      {/* Hero Photo Gallery Carousel */}
      <section aria-label="Resort photo gallery" className="mb-10">
        <div className="relative aspect-[16/9] max-h-[520px] w-full rounded-2xl overflow-hidden bg-[#F2F4F0] border border-[#E4E2DA]">
          <ResortImage
            src={currentPhoto}
            alt={`${resort.name} gallery photo ${activePhotoIndex + 1}`}
            className="w-full h-full object-cover"
          />

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevPhoto}
                aria-label="Previous resort photo"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/92 hover:bg-white text-[#1C2520] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNextPhoto}
                aria-label="Next resort photo"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/92 hover:bg-white text-[#1C2520] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 right-4 px-3 py-1 rounded-md bg-[#1C2520]/80 text-white text-xs font-medium tabular-nums">
                {activePhotoIndex + 1} / {photos.length}
              </div>
            </>
          )}
        </div>

        {/* Thumbnail Strip */}
        {photos.length > 1 && (
          <div className="mt-3 flex items-center gap-3 overflow-x-auto pb-1">
            {photos.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActivePhotoIndex(idx)}
                aria-label={`Show photo ${idx + 1} of ${resort.name}`}
                aria-current={idx === activePhotoIndex ? 'true' : undefined}
                className={`relative w-24 sm:w-28 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                  idx === activePhotoIndex
                    ? 'border-[#1E4D3B] opacity-100'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <ResortImage
                  src={imgUrl}
                  alt={`${resort.name} thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Two-Column Content & Contiguous Inquiry Module */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
        {/* Left Editorial Details */}
        <div className="space-y-10 min-w-0">
          {/* Header Overview */}
          <div className="pb-8 border-b border-[#E4E2DA]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#57635B] mb-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1E4D3B]">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {resort.locationLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#1C2520] font-semibold tabular-nums">
                <Star className="w-4 h-4 fill-[#8C5A3C] text-[#8C5A3C]" aria-hidden="true" />
                {resort.rating.toFixed(1)} ({resort.reviewCount} reviews)
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Users className="w-4 h-4" aria-hidden="true" />
                Up to {resort.maxGuests} guests
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C2520] tracking-tight text-balance">
              {resort.name}
            </h1>
            <p className="mt-3 text-base text-[#57635B] leading-relaxed max-w-[68ch]">
              {resort.tagline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#1C2520]">
              <span className="font-medium text-[#57635B]">Ideal for:</span>
              <span>{resort.groupTypes.join(' · ')}</span>
              {resort.petFriendly && (
                <>
                  <span aria-hidden="true" className="text-[#57635B]">·</span>
                  <span className="font-medium text-[#8C5A3C]">Pet Friendly</span>
                </>
              )}
            </div>
          </div>

          {/* Story & Atmosphere */}
          <section className="pb-8 border-b border-[#E4E2DA]">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520] mb-4">
              About the Property & Vibe
            </h2>
            <p className="text-[15px] text-[#1C2520]/90 leading-[1.7] max-w-[70ch]">
              {resort.description}
            </p>
            <div className="mt-5 p-5 rounded-xl bg-[#F2F4F0] border border-[#E4E2DA]">
              <span className="block text-xs font-semibold text-[#1E4D3B] mb-1">
                Atmosphere & Stay Rhythm
              </span>
              <p className="text-sm text-[#1C2520] leading-relaxed">{resort.vibe}</p>
            </div>
          </section>

          {/* Amenities & On-Site Activities */}
          <section className="pb-8 border-b border-[#E4E2DA]">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520] mb-6">
              Amenities & On-Site Activities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-sm font-semibold text-[#57635B] mb-3">
                  Property Amenities
                </h3>
                <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4">
                  {resort.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2 text-sm text-[#1C2520]"
                    >
                      <Check className="w-4 h-4 text-[#1E4D3B] shrink-0" aria-hidden="true" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#57635B] mb-3">
                  Curated Experiences & Activities
                </h3>
                <ul className="space-y-2.5">
                  {resort.activities.map((activity) => (
                    <li
                      key={activity}
                      className="flex items-center gap-2 text-sm text-[#1C2520]"
                    >
                      <Check className="w-4 h-4 text-[#8C5A3C] shrink-0" aria-hidden="true" />
                      <span>{activity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Room Types & Nightly Pricing */}
          <section className="pb-8 border-b border-[#E4E2DA]">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520] mb-5">
              Room Categories & Nightly Tariffs
            </h2>
            <div className="divide-y divide-[#E4E2DA] border border-[#E4E2DA] rounded-xl bg-white overflow-hidden">
              {resort.rooms.map((room) => {
                const isSelected = form.roomType === room.name;
                return (
                  <div
                    key={room.id}
                    className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isSelected ? 'bg-[#F2F4F0]/75' : 'bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-[#1C2520]">{room.name}</h3>
                      <p className="text-xs text-[#57635B]">
                        Up to {room.capacity} guests · {room.beds}
                      </p>
                      <p className="text-sm text-[#57635B]">{room.highlights}</p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-right">
                        <span className="text-lg font-semibold text-[#1C2520] tabular-nums">
                          {formatINR(room.pricePerNight)}
                        </span>
                        <span className="text-xs text-[#57635B]"> / night</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(room.name)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-[#1E4D3B] text-white'
                            : 'bg-[#F2F4F0] text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white'
                        }`}
                      >
                        {isSelected ? 'Selected for Inquiry' : 'Select Room'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Integrated Google Maps Location View */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#1C2520] mb-2">
              Location in {resort.district}
            </h2>
            <p className="text-sm text-[#57635B] mb-5">{resort.locationLabel}, Kerala, India</p>
            <ResortMap
              resortName={resort.name}
              locationLabel={resort.locationLabel}
              coordinates={resort.coordinates}
            />
          </section>
        </div>

        {/* Right Contiguous Contact & Check Availability Column */}
        <aside
          id="availability-form-panel"
          aria-label="Direct contact and availability inquiry"
          className="lg:sticky lg:top-24 bg-white border border-[#E4E2DA] rounded-xl p-6 space-y-6"
        >
          {/* Tariff Summary + Direct Contact Buttons */}
          <div className="pb-5 border-b border-[#ECEAE3]">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs text-[#57635B]">Starting tariff</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-semibold text-[#1C2520] tabular-nums">
                    {formatINR(resort.startingPrice)}
                  </span>
                  <span className="text-sm text-[#57635B]">/ night</span>
                </div>
              </div>
              <span className="text-xs text-[#57635B] tabular-nums">
                Max {resort.maxGuests} guests
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <a
                href={telHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C2520] bg-[#F2F4F0] hover:bg-[#E5E9E2] border border-[#E4E2DA] rounded-lg transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 text-[#1E4D3B]" aria-hidden="true" />
                Call Now
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                WhatsApp
              </a>
            </div>
            <p className="mt-2.5 text-xs text-[#57635B] text-center tabular-nums">
              Direct desk: {resort.contactPhone}
            </p>
          </div>

          {/* Check Availability Form */}
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1C2520] mb-1">
              Check Availability
            </h2>
            <p className="text-xs text-[#57635B] mb-4">
              Send your dates and group details directly to the resort host.
            </p>

            {submitReceipt ? (
              <div
                data-testid="inquiry-confirmation"
                className="p-5 rounded-xl bg-[#F2F4F0] border border-[#D4DFD7] space-y-3"
              >
                <div className="flex items-center gap-2 text-[#1E4D3B] font-semibold text-sm">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Availability Inquiry Sent
                </div>
                <p className="text-sm text-[#1C2520] leading-relaxed">
                  Thank you, <span className="font-medium">{submitReceipt.guestName}</span>. Your request for{' '}
                  <span className="font-medium">{submitReceipt.roomType}</span> ({submitReceipt.checkIn} to{' '}
                  {submitReceipt.checkOut}) has been logged for {resort.name}.
                </p>
                <p className="text-xs text-[#57635B]">
                  {submitReceipt.syncedToFirestore
                    ? 'Synced to your Malabar Haven account & owner inbox.'
                    : 'Saved locally on this device. Sign in with Google to sync inquiries across devices.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitReceipt(null)}
                  className="text-xs font-medium text-[#1E4D3B] hover:underline cursor-pointer"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="inquiry-checkin"
                      className="block text-xs font-medium text-[#1C2520] mb-1"
                    >
                      Check-in
                    </label>
                    <input
                      id="inquiry-checkin"
                      type="date"
                      value={form.checkIn}
                      onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] focus:outline-none focus:border-[#1E4D3B]"
                    />
                    {fieldErrors.checkIn && (
                      <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.checkIn}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="inquiry-checkout"
                      className="block text-xs font-medium text-[#1C2520] mb-1"
                    >
                      Check-out
                    </label>
                    <input
                      id="inquiry-checkout"
                      type="date"
                      value={form.checkOut}
                      onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] focus:outline-none focus:border-[#1E4D3B]"
                    />
                    {fieldErrors.checkOut && (
                      <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.checkOut}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="inquiry-guests"
                      className="block text-xs font-medium text-[#1C2520] mb-1"
                    >
                      Guests
                    </label>
                    <input
                      id="inquiry-guests"
                      type="number"
                      min={1}
                      max={resort.maxGuests}
                      value={form.guests}
                      onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] tabular-nums focus:outline-none focus:border-[#1E4D3B]"
                    />
                    {fieldErrors.guests && (
                      <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guests}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="inquiry-group-type"
                      className="block text-xs font-medium text-[#1C2520] mb-1"
                    >
                      Group Type
                    </label>
                    <select
                      id="inquiry-group-type"
                      value={form.groupType}
                      onChange={(e) =>
                        setForm({ ...form, groupType: e.target.value as GroupType })
                      }
                      className="w-full px-2.5 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] focus:outline-none focus:border-[#1E4D3B]"
                    >
                      {GROUP_TYPES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-room-type"
                    className="block text-xs font-medium text-[#1C2520] mb-1"
                  >
                    Preferred Room
                  </label>
                  <select
                    id="inquiry-room-type"
                    value={form.roomType}
                    onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] focus:outline-none focus:border-[#1E4D3B]"
                  >
                    {resort.rooms.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} — {formatINR(r.pricePerNight)}/night
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-name"
                    className="block text-xs font-medium text-[#1C2520] mb-1"
                  >
                    Your Full Name
                  </label>
                  <input
                    id="inquiry-name"
                    type="text"
                    required
                    value={form.guestName}
                    onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                    placeholder="e.g. Meera Nair"
                    className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] placeholder:text-[#8A948D] focus:outline-none focus:border-[#1E4D3B]"
                  />
                  {fieldErrors.guestName && (
                    <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guestName}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="inquiry-phone"
                      className="block text-xs font-medium text-[#1C2520] mb-1"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="inquiry-phone"
                      type="tel"
                      required
                      value={form.guestPhone}
                      onChange={(e) => setForm({ ...form, guestPhone: e.target.value })}
                      placeholder="+91 98470 12345"
                      className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] placeholder:text-[#8A948D] focus:outline-none focus:border-[#1E4D3B]"
                    />
                    {fieldErrors.guestPhone && (
                      <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guestPhone}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-email"
                      className="block text-xs font-medium text-[#1C2520] mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="inquiry-email"
                      type="email"
                      required
                      value={form.guestEmail}
                      onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
                      placeholder="meera@example.com"
                      className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] placeholder:text-[#8A948D] focus:outline-none focus:border-[#1E4D3B]"
                    />
                    {fieldErrors.guestEmail && (
                      <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guestEmail}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-notes"
                    className="block text-xs font-medium text-[#1C2520] mb-1"
                  >
                    Special Requests (Optional)
                  </label>
                  <textarea
                    id="inquiry-notes"
                    rows={2}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Campfire setup, kid-friendly meals, extra beds…"
                    className="w-full px-3 py-2 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] placeholder:text-[#8A948D] focus:outline-none focus:border-[#1E4D3B]"
                  />
                </div>

                {submitError && (
                  <p role="alert" className="text-xs text-[#A33B2E] bg-[#FDF2F2] border border-[#F2D5D3] rounded-lg px-3 py-2">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  {submitting ? 'Sending Inquiry…' : 'Check Availability'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
