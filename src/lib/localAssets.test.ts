import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLocalAssetUrl } from './localAssets';

test('resolveLocalAssetUrl resolves known /src/assets/images filename from asset map', () => {
  const mockAssets = new Map<string, string>([
    ['service_logo_brand_studio_1796412588242.jpg', '/assets/service_logo_brand_studio-abc123.jpg'],
    ['showcase_creative_media_reel_1796412591002.jpg', '/assets/showcase_creative_media_reel-xyz789.jpg'],
  ]);

  assert.equal(
    resolveLocalAssetUrl('/src/assets/images/service_logo_brand_studio_1796412588242.jpg', mockAssets),
    '/assets/service_logo_brand_studio-abc123.jpg',
  );
  assert.equal(
    resolveLocalAssetUrl('/src/assets/images/showcase_creative_media_reel_1796412591002.jpg?v=1', mockAssets),
    '/assets/showcase_creative_media_reel-xyz789.jpg',
  );
});

test('resolveLocalAssetUrl leaves uploads, https URLs, and unknown filenames intact', () => {
  const mockAssets = new Map<string, string>();
  assert.equal(resolveLocalAssetUrl('/uploads/custom.png', mockAssets), '/uploads/custom.png');
  assert.equal(resolveLocalAssetUrl('https://example.com/photo.jpg', mockAssets), 'https://example.com/photo.jpg');
  assert.equal(
    resolveLocalAssetUrl('/src/assets/images/missing.jpg', mockAssets),
    '/src/assets/images/missing.jpg',
  );
  assert.equal(resolveLocalAssetUrl('', mockAssets), '');
});
