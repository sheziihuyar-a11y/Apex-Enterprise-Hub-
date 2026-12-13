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
  ShieldCheck,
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
  INTERNATIONAL_COUNTRY_OPTIONS,
  OTHER_DESTINATION_VALUE,
  PASSPORT_STATUS_OPTIONS,
  formatCareerApplicationLinks,
  isInternationalDestination,
  validateInternationalScreeningFields,
  type PreviousGulfExpChoice,
} from '../lib/careersScreening';
import {
  COUNTRY_DIAL_CODE_OPTIONS,
  combinePhoneWithCountryCode,
  getDialCodeOptionByIso,
  resolveDialCodeByCountryName,
} from '../data/countryDialCodes';
import {
  MAX_CV_FILE_BYTES,
  formatFileSize,
  getCvExtension,
  sanitizeCvFileName,
  validateJobApplicationInput,
} from '../lib/validation';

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

  const [applicationTrack, setApplicationTrack] = useState<'oman' | 'international'>('oman');
  const [targetCountry, setTargetCountry] = useState<string>('Oman');
  const [customTargetCountry, setCustomTargetCountry] = useState<string>('');

  const [fullName, setFullName] = useState('');
  const [nationalityOption, setNationalityOption] = useState<string>(NATIONALITY_OPTIONS[0].value);
  const [customNationality, setCustomNationality] = useState('');
  const [omanPresence, setOmanPresence] = useState<'In Oman' | 'Outside Oman'>('In Oman');
  const [outsideLocation, setOutsideLocation] = useState('');
  const [email, setEmail] = useState('');
  const [phoneCountryIso, setPhoneCountryIso] = useState<string>('OM');
  const [phoneCodeManuallyEdited, setPhoneCodeManuallyEdited] = useState<boolean>(false);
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

  // International Candidate Pre-Screening state (active when applicationTrack === 'international')
  const [currentCountryCity, setCurrentCountryCity] = useState('');
  const [passportStatus, setPassportStatus] = useState<string>(PASSPORT_STATUS_OPTIONS[0].value);
  const [tradeRole, setTradeRole] = useState<string>(JOB_OPENINGS[0].title.en);
  const [verifiedExperienceYears, setVerifiedExperienceYears] = useState<string>(
    EXPERIENCE_YEAR_OPTIONS[1].value,
  );
  const [previousGulfExp, setPreviousGulfExp] = useState<PreviousGulfExpChoice>('No');
  const [previousGulfDetails, setPreviousGulfDetails] = useState('');
  const [hasIntroVideoReady, setHasIntroVideoReady] = useState(false);
  const [understandsVerification, setUnderstandsVerification] = useState(false);

  const [cvFileName, setCvFileName] = useState('');
  const [cvFileSize, setCvFileSize] = useState(0);
  const [cvDataUrl, setCvDataUrl] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting] = useState(false);
  const [readyRedirect, setReadyRedirect] = useState<{
    isInternational: boolean;
    destinationCountry: string;
    whatsappHref: string;
    emailHref: string;
    summary: {
      fullName: string;
      position: string;
      phone: string;
      email: string;
      currentCountryCity?: string;
      passportStatus?: string;
      verifiedExperience?: string;
      cvFileName?: string;
    };
  } | null>(null);

  const isInternational = applicationTrack === 'international';
  const selectedDialOption = getDialCodeOptionByIso(phoneCountryIso);

  const syncPhoneCodeFromCountry = (countryOrLocation: string, force: boolean = false) => {
    if (!force && phoneCodeManuallyEdited) return;
    const matched = resolveDialCodeByCountryName(countryOrLocation);
    if (matched) {
      setPhoneCountryIso(matched.iso);
    }
  };

  const handleTrackChange = (nextTrack: 'oman' | 'international') => {
    setApplicationTrack(nextTrack);
    setReadyRedirect(null);
    setServerError('');
    setPhoneCodeManuallyEdited(false);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.customTargetCountry;
      delete next.currentCountryCity;
      delete next.passportStatus;
      delete next.tradeRole;
      delete next.verifiedExperienceYears;
      delete next.previousGulfDetails;
      delete next.hasIntroVideoReady;
      delete next.understandsVerification;
      delete next.location;
      delete next.position;
      delete next.experienceYears;
      return next;
    });

    if (nextTrack === 'oman') {
      setTargetCountry('Oman');
      setPhoneCountryIso('OM');
    } else {
      const nextIntlCountry = isInternationalDestination(targetCountry)
        ? targetCountry
        : INTERNATIONAL_COUNTRY_OPTIONS[0].value;
      if (!isInternationalDestination(targetCountry)) {
        setTargetCountry(nextIntlCountry);
      }
      syncPhoneCodeFromCountry(
        nextIntlCountry === OTHER_DESTINATION_VALUE ? customTargetCountry : nextIntlCountry,
        true,
      );
      if (nationalityOption === 'Omani') {
        setNationalityOption(NATIONALITY_OPTIONS[1].value);
      }
      if (!tradeRole.trim()) {
        setTradeRole(
          selectedPositionOption === OTHER_ROLE_VALUE
            ? customPosition.trim()
            : selectedPositionOption,
        );
      }
      if (!verifiedExperienceYears.trim()) {
        setVerifiedExperienceYears(experienceYears);
      }
    }
  };

  const handleTargetCountryChange = (nextCountry: string) => {
    setTargetCountry(nextCountry);
    setReadyRedirect(null);
    setPhoneCodeManuallyEdited(false);
    setFieldErrors((prev) => ({ ...prev, customTargetCountry: '' }));
    if (nextCountry === OTHER_DESTINATION_VALUE) {
      syncPhoneCodeFromCountry(customTargetCountry, true);
    } else {
      syncPhoneCodeFromCountry(nextCountry, true);
    }
  };

  const handleResetApplicationForm = () => {
    setApplicationTrack('oman');
    setTargetCountry('Oman');
    setCustomTargetCountry('');
    setFullName('');
    setNationalityOption(NATIONALITY_OPTIONS[0].value);
    setCustomNationality('');
    setOmanPresence('In Oman');
    setOutsideLocation('');
    setLocation(OMAN_LOCATION_OPTIONS[0].value);
    setVisaStatus(VISA_STATUS_OPTIONS[0].value);
    setEmail('');
    setPhoneCountryIso('OM');
    setPhoneCodeManuallyEdited(false);
    setPhone('');
    setPortfolioUrl('');
    setCoverNote('');
    setCustomPosition('');
    setCurrentCountryCity('');
    setPassportStatus(PASSPORT_STATUS_OPTIONS[0].value);
    setTradeRole(JOB_OPENINGS[0].title.en);
    setVerifiedExperienceYears(EXPERIENCE_YEAR_OPTIONS[1].value);
    setPreviousGulfExp('No');
    setPreviousGulfDetails('');
    setHasIntroVideoReady(false);
    setUnderstandsVerification(false);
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

  const effectiveLocation = isInternational
    ? currentCountryCity.trim()
    : omanPresence === 'Outside Oman'
      ? outsideLocation.trim()
      : location;

  const handleOmanPresenceChange = (nextPresence: 'In Oman' | 'Outside Oman') => {
    setOmanPresence(nextPresence);
    setFieldErrors((prev) => ({ ...prev, omanPresence: '', location: '' }));
    if (nextPresence === 'Outside Oman') {
      setVisaStatus('Requires Employment Visa Sponsorship');
      if (!phoneCodeManuallyEdited && outsideLocation.trim()) {
        syncPhoneCodeFromCountry(outsideLocation, true);
      }
    } else {
      setPhoneCodeManuallyEdited(false);
      setPhoneCountryIso('OM');
      if (visaStatus === 'Requires Employment Visa Sponsorship') {
        setVisaStatus(
          nationalityOption === 'Omani'
            ? VISA_STATUS_OPTIONS[0].value
            : VISA_STATUS_OPTIONS[1].value,
        );
      }
    }
  };

  const handleSelectOpening = (roleTitleEn: string) => {
    setSelectedPositionOption(roleTitleEn);
    setTradeRole(roleTitleEn);
    setReadyRedirect(null);
    setFieldErrors((prev) => ({ ...prev, position: '', tradeRole: '' }));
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

    const resolvedCountry = isInternational
      ? isInternationalDestination(targetCountry)
        ? targetCountry
        : INTERNATIONAL_COUNTRY_OPTIONS[0].value
      : 'Oman';
    const resolvedPosition = isInternational ? tradeRole.trim() : effectivePosition;
    const resolvedExperience = isInternational ? verifiedExperienceYears.trim() : experienceYears;
    const fullFormattedPhone = combinePhoneWithCountryCode(selectedDialOption.dialCode, phone);

    const payload = {
      fullName,
      nationality: effectiveNationality,
      omanPresence: isInternational ? 'Outside Oman' : omanPresence,
      email,
      phone: fullFormattedPhone,
      location: effectiveLocation,
      visaStatus: isInternational ? 'Requires Employment Visa Sponsorship' : visaStatus,
      position: resolvedPosition,
      experienceYears: resolvedExperience,
      portfolioUrl,
      coverNote,
      cvOriginalName: cvFileName,
      cvSizeBytes: cvFileSize,
      cvDataUrl,
      website_url: honeypot,
      formRenderedAt: renderedAtRef.current,
    };

    const validation = validateJobApplicationInput(payload);
    const intlScreeningFields = {
      targetCountry: resolvedCountry,
      customTargetCountry,
      currentCountryCity,
      passportStatus,
      tradeRole: resolvedPosition,
      verifiedExperienceYears: resolvedExperience,
      previousGulfExp,
      previousGulfDetails,
      hasIntroVideoReady,
      understandsVerification,
    };

    const screeningErrors = isInternational
      ? validateInternationalScreeningFields(intlScreeningFields, isAr)
      : {};

    const combinedErrors: Record<string, string> = {
      ...validation.errors,
      ...screeningErrors,
    };
    if (isInternational && combinedErrors.location && combinedErrors.currentCountryCity) {
      delete combinedErrors.location;
    }
    if (isInternational && combinedErrors.position && combinedErrors.tradeRole) {
      delete combinedErrors.position;
    }
    if (isInternational && combinedErrors.experienceYears && combinedErrors.verifiedExperienceYears) {
      delete combinedErrors.experienceYears;
    }

    if (!validation.valid || Object.keys(screeningErrors).length > 0) {
      setFieldErrors(combinedErrors);
      if (validation.errors.form) {
        setServerError(validation.errors.form);
      } else if (isInternational && Object.keys(screeningErrors).length > 0) {
        setServerError(
          isAr
            ? 'يرجى إكمال جميع حقول الفحص المسبق للمرشحين الدوليين قبل الإرسال.'
            : 'Please complete all required International Candidate Pre-Screening checks before submitting.',
        );
      }
      return;
    }

    setFieldErrors({});

    const formatted = formatCareerApplicationLinks(
      {
        targetCountry: resolvedCountry,
        customTargetCountry,
        fullName,
        phone: fullFormattedPhone,
        email,
        position: resolvedPosition,
        experienceYears: resolvedExperience,
        currentLocation: effectiveLocation,
        coverNote,
        nationality: effectiveNationality,
        visaStatus: isInternational ? 'International Work Permit / Visa Sponsorship' : visaStatus,
        portfolioUrl,
        cvFileName,
        internationalScreening: isInternational ? intlScreeningFields : undefined,
      },
      isAr,
    );

    setReadyRedirect({
      isInternational: formatted.isInternational,
      destinationCountry: formatted.destinationCountry,
      whatsappHref: formatted.whatsappHref,
      emailHref: formatted.emailHref,
      summary: {
        fullName,
        position: resolvedPosition,
        phone: fullFormattedPhone,
        email,
        currentCountryCity: isInternational ? currentCountryCity.trim() : undefined,
        passportStatus: isInternational ? passportStatus : undefined,
        verifiedExperience: isInternational ? resolvedExperience : undefined,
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

                {/* Application Track Switcher: 1. Oman Only vs 2. International */}
                <div className="rounded-2xl p-3 sm:p-4 bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.08] dark:border-white/[0.12] space-y-2.5">
                  <div
                    role="tablist"
                    aria-label={isAr ? 'مسار التقديم الوظيفي' : 'Application Region Track'}
                    className="grid sm:grid-cols-2 gap-2.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={applicationTrack === 'oman'}
                      data-testid="careers-track-oman"
                      onClick={() => handleTrackChange('oman')}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                        applicationTrack === 'oman'
                          ? 'border-[#E51E26] bg-[#E51E26] text-white shadow-[0_8px_20px_-8px_rgba(229,30,38,0.55)]'
                          : 'border-black/[0.1] dark:border-white/[0.14] bg-white dark:bg-[#14171E] text-[#17191D] dark:text-white hover:border-[#E51E26]/60'
                      }`}
                    >
                      <MapPin
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          applicationTrack === 'oman' ? 'text-white' : 'text-[#E51E26]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block text-xs sm:text-sm font-bold leading-snug">
                          {isAr ? '١. التقديم داخل عُمان فقط' : '1. Oman Only'}
                        </span>
                        <span
                          className={`block text-[11px] mt-0.5 leading-snug ${
                            applicationTrack === 'oman'
                              ? 'text-white/90'
                              : 'text-[#5A606A] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {isAr
                            ? 'للوظائف داخل سلطنة عُمان فقط'
                            : 'For roles inside Oman only'}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={applicationTrack === 'international'}
                      data-testid="careers-track-international"
                      onClick={() => handleTrackChange('international')}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                        applicationTrack === 'international'
                          ? 'border-[#E51E26] bg-[#E51E26] text-white shadow-[0_8px_20px_-8px_rgba(229,30,38,0.55)]'
                          : 'border-black/[0.1] dark:border-white/[0.14] bg-white dark:bg-[#14171E] text-[#17191D] dark:text-white hover:border-[#E51E26]/60'
                      }`}
                    >
                      <Globe
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          applicationTrack === 'international' ? 'text-white' : 'text-[#E51E26]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block text-xs sm:text-sm font-bold leading-snug">
                          {isAr ? '٢. التوظيف الدولي (خارج عُمان)' : '2. International'}
                        </span>
                        <span
                          className={`block text-[11px] mt-0.5 leading-snug ${
                            applicationTrack === 'international'
                              ? 'text-white/90'
                              : 'text-[#5A606A] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {isAr
                            ? 'الشرق الأوسط، آسيا، أفريقيا والوجهات العالمية'
                            : 'Middle East, Asia, Africa & Global'}
                        </span>
                      </span>
                    </button>
                  </div>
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
                    <div dir="ltr" className="flex items-stretch gap-2">
                      <select
                        id="job-phone-country-code"
                        data-testid="careers-phone-country-code"
                        aria-label={isAr ? 'رمز الدولة للهاتف' : 'Country dialing code'}
                        value={phoneCountryIso}
                        onChange={(e) => {
                          setPhoneCountryIso(e.target.value);
                          setPhoneCodeManuallyEdited(true);
                          setFieldErrors((prev) => ({ ...prev, phone: '' }));
                        }}
                        className="w-[140px] sm:w-[152px] shrink-0 px-2.5 py-2.5 text-sm font-medium rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                      >
                        {COUNTRY_DIAL_CODE_OPTIONS.map((item) => (
                          <option key={item.iso} value={item.iso}>
                            {item.dialCode} · {item.name}
                          </option>
                        ))}
                      </select>
                      <input
                        id="job-phone"
                        type="tel"
                        required
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={selectedDialOption.placeholder || '9XXX XXXX'}
                        className="min-w-0 flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F9FA] dark:bg-[#0D1016] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                      />
                    </div>
                    {fieldErrors.phone && (
                      <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.phone}</p>
                    )}
                  </div>

                  {!isInternational && (
                    <>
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
                              onChange={(e) => {
                                const val = e.target.value;
                                setOutsideLocation(val);
                                syncPhoneCodeFromCountry(val);
                              }}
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
                    </>
                  )}

                  {!isInternational && (
                    <>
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
                          onChange={(e) => {
                            const nextPos = e.target.value;
                            setSelectedPositionOption(nextPos);
                            if (nextPos !== OTHER_ROLE_VALUE) {
                              setTradeRole(nextPos);
                            }
                          }}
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
                          onChange={(e) => {
                            setExperienceYears(e.target.value);
                            setVerifiedExperienceYears(e.target.value);
                          }}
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
                    </>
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

                {/* Dynamic International Candidate Pre-Screening Section (when International track is active) */}
                <AnimatePresence initial={false}>
                  {isInternational && (
                    <motion.section
                      key="international-pre-screening"
                      data-testid="international-pre-screening-section"
                      aria-labelledby="intl-screening-heading"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-2xl p-5 sm:p-6 bg-[#F8F9FA] dark:bg-[#0D1016] border border-[#E51E26]/30 dark:border-[#E51E26]/40 space-y-5"
                    >
                      <div className="flex items-start gap-3 pb-3 border-b border-black/[0.08] dark:border-white/[0.1]">
                        <div className="w-9 h-9 rounded-xl bg-[#E51E26]/10 text-[#E51E26] flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3
                            id="intl-screening-heading"
                            className="font-display text-base sm:text-lg font-extrabold text-[#17191D] dark:text-white"
                          >
                            {isAr
                              ? 'الفحص المسبق للمرشحين الدوليين'
                              : 'International Candidate Pre-Screening'}
                          </h3>
                          <p className="text-xs text-[#5A606A] dark:text-[#D1D5DB] mt-0.5 leading-relaxed">
                            {isAr
                              ? 'مخصص للتوظيف في الشرق الأوسط وآسيا وأفريقيا للتحقق من الجواز والخبرة العملية والمستندات.'
                              : 'Dedicated to international roles across the Middle East, Asia, and Africa — complete passport, trade experience, and verification checks below.'}
                          </p>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className={targetCountry === OTHER_DESTINATION_VALUE ? '' : 'sm:col-span-2'}>
                          <label
                            htmlFor="job-target-country"
                            className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                          >
                            {isAr ? 'دولة الوجهة *' : 'Destination Country *'}
                          </label>
                          <select
                            id="job-target-country"
                            data-testid="careers-target-country"
                            value={isInternationalDestination(targetCountry) ? targetCountry : INTERNATIONAL_COUNTRY_OPTIONS[0].value}
                            onChange={(e) => handleTargetCountryChange(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                          >
                            <optgroup label={isAr ? 'الشرق الأوسط' : 'Middle East'}>
                              {INTERNATIONAL_COUNTRY_OPTIONS.filter((opt) => opt.region === 'middle_east').map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {isAr ? opt.ar : opt.en}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={isAr ? 'آسيا' : 'Asia'}>
                              {INTERNATIONAL_COUNTRY_OPTIONS.filter((opt) => opt.region === 'asia').map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {isAr ? opt.ar : opt.en}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={isAr ? 'أفريقيا' : 'Africa'}>
                              {INTERNATIONAL_COUNTRY_OPTIONS.filter((opt) => opt.region === 'africa').map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {isAr ? opt.ar : opt.en}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={isAr ? 'وجهات أخرى' : 'Other'}>
                              {INTERNATIONAL_COUNTRY_OPTIONS.filter((opt) => opt.region === 'other').map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {isAr ? opt.ar : opt.en}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        {targetCountry === OTHER_DESTINATION_VALUE && (
                          <div>
                            <label
                              htmlFor="job-custom-target-country"
                              className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                            >
                              {isAr ? 'اسم الدولة *' : 'Country Name *'}
                            </label>
                            <input
                              id="job-custom-target-country"
                              data-testid="careers-custom-target-country"
                              type="text"
                              required
                              value={customTargetCountry}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCustomTargetCountry(val);
                                setFieldErrors((prev) => ({ ...prev, customTargetCountry: '' }));
                                syncPhoneCodeFromCountry(val);
                              }}
                              placeholder={
                                isAr ? 'مثال: لبنان، تايلاند، تنزانيا' : 'e.g. Lebanon, Thailand, Tanzania'
                              }
                              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                            />
                            {fieldErrors.customTargetCountry && (
                              <p className="text-xs text-[#E51E26] mt-1">
                                {fieldErrors.customTargetCountry}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="intl-current-country-city"
                            className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                          >
                            {isAr
                              ? 'دولة ومدينة الإقامة الحالية *'
                              : 'Current Country & City of Residence *'}
                          </label>
                          <input
                            id="intl-current-country-city"
                            data-testid="intl-current-country-city"
                            type="text"
                            required
                            value={currentCountryCity}
                            onChange={(e) => {
                              setCurrentCountryCity(e.target.value);
                              setFieldErrors((prev) => ({
                                ...prev,
                                currentCountryCity: '',
                                location: '',
                              }));
                            }}
                            placeholder={
                              isAr
                                ? 'مثال: مومباي، الهند أو لاهور، باكستان أو كاتماندو، نيبال'
                                : 'e.g. Mumbai, India / Lahore, Pakistan / Kathmandu, Nepal'
                            }
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                          />
                          {fieldErrors.currentCountryCity && (
                            <p className="text-xs text-[#E51E26] mt-1">
                              {fieldErrors.currentCountryCity}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="intl-passport-status"
                            className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                          >
                            {isAr
                              ? 'حالة جواز السفر ومدة الصلاحية *'
                              : 'Valid Passport Status & Expiry Window *'}
                          </label>
                          <select
                            id="intl-passport-status"
                            data-testid="intl-passport-status"
                            value={passportStatus}
                            onChange={(e) => {
                              setPassportStatus(e.target.value);
                              setFieldErrors((prev) => ({ ...prev, passportStatus: '' }));
                            }}
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                          >
                            {PASSPORT_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {isAr ? opt.ar : opt.en}
                              </option>
                            ))}
                          </select>
                          {fieldErrors.passportStatus && (
                            <p className="text-xs text-[#E51E26] mt-1">
                              {fieldErrors.passportStatus}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="intl-trade-role"
                            className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                          >
                            {isAr
                              ? 'المهنة / التخصص العملي الدقيق *'
                              : 'Trade / Role Specification *'}
                          </label>
                          <input
                            id="intl-trade-role"
                            data-testid="intl-trade-role"
                            type="text"
                            required
                            value={tradeRole}
                            onChange={(e) => {
                              setTradeRole(e.target.value);
                              setFieldErrors((prev) => ({ ...prev, tradeRole: '' }));
                            }}
                            placeholder={
                              isAr
                                ? 'مثال: لحّام 6G، فني تكييف، سائق رافعة شوكية'
                                : 'e.g. TIG Welder, HVAC Technician, Forklift Operator'
                            }
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                          />
                          {fieldErrors.tradeRole && (
                            <p className="text-xs text-[#E51E26] mt-1">{fieldErrors.tradeRole}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="intl-verified-exp"
                            className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                          >
                            {isAr
                              ? 'سنوات الخبرة العملية الموثقة *'
                              : 'Years of Verified Experience *'}
                          </label>
                          <select
                            id="intl-verified-exp"
                            data-testid="intl-verified-exp"
                            value={verifiedExperienceYears}
                            onChange={(e) => {
                              setVerifiedExperienceYears(e.target.value);
                              setFieldErrors((prev) => ({ ...prev, verifiedExperienceYears: '' }));
                            }}
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                          >
                            {EXPERIENCE_YEAR_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {isAr ? opt.ar : opt.en}
                              </option>
                            ))}
                          </select>
                          {fieldErrors.verifiedExperienceYears && (
                            <p className="text-xs text-[#E51E26] mt-1">
                              {fieldErrors.verifiedExperienceYears}
                            </p>
                          )}
                        </div>

                        <div>
                          <span className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5">
                            {isAr
                              ? 'هل لديك خبرة دولية أو خليجية سابقة؟ *'
                              : 'Previous International / Gulf Experience *'}
                          </span>
                          <div
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? 'خبرة دولية أو خليجية سابقة'
                                : 'Previous International or Gulf Experience'
                            }
                            className="grid grid-cols-2 gap-2.5"
                          >
                            {(['Yes', 'No'] as const).map((choice) => {
                              const selected = previousGulfExp === choice;
                              return (
                                <button
                                  key={choice}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  data-testid={`intl-gulf-${choice.toLowerCase()}`}
                                  onClick={() => {
                                    setPreviousGulfExp(choice);
                                    setFieldErrors((prev) => ({
                                      ...prev,
                                      previousGulfDetails: '',
                                    }));
                                  }}
                                  className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                    selected
                                      ? 'border-[#E51E26] bg-[#E51E26] text-white'
                                      : 'border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#14171E] text-[#4B5563] dark:text-[#D1D5DB] hover:border-[#E51E26]/60'
                                  }`}
                                >
                                  {choice === 'Yes'
                                    ? isAr
                                      ? 'نعم'
                                      : 'Yes'
                                    : isAr
                                      ? 'لا'
                                      : 'No'}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="intl-gulf-details"
                            className="block text-xs font-semibold text-[#17191D] dark:text-white/90 mb-1.5"
                          >
                            {previousGulfExp === 'Yes'
                              ? isAr
                                ? 'تفاصيل الخبرة السابقة (الدولة والسنوات) *'
                                : 'Brief Overseas / Gulf Experience Details *'
                              : isAr
                                ? 'ملاحظات إضافية حول الخبرة (اختياري)'
                                : 'Brief Experience Context (Optional)'}
                          </label>
                          <input
                            id="intl-gulf-details"
                            data-testid="intl-gulf-details"
                            type="text"
                            required={previousGulfExp === 'Yes'}
                            value={previousGulfDetails}
                            onChange={(e) => {
                              setPreviousGulfDetails(e.target.value);
                              setFieldErrors((prev) => ({ ...prev, previousGulfDetails: '' }));
                            }}
                            placeholder={
                              isAr
                                ? 'مثال: 3 سنوات في الإمارات — صيانة ميكانيكية'
                                : 'e.g. 3 years in UAE/Qatar — HVAC maintenance'
                            }
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-[#14171E] border border-black/[0.12] dark:border-white/[0.16] text-[#17191D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                          />
                          {fieldErrors.previousGulfDetails && (
                            <p className="text-xs text-[#E51E26] mt-1">
                              {fieldErrors.previousGulfDetails}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Mandatory Verification Checkboxes */}
                      <div className="space-y-3 pt-2 border-t border-black/[0.08] dark:border-white/[0.1]">
                        <div>
                          <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-[#17191D] dark:text-[#E5E7EB]">
                            <input
                              id="intl-video-ready"
                              data-testid="intl-video-ready"
                              type="checkbox"
                              checked={hasIntroVideoReady}
                              onChange={(e) => {
                                setHasIntroVideoReady(e.target.checked);
                                setFieldErrors((prev) => ({ ...prev, hasIntroVideoReady: '' }));
                              }}
                              className="mt-0.5 w-4 h-4 rounded accent-[#E51E26] shrink-0 cursor-pointer"
                            />
                            <span className="leading-relaxed">
                              {isAr
                                ? 'أؤكد أن لدي فيديو تعريفي وفيديو عملي للمهارة (30 ثانية) واضح وجاهز للإرسال عبر واتساب. *'
                                : 'I confirm I have a clear 30-second self-intro & practical trade/work video ready to share on WhatsApp. *'}
                            </span>
                          </label>
                          {fieldErrors.hasIntroVideoReady && (
                            <p className="text-xs text-[#E51E26] mt-1 ps-7">
                              {fieldErrors.hasIntroVideoReady}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-[#17191D] dark:text-[#E5E7EB]">
                            <input
                              id="intl-verification-ack"
                              data-testid="intl-verification-ack"
                              type="checkbox"
                              checked={understandsVerification}
                              onChange={(e) => {
                                setUnderstandsVerification(e.target.checked);
                                setFieldErrors((prev) => ({
                                  ...prev,
                                  understandsVerification: '',
                                }));
                              }}
                              className="mt-0.5 w-4 h-4 rounded accent-[#E51E26] shrink-0 cursor-pointer"
                            />
                            <span className="leading-relaxed">
                              {isAr
                                ? 'أفهم أن الطلبات الدولية تتطلب التحقق من المستندات، فحص الخلفية/شهادة حسن السيرة (PCC)، ومقابلة فيديو مباشرة. *'
                                : 'I understand that international applications require document, background/PCC, and live video call verification. *'}
                            </span>
                          </label>
                          {fieldErrors.understandsVerification && (
                            <p className="text-xs text-[#E51E26] mt-1 ps-7">
                              {fieldErrors.understandsVerification}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.section>
                  )}
                </AnimatePresence>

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
                  {readyRedirect.isInternational
                    ? isAr
                      ? 'طلب الفحص المسبق الدولي جاهز!'
                      : 'International Screening Lead Ready!'
                    : isAr
                      ? 'طلب التوظيف جاهز للإرسال!'
                      : 'Application Ready to Send!'}
                </h3>
                <p className="text-xs sm:text-sm text-[#5A606A] dark:text-[#D1D5DB] leading-relaxed">
                  {isAr
                    ? 'اختر إرسال طلب التوظيف عبر واتساب أو البريد الإلكتروني لمكتب الموارد البشرية:'
                    : 'Choose whether to send your application via WhatsApp or Email to our HR desk:'}
                </p>
              </div>

              {/* Applicant Summary */}
              <div className="bg-[#F8F9FA] dark:bg-[#0E1015] rounded-xl p-3.5 text-start border border-black/5 dark:border-white/10 text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'الوجهة' : 'Destination'}:
                  </span>
                  <span className="font-bold text-[#E51E26]">{readyRedirect.destinationCountry}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'المتقدم' : 'Applicant'}:
                  </span>
                  <span className="font-bold">{readyRedirect.summary.fullName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'الوظيفة / التخصص' : readyRedirect.isInternational ? 'Trade / Role' : 'Role'}:
                  </span>
                  <span className="font-semibold text-end">{readyRedirect.summary.position}</span>
                </div>
                {readyRedirect.isInternational && readyRedirect.summary.currentCountryCity && (
                  <div className="flex justify-between gap-2">
                    <span className="text-black/60 dark:text-white/60">
                      {isAr ? 'الإقامة الحالية' : 'Current Country'}:
                    </span>
                    <span className="font-medium text-end">
                      {readyRedirect.summary.currentCountryCity}
                    </span>
                  </div>
                )}
                {readyRedirect.isInternational && readyRedirect.summary.passportStatus && (
                  <div className="flex justify-between gap-2">
                    <span className="text-black/60 dark:text-white/60">
                      {isAr ? 'جواز السفر' : 'Passport Status'}:
                    </span>
                    <span className="font-medium text-end">
                      {readyRedirect.summary.passportStatus}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-black/60 dark:text-white/60">
                    {isAr ? 'الهاتف' : 'Phone'}:
                  </span>
                  <span dir="ltr" className="font-mono">{readyRedirect.summary.phone}</span>
                </div>
              </div>

              {/* Reminder Callout */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-start text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <FileText className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <p className="font-medium leading-relaxed">
                  {readyRedirect.isInternational
                    ? isAr
                      ? 'تذكير: يرجى إرفاق السيرة الذاتية (PDF) وإرسال فيديو الـ 30 ثانية عبر واتساب عند فتح المحادثة.'
                      : 'Reminder: Please attach your CV/Resume (PDF) and share your 30-second intro & trade video on WhatsApp when sending.'
                    : isAr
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
