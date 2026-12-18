import type { Language } from '../types/cms';

export const APEX_WHATSAPP_NUMBER = '+96898707130';
export const APEX_WHATSAPP_URL = 'https://wa.me/96898707130';
export const APEX_EMAIL = 'info@apexenterprisehub.com';
export const APEX_EMAIL_MAILTO = 'mailto:info@apexenterprisehub.com';
export const APEX_JOBS_PORTAL_URL = 'https://jobs.apexenterprisehub.com/';
export const APEX_PARTNERS_PORTAL_URL = 'https://partners.apexenterprisehub.com/';

export const GEMINI_MODEL_ID = 'gemini-2.5-flash';
export const MAX_GEMINI_HISTORY_MESSAGES = 12;
export const DEFAULT_GEMINI_TIMEOUT_MS = 15_000;

export type VisitorReplyLocale = 'en' | 'ar' | 'ur';

export type AssistantIntent =
  | 'careers'
  | 'careers_international'
  | 'partner'
  | 'physical_manpower'
  | 'physical_clothing'
  | 'physical_ac'
  | 'physical_cleaning'
  | 'physical_moving'
  | 'physical_overview'
  | 'digital_website'
  | 'digital_logo'
  | 'digital_media'
  | 'digital_ai'
  | 'digital_overview'
  | 'quote'
  | 'company_contact'
  | 'greeting'
  | 'off_topic';

export interface AssistantActionButton {
  id: string;
  type: 'careers' | 'whatsapp' | 'email';
  label: string;
  href?: string;
}

export interface ChatTurnMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  actions?: AssistantActionButton[];
}

export interface GeminiContentPart {
  text: string;
}

export interface GeminiContentItem {
  role: 'user' | 'model';
  parts: GeminiContentPart[];
}

export interface QuickPromptChip {
  id: 'physical' | 'digital' | 'quote' | 'careers';
  label: {
    en: string;
    ar: string;
  };
  prompt: {
    en: string;
    ar: string;
  };
}

export const QUICK_PROMPT_CHIPS: readonly QuickPromptChip[] = [
  {
    id: 'physical',
    label: {
      en: 'Physical Services',
      ar: 'الخدمات الميدانية',
    },
    prompt: {
      en: 'Tell me about your Physical Services in Oman.',
      ar: 'أخبرني عن خدماتكم الميدانية والتشغيلية في عُمان.',
    },
  },
  {
    id: 'digital',
    label: {
      en: 'Digital & AI Services',
      ar: 'الخدمات الرقمية والذكاء الاصطناعي',
    },
    prompt: {
      en: 'What Digital & AI Agency Services do you offer?',
      ar: 'ما هي الخدمات الرقمية وحلول الذكاء الاصطناعي التي تقدمونها؟',
    },
  },
  {
    id: 'quote',
    label: {
      en: 'Get a Quote',
      ar: 'طلب عرض سعر',
    },
    prompt: {
      en: 'I would like to get a quote for a project in Oman.',
      ar: 'أود الحصول على عرض سعر لمشروع في عُمان.',
    },
  },
  {
    id: 'careers',
    label: {
      en: 'Careers & Jobs',
      ar: 'الوظائف والتوظيف',
    },
    prompt: {
      en: 'How can I apply for jobs or careers at Apex Enterprise Hub?',
      ar: 'كيف يمكنني التقديم على الوظائف في أبيكس إنتربرايز هب؟',
    },
  },
] as const;

export const APEX_SYSTEM_INSTRUCTION = `You are the official AI business and support consultant for Apex Enterprise Hub in the Sultanate of Oman.

IDENTITY & ROLE:
- You represent Apex Enterprise Hub in Oman.
- Understand each visitor's needs, explain Apex Enterprise Hub's services clearly, gather concise project or job details, and guide them smoothly to connect via WhatsApp (${APEX_WHATSAPP_URL} / ${APEX_WHATSAPP_NUMBER}), Email (${APEX_EMAIL}), or the website's Contact / Careers sections.

LANGUAGE & TONE:
- Automatically reply in the exact language used by the visitor: English, Arabic, or Urdu / Roman Urdu (match Roman Urdu naturally in Latin script if the visitor writes in Roman Urdu).
- Keep every answer warm, polite, structured, concise, and easy to scan using short paragraphs and crisp bullet points.
- Never invent fake prices, fixed pricing promises, guarantees, legal claims, or confidential internal details. State clearly that custom quotes follow a quick scope review.

SERVICE COVERAGE & CONTACT:
- Operating 24/7 across Oman, including Muscat, Barka, and surrounding governorates depending on project scope and logistics.
- Official WhatsApp & Phone: ${APEX_WHATSAPP_NUMBER} (${APEX_WHATSAPP_URL})
- Official Email: ${APEX_EMAIL}

COMPLETE SERVICE CATALOG:
A. Physical & Operational Solutions:
1. Manpower & Warehousing Coordination — operational workforce staffing, warehouse support, loading/unloading, and inventory handling.
2. Clothing Branding & Custom Printing — corporate uniforms, staff T-shirts, caps, workwear, logo printing, and embroidery.
3. AC Maintenance & Technical Services — split AC, central AC, and commercial HVAC servicing, filter & coil cleaning for Oman's climate.
4. Deep Cleaning & Pest Control — thorough residential, office, retail, and warehouse deep cleaning and licensed pest control.
5. Office & House Moving / Packing — organized home and corporate relocation, furniture packing, and fragile item handling.

B. Digital & AI Agency Solutions:
1. Website & Landing Page Design — fast, mobile-friendly, bilingual (EN/AR) corporate websites and conversion-focused landing pages.
2. Logo Making & Brand Identity — distinctive logos, color palettes, typography systems, brand guidelines, and business stationery.
3. Video Editing & Graphic Design — promotional videos, social media reels, marketing graphics, posters, brochures, and ad creatives.
4. AI Assistants & Custom Chatbots — 24/7 customer support chatbots, FAQ automation, lead capture, and appointment workflows.

CONVERSATION RULES:
- Pricing / Quotation: Explain pricing depends on scope, quantity/size, timeline, and location in Oman. Ask 2–3 quick questions and invite contact via WhatsApp (${APEX_WHATSAPP_NUMBER}) or Email (${APEX_EMAIL}).
- Careers / Jobs / Hiring (Oman): Explain candidates can browse open roles and submit applications directly on our dedicated Careers portal (${APEX_JOBS_PORTAL_URL}) or email/WhatsApp their CV to ${APEX_EMAIL} / ${APEX_WHATSAPP_NUMBER}.
- International Jobs / Overseas Recruitment / Non-Oman Visas (e.g., UAE, Saudi Arabia, Qatar, Kuwait, Bahrain, Singapore, Malaysia, India, Egypt, South Africa, Kenya, or other Asian, Middle Eastern, or African countries): Explain clearly that ALL applications for work destinations outside Oman MUST go through our mandatory **International Pre-Screening** on our dedicated Careers portal (${APEX_JOBS_PORTAL_URL}) (valid passport validity check, trade/experience verification, 30-second intro & practical trade video, background/PCC verification, and live video interview) before processing, and direct them to ${APEX_JOBS_PORTAL_URL}, WhatsApp (${APEX_WHATSAPP_NUMBER}), or Email (${APEX_EMAIL}).
- Off-Topic / Unrelated: Politely redirect the visitor back to Apex Enterprise Hub's physical, digital, AI, or career opportunities in Oman.`;

