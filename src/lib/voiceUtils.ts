import { ALLOWED_SERVICE_CATEGORIES } from './validation';

export type VoiceMode = 'concierge' | 'translate';

export interface VoicePresetOption {
  id: string;
  labelEn: string;
  labelAr: string;
  toneEn: string;
  toneAr: string;
}

export const PRESET_VOICE_OPTIONS: VoicePresetOption[] = [
  {
    id: 'Zephyr',
    labelEn: 'Zephyr (Executive Neutral)',
    labelAr: 'زيفير (نبرة تنفيذية متزنة)',
    toneEn: 'Balanced & Clear',
    toneAr: 'واضح ومتزن',
  },
  {
    id: 'Kore',
    labelEn: 'Kore (Refined Studio)',
    labelAr: 'كوري (نبرة احترافية ناعمة)',
    toneEn: 'Warm & Polished',
    toneAr: 'دافئ واحترافي',
  },
  {
    id: 'Charon',
    labelEn: 'Charon (Deep Authority)',
    labelAr: 'كارون (نبرة قيادية عميقة)',
    toneEn: 'Authoritative',
    toneAr: 'رصين وواثق',
  },
  {
    id: 'Puck',
    labelEn: 'Puck (Crisp & Agile)',
    labelAr: 'باك (نبرة حيوية سريعة)',
    toneEn: 'Energetic',
    toneAr: 'حيوي وسريع',
  },
  {
    id: 'Fenrir',
    labelEn: 'Fenrir (Bold Direct)',
    labelAr: 'فينرير (نبرة مباشرة قوية)',
    toneEn: 'Direct',
    toneAr: 'مباشر وعملي',
  },
];

export const ALLOWED_PRESET_VOICE_IDS = new Set(PRESET_VOICE_OPTIONS.map((v) => v.id));

export interface TranslationLanguageOption {
  code: string;
  labelEn: string;
  labelAr: string;
}

export const TRANSLATION_TARGET_LANGUAGES: TranslationLanguageOption[] = [
  { code: 'ar', labelEn: 'Arabic', labelAr: 'العربية' },
  { code: 'en', labelEn: 'English', labelAr: 'الإنجليزية' },
  { code: 'fr', labelEn: 'French', labelAr: 'الفرنسية' },
  { code: 'es', labelEn: 'Spanish', labelAr: 'الإسبانية' },
  { code: 'hi', labelEn: 'Hindi', labelAr: 'الهندية' },
  { code: 'ur', labelEn: 'Urdu', labelAr: 'الأردية' },
  { code: 'de', labelEn: 'German', labelAr: 'الألمانية' },
];

export const ALLOWED_TARGET_LANGUAGE_CODES = new Set(
  TRANSLATION_TARGET_LANGUAGES.map((l) => l.code),
);

/**
 * Linear-interpolation resampler to guarantee 16kHz audio input even on
 * hardware/browsers where AudioContext ignores { sampleRate: 16000 }.
 */
export function downsampleTo16k(
  input: Float32Array,
  inputSampleRate: number,
): Float32Array {
  const targetRate = 16000;
  if (!Number.isFinite(inputSampleRate) || inputSampleRate <= 0 || inputSampleRate === targetRate) {
    return input;
  }
  const ratio = inputSampleRate / targetRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio;
    const low = Math.floor(srcIndex);
    const high = Math.min(low + 1, input.length - 1);
    const frac = srcIndex - low;
    output[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return output;
}

/**
 * Encodes Float32 [-1, 1] mono samples into base64 little-endian 16-bit PCM.
 */
export function float32ToPcm16Base64(samples: Float32Array): string {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(i * 2, int16, true);
  }

  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x4000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Decodes base64 little-endian 16-bit PCM into Float32 [-1, 1] samples.
 */
export function pcm16Base64ToFloat32(base64: string): Float32Array {
  const clean = (base64 || '').trim();
  if (!clean) return new Float32Array(0);
  const binary = atob(clean);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  const output = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    output[i] = int16 / 32768;
  }
  return output;
}

/**
 * Computes normalized [0, 1] RMS audio amplitude for 3D visualizers.
 */
