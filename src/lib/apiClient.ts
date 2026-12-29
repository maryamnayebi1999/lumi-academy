const rawBase =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? String(import.meta.env.VITE_API_BASE_URL).trim().replace(/\/+$/, '')
    : '';

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return rawBase ? `${rawBase}${cleanPath}` : cleanPath;
}

export function aiUnavailableMessage(lang: 'fa' | 'en' = 'fa'): string {
  return lang === 'fa'
    ? 'سرور هوش مصنوعی (Gemini) روی میزبانی استاتیک گیت‌هاب در دسترس نیست. می‌توانید از نسخه آنلاین AI Studio استفاده کنید، یا از بخش «جستجوی زنده علمی / پل هوش مصنوعی خارجی» استفاده نمایید (یا در صورت داشتن سرور بک‌اند، مقدار VITE_API_BASE_URL را هنگام بیلد تنظیم کنید).'
    : 'The server-side Gemini AI backend is unavailable on static hosting (such as GitHub Pages). Use the hosted AI Studio app, use Live Scientific Web Search / External AI Bridge, or set VITE_API_BASE_URL during build to connect a deployed backend.';
}

export interface ApiJsonResult<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  noBackend: boolean;
  error?: string;
}

export async function apiFetchJson<T = any>(
  path: string,
  init?: RequestInit,
  lang: 'fa' | 'en' = 'fa'
): Promise<ApiJsonResult<T>> {
  try {
    const resp = await fetch(apiUrl(path), init);
    const ct = resp.headers.get('content-type') || '';
    const isJson = ct.includes('application/json');

    // On GitHub Pages / static hosts, missing /api/* routes return 404/405 or HTML (index.html)
    if (!isJson) {
      return {
        ok: false,
        status: resp.status,
        data: null,
        noBackend: true,
        error: aiUnavailableMessage(lang),
      };
    }

    const data = await resp.json().catch(() => null);
    if (!resp.ok) {
      return {
        ok: false,
        status: resp.status,
        data,
        noBackend: resp.status === 404 || resp.status === 405,
        error:
          data?.error ||
          (resp.status === 404 || resp.status === 405 ? aiUnavailableMessage(lang) : `HTTP ${resp.status}`),
      };
    }

    return { ok: true, status: resp.status, data, noBackend: false };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: null,
      noBackend: true,
      error: aiUnavailableMessage(lang) || err?.message,
    };
  }
}

export async function checkAiHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  const res = await apiFetchJson<{ ok?: boolean; aiConfigured?: boolean }>('/api/health');
  if (res.ok && res.data) {
    return { ok: Boolean(res.data.ok), aiConfigured: Boolean(res.data.aiConfigured) };
  }
  return { ok: false, aiConfigured: false };
}
