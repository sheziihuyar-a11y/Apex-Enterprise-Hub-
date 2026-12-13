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
import { apiUrl, parseJsonSafe } from './lib/apiBase';
import { loadLocalSiteContent } from './lib/localFallbackStore';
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

const LazyCareersPage = lazy(() =>
  import('./components/CareersPage').then((m) => ({ default: m.CareersPage })),
);

type AppView = 'home' | 'careers';

function resolveViewFromLocation(): AppView {
  if (typeof window === 'undefined') return 'home';
  if (
    window.location.hash === '#careers' ||
    window.location.pathname.replace(/\/+$/, '') === '/careers' ||
    window.location.search.includes('view=careers')
  ) {
    return 'careers';
  }
  return 'home';
}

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
  const [activeView, setActiveView] = useState<AppView>(resolveViewFromLocation);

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
      setActiveView(resolveViewFromLocation());
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  // Load persisted CMS content from backend
  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/content'))
      .then((res) => (res.ok ? parseJsonSafe<SiteContent>(res) : null))
      .then((data: SiteContent | null) => {
        if (!cancelled && data && data.hero && Array.isArray(data.services)) {
          setContent(data);
        } else if (!cancelled) {
          const localContent = loadLocalSiteContent();
          if (localContent) setContent(localContent);
        }
      })
      .catch(() => {
        if (!cancelled) {
          const localContent = loadLocalSiteContent();
          if (localContent) setContent(localContent);
        }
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
    if (activeView === 'careers') {
      setActiveSection('careers');
      return;
    }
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
  }, [activeView]);

  const handleOpenCareers = useCallback(() => {
    setActiveView('careers');
    setActiveSection('careers');
    window.history.replaceState(null, '', '#careers');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExitCareers = useCallback(() => {
    setActiveView('home');
    setActiveSection('home');
    if (
      window.location.hash === '#careers' ||
      window.location.pathname.replace(/\/+$/, '') === '/careers'
    ) {
      window.history.replaceState(null, '', '/#home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    if (sectionId === 'careers') {
      handleOpenCareers();
      return;
    }

    if (activeView !== 'home') {
      setActiveView('home');
      window.history.replaceState(null, '', `#${sectionId}`);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            window.scrollTo({ top: 0 });
          }
        });
      });
      return;
    }

    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeView, handleOpenCareers]);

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
          {activeView === 'careers' ? (
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center pt-28 text-sm font-medium text-[#5A606A] dark:text-[#D1D5DB]">
                  {language === 'ar' ? 'جارٍ تحميل صفحة الوظائف...' : 'Loading Careers Page...'}
                </div>
              }
            >
              <LazyCareersPage
                language={language}
                contactInfo={content.contactInfo}
                onBackHome={handleExitCareers}
              />
            </Suspense>
          ) : (
            <>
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
            </>
          )}
        </main>

        <Footer
          language={language}
          content={content}
          resolvedTheme={resolvedTheme}
          onNavigateSection={scrollToSection}
          onSelectService={setSelectedServiceModal}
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
          onOpenCareers={handleOpenCareers}
        />
      </div>
    </MotionConfig>
  );
}
