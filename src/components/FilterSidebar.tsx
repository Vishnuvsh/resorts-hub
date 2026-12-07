import React from 'react';
import { Minus, Plus, RotateCcw, Search, X } from 'lucide-react';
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

interface FilterSidebarProps {
  filters: FilterState;
  districtCounts: Record<string, number>;
  totalMatches: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onCloseMobile?: () => void;
}

const GUEST_PRESETS = [2, 6, 12, 20];

export function FilterSidebar({
  filters,
  districtCounts,
  totalMatches,
  onChange,
  onReset,
  onCloseMobile,
}: FilterSidebarProps) {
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
    const clamped = Math.max(1, Math.min(60, nextGuests));
    onChange({ ...filters, minGuests: clamped });
  };

  return (
    <aside
      aria-label="Resort filters"
      className="bg-white border border-[#E4E2DA] rounded-xl p-5 sm:p-6 flex flex-col gap-6"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#ECEAE3]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1C2520]">Filter Resorts</h2>
          <p className="text-xs text-[#57635B] tabular-nums mt-0.5">
            {totalMatches} {totalMatches === 1 ? 'property' : 'properties'} matched
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#8C5A3C] hover:text-[#1C2520] hover:bg-[#F2F4F0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset ({activeCount})
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close filters"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#1C2520] hover:bg-[#F2F4F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 1. Smart Keyword Search */}
      <div>
        <label
          htmlFor="sidebar-resort-search"
          className="block text-sm font-semibold text-[#1C2520] mb-2"
        >
          Keyword Search
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#57635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="sidebar-resort-search"
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
            placeholder="Wayanad, pool, campfire…"
            className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#FBFBF8] border border-[#DFDDD4] rounded-lg text-[#1C2520] placeholder:text-[#8A948D] focus:outline-none focus:border-[#1E4D3B] focus:ring-1 focus:ring-[#1E4D3B]"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, searchQuery: '' })}
              aria-label="Clear keyword search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#57635B] hover:text-[#1C2520] cursor-pointer p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Group Type / Category */}
      <div className="pt-5 border-t border-[#ECEAE3]">
        <span className="block text-sm font-semibold text-[#1C2520] mb-2.5">
          Group Category
        </span>
        <div className="grid grid-cols-1 gap-2">
          {GROUP_TYPES.map((groupType) => {
            const active = filters.groupTypes.includes(groupType);
            return (
              <button
                key={groupType}
                type="button"
                onClick={() => toggleGroupType(groupType)}
                aria-pressed={active}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer border whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] ${
                  active
                    ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                    : 'bg-[#FBFBF8] text-[#1C2520] border-[#E4E2DA] hover:bg-[#F2F4F0]'
                }`}
              >
                {groupType}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Kerala Districts */}
      <div className="pt-5 border-t border-[#ECEAE3]">
        <span className="block text-sm font-semibold text-[#1C2520] mb-2.5">
          Kerala District
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {KERALA_DISTRICTS.map((district) => {
            const active = filters.districts.includes(district);
            const count = districtCounts[district] || 0;
            return (
              <button
                key={district}
                type="button"
                onClick={() => toggleDistrict(district)}
                aria-pressed={active}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E4D3B] ${
                  active
                    ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                    : 'bg-[#FBFBF8] text-[#1C2520] border-[#E4E2DA] hover:bg-[#F2F4F0]'
                }`}
              >
                <span className="truncate">{district}</span>
                <span
                  className={`tabular-nums text-[11px] shrink-0 ${
                    active ? 'text-white/80' : 'text-[#57635B]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Price Range per Night */}
      <div className="pt-5 border-t border-[#ECEAE3]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <label htmlFor="max-price-range" className="text-sm font-semibold text-[#1C2520]">
            Nightly Budget
          </label>
          <span className="text-xs font-medium text-[#1E4D3B] tabular-nums">
            {formatINR(filters.minPrice)} – {formatINR(filters.maxPrice)}
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs text-[#57635B] mb-1">
              <label htmlFor="min-price-range">Min price</label>
              <span className="tabular-nums">{formatINR(filters.minPrice)}</span>
            </div>
            <input
              id="min-price-range"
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
            <div className="flex justify-between text-xs text-[#57635B] mb-1">
              <label htmlFor="max-price-range">Max price</label>
              <span className="tabular-nums">{formatINR(filters.maxPrice)}</span>
            </div>
            <input
              id="max-price-range"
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

      {/* 5. Guest Capacity */}
      <div className="pt-5 border-t border-[#ECEAE3]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-sm font-semibold text-[#1C2520]">Minimum Guests</span>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateGuests(filters.minGuests - 2)}
              aria-label="Decrease minimum guests"
              className="w-8 h-8 rounded-lg border border-[#E4E2DA] bg-[#FBFBF8] hover:bg-[#F2F4F0] flex items-center justify-center text-[#1C2520] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span
              data-testid="guest-capacity-value"
              className="w-10 text-center text-sm font-semibold text-[#1C2520] tabular-nums"
            >
              {filters.minGuests}+
            </span>
            <button
              type="button"
              onClick={() => updateGuests(filters.minGuests + 2)}
              aria-label="Increase minimum guests"
              className="w-8 h-8 rounded-lg border border-[#E4E2DA] bg-[#FBFBF8] hover:bg-[#F2F4F0] flex items-center justify-center text-[#1C2520] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {GUEST_PRESETS.map((count) => {
            const active = filters.minGuests === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => updateGuests(count)}
                className={`py-1.5 text-xs font-medium rounded-lg border transition-colors tabular-nums cursor-pointer ${
                  active
                    ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                    : 'bg-[#FBFBF8] text-[#57635B] border-[#E4E2DA] hover:text-[#1C2520]'
                }`}
              >
                {count}+
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Amenities & Activities Checkboxes */}
      <div className="pt-5 border-t border-[#ECEAE3]">
        <span className="block text-sm font-semibold text-[#1C2520] mb-2.5">
          Amenities & Activities
        </span>
        <div className="grid grid-cols-1 gap-2">
          {AMENITIES_LIST.slice(0, 11).map((amenity) => {
            const checked = filters.amenities.includes(amenity);
            const id = `amenity-${amenity.toLowerCase().replace(/\s+/g, '-')}`;
            return (
              <label
                key={amenity}
                htmlFor={id}
                className="flex items-center gap-2.5 text-sm text-[#1C2520] cursor-pointer select-none py-0.5 hover:text-[#1E4D3B]"
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleAmenity(amenity)}
                  className="w-4 h-4 rounded border-[#C8C5BC] text-[#1E4D3B] accent-[#1E4D3B] cursor-pointer"
                />
                <span>{amenity}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 7. Pet Friendly Option */}
      <div className="pt-5 border-t border-[#ECEAE3]">
        <label
          htmlFor="filter-pet-friendly"
          className="flex items-center justify-between gap-3 text-sm font-medium text-[#1C2520] cursor-pointer select-none"
        >
          <span>Pet-Friendly Resorts Only</span>
          <input
            id="filter-pet-friendly"
            type="checkbox"
            checked={filters.petFriendlyOnly}
            onChange={(e) => onChange({ ...filters, petFriendlyOnly: e.target.checked })}
            className="w-4 h-4 rounded border-[#C8C5BC] text-[#1E4D3B] accent-[#1E4D3B] cursor-pointer"
          />
        </label>
      </div>

      {onCloseMobile && (
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden w-full py-3 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors cursor-pointer"
        >
          Show {totalMatches} {totalMatches === 1 ? 'Resort' : 'Resorts'}
        </button>
      )}
    </aside>
  );
}
