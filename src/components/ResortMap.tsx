import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { Coordinates } from '../types/resort';

interface ResortMapProps {
  resortName: string;
  locationLabel: string;
  coordinates: Coordinates;
  interactivePicker?: boolean;
  onPickCoordinates?: (coords: Coordinates) => void;
  heightClassName?: string;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

function ResortMarkerWithInfo({
  resortName,
  locationLabel,
  coordinates,
  interactivePicker,
}: {
  resortName: string;
  locationLabel: string;
  coordinates: Coordinates;
  interactivePicker?: boolean;
}) {
  const [infoOpen, setInfoOpen] = useState(!interactivePicker);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const googleMapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${coordinates.lat},${coordinates.lng}`;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={coordinates}
        title={resortName}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#0F3D2E" borderColor="#0A2A20" glyphColor="#F9F7F2" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && !interactivePicker && (
        <InfoWindow
          anchor={marker}
          maxWidth={240}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#15211B]">
            <p className="font-semibold text-sm leading-snug">{resortName}</p>
            <p className="text-xs text-[#4E5D55] mt-0.5">{locationLabel}</p>
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#0F3D2E] hover:underline"
            >
              Open in Google Maps
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function ResortMap({
  resortName,
  locationLabel,
  coordinates,
  interactivePicker = false,
  onPickCoordinates,
  heightClassName = 'h-[340px]',
}: ResortMapProps) {
  const [failed, setFailed] = useState(false);
  const handleMapClick = (event: MapMouseEvent) => {
    if (!interactivePicker || !onPickCoordinates) return;
    const latLng = event.detail.latLng;
    if (!latLng) return;
    onPickCoordinates({
      lat: Number(latLng.lat.toFixed(4)),
      lng: Number(latLng.lng.toFixed(4)),
    });
  };

  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${coordinates.lat},${coordinates.lng}`;

  if (!MAPS_API_KEY || failed) {
    return (
      <div
        className={`${heightClassName} w-full rounded-2xl border border-[#E4DFD3] bg-gradient-to-br from-[#EAF3EE] via-[#F2EFE7] to-[#E8EFE9] flex flex-col items-center justify-center p-6 text-center shadow-luxury-sm`}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#0F3D2E] text-[#E8C88A] flex items-center justify-center mb-3 shadow-luxury-sm">
          <MapPin className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="font-display text-lg font-semibold text-[#15211B]">{resortName}</p>
        <p className="text-xs sm:text-sm text-[#4E5D55] mt-1 tabular-nums">
          {locationLabel} · {coordinates.lat.toFixed(4)}° N, {coordinates.lng.toFixed(4)}° E
        </p>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F3D2E] hover:bg-[#0A2A20] text-white text-xs sm:text-sm font-semibold transition-colors shadow-luxury-sm"
        >
          <Navigation className="w-4 h-4" aria-hidden="true" />
          Open Google Maps Directions
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div
        className={`${heightClassName} w-full rounded-2xl overflow-hidden border border-[#E4DFD3] bg-[#F2EFE7] shadow-luxury-sm`}
      >
        <APIProvider apiKey={MAPS_API_KEY} onError={() => setFailed(true)} libraries={['marker']} language="en" region="IN">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={coordinates}
            defaultZoom={interactivePicker ? 8 : 12}
            gestureHandling="cooperative"
            streetViewControl={false}
            mapTypeControl={false}
            onClick={handleMapClick}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            <ResortMarkerWithInfo
              resortName={resortName}
              locationLabel={locationLabel}
              coordinates={coordinates}
              interactivePicker={interactivePicker}
            />
          </GoogleMap>
        </APIProvider>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E5D55]">
        <span className="tabular-nums">
          Coordinates: {coordinates.lat.toFixed(4)}° N, {coordinates.lng.toFixed(4)}° E
        </span>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#0F3D2E] hover:underline"
        >
          Get Directions
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
