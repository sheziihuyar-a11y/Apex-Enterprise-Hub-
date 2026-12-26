import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Monitor, Moon, Sun, X } from 'lucide-react';
import { ApexLogo } from './ApexLogo';
import type { Language } from '../types/cms';
import {
  getNextThemePreference,
  type ResolvedTheme,
  type ThemePreference,
} from '../lib/theme';

interface NavbarProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  onChangeThemePreference: (pref: ThemePreference) => void;
  customLogoUrl?: string;
  activeSection: string;
  onSelectConsultation: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const APEX_JOBS_PORTAL_URL = 'https://jobs.apexenterprisehub.com/';
export const APEX_PARTNERS_PORTAL_URL = 'https://partners.apexenterprisehub.com/';

interface NavLinkItem {
  id: string;
  en: string;
  ar: string;
  shortEn?: string;
  shortAr?: string;
  externalHref?: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { id: 'home', en: 'Home', ar: 'الرئيسية' },
  { id: 'about', en: 'About Us', shortEn: 'About', ar: 'من نحن' },
  { id: 'services', en: 'Services', ar: 'الخدمات' },
  { id: 'physical-solutions', en: 'Physical Solutions', shortEn: 'Physical', ar: 'الحلول الميدانية', shortAr: 'الميدانية' },
  { id: 'digital-ai', en: 'Digital & AI', ar: 'الرقمنة والذكاء الاصطناعي', shortAr: 'الرقمنة وAI' },
  { id: 'why-apex', en: 'Why Apex', ar: 'لماذا أبيكس' },
  { id: 'contact', en: 'Contact', ar: 'تواصل معنا' },
  { id: 'careers', en: 'Careers', ar: 'الوظائف', externalHref: APEX_JOBS_PORTAL_URL },
  { id: 'partners', en: 'Partner Program', ar: 'برنامج الشركاء', externalHref: APEX_PARTNERS_PORTAL_URL },
];

const THEME_OPTIONS: {
  value: ThemePreference;
  icon: React.ElementType;
  shortEn: string;
  shortAr: string;
  labelEn: string;
  labelAr: string;
}[] = [
  { value: 'system', icon: Monitor, shortEn: 'Auto', shortAr: 'تلقائي', labelEn: 'System theme', labelAr: 'تلقائي حسب النظام' },
  { value: 'light', icon: Sun, shortEn: 'Light', shortAr: 'فاتح', labelEn: 'Light mode', labelAr: 'الوضع الفاتح' },
  { value: 'dark', icon: Moon, shortEn: 'Dark', shortAr: 'داكن', labelEn: 'Dark mode', labelAr: 'الوضع الداكن' },
];

