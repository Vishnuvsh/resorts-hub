import React, { useId } from 'react';
import { Check, Minus, PawPrint, Plus, RotateCcw, Search, X } from 'lucide-react';
import {
  AMENITIES_LIST,
  GROUP_TYPES,
  KERALA_DISTRICTS,
  type FilterState,
  type GroupType,
  type KeralaDistrict,
} from '../types/resort';
import {
  PRICE_BOUNDS,
  countActiveFilters,
  formatINR,
} from '../utils/resortFilters';
import { AmenityIcon, GroupIcon, shortGroupLabel } from './AmenityIcon';

interface FilterSidebarProps {
  filters: FilterState;
  districtCounts: Record<string, number>;
  totalMatches: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onCloseMobile?: () => void;
}

const GUEST_PRESETS = [2, 6, 12, 20, 30];

const BUDGET_PRESETS: { label: string; min: number; max: number }[] = [
  { label: 'Any budget', min: PRICE_BOUNDS.min, max: PRICE_BOUNDS.max },
  { label: 'Under ₹5,000', min: PRICE_BOUNDS.min, max: 5000 },
  { label: '₹5,000 – ₹8,000', min: 5000, max: 8000 },
  { label: '₹8,000+', min: 8000, max: PRICE_BOUNDS.max },
];

