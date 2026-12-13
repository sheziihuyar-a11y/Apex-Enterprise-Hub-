export const APEX_CAREERS_WHATSAPP_NUMBER = '96898707130';
export const APEX_CAREERS_WHATSAPP_DISPLAY = '+96898707130';
export const APEX_CAREERS_EMAIL = 'info@apexenterprisehub.com';

export const OTHER_DESTINATION_VALUE = 'Other International';

export type DestinationRegion = 'oman' | 'middle_east' | 'asia' | 'africa' | 'other';

export interface LocalizedOption {
  value: string;
  en: string;
  ar: string;
  region?: DestinationRegion;
}

export const TARGET_COUNTRY_OPTIONS: readonly LocalizedOption[] = [
  { value: 'Oman', en: 'Oman (Default)', ar: 'سلطنة عُمان (الافتراضي)', region: 'oman' },
  // Middle East
  { value: 'UAE', en: 'United Arab Emirates (UAE)', ar: 'الإمارات العربية المتحدة', region: 'middle_east' },
  { value: 'Saudi Arabia', en: 'Saudi Arabia', ar: 'المملكة العربية السعودية', region: 'middle_east' },
  { value: 'Qatar', en: 'Qatar', ar: 'قطر', region: 'middle_east' },
  { value: 'Kuwait', en: 'Kuwait', ar: 'الكويت', region: 'middle_east' },
  { value: 'Bahrain', en: 'Bahrain', ar: 'البحرين', region: 'middle_east' },
  { value: 'Jordan', en: 'Jordan', ar: 'الأردن', region: 'middle_east' },
  // Asia
  { value: 'Singapore', en: 'Singapore', ar: 'سنغافورة', region: 'asia' },
  { value: 'Malaysia', en: 'Malaysia', ar: 'ماليزيا', region: 'asia' },
  { value: 'India', en: 'India', ar: 'الهند', region: 'asia' },
  { value: 'Pakistan', en: 'Pakistan', ar: 'باكستان', region: 'asia' },
  { value: 'Philippines', en: 'Philippines', ar: 'الفلبين', region: 'asia' },
  { value: 'Nepal', en: 'Nepal', ar: 'نيبال', region: 'asia' },
  { value: 'Bangladesh', en: 'Bangladesh', ar: 'بنغلاديش', region: 'asia' },
  // Africa
  { value: 'Egypt', en: 'Egypt', ar: 'مصر', region: 'africa' },
  { value: 'South Africa', en: 'South Africa', ar: 'جنوب أفريقيا', region: 'africa' },
  { value: 'Kenya', en: 'Kenya', ar: 'كينيا', region: 'africa' },
  { value: 'Nigeria', en: 'Nigeria', ar: 'نيجيريا', region: 'africa' },
  { value: 'Morocco', en: 'Morocco', ar: 'المغرب', region: 'africa' },
  { value: 'Ghana', en: 'Ghana', ar: 'غانا', region: 'africa' },
  // Other
  {
    value: OTHER_DESTINATION_VALUE,
    en: 'Other Country (Specify)',
    ar: 'دولة أخرى (تحديد)',
    region: 'other',
  },
] as const;

export const INTERNATIONAL_COUNTRY_OPTIONS: readonly LocalizedOption[] =
  TARGET_COUNTRY_OPTIONS.filter((opt) => opt.value !== 'Oman');

export const PASSPORT_STATUS_OPTIONS: readonly LocalizedOption[] = [
  {
    value: 'Valid 1.5+ Years',
    en: 'Valid 1.5+ Years',
    ar: 'ساري المفعول لأكثر من 1.5 سنة',
  },
  {
    value: 'Valid < 1.5 Years',
    en: 'Valid < 1.5 Years',
    ar: 'ساري المفعول لأقل من 1.5 سنة',
  },
  {
    value: 'Applied',
    en: 'Applied / In Renewal',
    ar: 'قيد الإصدار / التجديد',
  },
] as const;

export type PreviousGulfExpChoice = 'Yes' | 'No';

