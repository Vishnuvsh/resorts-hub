import React from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  MessageCircle,
  Minus,
  Scale,
  Star,
  XCircle,
} from 'lucide-react';
import type { Inquiry, Resort } from '../types/resort';
import { formatINR, sanitizeWhatsAppUrl } from '../utils/resortFilters';
import { ResortCard } from './ResortCard';
import { ResortImage } from './ResortImage';

interface SavedViewProps {
  savedResorts: Resort[];
  onRecoverShortlist?: () => void;
  inquiries: Inquiry[];
  onSelectResort: (resortId: string) => void;
  onToggleSave: (resort: Resort) => void;
  onExplore: () => void;
}

const COMPARE_AMENITIES = [
  'Swimming Pool',
  'Campfire',
  'Boating',
  'Trekking',
  'BBQ',
  'Spa',
  'Kids Play Area',
  'WiFi',
] as const;

function StatusBadge({ status, synced }: { status: Inquiry['status']; synced?: boolean }) {
  if (!synced) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2EFE7] text-[#4E5D55] text-xs font-semibold">
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        Device Draft
      </span>
    );
  }
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-xs font-semibold">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Confirmed
      </span>
    );
  }
  if (status === 'declined') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FDF2F2] text-[#A33B2E] text-xs font-semibold">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FBF1EB] text-[#B85D32] text-xs font-semibold">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      Awaiting Reply
    </span>
  );
}

