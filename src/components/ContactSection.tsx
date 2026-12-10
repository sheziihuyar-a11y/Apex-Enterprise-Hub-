import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Phone, Mail, MapPin, Clock, MessageSquare, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Language, SiteContent } from '../types/cms';
import {
  ALLOWED_CONTACT_METHODS,
  ALLOWED_SERVICE_CATEGORIES,
  buildWhatsAppUrl,
  validateInquiryInput,
} from '../lib/validation';
import { apiUrl, parseJsonSafe } from '../lib/apiBase';
import { submitToAppsScript } from '../lib/appsScriptClient';
import { saveLocalInquiry } from '../lib/localFallbackStore';
import type { InquiryRecord } from '../types/cms';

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

const DirectCoordinationDesk: React.FC<{
  language: Language;
  contactInfo: SiteContent['contactInfo'];
}> = React.memo(({ language, contactInfo }) => {
  const whatsappUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        contactInfo.whatsapp,
        language === 'en'
          ? 'Hello Apex Enterprise Hub, I would like to discuss a business inquiry.'
          : 'مرحباً أبيكس إنتربرايز هب، أرغب في مناقشة طلب خدمة.',
      ),
    [contactInfo.whatsapp, language],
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
              href={`tel:${contactInfo.phone.replace(/\s+/g, '')}`}
              dir="ltr"
              className="text-sm font-semibold text-white hover:text-[#E51E26] transition-colors inline-block"
            >
              {contactInfo.phone}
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
              href={whatsappUrl || '#contact'}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-sm font-semibold text-white hover:text-[#E51E26] transition-colors inline-block"
            >
              {contactInfo.whatsapp}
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
              href={`mailto:${contactInfo.email}`}
              dir="ltr"
              className="text-sm font-semibold text-white hover:text-[#E51E26] transition-colors inline-block break-all"
            >
              {contactInfo.email}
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

      {whatsappUrl && (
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
      )}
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
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [serverMessage, setServerMessage] = useState('');
  const [staticForwardLinks, setStaticForwardLinks] = useState<{
    mailtoHref: string;
    whatsappHref: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedService) {
      setServiceCategory(preselectedService);
    }
  }, [preselectedService]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerMessage('');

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
      setSubmitState('error');
      setServerMessage(
        language === 'en'
          ? 'Please review the highlighted fields below.'
          : 'يرجى مراجعة الحقول الموضحة أدناه.',
      );
      return;
    }

    setFieldErrors({});
    setStaticForwardLinks(null);
    setSubmitState('submitting');

    const saveWithoutNode = async () => {
      const saved = saveLocalInquiry({
        fullName,
        companyName,
        email,
        phone,
        serviceCategory,
        preferredContactMethod: preferredContactMethod as InquiryRecord['preferredContactMethod'],
        projectDetails,
      });

      const scriptResult = await submitToAppsScript({
        action: 'inquiry',
        id: saved.id,
        submittedAt: saved.createdAt,
        source: 'contact_form',
        fullName: saved.fullName,
        companyName: saved.companyName,
        email: saved.email,
        phone: saved.phone,
        serviceCategory: saved.serviceCategory,
        preferredContactMethod: saved.preferredContactMethod,
        projectDetails: saved.projectDetails,
        recipientEmail: contactInfo.email,
      });

      const summaryLines = [
        `Ref: ${saved.id}`,
        `Name: ${saved.fullName}`,
        ...(saved.companyName ? [`Company: ${saved.companyName}`] : []),
        `Email: ${saved.email}`,
        `Phone / WhatsApp: ${saved.phone}`,
        `Service: ${saved.serviceCategory}`,
        `Preferred Contact: ${saved.preferredContactMethod}`,
        `Details: ${saved.projectDetails}`,
      ].join('\n');

      setStaticForwardLinks({
        mailtoHref: `mailto:${encodeURIComponent(contactInfo.email)}?subject=${encodeURIComponent(`Apex Inquiry: ${saved.fullName} (${saved.serviceCategory})`)}&body=${encodeURIComponent(summaryLines)}`,
        whatsappHref: buildWhatsAppUrl(contactInfo.phone, summaryLines),
      });
      setSubmitState('success');
      if (scriptResult.configured && scriptResult.delivered) {
        setServerMessage(
          language === 'en'
            ? 'Thank you! Your inquiry was sent directly to Apex Enterprise Hub (Google Sheet & Gmail) without any server delay.'
            : 'شكراً لتواصلك معنا! تم إرسال طلبك مباشرة إلى أبيكس (Google Sheet وGmail) بنجاح.',
        );
      } else {
        setServerMessage(
          language === 'en'
            ? 'Saved locally on this browser. You can also send it directly via Email/Gmail or WhatsApp, or export it from the Admin Portal.'
            : 'تم حفظ طلبك محلياً في هذا المتصفح. يمكنك أيضاً إرساله مباشرة عبر البريد الإلكتروني (Gmail) أو واتساب، أو تصديره من لوحة التحكم.',
        );
      }
      setFullName('');
      setCompanyName('');
      setEmail('');
      setPhone('');
      setProjectDetails('');
      setHoneypot('');
      renderedAtRef.current = Date.now();
    };

    try {
      const res = await fetch(apiUrl('/api/inquiries'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseJsonSafe<{
        error?: string;
        errors?: Record<string, string>;
        message?: string;
      }>(res);

      if (!data) {
        await saveWithoutNode();
        return;
      }

      if (!res.ok) {
        setSubmitState('error');
        if (data.errors) setFieldErrors(data.errors);
        setServerMessage(
          data.error ||
            (language === 'en'
              ? 'Unable to submit your inquiry right now.'
              : 'تعذر إرسال طلبك في الوقت الحالي.'),
        );
        return;
      }

      setSubmitState('success');
      setServerMessage(
        language === 'en'
          ? 'Thank you. Your inquiry has been received and saved for our coordination team.'
          : 'شكراً لتواصلك معنا. تم استلام طلبك بنجاح وسيقوم فريقنا بمراجعته والتواصل معك.',
      );
      setFullName('');
      setCompanyName('');
      setEmail('');
      setPhone('');
      setProjectDetails('');
      setHoneypot('');
      renderedAtRef.current = Date.now();
    } catch {
      await saveWithoutNode();
    }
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
          {/* Memoized Left Column: typing in the form no longer re-renders this desk card */}
          <DirectCoordinationDesk language={language} contactInfo={contactInfo} />

          {/* Right Column: Validated Glass Inquiry Form */}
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

              {submitState === 'success' && serverMessage && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-sm space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    <span>{serverMessage}</span>
                  </div>
                  {staticForwardLinks && (
                    <div className="flex flex-wrap gap-2 ps-6">
                      <a
                        href={staticForwardLinks.mailtoHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#17191D] text-[#17191D] dark:text-white border border-emerald-300 dark:border-emerald-500/40 hover:border-[#E51E26]"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#E51E26]" aria-hidden="true" />
                        <span>{language === 'en' ? 'Send via Email / Gmail' : 'إرسال عبر البريد (Gmail)'}</span>
                      </a>
                      {staticForwardLinks.whatsappHref && (
                        <a
                          href={staticForwardLinks.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#17191D] text-white hover:bg-[#E51E26]"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{language === 'en' ? 'Send via WhatsApp' : 'إرسال عبر واتساب'}</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              {submitState === 'error' && serverMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-[#991B1B] dark:text-red-200 text-sm"
                >
                  <AlertCircle className="w-4 h-4 text-[#E51E26] dark:text-red-400 mt-0.5 shrink-0" />
                  <span>{serverMessage}</span>
                </div>
              )}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                disabled={submitState === 'submitting'}
                className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-60 rounded-2xl shadow-[0_12px_28px_-8px_rgba(229,30,38,0.48)] transition-colors cursor-pointer"
              >
                {submitState === 'submitting'
                  ? language === 'en'
                    ? 'Submitting...'
                    : 'جاري الإرسال...'
                  : language === 'en'
                    ? 'Submit Inquiry'
                    : 'إرسال الطلب'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
});
