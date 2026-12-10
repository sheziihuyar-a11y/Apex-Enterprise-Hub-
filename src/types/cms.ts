export type Language = 'en' | 'ar';

export interface LocalizedText {
  en: string;
  ar: string;
}

export type ServiceCategory = 'physical' | 'digital';

export interface ServiceItem {
  id: string;
  number: string;
  category: ServiceCategory;
  title: LocalizedText;
  description: LocalizedText;
  extendedDescription: LocalizedText;
  benefits: {
    en: string[];
    ar: string[];
  };
  ctaLabel: LocalizedText;
  dropdownOption: string;
  imageUrl: string;
  visualPreset:
    | 'workforce'
    | 'branding'
    | 'ac'
    | 'cleaning'
    | 'moving'
    | 'website'
    | 'identity'
    | 'video'
    | 'ai';
  published: boolean;
}

export interface PillarItem {
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface WhyApexItem {
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface ProcessStep {
  stepLabel: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
}

export interface IndustryItem {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  iconKey: 'office' | 'warehouse' | 'retail' | 'startup' | 'residential' | 'commercial';
}

export type ShowcaseCategory =
  | 'branding'
  | 'web'
  | 'operations'
  | 'facility'
  | 'media';

export interface ShowcaseItem {
  id: string;
  category: ShowcaseCategory;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  imageUrl: string;
  isPlaceholderSlot: boolean;
  published: boolean;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
}

export interface ContactInfo {
  phone: string;
  whatsapp: string;
  email: string;
  location: LocalizedText;
  businessHours: LocalizedText;
}

export interface SiteContent {
  brandName: LocalizedText;
  tagline: LocalizedText;
  customLogoUrl: string;
  seo: {
    title: LocalizedText;
    description: LocalizedText;
  };
  hero: {
    kicker: LocalizedText;
    headlineLine1: LocalizedText;
    headlineHighlight1: LocalizedText;
    headlineHighlight2: LocalizedText;
    description: LocalizedText;
    primaryCta: LocalizedText;
    secondaryCta: LocalizedText;
    trustIndicators: {
      en: string[];
      ar: string[];
    };
    ecosystemCards: {
      en: string[];
      ar: string[];
    };
    imageUrl: string;
  };
  trustStrip: {
    headline: LocalizedText;
    capabilities: {
      en: string[];
      ar: string[];
    };
  };
  about: {
    heading: LocalizedText;
    paragraph1: LocalizedText;
    paragraph2: LocalizedText;
    imageUrl: string;
    pillars: PillarItem[];
  };
  servicesSection: {
    heading: LocalizedText;
    description: LocalizedText;
    physicalTitle: LocalizedText;
    physicalSubtitle: LocalizedText;
    digitalTitle: LocalizedText;
    digitalSubtitle: LocalizedText;
  };
  whyApex: {
    heading: LocalizedText;
    subtitle: LocalizedText;
    reasons: WhyApexItem[];
  };
  howItWorks: {
    heading: LocalizedText;
    subtitle: LocalizedText;
    steps: ProcessStep[];
  };
  industries: {
    heading: LocalizedText;
    subtitle: LocalizedText;
    items: IndustryItem[];
  };
  showcase: {
    heading: LocalizedText;
    subtitle: LocalizedText;
    notice: LocalizedText;
    items: ShowcaseItem[];
  };
  cta: {
    heading: LocalizedText;
    description: LocalizedText;
    primaryButton: LocalizedText;
    secondaryButton: LocalizedText;
  };
  contactSection: {
    heading: LocalizedText;
    subtitle: LocalizedText;
  };
  footer: {
    description: LocalizedText;
  };
  contactInfo: ContactInfo;
  socialLinks: SocialLink[];
  services: ServiceItem[];
}

export type InquiryStatus = 'new' | 'reviewed' | 'contacted' | 'archived';

export interface InquiryRecord {
  id: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  serviceCategory: string;
  preferredContactMethod: 'Email' | 'Phone' | 'WhatsApp';
  projectDetails: string;
  status: InquiryStatus;
  createdAt: string;
}

export type JobApplicationStatus = 'new' | 'reviewed' | 'shortlisted' | 'rejected';

export interface JobApplicationRecord {
  id: string;
  fullName: string;
  nationality: string;
  omanPresence: 'In Oman' | 'Outside Oman';
  email: string;
  phone: string;
  location: string;
  visaStatus: string;
  position: string;
  experienceYears: string;
  portfolioUrl: string;
  coverNote: string;
  cvOriginalName: string;
  cvMimeType: string;
  cvSizeBytes: number;
  cvStoredFileName: string;
  status: JobApplicationStatus;
  createdAt: string;
}

export interface JobOpening {
  id: string;
  number: string;
  division: ServiceCategory;
  title: LocalizedText;
  location: LocalizedText;
  employmentType: LocalizedText;
  summary: LocalizedText;
  requirements: {
    en: string[];
    ar: string[];
  };
}