export function SavedView({
  savedResorts,
  onRecoverShortlist,
  inquiries,
  onSelectResort,
  onToggleSave,
  onExplore,
}: SavedViewProps) {
  const lowestPrice = savedResorts.length > 0 ? Math.min(...savedResorts.map((r) => r.startingPrice)) : null;
  const highestCapacity = savedResorts.length > 0 ? Math.max(...savedResorts.map((r) => r.maxGuests)) : null;
  const highestRating = savedResorts.length > 0 ? Math.max(...savedResorts.map((r) => r.reviewCount > 0 ? r.rating : 0)) : null;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      {/* Header */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD3] mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBF1EB] text-[#B85D32] text-xs font-semibold mb-3">
              <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Your Shortlist &amp; Planner
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#15211B] tracking-tight">
              Saved Resorts &amp; Compare
            </h1>
            <p className="text-sm sm:text-base text-[#4E5D55] mt-1.5">
              Compare prices, group capacity, and amenities side by side before messaging hosts.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#E4DFD3] text-sm font-semibold text-[#15211B] tabular-nums shadow-luxury-sm">
              {savedResorts.length} {savedResorts.length === 1 ? 'stay' : 'stays'} saved
            </span>
          </div>
        </div>

        {onRecoverShortlist && (
          <div className="mb-6 rounded-2xl bg-[#EAF3EE] border border-[#BFD9CA] p-4 sm:p-5 text-sm flex flex-wrap items-center justify-between gap-3">
            <span className="text-[#15211B]">
              This browser has an older shortlist saved across accounts.
            </span>
            <button
              type="button"
              onClick={onRecoverShortlist}
              className="px-4 py-2 rounded-full bg-[#0F3D2E] text-white text-xs font-semibold hover:bg-[#0A2A20] cursor-pointer"
            >
              Import into guest shortlist
            </button>
          </div>
        )}

        {/* Side-by-Side Comparison Matrix — Highlighted & Open by Default! */}
        {savedResorts.length >= 2 && (
          <div className="mb-10 rounded-3xl bg-white border border-[#E4DFD3] shadow-luxury-md overflow-hidden">
            <div className="px-6 py-5 bg-[#F2EFE7]/70 border-b border-[#E4DFD3] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#0F3D2E] text-[#E8C88A] flex items-center justify-center shrink-0">
                  <Scale className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#15211B]">
                    Side-by-Side Comparison
                  </h2>
                  <p className="text-xs text-[#4E5D55]">
                    Best price, largest capacity, and top rating are highlighted automatically
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[640px]">
                <caption className="sr-only">Nightly rates, capacity and amenities for your shortlist</caption>
                <thead>
                  <tr className="border-b border-[#E4DFD3]">
                    <th scope="col" className="p-4 pl-6 text-xs font-bold uppercase tracking-wider text-[#4E5D55] w-[180px] sticky left-0 bg-white z-10">
                      Feature
                    </th>
                    {savedResorts.map((stay) => (
                      <th key={stay.id} scope="col" className="p-4 min-w-[190px] align-top">
                        <button
                          type="button"
                          onClick={() => onSelectResort(stay.id)}
                          className="group text-left w-full cursor-pointer"
                        >
                          <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#F2EFE7] mb-2.5">
                            <ResortImage
                              src={stay.images[0] || ''}
                              alt={stay.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <span className="block font-display text-base font-semibold text-[#15211B] group-hover:text-[#0F3D2E] leading-snug">
                            {stay.name}
                          </span>
                          <span className="block text-xs font-normal text-[#4E5D55] mt-0.5">
                            {stay.district}
                          </span>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE7DC]">
                  <tr>
                    <th scope="row" className="p-4 pl-6 font-semibold text-[#15211B] sticky left-0 bg-white z-10">
                      Nightly rate
                    </th>
                    {savedResorts.map((stay) => {
                      const isBest = stay.startingPrice === lowestPrice;
                      return (
                        <td key={stay.id} className="p-4 tabular-nums">
                          <span className={`font-bold text-base ${isBest ? 'text-[#0F3D2E]' : 'text-[#15211B]'}`}>
                            {formatINR(stay.startingPrice)}
                          </span>
                          <span className="text-xs text-[#4E5D55]"> / night</span>
                          {isBest && (
                            <div className="mt-1">
                              <span className="inline-flex w-fit px-2 py-0.5 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-[10px] font-bold">
                                Best value
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 pl-6 font-semibold text-[#15211B] sticky left-0 bg-white z-10">
                      Max guests
                    </th>
                    {savedResorts.map((stay) => {
                      const isBest = stay.maxGuests === highestCapacity;
                      return (
                        <td key={stay.id} className="p-4 tabular-nums">
                          <span className={`font-semibold ${isBest ? 'text-[#0F3D2E]' : 'text-[#15211B]'}`}>
                            Up to {stay.maxGuests}
                          </span>
                          {isBest && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-[10px] font-bold">
                              Largest
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 pl-6 font-semibold text-[#15211B] sticky left-0 bg-white z-10">
                      Rating
                    </th>
                    {savedResorts.map((stay) => {
                      const isBest = highestRating !== null && highestRating > 0 && stay.reviewCount > 0 && stay.rating === highestRating;
                      return (
                        <td key={stay.id} className="p-4 tabular-nums">
                          {stay.reviewCount > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#15211B]">
                              <Star className="w-3.5 h-3.5 fill-[#C9922A] text-[#C9922A]" aria-hidden="true" />
                              {stay.rating.toFixed(1)}
                              <span className="text-xs font-normal text-[#4E5D55]">({stay.reviewCount})</span>
                              {isBest && (
                                <span className="ml-1 px-2 py-0.5 rounded-full bg-[#FBF1EB] text-[#B85D32] text-[10px] font-bold">
                                  Top
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-xs text-[#4E5D55]">New listing</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 pl-6 font-semibold text-[#15211B] sticky left-0 bg-white z-10">
                      Pet friendly
                    </th>
                    {savedResorts.map((stay) => (
                      <td key={stay.id} className="p-4">
                        {stay.petFriendly ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85D32]">
                            <Check className="w-4 h-4" aria-hidden="true" />
                            Welcome
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-[#718077]">
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            No
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {COMPARE_AMENITIES.map((amenity) => (
                    <tr key={amenity}>
                      <th scope="row" className="p-3.5 pl-6 font-medium text-[#4E5D55] sticky left-0 bg-white z-10">
                        {amenity}
                      </th>
                      {savedResorts.map((stay) => {
                        const has = stay.amenities.some((a) => a.toLowerCase().includes(amenity.toLowerCase()));
                        return (
                          <td key={stay.id} className="p-3.5">
                            {has ? (
                              <span className="inline-flex w-6 h-6 rounded-full bg-[#EAF3EE] text-[#0F3D2E] items-center justify-center">
                                <Check className="w-3.5 h-3.5" aria-label="Included" />
                              </span>
                            ) : (
                              <span className="inline-flex w-6 h-6 rounded-full bg-[#F2EFE7] text-[#9AA59F] items-center justify-center">
                                <Minus className="w-3.5 h-3.5" aria-label="Not listed" />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr className="bg-[#F9F7F2]/60">
                    <th scope="row" className="p-4 pl-6 text-xs font-semibold text-[#4E5D55] sticky left-0 bg-[#F9F7F2] z-10">
                      Quick action
                    </th>
                    {savedResorts.map((stay) => (
                      <td key={stay.id} className="p-4">
                        <div className="flex items-center gap-2">
                          <a
                            href={sanitizeWhatsAppUrl(stay.whatsappNumber, stay.name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${stay.name}`}
                            className="w-9 h-9 rounded-full bg-[#EAF5EE] hover:bg-[#187942] text-[#187942] hover:text-white flex items-center justify-center border border-[#C6E3D1] transition-colors shrink-0"
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onSelectResort(stay.id)}
                            className="px-3.5 py-2 rounded-full bg-[#0F3D2E] hover:bg-[#0A2A20] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            View Stay
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Helpful Prompt When 1 Stay is Saved */}
        {savedResorts.length === 1 && (
          <div className="mb-8 rounded-2xl bg-[#F2EFE7] border border-[#E4DFD3] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-[#15211B]">
              <Scale className="w-5 h-5 text-[#0F3D2E] shrink-0" aria-hidden="true" />
              <span>Save <strong>1 more resort</strong> to unlock the automatic side-by-side comparison table.</span>
            </div>
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D2E] hover:underline cursor-pointer"
            >
              Browse more stays
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {savedResorts.length === 0 ? (
          <div className="bg-white border border-[#E4DFD3] rounded-3xl p-12 text-center max-w-xl mx-auto shadow-luxury-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#FBF1EB] text-[#B85D32] flex items-center justify-center mx-auto mb-4">
              <Heart className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#15211B]">
              Your shortlist is empty
            </h2>
            <p className="text-sm text-[#4E5D55] mt-2 mb-6 leading-relaxed">
              Tap the heart icon on any resort to save it here. Save 2 or more to compare prices, capacity, and amenities side by side.
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] rounded-full transition-colors cursor-pointer shadow-luxury-sm"
            >
              Explore Kerala Resorts
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedResorts.map((resort) => (
              <ResortCard
                key={resort.id}
                resort={resort}
                isSaved={true}
                onSelect={onSelectResort}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
      </section>

      {/* Sent Inquiries Section */}
      <section>
        <div className="pb-5 border-b border-[#E4DFD3] mb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15211B]">
            Your Availability Inquiries
          </h2>
          <p className="text-sm text-[#4E5D55] mt-1">
            Review your saved device drafts and track host replies for online inquiries.
          </p>
        </div>

        {inquiries.length === 0 ? (
          <div className="bg-white border border-[#E4DFD3] rounded-3xl p-10 text-center shadow-luxury-sm">
            <Calendar className="w-7 h-7 text-[#718077] mx-auto mb-2.5" aria-hidden="true" />
            <p className="text-sm text-[#4E5D55]">
              No inquiries yet. Open any resort page to estimate room costs and check dates.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-5 sm:p-6 rounded-2xl border border-[#E4DFD3] bg-white shadow-luxury-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectResort(inq.resortId)}
                      className="font-display text-lg font-semibold text-[#15211B] hover:text-[#0F3D2E] cursor-pointer text-left"
                    >
                      {inq.resortName}
                    </button>
                    <StatusBadge status={inq.status} synced={inq.syncedToFirestore} />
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

                <div className="flex flex-col md:items-end gap-2 shrink-0">
                  <span className="text-xs text-[#4E5D55] tabular-nums">
                    {inq.guestName} · {inq.guestPhone}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectResort(inq.resortId)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] hover:underline"
                  >
                    Open resort
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
