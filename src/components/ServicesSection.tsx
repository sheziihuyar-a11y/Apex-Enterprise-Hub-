import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Users,
  Shirt,
  Wind,
  Sparkles,
  PackageCheck,
  Globe,
  PenTool,
  Film,
  Bot,
  MessageSquare,
} from 'lucide-react';
import type { Language, ServiceItem, SiteContent } from '../types/cms';
import { ServiceVisual } from './ServiceVisual';

interface ServicesSectionProps {
  language: Language;
  servicesSection: SiteContent['servicesSection'];
  services: ServiceItem[];
  onReadMore: (service: ServiceItem) => void;
  onInquireService: (service: ServiceItem) => void;
  onOpenConcierge: () => void;
}

type CategoryFilter = 'all' | 'physical' | 'digital';

const SERVICE_ICONS: Record<ServiceItem['visualPreset'], React.ElementType> = {
  workforce: Users,
  branding: Shirt,
  ac: Wind,
  cleaning: Sparkles,
  moving: PackageCheck,
  website: Globe,
  identity: PenTool,
  video: Film,
  ai: Bot,
};

const SERVICE_CARD_INITIAL = { opacity: 0, y: 20 } as const;
const SERVICE_CARD_IN_VIEW = { opacity: 1, y: 0 } as const;
const SERVICE_CARD_HOVER = { y: -5 } as const;
const SERVICE_CARD_VIEWPORT = { once: true, amount: 0.12 } as const;

