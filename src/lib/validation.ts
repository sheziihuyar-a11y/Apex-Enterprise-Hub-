import type {
  InquiryRecord,
  JobApplicationRecord,
  SiteContent,
  ShowcaseCategory,
} from '../types/cms';

export const ALLOWED_SERVICE_CATEGORIES = [
  'Manpower & Warehousing',
  'Clothing Branding & Printing',
  'AC Maintenance',
  'Deep Cleaning & Pest Control',
  'Moving & Packing',
  'Website Design',
  'Logo & Branding',
  'Video Editing & Graphic Design',
  'AI Assistants & Chatbots',
  'Other',
] as const;

export const ALLOWED_CONTACT_METHODS = ['Email', 'Phone', 'WhatsApp'] as const;

export interface InquiryFormInput {
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  serviceCategory: string;
  preferredContactMethod: string;
  projectDetails: string;
  website_url?: string;
  formRenderedAt?: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  isSpam?: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d][\d\s\-().]{6,24}$/;

export function validateInquiryInput(
  input: InquiryFormInput,
  nowMs: number = Date.now(),
): ValidationResult {
  const errors: Record<string, string> = {};

  // Honeypot spam check
  if (input.website_url && input.website_url.trim().length > 0) {
    return { valid: false, errors: { form: 'Submission rejected.' }, isSpam: true };
  }

  // Timing-based bot protection (submitted faster than 800ms after render)
  if (
    typeof input.formRenderedAt === 'number' &&
    Number.isFinite(input.formRenderedAt) &&
    nowMs - input.formRenderedAt < 800
  ) {
    return {
      valid: false,
      errors: { form: 'Please review your inquiry details before submitting.' },
      isSpam: true,
    };
  }

  const fullName = (input.fullName || '').trim();
  const companyName = (input.companyName || '').trim();
  const email = (input.email || '').trim();
  const phone = (input.phone || '').trim();
  const serviceCategory = (input.serviceCategory || '').trim();
  const preferredContactMethod = (input.preferredContactMethod || '').trim();
  const projectDetails = (input.projectDetails || '').trim();

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Please enter your full name (2–120 characters).';
  }

  if (companyName.length > 120) {
    errors.companyName = 'Company name must be 120 characters or fewer.';
  }

  if (!EMAIL_REGEX.test(email) || email.length > 180) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid phone or WhatsApp number.';
  }

  if (!serviceCategory || serviceCategory.length > 100) {
    errors.serviceCategory = 'Please select a service category.';
  }

  if (!ALLOWED_CONTACT_METHODS.includes(preferredContactMethod as (typeof ALLOWED_CONTACT_METHODS)[number])) {
    errors.preferredContactMethod = 'Please choose a preferred contact method.';
  }

  if (projectDetails.length < 10 || projectDetails.length > 3000) {
    errors.projectDetails = 'Please share project details (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface QuickBookingInput {
  fullName: string;
  phone: string;
  email?: string;
  companyName?: string;
  serviceCategory: string;
  preferredContactMethod?: string;
  dealSummary: string;
  preferredSchedule?: string;
}

export interface QuickBookingValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  normalized: {
    fullName: string;
    phone: string;
    email: string;
    companyName: string;
    serviceCategory: string;
    preferredContactMethod: 'Email' | 'Phone' | 'WhatsApp';
    projectDetails: string;
  };
}

export function validateQuickBookingInput(
  input: QuickBookingInput,
): QuickBookingValidationResult {
  const errors: Record<string, string> = {};

  const fullName = (input.fullName || '').trim();
  const phone = (input.phone || '').trim();
  const email = (input.email || '').trim();
  const companyName = (input.companyName || '').trim();
  const rawCategory = (input.serviceCategory || '').trim();
  const serviceCategory = ALLOWED_SERVICE_CATEGORIES.includes(
    rawCategory as (typeof ALLOWED_SERVICE_CATEGORIES)[number],
  )
    ? rawCategory
    : 'Other';
  const rawMethod = (input.preferredContactMethod || '').trim();
  const preferredContactMethod: 'Email' | 'Phone' | 'WhatsApp' =
    ALLOWED_CONTACT_METHODS.includes(rawMethod as (typeof ALLOWED_CONTACT_METHODS)[number])
      ? (rawMethod as 'Email' | 'Phone' | 'WhatsApp')
      : 'WhatsApp';
  const dealSummary = (input.dealSummary || '').trim();
  const preferredSchedule = (input.preferredSchedule || '').trim();

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Please share your name (at least 2 characters).';
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid phone or WhatsApp number.';
  }
  if (email.length > 0 && (!EMAIL_REGEX.test(email) || email.length > 180)) {
    errors.email = 'Please enter a valid email address or leave it blank.';
  }
  if (companyName.length > 120) {
    errors.companyName = 'Company name must be 120 characters or fewer.';
  }
  if (dealSummary.length < 4 || dealSummary.length > 2500) {
    errors.dealSummary = 'Please tell us briefly what service or deal you want to book.';
  }

  const scheduleLine = preferredSchedule ? ` | Preferred time: ${preferredSchedule}` : '';
  const projectDetails = `[Booked via Apex Assistant] ${dealSummary}${scheduleLine}`;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      fullName,
      phone,
      email: email || 'Booked via Assistant',
      companyName,
      serviceCategory,
      preferredContactMethod,
      projectDetails,
    },
  };
}