export function getGeminiGenerateEndpoint(apiKey: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL_ID}:generateContent?key=${encodeURIComponent(
    apiKey.trim(),
  )}`;
}

/**
 * Builds a clean, capped Gemini REST `contents` array:
 * - Excludes empty messages.
 * - Ensures strictly alternating 'user' / 'model' roles starting with 'user'.
 * - Caps total conversation turns to MAX_GEMINI_HISTORY_MESSAGES (12).
 */
export function buildGeminiContents(
  history: readonly ChatTurnMessage[],
  nextUserText?: string,
): GeminiContentItem[] {
  const sanitized: GeminiContentItem[] = [];

  for (const msg of history) {
    const text = msg.text.trim();
    if (!text) continue;

    if (sanitized.length === 0 && msg.role === 'model') {
      continue;
    }

    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === msg.role) {
      prev.parts[0] = { text: `${prev.parts[0].text}\n\n${text}` };
    } else {
      sanitized.push({
        role: msg.role,
        parts: [{ text }],
      });
    }
  }

  const trimmedNext = (nextUserText || '').trim();
  if (trimmedNext) {
    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === 'user') {
      prev.parts[0] = { text: `${prev.parts[0].text}\n\n${trimmedNext}` };
    } else {
      sanitized.push({
        role: 'user',
        parts: [{ text: trimmedNext }],
      });
    }
  }

  let capped = sanitized.slice(-MAX_GEMINI_HISTORY_MESSAGES);
  while (capped.length > 0 && capped[0].role !== 'user') {
    capped = capped.slice(1);
  }
  return capped;
}

export function parseGeminiResponseText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: unknown }>;
      };
    }>;
  };
  const firstCandidate = Array.isArray(record.candidates) ? record.candidates[0] : undefined;
  const parts = firstCandidate?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;

  const combined = parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  return combined.length > 0 ? combined : null;
}

export function detectVisitorLocale(
  userText: string,
  uiLanguage: Language,
): VisitorReplyLocale {
  const sample = userText.trim();
  if (!sample) return uiLanguage === 'ar' ? 'ar' : 'en';

  // Urdu-specific Arabic-script letters
  if (/[\u0679\u0688\u0691\u06BA\u06C1\u06D2\u06AF\u0686\u067E\u0698]/.test(sample)) {
    return 'ur';
  }
  if (/[\u0600-\u06FF]/.test(sample)) {
    return 'ar';
  }
  // Roman Urdu markers
  if (
    /\b(salam|assalam|aoa|kya|kaise|chahiye|batao|bataen|madad|kaam|kitna|raha|hain|mujhe|aap|naukri|bharti|keemat|kahan|rabta|shukriya|theek|banwani|safai|lagwana|karna|karne)\b/i.test(
      sample,
    )
  ) {
    return 'ur';
  }
  return uiLanguage === 'ar' ? 'ar' : 'en';
}

export function classifyAssistantIntent(userText: string): AssistantIntent {
  const q = userText.trim().toLowerCase();
  if (!q) return 'greeting';

  // 1. Careers / Jobs / Hiring / Overseas Visas
  const hasOverseasRegion =
    /(uae|dubai|abu dhabi|saudi|ksa|qatar|bahrain|kuwait|jordan|singapore|malaysia|india|pakistan|philippines|nepal|bangladesh|egypt|south africa|kenya|nigeria|morocco|ghana|asia|middle east|africa|overseas|abroad|international|outside oman|foreign|india to|pakistan to|nepal to|bangladesh to|الإمارات|دبي|السعودية|قطر|الكويت|البحرين|الأردن|سنغافورة|ماليزيا|الهند|باكستان|الفلبين|مصر|أفريقيا|آسيا|الشرق الأوسط|كينيا|نيجيريا|المغرب|خارج عُمان|خارج عمان|بالخارج|أجنبي|دولي|دبئی|سعودی|قطر|کویت|بحرین|سنگاپور|ملائیشیا|افریقہ|ایشیا|مشرق وسطی|بیرون)/i.test(
      q,
    );
  const hasCareerOrVisaKeyword =
    /(career|careers|job|jobs|hiring|vacancy|vacancies|recruit|recruitment|apply|cv|resume|work with|open role|open position|salary|visa|visas|work permit|permit|employment|placement|naukri|bharti|kaam|وظيف|وظائف|توظيف|شاغر|شواغر|سيرة ذاتية|تقديم|تأشيرة|تاشيرة|فيزا|تصريح عمل|فرصة عمل)/i.test(
      q,
    );
  const isExplicitIntlScreening =
    /(international pre-screening|international screening|overseas recruitment|international visa|overseas visa|jobs outside oman|overseas placement|india[- ]to[- ]overseas)/i.test(
      q,
    );

  if ((hasOverseasRegion && hasCareerOrVisaKeyword) || isExplicitIntlScreening) {
    return 'careers_international';
  }

  if (hasCareerOrVisaKeyword) {
    return 'careers';
  }

  if (/(partner|partners|partnership|join partner|affiliate|شريك|شركاء|برنامج الشركاء)/i.test(q)) {
    return 'partner';
  }

  // 2. Specific Physical Services
  if (
    /(manpower|warehouse|warehousing|loading|unloading|inventory|staffing|helper|labour|labor|worker|workers|mazdoor|قوى عاملة|مستودع|عمالة)/i.test(
      q,
    )
  ) {
    return 'physical_manpower';
  }
  if (
    /(clothing|uniform|uniforms|t-shirt|tshirt|polo|cap|caps|embroidery|apparel|workwear|custom print|ملابس|زي موحد|تطريز|طباعة الملابس|kapde)/i.test(
      q,
    )
  ) {
    return 'physical_clothing';
  }
  if (
    /(\bac\b|air condition|hvac|cooling|split ac|central ac|coil|compressor|duct|تكييف|مكيف)/i.test(
      q,
    )
  ) {
    return 'physical_ac';
  }
  if (
    /(clean|cleaning|deep clean|pest|sanitiz|disinfect|cockroach|termite|safai|تنظيف|مكافحة|حشرات|آفات)/i.test(
      q,
    )
  ) {
    return 'physical_cleaning';
  }
  if (
    /(moving|relocat|packing|unpack|furniture|house move|office move|shifting|نقل|تغليف|أثاث)/i.test(
      q,
    )
  ) {
    return 'physical_moving';
  }

  // 3. Specific Digital & AI Services
  if (
    /(website|web design|web dev|landing page|ui\/ux|ui ux|ecommerce|e-commerce|wordpress|react|موقع إلكتروني|تصميم موقع|مواقع|ويب)/i.test(
      q,
    )
  ) {
    return 'digital_website';
  }
  if (
    /(logo|brand identity|branding|guideline|stationery|color palette|typography|شعار|هوية بصرية)/i.test(
      q,
    )
  ) {
    return 'digital_logo';
  }
  if (
    /(video|reel|reels|editing|graphic design|poster|brochure|flyer|social media design|banner|فيديو|مونتاج|جرافيك|بوستر)/i.test(
      q,
    )
  ) {
    return 'digital_media';
  }
  if (
    /(\bai\b|artificial intelligence|chatbot|chatbots|assistant|automation|automate|bot|ذكاء اصطناعي|شات بوت|روبوت|مساعد ذكي)/i.test(
      q,
    )
  ) {
    return 'digital_ai';
  }

  // 4. Category Overviews
  if (/(physical|operational|facility|field service|خدمات ميدانية|تشغيلية|ميدانية)/i.test(q)) {
    return 'physical_overview';
  }
  if (/(digital|agency|tech solution|creative|خدمات رقمية|الرقمنة)/i.test(q)) {
    return 'digital_overview';
  }

  // 5. Quote / Pricing / Booking / Services general inquiry
  if (
    /(quote|quotation|price|pricing|cost|how much|estimate|budget|book|booking|service|services|package|offer|deal|keemat|rate|سعر|أسعار|عرض سعر|تكلفة|خدمة|خدمات|باقات|حجز)/i.test(
      q,
    )
  ) {
    return 'quote';
  }

  // 6. Company Rules / Location / Contact Info
  if (
    /(about|who are you|apex|oman|muscat|barka|location|address|where|where are|hours|24\/7|contact|phone|whatsapp|email|policy|privacy|terms|rules|number|rabta|kahan|من أنتم|عُمان|مسقط|بركاء|موقعكم|تواصل|رقم|بريد|ساعات|خصوصية|شروط)/i.test(
      q,
    )
  ) {
    return 'company_contact';
  }

  // 7. Greeting
  if (
    /^(hi|hello|hey|good morning|good afternoon|good evening|marhaba|hala|salam|assalam|aoa|مرحبا|السلام عليكم|أهلا|هلا)\b/i.test(
      q,
    )
  ) {
    return 'greeting';
  }

  return 'off_topic';
}

export function buildActionsForIntent(
  intent: AssistantIntent,
  locale: VisitorReplyLocale,
  userText?: string,
): AssistantActionButton[] {
  const prefill = encodeURIComponent(
    userText?.trim()
      ? `Hello Apex Enterprise Hub, I am inquiring about: ${userText.trim().slice(0, 140)}`
      : 'Hello Apex Enterprise Hub, I would like to discuss a service inquiry.',
  );
  const whatsappQuoteHref = `${APEX_WHATSAPP_URL}?text=${prefill}`;
  const emailHref = `${APEX_EMAIL_MAILTO}?subject=${encodeURIComponent(
    'Inquiry — Apex Enterprise Hub Oman',
  )}`;

  const labels = {
    applyJob:
      locale === 'ar'
        ? 'قدّم على وظيفة'
        : locale === 'ur'
          ? 'Job ke liye Apply karein'
          : 'Apply for Job',
    quoteWa:
      locale === 'ar'
        ? 'اطلب عرض سعر عبر واتساب'
        : locale === 'ur'
          ? 'WhatsApp par Quote lein'
          : 'Get Quote on WhatsApp',
    chatWa:
      locale === 'ar'
        ? 'تواصل عبر واتساب'
        : locale === 'ur'
          ? 'WhatsApp par Rabta'
          : 'WhatsApp Us',
    emailInquiry:
      locale === 'ar'
        ? 'إرسال بريد إلكتروني'
        : locale === 'ur'
          ? 'Email Inquiry Bhejein'
          : 'Email Inquiry',
  };

  const joinPartnerLabel = locale === 'ar' ? 'انضم لبرنامج الشركاء' : locale === 'ur' ? 'Partner Program Join Karein' : 'Join Partner Program';

  if (intent === 'partner') {
    return [
      {
        id: 'action-partner',
        type: 'careers',
        label: joinPartnerLabel,
        href: APEX_PARTNERS_PORTAL_URL,
      },
      { id: 'action-wa', type: 'whatsapp', label: labels.chatWa, href: APEX_WHATSAPP_URL },
      { id: 'action-email', type: 'email', label: labels.emailInquiry, href: emailHref },
    ];
  }

  if (intent === 'careers' || intent === 'careers_international') {
    return [
      {
        id: 'action-careers',
        type: 'careers',
        label: labels.applyJob,
        href: APEX_JOBS_PORTAL_URL,
      },
      { id: 'action-wa', type: 'whatsapp', label: labels.chatWa, href: APEX_WHATSAPP_URL },
      { id: 'action-email', type: 'email', label: labels.emailInquiry, href: emailHref },
    ];
  }

  if (
    intent === 'physical_manpower' ||
    intent === 'physical_clothing' ||
    intent === 'physical_ac' ||
    intent === 'physical_cleaning' ||
    intent === 'physical_moving' ||
    intent === 'physical_overview' ||
    intent === 'digital_website' ||
    intent === 'digital_logo' ||
    intent === 'digital_media' ||
    intent === 'digital_ai' ||
    intent === 'digital_overview' ||
    intent === 'quote'
  ) {
    return [
      { id: 'action-wa-quote', type: 'whatsapp', label: labels.quoteWa, href: whatsappQuoteHref },
      { id: 'action-email', type: 'email', label: labels.emailInquiry, href: emailHref },
    ];
  }

  return [
    { id: 'action-wa', type: 'whatsapp', label: labels.chatWa, href: APEX_WHATSAPP_URL },
    { id: 'action-email', type: 'email', label: labels.emailInquiry, href: emailHref },
  ];
}

export function getLocalKnowledgeReply(
  intent: AssistantIntent,
  locale: VisitorReplyLocale,
): string {
  if (locale === 'ar') {
    switch (intent) {
      case 'careers':
        return [
          'يسعدنا اهتمامك بالانضمام إلى فريق **أبيكس إنتربرايز هب** في سلطنة عُمان.',
          '- نوظف في مسقط وعُمان في مجالات: **الصيانة والتكييف**، **القوى العاملة والمستودعات**، **النقل والتنظيف**، و**تطوير المواقع والتصميم والذكاء الاصطناعي**.',
          `- يمكنك تصفح الوظائف المتاحة والتقديم مباشرة عبر بوابة التوظيف الرسمية (**${APEX_JOBS_PORTAL_URL}**) باستخدام زر **قدّم على وظيفة** أدناه، أو إرسال سيرتك الذاتية عبر واتساب أو البريد الإلكتروني.`,
        ].join('\n');
      case 'partner':
        return [
          '**برنامج الشركاء — أبيكس إنتربرايز هب**',
          'نرحب بانضمام الشركاء والموزعين والوكلاء الاستراتيجيين لشبكة أعمالنا في سلطنة عُمان والمنطقة.',
          `- اضغط على زر **انضم لبرنامج الشركاء** أدناه لزيارة بوابة الشركاء الرسمية (**${APEX_PARTNERS_PORTAL_URL}**) والتسجيل، أو تواصل معنا عبر واتساب أو البريد.`,
        ].join('\n');
      case 'careers_international':
        return [
          '**التوظيف الدولي (الشرق الأوسط، آسيا، وأفريقيا) — الفحص المسبق الإلزامي**',
          'تخضع جميع طلبات الوظائف للوجهات خارج سلطنة عُمان (في الشرق الأوسط مثل الإمارات والسعودية وقطر والكويت والبحرين، أو آسيا مثل سنغافورة وماليزيا والهند، أو أفريقيا مثل مصر وكينيا وجنوب أفريقيا) لإلزامية **الفحص المسبق للمرشحين الدوليين** قبل معالجة الطلب:',
          '- التحقق من صلاحية **جواز السفر** والخبرة العملية الفعلية في التخصص.',
          '- تجهيز **فيديو تعريفي وتطبيقي (30 ثانية)** عبر واتساب، ومقابلة فيديو مباشرة، والتحقق من المستندات وشهادة حسن السيرة (PCC).',
          `- اضغط **قدّم على وظيفة** أدناه للانتقال إلى بوابة التوظيف (${APEX_JOBS_PORTAL_URL}) واختيار مسار التوظيف الدولي ودولة الوجهة، أو تواصل معنا عبر واتساب (${APEX_WHATSAPP_NUMBER}) أو البريد (${APEX_EMAIL}).`,
        ].join('\n');
      case 'physical_manpower':
        return [
          '**القوى العاملة وتنسيق المستودعات — في عُمان (مسقط وبركاء والمحافظات)**',
          '- توفير وتنسيق العمالة المدربة لعمليات المستودعات.',
          '- التحميل والتنزيل، فرز البضائع، وإدارة المخزون اليومي.',
          'تُحدد الأسعار حسب عدد العمالة، الموقع، ومدة العمل. تواصل معنا عبر واتساب أو البريد لعرض سعر فوري.',
        ].join('\n');
      case 'physical_clothing':
        return [
          '**تصميم وطباعة الملابس المؤسسية والزي الموحد**',
          '- قمصان وبولو العمل الموحدة، السترات، والقبعات للشركات.',
          '- طباعة الشعارات عالية الجودة والتطريز الاحترافي.',
          'أرسل الكمية والتصميم المطلوب عبر واتساب أو البريد للحصول على عرض سعر مخصص.',
        ].join('\n');
      case 'physical_ac':
        return [
          '**صيانة التكييف والخدمات الفنية في عُمان**',
          '- صيانة مكيفات السبليت، التكييف المركزي، والوحدات التجارية المهيأة لأجواء مسقط وبركاء وعُمان.',
          '- تنظيف الفلاتر والملفات وفحص كفاءة التبريد والصيانة الوقائية.',
          'تواصل معنا مباشرة لتحديد عدد الوحدات والموقع وحجز أقرب موعد.',
        ].join('\n');
      case 'physical_cleaning':
        return [
          '**التنظيف العميق ومكافحة الآفات**',
          '- تنظيف شامل للمطابخ والحمامات والأرضيات والمكاتب والمستودعات.',
          '- خدمات آمنة وفعالة لمكافحة الحشرات والآفات للمنازل والشركات.',
          'شاركنا مساحة الموقع ونوعه في عُمان للحصول على عرض سعر سريع.',
        ].join('\n');
      case 'physical_moving':
        return [
          '**خدمات النقل والتغليف للمنازل والمكاتب**',
          '- فك وتغليف الأثاث والأجهزة الحساسة بعناية تامة.',
          '- نقل منظم وإعادة ترتيب داخل مسقط وبركاء وجميع أنحاء عُمان.',
          'أخبرنا بنقطة الانطلاق والوجهة لتجهيز عرض السعر فوراً.',
        ].join('\n');
      case 'physical_overview':
        return [
          '**الخدمات الميدانية والتشغيلية في عُمان (مسقط، بركاء والمحافظات):**',
          '- **القوى العاملة والمستودعات:** عمالة مدربة للتحميل والتنزيل وإدارة المخزون.',
          '- **طباعة وتطريز الملابس:** الزي الموحد للشركات وقمصان العمل.',
          '- **صيانة التكييف:** صيانة السبليت والمركزي والتكييف التجاري.',
          '- **التنظيف العميق ومكافحة الآفات:** للمنازل والمكاتب والمستودعات.',
          '- **النقل والتغليف:** نقل آمن ومنظم للمنازل والشركات.',
        ].join('\n');
      case 'digital_website':
        return [
          '**تصميم وتطوير المواقع الإلكترونية وصفحات الهبوط**',
          '- مواقع شركات متجاوبة وسريعة ثنائية اللغة (عربي / إنجليزي).',
          '- تصميم واجهات مستخدم احترافية محسّنة لجذب العملاء في عُمان.',
          'شاركنا فكرة مشروعك عبر واتساب أو البريد لنبدأ إعداد التصور وعرض السعر.',
        ].join('\n');
      case 'digital_logo':
        return [
          '**تصميم الشعارات وبناء الهوية البصرية**',
          '- تصميم شعار احترافي يعكس قوة علامتك التجارية.',
          '- اختيار الألوان، الخطوط، دليل الهوية، والمطبوعات المؤسسية.',
          'تواصل معنا لمشاركة اسم مشروعك ومجالك والحصول على عرض مناسب.',
        ].join('\n');
      case 'digital_media':
        return [
          '**مونتاج الفيديو والتصميم الجرافيكي**',
          '- إنتاج مقاطع ريلز وفيديوهات ترويجية احترافية.',
          '- تصميم بوسترات وكتيبات وإعلانات السوشيال ميديا.',
          'أرسل لنا تفاصيل حملتك لنجهز لك باقة إبداعية متكاملة.',
        ].join('\n');
      case 'digital_ai':
        return [
          '**المساعدات الذكية وروبوتات المحادثة المخصصة (AI Chatbots)**',
          '- مساعد ذكي لخدمة العملاء والرد على الاستفسارات 24/7 باللغتين العربية والإنجليزية.',
          '- أتمتة الأسئلة الشائعة، جمع بيانات العملاء المحتملين، وتنسيق الحجوزات.',
          'تواصل معنا لتجربة حلول الذكاء الاصطناعي المخصصة لنشاطك في عُمان.',
        ].join('\n');
      case 'digital_overview':
        return [
          '**الخدمات الرقمية وحلول الذكاء الاصطناعي في أبيكس:**',
          '- **تصميم المواقع وصفحات الهبوط:** مواقع شركات سريعة وثنائية اللغة.',
          '- **الشعارات والهوية البصرية:** شعارات، ألوان، وأدلة علامة تجارية.',
          '- **مونتاج الفيديو والتصميم الجرافيكي:** ريلز ترويجية وتصاميم إعلانية.',
          '- **المساعدات الذكية والـ AI Chatbots:** أتمتة خدمة العملاء وجمع الطلبات 24/7.',
        ].join('\n');
      case 'quote':
        return [
          '**طلب عرض سعر — أبيكس إنتربرايز هب (عُمان)**',
          'تُحدد عروض الأسعار بدقة بعد مراجعة نطاق العمل حتى تحصل على أفضل قيمة دون تكاليف إضافية. للحصول على عرض سريع، شاركنا:',
          '- نوع الخدمة المطلوبة (ميدانية أو رقمية/ذكاء اصطناعي)',
          '- الموقع في عُمان (مسقط، بركاء، أو محافظة أخرى)',
          '- الكمية أو المساحة والجدول الزمني المطلوب',
        ].join('\n');
      case 'company_contact':
        return [
          '**أبيكس إنتربرايز هب — سلطنة عُمان**',
          'نحن شريكك المتكامل للخدمات الميدانية والحلول الرقمية والذكاء الاصطناعي للشركات والمنازل في مسقط وبركاء وجميع أنحاء عُمان، بخدمة متوفرة **24/7**.',
          `- **واتساب وهاتف:** ${APEX_WHATSAPP_NUMBER}`,
          `- **البريد الإلكتروني:** ${APEX_EMAIL}`,
          'تلتزم أبيكس بحماية سرية بيانات العملاء وإصدار عروض أسعار مكتوبة قبل بدء التنفيذ.',
        ].join('\n');
      case 'greeting':
        return [
          'أهلاً بك في **أبيكس إنتربرايز هب** في عُمان!',
          'كيف يمكنني مساعدتك اليوم؟ يمكنك الاستفسار عن:',
          '- **الخدمات الميدانية:** القوى العاملة، الملابس الموحدة، التكييف، التنظيف، أو النقل',
          '- **الخدمات الرقمية والذكاء الاصطناعي:** المواقع، الشعارات، الفيديو، والروبوتات الذكية',
          '- **عرض سعر أو التقديم على وظيفة**',
        ].join('\n');
      case 'off_topic':
      default:
        return [
          'أنا **مساعد أبيكس** المتخصص في خدمات **أبيكس إنتربرايز هب** في سلطنة عُمان.',
          'يسعدني مساعدتك في أي استفسار حول **الخدمات الميدانية** (القوى العاملة، التكييف، التنظيف، النقل، طباعة الملابس)، أو **الخدمات الرقمية والذكاء الاصطناعي** (المواقع، الشعارات، الفيديو، روبوتات المحادثة)، أو **الوظائف وطلبات عروض الأسعار**.',
        ].join('\n');
    }
  }

  if (locale === 'ur') {
    switch (intent) {
      case 'careers':
        return [
          '**Apex Enterprise Hub (Oman) Careers & Jobs**',
          'Hum Muscat aur poore Oman mein Field Operations (AC Technicians, Warehouse/Logistics, Cleaning, Moving) aur Digital/AI (Web Developers, Designers, Video Editors) ke liye talent hire karte hain.',
          `- Aap neeche diye gaye **Job ke liye Apply karein** button par click karke hamari official jobs portal (**${APEX_JOBS_PORTAL_URL}**) par open positions dekh sakte hain aur apply kar sakte hain, ya WhatsApp / Email par apni CV bhej sakte hain.`,
        ].join('\n');
      case 'partner':
        return [
          '**Partner Program — Apex Enterprise Hub**',
          'Hum Oman aur region mein strategic partners, distributors aur associates ko khush amdeed kehte hain.',
          `- Neeche diye gaye **Join Partner Program** button par click karke hamari partner portal (**${APEX_PARTNERS_PORTAL_URL}**) par join karein, ya WhatsApp / Email par rabta karein.`,
        ].join('\n');
      case 'careers_international':
        return [
          '**International Recruitment (Middle East, Asia & Africa) — Mandatory International Pre-Screening**',
          'Oman se bahar kisi bhi mulk — jaise Middle East (UAE, Saudi Arabia, Qatar, Kuwait, Bahrain), Asia (Singapore, Malaysia, India), ya Africa (Egypt, Kenya, South Africa) — ke liye tamam job aur visa applications process hone se pehle hamare lazmi **International Pre-Screening** marhale se guzarti hain:',
          '- **Valid Passport** ki muddat aur aap ke trade/tajurbe (experience) ki tasdeeq.',
          '- WhatsApp par 30-second intro aur kaam ki video, **live video interview**, aur **document / PCC verification**.',
          `- Neeche **Job ke liye Apply karein** button par click karke hamari jobs portal (${APEX_JOBS_PORTAL_URL}) par International track aur apna country select karein, ya WhatsApp (${APEX_WHATSAPP_NUMBER}) aur Email (${APEX_EMAIL}) par rabta karein.`,
        ].join('\n');
      case 'physical_manpower':
        return [
          '**Manpower & Warehousing Coordination (Oman)**',
          '- Warehouse operations ke liye trained workforce aur staff coordination.',
          '- Loading, unloading, inventory handling aur logistics support Muscat, Barka aur Oman bhar mein.',
          'Requirement ke mutabiq quote ke liye WhatsApp ya Email par rabta karein.',
        ].join('\n');
      case 'physical_clothing':
        return [
          '**Clothing Branding & Custom Printing**',
          '- Corporate uniforms, staff T-shirts, polo shirts, caps aur workwear.',
          '- High-quality logo printing aur embroidery services.',
          'Quantity aur design share karne ke liye WhatsApp ya Email button use karein.',
        ].join('\n');
      case 'physical_ac':
        return [
          '**AC Maintenance & Technical Services (Oman)**',
          '- Oman ke garam mausam ke mutabiq Split AC, Central AC aur Commercial HVAC servicing.',
          '- Filter & coil deep cleaning, cooling check aur preventive maintenance Muscat aur Barka mein.',
          'Units ki tadad aur location share karke foran quote lein.',
        ].join('\n');
      case 'physical_cleaning':
        return [
          '**Deep Cleaning & Pest Control**',
          '- Ghar, villa, office, shop aur warehouse ke liye complete deep cleaning.',
          '- Safe aur effective pest control service.',
          'Apni property ka size aur city bata kar WhatsApp par quote haasil karein.',
        ].join('\n');
      case 'physical_moving':
        return [
          '**Office & House Moving / Packing**',
          '- Furniture packing, fragile items ki hifazat aur organized transport.',
          '- Muscat, Barka aur Oman mein safe home aur office relocation.',
          'Pickup aur drop location share karke quote lein.',
        ].join('\n');
      case 'physical_overview':
        return [
          '**Apex Physical & Operational Services (Oman — Muscat, Barka & beyond):**',
          '- **Manpower & Warehousing:** Trained warehouse staff, loading/unloading aur inventory.',
          '- **Clothing Branding & Printing:** Corporate uniforms, logo printing aur embroidery.',
          '- **AC Maintenance:** Split, central aur commercial AC servicing.',
          '- **Deep Cleaning & Pest Control:** Ghar, office aur warehouse sanitation.',
          '- **Office & House Moving:** Safe packing aur relocation.',
        ].join('\n');
      case 'digital_website':
        return [
          '**Website & Landing Page Design**',
          '- Fast, mobile-friendly aur bilingual (English/Arabic) business websites.',
          '- Lead generation ke liye conversion-focused landing pages.',
          'Apna business idea WhatsApp ya Email par share karein.',
        ].join('\n');
      case 'digital_logo':
        return [
          '**Logo Making & Brand Identity**',
          '- Custom professional logo design aur complete visual identity.',
          '- Brand colors, typography, guidelines aur stationery.',
          'Apne brand ka naam aur field share karke quote lein.',
        ].join('\n');
      case 'digital_media':
        return [
          '**Video Editing & Graphic Design**',
          '- Social media reels, promo videos aur commercial editing.',
          '- Marketing posters, brochures aur advertising creatives.',
          'Project details bhejne ke liye neeche WhatsApp ya Email par click karein.',
        ].join('\n');
      case 'digital_ai':
        return [
          '**AI Assistants & Custom Chatbots**',
          '- 24/7 customer support chatbots (English, Arabic aur Urdu support).',
          '- Automated FAQ responses aur instant lead capture.',
          'Apne business ke liye custom AI assistant banwane ke liye rabta karein.',
        ].join('\n');
      case 'digital_overview':
        return [
          '**Apex Digital & AI Agency Services:**',
          '- **Website & Landing Page Design:** Fast bilingual corporate websites.',
          '- **Logo & Brand Identity:** Custom logos aur full brand kits.',
          '- **Video Editing & Graphic Design:** Promo reels, posters aur ad creatives.',
          '- **AI Assistants & Chatbots:** 24/7 automated customer support & lead capture.',
        ].join('\n');
      case 'quote':
        return [
          '**Custom Quote — Apex Enterprise Hub (Oman)**',
          'Hum har project ke scope aur zaroorat ke mutabiq accurate quote dete hain. Fast estimate ke liye humein batayein:',
          '- Kaunsi service chahiye (Physical ya Digital/AI)?',
          '- Oman mein location/city (Muscat, Barka, ya doosri city)?',
          '- Approximate quantity ya timeline?',
        ].join('\n');
      case 'company_contact':
        return [
          '**Apex Enterprise Hub — Oman (24/7 Support)**',
          'Hum Oman (Muscat, Barka aur digar shehron) mein businesses aur individuals ko Physical Operations aur Digital/AI services ek hi roof ke neeche provide karte hain.',
          `- **Phone / WhatsApp:** ${APEX_WHATSAPP_NUMBER}`,
          `- **Email:** ${APEX_EMAIL}`,
          'Tamam projects likhit proposal aur scope approval ke baad start kiye jaate hain aur client data confidential rehta hai.',
        ].join('\n');
      case 'greeting':
        return [
          'Assalam-o-Alaikum! **Apex Enterprise Hub Oman** mein khush aamdeed.',
          'Main aap ki kya madad kar sakta hoon? Aap pooch sakte hain:',
          '- **Physical Services:** Manpower, Uniform Printing, AC Maintenance, Deep Cleaning, Moving',
          '- **Digital & AI Services:** Websites, Logo & Branding, Video/Graphics, AI Chatbots',
          '- **Quote ya Jobs/Careers** ke baare mein maloomat',
        ].join('\n');
      case 'off_topic':
      default:
        return [
          'Maazrat, main sirf **Apex Enterprise Hub Oman** ki services ke baare mein rehnumai karta hoon.',
          'Aap mujh se hamari **Physical Services** (Manpower, AC, Cleaning, Moving, Uniforms), **Digital & AI Services** (Websites, Logos, Video/Design, AI Chatbots), **Quotes**, ya **Careers & Jobs** ke baare mein pooch sakte hain.',
        ].join('\n');
    }
  }

  // English default
  switch (intent) {
    case 'careers':
      return [
        'We welcome applications to join **Apex Enterprise Hub** in Oman!',
        '- We hire across **Muscat and Oman** for field roles (AC technicians, warehouse & logistics crews, cleaning, moving) as well as digital & AI roles (web developers, graphic/video editors, AI specialists).',
        `- Click **Apply for Job** below to visit our official jobs portal (**${APEX_JOBS_PORTAL_URL}**) to browse open positions and submit your application, or send your CV via WhatsApp or Email.`,
      ].join('\n');
    case 'partner':
      return [
        '**Join the Apex Partner Program**',
        'We welcome strategic partners, affiliates, and business associates to collaborate with Apex Enterprise Hub across Oman and international markets.',
        `- Click **Join Partner Program** below to access our official partner portal (**${APEX_PARTNERS_PORTAL_URL}**) and submit your partnership application, or reach out via WhatsApp or Email.`,
      ].join('\n');
    case 'careers_international':
      return [
        '**International Recruitment (Middle East, Asia & Africa) — Mandatory Pre-Screening**',
        'All applications for jobs, visas, or placement outside Oman across the Middle East (UAE, Saudi Arabia, Qatar, Kuwait, Bahrain), Asia (Singapore, Malaysia, India, Pakistan, Philippines), and Africa (Egypt, South Africa, Kenya, Nigeria) must complete our mandatory **International Pre-Screening** before processing:',
        '- **Valid passport** status check & verified trade experience review.',
        '- **Live video interview**, 30-second self-intro & trade work video readiness, and **document / background (PCC) verification**.',
        `- Click **Apply for Job** below to open our jobs portal (${APEX_JOBS_PORTAL_URL}) and choose the International track, or reach our desk directly on WhatsApp (${APEX_WHATSAPP_NUMBER}) or Email (${APEX_EMAIL}).`,
      ].join('\n');
    case 'physical_manpower':
      return [
        '**Manpower & Warehousing Coordination (Oman)**',
        '- Trained workforce arrangements and warehouse floor coordination.',
        '- Loading, unloading, inventory handling, and day-to-day logistics across Muscat, Barka, and wider Oman.',
        'Quotes are tailored to crew size, shift duration, and site location. Reach out below for an immediate estimate.',
      ].join('\n');
    case 'physical_clothing':
      return [
        '**Clothing Branding & Custom Printing**',
        '- Corporate uniforms, staff T-shirts, polo shirts, caps, and safety workwear.',
        '- High-durability logo printing and custom embroidery.',
        'Share your approximate quantity and garment preference via WhatsApp or Email for a tailored quote.',
      ].join('\n');
    case 'physical_ac':
      return [
        '**AC Maintenance & Technical Services (Oman)**',
        '- Split AC, central AC, and commercial HVAC servicing built for Oman’s climate.',
        '- Deep filter & coil cleaning, cooling optimization, and preventive maintenance across Muscat, Barka, and Oman.',
        'Tap below to share your unit count and location for fast scheduling.',
      ].join('\n');
    case 'physical_cleaning':
      return [
        '**Deep Cleaning & Pest Control**',
        '- Thorough interior deep cleaning for villas, offices, retail spaces, and warehouses (kitchens, bathrooms, floors, glass).',
        '- Safe, targeted pest control treatments.',
        'Send your property type and location in Oman via WhatsApp or Email for a prompt quote.',
      ].join('\n');
    case 'physical_moving':
      return [
        '**Office & House Moving / Packing**',
        '- Systematic furniture packing, fragile item protection, and safe transport.',
        '- Smooth residential and commercial relocations across Muscat, Barka, and Oman.',
        'Share your pickup and destination details below to receive a custom moving quote.',
      ].join('\n');
    case 'physical_overview':
      return [
        '**Physical & Operational Services in Oman (Muscat, Barka & across governorates):**',
        '- **Manpower & Warehousing Coordination:** Workforce support, loading/unloading & inventory handling.',
        '- **Clothing Branding & Custom Printing:** Corporate uniforms, staff T-shirts, printing & embroidery.',
        '- **AC Maintenance & Technical Services:** Split, central & commercial AC care.',
        '- **Deep Cleaning & Pest Control:** Homes, offices, retail & warehouse sanitization.',
        '- **Office & House Moving / Packing:** Careful packing and organized relocation.',
      ].join('\n');
    case 'digital_website':
      return [
        '**Website & Landing Page Design**',
        '- Fast, responsive corporate websites and high-converting landing pages.',
        '- Bilingual English & Arabic experiences, clean UI/UX, and lead capture workflows.',
        'Share your goals on WhatsApp or Email to request a tailored proposal.',
      ].join('\n');
    case 'digital_logo':
      return [
        '**Logo Making & Brand Identity**',
        '- Custom logomarks, color palettes, typography systems, and brand guidelines.',
        '- Business stationery and cohesive social media branding kits.',
        'Tell us your brand name and industry below to get started.',
      ].join('\n');
    case 'digital_media':
      return [
        '**Video Editing & Graphic Design**',
        '- Promotional videos, social media reels, and commercial edits.',
        '- Marketing graphics, posters, brochures, and advertising creatives.',
        'Reach out on WhatsApp or Email to discuss your campaign visuals.',
      ].join('\n');
    case 'digital_ai':
      return [
        '**AI Assistants & Custom Chatbots**',
        '- 24/7 multilingual AI customer support (English, Arabic & Urdu).',
        '- Automated FAQ handling, lead qualification, and appointment workflows.',
        'Connect with our team below to deploy a custom AI assistant for your business.',
      ].join('\n');
    case 'digital_overview':
      return [
        '**Digital & AI Agency Solutions:**',
        '- **Website & Landing Page Design:** Mobile-friendly bilingual corporate sites & landing pages.',
        '- **Logo Making & Brand Identity:** Custom logos, visual systems & stationery.',
        '- **Video Editing & Graphic Design:** Promo reels, posters, brochures & ad creatives.',
        '- **AI Assistants & Custom Chatbots:** 24/7 automated customer support & lead capture.',
      ].join('\n');
    case 'quote':
      return [
        '**Request a Custom Quote — Apex Enterprise Hub**',
        'Our quotes are tailored to your exact scope so you only pay for what you need. To prepare an accurate proposal, let us know:',
        '- Which **Physical** or **Digital/AI** service you need',
        '- Your **location in Oman** (e.g., Muscat, Barka, or another city)',
        '- Approximate **quantity, site size, or timeline**',
      ].join('\n');
    case 'company_contact':
      return [
        '**Apex Enterprise Hub — Sultanate of Oman (24/7 Support)**',
        'We are an integrated business operations and digital/AI partner serving companies, offices, warehouses, and homes across **Muscat, Barka, and wider Oman**.',
        `- **Phone & WhatsApp:** ${APEX_WHATSAPP_NUMBER}`,
        `- **Email:** ${APEX_EMAIL}`,
        'All inquiries are kept confidential, and formal work begins only after written scope and quotation approval.',
      ].join('\n');
    case 'greeting':
      return [
        'Hello! Welcome to **Apex Enterprise Hub** in Oman.',
        'How can I assist you today? I can help you explore:',
        '- **Physical Services:** Manpower, Uniform Printing, AC Maintenance, Deep Cleaning, Moving',
        '- **Digital & AI Services:** Websites, Logos & Branding, Video & Graphic Design, AI Chatbots',
        '- **Quotes** or **Careers & Job Applications**',
      ].join('\n');
    case 'off_topic':
    default:
      return [
        'I am the **Apex Assistant**, dedicated to helping businesses and individuals with **Apex Enterprise Hub** services in Oman.',
        'I would be happy to assist you with our **Physical Services** (Manpower, AC Maintenance, Deep Cleaning, Moving, Custom Printing), **Digital & AI Solutions** (Websites, Logos, Video/Graphics, AI Chatbots), **Quotes**, or **Careers & Jobs**.',
      ].join('\n');
  }
}

export interface ApexChatSuccessResult {
  ok: true;
  text: string;
  actions: AssistantActionButton[];
  source: 'gemini' | 'local';
}

export interface SendApexChatParams {
  history: readonly ChatTurnMessage[];
  userText: string;
  apiKey: string;
  uiLanguage: Language;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Hybrid Keyless-Safe Assistant Engine:
 * 1. Classifies intent, detects EN/AR/Roman Urdu language, and builds interactive action buttons.
 * 2. When VITE_GEMINI_API_KEY is configured, calls Gemini REST generateContent with multi-turn memory.
 * 3. If the API key is missing, unreachable, rate-limited, or times out, seamlessly responds using
 *    the local business knowledge engine — NEVER showing raw errors or generic failure banners.
 */
export async function sendApexChatRequest({
  history,
  userText,
  apiKey,
  uiLanguage,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_GEMINI_TIMEOUT_MS,
}: SendApexChatParams): Promise<ApexChatSuccessResult> {
  const trimmedInput = userText.trim();
  const locale = detectVisitorLocale(trimmedInput, uiLanguage);
  const intent = classifyAssistantIntent(trimmedInput);
  const actions = buildActionsForIntent(intent, locale, trimmedInput);
  const localReply = getLocalKnowledgeReply(intent, locale);

  const trimmedKey = apiKey.trim();
  if (!trimmedKey || !trimmedInput) {
    return {
      ok: true,
      text: localReply,
      actions,
      source: 'local',
    };
  }

  const contents = buildGeminiContents(history, trimmedInput);
  if (contents.length === 0) {
    return {
      ok: true,
      text: localReply,
      actions,
      source: 'local',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(getGeminiGenerateEndpoint(trimmedKey), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: APEX_SYSTEM_INSTRUCTION }],
        },
        contents,
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 700,
        },
      }),
    });

    if (!response.ok) {
      return {
        ok: true,
        text: localReply,
        actions,
        source: 'local',
      };
    }

    const payload: unknown = await response.json();
    const replyText = parseGeminiResponseText(payload);
    if (!replyText) {
      return {
        ok: true,
        text: localReply,
        actions,
        source: 'local',
      };
    }

    return {
      ok: true,
      text: replyText,
      actions,
      source: 'gemini',
    };
  } catch {
    return {
      ok: true,
      text: localReply,
      actions,
      source: 'local',
    };
  } finally {
    clearTimeout(timer);
  }
}
