import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import type { Language, SiteContent } from '../types/cms';
import {
  ALLOWED_CONTACT_METHODS,
  ALLOWED_SERVICE_CATEGORIES,
  validateInquiryInput,
} from '../lib/validation';
import { buildEmailLinks, isMobileUserAgent } from '../lib/emailRedirect';
import { apiUrl } from '../lib/apiBase';

interface ContactSectionProps {
  language: Language;
  contactSection: SiteContent['contactSection'];
  contactInfo: SiteContent['contactInfo'];
  preselectedService: string;
}

const SERVICE_AR_LABELS: Record<string, string> = {
  'Manpower & Warehousing': 'القوى العاملة والمستودعات',
  'Clothing Branding & Printing': 'تصميم وطباعة الملابس المؤسسية',
  'AC Maintenance': 'صيانة التكييف',
  'Deep Cleaning & Pest Control': 'التنظيف العميق ومكافحة الآفات',
  'Moving & Packing': 'النقل والتغليف',
  'Website Design': 'تصميم المواقع الإلكترونية',
  'Logo & Branding': 'تصميم الشعارات والهوية',
  'Video Editing & Graphic Design': 'مونتاج الفيديو والتصميم الجرافيكي',
  'AI Assistants & Chatbots': 'المساعدات الذكية وروبوتات المحادثة',
  Other: 'أخرى',
};

const METHOD_AR_LABELS: Record<string, string> = {
  Email: 'البريد الإلكتروني',
  Phone: 'الهاتف',
  WhatsApp: 'واتساب',
};

const WHATSAPP_COORDINATION_NUMBER = '96898707130';
const COORDINATION_EMAIL = 'info@apexenterprisehub.com';

function formatInquiryMessage(
  data: {
    fullName: string;
    companyName: string;
    email: string;
    phone: string;
    serviceCategory: string;
    preferredContactMethod: string;
    projectDetails: string;
  },
  language: Language,
): { message: string; subject: string } {
  const isAr = language === 'ar';
  const company = data.companyName.trim() || (isAr ? 'غير محدد' : 'N/A');
  const serviceLabel = isAr ? SERVICE_AR_LABELS[data.serviceCategory] || data.serviceCategory : data.serviceCategory;
  const methodLabel = isAr ? METHOD_AR_LABELS[data.preferredContactMethod] || data.preferredContactMethod : data.preferredContactMethod;

  const subject = isAr
    ? `طلب خدمة من أبيكس: ${data.fullName} (${serviceLabel})`
    : `Apex Enterprise Hub Inquiry: ${data.fullName} (${data.serviceCategory})`;

  const message = isAr
    ? [
        '📌 طلب خدمة جديد — أبيكس إنتربرايز هب',
        '----------------------------------------',
        `الاسم الكامل: ${data.fullName}`,
        `اسم الشركة: ${company}`,
        `البريد الإلكتروني: ${data.email}`,
        `الهاتف / واتساب: ${data.phone}`,
        `فئة الخدمة: ${serviceLabel}`,
        `طريقة التواصل المفضلة: ${methodLabel}`,
        '',
        'تفاصيل المشروع أو الطلب:',
        data.projectDetails,
      ].join('\n')
    : [
        'New Business Inquiry — Apex Enterprise Hub',
        '----------------------------------------',
        `Full Name: ${data.fullName}`,
        `Company: ${company}`,
        `Email: ${data.email}`,
        `Phone / WhatsApp: ${data.phone}`,
        `Service Category: ${data.serviceCategory}`,
        `Preferred Contact Method: ${data.preferredContactMethod}`,
        '',
        'Project Details:',
        data.projectDetails,
      ].join('\n');

  return { message, subject };
}