const NavbarComponent: React.FC<NavbarProps> = ({
  language,
  onToggleLanguage,
  themePreference,
  resolvedTheme,
  onChangeThemePreference,
  customLogoUrl,
  activeSection,
  onSelectConsultation,
  onNavigateSection,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const next = window.scrollY > 28;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigateSection(id);
  };

  const isDarkTheme = resolvedTheme === 'dark';
  const currentThemeOpt =
    THEME_OPTIONS.find((opt) => opt.value === themePreference) || THEME_OPTIONS[0];
  const CurrentThemeIcon = currentThemeOpt.icon;

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-2 sm:px-4 pt-2 sm:pt-3 pointer-events-none">
      <div
        className={`pointer-events-auto max-w-full w-full px-2.5 sm:px-3.5 2xl:px-4 h-14 lg:h-[68px] rounded-2xl flex items-center justify-between gap-1.5 sm:gap-2 transition-all duration-300 backdrop-blur-2xl saturate-150 border apex-lit-border ${
          scrolled || mobileOpen
            ? 'bg-white/88 dark:bg-[#17191D]/90 border-black/[0.1] dark:border-white/[0.18]'
            : 'bg-white/76 dark:bg-[#17191D]/78 border-black/[0.08] dark:border-white/[0.14]'
        } text-[#17191D] dark:text-white`}
      >
        {/* Zone 1: Brand Logo */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E51E26] rounded-lg shrink-0 min-w-0"
          aria-label="Apex Enterprise Hub Home"
        >
          <ApexLogo
            customLogoUrl={customLogoUrl}
            variant={isDarkTheme ? 'light' : 'dark'}
          />
        </a>

        {/* Zone 2: Desktop Single-Line Expressive Glass Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center justify-center gap-0.5 2xl:gap-1 text-[11.5px] 2xl:text-xs font-medium min-w-0"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            const fullLabel = link[language];
            const compactLabel = language === 'en' ? (link.shortEn || link.en) : (link.shortAr || link.ar);
            const hasCompactDiff = compactLabel !== fullLabel;
            const labelContent = hasCompactDiff ? (
              <>
                <span className="2xl:hidden">{compactLabel}</span>
                <span className="hidden 2xl:inline">{fullLabel}</span>
              </>
            ) : (
              fullLabel
            );

            if (link.externalHref) {
              return (
                <a
                  key={link.id}
                  href={link.externalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  data-testid={`nav-link-${link.id}`}
                  aria-label={hasCompactDiff ? fullLabel : undefined}
                  title={hasCompactDiff ? fullLabel : undefined}
                  className="relative px-1.5 2xl:px-2 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E51E26] text-[#374151] dark:text-white/75 hover:text-[#E51E26] dark:hover:text-[#E51E26]"
                >
                  <span className="relative z-10">{labelContent}</span>
                </a>
              );
            }
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleLinkClick(e, link.id)}
                aria-label={hasCompactDiff ? fullLabel : undefined}
                title={hasCompactDiff ? fullLabel : undefined}
                className={`relative px-1.5 2xl:px-2 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E51E26] ${
                  isActive
                    ? 'text-[#E51E26] dark:text-white hover:text-[#E51E26] dark:hover:text-[#E51E26] font-semibold'
                    : 'text-[#374151] dark:text-white/75 hover:text-[#E51E26] dark:hover:text-[#E51E26]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="apex-nav-active-capsule"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-black/[0.06] dark:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.14]"
                  />
                )}
                <span className="relative z-10">{labelContent}</span>
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Adaptive Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Compact 1-Tap Theme Cycle Button for narrow mobile viewports (< md) */}
          <button
            type="button"
            onClick={() => onChangeThemePreference(getNextThemePreference(themePreference))}
            aria-label={`${language === 'en' ? currentThemeOpt.labelEn : currentThemeOpt.labelAr} — ${language === 'en' ? 'Switch theme' : 'تبديل المظهر'}`}
            title={language === 'en' ? currentThemeOpt.labelEn : currentThemeOpt.labelAr}
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.12] text-[#17191D] dark:text-white cursor-pointer active:scale-95 transition-colors"
          >
            <CurrentThemeIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Compact 1-Tap Language Button for narrow mobile viewports (< md) */}
          <button
            type="button"
            onClick={() => onToggleLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label={language === 'en' ? 'Switch to Arabic' : 'التحويل للإنجليزية'}
            className="md:hidden inline-flex items-center justify-center px-2 h-8 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.12] text-[11px] font-bold text-[#17191D] dark:text-white cursor-pointer active:scale-95 whitespace-nowrap"
          >
            {language === 'en' ? 'عربي' : 'EN'}
          </button>

          {/* Full 3-State Theme Dock on Tablet/Desktop (md+) */}
          <div
            role="group"
            aria-label={language === 'en' ? 'Theme mode' : 'وضع المظهر'}
            data-testid="theme-switcher"
            className="hidden md:inline-flex items-center p-0.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.12]"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = themePreference === opt.value;
              const ariaLabel = language === 'en' ? opt.labelEn : opt.labelAr;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeThemePreference(opt.value)}
                  aria-label={ariaLabel}
                  aria-pressed={selected}
                  title={ariaLabel}
                  className={`relative w-7 h-6 rounded-[8px] inline-flex items-center justify-center transition-colors cursor-pointer active:scale-95 ${
                    selected
                      ? 'text-[#111318] dark:text-white'
                      : 'text-[#6B7280] dark:text-white/60 hover:text-[#E51E26] dark:hover:text-[#E51E26]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="apex-theme-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[8px] bg-white dark:bg-[#24272D] shadow-sm border border-black/[0.06] dark:border-white/[0.16]"
                    />
                  )}
                  <Icon className="relative z-10 w-3 h-3" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Full Language Selector on Tablet/Desktop (md+) */}
          <div
            role="group"
            aria-label="Language selector"
            className="hidden md:inline-flex items-center p-0.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.12] text-xs font-semibold"
          >
            {(['en', 'ar'] as const).map((langOpt) => {
              const isSelected = language === langOpt;
              return (
                <button
                  key={langOpt}
                  type="button"
                  onClick={() => onToggleLanguage(langOpt)}
                  aria-pressed={isSelected}
                  className={`relative px-1.5 py-1 rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isSelected
                      ? 'text-white'
                      : 'text-[#374151] dark:text-white/75 hover:text-[#E51E26] dark:hover:text-[#E51E26]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="apex-lang-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[8px] bg-[#E51E26] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{langOpt === 'en' ? 'EN' : 'عربي'}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setMobileOpen(false);
              onSelectConsultation();
            }}
            data-testid="navbar-cta-consultation"
            className="hidden sm:inline-flex items-center justify-center px-2.5 2xl:px-3.5 py-2 text-[11.5px] 2xl:text-xs font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-xl shadow-[0_10px_24px_-8px_rgba(229,30,38,0.55)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E51E26]"
          >
            {language === 'en' ? 'Get a Free Consultation' : 'احصل على استشارة مجانية'}
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="xl:hidden inline-flex items-center justify-center w-8 h-8 rounded-xl border border-black/[0.1] dark:border-white/[0.16] text-[#17191D] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer active:scale-95 shrink-0"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Liquid Glass Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="pointer-events-auto xl:hidden mt-2 max-w-7xl mx-auto rounded-2xl bg-white/95 dark:bg-[#17191D]/96 backdrop-blur-2xl text-[#17191D] dark:text-white border border-black/[0.1] dark:border-white/[0.18] apex-lit-border overflow-hidden"
          >
            <nav
              aria-label="Mobile Navigation"
              className="px-4 py-4 flex flex-col gap-1"
            >
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === link.id;
                if (link.externalHref) {
                  return (
                    <a
                      key={link.id}
                      href={link.externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileOpen(false)}
                      data-testid={`mobile-nav-link-${link.id}`}
                      className="px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-[#292D33] dark:text-white/80 hover:text-[#E51E26] dark:hover:text-[#E51E26] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                    >
                      {link[language]}
                    </a>
                  );
                }
                return (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={(e) => handleLinkClick(e, link.id)}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#E51E26]/10 text-[#E51E26] dark:bg-[#E51E26]/20 dark:text-[#FF6B71] font-semibold'
                        : 'text-[#292D33] dark:text-white/80 hover:text-[#E51E26] dark:hover:text-[#E51E26] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {link[language]}
                  </a>
                );
              })}

              {/* Full 3-State Theme Selector inside Mobile Menu */}
              <div className="pt-3 mt-2 border-t border-black/[0.08] dark:border-white/[0.1] space-y-3">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
                  {THEME_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const selected = themePreference === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeThemePreference(opt.value)}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-white dark:bg-[#24272D] text-[#17191D] dark:text-white shadow-xs'
                            : 'text-[#5A606A] dark:text-white/65'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{language === 'en' ? opt.shortEn : opt.shortAr}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSelectConsultation();
                  }}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-xl transition-colors cursor-pointer active:scale-[0.98]"
                >
                  {language === 'en' ? 'Get a Free Consultation' : 'احصل على استشارة مجانية'}
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export const Navbar = React.memo(NavbarComponent);
