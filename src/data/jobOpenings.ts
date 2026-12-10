import type { JobOpening, LocalizedText } from '../types/cms';

export const JOB_OPENINGS: JobOpening[] = [
  {
    id: 'hvac-ac-technician',
    number: '01',
    division: 'physical',
    title: {
      en: 'HVAC & AC Maintenance Technician',
      ar: 'فني صيانة وتكييف (HVAC)',
    },
    location: {
      en: 'Muscat & Batinah, Oman',
      ar: 'مسقط والباطنة، عُمان',
    },
    employmentType: {
      en: 'Full-Time · Field Operations',
      ar: 'دوام كامل · العمليات الميدانية',
    },
    summary: {
      en: 'Inspect, install, troubleshoot, and service split, ducted, and central commercial AC systems across client facilities.',
      ar: 'فحص وتركيب وصيانة أنظمة التكييف المنفصلة والمركزية للمنشآت التجارية والسكنية.',
    },
    requirements: {
      en: [
        '2+ years hands-on HVAC / chiller maintenance experience',
        'Valid Oman driving license preferred',
        'Diagnostic, gas refilling & preventive maintenance skills',
      ],
      ar: [
        'خبرة عملية سنتين فأكثر في صيانة أجهزة التكييف',
        'يفضل وجود رخصة قيادة عُمانية سارية',
        'إجادة الفحص الفني وتعبئة الفريون والصيانة الوقائية',
      ],
    },
  },
  {
    id: 'warehouse-manpower-coordinator',
    number: '02',
    division: 'physical',
    title: {
      en: 'Warehouse & Manpower Coordinator',
      ar: 'منسق مستودعات وقوى عاملة',
    },
    location: {
      en: 'Muscat & Sohar, Oman',
      ar: 'مسقط وصحار، عُمان',
    },
    employmentType: {
      en: 'Full-Time · Logistics & Staffing',
      ar: 'دوام كامل · اللوجستيات والتوظيف',
    },
    summary: {
      en: 'Coordinate site shift rosters, warehouse loading teams, inventory counts, and supervisor reporting for B2B contracts.',
      ar: 'تنسيق جداول مناوبات الفرق الميدانية وإدارة عمال المستودعات والجرد والتقارير اليومية.',
    },
    requirements: {
      en: [
        'Experience supervising warehouse or facility crews in GCC',
        'Strong bilingual Arabic / English coordination',
        'Safety compliance & attendance scheduling discipline',
      ],
      ar: [
        'خبرة في الإشراف على فرق المستودعات أو الخدمات اللوجستية',
        'مهارات تواصل جيدة باللغتين العربية والإنجليزية',
        'الالتزام بمعايير السلامة وتنظيم الحضور والمناوبات',
      ],
    },
  },
  {
    id: 'apparel-branding-specialist',
    number: '03',
    division: 'physical',
    title: {
      en: 'Apparel & Print Production Specialist',
      ar: 'أخصائي إنتاج وطباعة الملابس المؤسسية',
    },
    location: {
      en: 'Muscat, Oman',
      ar: 'مسقط، عُمان',
    },
    employmentType: {
      en: 'Full-Time · Production & Branding',
      ar: 'دوام كامل · الإنتاج والهوية',
    },
    summary: {
      en: 'Manage custom workwear embroidery, DTF/screen printing runs, color accuracy, and bulk uniform quality control.',
      ar: 'إدارة تطريز الزي الموحد والطباعة الحرارية والرقمية وضبط الجودة للطلبات التجارية.',
    },
    requirements: {
      en: [
        'Familiarity with garment printing, embroidery & sizing',
        'Basic vector artwork preparation (Illustrator / Corel)',
        'High attention to stitch and print durability',
      ],
      ar: [
        'خبرة في تقنيات طباعة الملابس والتطريز وفرز المقاسات',
        'معرفة بتجهيز ملفات التصميم للطباعة',
        'دقة عالية في فحص جودة التنفيذ والتغليف',
      ],
    },
  },
  {
    id: 'fullstack-web-developer',
    number: '04',
    division: 'digital',
    title: {
      en: 'Full-Stack Web & React Developer',
      ar: 'مطور ويب متكامل (Full-Stack & React)',
    },
    location: {
      en: 'Muscat / Hybrid, Oman',
      ar: 'مسقط / هجين، عُمان',
    },
    employmentType: {
      en: 'Full-Time · Digital & AI Division',
      ar: 'دوام كامل · قسم الرقمنة والذكاء الاصطناعي',
    },
    summary: {
      en: 'Build fast bilingual EN/AR corporate websites, custom client portals, booking workflows, and API integrations.',
      ar: 'تصميم وتطوير مواقع إلكترونية ثنائية اللغة ولوحات تحكم وأنظمة حجز وربط واجهات برمجية.',
    },
    requirements: {
      en: [
        'Strong TypeScript, React, Tailwind CSS & Node.js skills',
        'Experience with RTL Arabic layouts & responsive UI',
        'Portfolio of deployed production web projects',
      ],
      ar: [
        'إتقان TypeScript و React و Tailwind CSS و Node.js',
        'خبرة في تصميم الواجهات العربية (RTL) المتجاوبة',
        'نماذج أعمال ومشاريع منشورة فعلياً',
      ],
    },
  },
  {
    id: 'creative-video-designer',
    number: '05',
    division: 'digital',
    title: {
      en: 'Brand Identity & Video Designer',
      ar: 'مصمم هوية بصرية ومونتاج فيديو',
    },
    location: {
      en: 'Muscat / Remote-Flexible, Oman',
      ar: 'مسقط / عمل مرن، عُمان',
    },
    employmentType: {
      en: 'Full-Time or Contract · Creative Media',
      ar: 'دوام كامل أو تعاقد · الإنتاج الإبداعي',
    },
    summary: {
      en: 'Craft distinctive logos, corporate brand books, promotional reels, and motion graphics for Omani enterprises.',
      ar: 'ابتكار الشعارات وأدلة الهوية البصرية ومقاطع الفيديو الترويجية والموشن جرافيك للشركات.',
    },
    requirements: {
      en: [
        'Proficiency in Figma, Illustrator, Premiere / After Effects',
        'Strong bilingual Arabic & English typographic sensibility',
        'Showreel or curated portfolio link',
      ],
      ar: [
        'إتقان Figma و Illustrator و Premiere / After Effects',
        'حس طباعي متقن للخطوط العربية والإنجليزية',
        'توفر معرض أعمال أو رابط نماذج تصميم ومونتاج',
      ],
    },
  },
  {
    id: 'ai-automation-specialist',
    number: '06',
    division: 'digital',
    title: {
      en: 'AI Workflows & Automation Specialist',
      ar: 'أخصائي أتمتة ومساعدات الذكاء الاصطناعي',
    },
    location: {
      en: 'Muscat / Hybrid, Oman',
      ar: 'مسقط / هجين، عُمان',
    },
    employmentType: {
      en: 'Full-Time · AI Solutions',
      ar: 'دوام كامل · حلول الذكاء الاصطناعي',
    },
    summary: {
      en: 'Design bilingual customer assistants, WhatsApp/CRM lead routing automations, and AI productivity tools for businesses.',
      ar: 'بناء مساعدات خدمة العملاء الذكية وأتمتة استقبال الطلبات وربطها بأنظمة الأعمال.',
    },
    requirements: {
      en: [
        'Practical experience building LLM workflows & prompt systems',
        'Understanding of webhooks, APIs, and CRM automation',
        'Clear problem-solving mindset for SME operations',
      ],
      ar: [
        'خبرة عملية في بناء تدفقات الذكاء الاصطناعي والمساعدات التفاعلية',
        'فهم للواجهات البرمجية والربط الآلي بين الأنظمة',
        'قدرة عالية على تبسيط عمليات الشركات الصغيرة والمتوسطة',
      ],
    },
  },
];

