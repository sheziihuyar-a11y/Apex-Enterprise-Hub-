import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Mail,
  MessageCircle,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { Language } from '../types/cms';
import type { ResolvedTheme } from '../lib/theme';
import { ApexAssistantOrb } from './ApexAssistantOrb';
import {
  APEX_EMAIL,
  APEX_EMAIL_MAILTO,
  APEX_JOBS_PORTAL_URL,
  APEX_WHATSAPP_NUMBER,
  APEX_WHATSAPP_URL,
  QUICK_PROMPT_CHIPS,
  sendApexChatRequest,
  type AssistantActionButton,
  type ChatTurnMessage,
} from '../lib/apexAssistant';
import { buildEmailLinks, isMobileUserAgent } from '../lib/emailRedirect';

interface AiAssistantWidgetProps {
  language: Language;
  resolvedTheme?: ResolvedTheme;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectRecommendedService?: (serviceOption: string) => void;
}

const GPU_EASE = [0.22, 1, 0.36, 1] as const;

function createMsgId(prefix: 'u' | 'm'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Renders lightweight inline bold (**text**) and clickable WhatsApp/Phone/Email tokens safely in React.
 */
function renderInlineTokens(line: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|https:\/\/wa\.me\/96898707130|\+96898707130|info@apexenterprisehub\.com)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part === APEX_WHATSAPP_URL || part === APEX_WHATSAPP_NUMBER) {
      return (
        <a
          key={idx}
          href={APEX_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          dir="ltr"
          className="underline font-semibold text-[#E51E26] hover:text-[#c8181f] break-all inline-block"
        >
          {part}
        </a>
      );
    }
    if (part === APEX_EMAIL) {
      return (
        <a
          key={idx}
          href={APEX_EMAIL_MAILTO}
          dir="ltr"
          className="underline font-semibold text-[#E51E26] hover:text-[#c8181f] break-all inline-block"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedReplyText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);

  return (
    <div className="space-y-1.5 break-words">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={index} className="h-0.5" aria-hidden="true" />;
        }

        const bulletMatch = line.match(/^([-*•]|\d+\.)\s+(.+)$/);
        if (bulletMatch) {
          const marker = bulletMatch[1] === '-' || bulletMatch[1] === '*' ? '•' : bulletMatch[1];
          return (
            <div key={index} className="flex items-start gap-1.5 ps-0.5">
              <span className="text-[#E51E26] font-bold shrink-0 leading-relaxed" aria-hidden="true">
                {marker}
              </span>
              <span className="min-w-0 flex-1 leading-relaxed">
                {renderInlineTokens(bulletMatch[2])}
              </span>
            </div>
          );
        }

        return (
          <p key={index} className="leading-relaxed">
            {renderInlineTokens(line)}
          </p>
        );
      })}
    </div>
  );
}

