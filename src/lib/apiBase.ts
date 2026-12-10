export function normalizeApiBase(rawBase?: string): string {
  const trimmed = (rawBase || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/+$/, '');
}

function getConfiguredApiBase(overrideBase?: string): string {
  if (overrideBase !== undefined) {
    return normalizeApiBase(overrideBase);
  }
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return normalizeApiBase(viteEnv?.VITE_API_BASE_URL);
}

export function apiUrl(path: string, overrideBase?: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getConfiguredApiBase(overrideBase);
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function wsApiUrl(path: string, overrideBase?: string, locationOverride?: { protocol: string; host: string }): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getConfiguredApiBase(overrideBase);
  if (base) {
    if (base.startsWith('https://')) {
      return `wss://${base.slice('https://'.length)}${normalizedPath}`;
    }
    if (base.startsWith('http://')) {
      return `ws://${base.slice('http://'.length)}${normalizedPath}`;
    }
  }
  const loc = locationOverride || (typeof window !== 'undefined' ? window.location : { protocol: 'https:', host: 'localhost:3000' });
  const wsProto = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProto}//${loc.host}${normalizedPath}`;
}

export async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
