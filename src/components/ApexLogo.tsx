import React from 'react';
import { sanitizeSafeUrl } from '../lib/validation';

interface ApexLogoProps {
  customLogoUrl?: string;
  variant?: 'dark' | 'light';
  showWordmark?: boolean;
  className?: string;
}

export const ApexLogo: React.FC<ApexLogoProps> = React.memo(({
  customLogoUrl,
  variant = 'dark',
  showWordmark = true,
  className = '',
}) => {
  const safeLogoUrl = sanitizeSafeUrl(customLogoUrl);
  const textColor = variant === 'light' ? 'text-white' : 'text-[#17191D]';
  const secondaryStroke = variant === 'light' ? '#FFFFFF' : '#17191D';

  if (safeLogoUrl) {
    return (
      <span className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
        <img
          src={safeLogoUrl}
          alt="Apex Enterprise Hub"
          referrerPolicy="no-referrer"
          className="h-9 w-auto max-w-[180px] object-contain"
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 shrink-0 ${className}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-7 h-7 sm:w-8 sm:h-8 2xl:w-[34px] 2xl:h-[34px] shrink-0"
      >
        <path
          d="M32 6L58 54H44.5L32 30.5L19.5 54H6L32 6Z"
          fill="#E51E26"
        />
        <path
          d="M32 35L41.5 54H22.5L32 35Z"
          fill={secondaryStroke}
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display text-[15px] sm:text-[15px] 2xl:text-lg font-extrabold tracking-tight whitespace-nowrap ${textColor}`}
        >
          Apex Enterprise Hub
        </span>
      )}
    </span>
  );
});
