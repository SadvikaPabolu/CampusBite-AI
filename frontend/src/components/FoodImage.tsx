import { useState } from "react";

interface FoodImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function FoodImage({ src, alt, className = "" }: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-orange-100 via-amber-50 to-orange-200 text-[#FC8019] ${className}`}
      >
        <svg viewBox="0 0 64 64" className="h-12 w-12 opacity-85" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="32" cy="34" r="18" />
          <path d="M22 34c0-5.5 4.5-10 10-10s10 4.5 10 10" />
          <path d="M12 20c4 4 8 2 10 0M42 20c4 4 8 2 10 0" strokeLinecap="round" />
        </svg>
        <span className="mt-1 px-2 text-center text-[11px] font-semibold text-orange-800/80 line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
