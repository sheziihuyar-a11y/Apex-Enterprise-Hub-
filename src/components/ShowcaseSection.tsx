import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Maximize2 } from 'lucide-react';
import type { Language, ShowcaseCategory, ShowcaseItem, SiteContent } from '../types/cms';
import { filterShowcaseItems } from '../lib/validation';
import { ServiceVisual } from './ServiceVisual';

interface ShowcaseSectionProps {
  language: Language;
  showcase: SiteContent['showcase'];
}

type FilterOption = 'all' | ShowcaseCategory;

const FILTER_TABS: { key: FilterOption; en: string; ar: string }[] = [
  { key: 'all', en: 'All Work', ar: 'جميع الأعمال' },
  { key: 'branding', en: 'Branding & Print', ar: 'الهوية والطباعة' },
  { key: 'web', en: 'Web & Digital', ar: 'المواقع والرقمنة' },
  { key: 'operations', en: 'Operations', ar: 'العمليات الميدانية' },
  { key: 'facility', en: 'Facility & Cleaning', ar: 'المرافق والتنظيف' },
  { key: 'media', en: 'Creative Media', ar: 'الإنتاج الإبداعي' },
];

const SHOWCASE_INITIAL = { opacity: 0, y: 18 } as const;
const SHOWCASE_IN_VIEW = { opacity: 1, y: 0 } as const;
const SHOWCASE_HOVER = { y: -4 } as const;
const SHOWCASE_VIEWPORT = { once: true, amount: 0.12 } as const;

export const ShowcaseSection: React.FC<ShowcaseSectionProps> = React.memo(({ language, showcase }) => {
  const [category, setCategory] = useState<FilterOption>('all');
  const [activeItem, setActiveItem] = useState<ShowcaseItem | null>(null);

  const visibleItems = useMemo(
    () => filterShowcaseItems(showcase.items, category, false),
    [showcase.items, category],
  );

  return (
    <section
      id="showcase"
      className="bg-white dark:bg-[#0A0C10] py-20 lg:py-28 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#E51E26] mb-3">
              {language === 'en' ? 'WORK SHOWCASE' : 'معرض المشاريع'}
            </p>
            <h2
              className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.12] mb-3"
              style={{
                fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)',
                textWrap: 'balance',
              }}
            >
              {showcase.heading[language]}
            </h2>
            <p className="text-base text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
              {showcase.subtitle[language]}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={language === 'en' ? 'Showcase categories' : 'تصنيفات المعرض'}
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F2F3] dark:bg-[#17191D] border border-black/[0.09] dark:border-white/[0.14] rounded-2xl apex-lit-border self-start"
          >
            {FILTER_TABS.map((tab) => {
              const selected = category === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCategory(tab.key)}
                  className={`relative px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    selected
                      ? 'text-[#17191D] dark:text-white'
                      : 'text-[#5A606A] dark:text-white/65 hover:text-[#E51E26] dark:hover:text-[#E51E26]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="apex-showcase-tab-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-white dark:bg-[#24272D] shadow-xs border border-black/[0.06] dark:border-white/[0.15]"
                    />
                  )}
                  <span className="relative z-10">{tab[language]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clear Editable Placeholder Notice */}
        <p className="text-xs text-[#5A606A] dark:text-[#9CA3AF] mb-8 pb-4 border-b border-black/[0.08] dark:border-white/[0.1]">
          {showcase.notice[language]}
        </p>

        {visibleItems.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-black/15 dark:border-white/15 rounded-[24px] text-sm text-[#5A606A] dark:text-[#9CA3AF]">
            {language === 'en'
              ? 'No published showcase items in this category yet.'
              : 'لا توجد عناصر منشورة في هذا التصنيف حالياً.'}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={SHOWCASE_INITIAL}
                whileInView={SHOWCASE_IN_VIEW}
                whileHover={SHOWCASE_HOVER}
                viewport={SHOWCASE_VIEWPORT}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 26,
                  delay: idx * 0.04,
                }}
                className="group bg-white/95 dark:bg-[#17191D]/94 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.18] rounded-[24px] overflow-hidden flex flex-col apex-lit-border"
              >
                <div
                  className="relative h-52 w-full cursor-pointer"
                  onClick={() => setActiveItem(item)}
                >
                  <ServiceVisual
                    imageUrl={item.imageUrl}
                    alt={item.title[language]}
                    preset={
                      item.category === 'media'
                        ? 'showcase-media'
                        : item.category === 'branding'
                          ? 'showcase-identity'
                          : item.category === 'web'
                            ? 'website'
                            : item.category === 'operations'
                              ? 'workforce'
                              : 'ac'
                    }
                    className="h-full w-full"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveItem(item);
                    }}
                    aria-label={`${language === 'en' ? 'Preview' : 'معاينة'} ${item.title[language]}`}
                    className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 backdrop-blur-md text-white hover:bg-[#E51E26] text-xs font-semibold transition-colors cursor-pointer active:scale-95"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'Preview' : 'معاينة'}</span>
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs font-medium text-[#E51E26] mb-1.5">
                    {item.subtitle[language]}
                  </p>
                  <h3 className="font-display text-base font-extrabold text-[#17191D] dark:text-white mb-2">
                    {item.title[language]}
                  </h3>
                  <p className="text-sm text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
                    {item.description[language]}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      {/* Animated Spring Preview Lightbox */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="showcase-lightbox-title"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setActiveItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="bg-white/96 dark:bg-[#17191D]/96 backdrop-blur-2xl rounded-[28px] max-w-2xl w-full overflow-hidden border border-black/[0.12] dark:border-white/20 apex-lit-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative h-72 sm:h-80 w-full group">
                <ServiceVisual
                  imageUrl={activeItem.imageUrl}
                  alt={activeItem.title[language]}
                  preset={
                    activeItem.category === 'media'
                      ? 'showcase-media'
                      : activeItem.category === 'branding'
                        ? 'showcase-identity'
                        : activeItem.category === 'web'
                          ? 'website'
                          : activeItem.category === 'operations'
                            ? 'workforce'
                            : 'ac'
                  }
                  className="h-full w-full"
                />
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  aria-label={language === 'en' ? 'Close preview' : 'إغلاق المعاينة'}
                  className="absolute top-4 end-4 w-10 h-10 rounded-2xl bg-black/70 backdrop-blur-md text-white hover:bg-[#E51E26] flex items-center justify-center transition-colors cursor-pointer active:scale-95"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <p className="text-xs font-semibold text-[#E51E26] mb-1">
                  {activeItem.subtitle[language]}
                </p>
                <h3
                  id="showcase-lightbox-title"
                  className="font-display text-xl font-extrabold text-[#17191D] dark:text-white mb-2"
                >
                  {activeItem.title[language]}
                </h3>
                <p className="text-sm text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
                  {activeItem.description[language]}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
});