const AiAssistantWidgetComponent: React.FC<AiAssistantWidgetProps> = ({
  language,
  resolvedTheme = 'light',
  isOpen,
  onOpenChange,
}) => {
  const [messages, setMessages] = useState<ChatTurnMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isLoadingRef = useRef(false);
  const messagesRef = useRef<ChatTurnMessage[]>([]);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  messagesRef.current = messages;

  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  // Auto-scroll smoothly when messages update
  useEffect(() => {
    if (!isOpen) return;
    const id = window.requestAnimationFrame(() => {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
    return () => window.cancelAnimationFrame(id);
  }, [messages, isLoading, isOpen]);

  // Focus input smoothly and listen for Escape key when open
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 150);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoadingRef.current) return;

      isLoadingRef.current = true;
      setIsLoading(true);

      const priorHistory = messagesRef.current;
      const userMessage: ChatTurnMessage = {
        id: createMsgId('u'),
        role: 'user',
        text: trimmed,
      };
      setMessages([...priorHistory, userMessage]);
      setInput('');

      const apiKey = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
      const result = await sendApexChatRequest({
        history: priorHistory,
        userText: trimmed,
        apiKey,
        uiLanguage: language,
      });

      const modelMessage: ChatTurnMessage = {
        id: createMsgId('m'),
        role: 'model',
        text: result.text,
        actions: result.actions,
      };
      setMessages((prev) => [...prev, modelMessage]);

      isLoadingRef.current = false;
      setIsLoading(false);
    },
    [language],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      void sendMessage(input);
    },
    [input, sendMessage],
  );

  const handleClearChat = useCallback(() => {
    if (isLoadingRef.current) return;
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  }, []);

  const renderActionButton = (action: AssistantActionButton) => {
    if (action.type === 'careers') {
      return (
        <a
          key={action.id}
          href={action.href || APEX_JOBS_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="assistant-action-careers"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E51E26] hover:bg-[#c8181f] text-white text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
        >
          <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="!text-white">{action.label}</span>
          <ArrowIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
        </a>
      );
    }

    if (action.type === 'whatsapp' && action.href) {
      return (
        <a
          key={action.id}
          href={action.href}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="assistant-action-whatsapp"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17191D] dark:bg-white/15 hover:bg-[#E51E26] text-white text-[11.5px] font-semibold transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="!text-white">{action.label}</span>
        </a>
      );
    }

    if (action.type === 'email' && action.href) {
      let resolvedHref = action.href;
      if (!isMobileUserAgent() && action.href.startsWith('mailto:')) {
        const parsed = new URL(action.href);
        resolvedHref = buildEmailLinks({
          to: parsed.pathname || APEX_EMAIL,
          subject: parsed.searchParams.get('subject') || 'Inquiry — Apex Enterprise Hub Oman',
          body: parsed.searchParams.get('body') || '',
        }).gmailHref;
      }
      return (
        <a
          key={action.id}
          href={resolvedHref}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="assistant-action-email"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F5F6] dark:bg-[#252830] border border-black/[0.1] dark:border-white/[0.14] text-[#17191D] dark:text-white hover:border-[#E51E26]/60 text-[11.5px] font-semibold transition-colors whitespace-nowrap"
        >
          <Mail className="w-3.5 h-3.5 text-[#E51E26] shrink-0" aria-hidden="true" />
          <span>{action.label}</span>
        </a>
      );
    }

    return null;
  };

  return (
    <>
      {/* Compact Bottom-Center Floating Launcher */}
      <AnimatePresence>
        {!isOpen && (
          <div className="fixed bottom-3.5 sm:bottom-5 inset-x-0 z-40 flex justify-center pointer-events-none px-4">
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.2, ease: GPU_EASE }}
              onClick={() => onOpenChange(true)}
              aria-label={language === 'ar' ? 'فتح مساعد أبيكس' : 'Open Apex Assistant'}
              data-theme-mode={resolvedTheme}
              data-testid="apex-assistant-launcher"
              className="pointer-events-auto group h-9 px-2.5 rounded-xl bg-white/95 dark:bg-[#17191D]/95 backdrop-blur-md text-[#17191D] dark:text-white border border-black/[0.12] dark:border-white/20 apex-lit-border flex items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E51E26]"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <ApexAssistantOrb size="xs" animated />
                <span className="text-[12px] font-semibold tracking-tight whitespace-nowrap">
                  {language === 'ar' ? 'مساعد أبيكس' : 'Apex Assistant'}
                </span>
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E51E26] group-hover:bg-[#c8181f] text-white text-[10px] font-semibold transition-colors shrink-0 whitespace-nowrap">
                <span className="!text-white">{language === 'ar' ? 'اسأل' : 'Ask'}</span>
                <ArrowIcon className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
            </motion.button>
          </div>
        )}
      </AnimatePresence>

      {/* Centered Chat-Only Modal with Dark Blurred Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={() => onOpenChange(false)}
            data-testid="apex-assistant-backdrop"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm will-change-[opacity]"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Apex Assistant • Oman"
              data-testid="apex-assistant-dialog"
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: GPU_EASE }}
              className="w-full max-w-[460px] h-[min(560px,84vh)] max-h-[84vh] bg-[#F8F8F9] dark:bg-[#17191D] border border-black/[0.12] dark:border-white/[0.18] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45)] rounded-2xl sm:rounded-3xl flex flex-col overflow-hidden will-change-transform"
            >
              {/* Clean Header */}
              <div className="bg-[#17191D] dark:bg-[#121418] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/[0.1]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ApexAssistantOrb size="sm" darkSurface animated={isLoading} />
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-bold !text-white truncate">
                      Apex Assistant • Oman
                    </h2>
                    <p className="text-[11px] !text-white/75 truncate">
                      {isLoading
                        ? language === 'ar'
                          ? 'جاري تجهيز الرد...'
                          : 'Preparing reply...'
                        : language === 'ar'
                          ? 'مستشار خدمات الأعمال والوظائف في عُمان'
                          : 'AI Business & Careers Consultant'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearChat}
                    disabled={isLoading}
                    aria-label={language === 'ar' ? 'مسح المحادثة' : 'Clear Chat'}
                    title={language === 'ar' ? 'مسح المحادثة' : 'Clear Chat'}
                    data-testid="assistant-clear-chat"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium !text-white/90 hover:!text-white rounded-lg hover:bg-white/15 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="!text-white">{language === 'ar' ? 'مسح' : 'Clear'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label={language === 'ar' ? 'إغلاق المساعد' : 'Close assistant'}
                    data-testid="assistant-close-btn"
                    className="p-1.5 !text-white/85 hover:!text-white rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Smooth Internal Scrolling Feed */}
              <div
                data-testid="assistant-message-feed"
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5 bg-[#F5F5F6] dark:bg-[#121418]"
              >
                {messages.length === 0 ? (
                  <div className="space-y-4 pt-2">
                    <div className="flex flex-col items-center text-center px-2">
                      <div className="mb-3">
                        <ApexAssistantOrb size="lg" animated />
                      </div>
                      <h3 className="font-display text-base font-bold text-[#17191D] dark:text-white mb-1.5">
                        {language === 'ar'
                          ? 'أهلاً بك في أبيكس إنتربرايز هب'
                          : 'Welcome to Apex Enterprise Hub'}
                      </h3>
                      <p className="text-[12.5px] text-[#5A606A] dark:text-white/70 leading-relaxed max-w-[330px]">
                        {language === 'ar'
                          ? 'اسألنا عن الخدمات الميدانية والرقمية في مسقط وبركاء وعُمان، أو اطلب عرض سعر أو التقديم للوظائف.'
                          : 'Ask about our Physical & Digital/AI services across Muscat, Barka & Oman, request a quote, or explore open jobs.'}
                      </p>
                    </div>

                    {/* 4 Quick-Prompt Chips */}
                    <div
                      className="grid grid-cols-2 gap-2.5 pt-1"
                      aria-label={language === 'ar' ? 'مقترحات سريعة' : 'Quick prompts'}
                    >
                      {QUICK_PROMPT_CHIPS.map((chip) => (
                        <button
                          key={chip.id}
                          type="button"
                          disabled={isLoading}
                          onClick={() => void sendMessage(chip.prompt[language])}
                          data-testid={`quick-chip-${chip.id}`}
                          className="text-start px-3.5 py-2.5 text-[12.5px] font-semibold text-[#17191D] dark:text-white bg-white dark:bg-[#1D2026] hover:bg-[#FFF5F5] dark:hover:bg-[#252932] border border-black/[0.08] dark:border-white/[0.14] hover:border-[#E51E26]/60 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {chip.label[language]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl text-[13px] ${
                          msg.role === 'user'
                            ? 'bg-[#E51E26] text-white rounded-ee-sm shadow-2xs'
                            : 'bg-white dark:bg-[#1D2026] border border-black/[0.08] dark:border-white/[0.14] text-[#17191D] dark:text-[#E5E7EB] rounded-ss-sm shadow-2xs space-y-2.5'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          <p className="leading-relaxed break-words whitespace-pre-wrap">
                            {msg.text}
                          </p>
                        ) : (
                          <>
                            <FormattedReplyText text={msg.text} />
                            {msg.actions && msg.actions.length > 0 && (
                              <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.1] flex flex-wrap items-center gap-1.5">
                                {msg.actions.map((action) => renderActionButton(action))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}

                {isLoading && (
                  <div className="flex items-start" aria-live="polite">
                    <div className="px-3.5 py-2.5 rounded-2xl rounded-ss-sm bg-white dark:bg-[#1D2026] border border-black/[0.08] dark:border-white/[0.14] inline-flex items-center gap-1.5">
                      <span className="sr-only">
                        {language === 'ar' ? 'جاري إعداد الرد' : 'Preparing reply'}
                      </span>
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          className="w-1.5 h-1.5 rounded-full bg-[#E51E26]"
                          animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.1, 0.85] }}
                          transition={{
                            duration: 0.9,
                            repeat: Infinity,
                            delay: dot * 0.16,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div ref={feedEndRef} />
              </div>

              {/* Clean Chat Input Box with Enter-to-Send */}
              <form
                onSubmit={handleSubmit}
                className="p-3 bg-white dark:bg-[#17191D] border-t border-black/[0.08] dark:border-white/[0.1] flex items-center gap-2 shrink-0"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={isLoading}
                  placeholder={
                    language === 'ar'
                      ? 'اسألني عن خدماتنا'
                      : 'Ask me about our services'
                  }
                  aria-label={language === 'ar' ? 'رسالة لمساعد أبيكس' : 'Message Apex Assistant'}
                  data-testid="assistant-input"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-[13px] rounded-xl border border-[#D4D6D9] dark:border-white/15 bg-[#F5F5F6] dark:bg-[#22252C] focus:bg-white dark:focus:bg-[#282B33] text-[#17191D] dark:text-white placeholder:text-[#777D86] dark:placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-[#E51E26] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label={language === 'ar' ? 'إرسال الرسالة' : 'Send message'}
                  data-testid="assistant-send-btn"
                  className="w-10 h-10 rounded-xl bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-45 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer active:scale-95"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export const AiAssistantWidget = React.memo(AiAssistantWidgetComponent);
