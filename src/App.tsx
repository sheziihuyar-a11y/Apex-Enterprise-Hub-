import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DEFAULT_SITE_CONTENT } from './data/defaultCms';
import type { Language, ServiceItem, SiteContent } from './types/cms';
import {
  THEME_STORAGE_KEY,
  parseStoredThemePreference,
  resolveTheme,
  type ThemePreference,
} from './lib/theme';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { TrustStrip } from './components/TrustStrip';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { ServiceModal } from './components/ServiceModal';
import { WhyApexSection } from './components/WhyApexSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { IndustriesSection } from './components/IndustriesSection';
import { ShowcaseSection } from './components/ShowcaseSection';
import { CtaSection } from './components/CtaSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AiAssistantWidget } from './components/AiAssistantWidget';

const LazyAdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

const TRACKED_SECTIONS = [
  'home',
  'about',
  'services',
  'physical-solutions',
  'digital-ai',
  'why-apex',
  'contact',
];

export default function App() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [language, setLanguage] = useState<Language>('en');
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    if (typeof window === 'undefined') return 'system';
    try {
      return parseStoredThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return 'system';
    }
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const resolvedTheme = resolveTheme(themePreference, systemPrefersDark);

  const [activeSection, setActiveSection] = useState<string>('home');
  const [selectedServiceModal, setSelectedServiceModal] = useState<ServiceItem | null>(null);
  const [preselectedInquiryService, setPreselectedInquiryService] = useState<string>('');
  const [isConciergeOpen, setIsConciergeOpen] = useState<boolean>(false);
  const [adminToken, setAdminToken] = useState<string>('');
  const [isAdminView, setIsAdminView] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#admin' || window.location.search.includes('view=admin');
  });

  // Live OS color-scheme listener for automatic dark/light detection
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Synchronize root HTML theme class & persistence
  useEffect(() => {
    const isDark = resolvedTheme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.themePreference = themePreference;
    document.documentElement.style.colorScheme = resolvedTheme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // Ignore private-browsing storage failure
    }
  }, [resolvedTheme, themePreference]);

  useEffect(() => {
    const syncHash = () => {
      const wantsAdmin =
        window.location.hash === '#admin' || window.location.search.includes('view=admin');
      setIsAdminView(wantsAdmin);
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  // Load persisted CMS content from backend
  useEffect(() => {
    let cancelled = false;
    fetch('/api/content')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SiteContent | null) => {
        if (!cancelled && data && data.hero && Array.isArray(data.services)) {
          setContent(data);
        }
      })
      .catch(() => {
        // Retain deterministic seed content if offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Synchronize HTML dir, lang, title, and description with selected language and SEO settings
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = content.seo.title[language];
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', content.seo.description[language]);
    }
  }, [language, content.seo]);

  // rAF-throttled active navigation scroll-spy with equality bailout
  useEffect(() => {
    if (isAdminView) return;
    let rafId = 0;

    const updateActiveSection = () => {
      rafId = 0;
      const scrollMarker = window.scrollY + 140;
      let current = 'home';
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollMarker) {
          current = id;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isAdminView]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleExploreServices = useCallback(() => {
    scrollToSection('services');
  }, [scrollToSection]);

  const handleNavigateContact = useCallback(() => {
    scrollToSection('contact');
  }, [scrollToSection]);

  const handleOpenConcierge = useCallback(() => {
    setIsConciergeOpen(true);
  }, []);

  const handleInquireService = useCallback(
    (service: ServiceItem) => {
      setPreselectedInquiryService(service.dropdownOption);
      scrollToSection('contact');
    },
    [scrollToSection],
  );

  const handleInquireSector = useCallback(
    (_sectorTitle: string) => {
      scrollToSection('contact');
    },
    [scrollToSection],
  );

  const handleCloseServiceModal = useCallback(() => {
    setSelectedServiceModal(null);
  }, []);

  const handleSelectRecommendedService = useCallback(
    (serviceOption: string) => {
      if (serviceOption) {
        setPreselectedInquiryService(serviceOption);
      }
      scrollToSection('contact');
    },
    [scrollToSection],
  );

  const handleOpenAdmin = useCallback(() => {
    setIsAdminView(true);
    window.history.replaceState(null, '', '#admin');
    window.scrollTo({ top: 0 });
  }, []);

  const handleExitAdmin = useCallback(() => {
    setIsAdminView(false);
    window.scrollTo({ top: 0 });
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', '#home');
    }
  }, []);

  if (isAdminView) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#F5F5F6] dark:bg-[#08090C] text-sm font-medium text-[#17191D] dark:text-white">
              Loading Admin Portal...
            </div>
          }
        >
          <LazyAdminDashboard
            initialContent={content}
            token={adminToken}
            onTokenChange={setAdminToken}
            onContentSaved={setContent}
            onExitAdmin={handleExitAdmin}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F5F5F6] dark:bg-[#08090C] text-[#17191D] dark:text-[#F4F6FA] transition-colors duration-300">
        <Navbar
          language={language}
          onToggleLanguage={setLanguage}
          themePreference={themePreference}
          resolvedTheme={resolvedTheme}
          onChangeThemePreference={setThemePreference}
          customLogoUrl={content.customLogoUrl}
          activeSection={activeSection}
          onSelectConsultation={handleNavigateContact}
          onNavigateSection={scrollToSection}
        />

        <main className="flex-1">
          <HeroSection
            language={language}
            hero={content.hero}
            onExploreServices={handleExploreServices}
            onDiscussProject={handleNavigateContact}
            onOpenConcierge={handleOpenConcierge}
          />

          <TrustStrip language={language} trustStrip={content.trustStrip} />

          <AboutSection language={language} about={content.about} />

          <ServicesSection
            language={language}
            servicesSection={content.servicesSection}
            services={content.services}
            onReadMore={setSelectedServiceModal}
            onInquireService={handleInquireService}
            onOpenConcierge={handleOpenConcierge}
          />

          <WhyApexSection language={language} whyApex={content.whyApex} />

          <HowItWorksSection language={language} howItWorks={content.howItWorks} />

          <IndustriesSection
            language={language}
            industries={content.industries}
            onInquireSector={handleInquireSector}
          />

          <ShowcaseSection language={language} showcase={content.showcase} />

          <CtaSection
            language={language}
            cta={content.cta}
            onPrimaryAction={handleNavigateContact}
            onSecondaryAction={handleNavigateContact}
          />

          <ContactSection
            language={language}
            contactSection={content.contactSection}
            contactInfo={content.contactInfo}
            preselectedService={preselectedInquiryService}
          />
        </main>

        <Footer
          language={language}
          content={content}
          resolvedTheme={resolvedTheme}
          onNavigateSection={scrollToSection}
          onSelectService={setSelectedServiceModal}
          onOpenAdmin={handleOpenAdmin}
        />

        <ServiceModal
          service={selectedServiceModal}
          language={language}
          onClose={handleCloseServiceModal}
          onInquire={handleInquireService}
        />

        <AiAssistantWidget
          language={language}
          resolvedTheme={resolvedTheme}
          isOpen={isConciergeOpen}
          onOpenChange={setIsConciergeOpen}
          onSelectRecommendedService={handleSelectRecommendedService}
        />

        {adminToken && (
          <div className="fixed bottom-4 end-4 sm:bottom-6 sm:end-6 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl apex-glass-surface text-[#17191D] dark:text-white border border-black/10 dark:border-white/15">
            <span className="text-[11px] font-semibold opacity-75 hidden sm:inline">
              {language === 'en' ? 'Admin Preview' : 'معاينة المدير'}
            </span>
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="px-3 py-1.5 text-xs font-semibold bg-[#E51E26] hover:bg-[#c8181f] text-white rounded-xl transition-all active:scale-95 cursor-pointer"
            >
              {language === 'en' ? 'Back to Admin' : 'العودة للوحة التحكم'}
            </button>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
