import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { Language, ServiceItem, SiteContent } from '../types/cms';
import type { ResolvedTheme } from '../lib/theme';
import { ApexLogo } from './ApexLogo';
import { sanitizeSafeUrl } from '../lib/validation';

interface FooterProps {
  language: Language;
  content: SiteContent;
  resolvedTheme: ResolvedTheme;
  onNavigateSection: (sectionId: string) => void;
  onSelectService: (service: ServiceItem) => void;
}

const APEX_JOBS_PORTAL_URL = 'https://jobs.apexenterprisehub.com/';
const APEX_PARTNERS_PORTAL_URL = 'https://partners.apexenterprisehub.com/';

const QUICK_LINKS: Array<{ id: string; en: string; ar: string; externalHref?: string }> = [
  { id: 'home', en: 'Home', ar: 'الرئيسية' },
  { id: 'about', en: 'About Us', ar: 'من نحن' },
  { id: 'services', en: 'Services', ar: 'الخدمات' },
  { id: 'why-apex', en: 'Why Apex', ar: 'لماذا أبيكس' },
  { id: 'showcase', en: 'Showcase', ar: 'معرض الأعمال' },
  { id: 'contact', en: 'Contact', ar: 'تواصل معنا' },
  { id: 'careers', en: 'Careers', ar: 'الوظائف', externalHref: APEX_JOBS_PORTAL_URL },
  { id: 'partners', en: 'Partner Program', ar: 'برنامج الشركاء', externalHref: APEX_PARTNERS_PORTAL_URL },
];

