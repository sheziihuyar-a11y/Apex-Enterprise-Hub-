import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  MessageSquare,
  ExternalLink,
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
  formatFileSize,
  getCvExtension,
  sanitizeCvFileName,
  validateJobApplicationInput,
} from '../lib/validation';

const WHATSAPP_COORDINATION_NUMBER = '96899870750';
const COORDINATION_EMAIL = 'apexenterprisehub@gmail.com';

function formatJobApplicationMessage(
  data: {
    fullName: string;
    phone: string;
    email: string;
    position: string;
    experienceYears: string;
    currentLocation: string;
    coverNote: string;
    nationality?: string;
    visaStatus?: string;
    portfolioUrl?: string;
    cvFileName?: string;
  },
  isAr: boolean,
): { message: string; subject: string } {
  const subject = isAr
    ? `طلب توظيف: ${data.fullName} — ${data.position}`
    : `Job Application: ${data.fullName} — ${data.position}`;

  const message = isAr
    ? [
        '📄 طلب توظيف — أبيكس إنتربرايز هب',
        '----------------------------------------',
        `الاسم الكامل: ${data.fullName}`,
        `الوظيفة المطلوبة: ${data.position}`,
        `سنوات الخبرة: ${data.experienceYears}`,
        `الموقع الحالي: ${data.currentLocation}`,
        `رقم الهاتف / واتساب: ${data.phone}`,
        `البريد الإلكتروني: ${data.email}`,
        ...(data.nationality ? [`الجنسية: ${data.nationality}`] : []),
        ...(data.visaStatus ? [`حالة التأشيرة: ${data.visaStatus}`] : []),
        ...(data.portfolioUrl ? [`رابط معرض الأعمال: ${data.portfolioUrl}`] : []),
        ...(data.cvFileName ? [`اسم ملف السيرة الذاتية: ${data.cvFileName}`] : []),
        '',
        'نبذة عن الخبرات والمؤهلات:',
        data.coverNote || 'N/A',
        '',
        '----------------------------------------',
        'ملاحظة: يرجى إرفاق السيرة الذاتية (PDF) قبل الإرسال.',
      ].join('\n')
    : [
        'Job Application — Apex Enterprise Hub',
        '----------------------------------------',
        `Full Name: ${data.fullName}`,
        `Position / Role: ${data.position}`,
        `Years of Experience: ${data.experienceYears}`,
        `Current Location: ${data.currentLocation}`,
        `Phone / WhatsApp: ${data.phone}`,
        `Email: ${data.email}`,
        ...(data.nationality ? [`Nationality: ${data.nationality}`] : []),
        ...(data.visaStatus ? [`Visa Status: ${data.visaStatus}`] : []),
        ...(data.portfolioUrl ? [`Portfolio URL: ${data.portfolioUrl}`] : []),
        ...(data.cvFileName ? [`CV Filename: ${data.cvFileName}`] : []),
        '',
        'Cover Note & Qualifications:',
        data.coverNote || 'N/A',
        '',
        '----------------------------------------',
        'Note: Please attach your CV/Resume (PDF) before sending.',
      ].join('\n');

  return { message, subject };
}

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
  const [readyRedirect, setReadyRedirect] = useState<{
    whatsappHref: string;
    emailHref: string;
    summary: {
      fullName: string;
      position: string;
      phone: string;
      email: string;
      cvFileName?: string;
    };
  } | null>(null);

  const handleResetApplicationForm = () => {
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
    setReadyRedirect(null);
  };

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
    setReadyRedirect(null);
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

  const handleSubmit = (e: React.FormEvent) => {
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

    setFieldErrors({});

    const { message, subject } = formatJobApplicationMessage(
      {
        fullName,
        phone,
        email,
        position: effectivePosition,
        experienceYears,
        currentLocation: effectiveLocation,
        coverNote,
        nationality: effectiveNationality,
        visaStatus,
        portfolioUrl,
        cvFileName,
      },
      isAr,
    );

    const whatsappHref = `https://wa.me/${WHATSAPP_COORDINATION_NUMBER}?text=${encodeURIComponent(
      message,
    )}`;
    const emailHref = `mailto:${COORDINATION_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(message)}`;

    setReadyRedirect({
      whatsappHref,
      emailHref,
      summary: {
        fullName,
        position: effectivePosition,
        phone,
        email,
        cvFileName,
      },
    });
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
          </div>
        </div>
      </section>

      {/* Centered Job Application Confirmation Modal Popup */}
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
                  {isAr ? 'طلب التوظيف جاهز للإرسال!' : 'Application Ready to Send!'}
                </h3>
                <p className="text-xs sm:text-sm text-[#5A606A] dark:text-[#D1D5DB] leading-relaxed">
                  {isAr
                    ? 'اختر إرسال طلب التوظيف عبر واتساب أو البريد الإلكتروني لمكتب الموارد البشرية:'
                    : 'Choose whether to send your application via WhatsApp or Email to our HR desk:'}
                </p>
              </div>

              {/* Applicant Summary */}
              <div className="bg-[#F8F9FA] dark:bg-[#0E1015] rounded-xl p-3.5 text-start border border-black/5 dark:border-white/10 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'المتقدم' : 'Applicant'}:
                  </span>
                  <span className="font-bold">{readyRedirect.summary.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'الوظيفة' : 'Role'}:
                  </span>
                  <span className="font-semibold text-[#E51E26]">{readyRedirect.summary.position}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'الهاتف' : 'Phone'}:
                  </span>
                  <span dir="ltr" className="font-mono">{readyRedirect.summary.phone}</span>
                </div>
              </div>

              {/* Reminder Callout */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-start text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <span className="text-base leading-none">📎</span>
                <p className="font-medium leading-relaxed">
                  {isAr
                    ? 'تذكير: يرجى إرفاق ملف السيرة الذاتية (PDF) عند فتح المحادثة في واتساب أو مسودة البريد.'
                    : 'Reminder: Please attach your CV/Resume (PDF) before sending when the chat or email opens.'}
                </p>
              </div>

              {/* Two Action Buttons */}
              <div className="space-y-3 pt-1">
                <a
                  href={readyRedirect.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-4 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl text-sm font-bold shadow-md transition-all active:scale-[0.98]"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>{isAr ? 'إرسال الطلب عبر واتساب' : 'Send Application via WhatsApp'}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <a
                  href={readyRedirect.emailHref}
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-4 bg-[#17191D] dark:bg-white hover:bg-black dark:hover:bg-[#E51E26] text-white dark:text-[#17191D] dark:hover:text-white rounded-xl text-sm font-bold shadow-sm transition-all active:scale-[0.98]"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{isAr ? 'إرسال عبر البريد الإلكتروني' : 'Send Application via Email'}</span>
                </a>
              </div>

              <div className="pt-2 border-t border-black/5 dark:border-white/10">
                <button
                  type="button"
                  onClick={handleResetApplicationForm}
                  className="text-xs text-[#5A606A] dark:text-[#9CA3AF] hover:text-[#17191D] dark:hover:text-white underline cursor-pointer"
                >
                  {isAr ? 'إغلاق ومسح النموذج' : 'Close & Clear Form'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
