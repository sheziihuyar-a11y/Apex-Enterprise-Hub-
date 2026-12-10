import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, Type, type FunctionDeclaration, type LiveServerMessage, type Part } from '@google/genai';
import { DEFAULT_SITE_CONTENT } from './src/data/defaultCms.ts';
import {
  ALLOWED_SERVICE_CATEGORIES,
  parseAiAssistantPayload,
  sanitizeCvFileName,
  sanitizeSafeUrl,
  validateAiChatInput,
  validateCvUploadPayload,
  validateInquiryInput,
  validateJobApplicationInput,
  validateQuickBookingInput,
} from './src/lib/validation.ts';
import {
  buildFaqContextText,
  getContextualFollowUps,
} from './src/lib/assistantFaq.ts';
import {
  buildLiveSessionConfig,
  inferRecommendedServiceFromText,
} from './src/lib/voiceUtils.ts';
import type {
  InquiryRecord,
  InquiryStatus,
  JobApplicationRecord,
  JobApplicationStatus,
  SiteContent,
} from './src/types/cms.ts';

// Shared Gemini client for standard text/chat endpoints
const ai = new GoogleGenAI({
  apiKey: (process.env.GEMINI_API_KEY || '').trim(),
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Live API (BidiGenerateContent requires v1beta)
const liveAi = new GoogleGenAI({
  apiKey: (process.env.GEMINI_API_KEY || '').trim(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const CV_UPLOADS_DIR = path.resolve(DATA_DIR, 'cv-uploads');
const CMS_FILE = path.resolve(DATA_DIR, 'apex-cms.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const SECRET_FILE = path.resolve(DATA_DIR, '.session-secret');

let cachedSessionSecret =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : '';

async function getSessionSecret(): Promise<string> {
  if (cachedSessionSecret) return cachedSessionSecret;
  await ensureDirectories();
  try {
    const existing = (await fs.readFile(SECRET_FILE, 'utf8')).trim();
    if (existing.length >= 32) {
      cachedSessionSecret = existing;
      return cachedSessionSecret;
    }
  } catch {
    // Generate on first boot
  }
  const generated = crypto.randomBytes(32).toString('hex');
  await fs.writeFile(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  cachedSessionSecret = generated;
  return cachedSessionSecret;
}

interface PersistedStore {
  content: SiteContent;
  inquiries: InquiryRecord[];
  jobApplications: JobApplicationRecord[];
}

interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface AuthenticatedRequest extends Request {
  adminRole?: 'admin';
}

const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 15;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitMap.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  return true;
}

async function ensureDirectories(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.mkdir(CV_UPLOADS_DIR, { recursive: true });
}

async function readStore(): Promise<PersistedStore> {
  await ensureDirectories();
  try {
    const raw = await fs.readFile(CMS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const content = parsed.content ? { ...DEFAULT_SITE_CONTENT, ...parsed.content } : DEFAULT_SITE_CONTENT;
    if (
      content.hero?.imageUrl === '/src/assets/images/hero_apex_ecosystem_1796408607942.jpg' ||
      content.hero?.imageUrl === '/src/assets/images/apex_hero_matched_1796758444466.jpg'
    ) {
      content.hero = { ...content.hero, imageUrl: DEFAULT_SITE_CONTENT.hero.imageUrl };
    }
    const defaultServiceImgById = new Map(
      DEFAULT_SITE_CONTENT.services.map((s) => [s.id, s.imageUrl]),
    );
    if (Array.isArray(content.services)) {
      content.services = content.services.map((s) => {
        const fallbackImg = defaultServiceImgById.get(s.id);
        return !s.imageUrl && fallbackImg ? { ...s, imageUrl: fallbackImg } : s;
      });
    }
    const defaultShowcaseImgById = new Map(
      DEFAULT_SITE_CONTENT.showcase.items.map((item) => [item.id, item.imageUrl]),
    );
    if (content.showcase && Array.isArray(content.showcase.items)) {
      content.showcase = {
        ...content.showcase,
        items: content.showcase.items.map((item) => {
          const fallbackImg = defaultShowcaseImgById.get(item.id);
          return !item.imageUrl && fallbackImg ? { ...item, imageUrl: fallbackImg } : item;
        }),
      };
    }
    return {
      content,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      jobApplications: Array.isArray(parsed.jobApplications) ? parsed.jobApplications : [],
    };
  } catch {
    const initial: PersistedStore = {
      content: DEFAULT_SITE_CONTENT,
      inquiries: [],
      jobApplications: [],
    };
    await writeStore(initial);
    return initial;
  }
}

async function writeStore(store: PersistedStore): Promise<void> {
  await ensureDirectories();
  const tempFile = `${CMS_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tempFile, CMS_FILE);
}

async function readAdminAuth(): Promise<AdminAuthRecord | null> {
  try {
    const raw = await fs.readFile(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminAuthRecord>;
    if (parsed.salt && parsed.hash) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        claimedAt: parsed.claimedAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyTimingSafeStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminToken(): string {
  const payload = {
    role: 'admin' as const,
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', cachedSessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig || !cachedSessionSecret) return false;

  const expectedSig = crypto
    .createHmac('sha256', cachedSessionSecret)
    .update(encoded)
    .digest('base64url');

  if (!verifyTimingSafeStrings(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  req.adminRole = 'admin';
  next();
}

function sanitizeContentUrls(content: SiteContent): SiteContent {
  return {
    ...content,
    customLogoUrl: sanitizeSafeUrl(content.customLogoUrl),
    hero: {
      ...content.hero,
      imageUrl: sanitizeSafeUrl(content.hero.imageUrl),
    },
    about: {
      ...content.about,
      imageUrl: sanitizeSafeUrl(content.about.imageUrl),
    },
    services: (content.services || []).map((svc) => ({
      ...svc,
      imageUrl: sanitizeSafeUrl(svc.imageUrl),
    })),
    showcase: {
      ...content.showcase,
      items: (content.showcase?.items || []).map((item) => ({
        ...item,
        imageUrl: sanitizeSafeUrl(item.imageUrl),
      })),
    },
    socialLinks: (content.socialLinks || []).map((link) => ({
      ...link,
      url: sanitizeSafeUrl(link.url) || '#',
    })),
  };
}

async function startServer(): Promise<void> {
  await ensureDirectories();
  await getSessionSecret();
  await readStore();

  const app = express();
  app.set('trust proxy', 1);

  const allowedCorsOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (allowedCorsOrigins.length > 0) {
    app.use('/api', (req, res, next) => {
      const origin = req.headers.origin;
      if (origin && (allowedCorsOrigins.includes('*') || allowedCorsOrigins.includes(origin))) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  app.use(express.json({ limit: '10mb' }));

  // Serve uploaded files safely without MIME sniffing
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(UPLOADS_DIR),
  );

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public CMS content (only published items)
  app.get('/api/content', async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const store = await readStore();
      const publicContent: SiteContent = {
        ...store.content,
        services: store.content.services.filter((s) => s.published !== false),
        showcase: {
          ...store.content.showcase,
          items: store.content.showcase.items.filter((i) => i.published !== false),
        },
      };
      res.json(publicContent);
    } catch {
      res.status(500).json({ error: 'Failed to load site content.' });
    }
  });

  // Public contact inquiry submission
  app.post('/api/inquiries', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes before trying again.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const input = {
      fullName: typeof body.fullName === 'string' ? body.fullName : '',
      companyName: typeof body.companyName === 'string' ? body.companyName : '',
      email: typeof body.email === 'string' ? body.email : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      serviceCategory: typeof body.serviceCategory === 'string' ? body.serviceCategory : '',
      preferredContactMethod:
        typeof body.preferredContactMethod === 'string' ? body.preferredContactMethod : 'Email',
      projectDetails: typeof body.projectDetails === 'string' ? body.projectDetails : '',
      website_url: typeof body.website_url === 'string' ? body.website_url : '',
      formRenderedAt:
        typeof body.formRenderedAt === 'number' ? body.formRenderedAt : undefined,
    };

    const validation = validateInquiryInput(input);
    if (!validation.valid) {
      res.status(400).json({
        error: validation.errors.form || 'Please review the highlighted fields.',
        errors: validation.errors,
      });
      return;
    }

    try {
      const store = await readStore();
      const newRecord: InquiryRecord = {
        id: crypto.randomUUID(),
        fullName: input.fullName.trim(),
        companyName: input.companyName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        serviceCategory: input.serviceCategory.trim(),
        preferredContactMethod: input.preferredContactMethod as InquiryRecord['preferredContactMethod'],
        projectDetails: input.projectDetails.trim(),
        status: 'new',
        createdAt: new Date().toISOString(),
      };
      store.inquiries.unshift(newRecord);
      await writeStore(store);

      res.status(201).json({
        id: newRecord.id,
        createdAt: newRecord.createdAt,
        message: 'Inquiry received successfully. Our team will contact you shortly.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to save inquiry right now. Please try again.' });
    }
  });

  // Public job seeker application submission with private CV upload
  app.post('/api/job-applications', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many submissions. Please wait a few minutes before trying again.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const cvOriginalName = sanitizeCvFileName(
      typeof body.cvOriginalName === 'string' ? body.cvOriginalName : '',
    );
    const cvDataUrl = typeof body.cvDataUrl === 'string' ? body.cvDataUrl : '';

    const cvCheck = validateCvUploadPayload(cvOriginalName, cvDataUrl);
    if (!cvCheck.valid || !cvCheck.bytes || !cvCheck.extension || !cvCheck.mimeType) {
      res.status(400).json({
        error: cvCheck.error || 'Please upload a valid PDF, DOC, or DOCX CV up to 5 MB.',
        errors: { cv: cvCheck.error || 'Please upload a valid PDF, DOC, or DOCX CV up to 5 MB.' },
      });
      return;
    }

    const input = {
      fullName: typeof body.fullName === 'string' ? body.fullName : '',
      nationality: typeof body.nationality === 'string' ? body.nationality : '',
      omanPresence: typeof body.omanPresence === 'string' ? body.omanPresence : '',
      email: typeof body.email === 'string' ? body.email : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      location: typeof body.location === 'string' ? body.location : '',
      visaStatus: typeof body.visaStatus === 'string' ? body.visaStatus : '',
      position: typeof body.position === 'string' ? body.position : '',
      experienceYears: typeof body.experienceYears === 'string' ? body.experienceYears : '',
      portfolioUrl: typeof body.portfolioUrl === 'string' ? body.portfolioUrl : '',
      coverNote: typeof body.coverNote === 'string' ? body.coverNote : '',
      cvOriginalName,
      cvSizeBytes: cvCheck.bytes.length,
      website_url: typeof body.website_url === 'string' ? body.website_url : '',
      formRenderedAt: typeof body.formRenderedAt === 'number' ? body.formRenderedAt : undefined,
    };

    const validation = validateJobApplicationInput(input);
    if (!validation.valid) {
      res.status(400).json({
        error: validation.errors.form || 'Please review the highlighted fields.',
        errors: validation.errors,
      });
      return;
    }

    const storedFileName = `${crypto.randomUUID()}.${cvCheck.extension}`;
    const targetPath = path.resolve(CV_UPLOADS_DIR, storedFileName);
    if (!targetPath.startsWith(CV_UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid CV storage destination.' });
      return;
    }

    try {
      await ensureDirectories();
      await fs.writeFile(targetPath, Buffer.from(cvCheck.bytes));

      const store = await readStore();
      const newApplication: JobApplicationRecord = {
        id: crypto.randomUUID(),
        fullName: input.fullName.trim(),
        nationality: input.nationality.trim(),
        omanPresence: input.omanPresence.trim() as JobApplicationRecord['omanPresence'],
        email: input.email.trim(),
        phone: input.phone.trim(),
        location: input.location.trim(),
        visaStatus: input.visaStatus.trim(),
        position: input.position.trim(),
        experienceYears: input.experienceYears.trim(),
        portfolioUrl: sanitizeSafeUrl(input.portfolioUrl),
        coverNote: input.coverNote.trim(),
        cvOriginalName,
        cvMimeType: cvCheck.mimeType,
        cvSizeBytes: cvCheck.bytes.length,
        cvStoredFileName: storedFileName,
        status: 'new',
        createdAt: new Date().toISOString(),
      };

      store.jobApplications.unshift(newApplication);
      await writeStore(store);

      res.status(201).json({
        id: newApplication.id,
        createdAt: newApplication.createdAt,
        message: 'Application submitted successfully. Our HR team will review your CV.',
      });
    } catch {
      try {
        await fs.unlink(targetPath);
      } catch {
        // Ignore cleanup errors
      }
      res.status(500).json({ error: 'Unable to submit application right now. Please try again.' });
    }
  });

  // Public customer deal & service booking route (used by AI Assistant quick-book & conversational deals)
  app.post('/api/bookings', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many requests. Please wait a few minutes before trying again.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const validation = validateQuickBookingInput({
      fullName: typeof body.fullName === 'string' ? body.fullName : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      email: typeof body.email === 'string' ? body.email : '',
      companyName: typeof body.companyName === 'string' ? body.companyName : '',
      serviceCategory:
        typeof body.serviceCategory === 'string' ? body.serviceCategory : 'Other',
      preferredContactMethod:
        typeof body.preferredContactMethod === 'string'
          ? body.preferredContactMethod
          : 'WhatsApp',
      dealSummary: typeof body.dealSummary === 'string' ? body.dealSummary : '',
      preferredSchedule:
        typeof body.preferredSchedule === 'string' ? body.preferredSchedule : '',
    });

    if (!validation.valid) {
      res.status(400).json({
        error:
          Object.values(validation.errors)[0] || 'Please review the booking details.',
        errors: validation.errors,
      });
      return;
    }

    try {
      const store = await readStore();
      const newRecord: InquiryRecord = {
        id: crypto.randomUUID(),
        fullName: validation.normalized.fullName,
        companyName: validation.normalized.companyName,
        email: validation.normalized.email,
        phone: validation.normalized.phone,
        serviceCategory: validation.normalized.serviceCategory,
        preferredContactMethod: validation.normalized.preferredContactMethod,
        projectDetails: validation.normalized.projectDetails,
        status: 'new',
        createdAt: new Date().toISOString(),
      };
      store.inquiries.unshift(newRecord);
      await writeStore(store);

      res.status(201).json({
        id: newRecord.id,
        fullName: newRecord.fullName,
        phone: newRecord.phone,
        email: newRecord.email,
        serviceCategory: newRecord.serviceCategory,
        dealSummary: typeof body.dealSummary === 'string' ? body.dealSummary.trim() : '',
        preferredContactMethod: newRecord.preferredContactMethod,
        createdAt: newRecord.createdAt,
        message: 'Deal booking confirmed! Our team in Oman will reach out shortly.',
      });
    } catch {
      res.status(500).json({
        error: 'Unable to save booking right now. Please try again.',
      });
    }
  });

  // Public AI Assistant (Gemini 4 Hydrogen proxy grounded in live CMS content)
  app.post('/api/ai-assistant', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`ai:${clientIp}`)) {
      res.status(429).json({
        error: 'Too many assistant requests. Please wait a few minutes and try again.',
      });
      return;
    }

    const validation = validateAiChatInput({
      message: req.body?.message,
      history: req.body?.history,
      language: req.body?.language,
    });

    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          validation.language === 'ar'
            ? 'خدمة المساعد الذكي غير مهيأة حالياً. يرجى ضبط مفتاح GEMINI_API_KEY في إعدادات الأسرار.'
            : 'The AI Assistant is awaiting configuration. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const store = await readStore();
      const publishedServices = store.content.services.filter((s) => s.published !== false);
      const serviceSummary = publishedServices
        .map(
          (s) =>
            `- [${s.dropdownOption}] ${s.title.en} (${s.title.ar}): ${s.description.en} | Benefits: ${s.benefits.en.join(', ')}`,
        )
        .join('\n');

      const faqContext = buildFaqContextText();
      const systemInstruction = [
        `You are Noor, a warm, friendly human coordinator at Apex Enterprise Hub in Oman.`,
        `Respond exclusively in ${validation.language === 'ar' ? 'natural, warm everyday Arabic suited for customers in Oman' : 'natural, friendly everyday English'}.`,
        `Talk like a real helpful person—warm, relaxed, approachable, using everyday phrasing (no stiff corporate jargon or robotic disclaimers) in 2 to 4 clear sentences.`,
        `Only state facts from the verified company profile and Q&A guide below. Never invent fixed prices, fake client names, or unverified guarantees.`,
        `Company Contact: Phone/WhatsApp ${store.content.contactInfo.phone}, Email ${store.content.contactInfo.email}, Location ${store.content.contactInfo.location.en}, Hours ${store.content.contactInfo.businessHours.en}.`,
        `Available Services:\n${serviceSummary}`,
        `Verified Customer Q&A:\n${faqContext}`,
        `If the visitor asks about a service or bundle deal, set "recommendedService" to the closest matching value from: ${ALLOWED_SERVICE_CATEGORIES.join(', ')}. Otherwise set "recommendedService" to "".`,
        `Provide 2 natural, helpful next questions or actions in "followUpSuggestions" in ${validation.language === 'ar' ? 'Arabic' : 'English'}.`,
      ].join('\n\n');

      const contents = [
        ...validation.history.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: validation.message }],
        },
      ];

      const callConciergeModel = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Concise executive concierge reply in the requested language.',
                },
                recommendedService: {
                  type: Type.STRING,
                  description:
                    'Exact service category dropdown option if relevant, or empty string.',
                },
                followUpSuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Up to 2 short suggested follow-up prompts.',
                },
              },
            },
          },
        });

      let response;
      try {
        response = await callConciergeModel();
      } catch (firstErr: unknown) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const isClientConfigError =
          firstMsg.includes('API_KEY_INVALID') ||
          firstMsg.includes('403') ||
          firstMsg.includes('PERMISSION_DENIED') ||
          firstMsg.includes('404') ||
          firstMsg.includes('NOT_FOUND') ||
          firstMsg.includes('400');
        if (isClientConfigError) {
          throw firstErr;
        }
        await new Promise((resolve) => setTimeout(resolve, 750));
        response = await callConciergeModel();
      }

      const parsed = parseAiAssistantPayload(response.text);
      if (!parsed.reply) {
        res.status(502).json({
          error:
            validation.language === 'ar'
              ? 'لم يتم استلام رد من المساعد الذكي. يرجى المحاولة مرة أخرى.'
              : 'No response was returned by the AI Assistant. Please try again.',
        });
        return;
      }

      res.json(parsed);
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : String(err);
      console.error('AI Assistant error:', errMessage);
      if (
        errMessage.includes('API_KEY_INVALID') ||
        errMessage.includes('403') ||
        errMessage.includes('PERMISSION_DENIED')
      ) {
        res.status(502).json({
          error:
            validation.language === 'ar'
              ? 'تعذر التحقق من مفتاح الذكاء الاصطناعي. يرجى مراجعة إعدادات الأسرار.'
              : 'Unable to authenticate with the AI service. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (errMessage.includes('404') || errMessage.includes('NOT_FOUND')) {
        res.status(502).json({
          error:
            validation.language === 'ar'
              ? 'تعذر العثور على نموذج المساعد الذكي المحدد حالياً.'
              : 'The configured AI model is temporarily unavailable.',
        });
        return;
      }
      if (errMessage.includes('429') || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            validation.language === 'ar'
              ? 'تم بلوغ الحد المؤقت للطلبات. يرجى المحاولة بعد قليل.'
              : 'The AI service is temporarily busy. Please try again shortly.',
        });
        return;
      }
      res.status(502).json({
        error:
          validation.language === 'ar'
            ? 'حدث خطأ أثناء الاتصال بالمساعد الذكي. يرجى المحاولة مرة أخرى.'
            : 'Unable to reach the AI Assistant right now. Please try again.',
      });
    }
  });

  // Low-latency SSE Streaming AI Assistant for instant progressive text responses
  app.post('/api/ai-assistant/stream', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`ai:${clientIp}`)) {
      res.status(429).json({
        error: 'Too many assistant requests. Please wait a few minutes and try again.',
      });
      return;
    }

    const validation = validateAiChatInput({
      message: req.body?.message,
      history: req.body?.history,
      language: req.body?.language,
    });

    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          validation.language === 'ar'
            ? 'خدمة المساعد الذكي غير مهيأة حالياً. يرجى ضبط مفتاح GEMINI_API_KEY في إعدادات الأسرار.'
            : 'The AI Assistant is awaiting configuration. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const store = await readStore();
      const publishedServices = store.content.services.filter((s) => s.published !== false);
      const serviceSummary = publishedServices
        .map(
          (s) =>
            `- [${s.dropdownOption}] ${s.title.en} (${s.title.ar}): ${s.description.en} | Benefits: ${s.benefits.en.join(', ')}`,
        )
        .join('\n');
      const faqContext = buildFaqContextText();
      const systemInstruction = [
        'You are Noor, a warm, friendly human coordinator for Apex Enterprise Hub in Oman.',
        `Respond exclusively in ${validation.language === 'ar' ? 'warm, natural everyday Arabic suited for customers in Oman' : 'warm, friendly, conversational English'}.`,
        'Write like a real helpful person chatting naturally—friendly, relaxed, clear, and genuine (2 to 4 concise plain-text sentences, no markdown bullets, headings, or robotic stiffness).',
        'Answer questions warmly using the verified services and Q&A guide below. When a customer seems interested in booking a service, getting a custom quote, or arranging a bundle deal, smoothly offer to book it for them right here—just ask naturally for their name, WhatsApp/phone number, and brief details if they haven’t shared them yet.',
        'As soon as a customer provides their name, phone/WhatsApp number, and what service or deal they want, call the bookCustomerDeal tool immediately so their booking is saved.',
        'Never invent fixed prices or fake promises. If someone asks cost, explain honestly that quotes are tailored cleanly to scope/quantity and offer to book a free custom deal quote right away.',
        `Contact: Phone/WhatsApp ${store.content.contactInfo.phone}, Email ${store.content.contactInfo.email}, Location ${store.content.contactInfo.location.en}, Hours ${store.content.contactInfo.businessHours.en}.`,
        `Services:\n${serviceSummary}`,
        `Verified Customer Q&A:\n${faqContext}`,
      ].join('\n\n');

      const bookCustomerDealTool: FunctionDeclaration = {
        name: 'bookCustomerDeal',
        description:
          'Books a verified customer service deal, quote request, or appointment with Apex Enterprise Hub once the customer provides their name, phone/WhatsApp number, and service or deal details.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            fullName: {
              type: Type.STRING,
              description: 'Customer full name or first and last name.',
            },
            phone: {
              type: Type.STRING,
              description: 'Customer phone or WhatsApp number (e.g. +968 9XXX XXXX).',
            },
            email: {
              type: Type.STRING,
              description: 'Optional email address if the customer shared one.',
            },
            companyName: {
              type: Type.STRING,
              description: 'Optional company or villa/building name.',
            },
            serviceCategory: {
              type: Type.STRING,
              description: `Must be one of: ${ALLOWED_SERVICE_CATEGORIES.join(', ')}`,
            },
            preferredContactMethod: {
              type: Type.STRING,
              description: 'WhatsApp, Phone, or Email. Default to WhatsApp.',
            },
            dealSummary: {
              type: Type.STRING,
              description:
                'Clear summary of the customer deal, service needed, location in Oman, or bundle scope.',
            },
            preferredSchedule: {
              type: Type.STRING,
              description: 'Optional preferred date, day, or timing mentioned by the customer.',
            },
          },
          required: ['fullName', 'phone', 'serviceCategory', 'dealSummary'],
        },
      };

      const contents = [
        ...validation.history.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: validation.message }],
        },
      ];

      const openStream = (turnContents: typeof contents | Array<Record<string, unknown>>) =>
        ai.models.generateContentStream({
          model: 'gemini-4-hydrogen',
          contents: turnContents as never,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            tools: [{ functionDeclarations: [bookCustomerDealTool] }],
          },
        });

      let fullText = '';
      const capturedParts: Part[] = [];
      let detectedCall: {
        id?: string;
        name: string;
        args: Record<string, unknown>;
      } | null = null;
      let bookedDeal: Record<string, unknown> | null = null;

      try {
        const stream = await openStream(contents);
        for await (const chunk of stream) {
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            for (const part of parts) {
              capturedParts.push(part);
              if (part.functionCall && part.functionCall.name === 'bookCustomerDeal' && !detectedCall) {
                detectedCall = {
                  id: part.functionCall.id,
                  name: part.functionCall.name,
                  args: (part.functionCall.args || {}) as Record<string, unknown>,
                };
              }
            }
          }
          const delta = chunk.text || '';
          if (delta) {
            fullText += delta;
            writeEvent({ delta });
          }
        }
      } catch (firstErr: unknown) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const isConfigErr =
          firstMsg.includes('API_KEY_INVALID') ||
          firstMsg.includes('403') ||
          firstMsg.includes('PERMISSION_DENIED') ||
          firstMsg.includes('404') ||
          firstMsg.includes('NOT_FOUND') ||
          firstMsg.includes('400');
        if (isConfigErr || fullText.length > 0) {
          throw firstErr;
        }
        await new Promise((resolve) => setTimeout(resolve, 400));
        const retryStream = await openStream(contents);
        for await (const chunk of retryStream) {
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            for (const part of parts) {
              capturedParts.push(part);
              if (part.functionCall && part.functionCall.name === 'bookCustomerDeal' && !detectedCall) {
                detectedCall = {
                  id: part.functionCall.id,
                  name: part.functionCall.name,
                  args: (part.functionCall.args || {}) as Record<string, unknown>,
                };
              }
            }
          }
          const delta = chunk.text || '';
          if (delta) {
            fullText += delta;
            writeEvent({ delta });
          }
        }
      }

      if (detectedCall) {
        const rawArgs = detectedCall.args;
        const quickCheck = validateQuickBookingInput({
          fullName: typeof rawArgs.fullName === 'string' ? rawArgs.fullName : '',
          phone: typeof rawArgs.phone === 'string' ? rawArgs.phone : '',
          email: typeof rawArgs.email === 'string' ? rawArgs.email : '',
          companyName: typeof rawArgs.companyName === 'string' ? rawArgs.companyName : '',
          serviceCategory:
            typeof rawArgs.serviceCategory === 'string' ? rawArgs.serviceCategory : 'Other',
          preferredContactMethod:
            typeof rawArgs.preferredContactMethod === 'string'
              ? rawArgs.preferredContactMethod
              : 'WhatsApp',
          dealSummary: typeof rawArgs.dealSummary === 'string' ? rawArgs.dealSummary : '',
          preferredSchedule:
            typeof rawArgs.preferredSchedule === 'string' ? rawArgs.preferredSchedule : '',
        });

        let toolResult: Record<string, unknown>;
        if (quickCheck.valid) {
          const latestStore = await readStore();
          const newRecord: InquiryRecord = {
            id: crypto.randomUUID(),
            fullName: quickCheck.normalized.fullName,
            companyName: quickCheck.normalized.companyName,
            email: quickCheck.normalized.email,
            phone: quickCheck.normalized.phone,
            serviceCategory: quickCheck.normalized.serviceCategory,
            preferredContactMethod: quickCheck.normalized.preferredContactMethod,
            projectDetails: quickCheck.normalized.projectDetails,
            status: 'new',
            createdAt: new Date().toISOString(),
          };
          latestStore.inquiries.unshift(newRecord);
          await writeStore(latestStore);

          bookedDeal = {
            id: newRecord.id,
            fullName: newRecord.fullName,
            phone: newRecord.phone,
            serviceCategory: newRecord.serviceCategory,
            dealSummary:
              typeof rawArgs.dealSummary === 'string' ? rawArgs.dealSummary.trim() : '',
            preferredContactMethod: newRecord.preferredContactMethod,
            createdAt: newRecord.createdAt,
          };
          toolResult = {
            saved: true,
            bookingId: newRecord.id,
            serviceCategory: newRecord.serviceCategory,
            contactPhone: newRecord.phone,
          };
        } else {
          toolResult = {
            saved: false,
            errors: quickCheck.errors,
          };
        }

        const followUpContents = [
          ...contents,
          { role: 'model', parts: capturedParts },
          {
            role: 'user',
            parts: [
              {
                functionResponse: {
                  id: detectedCall.id,
                  name: detectedCall.name,
                  response: toolResult,
                },
              },
            ],
          },
        ];

        const confirmStream = await openStream(followUpContents);
        for await (const chunk of confirmStream) {
          const delta = chunk.text || '';
          if (delta) {
            fullText += delta;
            writeEvent({ delta });
          }
        }
      }

      const recommendedService =
        (bookedDeal && typeof bookedDeal.serviceCategory === 'string'
          ? bookedDeal.serviceCategory
          : '') || inferRecommendedServiceFromText(`${validation.message} ${fullText}`);
      const followUpSuggestions = bookedDeal
        ? []
        : getContextualFollowUps(recommendedService, validation.language);

      writeEvent({
        done: true,
        recommendedService,
        followUpSuggestions,
        bookingConfirmed: bookedDeal || undefined,
      });
      res.end();
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : String(err);
      console.error('AI Stream error:', errMessage);
      const userMsg =
        errMessage.includes('API_KEY_INVALID') ||
        errMessage.includes('403') ||
        errMessage.includes('PERMISSION_DENIED')
          ? validation.language === 'ar'
            ? 'تعذر التحقق من مفتاح الذكاء الاصطناعي. يرجى مراجعة إعدادات الأسرار.'
            : 'Unable to authenticate with the AI service. Please check GEMINI_API_KEY in Settings > Secrets.'
          : validation.language === 'ar'
            ? 'حدث خطأ أثناء البث المباشر للرد. يرجى المحاولة مرة أخرى.'
            : 'Unable to reach the AI Assistant right now. Please try again.';
      writeEvent({ error: userMsg });
      res.end();
    }
  });

  // Admin auth status
  app.get('/api/admin/auth-status', async (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSWORD || '').trim();
    if (envPasscode.length > 0) {
      res.json({ hasEnvPasscode: true, claimed: true });
      return;
    }
    const authRecord = await readAdminAuth();
    res.json({
      hasEnvPasscode: false,
      claimed: Boolean(authRecord),
    });
  });

  // First-run admin password setup (locked once claimed or if ADMIN_PASSWORD env is set)
  app.post('/api/admin/bootstrap', async (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSWORD || '').trim();
    if (envPasscode.length > 0) {
      res.status(409).json({ error: 'Administrator passcode is managed by environment configuration.' });
      return;
    }

    const existing = await readAdminAuth();
    if (existing) {
      res.status(409).json({ error: 'Administrator account has already been claimed.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    const record: AdminAuthRecord = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    await ensureDirectories();
    await fs.writeFile(AUTH_FILE, JSON.stringify(record, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });

    const token = signAdminToken();
    res.status(201).json({ token, role: 'admin' });
  });

  // Admin login
  app.post('/api/admin/login', async (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSWORD || '').trim();
    if (envPasscode.length > 0) {
      const providedHash = crypto.createHash('sha256').update(password).digest('hex');
      const expectedHash = crypto.createHash('sha256').update(envPasscode).digest('hex');
      if (!verifyTimingSafeStrings(providedHash, expectedHash)) {
        res.status(401).json({ error: 'Invalid administrator password.' });
        return;
      }
      res.json({ token: signAdminToken(), role: 'admin' });
      return;
    }

    const authRecord = await readAdminAuth();
    if (!authRecord) {
      res.status(400).json({ error: 'Administrator password has not been set up yet.' });
      return;
    }

    const computedHash = hashPasswordScrypt(password, authRecord.salt);
    if (!verifyTimingSafeStrings(computedHash, authRecord.hash)) {
      res.status(401).json({ error: 'Invalid administrator password.' });
      return;
    }

    res.json({ token: signAdminToken(), role: 'admin' });
  });

  // Admin session check
  app.get('/api/admin/session', requireAdmin, (_req, res) => {
    res.json({ authenticated: true, role: 'admin' });
  });

  // Admin full CMS read
  app.get('/api/admin/content', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const store = await readStore();
    res.json(store.content);
  });

  // Admin full CMS update
  app.put('/api/admin/content', requireAdmin, async (req, res) => {
    const incoming = req.body as Partial<SiteContent>;
    if (!incoming || typeof incoming !== 'object' || !incoming.hero || !Array.isArray(incoming.services)) {
      res.status(400).json({ error: 'Invalid CMS content payload.' });
      return;
    }

    try {
      const store = await readStore();
      const merged: SiteContent = sanitizeContentUrls({
        ...store.content,
        ...incoming,
      });
      store.content = merged;
      await writeStore(store);
      res.json(merged);
    } catch {
      res.status(500).json({ error: 'Failed to update CMS content.' });
    }
  });

  // Admin inquiries management
  app.get('/api/admin/inquiries', requireAdmin, async (_req, res) => {
    const store = await readStore();
    res.json(store.inquiries);
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;
    const status = req.body?.status as InquiryStatus;
    const validStatuses: InquiryStatus[] = ['new', 'reviewed', 'contacted', 'archived'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }

    const store = await readStore();
    const target = store.inquiries.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    target.status = status;
    await writeStore(store);
    res.json(target);
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;
    const store = await readStore();
    const nextInquiries = store.inquiries.filter((item) => item.id !== id);
    if (nextInquiries.length === store.inquiries.length) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    store.inquiries = nextInquiries;
    await writeStore(store);
    res.json({ ok: true });
  });

  // Admin job applications management & authenticated CV downloads
  app.get('/api/admin/job-applications', requireAdmin, async (_req, res) => {
    const store = await readStore();
    res.json(store.jobApplications);
  });

  app.patch('/api/admin/job-applications/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;
    const status = req.body?.status as JobApplicationStatus;
    const validStatuses: JobApplicationStatus[] = ['new', 'reviewed', 'shortlisted', 'rejected'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid application status.' });
      return;
    }

    const store = await readStore();
    const target = store.jobApplications.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Job application not found.' });
      return;
    }
    target.status = status;
    await writeStore(store);
    res.json(target);
  });

  app.delete('/api/admin/job-applications/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;
    const store = await readStore();
    const target = store.jobApplications.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Job application not found.' });
      return;
    }
    store.jobApplications = store.jobApplications.filter((item) => item.id !== id);
    await writeStore(store);

    if (target.cvStoredFileName) {
      const safeFilePath = path.resolve(CV_UPLOADS_DIR, path.basename(target.cvStoredFileName));
      if (safeFilePath.startsWith(CV_UPLOADS_DIR + path.sep)) {
        try {
          await fs.unlink(safeFilePath);
        } catch {
          // Ignore missing file on delete
        }
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/job-applications/:id/cv', requireAdmin, async (req, res) => {
    const id = req.params.id;
    const store = await readStore();
    const target = store.jobApplications.find((item) => item.id === id);
    if (!target || !target.cvStoredFileName) {
      res.status(404).json({ error: 'CV file not found.' });
      return;
    }

    const safePath = path.resolve(CV_UPLOADS_DIR, path.basename(target.cvStoredFileName));
    if (!safePath.startsWith(CV_UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid CV path.' });
      return;
    }

    try {
      const fileBuffer = await fs.readFile(safePath);
      const downloadName = sanitizeCvFileName(target.cvOriginalName || 'candidate-cv.pdf').replace(
        /"/g,
        '',
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Type', target.cvMimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.send(fileBuffer);
    } catch {
      res.status(404).json({ error: 'CV file could not be read from storage.' });
    }
  });

  // Admin secure image upload
  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images up to 4MB are allowed.' });
      return;
    }

    const mimeType = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be between 1 byte and 4MB.' });
      return;
    }

    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);

    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    await ensureDirectories();
    await fs.writeFile(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    const srcAssetsDir = path.resolve(ROOT_DIR, 'src', 'assets');
    app.use('/src/assets', express.static(srcAssetsDir));
    app.use(express.static(distDir));
    app.use('/uploads', (_req, res) => {
      res.status(404).end();
    });
    app.use('/src/assets', (_req, res) => {
      res.status(404).end();
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', 'http://localhost');
      if (reqUrl.pathname === '/api/live-voice') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs, req) => {
    let closedByClient = false;
    let activeSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    const sendClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const modeParam = reqUrl.searchParams.get('mode') || 'concierge';
      const langParam = reqUrl.searchParams.get('lang') === 'ar' ? 'ar' : 'en';
      const targetLangParam = reqUrl.searchParams.get('targetLang') || (langParam === 'ar' ? 'en' : 'ar');
      const voiceParam = reqUrl.searchParams.get('voice') || 'Zephyr';

      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        sendClient({
          type: 'error',
          message:
            langParam === 'ar'
              ? 'المساعد الصوتي المباشر يتطلب ضبط مفتاح GEMINI_API_KEY في إعدادات الأسرار.'
              : 'Live voice requires GEMINI_API_KEY in Settings > Secrets.',
        });
        clientWs.close(1008, 'API key not configured');
        return;
      }

      const store = await readStore();
      const publishedServices = store.content.services.filter((s) => s.published !== false);
      const companyContext = [
        `Company Contact: Phone/WhatsApp ${store.content.contactInfo.phone}, Email ${store.content.contactInfo.email}, Location ${store.content.contactInfo.location.en}, Hours ${store.content.contactInfo.businessHours.en}.`,
        'Services:\n' +
          publishedServices
            .map((s) => `- [${s.dropdownOption}] ${s.title.en}: ${s.description.en}`)
            .join('\n'),
        `Verified Customer Q&A:\n${buildFaqContextText()}`,
      ].join('\n\n');

      const built = buildLiveSessionConfig({
        mode: modeParam,
        language: langParam,
        targetLanguageCode: targetLangParam,
        voiceName: voiceParam,
        companyContext,
      });

      const sessionPromise = liveAi.live.connect({
        model: built.model,
        config: {
          ...built.config,
          responseModalities: [Modality.AUDIO],
        },
        callbacks: {
          onopen: () => {
            sendClient({
              type: 'ready',
              mode: built.mode,
              model: built.model,
              targetLang: built.targetLanguageCode,
              voice: built.voiceName,
            });
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const sc = message.serverContent;
            if (sc?.inputTranscription?.text) {
              sendClient({ type: 'inputTranscript', text: sc.inputTranscription.text });
            }
            if (sc?.outputTranscription?.text) {
              sendClient({ type: 'outputTranscript', text: sc.outputTranscription.text });
            }
            if (sc?.interrupted) {
              sendClient({ type: 'interrupted' });
            }
            for (const part of sc?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendClient({ type: 'audio', data: part.inlineData.data });
              }
            }
            if (sc?.turnComplete) {
              sendClient({ type: 'turnComplete' });
            }
          },
          onerror: (err) => {
            console.error('Gemini Live error:', err);
            sendClient({
              type: 'error',
              message:
                langParam === 'ar'
                  ? 'حدث انقطاع في جلسة الصوت المباشر. يرجى المحاولة مرة أخرى.'
                  : 'Live voice session encountered a connection error. Please reconnect.',
            });
          },
          onclose: () => {
            sendClient({ type: 'closed' });
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });

      clientWs.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString()) as {
            type?: string;
            audio?: string;
            text?: string;
          };
          if (msg.audio && typeof msg.audio === 'string') {
            sessionPromise
              .then((s) => {
                if (!closedByClient) {
                  s.sendRealtimeInput({
                    audio: { data: msg.audio as string, mimeType: 'audio/pcm;rate=16000' },
                  });
                }
              })
              .catch(() => {});
          } else if (
            msg.type === 'text' &&
            built.mode === 'concierge' &&
            typeof msg.text === 'string' &&
            msg.text.trim()
          ) {
            const cleanText = msg.text.trim();
            sessionPromise
              .then((s) => {
                if (!closedByClient) {
                  s.sendRealtimeInput({ text: cleanText });
                }
              })
              .catch(() => {});
          }
        } catch {
          // Ignore malformed JSON frames
        }
      });

      clientWs.on('close', () => {
        closedByClient = true;
        if (activeSession) {
          try {
            activeSession.close();
          } catch {
            // ignore
          }
        } else {
          sessionPromise
            .then((s) => {
              try {
                s.close();
              } catch {
                // ignore
              }
            })
            .catch(() => {});
        }
      });

      activeSession = await sessionPromise;
      if (closedByClient) {
        activeSession.close();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Live Voice setup error:', msg);
      sendClient({
        type: 'error',
        message: 'Unable to start the Live Voice session. Please verify your API key and try again.',
      });
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close(1011);
      }
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Apex Enterprise Hub server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