/**
 * Validates and sanitizes dynamic URLs before rendering in href or src attributes.
 * Blocks javascript:, vbscript:, and untrusted data: URIs.
 */
export function sanitizeSafeUrl(rawUrl: string | undefined | null): string {
  const value = (rawUrl || '').trim();
  if (!value) return '';

  // Allow safe relative paths (e.g. /uploads/... or /src/assets/... or #section)
  if (value.startsWith('/') || value.startsWith('#')) {
    if (value.startsWith('//')) return '';
    return value;
  }

  try {
    const parsed = new URL(value);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return value;
    }
    return '';
  } catch {
    return '';
  }
}

export function buildWhatsAppUrl(phoneRaw: string, prefillText?: string): string {
  const digits = (phoneRaw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const base = `https://wa.me/${digits}`;
  if (prefillText && prefillText.trim().length > 0) {
    return `${base}?text=${encodeURIComponent(prefillText.trim())}`;
  }
  return base;
}

export function filterShowcaseItems(
  items: SiteContent['showcase']['items'],
  category: 'all' | ShowcaseCategory,
  includeUnpublished: boolean = false,
): SiteContent['showcase']['items'] {
  return items.filter((item) => {
    if (!includeUnpublished && !item.published) return false;
    if (category === 'all') return true;
    return item.category === category;
  });
}

export function filterInquiries(
  inquiries: InquiryRecord[],
  statusFilter: 'all' | InquiryRecord['status'],
  query: string,
): InquiryRecord[] {
  const normalizedQuery = query.trim().toLowerCase();
  return inquiries.filter((inq) => {
    if (statusFilter !== 'all' && inq.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return (
      inq.fullName.toLowerCase().includes(normalizedQuery) ||
      inq.companyName.toLowerCase().includes(normalizedQuery) ||
      inq.email.toLowerCase().includes(normalizedQuery) ||
      inq.serviceCategory.toLowerCase().includes(normalizedQuery) ||
      inq.projectDetails.toLowerCase().includes(normalizedQuery)
    );
  });
}

export interface AiChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AiChatValidationResult {
  valid: boolean;
  error?: string;
  message: string;
  language: 'en' | 'ar';
  history: AiChatTurn[];
}

export function validateAiChatInput(raw: {
  message?: unknown;
  history?: unknown;
  language?: unknown;
}): AiChatValidationResult {
  const message = typeof raw.message === 'string' ? raw.message.trim() : '';
  const language: 'en' | 'ar' = raw.language === 'ar' ? 'ar' : 'en';

  if (message.length === 0) {
    return {
      valid: false,
      error: language === 'ar' ? 'يرجى كتابة سؤالك أولاً.' : 'Please enter a message.',
      message: '',
      language,
      history: [],
    };
  }

  if (message.length > 1500) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'الرسالة طويلة جداً (الحد الأقصى 1500 حرف).'
          : 'Message is too long (1,500 characters max).',
      message: '',
      language,
      history: [],
    };
  }

  const history: AiChatTurn[] = [];
  if (Array.isArray(raw.history)) {
    for (const item of raw.history.slice(-10)) {
      if (
        item &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string'
      ) {
        const cleanText = item.text.trim().slice(0, 1500);
        if (cleanText.length > 0) {
          history.push({ role: item.role, text: cleanText });
        }
      }
    }
  }

  return {
    valid: true,
    message,
    language,
    history,
  };
}

export interface ParsedAiAssistantPayload {
  reply: string;
  recommendedService: string;
  followUpSuggestions: string[];
}

