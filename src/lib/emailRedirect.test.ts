import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmailLinks,
  getPreferredEmailHref,
  isMobileUserAgent,
} from './emailRedirect';

test('isMobileUserAgent distinguishes Windows/desktop browsers from mobile devices', () => {
  assert.equal(
    isMobileUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
    ),
    false,
  );
  assert.equal(
    isMobileUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    ),
    false,
  );
  assert.equal(
    isMobileUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36',
    ),
    true,
  );
  assert.equal(
    isMobileUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15',
    ),
    true,
  );
});

test('buildEmailLinks builds mailto, Gmail web compose, Outlook web compose, and clipboard text cleanly', () => {
  const links = buildEmailLinks({
    to: 'info@apexenterprisehub.com',
    subject: 'Apex Inquiry: Ali',
    body: 'Hello Apex\nLine 2',
  });

  assert.ok(links.mailtoHref.startsWith('mailto:info@apexenterprisehub.com?subject='));
  assert.ok(
    links.gmailHref.startsWith(
      'https://mail.google.com/mail/?view=cm&fs=1&to=info%40apexenterprisehub.com&su=',
    ),
  );
  assert.ok(
    links.outlookHref.startsWith(
      'https://outlook.live.com/mail/0/deeplink/compose?to=info%40apexenterprisehub.com&subject=',
    ),
  );
  assert.ok(links.copyText.includes('To: info@apexenterprisehub.com'));
  assert.ok(links.copyText.includes('Subject: Apex Inquiry: Ali'));
  assert.ok(links.copyText.includes('Hello Apex\nLine 2'));
});

test('getPreferredEmailHref returns Gmail web compose on Windows PC and mailto on mobile', () => {
  const params = {
    to: 'info@apexenterprisehub.com',
    subject: 'Test',
    body: 'Body text',
  };
  const winUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0';
  const androidUa = 'Mozilla/5.0 (Linux; Android 14) Mobile Safari/537.36';

  assert.ok(getPreferredEmailHref(params, winUa).startsWith('https://mail.google.com/mail/'));
  assert.ok(getPreferredEmailHref(params, androidUa).startsWith('mailto:info@apexenterprisehub.com'));
});
