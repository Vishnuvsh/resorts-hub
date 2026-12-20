import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Images,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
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
import { addDays, estimateStay, keralaToday } from '../utils/stay';
import { AmenityIcon, GroupIcon } from './AmenityIcon';
import { ResortImage } from './ResortImage';
import { ResortMap } from './ResortMap';

interface ResortDetailViewProps {
  authReady: boolean;
  resort: Resort;
  isSaved: boolean;
  user: UserProfile | null;
  onBack: () => void;
  onToggleSave: (resort: Resort) => void;
  onSubmitInquiry: (resort: Resort, input: InquiryFormInput) => Promise<{ syncedToFirestore: boolean }>;
}

export function ResortDetailView({
  authReady,
  resort,
  isSaved,
  user,
  onBack,
  onToggleSave,
  onSubmitInquiry,
}: ResortDetailViewProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const today = keralaToday();
  const canDeliver = authReady && Boolean(user) && resort.source === 'firestore';

  const [form, setForm] = useState<InquiryFormInput>({
    guestName: user?.displayName || '',
    guestPhone: '',
    guestEmail: user?.email || '',
    checkIn: addDays(today, 7),
    checkOut: addDays(today, 9),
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
  const [shareFeedback, setShareFeedback] = useState('');

  const photos = resort.images.length > 0 ? resort.images : [''];
  const currentPhoto = photos[activePhotoIndex] || photos[0];

  const handlePrevPhoto = () => {
    setActivePhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNextPhoto = () => {
    setActivePhotoIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') setActivePhotoIndex((p) => (p === 0 ? photos.length - 1 : p - 1));
      if (e.key === 'ArrowRight') setActivePhotoIndex((p) => (p === photos.length - 1 ? 0 : p + 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, photos.length]);

  const shareListing = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setShareFeedback('Link copied to clipboard');
      window.setTimeout(() => setShareFeedback(''), 2600);
    } catch {
      setShareFeedback(url);
    }
  };

  const selectedRoom = resort.rooms.find(room => room.name === form.roomType);
  const estimate = form.checkIn >= today && form.guests <= resort.maxGuests
    ? estimateStay(form.checkIn, form.checkOut, form.guests, selectedRoom)
    : null;

  const handleSelectRoom = (roomName: string) => {
    setForm((prev) => ({ ...prev, roomType: roomName }));
    const inquiryEl = document.getElementById('availability-form-panel');
    inquiryEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateInquiryPayload(form, resort);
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
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#15211B] bg-white hover:bg-[#F2EFE7] border border-[#E4DFD3] rounded-full transition-colors cursor-pointer shadow-luxury-sm"
        >
          <ArrowLeft className="w-4 h-4 text-[#0F3D2E]" aria-hidden="true" />
          All resorts
        </button>

        <div className="flex items-center gap-2">
          {resort.ownerId !== 'local-owner' && (
            <button
              type="button"
              onClick={shareListing}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#15211B] bg-white hover:bg-[#F2EFE7] border border-[#E4DFD3] rounded-full transition-colors cursor-pointer shadow-luxury-sm"
            >
              <Share2 className="w-4 h-4 text-[#0F3D2E]" aria-hidden="true" />
              <span className="hidden sm:inline">Copy link</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleSave(resort)}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full border transition-all cursor-pointer shadow-luxury-sm ${
              isSaved
                ? 'bg-[#B85D32] text-white border-[#B85D32]'
                : 'bg-white text-[#15211B] border-[#E4DFD3] hover:bg-[#FBF1EB] hover:border-[#B85D32]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
            {isSaved ? 'Saved' : 'Save stay'}
          </button>
        </div>
      </div>

      {shareFeedback && (
        <p role="status" className="mb-4 px-4 py-2 rounded-xl bg-[#EAF3EE] text-[#0F3D2E] text-sm font-medium break-all inline-flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          {shareFeedback}
        </p>
      )}

      {/* Title & At-a-Glance Header */}
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm mb-2">
          <a
            href="#location-section"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('location-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1 font-semibold text-[#0F3D2E] hover:underline"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            {resort.locationLabel}
          </a>
          <span aria-hidden="true" className="text-[#CFC8B8]">·</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#15211B] tabular-nums">
            <Star className="w-4 h-4 fill-[#C9922A] text-[#C9922A]" aria-hidden="true" />
            {resort.reviewCount ? `${resort.rating.toFixed(1)} (${resort.reviewCount} reviews)` : 'New listing'}
          </span>
          {resort.petFriendly && (
            <>
              <span aria-hidden="true" className="text-[#CFC8B8]">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#B85D32]">
                <PawPrint className="w-3.5 h-3.5" aria-hidden="true" />
                Pet Friendly
              </span>
            </>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#15211B] tracking-tight leading-[1.12] text-balance">
          {resort.name}
        </h1>
        <p className="mt-2.5 text-base text-[#4E5D55] max-w-[68ch] leading-relaxed">
          {resort.tagline}
        </p>
      </header>

      {/* Bento Photo Gallery (Desktop) & Carousel (Mobile) */}
      <section aria-label="Resort photo gallery" className="mb-10">
        {/* Desktop Mosaic */}
        {photos.length >= 3 ? (
          <div className="hidden md:grid grid-cols-12 grid-rows-2 gap-3 h-[440px] lg:h-[490px] rounded-3xl overflow-hidden shadow-luxury-sm border border-[#E4DFD3]">
            <button
              type="button"
              onClick={() => { setActivePhotoIndex(0); setLightboxOpen(true); }}
              className="col-span-8 row-span-2 relative overflow-hidden bg-[#F2EFE7] group cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F3D2E]"
              aria-label={`Open photo 1 of ${resort.name}`}
            >
              <ResortImage
                priority
                src={photos[0]}
                alt={`${resort.name} main view`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>

            <button
              type="button"
              onClick={() => { setActivePhotoIndex(1); setLightboxOpen(true); }}
              className="col-span-4 row-span-1 relative overflow-hidden bg-[#F2EFE7] group cursor-pointer"
              aria-label={`Open photo 2 of ${resort.name}`}
            >
              <ResortImage
                src={photos[1]}
                alt={`${resort.name} second view`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </button>

            <div className="col-span-4 row-span-1 relative overflow-hidden bg-[#F2EFE7] group">
              <button
                type="button"
                onClick={() => { setActivePhotoIndex(2); setLightboxOpen(true); }}
                className="block w-full h-full cursor-pointer"
                aria-label={`Open photo 3 of ${resort.name}`}
              >
                <ResortImage
                  src={photos[2]}
                  alt={`${resort.name} third view`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute bottom-4 right-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/94 hover:bg-white text-[#15211B] text-xs font-semibold shadow-luxury-sm backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Images className="w-4 h-4 text-[#0F3D2E]" aria-hidden="true" />
                View all {photos.length} photos
              </button>
            </div>
          </div>
        ) : null}

        {/* Mobile Carousel (or Fallback for <3 photos on desktop) */}
        <div className={photos.length >= 3 ? 'md:hidden' : ''}>
          <div className="relative aspect-[16/10] max-h-[480px] w-full rounded-3xl overflow-hidden bg-[#F2EFE7] border border-[#E4DFD3] shadow-luxury-sm">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="block w-full h-full cursor-pointer"
              aria-label={`Open fullscreen gallery for ${resort.name}`}
            >
              <ResortImage
                priority
                src={currentPhoto}
                alt={`${resort.name} gallery photo ${activePhotoIndex + 1}`}
                className="w-full h-full object-cover"
              />
            </button>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevPhoto}
                  aria-label="Previous resort photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/92 hover:bg-white text-[#15211B] flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextPhoto}
                  aria-label="Next resort photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/92 hover:bg-white text-[#15211B] flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#15211B]/80 text-white text-xs font-semibold tabular-nums">
                  {activePhotoIndex + 1} / {photos.length}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-10 items-start">
        {/* Left Story, Highlights, Amenities, Rooms, Map */}
        <div className="space-y-9 min-w-0">
          {/* Quick-Glance Facts Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-[#E4DFD3] shadow-luxury-sm">
              <Users className="w-4 h-4 text-[#0F3D2E] mb-2" aria-hidden="true" />
              <span className="block text-xs text-[#4E5D55]">Max Capacity</span>
              <span className="block text-base font-bold text-[#15211B] tabular-nums">{resort.maxGuests} guests</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E4DFD3] shadow-luxury-sm">
              <BedDouble className="w-4 h-4 text-[#0F3D2E] mb-2" aria-hidden="true" />
              <span className="block text-xs text-[#4E5D55]">Room Types</span>
              <span className="block text-base font-bold text-[#15211B] tabular-nums">{resort.rooms.length} options</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E4DFD3] shadow-luxury-sm">
              <Sparkles className="w-4 h-4 text-[#B85D32] mb-2" aria-hidden="true" />
              <span className="block text-xs text-[#4E5D55]">Experiences</span>
              <span className="block text-base font-bold text-[#15211B] tabular-nums">{resort.activities.length} activities</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E4DFD3] shadow-luxury-sm">
              <PawPrint className="w-4 h-4 text-[#B85D32] mb-2" aria-hidden="true" />
              <span className="block text-xs text-[#4E5D55]">Pet Policy</span>
              <span className="block text-base font-bold text-[#15211B]">
                {resort.petFriendly ? 'Welcome' : 'No pets'}
              </span>
            </div>
          </div>

          {/* Ideal Group Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4E5D55] mr-1">Ideal for</span>
            {resort.groupTypes.map((g) => (
              <span
                key={g}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-xs font-semibold"
              >
                <GroupIcon groupType={g} className="w-3.5 h-3.5" />
                {g}
              </span>
            ))}
          </div>

          {/* About & Vibe */}
          <section className="pb-9 border-b border-[#E4DFD3]">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B] mb-4">
              About this stay
            </h2>
            <p className="text-[15px] text-[#15211B]/90 leading-[1.78] max-w-[70ch]">
              {resort.description}
            </p>
            <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-[#F2EFE7] border border-[#E4DFD3] flex items-start gap-4">
              <span className="w-10 h-10 rounded-xl bg-[#0F3D2E] text-[#E8C88A] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-[#0F3D2E] mb-1">
                  Atmosphere &amp; Stay Rhythm
                </span>
                <p className="text-sm sm:text-[15px] text-[#15211B] leading-relaxed">{resort.vibe}</p>
              </div>
            </div>
          </section>

          {/* Visual Amenities & Experiences */}
          <section className="pb-9 border-b border-[#E4DFD3] space-y-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B] mb-5">
                Amenities &amp; comforts
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {resort.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-[#E4DFD3]"
                  >
                    <span className="w-9 h-9 rounded-xl bg-[#EAF3EE] text-[#0F3D2E] flex items-center justify-center shrink-0">
                      <AmenityIcon name={amenity} className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-medium text-[#15211B]">{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            {resort.activities.length > 0 && (
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#15211B] mb-4">
                  Experiences on-site
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {resort.activities.map((activity) => (
                    <span
                      key={activity}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FBF1EB] border border-[#EBD5C8] text-sm font-medium text-[#15211B]"
                    >
                      <AmenityIcon name={activity} className="w-4 h-4 text-[#B85D32]" />
                      {activity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Room Categories with Live Group Room Estimate */}
          <section className="pb-9 border-b border-[#E4DFD3]">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B]">
                  Room categories &amp; tariffs
                </h2>
                <p className="text-sm text-[#4E5D55] mt-1 tabular-nums">
                  Room counts estimated for {form.guests} {form.guests === 1 ? 'guest' : 'guests'} — tap to select for your inquiry
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {resort.rooms.map((room) => {
                const isSelected = form.roomType === room.name;
                const roomsNeeded = form.guests > 0 ? Math.ceil(form.guests / Math.max(1, room.capacity)) : 1;
                return (
                  <div
                    key={room.id}
                    className={`rounded-2xl p-5 sm:p-6 border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${
                      isSelected
                        ? 'bg-[#EAF3EE]/60 border-[#0F3D2E] shadow-luxury-sm'
                        : 'bg-white border-[#E4DFD3] hover:border-[#CFC8B8]'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-semibold text-[#15211B]">{room.name}</h3>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0F3D2E] text-white text-[11px] font-semibold">
                            <Check className="w-3 h-3" aria-hidden="true" />
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-[#0F3D2E] tabular-nums">
                        Fits {room.capacity} guests / room · {room.beds}
                      </p>
                      <p className="text-sm text-[#4E5D55]">{room.highlights}</p>
                      <p className="text-xs font-medium text-[#B85D32] tabular-nums pt-0.5">
                        For {form.guests} guests: ~{roomsNeeded} {roomsNeeded === 1 ? 'room' : 'rooms'} ({formatINR(roomsNeeded * room.pricePerNight)}/night est.)
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E4DFD3]">
                      <div className="sm:text-right">
                        <span className="block text-[11px] text-[#718077]">Per room</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-xl font-bold text-[#15211B] tabular-nums">
                            {formatINR(room.pricePerNight)}
                          </span>
                          <span className="text-xs text-[#4E5D55]">/ night</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(room.name)}
                        className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-[#0F3D2E] text-white'
                            : 'bg-[#F2EFE7] text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select Room'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Map & Directions */}
          <section id="location-section" className="scroll-mt-24">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B] mb-2">
              Location in {resort.district}
            </h2>
            <p className="text-sm text-[#4E5D55] mb-5">{resort.locationLabel}, Kerala, India</p>
            <ResortMap
              resortName={resort.name}
              locationLabel={resort.locationLabel}
              coordinates={resort.coordinates}
            />
          </section>
        </div>

        {/* Right Sticky Booking & Direct Contact Panel */}
        <aside
          id="availability-form-panel"
          aria-label="Direct contact and availability inquiry"
          className="lg:sticky lg:top-24 bg-white border border-[#E4DFD3] rounded-3xl p-6 shadow-luxury-md space-y-6 scroll-mt-24"
        >
          {/* Tariff + Instant Direct Host Actions */}
          <div className="pb-5 border-b border-[#ECE7DC]">
            <div className="flex items-end justify-between gap-2">
              <div>
                <span className="block text-xs font-medium text-[#718077]">Starting tariff</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-[#15211B] tabular-nums">
                    {formatINR(resort.startingPrice)}
                  </span>
                  <span className="text-sm text-[#4E5D55]">/ night</span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-xs font-semibold tabular-nums">
                Up to {resort.maxGuests} guests
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <a
                href={telHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#15211B] bg-[#F2EFE7] hover:bg-[#E4DFD3] rounded-2xl transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 text-[#0F3D2E]" aria-hidden="true" />
                Call Host
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#187942] hover:bg-[#136135] rounded-2xl transition-colors whitespace-nowrap shadow-luxury-sm"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                WhatsApp
              </a>
            </div>
            <p className="mt-2.5 text-xs text-[#4E5D55] text-center tabular-nums">
              Direct desk: {resort.contactPhone} · No middleman fee
            </p>
          </div>

          {/* Availability Inquiry Form */}
          <div>
            <h2 className="font-display text-xl font-semibold text-[#15211B] mb-1">
              Check Availability
            </h2>
            <p className="text-xs text-[#4E5D55] mb-4 leading-relaxed">
              {canDeliver
                ? 'Send your dates and group details straight to the host.'
                : 'Save your dates & cost estimate on this device, then call or WhatsApp the host to confirm.'}
            </p>

            {submitReceipt ? (
              <div
                data-testid="inquiry-confirmation"
                className="p-5 rounded-2xl bg-[#EAF3EE] border border-[#BFD9CA] space-y-3"
              >
                <div className="flex items-center gap-2 text-[#0F3D2E] font-bold text-sm">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {submitReceipt.syncedToFirestore ? 'Inquiry sent to the host' : 'Inquiry draft saved'}
                </div>
                <p className="text-sm text-[#15211B] leading-relaxed">
                  Thank you, <span className="font-semibold">{submitReceipt.guestName}</span>. Your request for{' '}
                  <span className="font-semibold">{submitReceipt.roomType}</span> ({submitReceipt.checkIn} to{' '}
                  {submitReceipt.checkOut}) has been logged for {resort.name}.
                </p>
                <p className="text-xs text-[#4E5D55]">
                  {submitReceipt.syncedToFirestore
                    ? 'Synced to your Malabar Haven account & owner inbox.'
                    : 'Saved on this device. Contact the host directly via Call or WhatsApp to confirm dates.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitReceipt(null)}
                  className="text-xs font-semibold text-[#0F3D2E] hover:underline cursor-pointer"
                >
                  Plan another stay
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inquiry-checkin" className="block text-xs font-semibold text-[#15211B] mb-1">
                      Check-in
                    </label>
                    <input
                      id="inquiry-checkin"
                      type="date"
                      min={today}
                      value={form.checkIn}
                      onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15"
                    />
                    {fieldErrors.checkIn && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.checkIn}</p>}
                  </div>
                  <div>
                    <label htmlFor="inquiry-checkout" className="block text-xs font-semibold text-[#15211B] mb-1">
                      Check-out
                    </label>
                    <input
                      id="inquiry-checkout"
                      type="date"
                      min={addDays(form.checkIn || today, 1)}
                      value={form.checkOut}
                      onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15"
                    />
                    {fieldErrors.checkOut && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.checkOut}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inquiry-guests" className="block text-xs font-semibold text-[#15211B] mb-1">
                      Guests
                    </label>
                    <input
                      id="inquiry-guests"
                      type="number"
                      min={1}
                      max={resort.maxGuests}
                      value={form.guests}
                      onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] tabular-nums focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15"
                    />
                    {fieldErrors.guests && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guests}</p>}
                  </div>
                  <div>
                    <label htmlFor="inquiry-group-type" className="block text-xs font-semibold text-[#15211B] mb-1">
                      Group Type
                    </label>
                    <select
                      id="inquiry-group-type"
                      value={form.groupType}
                      onChange={(e) => setForm({ ...form, groupType: e.target.value as GroupType })}
                      className="w-full px-2.5 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] focus:outline-none focus:border-[#0F3D2E]"
                    >
                      {resort.groupTypes.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="inquiry-room-type" className="block text-xs font-semibold text-[#15211B] mb-1">
                    Preferred Room
                  </label>
                  <select
                    id="inquiry-room-type"
                    value={form.roomType}
                    onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] focus:outline-none focus:border-[#0F3D2E]"
                  >
                    {resort.rooms.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} — {formatINR(r.pricePerNight)}/night
                      </option>
                    ))}
                  </select>
                </div>

                {/* Highlighted Live Estimate Box */}
                {estimate && selectedRoom && (
                  <section
                    aria-label="Estimated room cost"
                    aria-live="polite"
                    className="rounded-2xl bg-[#EAF3EE] border border-[#BFD9CA] px-4 py-3.5 text-sm"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-[#0F3D2E]">Estimated room total</span>
                      <span className="text-lg font-bold text-[#0F3D2E] tabular-nums">
                        {formatINR(estimate.total)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#3C5649] tabular-nums">
                      {estimate.nights} {estimate.nights === 1 ? 'night' : 'nights'} × {estimate.rooms} {estimate.rooms === 1 ? 'room' : 'rooms'} × {formatINR(selectedRoom.pricePerNight)}. Taxes &amp; extras excluded.
                    </p>
                  </section>
                )}

                <div>
                  <label htmlFor="inquiry-name" className="block text-xs font-semibold text-[#15211B] mb-1">
                    Your Full Name
                  </label>
                  <input
                    id="inquiry-name"
                    type="text"
                    required
                    value={form.guestName}
                    onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                    placeholder="e.g. Meera Nair"
                    className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] placeholder:text-[#718077] focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15"
                  />
                  {fieldErrors.guestName && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guestName}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inquiry-phone" className="block text-xs font-semibold text-[#15211B] mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="inquiry-phone"
                      type="tel"
                      required
                      value={form.guestPhone}
                      onChange={(e) => setForm({ ...form, guestPhone: e.target.value })}
                      placeholder="+91 98470 12345"
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] placeholder:text-[#718077] focus:outline-none focus:border-[#0F3D2E]"
                    />
                    {fieldErrors.guestPhone && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guestPhone}</p>}
                  </div>
                  <div>
                    <label htmlFor="inquiry-email" className="block text-xs font-semibold text-[#15211B] mb-1">
                      Email
                    </label>
                    <input
                      id="inquiry-email"
                      type="email"
                      required
                      value={form.guestEmail}
                      onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
                      placeholder="meera@example.com"
                      className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] placeholder:text-[#718077] focus:outline-none focus:border-[#0F3D2E]"
                    />
                    {fieldErrors.guestEmail && <p className="mt-1 text-xs text-[#A33B2E]">{fieldErrors.guestEmail}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="inquiry-notes" className="block text-xs font-semibold text-[#15211B] mb-1">
                    Special Requests (Optional)
                  </label>
                  <textarea
                    id="inquiry-notes"
                    rows={2}
                    maxLength={1000}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Campfire setup, kid-friendly meals, extra beds…"
                    className="w-full px-3 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] placeholder:text-[#718077] focus:outline-none focus:border-[#0F3D2E]"
                  />
                </div>

                {submitError && (
                  <p role="alert" className="text-xs text-[#A33B2E] bg-[#FDF2F2] border border-[#F2D5D3] rounded-xl px-3 py-2.5">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || !authReady}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] disabled:opacity-60 rounded-2xl transition-colors cursor-pointer shadow-luxury-sm"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  {submitting ? 'Saving…' : canDeliver ? 'Send availability inquiry' : 'Save inquiry draft'}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#4E5D55]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F3D2E]" aria-hidden="true" />
                  Host confirms final dates, taxes &amp; group pricing
                </p>
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* Sticky Mobile Action Bar (above bottom nav) */}
      <div className="lg:hidden fixed inset-x-0 bottom-[64px] z-30 bg-white/96 backdrop-blur-md border-t border-[#E4DFD3] px-4 py-2.5 shadow-[0_-6px_20px_-10px_rgba(21,33,27,0.16)] flex items-center justify-between gap-3">
        <div>
          <span className="block text-[10px] font-medium text-[#718077]">Starts from</span>
          <span className="text-base font-bold text-[#15211B] tabular-nums">
            {formatINR(resort.startingPrice)}<span className="text-xs font-normal text-[#4E5D55]">/nt</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={telHref}
            aria-label="Call host"
            className="w-10 h-10 rounded-full bg-[#F2EFE7] text-[#0F3D2E] flex items-center justify-center border border-[#E4DFD3]"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp host"
            className="w-10 h-10 rounded-full bg-[#187942] text-white flex items-center justify-center"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => document.getElementById('availability-form-panel')?.scrollIntoView({ behavior: 'smooth' })}
            className="px-4 py-2.5 rounded-full bg-[#0F3D2E] text-white text-xs font-semibold whitespace-nowrap"
          >
            Check Dates
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox Gallery */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${resort.name} photos`}
          className="fixed inset-0 z-50 bg-[#081912]/96 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-white">
            <span className="text-sm font-semibold tabular-nums">
              {resort.name} · {activePhotoIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo gallery"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
            <ResortImage
              src={currentPhoto}
              alt={`${resort.name} fullscreen photo ${activePhotoIndex + 1}`}
              className="max-h-full max-w-full rounded-2xl object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevPhoto}
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={handleNextPhoto}
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
              {photos.map((url, idx) => (
                <button
                  key={`lb-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`w-20 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    idx === activePhotoIndex ? 'border-[#E8C88A] opacity-100' : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  <ResortImage src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
