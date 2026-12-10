import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Upload,
  AlertCircle,
  X,
  Globe,
} from 'lucide-react';
import type { Language, ServiceCategory, SiteContent } from '../types/cms';
import {
  EXPERIENCE_YEAR_OPTIONS,
  GENERAL_APPLICATION_OPTION,
  JOB_OPENINGS,
  NATIONALITY_OPTIONS,
  OMAN_LOCATION_OPTIONS,
  OMAN_PRESENCE_OPTIONS,
  VISA_STATUS_OPTIONS,
} from '../data/jobOpenings';
import {
  MAX_CV_FILE_BYTES,
  buildWhatsAppUrl,
  formatFileSize,
  getCvExtension,
  sanitizeCvFileName,
  validateJobApplicationInput,
} from '../lib/validation';
import { apiUrl, parseJsonSafe } from '../lib/apiBase';
import { buildAppsScriptJobPayload, submitToAppsScript } from '../lib/appsScriptClient';
import { saveLocalJobApplication } from '../lib/localFallbackStore';

interface CareersPageProps {
  language: Language;
  contactInfo: SiteContent['contactInfo'];
  onBackHome: () => void;
}

const OTHER_ROLE_VALUE = '__other__';
const OTHER_NATIONALITY_VALUE = '__other_nationality__';

