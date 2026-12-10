import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearLocalFallbackStoreForTest,
  deleteLocalInquiry,
  deleteLocalJobApplication,
  getLocalCvDataUrl,
  listLocalInquiries,
  listLocalJobApplications,
  loadLocalSiteContent,
  saveLocalInquiry,
  saveLocalJobApplication,
  saveLocalSiteContent,
  updateLocalInquiryStatus,
  updateLocalJobApplicationStatus,
} from './localFallbackStore';
import { DEFAULT_SITE_CONTENT } from '../data/defaultCms';

test('localFallbackStore persists, updates, and deletes inquiries without Node backend', () => {
  clearLocalFallbackStoreForTest();
  assert.equal(listLocalInquiries().length, 0);

  const saved = saveLocalInquiry({
    fullName: 'Salim Al Harthy',
    companyName: 'Muscat Trade LLC',
    email: 'salim@muscattrade.om',
    phone: '+968 9870 7130',
    serviceCategory: 'AC Maintenance',
    preferredContactMethod: 'WhatsApp',
    projectDetails: 'Annual HVAC servicing across 3 floors in Muscat.',
  });
  assert.ok(saved.id.startsWith('local-inq-'));
  assert.equal(saved.status, 'new');
  assert.equal(listLocalInquiries().length, 1);

  const updated = updateLocalInquiryStatus(saved.id, 'contacted');
  assert.equal(updated?.status, 'contacted');
  assert.equal(listLocalInquiries()[0].status, 'contacted');

  deleteLocalInquiry(saved.id);
  assert.equal(listLocalInquiries().length, 0);
});

test('localFallbackStore persists job applications and CV data URLs without Node backend', async () => {
  clearLocalFallbackStoreForTest();

  const cvData = `data:application/pdf;base64,${Buffer.from('%PDF-1.7\n1 0 obj\n', 'utf8').toString('base64')}`;
  const saved = await saveLocalJobApplication(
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
      coverNote: 'Built bilingual React dashboards.',
      cvOriginalName: 'Amina_CV.pdf',
      cvSizeBytes: 12000,
    },
    cvData,
  );

  assert.ok(saved.id.startsWith('local-job-'));
  assert.equal(listLocalJobApplications().length, 1);
  assert.equal(await getLocalCvDataUrl(saved.id), cvData);

  const updated = updateLocalJobApplicationStatus(saved.id, 'shortlisted');
  assert.equal(updated?.status, 'shortlisted');

  await deleteLocalJobApplication(saved.id);
  assert.equal(listLocalJobApplications().length, 0);
  assert.equal(await getLocalCvDataUrl(saved.id), null);
});

test('localFallbackStore persists CMS content locally when running without Node backend', () => {
  clearLocalFallbackStoreForTest();
  assert.equal(loadLocalSiteContent(), null);
  saveLocalSiteContent(DEFAULT_SITE_CONTENT);
  const loaded = loadLocalSiteContent();
  assert.equal(loaded?.contactInfo.email, DEFAULT_SITE_CONTENT.contactInfo.email);
});
