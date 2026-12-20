import React from 'react';
import { ArrowRight, MapPin, Star, Users } from 'lucide-react';
import { RESORT_MEDIA } from '../data/keralaResorts';
import { KERALA_DISTRICTS, type KeralaDistrict, type Resort } from '../types/resort';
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
  span?: boolean;
}[] = [
  {
    district: 'Wayanad',
    subtitle: 'Rainforest Canopies & Spice Estates',
    vibe: 'Mist-shrouded timber villas, forest streams, and campfire estates ideal for multi-family trips and friend reunions.',
    image: RESORT_MEDIA.wayanad,
    span: true,
  },
  {
    district: 'Munnar',
    subtitle: 'High-Altitude Tea Plantations',
    vibe: 'Crisp mountain mornings overlooking emerald tea slopes, quiet verandahs, and sunrise jeep trails.',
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
    span: true,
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
  const unfeaturedDistricts = KERALA_DISTRICTS.filter(
    (d) => !DISTRICT_SPOTLIGHTS.some((s) => s.district === d)
  );

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF3EE] text-[#0F3D2E] text-xs font-semibold mb-3">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          Explore by Geography
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#15211B] tracking-tight text-balance leading-[1.1]">
          Choose the Kerala mood you want to wake up to.
        </h1>
        <p className="mt-4 text-base text-[#4E5D55] leading-relaxed">
          From cool highland spice estates to palm-lined backwaters and breezy Malabar beaches—tap any district to jump straight into matching stays.
        </p>
      </div>

      {/* Editorial Bento Photo Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {DISTRICT_SPOTLIGHTS.map((item) => {
          const districtResorts = resorts.filter((r) => r.district === item.district);
          const minPrice =
            districtResorts.length > 0
              ? Math.min(...districtResorts.map((r) => r.startingPrice))
              : null;
          const maxCapacity =
            districtResorts.length > 0
              ? Math.max(...districtResorts.map((r) => r.maxGuests))
              : null;
          const rated = districtResorts.filter((r) => r.reviewCount > 0);
          const avgRating =
            rated.length > 0
              ? rated.reduce((sum, r) => sum + r.rating, 0) / rated.length
              : null;

          return (
            <button
              key={item.district}
              type="button"
              onClick={() => onSelectDistrict(item.district)}
              className={`group relative rounded-3xl overflow-hidden text-left shadow-luxury-sm hover:shadow-luxury-lg transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                item.span
                  ? 'lg:col-span-2 aspect-[16/10] lg:aspect-[16/9]'
                  : 'aspect-[4/3] lg:aspect-auto lg:min-h-[340px]'
              }`}
            >
              <ResortImage
                src={item.image}
                alt={`${item.district} — ${item.subtitle}`}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A251B]/92 via-[#0A251B]/38 to-transparent" />

              {/* Top Stats Row */}
              <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-semibold text-[#15211B] tabular-nums shadow-sm">
                  {districtResorts.length} {districtResorts.length === 1 ? 'stay' : 'stays'}
                </span>
                {avgRating !== null && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A251B]/65 backdrop-blur-sm text-xs font-semibold text-white tabular-nums">
                    <Star className="w-3 h-3 fill-[#E8C88A] text-[#E8C88A]" aria-hidden="true" />
                    {avgRating.toFixed(1)}
                  </span>
                )}
              </div>

              {/* Bottom Editorial Overlay */}
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-white">
                <p className="text-xs font-semibold text-[#E8C88A] tracking-wide mb-1">
                  {item.subtitle}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                  {item.district}
                </h2>
                <p className="text-sm text-white/82 mt-2 line-clamp-2 max-w-[52ch] leading-relaxed">
                  {item.vibe}
                </p>

                <div className="mt-4 pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-white/90 tabular-nums">
                    {minPrice !== null && (
                      <span>From <strong className="text-white">{formatINR(minPrice)}</strong> / night</span>
                    )}
                    {maxCapacity !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#E8C88A]" aria-hidden="true" />
                        Groups up to {maxCapacity}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white group-hover:text-[#E8C88A] transition-colors">
                    Explore {item.district}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Other Kerala Districts Quick Directory */}
      <div className="rounded-3xl bg-white border border-[#E4DFD3] p-6 sm:p-8 shadow-luxury-sm">
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#15211B] mb-1">
          More Kerala Destinations
        </h2>
        <p className="text-sm text-[#4E5D55] mb-5">
          Check live listings in these districts too—property owners can add stays anytime via Owner Portal.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {unfeaturedDistricts.map((district) => {
            const count = resorts.filter((r) => r.district === district).length;
            return (
              <button
                key={district}
                type="button"
                onClick={() => onSelectDistrict(district)}
                className="flex items-center justify-between gap-2 p-4 rounded-2xl bg-[#F9F7F2] hover:bg-[#EAF3EE] border border-[#E4DFD3] hover:border-[#0F3D2E] text-left transition-all group cursor-pointer"
              >
                <div>
                  <span className="block font-semibold text-sm text-[#15211B] group-hover:text-[#0F3D2E]">
                    {district}
                  </span>
                  <span className="block text-xs text-[#4E5D55] tabular-nums mt-0.5">
                    {count > 0 ? `${count} ${count === 1 ? 'stay' : 'stays'}` : 'Browse'}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#718077] group-hover:text-[#0F3D2E] group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
