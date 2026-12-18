import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APEX_EMAIL,
  APEX_JOBS_PORTAL_URL,
  APEX_PARTNERS_PORTAL_URL,
  APEX_SYSTEM_INSTRUCTION,
  APEX_WHATSAPP_NUMBER,
  APEX_WHATSAPP_URL,
  MAX_GEMINI_HISTORY_MESSAGES,
  QUICK_PROMPT_CHIPS,
  buildActionsForIntent,
  buildGeminiContents,
  classifyAssistantIntent,
  detectVisitorLocale,
  getGeminiGenerateEndpoint,
  getLocalKnowledgeReply,
  parseGeminiResponseText,
  sendApexChatRequest,
  type ChatTurnMessage,
} from './apexAssistant';

test('Global contact constants and system instruction use +96898707130 and info@apexenterprisehub.com with zero gmail references', () => {
  assert.equal(APEX_WHATSAPP_NUMBER, '+96898707130');
  assert.equal(APEX_WHATSAPP_URL, 'https://wa.me/96898707130');
  assert.equal(APEX_EMAIL, 'info@apexenterprisehub.com');
  assert.equal(APEX_JOBS_PORTAL_URL, 'https://jobs.apexenterprisehub.com/');
  assert.equal(APEX_PARTNERS_PORTAL_URL, 'https://partners.apexenterprisehub.com/');

  assert.ok(APEX_SYSTEM_INSTRUCTION.includes('+96898707130'));
  assert.ok(APEX_SYSTEM_INSTRUCTION.includes('https://wa.me/96898707130'));
  assert.ok(APEX_SYSTEM_INSTRUCTION.includes('info@apexenterprisehub.com'));
  assert.ok(APEX_SYSTEM_INSTRUCTION.includes('https://jobs.apexenterprisehub.com/'));
  assert.equal(/gmail\.com|99870750/i.test(APEX_SYSTEM_INSTRUCTION), false);
});

test('QUICK_PROMPT_CHIPS provides the 4 quick-prompt chips', () => {
  assert.equal(QUICK_PROMPT_CHIPS.length, 4);
  assert.deepEqual(
    QUICK_PROMPT_CHIPS.map((c) => c.label.en),
    ['Physical Services', 'Digital & AI Services', 'Get a Quote', 'Careers & Jobs'],
  );
});

test('buildGeminiContents caps history to last 12 turns and alternates user/model roles', () => {
  const history: ChatTurnMessage[] = [{ id: '0', role: 'model', text: 'Ignored leading model' }];
  for (let i = 1; i <= 16; i += 1) {
    history.push({ id: `u-${i}`, role: 'user', text: `User ${i}` });
    history.push({ id: `m-${i}`, role: 'model', text: `Model ${i}` });
  }

  const contents = buildGeminiContents(history, 'Final question');
  assert.ok(contents.length <= MAX_GEMINI_HISTORY_MESSAGES);
  assert.equal(contents[0].role, 'user');
  assert.equal(contents[contents.length - 1].role, 'user');
  assert.equal(contents[contents.length - 1].parts[0].text, 'Final question');
  for (let i = 1; i < contents.length; i += 1) {
    assert.notEqual(contents[i].role, contents[i - 1].role);
  }
});

test('Keyless mode responds with tailored local knowledge and never shows generic failure text', async () => {
  const queries = [
    { q: 'I want to apply for a job vacancy', expectedIntent: 'careers' },
    { q: 'Need AC maintenance in Muscat', expectedIntent: 'physical_ac' },
    { q: 'Website design and AI chatbot cost', expectedIntent: 'quote' },
    { q: 'Mujhe job ke liye apply karna hai', expectedIntent: 'careers' },
    { q: 'أريد صيانة تكييف في مسقط', expectedIntent: 'physical_ac' },
    { q: 'What is the capital of Mars?', expectedIntent: 'off_topic' },
  ] as const;

  for (const item of queries) {
    const res = await sendApexChatRequest({
      history: [],
      userText: item.q,
      apiKey: '',
      uiLanguage: 'en',
    });
    assert.equal(res.ok, true);
    assert.equal(res.source, 'local');
    assert.doesNotMatch(res.text, /could not complete an automated reply/i);
    assert.ok(res.text.length > 40);
    assert.ok(res.actions.length >= 2);
    if (item.expectedIntent === 'careers') {
      assert.equal(res.actions[0].type, 'careers');
    }
  }
});

