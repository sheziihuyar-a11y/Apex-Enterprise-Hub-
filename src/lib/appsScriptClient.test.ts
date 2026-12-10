import test from 'node:test';
import assert from 'node:assert/strict';
import {
  constantTimeEqual,
  getConfiguredAppsScriptUrl,
  getConfiguredStaticAdminPassword,
  hasConfiguredStaticAdminPassword,
  isValidAppsScriptUrl,
  verifyStaticAdminPassword,
} from './staticConfig.ts';
import {
  buildAppsScriptJobPayload,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  submitToAppsScript,
} from './appsScriptClient.ts';

test('staticConfig reads VITE_ADMIN_PASSWORD from env without hardcoding defaults', () => {
  assert.equal(getConfiguredStaticAdminPassword({}), '');
  assert.equal(hasConfiguredStaticAdminPassword({}), false);
  assert.equal(verifyStaticAdminPassword('anything', {}), false);

  const mockEnv = { VITE_ADMIN_PASSWORD: '  CF-Env-Pass-2026  ' };
  assert.equal(hasConfiguredStaticAdminPassword(mockEnv), true);
  assert.equal(verifyStaticAdminPassword('CF-Env-Pass-2026', mockEnv), true);
  assert.equal(verifyStaticAdminPassword('wrong-pass', mockEnv), false);
  assert.equal(constantTimeEqual('abc', 'abc'), true);
  assert.equal(constantTimeEqual('abc', 'abcd'), false);
});

test('isValidAppsScriptUrl only allows HTTPS Google Apps Script web app URLs', () => {
  assert.equal(
    isValidAppsScriptUrl('https://script.google.com/macros/s/AKfycbxTestId/exec'),
    true,
  );
  assert.equal(
    isValidAppsScriptUrl('https://script.googleusercontent.com/macros/echo?user=1'),
    true,
  );
  assert.equal(isValidAppsScriptUrl('http://script.google.com/macros/s/abc/exec'), false);
  assert.equal(isValidAppsScriptUrl('https://evil.example.com/hook'), false);
  assert.equal(isValidAppsScriptUrl(''), false);

  assert.equal(
    getConfiguredAppsScriptUrl({
      VITE_GOOGLE_APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbxEnv/exec',
    }),
    'https://script.google.com/macros/s/AKfycbxEnv/exec',
  );
  assert.equal(
    getConfiguredAppsScriptUrl({
      VITE_GOOGLE_APPS_SCRIPT_URL: 'https://invalid.example.com/webhook',
    }),
    '',
  );
});

test('buildAppsScriptJobPayload extracts CV base64 and mimeType cleanly', () => {
  const payload = buildAppsScriptJobPayload(
    {
      id: 'app-123',
      submittedAt: '2026-12-10T10:00:00Z',
      source: 'careers_page',
      fullName: 'Salma Al-Busaidi',
      nationality: 'Omani',
      omanPresence: 'In Oman',
      location: 'Muscat',
      visaStatus: 'Omani Citizen (No Visa Required)',
      email: 'salma@example.com',
      phone: '+96891234567',
      position: 'MEP & Civil Engineer',
      experienceYears: '5-8 years',
      portfolioUrl: '',
      coverNote: 'Experienced engineer',
      cvOriginalName: 'salma-cv.pdf',
      cvSizeBytes: 1200,
    },
    'data:application/pdf;base64,JVBERi0xLjcK',
  );

  assert.equal(payload.action, 'job_application');
  assert.equal(payload.cvMimeType, 'application/pdf');
  assert.equal(payload.cvBase64, 'JVBERi0xLjcK');
});

test('submitToAppsScript sends CORS-simple text/plain JSON POST and falls back to no-cors when needed', async () => {
  const seenCalls: Array<{ url: string; init?: RequestInit }> = [];

  const corsOk = await submitToAppsScript(
    {
      action: 'inquiry',
      id: 'inq-1',
      submittedAt: '2026-12-10T10:00:00Z',
      source: 'contact_form',
      fullName: 'Tariq',
      email: 'tariq@example.com',
      phone: '+96899112233',
      serviceCategory: 'Manpower & Warehousing',
      preferredContactMethod: 'WhatsApp',
      projectDetails: 'Warehouse crew needed',
    },
    'https://script.google.com/macros/s/AKfycbxValid/exec',
    async (url, init) => {
      seenCalls.push({ url: String(url), init });
      return new Response(JSON.stringify({ ok: true, message: 'Logged row' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  );

  assert.equal(corsOk.configured, true);
  assert.equal(corsOk.delivered, true);
  assert.equal(corsOk.mode, 'cors');
  assert.equal(corsOk.scriptMessage, 'Logged row');
  assert.equal(seenCalls[0]?.init?.headers && (seenCalls[0].init.headers as Record<string, string>)['Content-Type'], 'text/plain;charset=utf-8');

  let attempt = 0;
  const fallbackOk = await submitToAppsScript(
    { action: 'ping', sentAt: '2026-12-10T10:00:00Z' },
    'https://script.google.com/macros/s/AKfycbxValid/exec',
    async (_url, init) => {
      attempt += 1;
      if (attempt === 1) {
        throw new TypeError('CORS redirect blocked');
      }
      assert.equal(init?.mode, 'no-cors');
      return new Response(null, { status: 200 });
    },
  );

  assert.equal(fallbackOk.delivered, true);
  assert.equal(fallbackOk.mode, 'no-cors');
  assert.match(GOOGLE_APPS_SCRIPT_TEMPLATE, /function doPost\(e\)/);
  assert.match(GOOGLE_APPS_SCRIPT_TEMPLATE, /MailApp\.sendEmail/);
});
