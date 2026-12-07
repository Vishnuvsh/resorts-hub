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
import { ExternalLink, MapPin } from 'lucide-react';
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
        <Pin background="#1E4D3B" borderColor="#123024" glyphColor="#FBFBF8" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && !interactivePicker && (
        <InfoWindow
          anchor={marker}
          maxWidth={240}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#1C2520]">
            <p className="font-semibold text-sm leading-snug">{resortName}</p>
            <p className="text-xs text-[#57635B] mt-0.5">{locationLabel}</p>
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-[#1E4D3B] hover:underline"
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

  if (!MAPS_API_KEY) {
    return (
      <div
        className={`${heightClassName} w-full rounded-xl border border-[#E4E2DA] bg-[#F2F4F0] flex flex-col items-center justify-center p-6 text-center`}
      >
        <MapPin className="w-7 h-7 text-[#1E4D3B] mb-2" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#1C2520]">{resortName}</p>
        <p className="text-xs text-[#57635B] mt-1">
          {locationLabel} ({coordinates.lat.toFixed(4)}° N, {coordinates.lng.toFixed(4)}° E)
        </p>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E4D3B] underline"
        >
          View exact coordinates on Google Maps
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div
        className={`${heightClassName} w-full rounded-xl overflow-hidden border border-[#E4E2DA] bg-[#F2F4F0]`}
      >
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']} language="en" region="IN">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={coordinates}
            center={coordinates}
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57635B]">
        <span className="tabular-nums">
          Coordinates: {coordinates.lat.toFixed(4)}° N, {coordinates.lng.toFixed(4)}° E
        </span>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#1E4D3B] hover:underline"
        >
          Get Directions
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
