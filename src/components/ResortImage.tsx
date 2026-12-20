import React, { useState } from 'react';
import { Trees } from 'lucide-react';
import { RESORT_MEDIA } from '../data/keralaResorts';

const optimizedPhotos = new Set<string>(Object.values(RESORT_MEDIA));

interface ResortImageProps {
  src: string;
  priority?: boolean;
  alt: string;
  className?: string;
}

export function ResortImage({ src, alt, priority = false, className = 'w-full h-full object-cover' }: ResortImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const [failedWebp, setFailedWebp] = useState<string>();
  const useWebp = optimizedPhotos.has(src) && failedWebp !== src;

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF3EE] via-[#F2EFE7] to-[#E8DED0] text-[#0F3D2E] p-6 text-center ${className}`}
      >
        <Trees className="w-8 h-8 mb-2 opacity-75" aria-hidden="true" />
        <span className="text-xs font-medium text-[#4E5D55] line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={useWebp ? src.replace(/\.jpg$/, '.webp') : src}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      alt={alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => (useWebp ? setFailedWebp(src) : setFailedSrc(src))}
      className={className}
    />
  );
}