export interface InternationalScreeningFields {
  targetCountry: string;
  customTargetCountry?: string;
  currentCountryCity: string;
  passportStatus: string;
  tradeRole: string;
  verifiedExperienceYears: string;
  previousGulfExp: PreviousGulfExpChoice;
  previousGulfDetails: string;
  hasIntroVideoReady: boolean;
  understandsVerification: boolean;
}

export function resolveEffectiveDestinationCountry(
  targetCountry: string,
  customTargetCountry?: string,
): string {
  const selected = (targetCountry || '').trim();
  if (!selected) return 'Oman';
  if (selected === OTHER_DESTINATION_VALUE) {
    return (customTargetCountry || '').trim() || OTHER_DESTINATION_VALUE;
  }
  return selected;
}

export function isInternationalDestination(targetCountry: string): boolean {
  const normalized = (targetCountry || '').trim().toLowerCase();
  return normalized.length > 0 && normalized !== 'oman';
}

export function validateInternationalScreeningFields(
  input: InternationalScreeningFields,
  isAr: boolean = false,
): Record<string, string> {
  if (!isInternationalDestination(input.targetCountry)) {
    return {};
  }

  const errors: Record<string, string> = {};

  if (
    input.targetCountry === OTHER_DESTINATION_VALUE &&
    (input.customTargetCountry || '').trim().length < 2
  ) {
    errors.customTargetCountry = isAr
      ? 'يرجى تحديد دولة الوجهة المطلوبة.'
      : 'Please specify your target destination country.';
  }

  if ((input.currentCountryCity || '').trim().length < 2) {
    errors.currentCountryCity = isAr
      ? 'يرجى إدخال دولة ومدينة الإقامة الحالية (مثال: مومباي، الهند).'
      : 'Please enter your current country and city of residence.';
  }

  const validPassportValues = PASSPORT_STATUS_OPTIONS.map((o) => o.value);
  if (!validPassportValues.includes(input.passportStatus)) {
    errors.passportStatus = isAr
      ? 'يرجى اختيار حالة جواز السفر ومدة صلاحيته.'
      : 'Please select your passport validity status.';
  }

  if ((input.tradeRole || '').trim().length < 2) {
    errors.tradeRole = isAr
      ? 'يرجى تحديد المهنة أو التخصص العملي.'
      : 'Please specify your trade or primary role.';
  }

  if ((input.verifiedExperienceYears || '').trim().length < 1) {
    errors.verifiedExperienceYears = isAr
      ? 'يرجى تحديد سنوات الخبرة الموثقة.'
      : 'Please enter your years of verified experience.';
  }

  if (
    input.previousGulfExp === 'Yes' &&
    (input.previousGulfDetails || '').trim().length < 3
  ) {
    errors.previousGulfDetails = isAr
      ? 'يرجى كتابة نبذة مختصرة عن خبرتك الدولية أو الخليجية السابقة.'
      : 'Please share brief details of your previous international or Gulf experience.';
  }

  if (!input.hasIntroVideoReady) {
    errors.hasIntroVideoReady = isAr
      ? 'يجب تأكيد جاهزية فيديو التعريف والمهارة العملية (30 ثانية) عبر واتساب.'
      : 'Please confirm you have a 30-second self-intro & trade video ready for WhatsApp.';
  }

  if (!input.understandsVerification) {
    errors.understandsVerification = isAr
      ? 'يجب الموافقة على متطلبات التحقق من المستندات والسجل الجنائي والمقابلة المباشرة.'
      : 'Please confirm you understand document, background/PCC, and live video verification is required.';
  }

  return errors;
}

export interface CareerMessagePayload {
  targetCountry: string;
  customTargetCountry?: string;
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
  internationalScreening?: InternationalScreeningFields;
}

export interface FormattedCareerLinks {
  isInternational: boolean;
  destinationCountry: string;
  subject: string;
  message: string;
  whatsappHref: string;
  emailHref: string;
}

