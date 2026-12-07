import React from 'react';
import { Heart, Star, Users } from 'lucide-react';
import type { Resort } from '../types/resort';
import { formatINR } from '../utils/resortFilters';
import { ResortImage } from './ResortImage';

interface ResortCardProps {
  resort: Resort;
  isSaved: boolean;
  onSelect: (resortId: string) => void;
  onToggleSave: (resort: Resort) => void;
}

export function ResortCard({ resort, isSaved, onSelect, onToggleSave }: ResortCardProps) {
  const quickHighlights = [
    ...resort.tags.slice(0, 2),
    ...resort.amenities.slice(0, 2),
  ].slice(0, 4);

  return (
    <article
      data-testid={`resort-card-${resort.id}`}
      className="group relative flex flex-col bg-white border border-[#E4E2DA] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(28,37,32,0.14)]"
    >
      {/* Image Stage */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2F4F0]">
        <button
          type="button"
          onClick={() => onSelect(resort.id)}
          aria-label={`View ${resort.name} in ${resort.district}`}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1E4D3B]"
        >
          <ResortImage
            src={resort.images[0] || ''}
            alt={`${resort.name} in ${resort.locationLabel}`}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Save Button (Sibling to avoid nested interactive buttons) */}
        <button
          type="button"
          onClick={() => onToggleSave(resort)}
          aria-label={isSaved ? `Remove ${resort.name} from saved` : `Save ${resort.name}`}
          aria-pressed={isSaved}
          className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] ${
            isSaved
              ? 'bg-[#1E4D3B] text-white'
              : 'bg-white/92 text-[#1C2520] hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Editorial Body */}
      <div className="flex-1 flex flex-col p-5">
        {/* Quiet Unboxed Metadata Kicker (Zero-Pill Discipline) */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#57635B] mb-2">
          <span className="font-medium text-[#1E4D3B]">{resort.district}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="w-3 h-3" aria-hidden="true" />
            Up to {resort.maxGuests} guests
          </span>
          {resort.petFriendly && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#8C5A3C] font-medium">Pet Friendly</span>
            </>
          )}
        </div>

        {/* Title & Rating */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="font-display text-lg font-semibold leading-snug text-[#1C2520]">
            <button
              type="button"
              onClick={() => onSelect(resort.id)}
              className="text-left hover:text-[#1E4D3B] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] rounded"
            >
              {resort.name}
            </button>
          </h3>

          <div
            className="flex items-center gap-1 shrink-0 text-sm font-semibold text-[#1C2520] tabular-nums pt-0.5"
            aria-label={`Rated ${resort.rating} out of 5 from ${resort.reviewCount} reviews`}
          >
            <Star className="w-3.5 h-3.5 fill-[#8C5A3C] text-[#8C5A3C]" aria-hidden="true" />
            <span>{resort.rating.toFixed(1)}</span>
            <span className="text-xs font-normal text-[#57635B]">({resort.reviewCount})</span>
          </div>
        </div>

        {/* Concise Tagline */}
        <p className="text-sm text-[#57635B] leading-relaxed line-clamp-2 mb-3">
          {resort.tagline}
        </p>

        {/* Clean Unboxed Group & Highlight Metadata */}
        <p className="text-xs text-[#57635B] leading-relaxed mb-4">
          {quickHighlights.join(' · ')}
        </p>

        {/* Footer Price & Primary Action */}
        <div className="mt-auto pt-4 border-t border-[#ECEAE3] flex items-end justify-between gap-3">
          <div>
            <span className="block text-xs text-[#57635B]">Starting from</span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-semibold text-[#1C2520] tabular-nums">
                {formatINR(resort.startingPrice)}
              </span>
              <span className="text-xs text-[#57635B]">/ night</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelect(resort.id)}
            className="px-4 py-2 text-xs font-medium text-[#1E4D3B] bg-[#F2F4F0] hover:bg-[#1E4D3B] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B]"
          >
            View Resort
          </button>
        </div>
      </div>
    </article>
  );
}