const ServicesSectionComponent: React.FC<ServicesSectionProps> = ({
  language,
  servicesSection,
  services,
  onReadMore,
  onInquireService,
  onOpenConcierge,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const physicalServices = useMemo(
    () => services.filter((s) => s.published !== false && s.category === 'physical'),
    [services],
  );
  const digitalServices = useMemo(
    () => services.filter((s) => s.published !== false && s.category === 'digital'),
    [services],
  );
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section
      id="services"
      className="bg-[#F5F5F6] dark:bg-[#08090C] py-24 lg:py-32 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Fluid Spring Category Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#E51E26] mb-3">
              {language === 'en' ? 'OUR SERVICES' : 'خدماتنا المتكاملة'}
            </p>
            <h2
              className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.12] mb-4"
              style={{
                fontSize: 'clamp(1.9rem, 3.2vw, 2.9rem)',
                textWrap: 'balance',
              }}
            >
              {servicesSection.heading[language]}
            </h2>
            <p className="text-base text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
              {servicesSection.description[language]}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={language === 'en' ? 'Service categories' : 'تصنيفات الخدمات'}
            className="inline-flex items-center p-1 bg-white/90 dark:bg-[#17191D]/92 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.16] rounded-2xl apex-lit-border self-start lg:self-auto"
          >
            {(
              [
                { key: 'all', en: 'All Solutions', ar: 'جميع الحلول' },
                { key: 'physical', en: 'Physical & Local', ar: 'الخدمات الميدانية' },
                { key: 'digital', en: 'Digital & AI', ar: 'الرقمنة والذكاء الاصطناعي' },
              ] as const
            ).map((tab) => {
              const selected = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.key)}
                  className={`relative px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    selected
                      ? 'text-white'
                      : 'text-[#292D33] dark:text-white/75 hover:text-[#E51E26] dark:hover:text-[#E51E26]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="apex-services-tab-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-[#17191D] dark:bg-[#E51E26] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab[language]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CATEGORY A — PHYSICAL & LOCAL SERVICES */}
        {(filter === 'all' || filter === 'physical') && (
          <div id="physical-solutions" className="scroll-mt-24 mb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 mb-8 border-b border-black/[0.08] dark:border-white/[0.1]">
              <div>
                <p className="font-mono text-xs font-bold text-[#E51E26] mb-1">
                  {language === 'en' ? 'CATEGORY A' : 'الفئة أ'}
                </p>
                <h3 className="font-display text-2xl font-extrabold text-[#17191D] dark:text-white tracking-tight">
                  {servicesSection.physicalTitle[language]}
                </h3>
              </div>
              <p className="text-sm text-[#5A606A] dark:text-[#9CA3AF] max-w-md">
                {servicesSection.physicalSubtitle[language]}
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-6 gap-6">
              {physicalServices.map((service, idx) => {
                const Icon = SERVICE_ICONS[service.visualPreset] || Users;
                const spanClass =
                  physicalServices.length === 5 && idx >= 3
                    ? 'lg:col-span-3'
                    : 'lg:col-span-2';
                return (
                  <motion.article
                    key={service.id}
                    initial={SERVICE_CARD_INITIAL}
                    whileInView={SERVICE_CARD_IN_VIEW}
                    whileHover={SERVICE_CARD_HOVER}
                    viewport={SERVICE_CARD_VIEWPORT}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 26,
                      delay: idx * 0.04,
                    }}
                    className={`group relative bg-white/95 dark:bg-[#17191D]/94 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.18] rounded-[24px] overflow-hidden flex flex-col apex-lit-border ${spanClass}`}
                  >
                    {/* Animated Crimson Top Accent */}
                    <div
                      aria-hidden="true"
                      className="h-1 w-full bg-[#E51E26] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"
                    />

                    <div className="h-52 w-full">
                      <ServiceVisual
                        imageUrl={service.imageUrl}
                        alt={service.title[language]}
                        preset={service.visualPreset}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-mono tabular-nums text-xs font-bold text-[#E51E26]">
                          {language === 'en' ? `SERVICE ${service.number}` : `خدمة ${service.number}`}
                        </span>
                        <Icon
                          className="w-4 h-4 text-[#777D86] dark:text-white/60 group-hover:text-[#E51E26] transition-colors"
                          aria-hidden="true"
                        />
                      </div>

                      <h4 className="font-display text-lg font-extrabold text-[#17191D] dark:text-white leading-snug mb-2.5">
                        {service.title[language]}
                      </h4>

                      <p className="text-sm text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed mb-5">
                        {service.description[language]}
                      </p>

                      <ul className="space-y-1.5 mb-6 flex-1">
                        {service.benefits[language].slice(0, 4).map((b) => (
                          <li key={b} className="flex items-center gap-2 text-xs text-[#292D33] dark:text-[#D1D5DB]">
                            <Check className="w-3.5 h-3.5 text-[#E51E26] shrink-0" aria-hidden="true" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onReadMore(service)}
                          className="text-xs font-semibold text-[#292D33] dark:text-white/80 hover:text-[#E51E26] dark:hover:text-[#FF6B71] transition-colors cursor-pointer"
                        >
                          {language === 'en' ? 'Read More' : 'اقرأ المزيد'}
                        </button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onInquireService(service)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#17191D] dark:bg-[#E51E26] hover:bg-[#E51E26] dark:hover:bg-[#c8181f] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>{service.ctaLabel[language]}</span>
                          <ArrowIcon className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        )}

        {/* CATEGORY B — DIGITAL & AI AGENCY SOLUTIONS */}
        {(filter === 'all' || filter === 'digital') && (
          <div
            id="digital-ai"
            className="scroll-mt-24 rounded-[28px] bg-[#121418] text-white p-7 sm:p-11 lg:p-14 border border-white/[0.16] apex-lit-border"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 mb-10 border-b border-white/10">
              <div>
                <p className="font-mono text-xs font-bold text-[#F87171] mb-1.5">
                  {language === 'en' ? 'CATEGORY B' : 'الفئة ب'}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {servicesSection.digitalTitle[language]}
                </h3>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <p className="text-sm text-[#C8CDD5] max-w-md">
                  {servicesSection.digitalSubtitle[language]}
                </p>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onOpenConcierge}
                  className="group inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E2128] hover:bg-[#E51E26] border border-white/20 hover:border-[#E51E26] backdrop-blur-xl rounded-2xl apex-lit-border transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <MessageSquare className="w-4 h-4 text-[#E51E26] group-hover:text-white transition-colors" aria-hidden="true" />
                  <span>{language === 'en' ? 'Chat with Apex Assistant' : 'دردش مع مساعد أبيكس'}</span>
                </motion.button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {digitalServices.map((service, idx) => {
                const Icon = SERVICE_ICONS[service.visualPreset] || Globe;
                return (
                  <motion.article
                    key={service.id}
                    initial={SERVICE_CARD_INITIAL}
                    whileInView={SERVICE_CARD_IN_VIEW}
                    whileHover={SERVICE_CARD_HOVER}
                    viewport={SERVICE_CARD_VIEWPORT}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 26,
                      delay: idx * 0.05,
                    }}
                    className="group relative bg-[#1C1F26]/95 backdrop-blur-xl border border-white/[0.16] rounded-[24px] overflow-hidden flex flex-col apex-lit-border"
                  >
                    <div
                      aria-hidden="true"
                      className="h-1 w-full bg-[#E51E26] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"
                    />

                    <div className="h-52 w-full">
                      <ServiceVisual
                        imageUrl={service.imageUrl}
                        alt={service.title[language]}
                        preset={service.visualPreset}
                        darkSurface
                        className="h-full w-full"
                      />
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-mono tabular-nums text-xs font-bold text-[#E51E26]">
                          {language === 'en' ? `SERVICE ${service.number}` : `خدمة ${service.number}`}
                        </span>
                        <Icon
                          className="w-4 h-4 text-white/60 group-hover:text-[#E51E26] transition-colors"
                          aria-hidden="true"
                        />
                      </div>

                      <h4 className="font-display text-xl font-extrabold text-white leading-snug mb-2.5">
                        {service.title[language]}
                      </h4>

                      <p className="text-sm text-[#D1D5DB] leading-relaxed mb-5">
                        {service.description[language]}
                      </p>

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mb-6 flex-1">
                        {service.benefits[language].map((b) => (
                          <li key={b} className="flex items-center gap-2 text-xs text-white/85">
                            <Check className="w-3.5 h-3.5 text-[#E51E26] shrink-0" aria-hidden="true" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onReadMore(service)}
                          className="text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
                        >
                          {language === 'en' ? 'Read More' : 'اقرأ المزيد'}
                        </button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onInquireService(service)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>{service.ctaLabel[language]}</span>
                          <ArrowIcon className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export const ServicesSection = React.memo(ServicesSectionComponent);