export function formatCareerApplicationLinks(
  data: CareerMessagePayload,
  isAr: boolean = false,
): FormattedCareerLinks {
  const isInternational = isInternationalDestination(data.targetCountry);
  const destinationCountry = resolveEffectiveDestinationCountry(
    data.targetCountry,
    data.customTargetCountry,
  );

  if (isInternational && data.internationalScreening) {
    const scr = data.internationalScreening;
    const trade = scr.tradeRole.trim() || data.position;
    const verifiedExp = scr.verifiedExperienceYears.trim() || data.experienceYears;
    const currentCountry = scr.currentCountryCity.trim() || data.currentLocation;
    const gulfSummary =
      scr.previousGulfExp === 'Yes'
        ? `Yes (${scr.previousGulfDetails.trim() || 'Details provided in CV'})`
        : 'No';
    const verificationStatus = [
      scr.hasIntroVideoReady ? '30s Self-Intro & Trade Video Ready' : 'Video Pending',
      scr.understandsVerification
        ? 'Document, Background/PCC & Live Video Call Verification Acknowledged'
        : 'Verification Pending',
    ].join(' | ');

    const subject = isAr
      ? `[INTERNATIONAL SCREENING LEAD] ${data.fullName} — ${destinationCountry} (${trade})`
      : `[INTERNATIONAL SCREENING LEAD] ${data.fullName} — ${destinationCountry} (${trade})`;

    const lines = [
      '[INTERNATIONAL SCREENING LEAD]',
      'Apex Enterprise Hub — International Pre-Screening',
      '----------------------------------------',
      `Destination Country: ${destinationCountry}`,
      `Current Country: ${currentCountry}`,
      `Passport Status: ${scr.passportStatus}`,
      `Trade: ${trade}`,
      `Experience: ${verifiedExp}`,
      `Previous International / Gulf Experience: ${gulfSummary}`,
      `Verification Readiness: ${verificationStatus}`,
      '----------------------------------------',
      `Full Name: ${data.fullName}`,
      ...(data.nationality ? [`Nationality: ${data.nationality}`] : []),
      `Phone / WhatsApp: ${data.phone}`,
      `Email: ${data.email}`,
      ...(data.portfolioUrl ? [`Portfolio URL: ${data.portfolioUrl}`] : []),
      ...(data.cvFileName ? [`CV Filename: ${data.cvFileName}`] : []),
      '',
      'Cover Note & Qualifications:',
      data.coverNote || 'N/A',
      '',
      '----------------------------------------',
      isAr
        ? 'ملاحظة: يرجى إرفاق السيرة الذاتية (PDF) وفيديو الـ 30 ثانية عبر واتساب عند فتح المحادثة.'
        : 'Note: Please attach your CV/Resume (PDF) and share your 30-second intro & practical trade video on WhatsApp when sending.',
    ];

    const message = lines.join('\n');
    return {
      isInternational: true,
      destinationCountry,
      subject,
      message,
      whatsappHref: `https://wa.me/${APEX_CAREERS_WHATSAPP_NUMBER}?text=${encodeURIComponent(
        message,
      )}`,
      emailHref: `mailto:${APEX_CAREERS_EMAIL}?subject=${encodeURIComponent(
        subject,
      )}&body=${encodeURIComponent(message)}`,
    };
  }

  const subject = isAr
    ? `طلب توظيف: ${data.fullName} — ${data.position}`
    : `Job Application: ${data.fullName} — ${data.position}`;

  const message = isAr
    ? [
        'طلب توظيف — أبيكس إنتربرايز هب (سلطنة عُمان)',
        '----------------------------------------',
        `دولة العمل المطلوبة: ${destinationCountry}`,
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
        'Job Application — Apex Enterprise Hub (Oman)',
        '----------------------------------------',
        `Work Country: ${destinationCountry}`,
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

  return {
    isInternational: false,
    destinationCountry,
    subject,
    message,
    whatsappHref: `https://wa.me/${APEX_CAREERS_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message,
    )}`,
    emailHref: `mailto:${APEX_CAREERS_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(message)}`,
  };
}
