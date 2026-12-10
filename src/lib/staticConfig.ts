/**
 * Zero-Node configuration helpers for Cloudflare Pages static deployments.
 * Reads configuration exclusively from Vite environment variables (VITE_*)
 * and optional Admin Settings overrides without hardcoding secrets in source.
 */

export const APPS_SCRIPT_STORAGE_KEY = 'apex_apps_script_url_v1';

interface ViteImportMetaEnv {
  VITE_ADMIN_PASSWORD?: string;
  VITE_GOOGLE_APPS_SCRIPT_URL?: string;
}

function getDefaultViteEnv(): ViteImportMetaEnv {
  try {
    return (
      (import.meta as unknown as { env?: ViteImportMetaEnv }).env || {}
    );
  } catch {
    return {};
  }
}

export function getConfiguredStaticAdminPassword(
  envOverride?: ViteImportMetaEnv,
): string {
  const env = envOverride ?? getDefaultViteEnv();
  return (env.VITE_ADMIN_PASSWORD || '').trim();
}

export function hasConfiguredStaticAdminPassword(
  envOverride?: ViteImportMetaEnv,
): boolean {
  return getConfiguredStaticAdminPassword(envOverride).length > 0;
}

/**
 * Constant-time string equality comparison to avoid timing leaks on passcode checks.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

export function verifyStaticAdminPassword(
  candidate: string,
  envOverride?: ViteImportMetaEnv,
): boolean {
  const expected = getConfiguredStaticAdminPassword(envOverride);
  if (!expected) return false;
  return constantTimeEqual(candidate.trim(), expected);
}

export function isValidAppsScriptUrl(rawUrl?: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'script.google.com' ||
      host === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

export function getConfiguredAppsScriptUrl(
  envOverride?: ViteImportMetaEnv,
): string {
  // Check explicit browser-level override first (set in Admin Settings), then Vite env var.
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(APPS_SCRIPT_STORAGE_KEY) || '';
      if (isValidAppsScriptUrl(saved)) {
        return saved.trim();
      }
    }
  } catch {
    // ignore storage errors
  }

  const env = envOverride ?? getDefaultViteEnv();
  const fromEnv = (env.VITE_GOOGLE_APPS_SCRIPT_URL || '').trim();
  return isValidAppsScriptUrl(fromEnv) ? fromEnv : '';
}

export function saveCustomAppsScriptUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (typeof window === 'undefined' || !window.localStorage) return false;
  if (!trimmed) {
    window.localStorage.removeItem(APPS_SCRIPT_STORAGE_KEY);
    return true;
  }
  if (!isValidAppsScriptUrl(trimmed)) {
    return false;
  }
  window.localStorage.setItem(APPS_SCRIPT_STORAGE_KEY, trimmed);
  return true;
}
