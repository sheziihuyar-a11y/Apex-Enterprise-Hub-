import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Globe,
  HelpCircle,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { Language } from '../types/cms';
import type { ResolvedTheme } from '../lib/theme';
import { ApexAssistantOrb } from './ApexAssistantOrb';
import type { VoiceCoreState } from './VoiceCore3DCanvas';
import { ALLOWED_SERVICE_CATEGORIES } from '../lib/validation';
import { apiUrl, parseJsonSafe, wsApiUrl } from '../lib/apiBase';
import { submitToAppsScript } from '../lib/appsScriptClient';
import { saveLocalInquiry } from '../lib/localFallbackStore';
import {
  ASSISTANT_FAQ_ITEMS,
  getContextualFollowUps,
  type AssistantFaqItem,
} from '../lib/assistantFaq';
import {
  TRANSLATION_TARGET_LANGUAGES,
  computeRmsLevel,
  downsampleTo16k,
  float32ToPcm16Base64,
  inferRecommendedServiceFromText,
  pcm16Base64ToFloat32,
  type VoiceMode,
} from '../lib/voiceUtils';

const LazyVoiceCore3DCanvas = lazy(() => import('./VoiceCore3DCanvas'));

interface AiAssistantWidgetProps {
  language: Language;
  resolvedTheme?: ResolvedTheme;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectRecommendedService: (serviceOption: string) => void;
}

type AssistantTab = 'text' | 'voice' | 'translate';

interface BookedDealSummary {
  id: string;
  fullName: string;
  phone: string;
  serviceCategory: string;
  dealSummary?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  badge?: string;
  recommendedService?: string;
  followUpSuggestions?: string[];
  bookingConfirmed?: BookedDealSummary;
  isStreaming?: boolean;
}

interface ChatMessageBubbleProps {
  msg: ChatMessage;
  language: Language;
  streamingText: boolean;
  onBookDeal: (serviceOption: string) => void;
  onSelectRecommendation: (serviceOption: string) => void;
  onSendFollowUp: (prompt: string) => void;
}

const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = React.memo(
  ({ msg, language, streamingText, onBookDeal, onSelectRecommendation, onSendFollowUp }) => {
    const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

    return (
      <div
        className={`flex flex-col ${
          msg.role === 'user' ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
            msg.role === 'user'
              ? 'bg-[#17191D] dark:bg-[#E51E26] text-white rounded-ee-sm shadow-sm'
              : 'bg-white dark:bg-[#1D2026] border border-black/[0.08] dark:border-white/[0.14] text-[#17191D] dark:text-[#E5E7EB] rounded-ss-sm shadow-2xs'
          }`}
        >
          {msg.badge && (
            <span className="inline-block mb-1 text-[10px] font-bold uppercase tracking-wider text-[#E51E26] dark:text-[#FF858B]">
              {msg.badge}
            </span>
          )}
          <p>
            {msg.text ||
              (msg.isStreaming ? (language === 'en' ? 'Typing...' : 'يكتب...') : '')}
          </p>

          {msg.role === 'model' && msg.bookingConfirmed && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {language === 'en' ? 'Deal Booked!' : 'تم تأكيد الحجز!'}
                </span>
              </div>
              <p className="text-[11.5px] text-[#17191D] dark:text-white/85">
                {msg.bookingConfirmed.fullName} · {msg.bookingConfirmed.phone}
              </p>
              <p className="text-[11px] text-[#5A606A] dark:text-white/65">
                {msg.bookingConfirmed.serviceCategory} · Ref #{msg.bookingConfirmed.id.slice(0, 6).toUpperCase()}
              </p>
            </div>
          )}

          {msg.role === 'model' && msg.recommendedService && !msg.bookingConfirmed && !msg.isStreaming && (
            <div className="mt-2.5 pt-2 border-t border-black/[0.06] dark:border-white/10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onBookDeal(msg.recommendedService || '')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E51E26] hover:bg-[#c8181f] text-white text-[11.5px] font-semibold transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-3 h-3" />
                <span>
                  {language === 'en' ? 'Book This Deal' : 'احجز هذا العرض'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectRecommendation(msg.recommendedService || '')}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5A606A] dark:text-white/75 hover:text-[#E51E26] transition-colors cursor-pointer"
              >
                <span>
                  {language === 'en'
                    ? `Full form (${msg.recommendedService})`
                    : `النموذج الكامل`}
                </span>
                <ArrowIcon className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {msg.role === 'model' &&
          !msg.isStreaming &&
          msg.followUpSuggestions &&
          msg.followUpSuggestions.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[92%]">
              {msg.followUpSuggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => onSendFollowUp(sug)}
                  disabled={streamingText}
                  className="px-3 py-1 text-xs font-medium text-[#292D33] dark:text-white/85 bg-white dark:bg-[#1D2026] hover:bg-[#FFF5F5] dark:hover:bg-[#262930] border border-black/[0.08] dark:border-white/[0.14] hover:border-[#E51E26]/50 rounded-xl transition-colors cursor-pointer active:scale-95"
                >
                  {sug}
                </button>
              ))}
            </div>
          )}
      </div>
    );
  },
);

