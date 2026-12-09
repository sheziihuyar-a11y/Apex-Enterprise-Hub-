import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  getNextThemePreference,
  parseStoredThemePreference,
  resolveTheme,
} from './theme';

test('THEME_STORAGE_KEY is non-empty constant', () => {
  assert.equal(THEME_STORAGE_KEY, 'apex-theme-preference');
});

test('parseStoredThemePreference validates allowed values and defaults to system', () => {
  assert.equal(parseStoredThemePreference('dark'), 'dark');
  assert.equal(parseStoredThemePreference('light'), 'light');
  assert.equal(parseStoredThemePreference('system'), 'system');
  assert.equal(parseStoredThemePreference(null), 'system');
  assert.equal(parseStoredThemePreference(undefined), 'system');
  assert.equal(parseStoredThemePreference('sepia'), 'system');
});

test('resolveTheme respects system detection when preference is system', () => {
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
});

test('resolveTheme respects manual overrides regardless of system scheme', () => {
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('light', true), 'light');
});

test('getNextThemePreference cycles cleanly system -> light -> dark -> system', () => {
  assert.equal(getNextThemePreference('system'), 'light');
  assert.equal(getNextThemePreference('light'), 'dark');
  assert.equal(getNextThemePreference('dark'), 'system');
});
