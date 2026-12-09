import React from 'react';
import { Briefcase, Building2, Palette, Globe, Cpu } from 'lucide-react';
import type { Language, SiteContent } from '../types/cms';

interface TrustStripProps {
  language: Language;
  trustStrip: SiteContent['trustStrip'];
}

const CAPABILITY_ICONS = [Briefcase, Building2, Palette, Globe, Cpu];

export const TrustStrip: React.FC<TrustStripProps> = React.memo(({ language, trustStrip }) => {
  const items = trustStrip.capabilities[language];

  return (
    <section
      aria-label={trustStrip.headline[language]}
      className="bg-[#ECEFF4] dark:bg-[#0D1016] border-y border-black/[0.07] dark:border-white/[0.09] py-7 overflow-hidden transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="font-display text-sm sm:text-base font-bold text-[#17191D] dark:text-white">
          {trustStrip.headline[language]}
        </p>
        <span className="text-xs font-medium text-[#5A606A] dark:text-[#9CA3AF]">
          {language === 'en' ? 'Oman Operations · Digital Agency' : 'عمليات عُمان · الوكالة الرقمية'}
        </span>
      </div>

      {/* Continuous subtle marquee with duplicated sequence for seamless loop */}
      <div className="relative w-full overflow-hidden">
        <div className="apex-marquee-track items-center gap-10 px-4">
          {[0, 1].map((dupIndex) => (
            <div key={dupIndex} className="flex items-center gap-10 shrink-0" aria-hidden={dupIndex === 1}>
              {items.map((label, idx) => {
                const Icon = CAPABILITY_ICONS[idx % CAPABILITY_ICONS.length];
                return (
                  <div
                    key={`${dupIndex}-${label}`}
                    className="inline-flex items-center gap-3 text-sm font-semibold text-[#292D33] dark:text-[#E5E7EB] whitespace-nowrap"
                  >
                    <Icon className="w-4 h-4 text-[#E51E26] shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                    <span className="text-[#CBD2D9] dark:text-white/20 ps-6" aria-hidden="true">
                      /
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