test('Hybrid Gemini path returns Gemini reply when healthy and seamlessly falls back to local knowledge on error or timeout', async () => {
  // Healthy Gemini response
  let calledUrl = '';
  const okRes = await sendApexChatRequest({
    history: [],
    userText: 'Tell me about warehouse manpower',
    apiKey: 'demo-key',
    uiLanguage: 'en',
    fetchImpl: async (input) => {
      calledUrl = String(input);
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'We coordinate warehouse crews across Oman.' }] } }],
        }),
        { status: 200 },
      );
    },
  });
  assert.equal(calledUrl, getGeminiGenerateEndpoint('demo-key'));
  assert.equal(okRes.source, 'gemini');
  assert.equal(okRes.text, 'We coordinate warehouse crews across Oman.');
  assert.equal(okRes.actions.some((a) => a.type === 'whatsapp'), true);

  // Failing HTTP 429 falls back silently to local knowledge
  const rateLimitRes = await sendApexChatRequest({
    history: [],
    userText: 'How can I apply for careers?',
    apiKey: 'demo-key',
    uiLanguage: 'en',
    fetchImpl: async () => new Response('rate limit', { status: 429 }),
  });
  assert.equal(rateLimitRes.ok, true);
  assert.equal(rateLimitRes.source, 'local');
  assert.doesNotMatch(rateLimitRes.text, /could not complete|429|error/i);
  assert.equal(rateLimitRes.actions[0].type, 'careers');
  assert.equal(rateLimitRes.actions[0].label, 'Apply for Job');

  // Timeout falls back silently to local knowledge in Roman Urdu
  const timeoutRes = await sendApexChatRequest({
    history: [],
    userText: 'Mujhe website banwani hai quote chahiye',
    apiKey: 'demo-key',
    uiLanguage: 'en',
    timeoutMs: 20,
    fetchImpl: (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
  });
  assert.equal(timeoutRes.ok, true);
  assert.equal(timeoutRes.source, 'local');
  assert.match(timeoutRes.text, /Website|Design/i);
});

test('classifyAssistantIntent, buildActionsForIntent, detectVisitorLocale, and parseGeminiResponseText cover all categories', () => {
  assert.equal(classifyAssistantIntent('Looking for a job / hiring'), 'careers');
  assert.equal(classifyAssistantIntent('AC maintenance service'), 'physical_ac');
  assert.equal(classifyAssistantIntent('Deep cleaning and pest control'), 'physical_cleaning');
  assert.equal(classifyAssistantIntent('Corporate uniforms printing'), 'physical_clothing');
  assert.equal(classifyAssistantIntent('House moving and packing'), 'physical_moving');
  assert.equal(classifyAssistantIntent('Logo and brand identity'), 'digital_logo');
  assert.equal(classifyAssistantIntent('Promotional reels video editing'), 'digital_media');
  assert.equal(classifyAssistantIntent('Custom AI chatbot'), 'digital_ai');
  assert.equal(classifyAssistantIntent('Where are you located in Oman?'), 'company_contact');
  assert.equal(classifyAssistantIntent('I want to join the partner program'), 'partner');
  assert.equal(classifyAssistantIntent('Bake a chocolate cake'), 'off_topic');

  assert.equal(detectVisitorLocale('مرحبا أريد وظيفة', 'en'), 'ar');
  assert.equal(detectVisitorLocale('Assalam o alaikum mujhe quote chahiye', 'en'), 'ur');
  assert.equal(detectVisitorLocale('Hello there', 'en'), 'en');

  const careerActions = buildActionsForIntent('careers', 'en');
  assert.equal(careerActions[0].type, 'careers');
  assert.equal(careerActions[0].href, 'https://jobs.apexenterprisehub.com/');
  assert.equal(careerActions[1].href, 'https://wa.me/96898707130');
  assert.match(careerActions[2].href || '', /^mailto:info@apexenterprisehub\.com/);

  assert.match(getLocalKnowledgeReply('company_contact', 'en'), /\+96898707130/);
  assert.match(getLocalKnowledgeReply('company_contact', 'en'), /info@apexenterprisehub\.com/);
  assert.equal(parseGeminiResponseText(null), null);
});

test('International jobs & overseas visa queries trigger International Pre-Screening in EN, AR, and Roman Urdu', async () => {
  const intlPrompts = [
    { text: 'Do you have work visas or jobs for UAE, Singapore, or Kenya?', locale: 'en' as const },
    { text: 'Are there Middle East, Asia, or Africa recruitment openings?', locale: 'en' as const },
    { text: 'هل توجد وظائف أو تأشيرات عمل في السعودية أو مصر أو ماليزيا؟', locale: 'ar' as const },
    { text: 'Mujhe Dubai, Qatar ya Africa overseas job visa chahiye', locale: 'ur' as const },
  ];

  for (const item of intlPrompts) {
    assert.equal(classifyAssistantIntent(item.text), 'careers_international');
    const res = await sendApexChatRequest({
      history: [],
      userText: item.text,
      apiKey: '',
      uiLanguage: item.locale === 'ar' ? 'ar' : 'en',
    });
    assert.equal(res.ok, true);
    assert.match(res.text, /International Pre-Screening|الفحص المسبق/i);
    assert.doesNotMatch(res.text, /Romania|Poland|Croatia|Europe|أوروبا/i);
    assert.match(res.text, /\+96898707130/);
    assert.match(res.text, /info@apexenterprisehub\.com/);
    assert.equal(res.actions[0].type, 'careers');
    assert.equal(res.actions[0].href, 'https://jobs.apexenterprisehub.com/');
    assert.equal(res.actions[1].href, 'https://wa.me/96898707130');
    assert.match(res.actions[2].href || '', /^mailto:info@apexenterprisehub\.com/);
  }
});
