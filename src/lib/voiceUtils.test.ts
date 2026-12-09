import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveSessionConfig,
  computeRmsLevel,
  downsampleTo16k,
  float32ToPcm16Base64,
  inferRecommendedServiceFromText,
  pcm16Base64ToFloat32,
} from './voiceUtils';

test('PCM16 base64 round-trip preserves mono waveform within quantization bounds', () => {
  const input = new Float32Array([0, 0.5, -0.5, 0.95, -0.95, 1.2, -1.5]);
  const encoded = float32ToPcm16Base64(input);
  assert.ok(encoded.length > 0);
  const decoded = pcm16Base64ToFloat32(encoded);
  assert.equal(decoded.length, input.length);
  assert.ok(Math.abs(decoded[1] - 0.5) < 0.001);
  assert.ok(Math.abs(decoded[2] + 0.5) < 0.001);
  assert.ok(decoded[5] <= 1.0);
  assert.ok(decoded[6] >= -1.0);
});

test('downsampleTo16k reduces 48kHz samples by 3x and leaves 16kHz untouched', () => {
  const sameRate = new Float32Array(160);
  assert.equal(downsampleTo16k(sameRate, 16000), sameRate);

  const src48k = new Float32Array(480);
  for (let i = 0; i < src48k.length; i++) {
    src48k[i] = Math.sin((2 * Math.PI * i) / 48);
  }
  const resampled = downsampleTo16k(src48k, 48000);
  assert.equal(resampled.length, 160);
});

test('computeRmsLevel returns bounded [0, 1] signal amplitude', () => {
  assert.equal(computeRmsLevel(new Float32Array(0)), 0);
  assert.equal(computeRmsLevel(new Float32Array([0, 0, 0])), 0);
  const loud = computeRmsLevel(new Float32Array([0.8, -0.8, 0.8, -0.8]));
  assert.equal(loud, 1);
  const moderate = computeRmsLevel(new Float32Array([0.1, -0.1, 0.1, -0.1]));
  assert.ok(moderate > 0.2 && moderate < 0.5);
});

test('buildLiveSessionConfig produces compliant gemini-4-live and gemini-4-live-translate configs', () => {
  const concierge = buildLiveSessionConfig({
    mode: 'concierge',
    language: 'en',
    targetLanguageCode: 'ar',
    voiceName: 'Kore',
    companyContext: 'Muscat HQ',
  });
  assert.equal(concierge.model, 'gemini-4-live');
  assert.deepEqual(concierge.config.responseModalities, ['AUDIO']);
  assert.equal(concierge.config.speechConfig?.voiceConfig.prebuiltVoiceConfig.voiceName, 'Kore');
  assert.ok(concierge.config.systemInstruction?.includes('Muscat HQ'));
  assert.equal(concierge.config.translationConfig, undefined);

  const translateMirror = buildLiveSessionConfig({
    mode: 'translate',
    language: 'en',
    targetLanguageCode: 'ar',
    voiceName: 'mirror',
    companyContext: 'Should be ignored',
  });
  assert.equal(translateMirror.model, 'gemini-4-live-translate');
  assert.deepEqual(translateMirror.config.responseModalities, ['AUDIO']);
  assert.deepEqual(translateMirror.config.translationConfig, {
    targetLanguageCode: 'ar',
    echoTargetLanguage: false,
  });
  // Must omit tools, thinkingConfig, systemInstruction, and mirror voice omits speechConfig
  assert.equal(translateMirror.config.systemInstruction, undefined);
  assert.equal(translateMirror.config.speechConfig, undefined);

  const translatePreset = buildLiveSessionConfig({
    mode: 'translate',
    language: 'ar',
    targetLanguageCode: 'invalid-code',
    voiceName: 'Zephyr',
    companyContext: '',
  });
  assert.equal(translatePreset.config.translationConfig?.targetLanguageCode, 'en');
  assert.equal(
    translatePreset.config.speechConfig?.voiceConfig.prebuiltVoiceConfig.voiceName,
    'Zephyr',
  );
});

test('inferRecommendedServiceFromText maps service keywords cleanly', () => {
  assert.equal(inferRecommendedServiceFromText('We need AC maintenance in Muscat'), 'AC Maintenance');
  assert.equal(inferRecommendedServiceFromText('نحتاج تصميم شعار وهوية'), 'Logo & Branding');
  assert.equal(inferRecommendedServiceFromText('Hello there'), '');
});