export const Footer: React.FC<FooterProps> = React.memo(({
  language,
  content,
  resolvedTheme,
  onNavigateSection,
  onSelectService,
}) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const currentYear = new Date().getFullYear();

  const physicalServices = useMemo(
    () => content.services.filter((s) => s.category === 'physical'),
    [content.services],
  );
  const digitalServices = useMemo(
    () => content.services.filter((s) => s.category === 'digital'),
    [content.services],
  );
  const isDarkTheme = resolvedTheme === 'dark';

  return (
    <footer className="bg-[#F0F0F2] dark:bg-[#06070A] text-[#17191D] dark:text-white border-t border-black/[0.08] dark:border-white/10 pt-20 pb-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-black/[0.08] dark:border-white/10">
          {/* Column 1: Brand & Description */}
          <div className="lg:col-span-4 space-y-4">
            <ApexLogo
              customLogoUrl={content.customLogoUrl}
              variant={isDarkTheme ? 'light' : 'dark'}
            />
            <p className="text-sm text-[#4B5563] dark:text-[#D1D5DB] leading-relaxed max-w-sm">
              {content.footer.description[language]}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              {content.socialLinks.map((social) => {
                const safeUrl = sanitizeSafeUrl(social.url);
                if (!safeUrl) return null;
                const isExternalHttp = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
                return (
                  <a
                    key={social.id}
                    href={safeUrl}
                    target={isExternalHttp ? '_blank' : undefined}
                    rel={isExternalHttp ? 'noopener noreferrer' : undefined}
                    aria-label={social.label || social.platform}
                    className="text-xs font-semibold text-[#17191D]/80 dark:text-white/80 hover:text-[#E51E26] transition-colors"
                  >
                    {social.platform}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold text-[#17191D] dark:text-white mb-4">
              {language === 'en' ? 'Quick Links' : 'روابط سريعة'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#D1D5DB]">
              {QUICK_LINKS.map((item) => (
                <li key={item.id}>
                  {item.externalHref ? (
                    <a
                      href={item.externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#E51E26] transition-colors"
                    >
                      {item[language]}
                    </a>
                  ) : (
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigateSection(item.id);
                      }}
                      className="hover:text-[#E51E26] transition-colors"
                    >
                      {item[language]}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Physical & Local Services */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold text-[#17191D] dark:text-white mb-4">
              {language === 'en' ? 'Physical Services' : 'الخدمات الميدانية'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#D1D5DB]">
              {physicalServices.map((svc) => (
                <li key={svc.id}>
                  <button
                    type="button"
                    onClick={() => onSelectService(svc)}
                    className="text-start hover:text-[#E51E26] transition-colors cursor-pointer"
                  >
                    {svc.title[language]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Digital & AI Solutions */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold text-[#17191D] dark:text-white mb-4">
              {language === 'en' ? 'Digital & AI' : 'الرقمنة والذكاء الاصطناعي'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#D1D5DB]">
              {digitalServices.map((svc) => (
                <li key={svc.id}>
                  <button
                    type="button"
                    onClick={() => onSelectService(svc)}
                    className="text-start hover:text-[#E51E26] transition-colors cursor-pointer"
                  >
                    {svc.title[language]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 5: Contact Information */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold text-[#17191D] dark:text-white mb-4">
              {language === 'en' ? 'Contact Info' : 'بيانات التواصل'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#D1D5DB]">
              <li dir="ltr">{content.contactInfo.phone}</li>
              <li dir="ltr" className="whitespace-nowrap">
                {content.contactInfo.email}
              </li>
              <li>{content.contactInfo.location[language]}</li>
              <li>{content.contactInfo.businessHours[language]}</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A606A] dark:text-white/60">
          <p>
            © {currentYear} Apex Enterprise Hub.{' '}
            {language === 'en' ? 'All Rights Reserved.' : 'جميع الحقوق محفوظة.'}
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={APEX_JOBS_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#E51E26] dark:hover:text-[#E51E26] font-semibold transition-colors cursor-pointer"
            >
              {language === 'en' ? 'Careers' : 'الوظائف'}
            </a>
            <a
              href={APEX_PARTNERS_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#E51E26] dark:hover:text-[#E51E26] font-semibold transition-colors cursor-pointer"
            >
              {language === 'en' ? 'Partner Program' : 'برنامج الشركاء'}
            </a>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#E51E26] dark:hover:text-[#E51E26] transition-colors cursor-pointer"
            >
              {language === 'en' ? 'Privacy Policy' : 'سياسة الخصوصية'}
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-[#E51E26] dark:hover:text-[#E51E26] transition-colors cursor-pointer"
            >
              {language === 'en' ? 'Terms & Conditions' : 'الشروط والأحكام'}
            </button>
          </div>
        </div>
      </div>

      {/* Animated Spring Privacy & Terms Modal */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLegalModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="bg-white/95 dark:bg-[#12161E]/95 backdrop-blur-2xl text-[#17191D] dark:text-white rounded-[26px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-black/[0.08] dark:border-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 id="legal-modal-title" className="font-display text-xl font-extrabold">
                  {legalModal === 'privacy'
                    ? language === 'en'
                      ? 'Privacy Policy'
                      : 'سياسة الخصوصية'
                    : language === 'en'
                      ? 'Terms & Conditions'
                      : 'الشروط والأحكام'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Close"
                  className="w-9 h-9 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#4B5563] dark:text-[#D1D5DB] leading-relaxed mb-6">
                {legalModal === 'privacy'
                  ? language === 'en'
                    ? 'Apex Enterprise Hub collects contact inquiry details solely to coordinate requested services, prepare quotations, and communicate with prospective clients in Oman. Submitted records are never sold or shared with third-party data brokers.'
                    : 'تجمع أبيكس إنتربرايز هب بيانات الاستفسار حصرياً لتنسيق الخدمات المطلوبة وإعداد عروض الأسعار والتواصل مع العملاء في عُمان، ولا يتم بيع هذه البيانات أو مشاركتها مع أطراف تسويقية خارجية.'
                  : language === 'en'
                    ? 'All physical operations, branding orders, technical servicing, and digital deliverables are governed by project-specific scopes and written proposals approved by both Apex Enterprise Hub and the client prior to execution.'
                    : 'تخضع جميع العمليات الميدانية وطلبات الهوية والصيانة والمشاريع الرقمية لنطاق العمل وعرض السعر المعتمد كتابياً بين أبيكس إنتربرايز هب والعميل قبل التنفيذ.'}
              </p>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-5 py-2.5 text-xs font-semibold bg-[#17191D] dark:bg-[#E51E26] text-white rounded-xl hover:bg-[#E51E26] dark:hover:bg-[#c8181f] transition-colors cursor-pointer active:scale-95"
              >
                {language === 'en' ? 'Close' : 'إغلاق'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
});
