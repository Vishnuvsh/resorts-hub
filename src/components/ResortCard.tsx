import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  PawPrint,
  Star,
  Users,
} from 'lucide-react';
import type { Resort } from '../types/resort';
import { formatINR, sanitizeWhatsAppUrl } from '../utils/resortFilters';
import { AmenityIcon, shortGroupLabel } from './AmenityIcon';
import { ResortImage } from './ResortImage';

interface ResortCardProps {
  resort: Resort;
  isSaved: boolean;
  onSelect: (resortId: string) => void;
  onToggleSave: (resort: Resort) => void;
}

export function ResortCard({ resort, isSaved, onSelect, onToggleSave }: ResortCardProps) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const photos = resort.images.length > 0 ? resort.images : [''];
  const currentPhoto = photos[photoIdx] || photos[0];
  const visibleAmenities = resort.amenities.slice(0, 3);
  const remainingAmenities = Math.max(0, resort.amenities.length - visibleAmenities.length);

  const badge = resort.featured
    ? { label: 'Featured Pick', className: 'bg-[#0F3D2E]/90 text-[#F6E6C6]' }
    : resort.reviewCount > 0 && resort.rating >= 4.8
      ? { label: 'Guest Favourite', className: 'bg-white/92 text-[#15211B]' }
      : resort.petFriendly
        ? { label: 'Pet Friendly', className: 'bg-[#B85D32]/92 text-white' }
        : null;

  const whatsappUrl = sanitizeWhatsAppUrl(resort.whatsappNumber, resort.name);

  return (
    <article
      data-testid={`resort-card-${resort.id}`}
      className="group relative flex flex-col bg-white border border-[#E4DFD3] rounded-2xl overflow-hidden shadow-luxury-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-luxury-md hover:border-[#CFC8B8]"
    >
      {/* Image Stage with Inline Mini-Gallery */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EFE7]">
        <button
          type="button"
          onClick={() => onSelect(resort.id)}
          aria-label={`View ${resort.name} in ${resort.district}`}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F3D2E]"
        >
          <ResortImage
            src={currentPhoto}
            alt={`${resort.name} in ${resort.locationLabel}`}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </button>

        {/* Subtle bottom scrim for photo dots legibility */}
        {photos.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />
        )}

        {/* Single Clean Top-Left Badge */}
        {badge && (
          <span
            className={`pointer-events-none absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-sm shadow-sm inline-flex items-center gap-1 ${badge.className}`}
          >
            {badge.label === 'Pet Friendly' && <PawPrint className="w-3 h-3" aria-hidden="true" />}
            {badge.label}
          </span>
        )}

        {/* Save Heart Button */}
        <button
          type="button"
          onClick={() => onToggleSave(resort)}
          aria-label={isSaved ? `Remove ${resort.name} from saved` : `Save ${resort.name}`}
          aria-pressed={isSaved}
          className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
            isSaved
              ? 'bg-[#B85D32] text-white scale-105'
              : 'bg-white/90 text-[#15211B] hover:bg-white hover:scale-105'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        {/* Mini Carousel Controls (Hover / Focus) */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setPhotoIdx((p) => (p === 0 ? photos.length - 1 : p - 1))}
              aria-label={`Previous photo of ${resort.name}`}
              className="opacity-90 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#15211B] flex items-center justify-center shadow-sm transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPhotoIdx((p) => (p === photos.length - 1 ? 0 : p + 1))}
              aria-label={`Next photo of ${resort.name}`}
              className="opacity-90 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#15211B] flex items-center justify-center shadow-sm transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
              {photos.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === photoIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Body */}
      <div className="flex-1 flex flex-col p-5">
        {/* Location & Rating Row */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F3D2E] truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{resort.locationLabel}</span>
          </span>

          {resort.reviewCount > 0 ? (
            <div
              className="inline-flex items-center gap-1 shrink-0 text-xs font-bold text-[#15211B] bg-[#F9F7F2] border border-[#E4DFD3] px-2 py-0.5 rounded-full tabular-nums"
              aria-label={`Rated ${resort.rating} out of 5 from ${resort.reviewCount} reviews`}
            >
              <Star className="w-3 h-3 fill-[#C9922A] text-[#C9922A]" aria-hidden="true" />
              <span>{resort.rating.toFixed(1)}</span>
              <span className="font-normal text-[#4E5D55]">({resort.reviewCount})</span>
            </div>
          ) : (
            <span className="text-[11px] font-semibold text-[#B85D32] bg-[#FBF1EB] px-2 py-0.5 rounded-full shrink-0">
              New
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-display text-[19px] font-semibold leading-snug text-[#15211B] mb-1.5">
          <button
            type="button"
            onClick={() => onSelect(resort.id)}
            className="text-left hover:text-[#0F3D2E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] rounded"
          >
            {resort.name}
          </button>
        </h3>

        {/* Tagline */}
        <p className="text-sm text-[#4E5D55] leading-relaxed line-clamp-2 mb-3.5">
          {resort.tagline}
        </p>

        {/* Capacity & Group Vibe Meta */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4E5D55] mb-3.5">
          <span className="inline-flex items-center gap-1 font-medium text-[#15211B] tabular-nums">
            <Users className="w-3.5 h-3.5 text-[#0F3D2E]" aria-hidden="true" />
            Up to {resort.maxGuests}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            Best for {resort.groupTypes.slice(0, 2).map(shortGroupLabel).join(', ')}
            {resort.groupTypes.length > 2 ? ` +${resort.groupTypes.length - 2}` : ''}
          </span>
          {resort.petFriendly && badge?.label !== 'Pet Friendly' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#B85D32]">
                <PawPrint className="w-3 h-3" aria-hidden="true" />
                Pets OK
              </span>
            </>
          )}
        </div>

        {/* Visual Amenity Icon Chips */}
        <div className="flex flex-wrap items-center gap-1.5 mb-5">
          {visibleAmenities.map((amenity) => (
            <span
              key={amenity}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2EFE7] text-[#15211B] text-[11px] font-medium"
            >
              <AmenityIcon name={amenity} className="w-3 h-3 text-[#0F3D2E]" />
              {amenity === 'Swimming Pool' ? 'Pool' : amenity}
            </span>
          ))}
          {remainingAmenities > 0 && (
            <span className="px-2 py-1 rounded-full text-[11px] font-medium text-[#4E5D55] tabular-nums">
              +{remainingAmenities} more
            </span>
          )}
        </div>

        {/* Pricing Footer + Instant WhatsApp & View CTA */}
        <div className="mt-auto pt-4 border-t border-[#ECE7DC] flex items-center justify-between gap-2.5">
          <div>
            <span className="block text-[11px] font-medium text-[#718077]">Starts from</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-[#15211B] tabular-nums">
                {formatINR(resort.startingPrice)}
              </span>
              <span className="text-xs text-[#4E5D55]">/ night</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Message ${resort.name} on WhatsApp`}
              title="Message host on WhatsApp"
              className="w-10 h-10 rounded-full bg-[#EAF5EE] hover:bg-[#187942] text-[#187942] hover:text-white flex items-center justify-center transition-colors border border-[#C6E3D1]"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onSelect(resort.id)}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-full transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
            >
              View Stay
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