export const GENERAL_APPLICATION_OPTION: LocalizedText = {
  en: 'General / Open Application',
  ar: 'تقديم عام / وظائف أخرى',
};

export const OMAN_PRESENCE_OPTIONS: Array<{ value: 'In Oman' | 'Outside Oman'; en: string; ar: string }> = [
  { value: 'In Oman', en: 'In Oman (Currently inside Sultanate)', ar: 'داخل سلطنة عُمان' },
  { value: 'Outside Oman', en: 'Outside Oman (Relocating / Overseas)', ar: 'خارج سلطنة عُمان' },
];

export const OMAN_LOCATION_OPTIONS: Array<{ value: string; en: string; ar: string }> = [
  { value: 'Muscat', en: 'Muscat', ar: 'مسقط' },
  { value: 'Sohar / Al Batinah', en: 'Sohar / Al Batinah', ar: 'صحار / الباطنة' },
  { value: 'Salalah / Dhofar', en: 'Salalah / Dhofar', ar: 'صلالة / ظفار' },
  { value: 'Nizwa / Interior', en: 'Nizwa / Ad Dakhiliyah', ar: 'نزوى / الداخلية' },
  { value: 'Sur / Ash Sharqiyah', en: 'Sur / Ash Sharqiyah', ar: 'صور / الشرقية' },
  { value: 'Duqm / Al Wusta', en: 'Duqm / Al Wusta', ar: 'الدقم / الوسطى' },
  { value: 'Buraimi / Ibri', en: 'Buraimi / Al Dhahirah', ar: 'البريمي / الظاهرة' },
];

