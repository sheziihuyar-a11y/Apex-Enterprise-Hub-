import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateInquiryInput,
  sanitizeSafeUrl,
  buildWhatsAppUrl,
  filterShowcaseItems,
  filterInquiries,
  validateAiChatInput,
  parseAiAssistantPayload,
  validateQuickBookingInput,
} from './validation';
import {
  ASSISTANT_FAQ_ITEMS,
  getContextualFollowUps,
  buildFaqContextText,
} from './assistantFaq';
import type { InquiryRecord, ShowcaseItem } from '../types/cms';

test('validateAiChatInput validates message, caps history, and normalizes language', () => {
  const empty = validateAiChatInput({ message: '   ', language: 'ar' });
  assert.equal(empty.valid, false);
  assert.ok(empty.error);

  const valid = validateAiChatInput({
    message: 'Do you service central AC units in Muscat?',
    language: 'en',
    history: [
      { role: 'user', text: 'Hello' },
      { role: 'model', text: 'Welcome to Apex.' },
      { role: 'invalid', text: 'skip' },
    ],
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.language, 'en');
  assert.equal(valid.history.length, 2);
});

test('parseAiAssistantPayload validates service category allowlist and handles fallback text', () => {
  const structured = parseAiAssistantPayload(
    JSON.stringify({
      reply: 'We provide split and central AC servicing across Oman.',
      recommendedService: 'AC Maintenance',
      followUpSuggestions: ['Book AC maintenance', 'Ask about commercial contracts'],
    }),
  );
  assert.equal(structured.recommendedService, 'AC Maintenance');
  assert.equal(structured.followUpSuggestions.length, 2);

  const hallucinated = parseAiAssistantPayload(
    JSON.stringify({
      reply: 'General answer.',
      recommendedService: 'Unlisted Service XYZ',
      followUpSuggestions: [],
    }),
  );
  assert.equal(hallucinated.recommendedService, '');
});

test('validateInquiryInput accepts valid submission', () => {
  const now = 1_700_000_005_000;
  const result = validateInquiryInput(
    {
      fullName: 'Salim Al Harthy',
      companyName: 'Muscat Logistics LLC',
      email: 'salim@muscatlogistics.om',
      phone: '+968 9870 7130',
      serviceCategory: 'Manpower & Warehousing',
      preferredContactMethod: 'WhatsApp',
      projectDetails: 'Need 12 warehouse coordination staff for Q2 inventory expansion.',
      website_url: '',
      formRenderedAt: now - 5000,
    },
    now,
  );
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('validateInquiryInput rejects invalid fields and empty required values', () => {
  const now = 1_700_000_005_000;
  const result = validateInquiryInput(
    {
      fullName: 'A',
      companyName: '',
      email: 'not-an-email',
      phone: '12',
      serviceCategory: '',
      preferredContactMethod: 'CarrierPigeon',
      projectDetails: 'Short',
      website_url: '',
      formRenderedAt: now - 5000,
    },
    now,
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.fullName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.serviceCategory);
  assert.ok(result.errors.preferredContactMethod);
  assert.ok(result.errors.projectDetails);
});

test('validateInquiryInput flags honeypot and rapid bot submission as spam', () => {
  const now = 1_700_000_005_000;
  const honeypotResult = validateInquiryInput(
    {
      fullName: 'Bot User',
      companyName: '',
      email: 'bot@example.com',
      phone: '+96898707130',
      serviceCategory: 'Other',
      preferredContactMethod: 'Email',
      projectDetails: 'Automated spam payload message here.',
      website_url: 'http://spam.example.com',
      formRenderedAt: now - 5000,
    },
    now,
  );
  assert.equal(honeypotResult.valid, false);
  assert.equal(honeypotResult.isSpam, true);

  const fastResult = validateInquiryInput(
    {
      fullName: 'Fast Bot',
      companyName: '',
      email: 'fast@example.com',
      phone: '+96898707130',
      serviceCategory: 'Other',
      preferredContactMethod: 'Email',
      projectDetails: 'Automated rapid submission message here.',
      website_url: '',
      formRenderedAt: now - 200,
    },
    now,
  );
  assert.equal(fastResult.valid, false);
  assert.equal(fastResult.isSpam, true);
});

test('sanitizeSafeUrl blocks dangerous schemes and preserves safe URLs', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('//evil.example.com/script.js'), '');
  assert.equal(sanitizeSafeUrl('https://apexenterprisehub.om'), 'https://apexenterprisehub.om');
  assert.equal(sanitizeSafeUrl('/uploads/logo.png'), '/uploads/logo.png');
  assert.equal(sanitizeSafeUrl('mailto:apexenterprisehub@gmail.com'), 'mailto:apexenterprisehub@gmail.com');
  assert.equal(sanitizeSafeUrl('#contact'), '#contact');
});

test('buildWhatsAppUrl formats digits cleanly', () => {
  assert.equal(buildWhatsAppUrl('+968 9870-7130'), 'https://wa.me/96898707130');
  assert.equal(
    buildWhatsAppUrl('+96898707130', 'Hello Apex'),
    'https://wa.me/96898707130?text=Hello%20Apex',
  );
  assert.equal(buildWhatsAppUrl(''), '');
});

test('filterShowcaseItems and filterInquiries filter accurately', () => {
  const showcase: ShowcaseItem[] = [
    {
      id: '1',
      category: 'branding',
      title: { en: 'A', ar: 'أ' },
      subtitle: { en: 'S', ar: 'س' },
      description: { en: 'D', ar: 'د' },
      imageUrl: '',
      isPlaceholderSlot: true,
      published: true,
    },
    {
      id: '2',
      category: 'web',
      title: { en: 'B', ar: 'ب' },
      subtitle: { en: 'S', ar: 'س' },
      description: { en: 'D', ar: 'د' },
      imageUrl: '',
      isPlaceholderSlot: true,
      published: false,
    },
  ];
  assert.equal(filterShowcaseItems(showcase, 'all', false).length, 1);
  assert.equal(filterShowcaseItems(showcase, 'all', true).length, 2);
  assert.equal(filterShowcaseItems(showcase, 'branding', false).length, 1);
  assert.equal(filterShowcaseItems(showcase, 'web', false).length, 0);

  const inquiries: InquiryRecord[] = [
    {
      id: 'i1',
      fullName: 'Tariq Al Balushi',
      companyName: 'Oman Trade',
      email: 'tariq@omantrade.om',
      phone: '+96898707130',
      serviceCategory: 'AC Maintenance',
      preferredContactMethod: 'Phone',
      projectDetails: 'Annual HVAC servicing for 3 floors.',
      status: 'new',
      createdAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'i2',
      fullName: 'Muna Al Lawati',
      companyName: 'Coastal Retail',
      email: 'muna@coastal.om',
      phone: '+96891112222',
      serviceCategory: 'Website Design',
      preferredContactMethod: 'Email',
      projectDetails: 'New bilingual corporate website.',
      status: 'contacted',
      createdAt: '2026-12-02T10:00:00.000Z',
    },
  ];
  assert.equal(filterInquiries(inquiries, 'all', '').length, 2);
  assert.equal(filterInquiries(inquiries, 'new', '').length, 1);
  assert.equal(filterInquiries(inquiries, 'all', 'coastal').length, 1);
});

test('validateQuickBookingInput accepts WhatsApp-only deals without email and validates required fields', () => {
  const validBooking = validateQuickBookingInput({
    fullName: 'Salim Al Harthy',
    phone: '+968 9870 1234',
    companyName: 'Oman Cool LLC',
    serviceCategory: 'AC Maintenance',
    preferredContactMethod: 'WhatsApp',
    dealSummary: 'Split AC servicing for 4 units this Friday',
    preferredSchedule: 'Friday 10am',
  });
  assert.equal(validBooking.valid, true);
  assert.deepEqual(validBooking.errors, {});
  assert.equal(validBooking.normalized.email, 'Booked via Assistant');
  assert.equal(validBooking.normalized.serviceCategory, 'AC Maintenance');
  assert.equal(validBooking.normalized.preferredContactMethod, 'WhatsApp');
  assert.match(validBooking.normalized.projectDetails, /^\[Booked via Apex Assistant\]/);
  assert.match(validBooking.normalized.projectDetails, /Friday 10am/);

  const unknownCategoryBooking = validateQuickBookingInput({
    fullName: 'Nadia Al Zadjali',
    phone: '+96891234567',
    email: 'nadia@example.om',
    serviceCategory: 'Something Else',
    dealSummary: 'Custom villa deep clean package',
  });
  assert.equal(unknownCategoryBooking.valid, true);
  assert.equal(unknownCategoryBooking.normalized.serviceCategory, 'Other');
  assert.equal(unknownCategoryBooking.normalized.email, 'nadia@example.om');

  const invalidBooking = validateQuickBookingInput({
    fullName: 'A',
    phone: '12',
    email: 'bad-email',
    serviceCategory: '',
    dealSummary: 'hi',
  });
  assert.equal(invalidBooking.valid, false);
  assert.ok(invalidBooking.errors.fullName);
  assert.ok(invalidBooking.errors.phone);
  assert.ok(invalidBooking.errors.email);
  assert.ok(invalidBooking.errors.dealSummary);
});

test('assistantFaq helpers provide bilingual Q&A items and contextual follow-ups', () => {
  assert.equal(ASSISTANT_FAQ_ITEMS.length, 6);
  for (const item of ASSISTANT_FAQ_ITEMS) {
    assert.ok(item.question.en.length > 5);
    assert.ok(item.question.ar.length > 5);
    assert.ok(item.answer.en.length > 10);
    assert.ok(item.answer.ar.length > 10);
  }

  const acFollowUps = getContextualFollowUps('AC Maintenance', 'en');
  assert.equal(acFollowUps.length, 2);
  assert.match(acFollowUps[1], /Book AC/i);

  const fallbackAr = getContextualFollowUps('Unknown', 'ar');
  assert.equal(fallbackAr.length, 2);

  const faqContext = buildFaqContextText();
  assert.match(faqContext, /Q: What services & bundle deals do you offer\?/);
  assert.match(faqContext, /24\/7 across Oman/);
});
