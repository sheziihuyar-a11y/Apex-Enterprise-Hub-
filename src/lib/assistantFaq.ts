import type { Language } from '../types/cms';
import { ALLOWED_SERVICE_CATEGORIES } from './validation';

export interface AssistantFaqItem {
  id: string;
  serviceCategory: (typeof ALLOWED_SERVICE_CATEGORIES)[number];
  question: Record<Language, string>;
  answer: Record<Language, string>;
}

export const ASSISTANT_FAQ_ITEMS: AssistantFaqItem[] = [
  {
    id: 'faq-services',
    serviceCategory: 'Other',
    question: {
      en: 'What services & bundle deals do you offer?',
      ar: 'ما هي الخدمات والباقات المتوفرة لديكم؟',
    },
    answer: {
      en: 'We handle both day-to-day operations (manpower & warehousing, AC maintenance, deep cleaning & pest control, office/home moving, uniform printing) and digital growth (websites, logos, video & graphics, custom AI chatbots). If you need multiple services together, our team puts together custom bundle deals tailored to your business or home.',
      ar: 'نوفّر خدمات تشغيلية محلية (توفير وتنسيق القوى العاملة والمستودعات، صيانة التكييف، التنظيف العميق ومكافحة الآفات، نقل وتغليف الأثاث، وطباعة الملابس الموحدة) إلى جانب الحلول الرقمية (تصميم المواقع، الشعارات والهوية، المونتاج والتصميم، والمساعدين الأذكياء). كما نجهّز باقات مجمّعة وعروض خاصة عند طلب أكثر من خدمة.',
    },
  },
  {
    id: 'faq-ac',
    serviceCategory: 'AC Maintenance',
    question: {
      en: 'Do you service split & central AC units across Oman?',
      ar: 'هل توفرون صيانة مكيفات السبليت والمركزية في عُمان؟',
    },
    answer: {
      en: 'Yes! We service split units, central AC systems, and commercial HVAC setups built for Oman’s heat—covering deep coil and filter cleaning, cooling performance checks, and preventive upkeep for homes, offices, and buildings.',
      ar: 'نعم بالتأكيد! نخدم مكيفات السبليت والمركزية والوحدات التجارية المهيأة لأجواء عُمان، بما يشمل تنظيف الفلاتر والملفات، وفحص كفاءة التبريد، والصيانة الوقائية للمنازل والمكاتب والمباني التجارية.',
    },
  },
  {
    id: 'faq-cleaning',
    serviceCategory: 'Deep Cleaning & Pest Control',
    question: {
      en: 'What is included in deep cleaning & pest control?',
      ar: 'ماذا تشمل خدمة التنظيف العميق ومكافحة الآفات؟',
    },
    answer: {
      en: 'Our crew handles full interior deep cleaning—kitchens, bathrooms, floors, glass, and workspaces—plus safe, targeted pest control for villas, apartments, offices, shops, and warehouses.',
      ar: 'تشمل الخدمة تنظيفاً شاملاً للمطابخ والحمامات والأرضيات والأسطح والمكاتب، إضافة إلى مكافحة فعالة وآمنة للآفات للمنازل والمكاتب والمحلات والمستودعات.',
    },
  },
  {
    id: 'faq-manpower',
    serviceCategory: 'Manpower & Warehousing',
    question: {
      en: 'Can I book warehouse staff, moving, or uniform printing?',
      ar: 'هل يمكنني حجز عمالة مستودعات أو نقل أثاث أو طباعة ملابس؟',
    },
    answer: {
      en: 'Absolutely. We coordinate trained warehouse crews (loading, unloading, inventory handling), organized home or office moving and packing teams, and branded corporate polos, T-shirts, caps, and embroidered workwear.',
      ar: 'بكل تأكيد. نوفر فرق عمل مدربة للمستودعات والتحميل والتنزيل وإدارة المخزون، وفرق نقل وتغليف احترافية للمنازل والمكاتب، بالإضافة إلى طباعة وتطريز الزي الموحد للشركات.',
    },
  },
  {
    id: 'faq-digital',
    serviceCategory: 'Website Design',
    question: {
      en: 'How do website, logo & AI chatbot projects work?',
      ar: 'كيف تسير مشاريع المواقع والشعارات والمساعد الذكي؟',
    },
    answer: {
      en: 'Tell us what you’re aiming for—whether it’s a bilingual business website, a fresh logo and brand kit, promotional reels, or a 24/7 customer chatbot. We review your goals, put together a clear proposal and deal quote, and move straight into design and launch.',
      ar: 'شاركنا هدفك—سواء موقعاً ثنائي اللغة، أو شعاراً وهوية بصرية، أو فيديوهات ترويجية، أو مساعد ذكاء اصطناعي لخدمة العملاء على مدار الساعة—ونقوم فوراً بإعداد تصور واضح وعرض سعر مناسب ثم نبدأ التنفيذ.',
    },
  },
  {
    id: 'faq-pricing-booking',
    serviceCategory: 'Other',
    question: {
      en: 'How fast can I get a quote or book a deal?',
      ar: 'ما سرعة الحصول على عرض سعر أو حجز خدمة؟',
    },
    answer: {
      en: 'We operate 24/7 across Oman! Quotes depend on scope, size, or quantity so you never pay for things you don’t need. You can book right here in chat—just share your name, phone or WhatsApp, and what you need, and our team will confirm your deal right away.',
      ar: 'فريقنا متاح 24/7 في جميع أنحاء عُمان. تُحدد الأسعار بدقة حسب حجم العمل والكمية لتناسب احتياجك الفعلي. ويمكنك إتمام الحجز مباشرة هنا في المحادثة بكتابة اسمك ورقم الواتساب والخدمة المطلوبة.',
    },
  },
];

