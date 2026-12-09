import React from 'react';
import { motion } from 'motion/react';
import {
  Building2,
  Warehouse,
  ShoppingBag,
  Rocket,
  Home,
  Landmark,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import type { IndustryItem, Language, SiteContent } from '../types/cms';

interface IndustriesSectionProps {
  language: Language;
  industries: SiteContent['industries'];
  onInquireSector: (sectorTitle: string) => void;
}

const INDUSTRY_ICONS: Record<IndustryItem['iconKey'], React.ElementType> = {
  office: Building2,
  warehouse: Warehouse,
  retail: ShoppingBag,
  startup: Rocket,
  residential: Home,
  commercial: Landmark,
};

const INDUSTRY_INITIAL = { opacity: 0, y: 18 } as const;
const INDUSTRY_IN_VIEW = { opacity: 1, y: 0 } as const;
const INDUSTRY_HOVER = { y: -4 } as const;
const INDUSTRY_VIEWPORT = { once: true, amount: 0.15 } as const;

export const IndustriesSection: React.FC<IndustriesSectionProps> = React.memo(({
  language,
  industries,
  onInquireSector,
}) => {
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="bg-[#F5F5F6] dark:bg-[#08090C] py-20 lg:py-28 border-b border-black/[0.07] dark:border-white/[0.08] transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E51E26] mb-3">
            {language === 'en' ? 'INDUSTRIES & CLIENTS' : 'القطاعات والعملاء'}
          </p>
          <h2
            className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.12] mb-4"
            style={{
              fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)',
              textWrap: 'balance',
            }}
          >
            {industries.heading[language]}
          </h2>
          <p className="text-base text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
            {industries.subtitle[language]}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {industries.items.map((item, idx) => {
            const Icon = INDUSTRY_ICONS[item.iconKey] || Building2;
            return (
              <motion.div
                key={item.id}
                initial={INDUSTRY_INITIAL}
                whileInView={INDUSTRY_IN_VIEW}
                whileHover={INDUSTRY_HOVER}
                viewport={INDUSTRY_VIEWPORT}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 26,
                  delay: idx * 0.04,
                }}
                className="group bg-white/95 dark:bg-[#17191D]/94 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.16] rounded-[24px] p-6 flex flex-col justify-between apex-lit-border"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#F2F2F3] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.14] text-[#17191D] dark:text-white group-hover:bg-[#E51E26] group-hover:text-white flex items-center justify-center mb-5 transition-all duration-200 group-hover:scale-105">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#17191D] dark:text-white mb-2">
                    {item.title[language]}
                  </h3>
                  <p className="text-sm text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed mb-6">
                    {item.summary[language]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onInquireSector(item.title[language])}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17191D] dark:text-white group-hover:text-[#E51E26] dark:group-hover:text-[#FF6B71] transition-colors self-start cursor-pointer"
                >
                  <span>
                    {language === 'en' ? 'Discuss Sector Needs' : 'ناقش احتياجات قطاعك'}
                  </span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
});
