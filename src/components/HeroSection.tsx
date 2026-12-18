import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowLeft, MessageSquare } from 'lucide-react';
import type { Language, SiteContent } from '../types/cms';
import { sanitizeSafeUrl } from '../lib/validation';
import { resolveLocalAssetUrl } from '../lib/localAssets';

interface HeroSectionProps {
  language: Language;
  hero: SiteContent['hero'];
  onExploreServices: () => void;
  onDiscussProject: () => void;
  onOpenConcierge: () => void;
}

const HeroSectionComponent: React.FC<HeroSectionProps> = ({
  language,
  hero,
  onExploreServices,
  onDiscussProject,
  onOpenConcierge,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '9%']);
  const accentParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);

  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;
  const safeHeroImage = resolveLocalAssetUrl(sanitizeSafeUrl(hero.imageUrl));

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative min-h-screen bg-[#F5F5F6] dark:bg-[#08090C] text-[#111318] dark:text-white pt-28 pb-20 lg:pt-36 lg:pb-28 overflow-hidden flex items-center transition-colors duration-300"
    >
      {/* Adaptive Liquid Glass Ambient Depth & Architectural Grid */}
      <motion.div
        style={{ y: accentParallaxY }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="apex-aura-breathe absolute -top-40 -end-24 w-[620px] h-[620px] rounded-full opacity-25 dark:opacity-35 blur-[140px]"
          style={{
            background: 'radial-gradient(circle, rgba(229,30,38,0.42) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-48 -start-24 w-[500px] h-[500px] rounded-full opacity-35 dark:opacity-20 blur-[120px]"
          style={{
            background: 'radial-gradient(circle, rgba(38,41,48,0.22) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.045] dark:opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
          {/* Left Column: Editorial Headline & Primary Actions */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="flex items-center gap-3 mb-6"
            >
              <span aria-hidden="true" className="w-8 h-[2px] bg-[#E51E26] shrink-0" />
              <p className="text-[11px] sm:text-xs font-semibold tracking-[0.2em] text-[#4B5563] dark:text-white/75">
                {hero.kicker[language]}
              </p>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26, delay: 0.05 }}
              className="font-display font-extrabold tracking-[-0.03em] leading-[1.06] text-[#111318] dark:text-white mb-6 max-w-2xl"
              style={{
                fontSize: 'clamp(2.35rem, 4.2vw, 3.95rem)',
                textWrap: 'balance',
              }}
            >
              <span>{hero.headlineLine1[language]} </span>
              <span className="text-[#E51E26]">{hero.headlineHighlight1[language]} </span>
              <span className="text-[#E51E26]">{hero.headlineHighlight2[language]}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28, delay: 0.1 }}
              className="text-base sm:text-[17px] text-[#4B5563] dark:text-[#C8CDD5] leading-[1.7] max-w-xl mb-9"
            >
              {hero.description[language]}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28, delay: 0.15 }}
              className="flex flex-wrap items-center gap-3.5 mb-10"
            >
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                onClick={onExploreServices}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-2xl shadow-[0_14px_30px_-8px_rgba(229,30,38,0.52)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E51E26]"
              >
                <span>{hero.primaryCta[language]}</span>
                <ArrowIcon className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                onClick={onDiscussProject}
                className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-[#111318] dark:text-white border border-black/[0.12] dark:border-white/20 bg-white/75 dark:bg-white/[0.05] backdrop-blur-xl hover:bg-white dark:hover:bg-white/[0.1] rounded-2xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E51E26]"
              >
                {hero.secondaryCta[language]}
              </motion.button>

              <motion.a
                href="https://partners.apexenterprisehub.com/"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#111318] dark:text-white border border-black/[0.12] dark:border-white/20 bg-white/75 dark:bg-white/[0.05] backdrop-blur-xl hover:bg-white dark:hover:bg-white/[0.1] rounded-2xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E51E26]"
              >
                <span>{language === 'en' ? 'Join Partner Program' : 'انضم لبرنامج الشركاء'}</span>
                <ArrowIcon className="w-4 h-4" />
              </motion.a>
            </motion.div>

            {/* Unboxed Trust Indicators + Apex Assistant Launcher */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="pt-6 border-t border-black/[0.08] dark:border-white/10 space-y-3.5"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-[13px] font-medium text-[#4B5563] dark:text-[#C8CDD5]">
                {hero.trustIndicators[language].map((item, idx) => (
                  <React.Fragment key={item}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#E51E26] font-bold">
                        ·
                      </span>
                    )}
                    <span>{item}</span>
                  </React.Fragment>
                ))}
              </div>

              <div>
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                  onClick={onOpenConcierge}
                  className="group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/88 dark:bg-[#17191D]/85 hover:bg-white dark:hover:bg-[#1E2128] backdrop-blur-xl border border-black/[0.1] dark:border-white/20 apex-lit-border text-xs font-semibold text-[#111318] dark:text-white transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-xl bg-[#E51E26] flex items-center justify-center shrink-0">
                    <MessageSquare className="w-3 h-3 text-white" aria-hidden="true" />
                  </span>
                  <span>
                    {language === 'en'
                      ? 'Chat with Apex Assistant'
                      : 'دردش مع مساعد أبيكس'}
                  </span>
                  <ArrowIcon className="w-3.5 h-3.5 opacity-75 group-hover:opacity-100 transition-opacity" />
                </motion.button>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Illuminated Red / White / Light-Black Glass Frame */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.1 }}
              className="relative rounded-[28px] overflow-hidden border border-black/[0.12] dark:border-white/20 bg-white/85 dark:bg-[#17191D]/90 backdrop-blur-2xl apex-lit-border"
            >
              <div className="relative aspect-[16/11] w-full overflow-hidden apex-photo-lit">
                {safeHeroImage ? (
                  <motion.img
                    style={{ y: imageParallaxY }}
                    src={safeHeroImage}
                    alt="Apex Enterprise Hub integrated corporate operations center in Oman"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    className="h-[112%] w-full object-cover object-center -mt-[4%]"
                  />
                ) : (
                  <div className="h-full w-full bg-[#EDEDEE] dark:bg-[#1D2026]" />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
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

              {/* Illuminated Frosted Glass 4-Part Ecosystem Grid inside the bottom frame */}
              <div className="grid grid-cols-2 border-t border-black/[0.1] dark:border-white/15 bg-white/92 dark:bg-[#14161A]/92 backdrop-blur-2xl">
                {hero.ecosystemCards[language].map((label, idx) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 340,
                      damping: 26,
                      delay: 0.08 + idx * 0.04,
                    }}
                    className={`px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-2 transition-colors hover:bg-[#E51E26]/[0.05] dark:hover:bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
                      idx % 2 === 0 ? 'border-e border-black/[0.08] dark:border-white/[0.1]' : ''
                    } ${idx < 2 ? 'border-b border-black/[0.08] dark:border-white/[0.1]' : ''}`}
                  >
                    <span className="text-xs sm:text-[13px] font-semibold text-[#111318] dark:text-white">
                      {label}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#E51E26] font-bold">
                      0{idx + 1}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const HeroSection = React.memo(HeroSectionComponent);