const AiAssistantWidgetComponent: React.FC<AiAssistantWidgetProps> = ({
  language,
  resolvedTheme = 'light',
  isOpen,
  onOpenChange,
  onSelectRecommendedService,
}) => {
  const [activeTab, setActiveTab] = useState<AssistantTab>('text');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streamingText, setStreamingText] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [expanded, setExpanded] = useState(false);

  // Quick Q&A drawer and inline Customer Deal Booking state
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const [showBookingSheet, setShowBookingSheet] = useState(false);
  const [bookName, setBookName] = useState('');
  const [bookPhone, setBookPhone] = useState('');
  const [bookService, setBookService] = useState<string>(ALLOWED_SERVICE_CATEGORIES[0]);
  const [bookDetails, setBookDetails] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingFormError, setBookingFormError] = useState('');

  const voiceName = 'Zephyr';
  const [targetLang, setTargetLang] = useState<string>(language === 'ar' ? 'en' : 'ar');
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [coreState, setCoreState] = useState<VoiceCoreState>('idle');

  // Audio amplitude kept in ref so 60fps 3D reactivity triggers ZERO React re-renders
  const audioLevelRef = useRef<number>(0);
  const feedRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Live audio / WebSocket refs
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeOutputSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const activeVoiceModeRef = useRef<VoiceMode>('concierge');
  const speakingTimerRef = useRef<number>(0);

  const activeInputMsgIdRef = useRef<string | null>(null);
  const activeOutputMsgIdRef = useRef<string | null>(null);

  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  useEffect(() => {
    isMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    activeVoiceModeRef.current = activeTab === 'translate' ? 'translate' : 'concierge';
  }, [activeTab]);

  useEffect(() => {
    if (!feedRef.current) return;
    if (messages.length === 0 && showBookingSheet) {
      feedRef.current.scrollTop = 0;
    } else {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages.length, streamingText, voiceStatus, activeTab, showBookingSheet]);

  const clearAudioQueue = useCallback(() => {
    activeOutputSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore already stopped
      }
    });
    activeOutputSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const stopVoiceSession = useCallback(() => {
    window.clearTimeout(speakingTimerRef.current);

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    clearAudioQueue();

    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    activeInputMsgIdRef.current = null;
    activeOutputMsgIdRef.current = null;
    audioLevelRef.current = 0;
    setVoiceStatus('idle');
    setIsMicMuted(false);
    setCoreState('idle');
  }, [clearAudioQueue]);

  useEffect(() => {
    if (!isOpen) {
      stopVoiceSession();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange, stopVoiceSession]);

  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
  }, [stopVoiceSession]);

  const scheduleOutputAudioChunk = useCallback((base64Pcm: string) => {
    const outCtx = outputAudioCtxRef.current;
    if (!outCtx) return;

    const float32 = pcm16Base64ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    const rms = computeRmsLevel(float32);
    audioLevelRef.current = Math.max(rms, 0.22);
    setCoreState((prev) => {
      const target = activeVoiceModeRef.current === 'translate' ? 'translating' : 'speaking';
      return prev === target ? prev : target;
    });
    window.clearTimeout(speakingTimerRef.current);

    const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now + 0.01, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeOutputSourcesRef.current.add(source);
    source.onended = () => {
      activeOutputSourcesRef.current.delete(source);
      if (activeOutputSourcesRef.current.size === 0) {
        setCoreState(activeVoiceModeRef.current === 'translate' ? 'translating' : 'listening');
        audioLevelRef.current = 0.06;
      }
    };

    source.start(startAt);
  }, []);

  const appendLiveTranscript = useCallback(
    (role: 'user' | 'model', deltaText: string, modeUsed: VoiceMode) => {
      const clean = deltaText;
      if (!clean) return;

      if (role === 'user') {
        activeOutputMsgIdRef.current = null;
        const targetId = activeInputMsgIdRef.current;
        if (targetId) {
          setMessages((prev) =>
            prev.map((m) => (m.id === targetId ? { ...m, text: `${m.text}${clean}` } : m)),
          );
        } else {
          const id = `lv-u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          activeInputMsgIdRef.current = id;
          setMessages((prev) => [
            ...prev,
            {
              id,
              role: 'user',
              text: clean.trimStart(),
              badge:
                modeUsed === 'translate'
                  ? language === 'ar'
                    ? 'كلامك'
                    : 'You'
                  : undefined,
            },
          ]);
        }
      } else {
        activeInputMsgIdRef.current = null;
        const targetId = activeOutputMsgIdRef.current;
        if (targetId) {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== targetId) return m;
              const updatedText = `${m.text}${clean}`;
              return {
                ...m,
                text: updatedText,
                recommendedService:
                  modeUsed === 'concierge'
                    ? inferRecommendedServiceFromText(updatedText)
                    : '',
              };
            }),
          );
        } else {
          const id = `lv-m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          activeOutputMsgIdRef.current = id;
          setMessages((prev) => [
            ...prev,
            {
              id,
              role: 'model',
              text: clean.trimStart(),
              badge:
                modeUsed === 'translate'
                  ? language === 'ar'
                    ? 'الترجمة'
                    : 'Translated'
                  : language === 'ar'
                    ? 'أبيكس'
                    : 'Apex',
              recommendedService:
                modeUsed === 'concierge' ? inferRecommendedServiceFromText(clean) : '',
            },
          ]);
        }
      }
    },
    [language],
  );

  const startVoiceSession = useCallback(
    async (overrideTab?: 'voice' | 'translate') => {
      const modeToUse: VoiceMode =
        (overrideTab || activeTab) === 'translate' ? 'translate' : 'concierge';

      if (voiceStatus !== 'idle') {
        stopVoiceSession();
        return;
      }

      setErrorMsg('');
      setVoiceStatus('connecting');
      setCoreState('connecting');

      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg(
          language === 'ar'
            ? 'الميكروفون غير متاح في هذا المتصفح. يمكنك الكتابة هنا بسهولة.'
            : 'Microphone is not available here. You can type your message anytime.',
        );
        setVoiceStatus('idle');
        setCoreState('idle');
        return;
      }

      let micStream: MediaStream;
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
      } catch {
        setErrorMsg(
          language === 'ar'
            ? 'يرجى السماح بالميكروفون للتحدث، أو استخدم الكتابة.'
            : 'Please allow microphone access to talk, or type below.',
        );
        setVoiceStatus('idle');
        setCoreState('idle');
        return;
      }

      try {
        mediaStreamRef.current = micStream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        await inputCtx.resume().catch(() => {});
        await outputCtx.resume().catch(() => {});
        inputAudioCtxRef.current = inputCtx;
        outputAudioCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        const qs = new URLSearchParams({
          mode: modeToUse,
          lang: language,
          targetLang,
          voice: modeToUse === 'translate' && voiceName === 'Zephyr' ? 'mirror' : voiceName,
        });
        const ws = new WebSocket(wsApiUrl(`/api/live-voice?${qs.toString()}`));
        wsRef.current = ws;

        const source = inputCtx.createMediaStreamSource(micStream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        sourceNodeRef.current = source;
        processorRef.current = processor;

        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (event) => {
          if (isMutedRef.current) return;
          const activeWs = wsRef.current;
          if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;

          const rawChannel = event.inputBuffer.getChannelData(0);
          const resampled = downsampleTo16k(rawChannel, inputCtx.sampleRate);
          const rms = computeRmsLevel(resampled);

          if (activeOutputSourcesRef.current.size === 0) {
            audioLevelRef.current = rms;
          }

          const base64Audio = float32ToPcm16Base64(resampled);
          activeWs.send(JSON.stringify({ type: 'audio', audio: base64Audio }));
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === 'ready') {
              setVoiceStatus('live');
              setCoreState(modeToUse === 'translate' ? 'translating' : 'listening');
            } else if (msg.type === 'audio' && msg.data) {
              scheduleOutputAudioChunk(msg.data);
            } else if (msg.type === 'inputTranscript' && msg.text) {
              appendLiveTranscript('user', msg.text, modeToUse);
            } else if (msg.type === 'outputTranscript' && msg.text) {
              appendLiveTranscript('model', msg.text, modeToUse);
            } else if (msg.type === 'interrupted') {
              clearAudioQueue();
              activeOutputMsgIdRef.current = null;
              setCoreState(modeToUse === 'translate' ? 'translating' : 'listening');
            } else if (msg.type === 'turnComplete') {
              activeInputMsgIdRef.current = null;
              activeOutputMsgIdRef.current = null;
            } else if (msg.type === 'error') {
              setErrorMsg(
                msg.message ||
                  (language === 'ar'
                    ? 'تعذر الاتصال بالصوت حالياً.'
                    : 'Could not start voice chat right now.'),
              );
              stopVoiceSession();
            } else if (msg.type === 'closed') {
              stopVoiceSession();
            }
          } catch {
            // Ignore invalid JSON
          }
        };

        ws.onerror = () => {
          setErrorMsg(
            language === 'ar'
              ? 'تعذر بدء الصوت الآن. يرجى المحاولة مرة أخرى.'
              : 'Could not connect voice right now. Please try again.',
          );
          stopVoiceSession();
        };

        ws.onclose = () => {
          if (wsRef.current === ws) {
            stopVoiceSession();
          }
        };
      } catch {
        setErrorMsg(
          language === 'ar'
            ? 'تعذر تهيئة الصوت.'
            : 'Unable to start audio right now.',
        );
        stopVoiceSession();
      }
    },
    [
      activeTab,
      appendLiveTranscript,
      clearAudioQueue,
      language,
      scheduleOutputAudioChunk,
      stopVoiceSession,
      targetLang,
      voiceName,
      voiceStatus,
    ],
  );

  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || streamingText) return;

      setErrorMsg('');

      if (
        activeTab === 'voice' &&
        voiceStatus === 'live' &&
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN
      ) {
        activeInputMsgIdRef.current = null;
        activeOutputMsgIdRef.current = null;
        setMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: 'user', text: trimmed },
        ]);
        setInput('');
        wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
        return;
      }

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };

      const historyPayload = messagesRef.current.slice(-8).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const modelMsgId = `m-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: modelMsgId, role: 'model', text: '', isStreaming: true },
      ]);
      setInput('');
      setStreamingText(true);
      setCoreState('speaking');
      audioLevelRef.current = 0.28;

      let rafPending = false;
      let latestBufferedText = '';

      const flushStreamText = () => {
        rafPending = false;
        const snapshot = latestBufferedText;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === modelMsgId
              ? { ...m, text: snapshot, isStreaming: true }
              : m,
          ),
        );
      };

      try {
        const res = await fetch(apiUrl('/api/ai-assistant/stream'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            language,
          }),
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || contentType.includes('text/html')) {
          const errBody = (await parseJsonSafe<{ error?: string }>(res)) || {};
          setMessages((prev) => prev.filter((m) => m.id !== modelMsgId));
          setErrorMsg(
            errBody.error ||
              (language === 'ar'
                ? 'تعذر الرد حالياً. يرجى المحاولة مرة أخرى.'
                : 'Unable to reach Apex Assistant right now. Please try again.'),
          );
          return;
        }

        const reader = res.body?.getReader();
        if (!reader) {
          setMessages((prev) => prev.filter((m) => m.id !== modelMsgId));
          setErrorMsg(language === 'ar' ? 'تعذر قراءة الرد.' : 'Unable to read response.');
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const cleanLine = line.trim();
            if (!cleanLine.startsWith('data:')) continue;
            const jsonPart = cleanLine.slice(5).trim();
            if (!jsonPart) continue;

            try {
              const evt = JSON.parse(jsonPart) as {
                delta?: string;
                done?: boolean;
                recommendedService?: string;
                followUpSuggestions?: string[];
                bookingConfirmed?: BookedDealSummary;
                error?: string;
              };

              if (evt.error) {
                setErrorMsg(evt.error);
                setMessages((prev) => prev.filter((m) => m.id !== modelMsgId || m.text.length > 0));
                break;
              }

              if (evt.delta) {
                latestBufferedText += evt.delta;
                if (!rafPending) {
                  rafPending = true;
                  window.requestAnimationFrame(flushStreamText);
                }
              }

              if (evt.done) {
                const finalCopy = latestBufferedText;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === modelMsgId
                      ? {
                          ...m,
                          text: finalCopy,
                          isStreaming: false,
                          recommendedService: evt.recommendedService || '',
                          followUpSuggestions: Array.isArray(evt.followUpSuggestions)
                            ? evt.followUpSuggestions
                            : [],
                          bookingConfirmed: evt.bookingConfirmed,
                        }
                      : m,
                  ),
                );
              }
            } catch {
              // Skip malformed SSE line
            }
          }
        }

        setMessages((prev) =>
          prev.map((m) => (m.id === modelMsgId ? { ...m, isStreaming: false } : m)),
        );
      } catch {
        setMessages((prev) => prev.filter((m) => m.id !== modelMsgId || m.text.length > 0));
        setErrorMsg(
          language === 'ar'
            ? 'حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.'
            : 'Network error. Please try again.',
        );
      } finally {
        setStreamingText(false);
        if (voiceStatus === 'idle') {
          setCoreState('idle');
          audioLevelRef.current = 0;
        }
      }
    },
    [activeTab, language, streamingText, voiceStatus],
  );

  const handleTabSwitch = useCallback(
    (nextTab: AssistantTab) => {
      if (nextTab === activeTab) return;
      if (voiceStatus !== 'idle') {
        stopVoiceSession();
      }
      setErrorMsg('');
      setActiveTab(nextTab);
      if (nextTab === 'text') {
        window.setTimeout(() => inputRef.current?.focus(), 80);
      }
    },
    [activeTab, stopVoiceSession, voiceStatus],
  );

  const handleQuickMicFromText = useCallback(() => {
    setErrorMsg('');
    setActiveTab('voice');
    startVoiceSession('voice');
  }, [startVoiceSession]);

  const handleSelectRecommendation = useCallback(
    (serviceOption: string) => {
      onSelectRecommendedService(serviceOption);
      onOpenChange(false);
    },
    [onOpenChange, onSelectRecommendedService],
  );

  const openQuickBookDeal = useCallback(
    (serviceOption?: string) => {
      if (serviceOption && ALLOWED_SERVICE_CATEGORIES.includes(serviceOption as (typeof ALLOWED_SERVICE_CATEGORIES)[number])) {
        setBookService(serviceOption);
      }
      setBookingFormError('');
      setActiveTab('text');
      setShowBookingSheet(true);
    },
    [],
  );

  const handleFaqSelect = useCallback(
    (item: AssistantFaqItem) => {
      const qId = `faq-u-${Date.now()}`;
      const aId = `faq-m-${Date.now() + 1}`;
      setMessages((prev) => [
        ...prev,
        { id: qId, role: 'user', text: item.question[language] },
        {
          id: aId,
          role: 'model',
          text: item.answer[language],
          recommendedService:
            item.serviceCategory === 'Other' ? '' : item.serviceCategory,
          followUpSuggestions: getContextualFollowUps(item.serviceCategory, language),
        },
      ]);
      setShowAllFaqs(false);
    },
    [language],
  );

  const handleFollowUpAction = useCallback(
    (prompt: string) => {
      const lower = prompt.toLowerCase();
      if (
        lower.includes('book') ||
        lower.includes('deal') ||
        lower.includes('احجز') ||
        lower.includes('عرض')
      ) {
        const inferred = inferRecommendedServiceFromText(prompt);
        openQuickBookDeal(inferred || undefined);
        return;
      }
      sendMessage(prompt);
    },
    [openQuickBookDeal, sendMessage],
  );

  const handleBookingSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (bookingSubmitting) return;
      setBookingFormError('');
      setBookingSubmitting(true);

      const saveStaticBooking = async (): Promise<BookedDealSummary | null> => {
        if (bookName.trim().length < 2 || bookPhone.trim().length < 6) {
          setBookingFormError(
            language === 'ar'
              ? 'يرجى التحقق من البيانات المدخلة.'
              : 'Please check your name, phone, and details.',
          );
          return null;
        }
        const saved = saveLocalInquiry({
          fullName: bookName.trim(),
          email: 'Booked via Assistant',
          phone: bookPhone.trim(),
          serviceCategory: bookService,
          preferredContactMethod: 'WhatsApp',
          projectDetails: `[Booked via Apex Assistant] ${bookDetails.trim() || 'Service request'}`,
        });
        await submitToAppsScript({
          action: 'inquiry',
          id: saved.id,
          submittedAt: saved.createdAt,
          source: 'ai_quick_book',
          fullName: saved.fullName,
          email: saved.email,
          phone: saved.phone,
          serviceCategory: saved.serviceCategory,
          preferredContactMethod: saved.preferredContactMethod,
          projectDetails: saved.projectDetails,
        });
        return {
          id: saved.id,
          fullName: saved.fullName,
          phone: saved.phone,
          serviceCategory: saved.serviceCategory,
          dealSummary: bookDetails.trim(),
        };
      };

      try {
        const res = await fetch(apiUrl('/api/bookings'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: bookName,
            phone: bookPhone,
            serviceCategory: bookService,
            preferredContactMethod: 'WhatsApp',
            dealSummary: bookDetails,
          }),
        });
        const parsed = await parseJsonSafe<{
          id?: string;
          fullName?: string;
          phone?: string;
          serviceCategory?: string;
          dealSummary?: string;
          error?: string;
        }>(res);

        let booked: BookedDealSummary | null = null;
        if (!parsed) {
          booked = await saveStaticBooking();
          if (!booked) return;
        } else {
          const data = parsed;
          if (!res.ok || !data.id) {
            setBookingFormError(
              data.error ||
                (language === 'ar'
                  ? 'يرجى التحقق من البيانات المدخلة.'
                  : 'Please check your name, phone, and details.'),
            );
            return;
          }
          booked = {
            id: data.id,
            fullName: data.fullName || bookName.trim(),
            phone: data.phone || bookPhone.trim(),
            serviceCategory: data.serviceCategory || bookService,
            dealSummary: data.dealSummary || bookDetails.trim(),
          };
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `bk-u-${Date.now()}`,
            role: 'user',
            text:
              language === 'ar'
                ? `حجز عرض: ${booked.serviceCategory} — ${booked.dealSummary || ''}`
                : `Book deal: ${booked.serviceCategory} — ${booked.dealSummary || ''}`,
          },
          {
            id: `bk-m-${Date.now() + 1}`,
            role: 'model',
            text:
              language === 'ar'
                ? `يسعدنا خدمتك يا ${booked.fullName}! تم تسجيل طلبك وحجز العرض بنجاح، وسيتواصل معك فريقنا قريباً على الرقم ${booked.phone}.`
                : `Got it, ${booked.fullName}! You’re all booked—our Apex team in Oman will message you shortly on ${booked.phone} to finalize your deal.`,
            bookingConfirmed: booked,
          },
        ]);

        setBookName('');
        setBookPhone('');
        setBookDetails('');
        setShowBookingSheet(false);
      } catch {
        const booked = await saveStaticBooking();
        if (booked) {
          setMessages((prev) => [
            ...prev,
            {
              id: `bk-u-${Date.now()}`,
              role: 'user',
              text:
                language === 'ar'
                  ? `حجز عرض: ${booked.serviceCategory} — ${booked.dealSummary || ''}`
                  : `Book deal: ${booked.serviceCategory} — ${booked.dealSummary || ''}`,
            },
            {
              id: `bk-m-${Date.now() + 1}`,
              role: 'model',
              text:
                language === 'ar'
                  ? `يسعدنا خدمتك يا ${booked.fullName}! تم حفظ طلبك محلياً في هذا المتصفح.`
                  : `Got it, ${booked.fullName}! Saved in this browser—our team can also receive it via WhatsApp or Gmail.`,
              bookingConfirmed: booked,
            },
          ]);
          setBookName('');
          setBookPhone('');
          setBookDetails('');
          setShowBookingSheet(false);
        }
      } finally {
        setBookingSubmitting(false);
      }
    },
    [bookDetails, bookName, bookPhone, bookService, bookingSubmitting, language],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const statusText =
    voiceStatus === 'connecting'
      ? language === 'ar'
        ? 'جاري التوصيل...'
        : 'Connecting...'
      : voiceStatus === 'live'
        ? activeTab === 'translate'
          ? language === 'ar'
            ? 'الترجمة الفورية نشطة'
            : 'Translating live'
          : language === 'ar'
            ? 'أستمع إليك — تفضل'
            : 'Listening — go ahead'
        : language === 'ar'
          ? 'جاهز للمساعدة'
          : 'Ready to help';

  return (
    <>
      {/* Short Compact Liquid Glass Bar Dock */}
      <AnimatePresence>
        {!isOpen && (
          <div className="fixed bottom-3 sm:bottom-5 inset-x-0 z-40 flex justify-center pointer-events-none px-3 sm:px-6">
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              onClick={() => onOpenChange(true)}
              aria-label={language === 'en' ? 'Open Apex Assistant' : 'فتح مساعد أبيكس'}
              data-theme-mode={resolvedTheme}
              data-testid="apex-assistant-launcher"
              className="pointer-events-auto relative group w-auto max-w-[92vw] h-11 px-2.5 sm:px-3 rounded-2xl bg-white/88 dark:bg-[#17191D]/92 backdrop-blur-2xl saturate-150 text-[#17191D] dark:text-white border border-black/[0.12] dark:border-white/20 apex-lit-border flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E51E26]"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ApexAssistantOrb size="sm" animated />
                <span className="text-[13px] font-bold tracking-tight whitespace-nowrap">
                  {language === 'en' ? 'Apex Assistant' : 'مساعد أبيكس'}
                </span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E51E26] group-hover:bg-[#c8181f] text-white text-[11px] font-semibold shadow-[0_8px_18px_-6px_rgba(229,30,38,0.6)] transition-colors shrink-0 whitespace-nowrap">
                <span>{language === 'en' ? 'Ask' : 'اسأل'}</span>
                <ArrowIcon className="w-3 h-3" aria-hidden="true" />
              </span>
            </motion.button>
          </div>
        )}
      </AnimatePresence>

      {/* Clean, Friendly & Simple Assistant Panel */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed bottom-4 sm:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
            <motion.aside
              role="dialog"
              aria-modal="false"
              aria-label={language === 'en' ? 'Apex Assistant' : 'مساعد أبيكس'}
              data-testid="apex-assistant-dialog"
              initial={{ opacity: 0, y: 22, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className={`pointer-events-auto bg-[#F8F8F9] dark:bg-[#17191D] border border-black/[0.12] dark:border-white/20 apex-lit-border rounded-2xl sm:rounded-[24px] flex flex-col overflow-hidden transition-[width,height] duration-200 ${
                expanded
                  ? 'w-full sm:w-[460px] h-[640px] max-h-[88vh]'
                  : 'w-full sm:w-[390px] h-[560px] max-h-[85vh]'
              }`}
            >
              {/* Friendly Dark Header with Apex Orb */}
              <div className="bg-[#17191D] dark:bg-[#121418] text-white px-3.5 py-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0 border-b border-white/[0.1]">
                <div className="min-w-0" aria-hidden="true" />

                <div className="flex flex-col items-center text-center min-w-0">
                  <div className="inline-flex items-center gap-2">
                    <ApexAssistantOrb
                      size="sm"
                      darkSurface
                      animated={voiceStatus === 'live' || streamingText}
                    />
                    <h2 className="font-display text-sm font-bold text-white whitespace-nowrap">
                      {language === 'en' ? 'Apex Assistant' : 'مساعد أبيكس'}
                    </h2>
                  </div>
                  <p className="text-[10.5px] text-white/75 truncate max-w-[180px]">
                    {statusText}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-0.5 shrink-0">
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMessages([]);
                        setErrorMsg('');
                        activeInputMsgIdRef.current = null;
                        activeOutputMsgIdRef.current = null;
                      }}
                      aria-label={language === 'en' ? 'Clear chat' : 'محادثة جديدة'}
                      title={language === 'en' ? 'New chat' : 'محادثة جديدة'}
                      className="p-1.5 text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    aria-label={
                      expanded
                        ? language === 'en'
                          ? 'Compact size'
                          : 'تصغير النافذة'
                        : language === 'en'
                          ? 'Expand size'
                          : 'توسيع النافذة'
                    }
                    className="hidden sm:inline-flex p-1.5 text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer active:scale-95"
                  >
                    {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label={language === 'en' ? 'Close assistant' : 'إغلاق المساعد'}
                    className="p-1.5 text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer active:scale-95"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Clean Mode Tabs */}
              <div className="px-3.5 py-2 bg-[#F5F5F6] dark:bg-[#121418] border-b border-black/[0.08] dark:border-white/[0.1] shrink-0">
                <div
                  role="tablist"
                  aria-label={language === 'en' ? 'Assistant mode' : 'وضع المساعد'}
                  className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#E7E8EA] dark:bg-[#22252C]"
                >
                  {(
                    [
                      { key: 'text', icon: MessageSquare, en: 'Chat', ar: 'محادثة' },
                      { key: 'voice', icon: Mic, en: 'Voice', ar: 'صوت' },
                      { key: 'translate', icon: Globe, en: 'Translate', ar: 'ترجمة' },
                    ] as const
                  ).map((tab) => {
                    const TabIcon = tab.icon;
                    const selected = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => handleTabSwitch(tab.key)}
                        className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer active:scale-95 ${
                          selected
                            ? 'bg-[#E51E26] text-white shadow-[0_6px_16px_-4px_rgba(229,30,38,0.5)]'
                            : 'text-[#374151] dark:text-white/75 hover:text-[#E51E26] dark:hover:text-[#E51E26]'
                        }`}
                      >
                        <TabIcon
                          className={`w-3.5 h-3.5 ${
                            selected ? 'text-white' : 'text-[#E51E26]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{tab[language]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Animated 3D Apex Logo Stage & Simple Controls for Voice / Translate */}
              {(activeTab === 'voice' || activeTab === 'translate') && (
                <div className="bg-[#121418] border-b border-white/[0.12] shrink-0">
                  <div className="relative h-40 sm:h-44 bg-[#0B0D11] apex-photo-lit">
                    <Suspense
                      fallback={
                        <div className="w-full h-full flex items-center justify-center">
                          <ApexAssistantOrb size="lg" darkSurface animated />
                        </div>
                      }
                    >
                      <LazyVoiceCore3DCanvas
                        state={coreState}
                        audioLevelRef={audioLevelRef}
                      />
                    </Suspense>
                  </div>

                  {/* Single Friendly Action Row */}
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-[#17191D]">
                    {activeTab === 'translate' ? (
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <label
                          htmlFor="apex-translate-lang"
                          className="text-[11px] font-medium text-white/70 whitespace-nowrap"
                        >
                          {language === 'en' ? 'To:' : 'إلى:'}
                        </label>
                        <select
                          id="apex-translate-lang"
                          value={targetLang}
                          disabled={voiceStatus !== 'idle'}
                          onChange={(e) => setTargetLang(e.target.value)}
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-xl bg-[#22252C] border border-white/15 text-white disabled:opacity-60 focus:outline-none focus:border-[#E51E26]"
                        >
                          {TRANSLATION_TARGET_LANGUAGES.map((l) => (
                            <option key={l.code} value={l.code}>
                              {language === 'ar' ? l.labelAr : l.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-xs font-medium text-white/85 truncate">
                          {voiceStatus === 'live'
                            ? language === 'en'
                              ? 'Speak naturally — I’m listening'
                              : 'تحدث بطبيعية، أنا أستمع'
                            : voiceStatus === 'connecting'
                              ? language === 'en'
                                ? 'Starting voice...'
                                : 'جاري تشغيل الصوت...'
                              : language === 'en'
                                ? 'Voice ready'
                                : 'جاهز للتحدث بالصوت'}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0">
                      {voiceStatus === 'live' && (
                        <button
                          type="button"
                          onClick={() => setIsMicMuted((m) => !m)}
                          aria-label={
                            isMicMuted
                              ? language === 'en'
                                ? 'Unmute microphone'
                                : 'تشغيل الميكروفون'
                              : language === 'en'
                                ? 'Mute microphone'
                                : 'كتم الميكروفون'
                          }
                          className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer active:scale-95 ${
                            isMicMuted
                              ? 'bg-[#E51E26]/20 border-[#E51E26] text-[#FF858B]'
                              : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                          }`}
                        >
                          {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                      )}

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() =>
                          startVoiceSession(activeTab === 'translate' ? 'translate' : 'voice')
                        }
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-sm whitespace-nowrap ${
                          voiceStatus === 'idle'
                            ? 'bg-[#E51E26] hover:bg-[#c8181f] text-white'
                            : 'bg-white text-[#17191D] hover:bg-[#F1F3F5]'
                        }`}
                      >
                        {voiceStatus === 'idle' ? (
                          <>
                            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {activeTab === 'translate'
                                ? language === 'en'
                                  ? 'Translate'
                                  : 'ابدأ الترجمة'
                                : language === 'en'
                                  ? 'Tap to Talk'
                                  : 'تحدث الآن'}
                            </span>
                          </>
                        ) : (
                          <>
                            <PhoneOff className="w-3.5 h-3.5 text-[#E51E26]" aria-hidden="true" />
                            <span>
                              {voiceStatus === 'connecting'
                                ? language === 'en'
                                  ? 'Cancel'
                                  : 'إلغاء'
                                : language === 'en'
                                  ? 'Stop'
                                  : 'إنهاء'}
                            </span>
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              )}

              {/* Friendly Conversation Feed */}
              <div
                ref={feedRef}
                className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F5F6] dark:bg-[#121418]"
              >
                {messages.length === 0 ? (
                  <div className="space-y-3.5">
                    <div
                      className={`flex flex-col items-center text-center px-2 ${
                        activeTab === 'text' ? 'pt-2 pb-1' : 'pt-4 pb-2'
                      }`}
                    >
                      {activeTab === 'text' && (
                        <div className="mb-2.5">
                          <ApexAssistantOrb size="lg" animated />
                        </div>
                      )}
                      <h3 className="font-display text-base font-bold text-[#17191D] dark:text-white mb-1">
                        {activeTab === 'translate'
                          ? language === 'en'
                            ? 'Live Translator'
                            : 'المترجم الفوري'
                          : activeTab === 'voice'
                            ? language === 'en'
                              ? 'Voice Chat'
                              : 'المحادثة الصوتية'
                            : language === 'en'
                              ? 'Hi! I’m Noor from Apex.'
                              : 'أهلاً بك! أنا نور من أبيكس.'}
                      </h3>
                      <p className="text-[12.5px] text-[#5A606A] dark:text-white/70 leading-relaxed max-w-[290px]">
                        {activeTab === 'translate'
                          ? language === 'en'
                            ? 'Pick a language above and tap Translate to speak.'
                            : 'اختر اللغة أعلاه واضغط ابدأ الترجمة للتحدث.'
                          : activeTab === 'voice'
                            ? language === 'en'
                              ? 'Tap above to talk with our Apex voice assistant.'
                              : 'اضغط أعلاه للتحدث مباشرة مع مساعد أبيكس.'
                            : language === 'en'
                              ? 'Chat naturally like texting a coordinator—ask Q&As or book a customer deal right here.'
                              : 'تحدث معنا بطبيعية—اسأل عن خدماتنا أو احجز عرضاً مباشرة هنا.'}
                      </p>
                    </div>

                    {activeTab === 'text' && !showBookingSheet && (
                      <div className="space-y-2 pt-0.5">
                        {/* Primary Deal Booking Trigger */}
                        <button
                          type="button"
                          onClick={() => openQuickBookDeal()}
                          data-testid="assistant-book-deal-btn"
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-[13px] font-semibold bg-[#E51E26] hover:bg-[#c8181f] text-white rounded-2xl shadow-sm transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <CalendarCheck className="w-4 h-4 shrink-0" />
                            <span>
                              {language === 'en'
                                ? 'Book a Customer Deal / Quote'
                                : 'احجز خدمة أو عرض عملاء الآن'}
                            </span>
                          </span>
                          <ArrowIcon className="w-3.5 h-3.5 shrink-0" />
                        </button>

                        {/* Curated Customer Q&As */}
                        <div className="pt-1 space-y-1.5">
                          <div className="flex items-center justify-between px-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#5A606A] dark:text-white/60">
                              <HelpCircle className="w-3 h-3 text-[#E51E26]" />
                              <span>{language === 'en' ? 'Quick Q&A' : 'أسئلة وأجوبة'}</span>
                            </span>
                            {ASSISTANT_FAQ_ITEMS.length > 3 && (
                              <button
                                type="button"
                                onClick={() => setShowAllFaqs((v) => !v)}
                                className="text-[11px] font-semibold text-[#E51E26] hover:underline cursor-pointer"
                              >
                                {showAllFaqs
                                  ? language === 'en'
                                    ? 'Show fewer'
                                    : 'عرض أقل'
                                  : language === 'en'
                                    ? `See all ${ASSISTANT_FAQ_ITEMS.length}`
                                    : `عرض الكل (${ASSISTANT_FAQ_ITEMS.length})`}
                              </button>
                            )}
                          </div>

                          {(showAllFaqs ? ASSISTANT_FAQ_ITEMS : ASSISTANT_FAQ_ITEMS.slice(0, 3)).map(
                            (faq) => (
                              <button
                                key={faq.id}
                                type="button"
                                onClick={() => handleFaqSelect(faq)}
                                className="w-full text-start px-3.5 py-2.5 text-[12.5px] font-medium text-[#17191D] dark:text-white bg-white dark:bg-[#1D2026] hover:bg-[#FFF5F5] dark:hover:bg-[#262930] border border-black/[0.09] dark:border-white/[0.15] hover:border-[#E51E26]/60 rounded-2xl transition-colors cursor-pointer"
                              >
                                {faq.question[language]}
                              </button>
                            ),
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  messages.map((msg) => (
                    <ChatMessageBubble
                      key={msg.id}
                      msg={msg}
                      language={language}
                      streamingText={streamingText}
                      onBookDeal={openQuickBookDeal}
                      onSelectRecommendation={handleSelectRecommendation}
                      onSendFollowUp={handleFollowUpAction}
                    />
                  ))
                )}

                {showBookingSheet && activeTab === 'text' && (
                  <form
                    onSubmit={handleBookingSubmit}
                    data-testid="assistant-booking-form"
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#1D2026] border border-[#E51E26]/40 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17191D] dark:text-white">
                        <CalendarCheck className="w-3.5 h-3.5 text-[#E51E26]" />
                        <span>
                          {language === 'en' ? 'Quick Deal Booking' : 'حجز سريع للعملاء'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowBookingSheet(false)}
                        aria-label={language === 'en' ? 'Close booking form' : 'إغلاق نموذج الحجز'}
                        className="p-1 text-[#5A606A] dark:text-white/60 hover:text-[#E51E26] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={bookName}
                        onChange={(e) => setBookName(e.target.value)}
                        placeholder={language === 'en' ? 'Your name *' : 'الاسم *'}
                        className="px-2.5 py-2 text-xs rounded-xl bg-[#F5F5F6] dark:bg-[#252830] border border-black/[0.09] dark:border-white/15 text-[#17191D] dark:text-white focus:outline-none focus:border-[#E51E26]"
                      />
                      <input
                        type="tel"
                        required
                        value={bookPhone}
                        onChange={(e) => setBookPhone(e.target.value)}
                        placeholder={language === 'en' ? 'Phone / WhatsApp *' : 'الهاتف / واتساب *'}
                        className="px-2.5 py-2 text-xs rounded-xl bg-[#F5F5F6] dark:bg-[#252830] border border-black/[0.09] dark:border-white/15 text-[#17191D] dark:text-white focus:outline-none focus:border-[#E51E26]"
                      />
                    </div>

                    <select
                      aria-label={language === 'en' ? 'Service' : 'الخدمة'}
                      value={bookService}
                      onChange={(e) => setBookService(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs rounded-xl bg-[#F5F5F6] dark:bg-[#252830] border border-black/[0.09] dark:border-white/15 text-[#17191D] dark:text-white focus:outline-none focus:border-[#E51E26]"
                    >
                      {ALLOWED_SERVICE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      required
                      value={bookDetails}
                      onChange={(e) => setBookDetails(e.target.value)}
                      placeholder={
                        language === 'en'
                          ? 'What do you need & preferred day? *'
                          : 'تفاصيل العرض والوقت المناسب *'
                      }
                      className="w-full px-2.5 py-2 text-xs rounded-xl bg-[#F5F5F6] dark:bg-[#252830] border border-black/[0.09] dark:border-white/15 text-[#17191D] dark:text-white focus:outline-none focus:border-[#E51E26]"
                    />

                    {bookingFormError && (
                      <p className="text-[11px] text-[#E51E26]">{bookingFormError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={bookingSubmitting}
                      className="w-full py-2 rounded-xl bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {bookingSubmitting
                        ? language === 'en'
                          ? 'Confirming...'
                          : 'جاري التأكيد...'
                        : language === 'en'
                          ? 'Confirm Deal Booking'
                          : 'تأكيد الحجز الآن'}
                    </button>
                  </form>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/30 text-xs text-[#991B1B] dark:text-red-200"
                  >
                    {errorMsg}
                  </div>
                )}
              </div>

              {/* Clean Single-Purpose Input Bar (Chat mode) */}
              {activeTab === 'text' && (
                <form
                  onSubmit={handleSubmit}
                  className="p-3 bg-white dark:bg-[#17191D] border-t border-black/[0.08] dark:border-white/[0.1] flex items-center gap-2 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => openQuickBookDeal()}
                    aria-label={language === 'en' ? 'Book a deal' : 'حجز عرض'}
                    title={language === 'en' ? 'Book a deal' : 'حجز عرض'}
                    className="w-10 h-10 rounded-2xl border border-black/[0.09] dark:border-white/15 bg-[#F5F5F6] dark:bg-[#22252C] hover:bg-[#FFF5F5] dark:hover:bg-[#E51E26]/20 hover:border-[#E51E26]/55 text-[#E51E26] flex items-center justify-center transition-colors shrink-0 cursor-pointer active:scale-95"
                  >
                    <CalendarCheck className="w-4 h-4" />
                  </button>
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Chat naturally or ask a question...'
                        : 'تحدث معنا بطبيعية أو اسألنا...'
                    }
                    aria-label={language === 'en' ? 'Message Apex Assistant' : 'رسالة لمساعد أبيكس'}
                    className="flex-1 px-3.5 py-2.5 text-[13px] rounded-2xl border border-[#D4D6D9] dark:border-white/15 bg-[#F5F5F6] dark:bg-[#22252C] focus:bg-white dark:focus:bg-[#282B33] text-[#17191D] dark:text-white placeholder:text-[#8E929B] dark:placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                  />
                  <button
                    type="button"
                    onClick={handleQuickMicFromText}
                    aria-label={language === 'en' ? 'Talk by voice' : 'التحدث بالصوت'}
                    title={language === 'en' ? 'Talk by voice' : 'تحدث بالصوت'}
                    className="w-10 h-10 rounded-2xl border border-black/[0.09] dark:border-white/15 bg-[#F5F5F6] dark:bg-[#22252C] hover:bg-[#FFF5F5] dark:hover:bg-[#E51E26]/20 hover:border-[#E51E26]/55 text-[#292D33] dark:text-white/85 hover:text-[#E51E26] flex items-center justify-center transition-colors shrink-0 cursor-pointer active:scale-95"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    disabled={streamingText || !input.trim()}
                    aria-label={language === 'en' ? 'Send message' : 'إرسال الرسالة'}
                    className="w-10 h-10 rounded-2xl bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-45 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer active:scale-95"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export const AiAssistantWidget = React.memo(AiAssistantWidgetComponent);
