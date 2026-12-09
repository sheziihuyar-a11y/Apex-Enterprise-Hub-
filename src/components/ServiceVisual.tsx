import React, { useEffect, useState } from 'react';
import { sanitizeSafeUrl } from '../lib/validation';
import { resolveLocalAssetUrl } from '../lib/localAssets';
import type { ServiceItem } from '../types/cms';

interface ServiceVisualProps {
  imageUrl?: string;
  alt: string;
  preset: ServiceItem['visualPreset'] | 'showcase-identity' | 'showcase-media';
  darkSurface?: boolean;
  className?: string;
}

export const ServiceVisual: React.FC<ServiceVisualProps> = React.memo(({
  imageUrl,
  alt,
  preset,
  darkSurface = false,
  className = '',
}) => {
  const [attempt, setAttempt] = useState(0);
  const rawSafeSrc = sanitizeSafeUrl(imageUrl);
  const resolvedSrc = resolveLocalAssetUrl(rawSafeSrc);

  useEffect(() => {
    setAttempt(0);
  }, [resolvedSrc]);

  useEffect(() => {
    if (attempt < 2) return;
    const handleRecover = () => {
      if (document.visibilityState === 'visible') {
        setAttempt(0);
      }
    };
    window.addEventListener('online', handleRecover);
    document.addEventListener('visibilitychange', handleRecover);
    return () => {
      window.removeEventListener('online', handleRecover);
      document.removeEventListener('visibilitychange', handleRecover);
    };
  }, [attempt]);

  const activeSrc =
    attempt === 0
      ? resolvedSrc
      : attempt === 1 && rawSafeSrc
        ? `${rawSafeSrc}${rawSafeSrc.includes('?') ? '&' : '?'}reload=1`
        : '';

  if (activeSrc && attempt < 2) {
    return (
      <div
        className={`relative overflow-hidden bg-[#1D2026] apex-photo-lit border-b border-black/15 dark:border-white/20 ${className}`}
      >
        <img
          src={activeSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setAttempt((prev) => prev + 1)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/45 dark:ring-white/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#262930]/60 via-[#E51E26]/85 to-white/75"
        />
      </div>
    );
  }

  const bgClass = darkSurface
    ? 'bg-[#1D2026] border-b border-white/10'
    : 'bg-[#F1F3F5] dark:bg-[#191D26] border-b border-[#E2E6EA] dark:border-white/10';
  const strokePrimary = darkSurface ? '#FFFFFF' : '#17191D';
  const strokeMuted = darkSurface ? 'rgba(255,255,255,0.22)' : 'rgba(130,138,150,0.34)';
  const surfaceCard = darkSurface ? '#292D33' : '#FFFFFF';

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${bgClass} ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="w-full h-full flex items-center justify-center p-6 transition-transform duration-500 ease-out group-hover:scale-105">
        {preset === 'cleaning' && (
          <svg viewBox="0 0 320 200" className="w-full h-full max-h-44" fill="none">
            <rect x="28" y="24" width="264" height="152" rx="10" fill={surfaceCard} stroke={strokeMuted} strokeWidth="1.5" />
            <path d="M56 144H264" stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="64" y="56" width="84" height="72" rx="6" stroke={strokePrimary} strokeWidth="1.75" />
            <path d="M84 78L128 78M84 94L118 94M84 110L110 110" stroke={strokeMuted} strokeWidth="2" strokeLinecap="round" />
            <circle cx="212" cy="92" r="34" stroke="#E51E26" strokeWidth="2" />
            <path d="M212 68V116M188 92H236" stroke="#E51E26" strokeWidth="2" strokeLinecap="round" />
            <circle cx="242" cy="60" r="6" fill="#E51E26" />
          </svg>
        )}

        {preset === 'moving' && (
          <svg viewBox="0 0 320 200" className="w-full h-full max-h-44" fill="none">
            <rect x="28" y="24" width="264" height="152" rx="10" fill={surfaceCard} stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="58" y="88" width="54" height="54" rx="4" stroke={strokePrimary} strokeWidth="1.75" />
            <rect x="122" y="64" width="62" height="78" rx="4" stroke={strokePrimary} strokeWidth="1.75" />
            <rect x="194" y="100" width="68" height="42" rx="4" stroke="#E51E26" strokeWidth="2" />
            <path d="M72 88V104M140 64V84M216 100V114" stroke="#E51E26" strokeWidth="2" strokeLinecap="round" />
            <path d="M52 152H268" stroke={strokeMuted} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M216 54H256M246 44L256 54L246 64" stroke="#E51E26" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}

        {(preset === 'identity' || preset === 'showcase-identity') && (
          <svg viewBox="0 0 320 200" className="w-full h-full max-h-44" fill="none">
            <rect x="28" y="24" width="264" height="152" rx="10" fill={surfaceCard} stroke={strokeMuted} strokeWidth="1.5" />
            <line x1="28" y1="100" x2="292" y2="100" stroke={strokeMuted} strokeDasharray="4 4" />
            <line x1="160" y1="24" x2="160" y2="176" stroke={strokeMuted} strokeDasharray="4 4" />
            <circle cx="160" cy="100" r="46" stroke={strokePrimary} strokeWidth="1.5" />
            <path d="M160 58L198 128H178L160 94L142 128H122L160 58Z" fill="#E51E26" />
            <rect x="218" y="42" width="52" height="16" rx="3" fill={strokePrimary} />
            <rect x="218" y="66" width="38" height="8" rx="2" fill={strokeMuted} />
            <rect x="46" y="140" width="14" height="14" rx="2" fill="#E51E26" />
            <rect x="66" y="140" width="14" height="14" rx="2" fill={strokePrimary} />
            <rect x="86" y="140" width="14" height="14" rx="2" fill={strokeMuted} />
          </svg>
        )}

        {(preset === 'video' || preset === 'showcase-media') && (
          <svg viewBox="0 0 320 200" className="w-full h-full max-h-44" fill="none">
            <rect x="28" y="24" width="264" height="152" rx="10" fill={surfaceCard} stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="48" y="40" width="150" height="86" rx="6" stroke={strokePrimary} strokeWidth="1.75" />
            <path d="M114 70L138 83L114 96V70Z" fill="#E51E26" />
            <rect x="210" y="40" width="62" height="24" rx="4" stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="210" y="72" width="62" height="24" rx="4" stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="210" y="104" width="62" height="22" rx="4" fill="#E51E26" fillOpacity="0.18" stroke="#E51E26" strokeWidth="1.5" />
            <rect x="48" y="140" width="224" height="16" rx="3" fill={strokeMuted} fillOpacity="0.35" />
            <rect x="76" y="140" width="96" height="16" rx="3" fill="#E51E26" />
            <line x1="138" y1="134" x2="138" y2="164" stroke={strokePrimary} strokeWidth="2" />
          </svg>
        )}

        {preset === 'ai' && (
          <svg viewBox="0 0 320 200" className="w-full h-full max-h-44" fill="none">
            <rect x="28" y="24" width="264" height="152" rx="10" fill={surfaceCard} stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="52" y="44" width="128" height="28" rx="6" stroke={strokeMuted} strokeWidth="1.5" />
            <rect x="136" y="84" width="132" height="32" rx="6" fill="#E51E26" fillOpacity="0.14" stroke="#E51E26" strokeWidth="1.75" />
            <rect x="52" y="128" width="148" height="28" rx="6" stroke={strokePrimary} strokeWidth="1.5" />
            <circle cx="68" cy="58" r="4" fill={strokePrimary} />
            <path d="M80 58H160" stroke={strokeMuted} strokeWidth="2" strokeLinecap="round" />
            <circle cx="250" cy="100" r="5" fill="#E51E26" />
            <path d="M150 100H234" stroke={strokePrimary} strokeWidth="2" strokeLinecap="round" />
            <path d="M68 142H180" stroke={strokeMuted} strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}

        {(preset === 'workforce' || preset === 'branding' || preset === 'ac' || preset === 'website') && (
          <svg viewBox="0 0 320 200" className="w-full h-full max-h-44" fill="none">
            <rect x="28" y="24" width="264" height="152" rx="10" fill={surfaceCard} stroke={strokeMuted} strokeWidth="1.5" />
            <path d="M160 56L204 134H180L160 98L140 134H116L160 56Z" fill="#E51E26" />
            <path d="M160 108L172 134H148L160 108Z" fill={strokePrimary} />
          </svg>
        )}
      </div>
    </div>
  );
});