export const CareersPage: React.FC<CareersPageProps> = ({
  language,
  contactInfo,
  onBackHome,
}) => {
  const isAr = language === 'ar';
  const renderedAtRef = useRef<number>(Date.now());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  const [divisionFilter, setDivisionFilter] = useState<'all' | ServiceCategory>('all');
  const [dragOver, setDragOver] = useState(false);

  const [fullName, setFullName] = useState('');
  const [nationalityOption, setNationalityOption] = useState<string>(NATIONALITY_OPTIONS[0].value);
  const [customNationality, setCustomNationality] = useState('');
  const [omanPresence, setOmanPresence] = useState<'In Oman' | 'Outside Oman'>('In Oman');
  const [outsideLocation, setOutsideLocation] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState(OMAN_LOCATION_OPTIONS[0].value);
  const [visaStatus, setVisaStatus] = useState(VISA_STATUS_OPTIONS[0].value);
  const [selectedPositionOption, setSelectedPositionOption] = useState<string>(
    JOB_OPENINGS[0].title.en,
  );
  const [customPosition, setCustomPosition] = useState('');
  const [experienceYears, setExperienceYears] = useState(EXPERIENCE_YEAR_OPTIONS[1].value);
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [cvFileName, setCvFileName] = useState('');
  const [cvFileSize, setCvFileSize] = useState(0);
  const [cvDataUrl, setCvDataUrl] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    position: string;
    cvOriginalName: string;
    isStaticLocal?: boolean;
    appsScriptDelivered?: boolean;
    mailtoHref?: string;
    whatsappHref?: string;
  } | null>(null);

  const filteredOpenings = useMemo(() => {
    if (divisionFilter === 'all') return JOB_OPENINGS;
    return JOB_OPENINGS.filter((role) => role.division === divisionFilter);
  }, [divisionFilter]);

  const effectivePosition =
    selectedPositionOption === OTHER_ROLE_VALUE
      ? customPosition.trim()
      : selectedPositionOption;

  const effectiveNationality =
    nationalityOption === OTHER_NATIONALITY_VALUE
      ? customNationality.trim()
      : nationalityOption;

  const effectiveLocation = omanPresence === 'Outside Oman' ? outsideLocation.trim() : location;

  const handleOmanPresenceChange = (nextPresence: 'In Oman' | 'Outside Oman') => {
    setOmanPresence(nextPresence);
    setFieldErrors((prev) => ({ ...prev, omanPresence: '', location: '' }));
    if (nextPresence === 'Outside Oman') {
      setVisaStatus('Requires Employment Visa Sponsorship');
    } else if (visaStatus === 'Requires Employment Visa Sponsorship') {
      setVisaStatus(
        nationalityOption === 'Omani'
          ? VISA_STATUS_OPTIONS[0].value
          : VISA_STATUS_OPTIONS[1].value,
      );
    }
  };

  const handleSelectOpening = (roleTitleEn: string) => {
    setSelectedPositionOption(roleTitleEn);
    setSubmittedRecord(null);
    setFieldErrors((prev) => ({ ...prev, position: '' }));
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const processCvFile = (file: File | null | undefined) => {
    if (!file) return;
    setServerError('');
    const safeName = sanitizeCvFileName(file.name);
    const ext = getCvExtension(safeName);
    if (!ext) {
      setFieldErrors((prev) => ({
        ...prev,
        cv: isAr
          ? 'يرجى إرفاق السيرة الذاتية بصيغة PDF أو DOC أو DOCX فقط.'
          : 'Please attach your CV in PDF, DOC, or DOCX format only.',
      }));
      return;
    }

    if (file.size <= 0 || file.size > MAX_CV_FILE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        cv: isAr
          ? 'يجب أن يكون حجم ملف السيرة الذاتية بين 1 بايت و 5 ميجابايت.'
          : 'CV file size must be between 1 byte and 5 MB.',
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:')) {
        setFieldErrors((prev) => ({
          ...prev,
          cv: isAr ? 'تعذر قراءة الملف المختار.' : 'Could not read the selected file.',
        }));
        return;
      }
      setCvFileName(safeName);
      setCvFileSize(file.size);
      setCvDataUrl(result);
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.cv;
        return next;
      });
    };
    reader.onerror = () => {
      setFieldErrors((prev) => ({
        ...prev,
        cv: isAr ? 'تعذر قراءة الملف المختار.' : 'Failed to read selected CV file.',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearCv = () => {
    setCvFileName('');
    setCvFileSize(0);
    setCvDataUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    const payload = {
      fullName,
      nationality: effectiveNationality,
      omanPresence,
      email,
      phone,
      location: effectiveLocation,
      visaStatus,
      position: effectivePosition,
      experienceYears,
      portfolioUrl,
      coverNote,
      cvOriginalName: cvFileName,
      cvSizeBytes: cvFileSize,
      cvDataUrl,
      website_url: honeypot,
      formRenderedAt: renderedAtRef.current,
    };

    const validation = validateJobApplicationInput(payload);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      if (validation.errors.form) {
        setServerError(validation.errors.form);
      }
      return;
    }

    if (!cvDataUrl) {
      setFieldErrors((prev) => ({
        ...prev,
        cv: isAr
          ? 'يرجى إرفاق ملف السيرة الذاتية قبل الإرسال.'
          : 'Please upload your CV before submitting.',
      }));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const saveWithoutNode = async () => {
      const saved = await saveLocalJobApplication(
        {
          fullName,
          nationality: effectiveNationality,
          omanPresence,
          email,
          phone,
          location: effectiveLocation,
          visaStatus,
          position: effectivePosition,
          experienceYears,
          portfolioUrl,
          coverNote,
          cvOriginalName: cvFileName,
          cvSizeBytes: cvFileSize,
        },
        cvDataUrl,
      );

      const scriptPayload = buildAppsScriptJobPayload(
        {
          id: saved.id,
          submittedAt: saved.createdAt,
          source: 'careers_page',
          fullName: saved.fullName,
          nationality: saved.nationality,
          omanPresence: saved.omanPresence,
          location: saved.location,
          visaStatus: saved.visaStatus,
          email: saved.email,
          phone: saved.phone,
          position: saved.position,
          experienceYears: saved.experienceYears,
          portfolioUrl: saved.portfolioUrl,
          coverNote: saved.coverNote,
          cvOriginalName: saved.cvOriginalName,
          cvSizeBytes: saved.cvSizeBytes,
          recipientEmail: contactInfo.email,
        },
        cvDataUrl,
      );
      const scriptResult = await submitToAppsScript(scriptPayload);

      const summaryLines = [
        `Application Ref: ${saved.id}`,
        `Name: ${saved.fullName}`,
        `Nationality: ${saved.nationality}`,
        `Location Status: ${saved.omanPresence} (${saved.location})`,
        `Visa Status: ${saved.visaStatus}`,
        `Position: ${saved.position}`,
        `Experience: ${saved.experienceYears}`,
        `Email: ${saved.email}`,
        `Phone / WhatsApp: ${saved.phone}`,
        ...(saved.portfolioUrl ? [`Portfolio: ${saved.portfolioUrl}`] : []),
        `CV Filename: ${saved.cvOriginalName}`,
        `Skills & Note: ${saved.coverNote}`,
      ].join('\n');

      setSubmittedRecord({
        id: saved.id,
        position: saved.position,
        cvOriginalName: saved.cvOriginalName,
        isStaticLocal: true,
        appsScriptDelivered: Boolean(scriptResult.configured && scriptResult.delivered),
        mailtoHref: `mailto:${encodeURIComponent(contactInfo.email)}?subject=${encodeURIComponent(`Job Application: ${saved.fullName} — ${saved.position}`)}&body=${encodeURIComponent(summaryLines)}`,
        whatsappHref: buildWhatsAppUrl(contactInfo.phone, summaryLines),
      });
      setFullName('');
      setNationalityOption(NATIONALITY_OPTIONS[0].value);
      setCustomNationality('');
      setOmanPresence('In Oman');
      setOutsideLocation('');
      setLocation(OMAN_LOCATION_OPTIONS[0].value);
      setVisaStatus(VISA_STATUS_OPTIONS[0].value);
      setEmail('');
      setPhone('');
      setPortfolioUrl('');
      setCoverNote('');
      setCustomPosition('');
      handleClearCv();
      renderedAtRef.current = Date.now();
    };

    try {
      const res = await fetch(apiUrl('/api/job-applications'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseJsonSafe<{
        id?: string;
        error?: string;
        errors?: Record<string, string>;
      }>(res);

      if (!data) {
        await saveWithoutNode();
        return;
      }

      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setServerError(
          data.error ||
            (isAr
              ? 'يرجى التحقق من الحقول المحددة والمحاولة مجدداً.'
              : 'Please verify your application details and try again.'),
        );
        return;
      }

      setSubmittedRecord({
        id: data.id || `APP-${Date.now()}`,
        position: effectivePosition,
        cvOriginalName: cvFileName,
      });
      setFullName('');
      setNationalityOption(NATIONALITY_OPTIONS[0].value);
      setCustomNationality('');
      setOmanPresence('In Oman');
      setOutsideLocation('');
      setLocation(OMAN_LOCATION_OPTIONS[0].value);
      setVisaStatus(VISA_STATUS_OPTIONS[0].value);
      setEmail('');
      setPhone('');
      setPortfolioUrl('');
      setCoverNote('');
      setCustomPosition('');
      handleClearCv();
      renderedAtRef.current = Date.now();
    } catch {
      await saveWithoutNode();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-24 sm:pt-28 pb-20">
      {/* Page Hero & Division Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 border-b border-black/[0.08] dark:border-white/[0.1]">
        <div className="mb-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#5A606A] dark:text-white/75 hover:text-[#E51E26] dark:hover:text-[#FF6B71] transition-colors cursor-pointer"
          >
            <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />
            <span>{isAr ? 'العودة إلى الصفحة الرئيسية' : 'Back to Home'}</span>
          </button>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E51E26]">
              {isAr ? 'الوظائف في أبيكس إنتربرايز هب — عُمان' : 'Careers at Apex Enterprise Hub · Oman'}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#17191D] dark:text-white leading-[1.1]">
              {isAr
                ? 'ابنِ مسيرتك المهنية مع فريق يجمع بين التنفيذ الميداني والحلول الرقمية'
                : 'Build Your Career Across Field Operations & Digital Innovation'}
            </h1>
            <p className="text-base sm:text-lg text-[#4B5563] dark:text-[#D1D5DB] max-w-2xl leading-relaxed">
              {isAr
                ? 'نبحث عن كفاءات موثوقة في مسقط ومختلف محافظات السلطنة للانضمام إلى فرق الصيانة واللوجستيات والملابس المؤسسية، إلى جانب مطوري الويب والمصممين وأخصائيي الذكاء الاصطناعي.'
                : 'We hire dependable technicians, logistics coordinators, branding specialists, software developers, and AI talent across Muscat and Oman. Explore open positions below or submit your CV directly.'}
            </p>
          </div>

          <div className="lg:col-span-4 flex lg:justify-end">
            <button
              type="button"
              onClick={() => formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-2xl shadow-[0_12px_28px_-8px_rgba(229,30,38,0.5)] transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Briefcase className="w-4 h-4" aria-hidden="true" />
              <span>{isAr ? 'قدّم على وظيفة الآن' : 'Apply Now'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Open Roles Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-black/[0.08] dark:border-white/[0.1]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17191D] dark:text-white tracking-tight">
              {isAr ? 'الفرص الوظيفية المتاحة' : 'Open Positions'}
            </h2>
            <p className="text-sm text-[#5A606A] dark:text-[#D1D5DB] mt-1">
              {isAr
                ? 'اختر الوظيفة المناسبة لتعبئة نموذج التقديم مباشرة باسم الدور.'
                : 'Select any role below to pre-fill your application form automatically.'}
            </p>
          </div>

          <div
            role="group"
            aria-label={isAr ? 'تصفية الوظائف حسب القسم' : 'Filter open roles by division'}
            className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.1]"
          >
            {(
              [
                { id: 'all', en: `All Roles (${JOB_OPENINGS.length})`, ar: `جميع الوظائف (${JOB_OPENINGS.length})` },
                { id: 'physical', en: 'Physical & Field', ar: 'العمليات الميدانية' },
                { id: 'digital', en: 'Digital, Design & AI', ar: 'الرقمنة والذكاء الاصطناعي' },
              ] as const
            ).map((tab) => {
              const active = divisionFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDivisionFilter(tab.id)}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#17191D] dark:bg-[#E51E26] text-white'
                      : 'text-[#374151] dark:text-white/75 hover:text-[#E51E26]'
                  }`}
                >
                  {isAr ? tab.ar : tab.en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOpenings.map((opening) => {
            const isSelected = selectedPositionOption === opening.title.en;
            return (
              <motion.article
                key={opening.id}
                layout
                className={`rounded-[24px] p-6 border transition-all flex flex-col justify-between gap-5 bg-white dark:bg-[#14171E] ${
                  isSelected
                    ? 'border-[#E51E26] ring-1 ring-[#E51E26]/30'
                    : 'border-black/[0.08] dark:border-white/[0.14] hover:border-[#E51E26]/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                    <span className="font-mono tabular-nums text-[#E51E26]">{opening.number}</span>
                    <span className="text-[#5A606A] dark:text-white/65">
                      {opening.employmentType[language]}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-[#17191D] dark:text-white leading-snug">
                    {opening.title[language]}
                  </h3>

                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A606A] dark:text-white/70">
                    <MapPin className="w-3.5 h-3.5 text-[#E51E26] shrink-0" aria-hidden="true" />
                    <span>{opening.location[language]}</span>
                  </p>

                  <p className="text-sm text-[#4B5563] dark:text-[#D1D5DB] leading-relaxed">
                    {opening.summary[language]}
                  </p>

                  <ul className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-xs text-[#374151] dark:text-white/75">
                    {opening.requirements[language].map((req) => (
                      <li key={req} className="flex items-start gap-2">
                        <span className="text-[#E51E26] font-bold">·</span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectOpening(opening.title.en)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#E51E26] text-white'
                      : 'bg-[#F5F5F6] dark:bg-white/[0.08] text-[#17191D] dark:text-white hover:bg-[#E51E26] hover:text-white'
                  }`}
                >
                  <span>{isAr ? 'التقديم لهذه الوظيفة' : 'Apply for this Role'}</span>
                  <ArrowRight className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Candidate Application Section */}
      <section
        id="careers-application-form"
        ref={formSectionRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 scroll-mt-24 lg:scroll-mt-28"
      >
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Recruitment Process & HR Desk */}
          <aside className="lg:col-span-4 bg-[#17191D] text-white rounded-[26px] p-7 sm:p-8 border border-black/15 dark:border-white/[0.18] apex-lit-border space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E51E26] mb-2">
                {isAr ? 'عملية التوظيف' : 'Hiring Process'}
              </p>
              <h2 className="font-display text-xl font-extrabold">
                {isAr ? 'كيف نراجع طلبك' : 'What Happens After You Apply'}
              </h2>
            </div>

            <ol className="space-y-4 border-t border-white/15 pt-5 text-sm">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#E51E26] pt-0.5 tabular-nums">
                  01
                </span>
                <div>
                  <p className="font-semibold">
                    {isAr ? 'مراجعة السيرة الذاتية' : 'CV & Profile Screening'}
                  </p>
                  <p className="text-xs text-[#D1D5DB] mt-0.5">
                    {isAr
                      ? 'يراجع فريق الموارد البشرية ملفك وخبرتك وموقعك في عُمان.'
                      : 'Our HR & division leads review your CV, hands-on skills, and availability in Oman.'}
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#E51E26] pt-0.5 tabular-nums">
                  02
                </span>
                <div>
                  <p className="font-semibold">
                    {isAr ? 'مقابلة فنية أو عملية' : 'Skills & Practical Call'}
                  </p>
                  <p className="text-xs text-[#D1D5DB] mt-0.5">
                    {isAr
                      ? 'يتواصل معك المختص لمناقشة الخبرة العملية أو نماذج الأعمال.'
                      : 'Shortlisted applicants receive a direct call or WhatsApp schedule within 3–5 business days.'}
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#E51E26] pt-0.5 tabular-nums">
                  03
                </span>
                <div>
                  <p className="font-semibold">
                    {isAr ? 'العرض الوظيفي والانضمام' : 'Offer & Onboarding'}
                  </p>
                  <p className="text-xs text-[#D1D5DB] mt-0.5">
                    {isAr
                      ? 'عرض واضح وتجهيز إجراءات العمل أو نقل الكفالة في السلطنة.'
                      : 'Transparent offer letter and structured onboarding with your team.'}
                  </p>
                </div>
              </li>
            </ol>

            <div className="border-t border-white/15 pt-5 space-y-2.5 text-xs text-[#D1D5DB]">
              <p className="font-semibold text-white">
                {isAr ? 'تواصل الموارد البشرية' : 'Recruitment Desk'}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#E51E26]" aria-hidden="true" />
                <span dir="ltr">{contactInfo.email}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#E51E26]" aria-hidden="true" />
                <span dir="ltr">{contactInfo.phone}</span>
              </p>
            </div>
          </aside>

          {/* Application Form Card */}
          <div className="lg:col-span-8 bg-white dark:bg-[#14171E] rounded-[26px] p-6 sm:p-8 border border-black/[0.08] dark:border-white/[0.14]">
            {submittedRecord ? (
              <div
                role="status"
                data-testid="job-application-success"
                className="py-10 px-4 text-center space-y-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-extrabold text-[#17191D] dark:text-white">
                  {isAr ? 'تم استلام طلب التوظيف بنجاح' : 'Job Application Submitted'}
                </h2>
                <p className="text-sm text-[#4B5563] dark:text-[#D1D5DB] max-w-lg mx-auto leading-relaxed">
                  {isAr
                    ? `شكراً لتقديمك على وظيفة (${submittedRecord.position}). تم حفظ سيرتك الذاتية (${submittedRecord.cvOriginalName}) وسيتواصل معك فريق الموارد البشرية في حال مطابقة المؤهلات.`
                    : `Thank you for applying for "${submittedRecord.position}". Your CV (${submittedRecord.cvOriginalName}) has been securely saved for HR review.`}
                </p>
                <p className="text-xs font-mono tabular-nums text-[#5A606A] dark:text-white/60">
                  {isAr ? 'رقم المرجع:' : 'Application Reference:'} {submittedRecord.id}
                </p>
                {submittedRecord.isStaticLocal && (
                  <div className="pt-2 space-y-2.5">
                    <p className="text-xs text-[#5A606A] dark:text-[#D1D5DB] max-w-md mx-auto">
                      {submittedRecord.appsScriptDelivered
                        ? isAr
                          ? 'تم إرسال طلبك وسيرتك الذاتية مباشرة إلى Google Sheet وGmail وGoogle Drive الخاص بفريق التوظيف.'
                          : 'Your application and CV were delivered directly to our Google Sheet, Drive, and Gmail recruitment inbox without a backend server.'
                        : isAr
                          ? 'تم حفظ طلبك وسيرتك الذاتية في هذا المتصفح (وضع بدون خادم). يمكنك إرسال الطلب الآن عبر البريد أو واتساب، كما يمكن للإدارة رفعه مباشرة إلى Google Drive أو Gmail من لوحة التحكم.'
                          : 'Saved in browser storage (serverless mode). You can also forward your application via Email/Gmail or WhatsApp, or export the CV directly to Google Drive/Gmail from Admin Portal.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {submittedRecord.mailtoHref && (
                        <a
                          href={submittedRecord.mailtoHref}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-black/[0.12] dark:border-white/20 text-[#17191D] dark:text-white hover:border-[#E51E26]"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#E51E26]" aria-hidden="true" />
                          <span>{isAr ? 'إرسال عبر البريد (Gmail)' : 'Send via Email / Gmail'}</span>
                        </a>
                      )}
                      {submittedRecord.whatsappHref && (
                        <a
                          href={submittedRecord.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#17191D] dark:bg-white/10 text-white hover:bg-[#E51E26]"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isAr ? 'إرسال عبر واتساب' : 'Send via WhatsApp'}</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSubmittedRecord(null)}
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-xl transition-colors cursor-pointer"
                  >
                    {isAr ? 'تقديم طلب لوظيفة أخرى' : 'Submit Another Application'}
                  </button>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="px-5 py-2.5 text-xs font-semibold text-[#17191D] dark:text-white border border-black/[0.12] dark:border-white/20 hover:border-[#E51E26] rounded-xl transition-colors cursor-pointer"
                  >
                    {isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="border-b border-black/[0.08] dark:border-white/[0.1] pb-4">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#17191D] dark:text-white">
                    {isAr ? 'نموذج التقديم الوظيفي' : 'Candidate Application Form'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5A606A] dark:text-[#D1D5DB] mt-1">
                    {isAr
                      ? 'أدخل بياناتك الكاملة وأرفق سيرتك الذاتية بصيغة PDF أو Word (حتى 5 ميجابايت).'
                      : 'Complete your profile details below and attach your CV in PDF, DOC, or DOCX format (max 5 MB).'}
                  </p>
                </div>

                {/* Honeypot anti-spam trap */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="job-website-url">Website</label>
                  <input
                    id="job-website-url"
                    name="website_url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="job-full-name"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'الاسم الكامل *' : 'Full Name *'}
                    </label>
                    <input
                      id="job-full-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={isAr ? 'مثال: سالم الحارثي' : 'e.g. Salim Al Harthy'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    />
                    {fieldErrors.fullName && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="job-nationality"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'الجنسية *' : 'Nationality *'}
                    </label>
                    <select
                      id="job-nationality"
                      value={nationalityOption}
                      onChange={(e) => {
                        const nextNat = e.target.value;
                        setNationalityOption(nextNat);
                        setFieldErrors((prev) => ({ ...prev, nationality: '' }));
                        if (omanPresence === 'In Oman') {
                          if (nextNat === 'Omani') {
                            setVisaStatus(VISA_STATUS_OPTIONS[0].value);
                          } else if (visaStatus === VISA_STATUS_OPTIONS[0].value) {
                            setVisaStatus(VISA_STATUS_OPTIONS[1].value);
                          }
                        }
                      }}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    >
                      {NATIONALITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.ar : opt.en}
                        </option>
                      ))}
                      <option value={OTHER_NATIONALITY_VALUE}>
                        {isAr ? 'جنسية أخرى (تحديد)...' : 'Other Nationality (Specify)'}
                      </option>
                    </select>
                    {fieldErrors.nationality && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.nationality}</p>
                    )}
                  </div>

                  {nationalityOption === OTHER_NATIONALITY_VALUE && (
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="job-custom-nationality"
                        className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                      >
                        {isAr ? 'اكتب جنسيتك *' : 'Specify Your Nationality *'}
                      </label>
                      <input
                        id="job-custom-nationality"
                        type="text"
                        required
                        value={customNationality}
                        onChange={(e) => setCustomNationality(e.target.value)}
                        placeholder={
                          isAr
                            ? 'مثال: تونسي، ماليزي، كيني...'
                            : 'e.g. Tunisian, Malaysian, Kenyan'
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="job-email"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'البريد الإلكتروني *' : 'Email Address *'}
                    </label>
                    <input
                      id="job-email"
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="candidate@example.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    />
                    {fieldErrors.email && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="job-phone"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'رقم الهاتف / واتساب *' : 'Phone / WhatsApp Number *'}
                    </label>
                    <input
                      id="job-phone"
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+968 9XXX XXXX"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    />
                    {fieldErrors.phone && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.phone}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <span className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5">
                      {isAr
                        ? 'هل تتواجد حالياً داخل عُمان أم خارج عُمان؟ *'
                        : 'Are you currently Inside Oman or Outside Oman? *'}
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={isAr ? 'التواجد داخل أو خارج عُمان' : 'In Oman or Outside Oman'}
                      className="grid sm:grid-cols-2 gap-3"
                    >
                      {OMAN_PRESENCE_OPTIONS.map((opt) => {
                        const selected = omanPresence === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleOmanPresenceChange(opt.value)}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-start transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#E51E26] bg-[#E51E26]/[0.07] dark:bg-[#E51E26]/[0.14] text-[#17191D] dark:text-white'
                                : 'border-black/[0.12] dark:border-white/[0.16] bg-[#F8F9FA] dark:bg-[#0D1016] text-[#4B5563] dark:text-[#D1D5DB] hover:border-black/30 dark:hover:border-white/30'
                            }`}
                          >
                            {opt.value === 'In Oman' ? (
                              <MapPin
                                className={`w-4 h-4 shrink-0 ${
                                  selected ? 'text-[#E51E26]' : 'text-[#777D86]'
                                }`}
                                aria-hidden="true"
                              />
                            ) : (
                              <Globe
                                className={`w-4 h-4 shrink-0 ${
                                  selected ? 'text-[#E51E26]' : 'text-[#777D86]'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-xs sm:text-sm font-semibold">
                              {isAr ? opt.ar : opt.en}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {fieldErrors.omanPresence && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.omanPresence}</p>
                    )}
                  </div>

                  <div>
                    {omanPresence === 'In Oman' ? (
                      <>
                        <label
                          htmlFor="job-location"
                          className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                        >
                          {isAr ? 'المدينة / المحافظة في عُمان *' : 'Current City in Oman *'}
                        </label>
                        <select
                          id="job-location"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                        >
                          {OMAN_LOCATION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {isAr ? opt.ar : opt.en}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <>
                        <label
                          htmlFor="job-outside-location"
                          className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                        >
                          {isAr ? 'الدولة والمدينة الحالية *' : 'Current Country & City *'}
                        </label>
                        <input
                          id="job-outside-location"
                          type="text"
                          required
                          value={outsideLocation}
                          onChange={(e) => setOutsideLocation(e.target.value)}
                          placeholder={
                            isAr
                              ? 'مثال: دبي، الإمارات أو كراتشي، باكستان'
                              : 'e.g. Dubai, UAE or Karachi, Pakistan'
                          }
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                        />
                      </>
                    )}
                    {fieldErrors.location && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.location}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="job-visa"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'حالة الإقامة / تصريح العمل *' : 'Work Eligibility / Visa Status *'}
                    </label>
                    <select
                      id="job-visa"
                      value={visaStatus}
                      onChange={(e) => setVisaStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    >
                      {VISA_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.ar : opt.en}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.visaStatus && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.visaStatus}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="job-position"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'الوظيفة المطلوبة *' : 'Position Applying For *'}
                    </label>
                    <select
                      id="job-position"
                      value={selectedPositionOption}
                      onChange={(e) => setSelectedPositionOption(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    >
                      {JOB_OPENINGS.map((role) => (
                        <option key={role.id} value={role.title.en}>
                          {role.title[language]}
                        </option>
                      ))}
                      <option value={GENERAL_APPLICATION_OPTION.en}>
                        {GENERAL_APPLICATION_OPTION[language]}
                      </option>
                      <option value={OTHER_ROLE_VALUE}>
                        {isAr ? 'تحديد مسمى وظيفي آخر...' : 'Other Role (Specify)'}
                      </option>
                    </select>
                    {fieldErrors.position && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.position}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="job-experience"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'سنوات الخبرة *' : 'Years of Experience *'}
                    </label>
                    <select
                      id="job-experience"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    >
                      {EXPERIENCE_YEAR_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.ar : opt.en}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.experienceYears && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.experienceYears}</p>
                    )}
                  </div>

                  {selectedPositionOption === OTHER_ROLE_VALUE && (
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="job-custom-position"
                        className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                      >
                        {isAr ? 'اكتب المسمى الوظيفي المطلوب *' : 'Specify Desired Role Title *'}
                      </label>
                      <input
                        id="job-custom-position"
                        type="text"
                        required
                        value={customPosition}
                        onChange={(e) => setCustomPosition(e.target.value)}
                        placeholder={
                          isAr
                            ? 'مثال: مشرف صيانة كهربائية أو منسق مبيعات'
                            : 'e.g. Electrical Maintenance Supervisor or Sales Executive'
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="job-portfolio"
                      className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                    >
                      {isAr ? 'رابط معرض الأعمال أو لينكدإن (اختياري)' : 'Portfolio / LinkedIn URL (Optional)'}
                    </label>
                    <input
                      id="job-portfolio"
                      type="url"
                      dir="ltr"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="https://linkedin.com/in/your-profile"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    />
                    {fieldErrors.portfolioUrl && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.portfolioUrl}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="job-cover-note"
                    className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {isAr ? 'ملخص الخبرة والمهارات الأساسية *' : 'Skills Summary & Cover Note *'}
                  </label>
                  <textarea
                    id="job-cover-note"
                    required
                    rows={4}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اذكر أبرز خبراتك العملية، الشهادات، الأدوات التي تجيدها، وتاريخ التوفر للعمل...'
                        : 'Summarize your relevant experience, technical tools, certifications, and notice period...'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                  />
                  {fieldErrors.coverNote && (
                    <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.coverNote}</p>
                  )}
                </div>

                {/* CV File Upload Dropzone */}
                <div>
                  <label
                    htmlFor="job-cv-file"
                    className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                  >
                    {isAr
                      ? 'إرفاق السيرة الذاتية (PDF, DOC, DOCX — بحد أقصى 5 ميجابايت) *'
                      : 'Upload CV / Resume (PDF, DOC, DOCX — Max 5 MB) *'}
                  </label>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      processCvFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`rounded-2xl border-2 border-dashed p-5 transition-colors ${
                      dragOver
                        ? 'border-[#E51E26] bg-[#E51E26]/5'
                        : 'border-black/[0.15] dark:border-white/20 bg-[#F8F9FA] dark:bg-[#0D1016]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      id="job-cv-file"
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(e) => processCvFile(e.target.files?.[0])}
                      className="sr-only"
                    />

                    {cvFileName ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#E51E26]/10 text-[#E51E26] flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#17191D] dark:text-white truncate">
                              {cvFileName}
                            </p>
                            <p className="text-xs font-mono tabular-nums text-[#5A606A] dark:text-white/60">
                              {formatFileSize(cvFileSize)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-black/[0.12] dark:border-white/20 hover:border-[#E51E26] cursor-pointer"
                          >
                            {isAr ? 'استبدال الملف' : 'Replace'}
                          </button>
                          <button
                            type="button"
                            onClick={handleClearCv}
                            aria-label={isAr ? 'إزالة السيرة الذاتية' : 'Remove selected CV'}
                            className="p-1.5 rounded-lg text-[#5A606A] hover:text-[#E51E26] cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                            <Upload className="w-5 h-5 text-[#E51E26]" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#17191D] dark:text-white">
                              {isAr
                                ? 'اسحب ملف السيرة الذاتية هنا أو اختره من جهازك'
                                : 'Drag & drop your CV here, or browse your device'}
                            </p>
                            <p className="text-xs text-[#5A606A] dark:text-white/60">
                              {isAr
                                ? 'يدعم PDF و DOC و DOCX حتى 5 ميجابايت'
                                : 'Accepted formats: PDF, DOC, DOCX up to 5 MB'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#17191D] dark:bg-white dark:text-[#17191D] hover:bg-[#E51E26] dark:hover:bg-[#E51E26] dark:hover:text-white rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isAr ? 'اختيار ملف CV' : 'Choose CV File'}
                        </button>
                      </div>
                    )}
                  </div>

                  {fieldErrors.cv && (
                    <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.cv}</p>
                  )}
                </div>

                {serverError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-[#991B1B] dark:text-red-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{serverError}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-[#5A606A] dark:text-white/60">
                    {isAr
                      ? 'تُحفظ السيرة الذاتية بسرية تامة ولا تُشارك مع أي جهة خارجية.'
                      : 'Your CV is stored privately for Apex HR review only.'}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-60 rounded-2xl shadow-[0_10px_24px_-8px_rgba(229,30,38,0.5)] transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {submitting
                      ? isAr
                        ? 'جارٍ إرسال الطلب...'
                        : 'Submitting Application...'
                      : isAr
                        ? 'إرسال طلب التوظيف'
                        : 'Submit Job Application'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
