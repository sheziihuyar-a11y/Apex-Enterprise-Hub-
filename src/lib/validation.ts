import type { InquiryRecord, SiteContent, ShowcaseCategory } from '../types/cms';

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