export function computeRmsLevel(samples: Float32Array): number {
  if (!samples || samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  return Math.min(1, Math.max(0, rms * 3.2));
}

export interface LiveSessionBuildInput {
  mode: string;
  language: string;
  targetLanguageCode: string;
  voiceName: string;
  companyContext: string;
}

export interface LiveSessionConfigOutput {
  model: 'gemini-4-live' | 'gemini-4-live-translate';
  mode: VoiceMode;
  targetLanguageCode: string;
  voiceName: string;
  config: {
    responseModalities: ['AUDIO'];
    inputAudioTranscription: Record<string, never>;
    outputAudioTranscription: Record<string, never>;
    translationConfig?: {
      targetLanguageCode: string;
      echoTargetLanguage: boolean;
    };
    speechConfig?: {
      voiceConfig: {
        prebuiltVoiceConfig: {
          voiceName: string;
        };
      };
    };
    systemInstruction?: string;
  };
}

/**
 * Builds deterministic, spec-compliant Live API connect parameters for
 * either `gemini-4-live` (Concierge) or `gemini-4-live-translate` (Interpreter).
 */
export function buildLiveSessionConfig(input: LiveSessionBuildInput): LiveSessionConfigOutput {
  const mode: VoiceMode = input.mode === 'translate' ? 'translate' : 'concierge';
  const lang = input.language === 'ar' ? 'ar' : 'en';
  const targetLanguageCode = ALLOWED_TARGET_LANGUAGE_CODES.has(input.targetLanguageCode)
    ? input.targetLanguageCode
    : lang === 'ar'
      ? 'en'
      : 'ar';

  if (mode === 'translate') {
    const usePresetVoice =
      input.voiceName !== 'mirror' && ALLOWED_PRESET_VOICE_IDS.has(input.voiceName);
    const config: LiveSessionConfigOutput['config'] = {
      responseModalities: ['AUDIO'],
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      translationConfig: {
        targetLanguageCode,
        echoTargetLanguage: false,
      },
    };
    if (usePresetVoice) {
      config.speechConfig = {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: input.voiceName,
          },
        },
      };
    }
    return {
      model: 'gemini-4-live-translate',
      mode,
      targetLanguageCode,
      voiceName: usePresetVoice ? input.voiceName : 'mirror',
      config,
    };
  }

  const presetVoice = ALLOWED_PRESET_VOICE_IDS.has(input.voiceName) ? input.voiceName : 'Zephyr';
  const spokenLangRule =
    lang === 'ar'
      ? 'Speak in warm, friendly, natural Arabic (like a helpful colleague in Oman) unless the user speaks English.'
      : 'Speak in warm, friendly, natural everyday English—relaxed, genuine, and polite, matching Arabic if they speak Arabic.';

  const systemInstruction = [
    'You are Noor, a friendly human-sounding coordinator for Apex Enterprise Hub in Oman.',
    spokenLangRule,
    'Chat like a real helpful person—warm, clear, and conversational in 1 to 3 natural sentences, asking one helpful question at a time without sounding scripted.',
    'If a customer wants a quote or wants to book a service or deal, help them figure out what they need and invite them to drop their name and WhatsApp or phone number in chat (or call +96898707130) to lock it in.',
    'Only state facts from the verified company details below. Never invent fixed prices, fake client names, or unverified guarantees.',
    input.companyContext.trim(),
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    model: 'gemini-4-live',
    mode,
    targetLanguageCode,
    voiceName: presetVoice,
    config: {
      responseModalities: ['AUDIO'],
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: presetVoice,
          },
        },
      },
      systemInstruction,
    },
  };
}

/**
 * Matches a service category label from conversational text so voice/streaming
 * responses can still offer a 1-click "Request <Service>" action.
 */
export function inferRecommendedServiceFromText(text: string): string {
  const lower = (text || '').toLowerCase();
  if (!lower) return '';

  const matchers: Array<[string[], (typeof ALLOWED_SERVICE_CATEGORIES)[number]]> = [
    [['warehouse', 'manpower', 'staff', 'labor', 'logistics', 'قوى عاملة', 'مستودع'], 'Manpower & Warehousing'],
    [['uniform', 'shirt', 'embroidery', 'apparel', 'print', 'ملابس', 'زي', 'طباعة'], 'Clothing Branding & Printing'],
    [['ac ', 'hvac', 'air conditioning', 'cooling', 'split unit', 'تكييف', 'مكيف'], 'AC Maintenance'],
    [['clean', 'sanit', 'pest', 'fumigat', 'تنظيف', 'آفات', 'تعقيم'], 'Deep Cleaning & Pest Control'],
    [['move', 'moving', 'relocat', 'packing', 'نقل', 'تغليف'], 'Moving & Packing'],
    [['website', 'web design', 'landing page', 'portal', 'موقع', 'مواقع'], 'Website Design'],
    [['logo', 'brand identity', 'visual identity', 'شعار', 'هوية'], 'Logo & Branding'],
    [['video', 'reel', 'graphic', 'motion', 'فيديو', 'مونتاج', 'جرافيك'], 'Video Editing & Graphic Design'],
    [['ai ', 'chatbot', 'automation', 'whatsapp bot', 'assistant', 'ذكاء', 'أتمتة', 'روبوت'], 'AI Assistants & Chatbots'],
  ];

  for (const [keywords, category] of matchers) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return '';
}
