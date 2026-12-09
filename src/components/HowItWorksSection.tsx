import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { Language, SiteContent } from '../types/cms';

interface HowItWorksSectionProps {
  language: Language;
  howItWorks: SiteContent['howItWorks'];
}

const STEP_INITIAL = { opacity: 0, y: 20 } as const;
const STEP_IN_VIEW = { opacity: 1, y: 0 } as const;
const STEP_HOVER = { y: -3 } as const;
const STEP_VIEWPORT = { once: true, amount: 0.2 } as const;

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = React.memo(({
  language,
  howItWorks,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 80%', 'end 55%'],
  });
  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section className="bg-white dark:bg-[#0A0C10] py-20 lg:py-28 border-b border-black/[0.07] dark:border-white/[0.08] transition-colors duration-300">
      <div ref={containerRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-16">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E51E26] mb-3">
            {language === 'en' ? 'HOW IT WORKS' : 'آلية العمل'}
          </p>
          <h2
            className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.12] mb-4"
            style={{
              fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)',
              textWrap: 'balance',
            }}
          >
            {howItWorks.heading[language]}
          </h2>
          <p className="text-base text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
            {howItWorks.subtitle[language]}
          </p>
        </div>

        {/* Desktop Scroll-Linked Connecting Line */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-6 inset-x-10 h-0.5 bg-black/[0.08] dark:bg-white/[0.1]"
          >
            <motion.div
              style={{
                scaleX: lineScaleX,
                transformOrigin: language === 'ar' ? 'right center' : 'left center',
              }}
              className="h-full w-full bg-[#E51E26]"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {howItWorks.steps.map((step, idx) => (
              <motion.div
                key={step.stepLabel.en}
                initial={STEP_INITIAL}
                whileInView={STEP_IN_VIEW}
                whileHover={STEP_HOVER}
                viewport={STEP_VIEWPORT}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 26,
                  delay: idx * 0.07,
                }}
                className="flex flex-col p-6 rounded-[24px] bg-white/92 dark:bg-[#17191D]/92 border border-black/[0.09] dark:border-white/[0.16] apex-lit-border"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#17191D] dark:bg-[#E51E26] text-white font-mono tabular-nums text-sm font-bold flex items-center justify-center ring-4 ring-white dark:ring-[#17191D] shadow-md shrink-0">
                    0{idx + 1}
                  </div>
                  <span className="font-mono text-xs font-bold tracking-wider text-[#E51E26]">
                    {step.stepLabel[language]}
                  </span>
                </div>

                <h3 className="font-display text-lg font-extrabold text-[#17191D] dark:text-white mb-2">
                  {step.title[language]}
                </h3>
                <p className="text-sm text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
                  {step.description[language]}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});
