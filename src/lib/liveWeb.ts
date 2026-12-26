export interface LiveSource {
  url: string;
  title: string;
  snippet?: string;
  meta?: string;
}

export interface SmartChatReply {
  text: string;
  sources: LiveSource[];
  webGrounded: boolean;
  mode: 'ai+web' | 'ai' | 'web-only' | 'error';
  modelUsed?: string;
}

function stripHtml(s: string): string {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const FA_TO_SCI: Array<[RegExp, string]> = [
  [/دیابت|قند خون/g, 'diabetes mellitus'],
  [/سرپایی/g, 'outpatient'],
  [/اورژانس|بحران/g, 'emergency DKA HHS'],
  [/فشار\s*خون|پرفشاری/g, 'hypertension guidelines'],
  [/شوک\s*سپتیک|سپسیس/g, 'septic shock sepsis'],
  [/سوختگی/g, 'burns fluid resuscitation'],
  [/بارداری|حاملگی/g, 'pregnancy medication safety'],
  [/تخمدان\s*پلی[\s‌]*کیستیک/g, 'PCOS polycystic ovary syndrome'],
  [/فیلر|ژل/g, 'dermal filler'],
  [/هیالورونیک/g, 'hyaluronic acid'],
  [/انسداد\s*عروقی|ایسکمی/g, 'vascular occlusion'],
  [/هیالورونیداز/g, 'hyaluronidase'],
  [/بوتاکس|سم\s*بوتولینوم/g, 'botulinum toxin'],
  [/سلول[\s‌]*های?\s*بنیادی/g, 'stem cells mesenchymal'],
  [/ترمیم\s*زخم|بازسازی\s*پوست/g, 'wound healing skin regeneration'],
  [/سرطان|ملانوما/g, 'cancer melanoma'],
  [/هوش\s*مصنوعی/g, 'artificial intelligence clinical'],
  [/پایتون/g, 'python data science'],
];

function extractScientificQuery(raw: string): string {
  const s = String(raw || '').trim().replace(/\//g, ' ');
  if (!s) return '';
  const mapped: string[] = [];
  for (const [re, en] of FA_TO_SCI) {
    if (re.test(s)) mapped.push(en);
  }
  const hasDiabetes = /دیابت|قند\s*خون|diabet/i.test(s);
  const latin = (s.match(/[A-Za-z][A-Za-z0-9._+-]{1,}|20[2-3][0-9]/g) || [])
    .filter((w) => !/^(medicine|aesthetic|biomedical|ai|programming|english|spanish|career|and|the|for|with|from)$/i.test(w))
    .map((w) => (w.toUpperCase() === 'ADA' && hasDiabetes ? 'American Diabetes Association Standards of Care' : w));
  const combined = [...new Set([...mapped, ...latin])].join(' ').trim();
  return combined.length >= 4 ? combined.slice(0, 180) : s.slice(0, 180);
}

// CORS-safe direct internet scientific & encyclopedic search (works even on static GitHub Pages)
export async function searchLiveInternetClient(query: string): Promise<{
  sources: LiveSource[];
  summaryMarkdown: string;
}> {
  const q = extractScientificQuery(query.trim().slice(0, 240));
  if (!q) return { sources: [], summaryMarkdown: '' };

  const seen = new Set<string>();
  const sources: LiveSource[] = [];
  const push = (s: LiveSource) => {
    if (!s.url || seen.has(s.url)) return;
    seen.add(s.url);
    sources.push(s);
  };

  const [epmc, crossref, wiki] = await Promise.allSettled([
    fetch(
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&pageSize=3&resultType=core`
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(`https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=3`).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&origin=*&srlimit=2`
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (epmc.status === 'fulfilled' && epmc.value?.resultList?.result) {
    for (const r of epmc.value.resultList.result.slice(0, 3)) {
      const title = stripHtml(r.title || '');
      const url = r.pmid ? `https://europepmc.org/article/MED/${r.pmid}` : r.doi ? `https://doi.org/${r.doi}` : '';
      const snippet = stripHtml(r.abstractText || '').slice(0, 280);
      const meta = [r.journalTitle, r.pubYear, r.doi ? `DOI:${r.doi}` : r.pmid ? `PMID:${r.pmid}` : '']
        .filter(Boolean)
        .join(' · ');
      if (title && url) push({ url, title, snippet, meta });
    }
  }

  if (crossref.status === 'fulfilled' && crossref.value?.message?.items) {
    for (const item of crossref.value.message.items.slice(0, 3)) {
      const title = stripHtml(Array.isArray(item.title) ? item.title[0] : item.title || '');
      const doi = item.DOI;
      const url = doi ? `https://doi.org/${doi}` : item.URL || '';
      const year = item.published?.['date-parts']?.[0]?.[0] || '';
      const journal = Array.isArray(item['container-title']) ? item['container-title'][0] : '';
      if (title && url) push({ url, title, meta: [journal, year, doi ? `DOI:${doi}` : ''].filter(Boolean).join(' · ') });
    }
  }

  if (wiki.status === 'fulfilled' && wiki.value?.query?.search) {
    for (const w of wiki.value.query.search.slice(0, 2)) {
      const title = stripHtml(w.title || '');
      const snippet = stripHtml(w.snippet || '');
      const url = `https://en.wikipedia.org/?curid=${w.pageid}`;
      if (title) push({ url, title: `${title} — Wikipedia`, snippet, meta: 'Wikipedia' });
    }
  }

  const lines = sources.map(
    (s, i) => `${i + 1}. **${s.title}**${s.meta ? ` (${s.meta})` : ''}${s.snippet ? `\n   ${s.snippet}...` : ''}`
  );
  return { sources, summaryMarkdown: lines.join('\n\n') };
}

export async function runServerOrClientWebSearch(query: string): Promise<{
  sources: LiveSource[];
  summaryMarkdown: string;
}> {
  try {
    const resp = await fetch('/api/web/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const ct = resp.headers.get('content-type') || '';
    if (resp.ok && ct.includes('application/json')) {
      const data = await resp.json();
      const sources: LiveSource[] = Array.isArray(data?.sources) ? data.sources : [];
      const lines = sources.map(
        (s, i) => `${i + 1}. **${s.title}**${s.meta ? ` (${s.meta})` : ''}${s.snippet ? `\n   ${s.snippet}...` : ''}`
      );
      return { sources, summaryMarkdown: lines.join('\n\n') };
    }
  } catch {
    // Fall through to CORS-safe client web search
  }
  return searchLiveInternetClient(query);
}

export async function askLumiSmart(params: {
  prompt: string;
  context?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  useWebSearch?: boolean;
  lang?: 'fa' | 'en';
  system?: string;
}): Promise<SmartChatReply> {
  const { prompt, context = '', history = [], useWebSearch = true, lang = 'fa', system = '' } = params;
  const fa = lang === 'fa';

  try {
    const resp = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, context, history, useWebSearch, lang, system }),
    });
    const ct = resp.headers.get('content-type') || '';
    if (resp.ok && ct.includes('application/json')) {
      const data = await resp.json();
      return {
        text: data.text || '',
        sources: Array.isArray(data.sources) ? data.sources : [],
        webGrounded: Boolean(data.webGrounded || data.sources?.length),
        mode: useWebSearch ? 'ai+web' : 'ai',
        modelUsed: data.modelUsed,
      };
    }

    // If server AI is unavailable (static GitHub Pages 404 or 503 key unset), perform live internet search fallback
    const errData = ct.includes('application/json') ? await resp.json().catch(() => ({})) : {};
    if (useWebSearch) {
      const web = await runServerOrClientWebSearch(prompt);
      if (web.sources.length > 0) {
        const header = fa
          ? `### نتایج جستجوی زنده علمی از اینترنت (Europe PMC · Crossref · Wikipedia)\n${errData?.error ? `> نکته: سرور Gemini در این محیط در دسترس نبود، بنابراین منابع معتبر علمی مستقیم از اینترنت دریافت شدند.\n` : ''}`
          : `### Live Scientific Internet Search Results (Europe PMC · Crossref · Wikipedia)\n`;
        return {
          text: `${header}\n${web.summaryMarkdown}`,
          sources: web.sources,
          webGrounded: true,
          mode: 'web-only',
        };
      }
    }
    throw new Error(errData?.error || `HTTP ${resp.status}`);
  } catch (err: any) {
    if (useWebSearch) {
      const web = await runServerOrClientWebSearch(prompt);
      if (web.sources.length > 0) {
        return {
          text:
            (fa
              ? '### نتایج جستجوی زنده علمی از اینترنت (Europe PMC · Crossref · Wikipedia)\n\n'
              : '### Live Scientific Internet Results\n\n') + web.summaryMarkdown,
          sources: web.sources,
          webGrounded: true,
          mode: 'web-only',
        };
      }
    }
    return {
      text: err?.message || (fa ? 'خطا در ارتباط با سرور هوش مصنوعی و اینترنت.' : 'Failed to connect to AI & web search.'),
      sources: [],
      webGrounded: false,
      mode: 'error',
    };
  }
}
