import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import type { Language, ServiceItem } from '../types/cms';
import { ServiceVisual } from './ServiceVisual';

interface ServiceModalProps {
  service: ServiceItem | null;
  language: Language;
  onClose: () => void;
  onInquire: (service: ServiceItem) => void;
}

export const ServiceModal: React.FC<ServiceModalProps> = React.memo(({
  service,
  language,
  onClose,
  onInquire,
}) => {
  useEffect(() => {
    if (!service) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [service, onClose]);

  const isDigital = service?.category === 'digital';
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <AnimatePresence>
      {service && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className={`relative w-full max-w-2xl rounded-[28px] overflow-hidden border max-h-[90vh] flex flex-col backdrop-blur-2xl apex-lit-border ${
              isDigital
                ? 'bg-[#17191D]/96 text-white border-white/20'
                : 'bg-white/96 dark:bg-[#17191D]/96 text-[#17191D] dark:text-white border-black/[0.1] dark:border-white/20'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52 sm:h-60 w-full shrink-0 group">
              <ServiceVisual
                imageUrl={service.imageUrl}
                alt={service.title[language]}
                preset={service.visualPreset}
                darkSurface={isDigital}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label={language === 'en' ? 'Close service details' : 'إغلاق تفاصيل الخدمة'}
                className="absolute top-4 end-4 w-10 h-10 rounded-2xl bg-black/70 backdrop-blur-md text-white hover:bg-[#E51E26] flex items-center justify-center transition-colors cursor-pointer active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto">
              <div className="flex items-center gap-3 text-xs font-semibold mb-2">
                <span className="font-mono tabular-nums text-[#E51E26]">
                  {language === 'en' ? `SERVICE ${service.number}` : `الخدمة ${service.number}`}
                </span>
                <span aria-hidden="true" className={isDigital ? 'text-white/30' : 'text-[#CBD2D9] dark:text-white/25'}>
                  ·
                </span>
                <span className={isDigital ? 'text-[#D1D5DB]' : 'text-[#5A606A] dark:text-[#9CA3AF]'}>
                  {service.category === 'physical'
                    ? language === 'en'
                      ? 'Physical & Local Services'
                      : 'الخدمات الميدانية والمحلية'
                    : language === 'en'
                      ? 'Digital & AI Agency'
                      : 'الوكالة الرقمية والذكاء الاصطناعي'}
                </span>
              </div>

              <h3
                id="service-modal-title"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mb-4"
              >
                {service.title[language]}
              </h3>

              <p
                className={`text-sm sm:text-base leading-relaxed mb-3 ${
                  isDigital ? 'text-[#D1D5DB]' : 'text-[#292D33] dark:text-[#D1D5DB]'
                }`}
              >
                {service.description[language]}
              </p>

              <p
                className={`text-sm leading-relaxed mb-6 ${
                  isDigital ? 'text-white/70' : 'text-[#5A606A] dark:text-[#9CA3AF]'
                }`}
              >
                {service.extendedDescription[language]}
              </p>

              <div
                className={`pt-5 border-t mb-6 ${
                  isDigital ? 'border-white/15' : 'border-black/[0.08] dark:border-white/12'
                }`}
              >
                <h4 className="font-display text-sm font-bold mb-3">
                  {language === 'en' ? 'Included Scope & Deliverables' : 'نطاق الخدمة والمخرجات'}
                </h4>
                <ul className="grid sm:grid-cols-2 gap-2.5">
                  {service.benefits[language].map((benefit) => (
                    <li key={benefit} className="flex items-center gap-2.5 text-sm">
                      <Check className="w-4 h-4 text-[#E51E26] shrink-0" aria-hidden="true" />
                      <span className={isDigital ? 'text-[#E5E7EB]' : 'text-[#292D33] dark:text-[#E5E7EB]'}>
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className={`px-4 py-2.5 text-sm font-medium rounded-xl border transition-colors cursor-pointer active:scale-95 ${
                    isDigital
                      ? 'border-white/20 text-white hover:bg-white/10'
                      : 'border-black/[0.12] dark:border-white/20 text-[#292D33] dark:text-white hover:bg-black/[0.04] dark:hover:bg-white/10'
                  }`}
                >
                  {language === 'en' ? 'Close' : 'إغلاق'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onInquire(service);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-xl transition-colors cursor-pointer active:scale-95"
                >
                  <span>{service.ctaLabel[language]}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
