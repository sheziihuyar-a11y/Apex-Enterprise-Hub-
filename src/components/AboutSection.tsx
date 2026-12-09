import React from 'react';
import { motion } from 'motion/react';
import type { Language, SiteContent } from '../types/cms';
import { sanitizeSafeUrl } from '../lib/validation';
import { resolveLocalAssetUrl } from '../lib/localAssets';

interface AboutSectionProps {
  language: Language;
  about: SiteContent['about'];
}

export const AboutSection: React.FC<AboutSectionProps> = React.memo(({ language, about }) => {
  const safeAboutImage = resolveLocalAssetUrl(sanitizeSafeUrl(about.imageUrl));

  return (
    <section
      id="about"
      className="bg-white dark:bg-[#0A0C10] py-24 lg:py-32 border-b border-black/[0.07] dark:border-white/[0.08] transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left: Expressive Glass Corporate Oman Visual */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className="lg:col-span-5"
          >
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="relative h-full min-h-[360px] rounded-[28px] overflow-hidden border border-black/[0.12] dark:border-white/20 bg-[#F2F2F3] dark:bg-[#17191D] apex-lit-border apex-photo-lit"
            >
              {safeAboutImage ? (
                <img
                  src={safeAboutImage}
                  alt="Apex Enterprise Hub leadership team collaborating in Oman"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#F2F2F3] dark:bg-[#17191D]" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[28px] ring-1 ring-inset ring-white/45 dark:ring-white/25"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#262930]/70 via-[#E51E26] to-white/80"
              />
            </motion.div>
          </motion.div>

          {/* Right: Story & Three Pillars */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28, delay: 0.06 }}
            className="lg:col-span-7 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span aria-hidden="true" className="w-8 h-[2px] bg-[#E51E26] shrink-0" />
                <p className="text-xs font-semibold tracking-[0.18em] text-[#E51E26]">
                  {language === 'en' ? 'ABOUT APEX ENTERPRISE HUB' : 'عن أبيكس إنتربرايز هب'}
                </p>
              </div>

              <h2
                className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.15] mb-6 max-w-2xl"
                style={{
                  fontSize: 'clamp(1.85rem, 3vw, 2.75rem)',
                  textWrap: 'balance',
                }}
              >
                {about.heading[language]}
              </h2>

              <p className="text-base text-[#292D33] dark:text-[#D1D5DB] leading-relaxed mb-4 max-w-2xl">
                {about.paragraph1[language]}
              </p>
              <p className="text-base text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed mb-10 max-w-2xl">
                {about.paragraph2[language]}
              </p>
            </div>

            {/* Three Value Pillars separated by clean hairline dividers */}
            <div className="border-t border-black/[0.08] dark:border-white/[0.1]">
              {about.pillars.map((pillar, idx) => (
                <motion.div
                  key={pillar.number}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 26,
                    delay: idx * 0.06,
                  }}
                  className="py-5 border-b border-black/[0.08] dark:border-white/[0.1] grid sm:grid-cols-12 gap-2 sm:gap-4 items-baseline transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02] px-2 -mx-2 rounded-xl"
                >
                  <div className="sm:col-span-5 flex items-baseline gap-3">
                    <span className="font-mono tabular-nums text-xs font-bold text-[#E51E26]">
                      {pillar.number}
                    </span>
                    <h3 className="font-display text-base font-bold text-[#17191D] dark:text-white">
                      {pillar.title[language]}
                    </h3>
                  </div>
                  <p className="sm:col-span-7 text-sm text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
                    {pillar.description[language]}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
});