export const STARTER_PROMPTS: Record<Language, Array<{ label: string; isBooking?: boolean }>> = {
  en: [
    { label: 'What services & bundle deals do you offer?' },
    { label: 'I want to book AC repair or deep cleaning' },
    { label: 'Can you help with warehouse staff or moving?' },
    { label: 'Tell me about websites, logos & AI chatbots' },
    { label: 'Book a customer deal now', isBooking: true },
  ],
  ar: [
    { label: 'ما هي الخدمات والباقات المتوفرة لديكم؟' },
    { label: 'أرغب في حجز صيانة تكييف أو تنظيف عميق' },
    { label: 'هل توفرون عمالة مستودعات أو نقل أثاث؟' },
    { label: 'أخبرني عن المواقع والشعارات والمساعد الذكي' },
    { label: 'احجز عرضاً أو خدمة الآن', isBooking: true },
  ],
};

const FOLLOWUP_BY_CATEGORY: Record<string, Record<Language, string[]>> = {
  'AC Maintenance': {
    en: ['How many units do you service at once?', 'Book AC service for my place'],
    ar: ['كم عدد المكيفات التي يمكن صيانتها؟', 'احجز صيانة تكييف الآن'],
  },
  'Deep Cleaning & Pest Control': {
    en: ['Can I combine cleaning & pest control?', 'Book a cleaning crew'],
    ar: ['هل يمكن دمج التنظيف ومكافحة الآفات في عرض واحد؟', 'احجز فريق تنظيف الآن'],
  },
  'Manpower & Warehousing': {
    en: ['Do you handle short & ongoing shifts?', 'Request warehouse manpower deal'],
    ar: ['هل تتوفر فرق عمل يومية أو مستمرة؟', 'اطلب عرض قوى عاملة للمستودع'],
  },
  'Clothing Branding & Printing': {
    en: ['Do you do embroidery & screen printing?', 'Get a uniform printing deal'],
    ar: ['هل يتوفر التطريز والطباعة للزي الموحد؟', 'اطلب عرض طباعة ملابس'],
  },
  'Moving & Packing': {
    en: ['Do you bring packing boxes & tools?', 'Book a moving & packing quote'],
    ar: ['هل توفرون كراتين وأدوات التغليف؟', 'احجز خدمة نقل وتغليف'],
  },
  'Website Design': {
    en: ['Can you build it in English & Arabic?', 'Start a website deal inquiry'],
    ar: ['هل يمكن تصميم الموقع بالعربية والإنجليزية؟', 'احجز استشارة تصميم موقع'],
  },
  'Logo & Branding': {
    en: ['What comes in a full brand kit?', 'Create a branding deal'],
    ar: ['ماذا تشمل باقة الهوية البصرية الكاملة؟', 'اطلب عرض تصميم شعار وهوية'],
  },
  'Video Editing & Graphic Design': {
    en: ['Do you create monthly social reels?', 'Book a creative media package'],
    ar: ['هل تقدمون باقات شهرية للفيديو والتصميم؟', 'اطلب عرض باقة إبداعية'],
  },
  'AI Assistants & Chatbots': {
    en: ['Can the AI bot capture customer leads 24/7?', 'Get an AI chatbot deal'],
    ar: ['هل يرد المساعد الذكي على العملاء ويحجز المواعيد 24/7؟', 'اطلب عرض مساعد ذكي'],
  },
};

export function getContextualFollowUps(
  recommendedService: string,
  language: Language,
): string[] {
  const matched = FOLLOWUP_BY_CATEGORY[recommendedService];
  if (matched) {
    return matched[language];
  }
  return language === 'ar'
    ? ['ما هي باقات الشركات أو المنازل المتاحة؟', 'احجز خدمة أو اطلب عرض سعر الآن']
    : ['Can I bundle multiple services for a deal?', 'Book a deal with Apex now'];
}

export function buildFaqContextText(): string {
  return ASSISTANT_FAQ_ITEMS.map(
    (item) => `Q: ${item.question.en}\nA: ${item.answer.en}`,
  ).join('\n\n');
}
