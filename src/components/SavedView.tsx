import React from 'react';
import { Calendar, CheckCircle2, Clock, Heart, XCircle } from 'lucide-react';
import type { Inquiry, Resort } from '../types/resort';
import { ResortCard } from './ResortCard';

interface SavedViewProps {
  savedResorts: Resort[];
  inquiries: Inquiry[];
  onSelectResort: (resortId: string) => void;
  onToggleSave: (resort: Resort) => void;
  onExplore: () => void;
}

function StatusLabel({ status }: { status: Inquiry['status'] }) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D3B]">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Confirmed
      </span>
    );
  }
  if (status === 'declined') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A33B2E]">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C5A3C]">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      Awaiting Host Reply
    </span>
  );
}

export function SavedView({
  savedResorts,
  inquiries,
  onSelectResort,
  onToggleSave,
  onExplore,
}: SavedViewProps) {
  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      {/* Saved Favorites Section */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DA] mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1C2520] tracking-tight">
              Saved Resorts
            </h1>
            <p className="text-sm text-[#57635B] mt-1">
              Shortlist properties for your family or friends group and compare tariffs before calling.
            </p>
          </div>
          <span className="text-sm font-medium text-[#57635B] tabular-nums">
            {savedResorts.length} {savedResorts.length === 1 ? 'stay' : 'stays'} shortlisted
          </span>
        </div>

        {savedResorts.length === 0 ? (
          <div className="bg-white border border-[#E4E2DA] rounded-xl p-12 text-center max-w-xl mx-auto">
            <Heart className="w-8 h-8 text-[#8C5A3C] mx-auto mb-3 opacity-80" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#1C2520]">
              Your shortlist is empty
            </h2>
            <p className="text-sm text-[#57635B] mt-2 mb-6 leading-relaxed">
              Tap the heart icon on any Kerala resort to keep track of your favorite options for your upcoming get-together.
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors cursor-pointer"
            >
              Explore Kerala Resorts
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
        <div className="pb-5 border-b border-[#E4E2DA] mb-6">
          <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
            Your Availability Inquiries
          </h2>
          <p className="text-sm text-[#57635B] mt-1">
            Track date availability requests sent directly to resort hosts.
          </p>
        </div>

        {inquiries.length === 0 ? (
          <div className="bg-white border border-[#E4E2DA] rounded-xl p-8 text-center">
            <Calendar className="w-6 h-6 text-[#57635B] mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm text-[#57635B]">
              You haven’t submitted any availability inquiries yet. Open any resort profile to check dates.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4E2DA] border border-[#E4E2DA] rounded-xl bg-white overflow-hidden">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <button
                      type="button"
                      onClick={() => onSelectResort(inq.resortId)}
                      className="font-semibold text-base text-[#1C2520] hover:text-[#1E4D3B] cursor-pointer text-left"
                    >
                      {inq.resortName}
                    </button>
                    <span aria-hidden="true" className="text-[#57635B]">·</span>
                    <StatusLabel status={inq.status} />
                  </div>
                  <p className="text-sm text-[#57635B] tabular-nums">
                    {inq.checkIn} to {inq.checkOut} · {inq.guests} guests ({inq.groupType}) · {inq.roomType}
                  </p>
                  {inq.message && (
                    <p className="text-xs text-[#57635B] italic">“{inq.message}”</p>
                  )}
                </div>

                <div className="text-xs text-[#57635B] tabular-nums shrink-0">
                  Requested by {inq.guestName} · {inq.guestPhone}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