export function parseAiAssistantPayload(rawText: string | undefined): ParsedAiAssistantPayload {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return {
      reply: '',
      recommendedService: '',
      followUpSuggestions: [],
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as {
      reply?: unknown;
      recommendedService?: unknown;
      followUpSuggestions?: unknown;
    };
    const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
    const candidateSvc =
      typeof parsed.recommendedService === 'string' ? parsed.recommendedService.trim() : '';
    const recommendedService = ALLOWED_SERVICE_CATEGORIES.includes(
      candidateSvc as (typeof ALLOWED_SERVICE_CATEGORIES)[number],
    )
      ? candidateSvc
      : '';

    const followUpSuggestions = Array.isArray(parsed.followUpSuggestions)
      ? parsed.followUpSuggestions
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim())
          .slice(0, 3)
      : [];

    return {
      reply,
      recommendedService,
      followUpSuggestions,
    };
  } catch {
    return {
      reply: trimmed,
      recommendedService: '',
      followUpSuggestions: [],
    };
  }
}

export const MAX_CV_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_CV_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;

export const ALLOWED_CV_MIMES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
] as const;

export const ALLOWED_OMAN_PRESENCE = ['In Oman', 'Outside Oman'] as const;

export interface JobApplicationFormInput {
  fullName: string;
  nationality: string;
  omanPresence: string;
  email: string;
  phone: string;
  location: string;
  visaStatus: string;
  position: string;
  experienceYears: string;
  portfolioUrl?: string;
  coverNote: string;
  cvOriginalName: string;
  cvSizeBytes?: number;
  website_url?: string;
  formRenderedAt?: number;
}

export function sanitizeCvFileName(rawName: string): string {
  const base = (rawName || 'resume.pdf').replace(/\\/g, '/').split('/').pop() || 'resume.pdf';
  const cleaned = base
    .replace(/[^a-zA-Z0-9._\-\s()]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  return cleaned || 'resume.pdf';
}

export function getCvExtension(fileName: string): '.pdf' | '.doc' | '.docx' | '' {
  const lower = (fileName || '').trim().toLowerCase();
  if (lower.endsWith('.pdf')) return '.pdf';
  if (lower.endsWith('.docx')) return '.docx';
  if (lower.endsWith('.doc')) return '.doc';
  return '';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateJobApplicationInput(
  input: JobApplicationFormInput,
  nowMs: number = Date.now(),
): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.website_url && input.website_url.trim().length > 0) {
    return { valid: false, errors: { form: 'Submission rejected.' }, isSpam: true };
  }

  if (
    typeof input.formRenderedAt === 'number' &&
    Number.isFinite(input.formRenderedAt) &&
    nowMs - input.formRenderedAt < 800
  ) {
    return {
      valid: false,
      errors: { form: 'Please review your application details before submitting.' },
      isSpam: true,
    };
  }

  const fullName = (input.fullName || '').trim();
  const nationality = (input.nationality || '').trim();
  const omanPresence = (input.omanPresence || '').trim();
  const email = (input.email || '').trim();
  const phone = (input.phone || '').trim();
  const location = (input.location || '').trim();
  const visaStatus = (input.visaStatus || '').trim();
  const position = (input.position || '').trim();
  const experienceYears = (input.experienceYears || '').trim();
  const portfolioUrl = (input.portfolioUrl || '').trim();
  const coverNote = (input.coverNote || '').trim();
  const cvOriginalName = (input.cvOriginalName || '').trim();

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Please enter your full name (2–120 characters).';
  }

  if (nationality.length < 2 || nationality.length > 80) {
    errors.nationality = 'Please select or enter your nationality.';
  }

  if (!ALLOWED_OMAN_PRESENCE.includes(omanPresence as (typeof ALLOWED_OMAN_PRESENCE)[number])) {
    errors.omanPresence = 'Please select whether you are currently In Oman or Outside Oman.';
  }

  if (!EMAIL_REGEX.test(email) || email.length > 180) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid phone or WhatsApp number.';
  }

  if (location.length < 2 || location.length > 120) {
    errors.location =
      omanPresence === 'Outside Oman'
        ? 'Please enter your current country and city.'
        : 'Please select your current city in Oman.';
  }

  if (visaStatus.length < 2 || visaStatus.length > 120) {
    errors.visaStatus = 'Please select your work authorization or visa status.';
  }

  if (position.length < 2 || position.length > 160) {
    errors.position = 'Please select or specify the position you are applying for.';
  }

  if (experienceYears.length < 1 || experienceYears.length > 80) {
    errors.experienceYears = 'Please select your years of experience.';
  }

  if (portfolioUrl.length > 0) {
    if (portfolioUrl.length > 300 || !sanitizeSafeUrl(portfolioUrl) || !/^https?:\/\//i.test(portfolioUrl)) {
      errors.portfolioUrl = 'Portfolio or LinkedIn link must start with http:// or https://.';
    }
  }

  if (coverNote.length < 15 || coverNote.length > 3000) {
    errors.coverNote = 'Please summarize your experience and key skills (at least 15 characters).';
  }

  const ext = getCvExtension(cvOriginalName);
  if (!ext) {
    errors.cv = 'Please upload your CV as a PDF, DOC, or DOCX file.';
  }

  if (typeof input.cvSizeBytes === 'number') {
    if (input.cvSizeBytes <= 0 || input.cvSizeBytes > MAX_CV_FILE_BYTES) {
      errors.cv = 'CV file size must be between 1 byte and 5 MB.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface ParsedCvPayload {
  valid: boolean;
  error?: string;
  extension?: 'pdf' | 'doc' | 'docx';
  mimeType?: string;
  bytes?: Uint8Array;
}

function hasMagicBytes(bytes: Uint8Array, expected: number[]): boolean {
  if (bytes.length < expected.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[i] !== expected[i]) return false;
  }
  return true;
}

