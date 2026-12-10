import test from 'node:test';
import assert from 'node:assert/strict';
import { apiUrl, normalizeApiBase, parseJsonSafe, wsApiUrl } from './apiBase';

test('normalizeApiBase trims spaces and trailing slashes cleanly', () => {
  assert.equal(normalizeApiBase(''), '');
  assert.equal(normalizeApiBase('  https://api.example.com///  '), 'https://api.example.com');
});

test('apiUrl builds same-origin or configured backend URLs cleanly', () => {
  assert.equal(apiUrl('/api/inquiries', ''), '/api/inquiries');
  assert.equal(apiUrl('api/content', 'https://backend.example.com/'), 'https://backend.example.com/api/content');
});

test('wsApiUrl converts HTTP/HTTPS API bases into WS/WSS URLs or uses current host', () => {
  assert.equal(
    wsApiUrl('/api/live-voice?mode=concierge', 'https://backend.example.com/'),
    'wss://backend.example.com/api/live-voice?mode=concierge',
  );
  assert.equal(
    wsApiUrl('/api/live-voice?mode=concierge', 'http://localhost:3000'),
    'ws://localhost:3000/api/live-voice?mode=concierge',
  );
  assert.equal(
    wsApiUrl('/api/live-voice', '', { protocol: 'https:', host: 'apex.pages.dev' }),
    'wss://apex.pages.dev/api/live-voice',
  );
});

test('parseJsonSafe returns null for HTML SPA fallback responses and parses JSON cleanly', async () => {
  const htmlRes = new Response('<!doctype html><html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
  assert.equal(await parseJsonSafe(htmlRes), null);

  const jsonRes = new Response(JSON.stringify({ id: '123' }), {
    status: 201,
    headers: { 'content-type': 'application/json' },
  });
  assert.deepEqual(await parseJsonSafe<{ id: string }>(jsonRes), { id: '123' });
});
