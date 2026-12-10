import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeCsvCell,
  formatInquiriesCsv,
  buildInquiryDrivePayload,
  buildInquiryGmailMimeMessage,
  formatJobApplicationsCsv,
  buildJobApplicationDrivePayload,
  buildJobApplicationGmailMimeMessage,
  buildBinaryDrivePayload,
  extractBase64FromDataUrl,
} from './workspaceExport';
import type { InquiryRecord, JobApplicationRecord } from '../types/cms';

const SAMPLE_INQUIRIES: InquiryRecord[] = [
  {
    id: 'inq-1',
    fullName: 'Salim Al Harthy',
    companyName: 'Muscat Logistics LLC',
    email: 'salim@muscatlogistics.om',
    phone: '+96898707130',
    serviceCategory: 'AC Maintenance',
    preferredContactMethod: 'WhatsApp',
    projectDetails: 'Need 4 split AC units serviced, with filter cleaning.',
    status: 'new',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'inq-2',
    fullName: '=HYPERLINK("http://evil.example","Click")',
    companyName: 'Test "Quotes" Co',
    email: 'test@example.om',
    phone: '+96891234567',
    serviceCategory: 'Website Design',
    preferredContactMethod: 'Email',
    projectDetails: 'Bilingual site',
    status: 'reviewed',
    createdAt: '2026-12-10T11:00:00.000Z',
  },
];

test('escapeCsvCell protects against CSV formula injection and escapes quotes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
  assert.equal(escapeCsvCell('+1234'), '"\'+1234"');
  assert.equal(escapeCsvCell('Hello "World"'), '"Hello ""World"""');
});

test('formatInquiriesCsv outputs header and escaped inquiry rows', () => {
  const csv = formatInquiriesCsv(SAMPLE_INQUIRIES);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^"ID","Date","Full Name"/);
  assert.match(lines[1], /"Salim Al Harthy"/);
  assert.match(lines[2], /"'=HYPERLINK/);
  assert.match(lines[2], /"Test ""Quotes"" Co"/);
});

test('buildInquiryDrivePayload creates valid multipart payload with CSV and metadata', () => {
  const payload = buildInquiryDrivePayload([SAMPLE_INQUIRIES[0]], '2026-12-10');
  assert.equal(payload.fileName, 'Apex-Inquiries-2026-12-10-Salim_Al_Harthy.csv');
  assert.match(payload.body, new RegExp(`--${payload.boundary}`));
  assert.match(payload.body, /Content-Type: application\/json; charset=UTF-8/);
  assert.match(payload.body, /Content-Type: text\/csv; charset=UTF-8/);
  assert.match(payload.body, /"mimeType":"text\/csv"/);
});

test('buildInquiryGmailMimeMessage strips CRLF headers and encodes readable UTF-8 base64url MIME', () => {
  const raw = buildInquiryGmailMimeMessage({
    toEmail: 'owner@example.com\r\nBcc: attacker@evil.example',
    subject: 'New Inquiries\nInjected: yes',
    inquiries: [SAMPLE_INQUIRIES[0]],
  });

  const normalized = raw.replace(/-/g, '+').replace(/_/g, '/');
  const decoded = Buffer.from(normalized, 'base64').toString('utf8');
  assert.match(decoded, /^To: owner@example\.com Bcc: attacker@evil\.example\r\n/);
  assert.match(decoded, /\r\nSubject: New Inquiries Injected: yes\r\n/);
  assert.match(decoded, /Name: Salim Al Harthy/);
  assert.match(decoded, /Service: AC Maintenance/);
});

const SAMPLE_JOB_APPLICATIONS: JobApplicationRecord[] = [
  {
    id: 'job-1',
    fullName: 'Amina Al Hinai',
    nationality: 'Omani',
    omanPresence: 'In Oman',
    email: 'amina@example.om',
    phone: '+96891234567',
    location: 'Muscat',
    visaStatus: 'Omani National',
    position: 'Full-Stack Web & React Developer',
    experienceYears: '2–4 Years (Mid-Level)',
    portfolioUrl: 'https://amina.dev',
    coverNote: 'React & bilingual TypeScript systems.',
    cvOriginalName: 'Amina_CV.pdf',
    cvMimeType: 'application/pdf',
    cvSizeBytes: 184320,
    cvStoredFileName: 'uuid-job-1.pdf',
    status: 'shortlisted',
    createdAt: '2026-12-10T12:00:00.000Z',
  },
];

test('formatJobApplicationsCsv and buildJobApplicationDrivePayload format candidates cleanly', () => {
  const csv = formatJobApplicationsCsv(SAMPLE_JOB_APPLICATIONS);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^"ID","Date","Full Name","Nationality","In \/ Outside Oman","Position"/);
  assert.match(lines[1], /"Amina Al Hinai"/);
  assert.match(lines[1], /"Omani"/);
  assert.match(lines[1], /"In Oman"/);
  assert.match(lines[1], /"Amina_CV\.pdf"/);

  const drivePayload = buildJobApplicationDrivePayload(SAMPLE_JOB_APPLICATIONS, '2026-12-10');
  assert.equal(drivePayload.fileName, 'Apex-Job-Applications-2026-12-10-Amina_Al_Hinai.csv');
  assert.match(drivePayload.body, /Apex-Job-Applications-2026-12-10-Amina_Al_Hinai\.csv/);

  const rawMime = buildJobApplicationGmailMimeMessage({
    toEmail: 'hr@apex.om',
    subject: 'Candidate Review',
    applications: SAMPLE_JOB_APPLICATIONS,
    attachment: {
      fileName: 'Amina_CV.pdf',
      mimeType: 'application/pdf',
      base64Data: 'JVBERi0xLjcgCg==',
    },
  });
  const decoded = Buffer.from(rawMime.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  assert.match(decoded, /Nationality: Omani/);
  assert.match(decoded, /Residency: In Oman/);
  assert.match(decoded, /Position: Full-Stack Web & React Developer/);
  assert.match(decoded, /CV Uploaded: Amina_CV\.pdf/);
  assert.match(decoded, /Content-Type: multipart\/mixed/);
  assert.match(decoded, /filename="Amina_CV\.pdf"/);

  const parsedDataUrl = extractBase64FromDataUrl('data:application/pdf;base64,JVBERi0xLjc=');
  assert.equal(parsedDataUrl?.mimeType, 'application/pdf');
  const cvDrive = buildBinaryDrivePayload({
    fileName: 'Amina_CV.pdf',
    mimeType: 'application/pdf',
    base64Data: parsedDataUrl?.base64Data || '',
  });
  assert.match(cvDrive.body, /Content-Transfer-Encoding: base64/);
  assert.match(cvDrive.body, /"name":"Amina_CV\.pdf"/);
});