export function validateCvUploadPayload(
  cvOriginalName: string,
  cvDataUrl: string,
): ParsedCvPayload {
  const ext = getCvExtension(cvOriginalName);
  if (!ext) {
    return { valid: false, error: 'Only PDF, DOC, or DOCX CV files are accepted.' };
  }

  const trimmed = (cvDataUrl || '').trim();
  const match = /^data:([a-zA-Z0-9.+\-/]+);base64,([A-Za-z0-9+/=]+)$/.exec(trimmed);
  if (!match) {
    return { valid: false, error: 'Invalid CV file encoding. Please upload your file again.' };
  }

  const declaredMime = match[1].toLowerCase();
  if (!ALLOWED_CV_MIMES.includes(declaredMime as (typeof ALLOWED_CV_MIMES)[number])) {
    return { valid: false, error: 'Unsupported CV file format. Please upload PDF, DOC, or DOCX.' };
  }

  let bytes: Uint8Array;
  try {
    const binaryStr = atob(match[2]);
    bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i += 1) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
  } catch {
    return { valid: false, error: 'Could not decode CV file data.' };
  }

  if (bytes.length === 0 || bytes.length > MAX_CV_FILE_BYTES) {
    return { valid: false, error: 'CV file size must be between 1 byte and 5 MB.' };
  }

  // Verify magic bytes match claimed extension
  if (ext === '.pdf') {
    // %PDF-
    if (!hasMagicBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
      return { valid: false, error: 'Uploaded PDF file signature is invalid.' };
    }
    return { valid: true, extension: 'pdf', mimeType: 'application/pdf', bytes };
  }

  if (ext === '.docx') {
    // ZIP container signature PK\x03\x04
    if (!hasMagicBytes(bytes, [0x50, 0x4b, 0x03, 0x04])) {
      return { valid: false, error: 'Uploaded DOCX file signature is invalid.' };
    }
    return {
      valid: true,
      extension: 'docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      bytes,
    };
  }

  // .doc OLE2 compound document signature D0 CF 11 E0 A1 B1 1A E1
  if (!hasMagicBytes(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    return { valid: false, error: 'Uploaded DOC file signature is invalid.' };
  }
  return { valid: true, extension: 'doc', mimeType: 'application/msword', bytes };
}

export function filterJobApplications(
  applications: JobApplicationRecord[],
  statusFilter: 'all' | JobApplicationRecord['status'],
  query: string,
): JobApplicationRecord[] {
  const normalizedQuery = query.trim().toLowerCase();
  return applications.filter((app) => {
    if (statusFilter !== 'all' && app.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return (
      app.fullName.toLowerCase().includes(normalizedQuery) ||
      (app.nationality || '').toLowerCase().includes(normalizedQuery) ||
      (app.omanPresence || '').toLowerCase().includes(normalizedQuery) ||
      app.email.toLowerCase().includes(normalizedQuery) ||
      app.position.toLowerCase().includes(normalizedQuery) ||
      app.location.toLowerCase().includes(normalizedQuery) ||
      app.coverNote.toLowerCase().includes(normalizedQuery) ||
      app.cvOriginalName.toLowerCase().includes(normalizedQuery)
    );
  });
}