const DirectCoordinationDesk: React.FC<{
  language: Language;
  contactInfo: SiteContent['contactInfo'];
}> = React.memo(({ language, contactInfo }) => {
  const whatsappUrl = useMemo(
    () =>
      `https://wa.me/${WHATSAPP_COORDINATION_NUMBER}?text=${encodeURIComponent(
        language === 'en'
          ? 'Hello Apex Enterprise Hub, I would like to discuss a business inquiry.'
          : 'مرحباً أبيكس إنتربرايز هب، أرغب في مناقشة طلب خدمة.',
      )}`,
    [language],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className="lg:col-span-5 bg-[#17191D] text-white rounded-[26px] p-7 sm:p-8 border border-black/15 dark:border-white/[0.18] apex-lit-border"
    >
      <h3 className="font-display text-xl font-bold mb-2">
        {language === 'en' ? 'Direct Coordination Desk' : 'مكتب التنسيق المباشر'}
      </h3>
      <p className="text-sm text-[#D1D5DB] mb-8">
        {language === 'en'
          ? 'Reach out directly via phone, WhatsApp, or email for rapid assistance across Oman.'
          : 'تواصل معنا مباشرة عبر الهاتف أو واتساب أو البريد الإلكتروني للحصول على استجابة سريعة في عُمان.'}
      </p>

      <div className="space-y-5 border-t border-white/15 pt-6">
        <div className="flex items-start gap-3.5">
          <Phone className="w-4 h-4 text-[#E51E26] mt-1 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-white/60 mb-0.5">
              {language === 'en' ? 'Phone' : 'الهاتف'}
            </p>
            <a
              href={`tel:+${WHATSAPP_COORDINATION_NUMBER}`}
              dir="ltr"
              className="text-sm font-semibold text-white hover:text-[#E51E26] transition-colors inline-block"
            >
              +96898707130
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <MessageSquare className="w-4 h-4 text-[#E51E26] mt-1 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-white/60 mb-0.5">
              {language === 'en' ? 'WhatsApp' : 'واتساب'}
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-sm font-semibold text-white hover:text-[#E51E26] transition-colors inline-block"
            >
              +96898707130
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Mail className="w-4 h-4 text-[#E51E26] mt-1 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-white/60 mb-0.5">
              {language === 'en' ? 'Email' : 'البريد الإلكتروني'}
            </p>
            <a
              href={
                isMobileUserAgent()
                  ? `mailto:${COORDINATION_EMAIL}`
                  : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(COORDINATION_EMAIL)}`
              }
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-sm font-semibold text-white hover:text-[#E51E26] transition-colors inline-block break-all"
            >
              {COORDINATION_EMAIL}
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <MapPin className="w-4 h-4 text-[#E51E26] mt-1 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-white/60 mb-0.5">
              {language === 'en' ? 'Location' : 'الموقع'}
            </p>
            <p className="text-sm font-semibold text-white">
              {contactInfo.location[language]}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Clock className="w-4 h-4 text-[#E51E26] mt-1 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-white/60 mb-0.5">
              {language === 'en' ? 'Business Hours' : 'ساعات العمل'}
            </p>
            <p className="text-sm font-semibold text-white">
              {contactInfo.businessHours[language]}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-white/15">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-2xl transition-all active:scale-[0.98]"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span>
            {language === 'en' ? 'Chat on WhatsApp' : 'تحدث معنا عبر واتساب'}
          </span>
        </a>
      </div>
    </motion.div>
  );
});

export const ContactSection: React.FC<ContactSectionProps> = React.memo(({
  language,
  contactSection,
  contactInfo,
  preselectedService,
}) => {
  const renderedAtRef = useRef<number>(Date.now());
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceCategory, setServiceCategory] = useState<string>(ALLOWED_SERVICE_CATEGORIES[0]);
  const [preferredContactMethod, setPreferredContactMethod] = useState<string>('WhatsApp');
  const [projectDetails, setProjectDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Formatted redirect payload state for modal
  const [readyRedirect, setReadyRedirect] = useState<{
    whatsappHref: string;
    mailtoHref: string;
    gmailHref: string;
    outlookHref: string;
    copyText: string;
    summary: {
      fullName: string;
      serviceCategory: string;
      phone: string;
      email: string;
    };
  } | null>(null);

  useEffect(() => {
    if (preselectedService) {
      setServiceCategory(preselectedService);
    }
  }, [preselectedService]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const payload = {
      fullName,
      companyName,
      email,
      phone,
      serviceCategory,
      preferredContactMethod,
      projectDetails,
      website_url: honeypot,
      formRenderedAt: renderedAtRef.current,
    };

    const clientCheck = validateInquiryInput(payload);
    if (!clientCheck.valid) {
      setFieldErrors(clientCheck.errors);
      setErrorMessage(
        language === 'en'
          ? 'Please review the highlighted fields below.'
          : 'يرجى مراجعة الحقول الموضحة أدناه.',
      );
      return;
    }

    setFieldErrors({});

    const { message, subject } = formatInquiryMessage(
      {
        fullName,
        companyName,
        email,
        phone,
        serviceCategory,
        preferredContactMethod,
        projectDetails,
      },
      language,
    );

    const whatsappHref = `https://wa.me/${WHATSAPP_COORDINATION_NUMBER}?text=${encodeURIComponent(
      message,
    )}`;
    const emailLinks = buildEmailLinks({
      to: COORDINATION_EMAIL,
      subject,
      body: message,
    });

    // Persist inquiry in backend store in the background without blocking instant modal actions
    void fetch(apiUrl('/api/inquiries'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});

    setCopiedEmail(false);
    setReadyRedirect({
      whatsappHref,
      ...emailLinks,
      summary: {
        fullName,
        serviceCategory,
        phone,
        email,
      },
    });
  };

  const handleCopyEmailDetails = async () => {
    if (!readyRedirect) return;
    try {
      await navigator.clipboard.writeText(readyRedirect.copyText);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = readyRedirect.copyText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2500);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleResetForm = () => {
    setFullName('');
    setCompanyName('');
    setEmail('');
    setPhone('');
    setProjectDetails('');
    setHoneypot('');
    setCopiedEmail(false);
    renderedAtRef.current = Date.now();
    setReadyRedirect(null);
  };

  return (
    <section
      id="contact"
      className="scroll-mt-20 bg-[#F5F5F6] dark:bg-[#08090C] py-20 lg:py-28 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E51E26] mb-3">
            {language === 'en' ? 'CONTACT APEX' : 'تواصل معنا'}
          </p>
          <h2
            className="font-display font-extrabold text-[#17191D] dark:text-white tracking-tight leading-[1.12] mb-4"
            style={{
              fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)',
              textWrap: 'balance',
            }}
          >
            {contactSection.heading[language]}
          </h2>
          <p className="text-base text-[#5A606A] dark:text-[#9CA3AF] leading-relaxed">
            {contactSection.subtitle[language]}
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <DirectCoordinationDesk language={language} contactInfo={contactInfo} />

          {/* Validated Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26, delay: 0.05 }}
            className="lg:col-span-7 bg-white/95 dark:bg-[#17191D]/95 backdrop-blur-xl rounded-[26px] p-7 sm:p-9 border border-black/[0.1] dark:border-white/[0.18] apex-lit-border"
          >
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Hidden Honeypot Anti-Spam Field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_url">Website</label>
                <input
                  id="website_url"
                  name="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="inquiry-full-name"
                    className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {language === 'en' ? 'Full Name *' : 'الاسم الكامل *'}
                  </label>
                  <input
                    id="inquiry-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={language === 'en' ? 'Your full name' : 'أدخل اسمك الكامل'}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#E51E26] ${
                      fieldErrors.fullName ? 'border-[#E51E26]' : 'border-[#D1D5DB] dark:border-white/15'
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-[#E51E26]">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-company"
                    className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {language === 'en' ? 'Company Name' : 'اسم الشركة (اختياري)'}
                  </label>
                  <input
                    id="inquiry-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={language === 'en' ? 'Company or organization' : 'اسم الشركة أو المؤسسة'}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D1D5DB] dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="inquiry-email"
                    className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {language === 'en' ? 'Email Address *' : 'البريد الإلكتروني *'}
                  </label>
                  <input
                    id="inquiry-email"
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.om"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#E51E26] ${
                      fieldErrors.email ? 'border-[#E51E26]' : 'border-[#D1D5DB] dark:border-white/15'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-[#E51E26]">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-phone"
                    className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {language === 'en' ? 'Phone / WhatsApp *' : 'رقم الهاتف / واتساب *'}
                  </label>
                  <input
                    id="inquiry-phone"
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+968 9XXX XXXX"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#E51E26] ${
                      fieldErrors.phone ? 'border-[#E51E26]' : 'border-[#D1D5DB] dark:border-white/15'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-[#E51E26]">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="inquiry-service"
                    className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {language === 'en' ? 'Service Category *' : 'فئة الخدمة *'}
                  </label>
                  <select
                    id="inquiry-service"
                    value={serviceCategory}
                    onChange={(e) => setServiceCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D1D5DB] dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                  >
                    {ALLOWED_SERVICE_CATEGORIES.map((opt) => (
                      <option key={opt} value={opt}>
                        {language === 'ar' ? SERVICE_AR_LABELS[opt] || opt : opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-method"
                    className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {language === 'en' ? 'Preferred Contact Method *' : 'طريقة التواصل المفضلة *'}
                  </label>
                  <select
                    id="inquiry-method"
                    value={preferredContactMethod}
                    onChange={(e) => setPreferredContactMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D1D5DB] dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                  >
                    {ALLOWED_CONTACT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {language === 'ar' ? METHOD_AR_LABELS[method] || method : method}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="inquiry-details"
                  className="block text-xs font-bold text-[#17191D] dark:text-white/90 mb-1.5"
                >
                  {language === 'en' ? 'Project Details *' : 'تفاصيل المشروع أو الطلب *'}
                </label>
                <textarea
                  id="inquiry-details"
                  rows={4}
                  required
                  value={projectDetails}
                  onChange={(e) => setProjectDetails(e.target.value)}
                  placeholder={
                    language === 'en'
                      ? 'Describe your requirements, timeline, or location in Oman...'
                      : 'اشرح متطلباتك أو الجدول الزمني أو الموقع في عُمان...'
                  }
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#F9FAFB] dark:bg-[#0B0D13] text-[#17191D] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#E51E26] ${
                    fieldErrors.projectDetails ? 'border-[#E51E26]' : 'border-[#D1D5DB] dark:border-white/15'
                  }`}
                />
                {fieldErrors.projectDetails && (
                  <p className="mt-1 text-xs text-[#E51E26]">{fieldErrors.projectDetails}</p>
                )}
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-[#991B1B] dark:text-red-200 text-sm"
                >
                  <AlertCircle className="w-4 h-4 text-[#E51E26] dark:text-red-400 mt-0.5 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-2xl shadow-[0_12px_28px_-8px_rgba(229,30,38,0.48)] transition-all cursor-pointer"
              >
                {language === 'en' ? 'Submit Inquiry' : 'إرسال الطلب'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      </div>

      {/* Centered Confirmation Modal Popup with green checkmark & WhatsApp / Email direct actions */}
      <AnimatePresence>
        {readyRedirect && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="bg-white dark:bg-[#17191D] text-[#17191D] dark:text-white rounded-[28px] max-w-md w-full p-6 sm:p-8 shadow-2xl border border-black/[0.08] dark:border-white/15 text-center space-y-5"
            >
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 ring-8 ring-emerald-50 dark:ring-emerald-950/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold mb-1.5">
                  {language === 'en' ? 'Inquiry Ready to Send!' : 'طلبك جاهز للإرسال!'}
                </h3>
                <p className="text-xs sm:text-sm text-[#5A606A] dark:text-[#D1D5DB] leading-relaxed">
                  {language === 'en'
                    ? 'Your inquiry details are structured and ready. Choose your preferred channel to send directly to Apex Enterprise Hub:'
                    : 'تم تجهيز تفاصيل طلبك بنجاح. اختر طريقتك المفضلة للإرسال مباشرة إلى مكتب التنسيق في أبيكس:'}
                </p>
              </div>

              {/* Inquiry Summary Tag */}
              <div className="bg-[#F8F9FA] dark:bg-[#0E1015] rounded-xl p-3.5 text-start border border-black/5 dark:border-white/10 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-black/60 dark:text-white/60">
                    {language === 'en' ? 'Client' : 'العميل'}:
                  </span>
                  <span className="font-bold">{readyRedirect.summary.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/60 dark:text-white/60">
                    {language === 'en' ? 'Service' : 'الخدمة'}:
                  </span>
                  <span className="font-semibold text-[#E51E26]">{readyRedirect.summary.serviceCategory}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/60 dark:text-white/60">
                    {language === 'en' ? 'Phone' : 'الهاتف'}:
                  </span>
                  <span dir="ltr" className="font-mono">{readyRedirect.summary.phone}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-1">
                <a
                  href={readyRedirect.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="contact-send-whatsapp-btn"
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-4 bg-[#25D366] hover:bg-[#20ba5a] !text-white rounded-xl text-sm font-bold shadow-md transition-all active:scale-[0.98]"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span className="!text-white">
                    {language === 'en' ? 'Send via WhatsApp' : 'إرسال عبر واتساب'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <a
                  href={isMobileUserAgent() ? readyRedirect.mailtoHref : readyRedirect.gmailHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="contact-send-email-btn"
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-4 bg-[#17191D] hover:bg-[#E51E26] dark:bg-[#242833] dark:hover:bg-[#E51E26] !text-white rounded-xl text-sm font-bold shadow-sm transition-all active:scale-[0.98]"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span className="!text-white">
                    {language === 'en'
                      ? isMobileUserAgent()
                        ? 'Send via Email'
                        : 'Send via Email (Gmail)'
                      : isMobileUserAgent()
                        ? 'إرسال عبر البريد الإلكتروني'
                        : 'إرسال عبر البريد (Gmail)'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                {/* Additional Windows / Desktop Mailbox & Clipboard Options */}
                <div
                  data-testid="contact-email-alternatives"
                  className="grid grid-cols-3 gap-2 pt-0.5"
                >
                  <a
                    href={readyRedirect.mailtoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="contact-email-mailto"
                    className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-black/[0.1] dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0E1015] text-[11.5px] font-semibold text-[#17191D] dark:text-white/90 hover:border-[#E51E26] transition-colors"
                  >
                    <Mail className="w-3 h-3 text-[#E51E26] shrink-0" />
                    <span>{language === 'en' ? 'Mail App' : 'تطبيق البريد'}</span>
                  </a>
                  <a
                    href={readyRedirect.outlookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="contact-email-outlook"
                    className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-black/[0.1] dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0E1015] text-[11.5px] font-semibold text-[#17191D] dark:text-white/90 hover:border-[#E51E26] transition-colors"
                  >
                    <ExternalLink className="w-3 h-3 text-[#E51E26] shrink-0" />
                    <span>{language === 'en' ? 'Outlook' : 'Outlook'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmailDetails()}
                    data-testid="contact-email-copy"
                    className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-black/[0.1] dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0E1015] text-[11.5px] font-semibold text-[#17191D] dark:text-white/90 hover:border-[#E51E26] transition-colors cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="text-emerald-600">
                          {language === 'en' ? 'Copied' : 'تم النسخ'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#E51E26] shrink-0" />
                        <span>{language === 'en' ? 'Copy Text' : 'نسخ النص'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-black/5 dark:border-white/10">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="text-xs text-[#5A606A] dark:text-[#9CA3AF] hover:text-[#17191D] dark:hover:text-white underline cursor-pointer"
                >
                  {language === 'en' ? 'Close & Clear Form' : 'إغلاق ومسح النموذج'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
});