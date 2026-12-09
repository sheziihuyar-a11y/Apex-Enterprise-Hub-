import React from 'react';
import { motion } from 'motion/react';
import type { Language, SiteContent } from '../types/cms';

interface WhyApexSectionProps {
  language: Language;
  whyApex: SiteContent['whyApex'];
}

const WHY_INITIAL = { opacity: 0, y: 18 } as const;
const WHY_IN_VIEW = { opacity: 1, y: 0 } as const;
const WHY_HOVER = { y: -4 } as const;
const WHY_VIEWPORT = { once: true, amount: 0.15 } as const;

export const WhyApexSection: React.FC<WhyApexSectionProps> = React.memo(({ language, whyApex }) => {
  return (
    <section
      id="why-apex"
      className="scroll-mt-20 bg-[#F0F0F2] dark:bg-[#0B0C0F] text-[#17191D] dark:text-white py-24 lg:py-32 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-16">
          <div className="flex items-center gap-3 mb-4">
            <span aria-hidden="true" className="w-8 h-[2px] bg-[#E51E26] shrink-0" />
            <p className="text-xs font-semibold tracking-[0.18em] text-[#E51E26]">
              {language === 'en' ? 'WHY CHOOSE APEX' : 'مزايا العمل معنا'}
            </p>
          </div>
          <h2
            className="font-display font-extrabold text-[#17191D] dark:text-white tracking-[-0.025em] leading-[1.12] mb-4"
            style={{
              fontSize: 'clamp(1.95rem, 3.3vw, 2.95rem)',
              textWrap: 'balance',
            }}
          >
            {whyApex.heading[language]}
          </h2>
          <p className="text-base text-[#5A606A] dark:text-[#C8CDD5] leading-relaxed">
            {whyApex.subtitle[language]}
          </p>
        </div>

        {/* Expressive Bento Grid with Illuminated Liquid Glass Surfaces */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {whyApex.reasons.map((reason, idx) => (
            <motion.div
              key={reason.number}
              initial={WHY_INITIAL}
              whileInView={WHY_IN_VIEW}
              whileHover={WHY_HOVER}
              viewport={WHY_VIEWPORT}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 26,
                delay: idx * 0.04,
              }}
              className="group p-8 lg:p-9 rounded-[24px] bg-white/94 dark:bg-[#17191D]/94 hover:bg-white dark:hover:bg-[#1E2128] backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.16] apex-lit-border"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="font-mono tabular-nums text-sm font-bold text-[#E51E26] dark:text-[#F87171]">
                  {reason.number}
                </span>
                <span
                  aria-hidden="true"
                  className="w-6 h-[2px] bg-black/15 dark:bg-white/15 group-hover:bg-[#E51E26] group-hover:w-10 transition-all duration-300"
                />
              </div>
              <h3 className="font-display text-lg font-bold text-[#17191D] dark:text-white mb-3">
                {reason.title[language]}
              </h3>
              <p className="text-sm text-[#5A606A] dark:text-[#C8CDD5] leading-relaxed">
                {reason.description[language]}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
});