export function FilterSidebar({
  filters,
  districtCounts,
  totalMatches,
  onChange,
  onReset,
  onCloseMobile,
}: FilterSidebarProps) {
  const prefix = useId();
  const activeCount = countActiveFilters(filters);

  const toggleDistrict = (district: KeralaDistrict) => {
    const exists = filters.districts.includes(district);
    onChange({
      ...filters,
      districts: exists
        ? filters.districts.filter((d) => d !== district)
        : [...filters.districts, district],
    });
  };

  const toggleGroupType = (groupType: GroupType) => {
    const exists = filters.groupTypes.includes(groupType);
    onChange({
      ...filters,
      groupTypes: exists
        ? filters.groupTypes.filter((g) => g !== groupType)
        : [...filters.groupTypes, groupType],
    });
  };

  const toggleAmenity = (amenity: string) => {
    const exists = filters.amenities.includes(amenity);
    onChange({
      ...filters,
      amenities: exists
        ? filters.amenities.filter((a) => a !== amenity)
        : [...filters.amenities, amenity],
    });
  };

  const updateGuests = (nextGuests: number) => {
    const clamped = Math.max(1, Math.min(200, nextGuests));
    onChange({ ...filters, minGuests: clamped });
  };

  return (
    <aside
      aria-label="Resort filters"
      className="bg-white flex flex-col h-full"
    >
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm flex items-center justify-between gap-3 px-6 py-4 border-b border-[#E4DFD3]">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#15211B]">All Filters</h2>
          <p className="text-xs text-[#4E5D55] tabular-nums mt-0.5">
            {totalMatches} {totalMatches === 1 ? 'stay' : 'stays'} match your selection
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B85D32] hover:bg-[#FBF1EB] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Clear ({activeCount})
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close filters"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#15211B] bg-[#F2EFE7] hover:bg-[#E4DFD3] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Filter Sections */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">
        {/* 1. Keyword Search */}
        <div>
          <label
            htmlFor={prefix + '-sidebar-resort-search'}
            className="block text-sm font-semibold text-[#15211B] mb-2"
          >
            Search by keyword
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#718077] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={prefix + '-sidebar-resort-search'}
              type="text"
              value={filters.searchQuery}
              onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
              placeholder="District, resort name, activity…"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F9F7F2] border border-[#E4DFD3] rounded-xl text-[#15211B] placeholder:text-[#718077] focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15"
            />
            {filters.searchQuery && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, searchQuery: '' })}
                aria-label="Clear keyword search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#718077] hover:text-[#15211B] cursor-pointer p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 2. Who is traveling? */}
        <div className="pt-6 border-t border-[#ECE7DC]">
          <span className="block text-sm font-semibold text-[#15211B] mb-3">
            Who is travelling?
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {GROUP_TYPES.map((groupType) => {
              const active = filters.groupTypes.includes(groupType);
              return (
                <button
                  key={groupType}
                  type="button"
                  onClick={() => toggleGroupType(groupType)}
                  aria-pressed={active}
                  className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                    active
                      ? 'bg-[#0F3D2E] text-white border-[#0F3D2E] shadow-luxury-sm'
                      : 'bg-[#F9F7F2] text-[#15211B] border-[#E4DFD3] hover:border-[#CFC8B8] hover:bg-[#F2EFE7]'
                  }`}
                >
                  <GroupIcon
                    groupType={groupType}
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#E8C88A]' : 'text-[#0F3D2E]'}`}
                  />
                  <span className="truncate">{shortGroupLabel(groupType)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Kerala District */}
        <div className="pt-6 border-t border-[#ECE7DC]">
          <span className="block text-sm font-semibold text-[#15211B] mb-3">
            Kerala District
          </span>
          <div className="flex flex-wrap gap-2">
            {KERALA_DISTRICTS.map((district) => {
              const active = filters.districts.includes(district);
              const count = districtCounts[district] || 0;
              return (
                <button
                  key={district}
                  type="button"
                  onClick={() => toggleDistrict(district)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium transition-all cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F3D2E] ${
                    active
                      ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                      : 'bg-[#F9F7F2] text-[#15211B] border-[#E4DFD3] hover:border-[#0F3D2E]/40 hover:bg-[#F2EFE7]'
                  } ${count === 0 && !active ? 'opacity-55' : ''}`}
                >
                  <span>{district}</span>
                  <span
                    className={`tabular-nums text-[10px] px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-[#E4DFD3]/70 text-[#4E5D55]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Nightly Budget */}
        <div className="pt-6 border-t border-[#ECE7DC] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={prefix + '-max-price-range'} className="text-sm font-semibold text-[#15211B]">
              Nightly Budget
            </label>
            <span className="text-xs font-semibold text-[#0F3D2E] bg-[#EAF3EE] px-2.5 py-1 rounded-full tabular-nums">
              {formatINR(filters.minPrice)} – {filters.maxPrice >= PRICE_BOUNDS.max ? '₹2.5L+' : formatINR(filters.maxPrice)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {BUDGET_PRESETS.map((preset) => {
              const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange({ ...filters, minPrice: preset.min, maxPrice: preset.max })}
                  className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors tabular-nums cursor-pointer ${
                    active
                      ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                      : 'bg-[#F9F7F2] text-[#15211B] border-[#E4DFD3] hover:bg-[#F2EFE7]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs text-[#4E5D55] mb-1.5">
                <label htmlFor={prefix + '-min-price-range'}>Minimum</label>
                <span className="tabular-nums font-medium text-[#15211B]">{formatINR(filters.minPrice)}</span>
              </div>
              <input
                id={prefix + '-min-price-range'}
                type="range"
                min={PRICE_BOUNDS.min}
                max={PRICE_BOUNDS.max - PRICE_BOUNDS.step}
                step={PRICE_BOUNDS.step}
                value={filters.minPrice}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({
                    ...filters,
                    minPrice: Math.min(val, filters.maxPrice - PRICE_BOUNDS.step),
                  });
                }}
                className="w-full kerala-range cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#4E5D55] mb-1.5">
                <label htmlFor={prefix + '-max-price-range'}>Maximum</label>
                <span className="tabular-nums font-medium text-[#15211B]">{formatINR(filters.maxPrice)}</span>
              </div>
              <input
                id={prefix + '-max-price-range'}
                type="range"
                min={PRICE_BOUNDS.min + PRICE_BOUNDS.step}
                max={PRICE_BOUNDS.max}
                step={PRICE_BOUNDS.step}
                value={filters.maxPrice}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({
                    ...filters,
                    maxPrice: Math.max(val, filters.minPrice + PRICE_BOUNDS.step),
                  });
                }}
                className="w-full kerala-range cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* 5. Group Size / Minimum Guests */}
        <div className="pt-6 border-t border-[#ECE7DC]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <span className="block text-sm font-semibold text-[#15211B]">Minimum Guests</span>
              <span className="text-xs text-[#718077]">Shows stays that fit your whole group</span>
            </div>
            <div className="inline-flex items-center gap-2 bg-[#F9F7F2] border border-[#E4DFD3] rounded-full p-1">
              <button
                type="button"
                onClick={() => updateGuests(filters.minGuests - 2)}
                aria-label="Decrease minimum guests"
                className="w-7 h-7 rounded-full bg-white hover:bg-[#EAF3EE] border border-[#E4DFD3] flex items-center justify-center text-[#15211B] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="guest-capacity-value"
                className="min-w-[34px] text-center text-sm font-bold text-[#15211B] tabular-nums"
              >
                {filters.minGuests}+
              </span>
              <button
                type="button"
                onClick={() => updateGuests(filters.minGuests + 2)}
                aria-label="Increase minimum guests"
                className="w-7 h-7 rounded-full bg-white hover:bg-[#EAF3EE] border border-[#E4DFD3] flex items-center justify-center text-[#15211B] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {GUEST_PRESETS.map((count) => {
              const active = filters.minGuests === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => updateGuests(count)}
                  className={`py-2 text-xs font-semibold rounded-xl border transition-colors tabular-nums cursor-pointer ${
                    active
                      ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                      : 'bg-[#F9F7F2] text-[#4E5D55] border-[#E4DFD3] hover:text-[#15211B]'
                  }`}
                >
                  {count}+
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Amenities & Experiences */}
        <div className="pt-6 border-t border-[#ECE7DC]">
          <span className="block text-sm font-semibold text-[#15211B] mb-1">
            Must-have Amenities
          </span>
          <p className="text-xs text-[#718077] mb-3">
            Resorts must include every option you pick
          </p>
          <div className="grid grid-cols-2 gap-2">
            {AMENITIES_LIST.map((amenity) => {
              const checked = filters.amenities.includes(amenity);
              return (
                <button
                  key={amenity}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleAmenity(amenity)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs border text-left transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                    checked
                      ? 'bg-[#0F3D2E] text-white border-[#0F3D2E] font-semibold shadow-[0_6px_14px_-6px_rgba(15,61,46,0.5)] animate-chip-pop'
                      : 'bg-[#F9F7F2] text-[#15211B] border-[#E4DFD3] font-medium hover:bg-[#F2EFE7] hover:border-[#CFC8B8]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <AmenityIcon
                      name={amenity}
                      className={`w-3.5 h-3.5 shrink-0 ${checked ? 'text-[#E8C88A]' : 'text-[#5A6B61]'}`}
                    />
                    <span className="truncate">{amenity}</span>
                  </span>
                  {checked && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white/20 text-white shrink-0" aria-hidden="true">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 7. Pet Friendly Toggle */}
        <div className="pt-6 border-t border-[#ECE7DC]">
          <label
            htmlFor={prefix + '-filter-pet-friendly'}
            className={`flex items-center justify-between gap-3 p-4 rounded-xl border cursor-pointer select-none transition-colors ${
              filters.petFriendlyOnly
                ? 'bg-[#FBF1EB] border-[#B85D32]'
                : 'bg-[#F9F7F2] border-[#E4DFD3] hover:bg-[#F2EFE7]'
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  filters.petFriendlyOnly ? 'bg-[#B85D32] text-white' : 'bg-white text-[#B85D32] border border-[#E4DFD3]'
                }`}
              >
                <PawPrint className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-sm font-semibold text-[#15211B]">Pet-friendly only</span>
                <span className="block text-xs text-[#4E5D55]">Show resorts that welcome pets</span>
              </div>
            </div>
            <input
              id={prefix + '-filter-pet-friendly'}
              type="checkbox"
              checked={filters.petFriendlyOnly}
              onChange={(e) => onChange({ ...filters, petFriendlyOnly: e.target.checked })}
              className="w-5 h-5 rounded accent-[#B85D32] cursor-pointer shrink-0"
            />
          </label>
        </div>
      </div>

      {/* Sticky Footer CTA */}
      <div className="sticky bottom-0 z-10 bg-white border-t border-[#E4DFD3] px-6 py-4 flex items-center gap-3">
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="px-4 py-3 text-sm font-medium text-[#4E5D55] hover:text-[#15211B] rounded-xl border border-[#E4DFD3] hover:bg-[#F2EFE7] transition-colors whitespace-nowrap cursor-pointer"
          >
            Reset
          </button>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex-1 py-3 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-xl transition-colors cursor-pointer shadow-luxury-sm"
        >
          Show {totalMatches} {totalMatches === 1 ? 'Resort' : 'Resorts'}
        </button>
      </div>
    </aside>
  );
}
