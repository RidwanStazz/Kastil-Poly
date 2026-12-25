const SERVER_URL_STORAGE_KEY = 'kastil_poly_server_url';

/**
 * Reads an optional custom server base URL from localStorage (used for mobile APK builds).
 * Defaults to '' so Cloudflare Pages automatically routes to same-origin /api/...
 * Never uses import.meta.env.
 */
export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(SERVER_URL_STORAGE_KEY)?.trim() ?? '';
    if (!raw) return '';
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return raw.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function setCustomApiBaseUrl(url: string): string {
  if (typeof window === 'undefined') return '';
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) {
    window.localStorage.removeItem(SERVER_URL_STORAGE_KEY);
    return '';
  }
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('URL harus dimulai dengan http:// atau https://');
  }
  const normalized = trimmed;
  window.localStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);
  return normalized;
}

export function resetApiBaseUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SERVER_URL_STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}

export function buildApiUrl(path: string): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

export const API_BASE_URL = getApiBaseUrl();
export { SERVER_URL_STORAGE_KEY };
