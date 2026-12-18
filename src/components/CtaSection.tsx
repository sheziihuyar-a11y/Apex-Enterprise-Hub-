import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import type { Language, SiteContent } from '../types/cms';

interface CtaSectionProps {
  language: Language;
  cta: SiteContent['cta'];
  onPrimaryAction: () => void;
  onSecondaryAction: () => void;
}

export const CtaSection: React.FC<CtaSectionProps> = React.memo(({
  language,
  cta,
  onPrimaryAction,
  onSecondaryAction,
}) => {
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="relative bg-[#F0F0F2] dark:bg-[#0B0C0F] text-[#17191D] dark:text-white py-24 lg:py-32 overflow-hidden transition-colors duration-300">
      <div
        aria-hidden="true"
        className="apex-aura-breathe pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 80% 25%, rgba(229, 30, 38, 0.16), transparent 52%), radial-gradient(circle at 15% 85%, rgba(229, 30, 38, 0.1), transparent 45%)',
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          className="rounded-[32px] p-8 sm:p-14 bg-white/92 dark:bg-[#17191D]/92 backdrop-blur-2xl border border-black/[0.1] dark:border-white/[0.18] apex-lit-border"
        >
          <p className="text-xs font-semibold tracking-[0.16em] text-[#E51E26] mb-4">
            {language === 'en' ? 'START WITH APEX' : 'ابدأ مع أبيكس'}
          </p>
          <h2
            className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.12] mb-5 mx-auto max-w-3xl"
            style={{
              fontSize: 'clamp(2rem, 3.6vw, 3.1rem)',
              textWrap: 'balance',
            }}
          >
            {cta.heading[language]}
          </h2>
          <p className="text-base sm:text-lg text-[#5A606A] dark:text-[#D1D5DB] leading-relaxed max-w-2xl mx-auto mb-10">
            {cta.description[language]}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-2xl shadow-[0_14px_30px_-8px_rgba(229,30,38,0.52)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{cta.primaryButton[language]}</span>
              <ArrowIcon className="w-4 h-4" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={onSecondaryAction}
              className="inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold text-[#17191D] dark:text-white border border-black/[0.12] dark:border-white/25 hover:bg-black/[0.04] dark:hover:bg-white/10 rounded-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {cta.secondaryButton[language]}
            </motion.button>

            <motion.a
              href="https://partners.apexenterprisehub.com/"
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold text-[#17191D] dark:text-white border border-black/[0.12] dark:border-white/25 hover:bg-black/[0.04] dark:hover:bg-white/10 rounded-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {language === 'en' ? 'Join Partner Program' : 'انضم لبرنامج الشركاء'}
            </motion.a>
          </div>
        </motion.div>
      </div>
    </section>
  );
});
