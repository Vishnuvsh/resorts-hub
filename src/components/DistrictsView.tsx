import React from 'react';
import { ArrowRight } from 'lucide-react';
import { RESORT_MEDIA } from '../data/keralaResorts';
import type { KeralaDistrict, Resort } from '../types/resort';
import { formatINR } from '../utils/resortFilters';
import { ResortImage } from './ResortImage';

interface DistrictsViewProps {
  resorts: Resort[];
  onSelectDistrict: (district: KeralaDistrict) => void;
}

const DISTRICT_SPOTLIGHTS: {
  district: KeralaDistrict;
  subtitle: string;
  vibe: string;
  image: string;
}[] = [
  {
    district: 'Wayanad',
    subtitle: 'Rainforest Canopies & Spice Estates',
    vibe: 'Mist-shrouded timber villas, forest streams, and campfire estates ideal for multi-family trips and friend reunions.',
    image: RESORT_MEDIA.wayanad,
  },
  {
    district: 'Munnar',
    subtitle: 'High-Altitude Tea Plantations',
    vibe: 'Crisp mountain mornings overlooking undulating emerald tea slopes, quiet verandahs, and sunrise jeep trails.',
    image: RESORT_MEDIA.munnar,
  },
  {
    district: 'Idukki',
    subtitle: 'Vagamon Ridges & Cliff Retreats',
    vibe: 'Dramatic Western Ghats panoramas, infinity pools, and spacious compounds built for friends and corporate offsites.',
    image: RESORT_MEDIA.idukki,
  },
  {
    district: 'Alleppey',
    subtitle: 'Vembanad Backwaters & Heritage Villas',
    vibe: 'Restored terracotta Nalukettu courtyards beside palm-lined canals with private canoes and sunset dining.',
    image: RESORT_MEDIA.alleppey,
  },
  {
    district: 'Kozhikode',
    subtitle: 'Malabar Coast & Laterite Sanctuaries',
    vibe: 'Sea-breeze colonnades, uncrowded beaches, and celebrated Malabar kitchens just steps from the Arabian Sea.',
    image: RESORT_MEDIA.kozhikode,
  },
  {
    district: 'Kumarakom',
    subtitle: 'Lakefront Ayurveda & Birdsong',
    vibe: 'Serene east-shore lagoons, traditional wellness rituals, and tranquil family residences along Vembanad Lake.',
    image: RESORT_MEDIA.hero,
  },
];

export function DistrictsView({ resorts, onSelectDistrict }: DistrictsViewProps) {
  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold text-[#1E4D3B] mb-2">Explore by Geography</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C2520] tracking-tight text-balance">
          Discover Kerala’s Distinct Retreat Regions
        </h1>
        <p className="mt-3 text-base text-[#57635B] leading-relaxed">
          From cool highland spice estates to calm backwater lagoons and coastal Malabar courtyards, choose a district to filter verified stays immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {DISTRICT_SPOTLIGHTS.map((item) => {
          const districtResorts = resorts.filter((r) => r.district === item.district);
          const minPrice =
            districtResorts.length > 0
              ? Math.min(...districtResorts.map((r) => r.startingPrice))
              : null;

          return (
            <article
              key={item.district}
              className="group bg-white border border-[#E4E2DA] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(28,37,32,0.14)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2F4F0]">
                <ResortImage
                  src={item.image}
                  alt={`${item.district} — ${item.subtitle}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-[#57635B] mb-2 tabular-nums">
                  <span className="font-medium text-[#1E4D3B]">
                    {districtResorts.length}{' '}
                    {districtResorts.length === 1 ? 'resort' : 'resorts'}
                  </span>
                  {minPrice !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>From {formatINR(minPrice)}/night</span>
                    </>
                  )}
                </div>

                <h2 className="font-display text-xl font-semibold text-[#1C2520]">
                  {item.district}
                </h2>
                <p className="text-xs font-medium text-[#8C5A3C] mt-0.5 mb-2.5">
                  {item.subtitle}
                </p>
                <p className="text-sm text-[#57635B] leading-relaxed mb-5">
                  {item.vibe}
                </p>

                <button
                  type="button"
                  onClick={() => onSelectDistrict(item.district)}
                  className="mt-auto inline-flex items-center gap-2 text-sm font-medium text-[#1E4D3B] hover:text-[#163B2D] cursor-pointer"
                >
                  Browse {item.district} Stays
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