export const NATIONALITY_OPTIONS: Array<{ value: string; en: string; ar: string }> = [
  { value: 'Omani', en: 'Omani', ar: 'عُماني' },
  { value: 'Indian', en: 'Indian', ar: 'هندي' },
  { value: 'Pakistani', en: 'Pakistani', ar: 'باكستاني' },
  { value: 'Bangladeshi', en: 'Bangladeshi', ar: 'بنغلاديشي' },
  { value: 'Filipino', en: 'Filipino', ar: 'فلبيني' },
  { value: 'Egyptian', en: 'Egyptian', ar: 'مصري' },
  { value: 'Nepalese', en: 'Nepalese', ar: 'نيبالي' },
  { value: 'Sri Lankan', en: 'Sri Lankan', ar: 'سريلانكي' },
  { value: 'Jordanian', en: 'Jordanian', ar: 'أردني' },
  { value: 'Sudanese', en: 'Sudanese', ar: 'سوداني' },
  { value: 'Yemeni', en: 'Yemeni', ar: 'يمني' },
  { value: 'British / European', en: 'British / European', ar: 'بريطاني / أوروبي' },
];

export const VISA_STATUS_OPTIONS: Array<{ value: string; en: string; ar: string }> = [
  { value: 'Omani National', en: 'Omani National', ar: 'مواطن عُماني' },
  { value: 'Oman Resident (Transferable Visa / NOC)', en: 'Oman Resident (Transferable Visa / NOC)', ar: 'مقيم في عُمان (إقامة قابلة للنقل / عدم ممانعة)' },
  { value: 'Oman Resident (Visit / Dependent Visa)', en: 'Oman Resident (Visit / Dependent Visa)', ar: 'متواجد في عُمان (زيارة / التحاق عائلي)' },
  { value: 'Requires Employment Visa Sponsorship', en: 'Requires Employment Visa Sponsorship', ar: 'يحتاج إلى كفالة تأشيرة عمل' },
];

export const EXPERIENCE_YEAR_OPTIONS: Array<{ value: string; en: string; ar: string }> = [
  { value: '0–1 Years (Fresh / Entry)', en: '0–1 Years (Fresh / Entry)', ar: '0–1 سنة (حديث التخرج / مبتدئ)' },
  { value: '2–4 Years (Mid-Level)', en: '2–4 Years (Mid-Level)', ar: '2–4 سنوات (خبرة متوسطة)' },
  { value: '5–8 Years (Senior)', en: '5–8 Years (Senior)', ar: '5–8 سنوات (خبرة متقدمة)' },
  { value: '9+ Years (Lead / Management)', en: '9+ Years (Lead / Management)', ar: '9+ سنوات (قيادي / إداري)' },
];
