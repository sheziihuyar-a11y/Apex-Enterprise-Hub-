/**
 * Static client configuration helpers for Apex Enterprise Hub.
 * Reads environment variables (VITE_*) and provides local fallbacks.
 */

export const APPS_SCRIPT_STORAGE_KEY = 'apex_apps_script_url_v1';
export const GEMINI_API_STORAGE_KEY = 'apex_gemini_api_key';

interface ViteImportMetaEnv {
  VITE_ADMIN_PASSWORD?: string;
  VITE_GOOGLE_APPS_SCRIPT_URL?: string;
  VITE_GEMINI_API_KEY?: string;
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

export function getConfiguredGeminiApiKey(): string {
  const fromEnv = (getDefaultViteEnv().VITE_GEMINI_API_KEY || '').trim();
  if (fromEnv) return fromEnv;
  if (typeof window === 'undefined' || !window.localStorage) return '';
  return (window.localStorage.getItem(GEMINI_API_STORAGE_KEY) || '').trim();
}

export function saveCustomGeminiApiKey(key: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const trimmed = key.trim();
  if (!trimmed) {
    window.localStorage.removeItem(GEMINI_API_STORAGE_KEY);
  } else {
    window.localStorage.setItem(GEMINI_API_STORAGE_KEY, trimmed);
  }
}
