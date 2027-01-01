export function apiUrl(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

export function aiUnavailableMessage(lang: 'fa' | 'en' = 'fa'): string {
  return lang === 'fa'
    ? 'هوش مصنوعی فقط روی سرور AI Studio اجرا می‌شود و روی نسخه استاتیک گیت‌هاب فعال نیست. برای استفاده از هوش مصنوعی، نسخه AI Studio را باز کنید.'
    : 'AI runs exclusively on the AI Studio server and is disabled on static GitHub hosting. Open the AI Studio app to use AI features.';
}

export interface ApiJsonResult<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  noBackend: boolean;
  error?: string;
}

function isStaticGithubHost(): boolean {
  return typeof window !== 'undefined' && /github\.io$/i.test(window.location.hostname || '');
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

    // On GitHub Pages / static hosts, missing /api/* routes return 404/405 or HTTP 200 HTML (index.html)
    if (!isJson) {
      if (resp.status === 404 || resp.status === 405 || resp.status === 200 || isStaticGithubHost()) {
        return {
          ok: false,
          status: resp.status,
          data: null,
          noBackend: true,
          error: aiUnavailableMessage(lang),
        };
      }
      return {
        ok: false,
        status: resp.status,
        data: null,
        noBackend: false,
        error:
          lang === 'fa'
            ? `پاسخ‌گویی سرور هوش مصنوعی موقتاً زمان‌بر شد یا خطای موقت داد (کد ${resp.status}). لطفاً دوباره تلاش کنید.`
            : `The AI server timed out or returned a temporary error (HTTP ${resp.status}). Please retry.`,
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
    const onGithub = isStaticGithubHost();
    return {
      ok: false,
      status: 0,
      data: null,
      noBackend: onGithub,
      error: onGithub
        ? aiUnavailableMessage(lang)
        : lang === 'fa'
        ? 'ارتباط با سرور هوش مصنوعی قطع شد یا زمان پاسخ به پایان رسید. لطفاً دوباره تلاش کنید.'
        : err?.message || 'Connection to the AI server timed out or was interrupted. Please retry.',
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
