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
  validateJobApplicationInput,
  validateCvUploadPayload,
  sanitizeCvFileName,
  formatFileSize,
  filterJobApplications,
} from './validation';
import {
  ASSISTANT_FAQ_ITEMS,
  getContextualFollowUps,
  buildFaqContextText,
} from './assistantFaq';
import type { InquiryRecord, JobApplicationRecord, ShowcaseItem } from '../types/cms';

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

test('validateJobApplicationInput validates candidate fields, nationality, In/Outside Oman, portfolio URL, CV file, and bot checks', () => {
  const now = 1_700_000_005_000;
  const ok = validateJobApplicationInput(
    {
      fullName: 'Amina Al Hinai',
      nationality: 'Omani',
      omanPresence: 'In Oman',
      email: 'amina@example.om',
      phone: '+968 9123 4567',
      location: 'Muscat',
      visaStatus: 'Omani National',
      position: 'Full-Stack Web & React Developer',
      experienceYears: '2–4 Years (Mid-Level)',
      portfolioUrl: 'https://amina.dev',
      coverNote: 'Built bilingual React & Node.js enterprise dashboards across Muscat.',
      cvOriginalName: 'Amina_CV.pdf',
      cvSizeBytes: 245000,
      website_url: '',
      formRenderedAt: now - 4000,
    },
    now,
  );
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});

  const overseasOk = validateJobApplicationInput(
    {
      fullName: 'Bilal Ahmed',
      nationality: 'Pakistani',
      omanPresence: 'Outside Oman',
      email: 'bilal@example.com',
      phone: '+971 50 123 4567',
      location: 'Dubai, UAE',
      visaStatus: 'Requires Employment Visa Sponsorship',
      position: 'HVAC & AC Maintenance Technician',
      experienceYears: '5–8 Years (Senior)',
      portfolioUrl: '',
      coverNote: 'Commercial chiller and VRF commissioning specialist ready for Muscat mobilization.',
      cvOriginalName: 'Bilal_HVAC.pdf',
      cvSizeBytes: 180000,
      website_url: '',
      formRenderedAt: now - 4000,
    },
    now,
  );
  assert.equal(overseasOk.valid, true);
  assert.deepEqual(overseasOk.errors, {});

  const bad = validateJobApplicationInput(
    {
      fullName: 'A',
      nationality: '',
      omanPresence: 'SomewhereElse',
      email: 'invalid',
      phone: '99',
      location: '',
      visaStatus: '',
      position: '',
      experienceYears: '',
      portfolioUrl: 'javascript:alert(1)',
      coverNote: 'Too short',
      cvOriginalName: 'script.exe',
      cvSizeBytes: 6 * 1024 * 1024,
      website_url: '',
      formRenderedAt: now - 4000,
    },
    now,
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.fullName);
  assert.ok(bad.errors.nationality);
  assert.ok(bad.errors.omanPresence);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.location);
  assert.ok(bad.errors.visaStatus);
  assert.ok(bad.errors.position);
  assert.ok(bad.errors.experienceYears);
  assert.ok(bad.errors.portfolioUrl);
  assert.ok(bad.errors.coverNote);
  assert.ok(bad.errors.cv);
});

test('validateCvUploadPayload verifies magic bytes, extension, and size limits', () => {
  const pdfHeader = Buffer.from('%PDF-1.7\n1 0 obj\n', 'utf8').toString('base64');
  const validPdf = validateCvUploadPayload('Candidate_Resume.pdf', `data:application/pdf;base64,${pdfHeader}`);
  assert.equal(validPdf.valid, true);
  assert.equal(validPdf.extension, 'pdf');
  assert.equal(validPdf.mimeType, 'application/pdf');

  const docxHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]).toString('base64');
  const validDocx = validateCvUploadPayload(
    'Candidate_Resume.docx',
    `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${docxHeader}`,
  );
  assert.equal(validDocx.valid, true);
  assert.equal(validDocx.extension, 'docx');

  // Spoofed extension / wrong magic bytes
  const fakePdf = validateCvUploadPayload(
    'Fake.pdf',
    `data:application/pdf;base64,${Buffer.from('<html>not a pdf</html>', 'utf8').toString('base64')}`,
  );
  assert.equal(fakePdf.valid, false);
  assert.match(fakePdf.error || '', /signature/i);

  assert.equal(sanitizeCvFileName('..\\..\\evil/My CV (2026).pdf'), 'My CV (2026).pdf');
  assert.equal(formatFileSize(1536), '1.5 KB');
});

test('filterJobApplications filters by status, nationality, In/Outside Oman, and search query', () => {
  const apps: JobApplicationRecord[] = [
    {
      id: 'app-1',
      fullName: 'Khalid Al Rashdi',
      nationality: 'Omani',
      omanPresence: 'In Oman',
      email: 'khalid@example.om',
      phone: '+96891111111',
      location: 'Muscat',
      visaStatus: 'Omani National',
      position: 'HVAC & AC Maintenance Technician',
      experienceYears: '5–8 Years (Senior)',
      portfolioUrl: '',
      coverNote: 'Central chiller diagnostics.',
      cvOriginalName: 'Khalid_HVAC.pdf',
      cvMimeType: 'application/pdf',
      cvSizeBytes: 120000,
      cvStoredFileName: 'uuid-1.pdf',
      status: 'new',
      createdAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'app-2',
      fullName: 'Rohan Nair',
      nationality: 'Indian',
      omanPresence: 'Outside Oman',
      email: 'rohan@example.com',
      phone: '+919820012345',
      location: 'Kochi, India',
      visaStatus: 'Requires Employment Visa Sponsorship',
      position: 'Full-Stack Web & React Developer',
      experienceYears: '2–4 Years (Mid-Level)',
      portfolioUrl: 'https://rohan.dev',
      coverNote: 'TypeScript & UI systems.',
      cvOriginalName: 'Rohan_Dev_CV.docx',
      cvMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      cvSizeBytes: 85000,
      cvStoredFileName: 'uuid-2.docx',
      status: 'shortlisted',
      createdAt: '2026-12-10T11:00:00.000Z',
    },
  ];
  assert.equal(filterJobApplications(apps, 'all', '').length, 2);
  assert.equal(filterJobApplications(apps, 'shortlisted', '').length, 1);
  assert.equal(filterJobApplications(apps, 'all', 'chiller').length, 1);
  assert.equal(filterJobApplications(apps, 'all', 'indian').length, 1);
  assert.equal(filterJobApplications(apps, 'all', 'outside oman').length, 1);
});

