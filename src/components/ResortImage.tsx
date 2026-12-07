import React, { useState } from 'react';
import { Trees } from 'lucide-react';

interface ResortImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ResortImage({ src, alt, className = 'w-full h-full object-cover' }: ResortImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E9EFEA] via-[#F2F4F0] to-[#E6E0D6] text-[#1E4D3B] p-6 text-center ${className}`}
      >
        <Trees className="w-8 h-8 mb-2 opacity-75" aria-hidden="true" />
        <span className="text-xs font-medium text-[#57635B] line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
