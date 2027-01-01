import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  buildFallbackMindMap,
  EducationalImageHit,
  extractLessonImageQuery,
  stripLeakedCodeOrJson,
} from './src/lib/lessonSanitizer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const LEARNER_PROFILE_PROMPT = `
LEARNER PROFILE (LUMI Academy):
- 27-year-old Iranian female General Practitioner (MD background in Iran).
- Target: Internationally competitive physician, biomedical researcher, aesthetic clinician, aiming for a fully funded 2028 PhD in Biomedical Sciences (Europe, Australia, Canada, Switzerland) in stem cells, skin repair, cancer research, and medical AI, alongside AMC, OET Medicine, IELTS Academic, and Oman GP preparation.
- Active Research: "Potentially Harmful Errors in AI-Generated Medical Advice for Patients: A Scoping Review" (PRISMA-ScR / JBI).
- Levels: Medicine (MD/GP graduate), Aesthetic Medicine (prior training in botox, fillers, mesotherapy, meso-gel, PRP -> advancing scientifically), English (Intermediate B1-B2), Programming/Python (Beginner -> systematic step-by-step), Spanish (Beginner -> progressive).

TEACHING & ACCURACY RULES:
- For Persian ('fa') requests: write explanations in clear scientific Persian with English medical/technical terminology in parentheses.
- Never fabricate DOIs, PMIDs, drug doses, guidelines, or completed study history. If uncertain, explicitly mark "نیازمند بررسی در منبع رسمی / Uncertain".
- For Medicine: follow evidence-based structure, always distinguish outpatient vs emergency management, state red flags, and name guideline society + year when known.
- For Aesthetic Medicine: separate scientific evidence from approved product labels and supervised practical training.
`.trim();

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractCitations(interaction: any): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step?.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block?.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann?.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title || ann.url });
            }
          }
        }
      }
    }
  }
  return sources;
}

function handleAiError(res: express.Response, err: any) {
  console.error('[LUMI AI Error]', err?.message || err);
  const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 502;
  res.status(status).json({
    error: err?.message || 'AI request failed. Please verify GEMINI_API_KEY or use Offline JSON Import mode.',
  });
}

function safeJsonParse(raw: string | undefined, fallback?: any) {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function stripHtml(s: string): string {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface LiveWebSource {
  url: string;
  title: string;
  snippet?: string;
  meta?: string;
}

const FA_TO_SCI: Array<[RegExp, string]> = [
  [/دیابت|قند خون/g, 'diabetes mellitus'],
  [/سرپایی/g, 'outpatient'],
  [/اورژانس|بحران/g, 'emergency DKA HHS'],
  [/فشار\s*خون|پرفشاری/g, 'hypertension guidelines'],
  [/شوک\s*سپتیک|سپسیس/g, 'septic shock sepsis'],
  [/سوختگی/g, 'burns fluid resuscitation'],
  [/بارداری|حاملگی/g, 'pregnancy medication safety'],
  [/سایمتیدین/g, 'cimetidine'],
  [/سرگیجه/g, 'dizziness vertigo'],
  [/سردرد/g, 'headache evaluation'],
  [/تخمدان\s*پلی[\s‌]*کیستیک/g, 'PCOS polycystic ovary syndrome'],
  [/فیلر|ژل/g, 'dermal filler'],
  [/هیالورونیک/g, 'hyaluronic acid'],
  [/انسداد\s*عروقی|ایسکمی/g, 'vascular occlusion'],
  [/هیالورونیداز/g, 'hyaluronidase'],
  [/بوتاکس|سم\s*بوتولینوم/g, 'botulinum toxin'],
  [/مزوتراپی|اسکین\s*بوستر/g, 'mesotherapy skin booster'],
  [/سلول[\s‌]*های?\s*بنیادی/g, 'stem cells mesenchymal'],
  [/ترمیم\s*زخم|بازسازی\s*پوست/g, 'wound healing skin regeneration'],
  [/کلاژن|فیبروبلاست/g, 'collagen fibroblast'],
  [/کشت\s*سلول|استریل/g, 'cell culture'],
  [/سرطان|ملانوما/g, 'cancer melanoma'],
  [/ایمونوتراپی/g, 'cancer immunotherapy'],
  [/هوش\s*مصنوعی/g, 'artificial intelligence clinical'],
  [/خطاهای?\s*مضر|پزشکی/g, 'medical error clinical'],
  [/پایتون/g, 'python data science'],
  [/انگلیسی/g, 'medical english'],
  [/اسپانیایی/g, 'medical spanish'],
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
  if (combined.length >= 4) return combined.slice(0, 180);
  return s.slice(0, 180);
}

async function runLiveWebSearch(query: string, maxPerSource = 3): Promise<{
  summaryText: string;
  sources: LiveWebSource[];
}> {
  const rawQ = String(query || '').trim().slice(0, 240);
  const q = extractScientificQuery(rawQ);
  if (!q) return { summaryText: '', sources: [] };

  const seen = new Set<string>();
  const sources: LiveWebSource[] = [];
  const contextLines: string[] = [];

  const pushSource = (item: LiveWebSource) => {
    if (!item.url || seen.has(item.url)) return;
    seen.add(item.url);
    sources.push(item);
  };

  const [epmcRes, crossrefRes, wikiRes, ddgRes] = await Promise.allSettled([
    fetch(
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&pageSize=${maxPerSource}&resultType=core`,
      { signal: AbortSignal.timeout(5500) }
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=${maxPerSource}`,
      { headers: { 'User-Agent': 'LUMI-Academy/1.0 (mailto:support@lumi.academy)' }, signal: AbortSignal.timeout(5500) }
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=2`,
      { signal: AbortSignal.timeout(4500) }
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`,
      { signal: AbortSignal.timeout(4000) }
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (epmcRes.status === 'fulfilled' && epmcRes.value?.resultList?.result) {
    for (const r of epmcRes.value.resultList.result.slice(0, maxPerSource)) {
      const title = stripHtml(r.title || '');
      const url = r.pmid
        ? `https://europepmc.org/article/MED/${r.pmid}`
        : r.doi
        ? `https://doi.org/${r.doi}`
        : '';
      const abs = stripHtml(r.abstractText || '').slice(0, 420);
      const meta = [r.journalTitle, r.pubYear, r.doi ? `DOI:${r.doi}` : r.pmid ? `PMID:${r.pmid}` : '']
        .filter(Boolean)
        .join(' · ');
      if (title && url) {
        pushSource({ url, title, snippet: abs, meta });
        contextLines.push(`[Europe PMC] ${title} (${meta})\nURL: ${url}${abs ? `\nAbstract: ${abs}` : ''}`);
      }
    }
  }

  if (crossrefRes.status === 'fulfilled' && crossrefRes.value?.message?.items) {
    for (const item of crossrefRes.value.message.items.slice(0, maxPerSource)) {
      const title = stripHtml(Array.isArray(item.title) ? item.title[0] : item.title || '');
      const doi = item.DOI;
      const url = doi ? `https://doi.org/${doi}` : item.URL || '';
      const year = item.published?.['date-parts']?.[0]?.[0] || item.created?.['date-parts']?.[0]?.[0] || '';
      const journal = Array.isArray(item['container-title']) ? item['container-title'][0] : '';
      const meta = [journal, year, doi ? `DOI:${doi}` : ''].filter(Boolean).join(' · ');
      if (title && url) {
        pushSource({ url, title, meta });
        contextLines.push(`[Crossref] ${title} (${meta})\nURL: ${url}`);
      }
    }
  }

  if (wikiRes.status === 'fulfilled' && wikiRes.value?.query?.search) {
    for (const w of wikiRes.value.query.search.slice(0, 2)) {
      const title = stripHtml(w.title || '');
      const snippet = stripHtml(w.snippet || '');
      const url = `https://en.wikipedia.org/?curid=${w.pageid}`;
      if (title) {
        pushSource({ url, title: `${title} — Wikipedia`, snippet, meta: 'Wikipedia' });
        contextLines.push(`[Wikipedia] ${title}: ${snippet}\nURL: ${url}`);
      }
    }
  }

  if (ddgRes.status === 'fulfilled' && ddgRes.value?.AbstractText) {
    const d = ddgRes.value;
    const url = d.AbstractURL || 'https://duckduckgo.com';
    const title = d.Heading || q;
    const snippet = stripHtml(d.AbstractText).slice(0, 360);
    pushSource({ url, title, snippet, meta: d.AbstractSource || 'Web Summary' });
    contextLines.push(`[Web] ${title}: ${snippet}\nURL: ${url}`);
  }

  return {
    summaryText: contextLines.join('\n\n').slice(0, 6500),
    sources: sources.slice(0, 8),
  };
}

async function fetchEducationalImages(rawQuery: string, system = 'medicine', max = 3): Promise<EducationalImageHit[]> {
  const q = extractLessonImageQuery(rawQuery, system);
  if (!q) return [];
  try {
    const apiUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
      `&gsrsearch=${encodeURIComponent(`${q} filetype:bitmap`)}&gsrlimit=10` +
      `&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1024&format=json&origin=*`;
    const resp = await fetch(apiUrl, {
      headers: { 'User-Agent': 'LUMI-Academy/1.0 (https://lumi.academy; support@lumi.academy)' },
      signal: AbortSignal.timeout(5500),
    });
    if (!resp.ok) return [];
    const data: any = await resp.json();
    const pages = Object.values(data?.query?.pages || {}) as any[];
    const hits: EducationalImageHit[] = [];
    for (const p of pages) {
      const info = p?.imageinfo?.[0];
      if (!info) continue;
      const mime = String(info.mime || '');
      if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
      const w = Number(info.width || 0);
      const h = Number(info.height || 0);
      if (w < 420 || h < 260) continue;
      const title = String(p.title || '')
        .replace(/^File:/i, '')
        .replace(/\.(jpg|jpeg|png|webp)$/i, '')
        .replace(/_/g, ' ')
        .trim();
      if (/logo|icon|flag|map|coat of arms|portrait|signature|stamp|seal|diagram_blank|book cover/i.test(title)) {
        continue;
      }
      const url = info.thumburl || info.url;
      if (!url || !/^https:\/\//i.test(url)) continue;
      const artist = stripHtml(info.extmetadata?.Artist?.value || '').slice(0, 70);
      const desc = stripHtml(info.extmetadata?.ImageDescription?.value || '').slice(0, 140);
      hits.push({
        url,
        title: desc && desc.length > 10 && desc.length < 110 ? desc : title,
        attribution: artist ? `Wikimedia Commons · ${artist}` : 'Wikimedia Commons',
        sourceUrl: info.descriptionurl || '',
      });
      if (hits.length >= max) break;
    }
    return hits;
  } catch {
    return [];
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function createInteractionResilient(
  ai: GoogleGenAI,
  params: Record<string, any>,
  preferQuality = false,
  timeoutMs = 42000
): Promise<{ interaction: any; modelUsed: string }> {
  const models = preferQuality
    ? ['gemini-helium', 'gemini-3.5-flash-lite']
    : ['gemini-3.5-flash-lite', 'gemini-helium'];
  let lastErr: any;
  for (const model of models) {
    try {
      const cfg =
        model === 'gemini-helium'
          ? { thinking_level: 'minimal', ...(params.generation_config || {}) }
          : params.generation_config;
      const interaction = await withTimeout(
        ai.interactions.create({
          ...params,
          model,
          ...(cfg ? { generation_config: cfg } : {}),
          store: false,
        }),
        timeoutMs,
        `Model ${model}`
      );
      return { interaction, modelUsed: model };
    } catch (err: any) {
      lastErr = err;
      if (params.tools || params.generation_config) {
        try {
          const { tools: _omitTools, generation_config: _omitCfg, ...bareParams } = params;
          const interaction = await withTimeout(
            ai.interactions.create({
              ...bareParams,
              model,
              ...(model === 'gemini-helium' ? { generation_config: { thinking_level: 'minimal' } } : {}),
              store: false,
            }),
            timeoutMs,
            `Model ${model} retry`
          );
          return { interaction, modelUsed: model };
        } catch (retryErr: any) {
          lastErr = retryErr;
        }
      }
    }
  }
  throw lastErr;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      liveWebSources: ['Europe PMC', 'Crossref', 'Wikipedia'],
    });
  });

  app.post('/api/web/search', async (req, res) => {
    try {
      const q = String(req.body?.query || '').trim();
      if (!q) return res.status(400).json({ error: 'Query is required.' });
      const result = await runLiveWebSearch(q, 4);
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/web/images', async (req, res) => {
    try {
      const q = String(req.body?.query || '').trim();
      const system = String(req.body?.system || 'medicine').trim();
      if (!q) return res.status(400).json({ error: 'Query is required.' });
      const images = await fetchEducationalImages(q, system, Math.min(6, Math.max(1, Number(req.body?.max) || 4)));
      res.json({ images });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. می‌توانید از حالت آفلاین / ورود دستی JSON استفاده کنید یا کلید را در Settings > Secrets قرار دهید.',
      });
    }
    try {
      const {
        prompt,
        context = '',
        history = [],
        useWebSearch = false,
        lang = 'fa',
        system = '',
      } = req.body || {};

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Prompt is required.' });
      }

      const langNote =
        lang === 'fa'
          ? 'پاسخ را به زبان فارسی علمی، جامع، عمیق و مفصل (مثل کتاب مرجع دانشگاهی، نه خلاصه یا تیترهای کوتاه) با تیتر، پاراگراف‌های توضیحی کامل، مثال‌های واقعی و جدول مقایسه Markdown بنویس و اصطلاحات تخصصی را در پرانتز انگلیسی بیاور.'
          : 'Write a thorough, textbook-grade, deeply detailed explanation in English (never brief bullet stubs) using Markdown headings, concrete examples, and comparison tables.';

      const safetyNote =
        system === 'medicine'
          ? 'Distinguish outpatient vs emergency management, highlight red flags, and cite guideline societies accurately without inventing doses.'
          : system === 'aesthetic'
          ? 'Separate evidence-based mechanisms from approved product labels and supervised clinical training; highlight vascular complication precautions.'
          : '';

      const systemInstruction = [
        LEARNER_PROFILE_PROMPT,
        langNote,
        safetyNote,
        context ? `Current learning context:\n${String(context).slice(0, 6000)}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      let webSources: LiveWebSource[] = [];
      let webEvidence = '';
      if (useWebSearch) {
        const searchQuery = `${prompt.trim()} ${system ? system : ''}`.trim();
        const webRes = await runLiveWebSearch(searchQuery, 3);
        webEvidence = webRes.summaryText;
        webSources = webRes.sources;
      }

      const trimmedHistory = Array.isArray(history) ? history.slice(-6) : [];
      const historyBlock = trimmedHistory
        .map((m: any) => `${m.role === 'assistant' ? 'LUMI AI' : 'Student'}: ${String(m.text || '').slice(0, 1200)}`)
        .join('\n');

      const parts = [
        historyBlock ? `Conversation so far:\n${historyBlock}` : '',
        webEvidence ? `Live Internet Evidence Retrieved Now (cite only from these verified URLs/DOIs or established consensus, never invent DOIs):\n${webEvidence}` : '',
        `Student Request: ${prompt.trim()}`,
      ].filter(Boolean);

      const { interaction, modelUsed } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: parts.join('\n\n'),
        system_instruction: systemInstruction,
      });

      const text = interaction.output_text || '';
      const grounded = extractCitations(interaction);
      const mergedSources = [...webSources];
      for (const g of grounded) {
        if (!mergedSources.some((s) => s.url === g.url)) {
          mergedSources.push({ url: g.url, title: g.title || g.url });
        }
      }
      res.json({ text, sources: mergedSources, webGrounded: Boolean(useWebSearch), modelUsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/generate-mindmap', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { topic, notes = '', lang = 'fa' } = req.body || {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Topic is required.' });
      }

      const { interaction } = await createInteractionResilient(ai, {
        input: `Create a detailed, university/physician-grade hierarchical mind map for: "${topic.trim()}".\n${notes ? `Additional context:\n${String(notes).slice(0, 6000)}` : ''}\nLanguage: ${lang === 'fa' ? 'Persian (with accurate English technical terms in parentheses)' : 'English'}.`,
        system_instruction:
          `${LEARNER_PROFILE_PROMPT}
Generate a rich, structured educational mind map:
- 1 central root node with a clear executive summary in "detail".
- 5 to 6 distinct main branches covering: Core Mechanism/Theory, Classification & Comparison, Step-by-Step Protocol/Algorithm, Latest Evidence & Guidelines, Common Pitfalls/Complications, and Practical/Clinical Examples.
- 3 concise, high-yield sub-nodes under EVERY main branch.
- Every node MUST have an informative "detail" (1–2 crisp substantive sentences).
- Include "pearl" (key formula, cutoff, or exam pearl) and "example" (short concrete example) on sub-nodes when relevant.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              id: { type: 'string' },
              label: { type: 'string' },
              detail: { type: 'string' },
              pearl: { type: 'string' },
              color: { type: 'string' },
              children: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    detail: { type: 'string' },
                    pearl: { type: 'string' },
                    example: { type: 'string' },
                    color: { type: 'string' },
                    children: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          label: { type: 'string' },
                          detail: { type: 'string' },
                          pearl: { type: 'string' },
                          example: { type: 'string' },
                        },
                        required: ['id', 'label', 'detail'],
                      },
                    },
                  },
                  required: ['id', 'label', 'detail', 'children'],
                },
              },
            },
            required: ['title', 'id', 'label', 'detail', 'children'],
          },
        },
      });

      const data = safeJsonParse(interaction.output_text);
      if (!data) {
        return res.status(502).json({ error: 'Could not parse generated mind map JSON.' });
      }
      res.json({ mindMap: data });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/generate-lesson', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { topic, system = 'medicine', level = 'intermediate', lang = 'fa', useWebSearch = true } = req.body || {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Topic is required.' });
      }
      const cleanTopic = topic.trim();

      // Step 1: Fetch real web evidence & Wikimedia medical images in parallel
      const [webResult, fetchedImages] = await Promise.all([
        useWebSearch ? runLiveWebSearch(`${cleanTopic} ${system} latest guideline 2025 2026 review`, 5) : Promise.resolve({ summaryText: '', sources: [] as LiveWebSource[] }),
        fetchEducationalImages(cleanTopic, system, 4),
      ]);
      const webSources = webResult.sources || [];
      const webContext = webResult.summaryText || '';

      const isCoding = system === 'programming' || system === 'ai';
      const partPrompts: [string, string, string] =
        system === 'medicine'
          ? [
              `Write PART 1 of a comprehensive physician-grade textbook chapter (target 950–1,250 rich words — thorough multi-paragraph explanations, NO brief stubs!). Cover ONLY Sections 1–4:
## 1. اهداف یادگیری بالینی و خلاصه اجرایی جامع
## 2. تعریف دقیق، طبقه‌بندی، اتیولوژی و آخرین گایدلاین‌ها (نام انجمن علمی و سال ۲۰۲۴–۲۰۲۶ + تغییرات کلیدی)
## 3. پاتوفیزیولوژی و مکانیسم مولکولی و سلولی (شرح گام‌به‌گام و عمیق زنجیره وقایع)
## 4. اپیدمیولوژی، عوامل خطر، غربالگری، تظاهرات بالینی و یافته‌های معاینه فیزیکی`,
              `Write PART 2 of the SAME textbook chapter (target 950–1,250 rich words — thorough prose + tables + diagrams!). Cover ONLY Sections 5–8:
## 5. تشخیص افتراقی جامع (همراه با جدول مقایسه کامل Markdown با حداقل ۵ ردیف)
## 6. الگوریتم تشخیصی و تفسیر آزمایش‌ها و تصویربرداری (جدول مقادیر کلیدی + یک بلوک \`\`\`diagram نوع flow با ۵–۶ گام)
## 7. درمان سرپایی در برابر درمان اورژانس و بستری (پروتکل مرحله‌به‌مرحله + جدول مقایسه کامل سرپایی vs اورژانس + علائم هشدار Red Flags)
## 8. فارماکولوژی عمیق و ملاحظات کلیه/کبد/بارداری (هرجا دوز قطعی نیست بنویسید «نیازمند تأیید در منبع رسمی» + یک بلوک \`\`\`chart مقایسه‌ای)`,
              `Write PART 3 (Final Part) of the SAME textbook chapter (target 900–1,200 rich words — exhaustive clinical reasoning!). Cover ONLY Sections 9–12:
## 9. تازه‌ترین شواهد پژوهشی (۲۰۲۴–۲۰۲۶)، پایش و پیش‌آگهی
## 10. دو کیس بالینی کامل و واقعی (کیس اول سرپایی، کیس دوم اورژانسی/پیچیده — با شرح‌حال، یافته‌ها و تحلیل گام‌به‌گام)
## 11. نکات طلایی بالینی و اشتباهات رایج آزمونی (Pearls & Pitfalls — حداقل ۸ مورد توضیحی)
## 12. پنج سؤال چهارگزینه‌ای (MCQ) استاندارد آزمون با پاسخ تشریحی کامل و رد گزینه‌های غلط`,
            ]
          : system === 'aesthetic'
          ? [
              `Write PART 1 of a comprehensive physician-grade aesthetic medicine chapter (target 900–1,200 rich words). Cover ONLY Sections 1–3:
## 1. مکانیسم اثر (MOA) در سطح سلولی و بافتی
## 2. بیوفیزیک، رئولوژی، فرمولاسیون و شواهد علمی ۲۰۲۴–۲۰۲۶ در برابر برچسب محصول
## 3. انتخاب مناسب بیمار، ارزیابی پیش از اقدام و کنترااندیکاسیون‌های مطلق و نسبی (با جدول مقایسه Markdown)`,
              `Write PART 2 of the SAME aesthetic medicine chapter (target 900–1,200 rich words). Cover ONLY Sections 4–6:
## 4. آناتومی ۵ لایه صورت و شریان‌های پرخطر (Danger Zones — همراه با یک بلوک \`\`\`diagram نوع layers)
## 5. طراحی درمان، انتخاب عمق و وسیله (سوزن در برابر کانولا — با جدول مقایسه کامل + جدول مقایسه محصولات)
## 6. نتایج مورد انتظار، زمان شروع و ماندگاری اثر (همراه با یک بلوک \`\`\`chart مقایسه‌ای)`,
              `Write PART 3 (Final Part) of the SAME aesthetic medicine chapter (target 900–1,150 rich words). Cover ONLY Sections 7–9:
## 7. عوارض شایع و پروتکل اورژانسی انسداد عروقی و هیالورونیداز (همراه با بلوک \`\`\`diagram نوع flow)
## 8. مراقبت‌های پس از اقدام، آموزش تحت نظارت و دو سناریوی واقعی مشاوره و رضایت آگاهانه
## 9. نکات ایمنی طلایی و پنج سؤال مروری (MCQ) با پاسخ تشریحی کامل`,
            ]
          : system === 'biomedical'
          ? [
              `Write PART 1 of a comprehensive biomedical & wet-lab textbook chapter (target 900–1,200 rich words). Cover ONLY Sections 1–3:
## 1. اهداف یادگیری و پیش‌نیازهای مفهومی
## 2. مبانی مولکولی، مسیرهای سیگنالینگ و پاتوبیولوژی عمیق (گام‌به‌گام)
## 3. تازه‌ترین یافته‌های پژوهشی (۲۰۲۴–۲۰۲۶) و جدول مقایسه مکانیسم‌ها و مارکرها`,
              `Write PART 2 of the SAME biomedical chapter (target 900–1,200 rich words). Cover ONLY Sections 4–6:
## 4. پروتکل کامل و گام‌به‌گام آزمایشگاهی (SOP از صفر: ایمنی، کشت/واکنش، کنترل مثبت و منفی)
## 5. الگوریتم اجرایی و مقایسه کمی روش‌ها (یک بلوک \`\`\`diagram نوع flow + یک بلوک \`\`\`chart + جدول مقایسه روش‌ها)
## 6. خطایابی جامع آزمایشگاهی (Troubleshooting — علل خطا و راه‌حل دقیق در جدول Markdown)`,
              `Write PART 3 (Final Part) of the SAME biomedical chapter (target 850–1,100 rich words). Cover ONLY Sections 7–9:
## 7. دو مثال عملی و واقعی آزمایشگاهی با تفسیر کامل داده‌ها و نمودارها
## 8. نکات طلایی پژوهشی، خطاهای رایج و استاندارد گزارش‌دهی
## 9. پنج سؤال چهارگزینه‌ای (MCQ) تخصصی با پاسخ تشریحی کامل`,
            ]
          : [
              `Write PART 1 of a comprehensive zero-to-mastery textbook chapter (target 900–1,150 rich words). Cover ONLY Sections 1–3:
## 1. اهداف یادگیری و نقشه کلی مبحث (از صفر کامل)
## 2. مفاهیم پایه، ساختار و اصول تئوری به زبان شفاف و عمیق
## 3. مقایسه ساختاری مفاهیم کلیدی (همراه با جدول مقایسه کامل Markdown و مثال‌های ملموس)`,
              `Write PART 2 of the SAME textbook chapter (target 900–1,150 rich words). Cover ONLY Sections 4–6:
## 4. کاربردهای پیشرفته و روش اجرای گام‌به‌گام (همراه با یک بلوک \`\`\`diagram نوع flow)
## 5. تحلیل کمی، مقایسه عملکرد یا معیارها (جدول مقایسه دوم + یک بلوک \`\`\`chart${isCoding ? ' + قطعه‌کدهای کامل و کامنت‌شده' : ''})
## 6. اشتباهات رایج و روش جلوگیری از آن‌ها`,
              `Write PART 3 (Final Part) of the SAME textbook chapter (target 850–1,100 rich words). Cover ONLY Sections 7–9:
## 7. دو مثال حل‌شده / پروژه واقعی گام‌به‌گام از ابتدا تا نتیجه نهایی
## 8. نکات طلایی حرفه‌ای و استراتژی تسلط کامل
## 9. پنج سؤال تمرینی / چهارگزینه‌ای با پاسخ تشریحی کامل`,
            ];

      const visualBlocksRule = `VISUAL & DEPTH RULES (VERY IMPORTANT — the app renders these natively inside a digital textbook):
- Expand every heading into rich, multi-paragraph textbook prose — NEVER write short 1-line stubs or omit explanations.
- Do NOT repeat sections from other parts; write ONLY the sections assigned to your part cleanly in Markdown.
- Use Markdown tables (| Col 1 | Col 2 | Col 3 |) where requested.
- When asked for a \`\`\`diagram block, output valid single-line JSON:
  \`\`\`diagram
  {"type":"flow","title":"عنوان الگوریتم","subtitle":"توضیح کوتاه","steps":[{"badge":"STEP 1","title":"گام اول","detail":"توضیح کامل علمی"},{"badge":"STEP 2","title":"گام دوم","detail":"توضیح کامل","alert":true}]}
  \`\`\`
  (Or "type":"layers" for 5-layer facial depth anatomy.)
- When asked for a \`\`\`chart block, output valid single-line JSON:
  \`\`\`chart
  {"type":"bar","title":"عنوان نمودار","unit":"%","data":[{"label":"مورد ۱","value":78,"note":"توضیح کوتاه"},{"label":"مورد ۲","value":45,"note":"توضیح کوتاه"}]}
  \`\`\`
- Never invent fake clinical dosing, fabricated DOIs, or fake trial IDs.
${isCoding ? '- For code examples use clean \\`\\`\\`python / \\`\\`\\`typescript / \\`\\`\\`sql blocks.' : '- Do NOT output ANY other fenced code blocks outside \\`\\`\\`chart / \\`\\`\\`diagram.'}`;

      const langDirective =
        lang === 'fa'
          ? 'Write in rich, fluent, publication-grade scientific Persian (books & textbook tone) with accurate English technical/medical terminology in parentheses. NEVER abbreviate or write "..." / "etc." instead of real explanations.'
          : 'Write in rich, fluent, publication-grade academic English (textbook chapter tone). NEVER abbreviate or truncate explanations.';

      const makePartInput = (partInstruction: string) =>
        [
          `Chapter Topic: "${cleanTopic}" (Domain: ${system}, Target Level: ${level}).`,
          langDirective,
          partInstruction,
          webContext ? `Verified Live Scientific Evidence Retrieved Now (integrate accurately; never fabricate DOIs/PMIDs):\n${webContext.slice(0, 4800)}` : '',
          fetchedImages.length > 0
            ? `Reference Educational Images Retrieved (do NOT print raw URLs inside prose; the app embeds them neatly):\n${fetchedImages.map((img, idx) => `${idx + 1}. ${img.title}`).join('\n')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');

      // 3 parallel textbook prose calls + 1 structured metadata/mindmap/slides call -> ~2,800–3,600 words in ~20–28s!
      const [p1Settled, p2Settled, p3Settled, metaSettled] = await Promise.allSettled([
        createInteractionResilient(
          ai,
          {
            input: makePartInput(partPrompts[0]),
            system_instruction: `${LEARNER_PROFILE_PROMPT}\n\n${visualBlocksRule}`,
          },
          false,
          45000
        ),
        createInteractionResilient(
          ai,
          {
            input: makePartInput(partPrompts[1]),
            system_instruction: `${LEARNER_PROFILE_PROMPT}\n\n${visualBlocksRule}`,
          },
          false,
          45000
        ),
        createInteractionResilient(
          ai,
          {
            input: makePartInput(partPrompts[2]),
            system_instruction: `${LEARNER_PROFILE_PROMPT}\n\n${visualBlocksRule}`,
          },
          false,
          45000
        ),
        createInteractionResilient(
          ai,
          {
            input: `Create rich structured metadata, a detailed hierarchical mind map (5–6 main branches, 3 concise sub-nodes each), and 5 vivid cinema story slides for the chapter: "${cleanTopic}" (domain: ${system}, difficulty: ${level}, language: ${lang === 'fa' ? 'Persian with English terms in parentheses' : 'English'}).`,
            system_instruction: `${LEARNER_PROFILE_PROMPT}\nReturn ONLY compact JSON metadata — do NOT include the full lesson body text. Make the mindMap rich and deeply informative.`,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  difficulty: { type: 'string' },
                  durationMin: { type: 'number' },
                  objectives: { type: 'array', items: { type: 'string' } },
                  keyPoints: { type: 'array', items: { type: 'string' } },
                  references: { type: 'array', items: { type: 'string' } },
                  imageKeywords: { type: 'string' },
                  mindMap: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      label: { type: 'string' },
                      detail: { type: 'string' },
                      pearl: { type: 'string' },
                      children: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            id: { type: 'string' },
                            label: { type: 'string' },
                            detail: { type: 'string' },
                            pearl: { type: 'string' },
                            example: { type: 'string' },
                            color: { type: 'string' },
                            children: {
                              type: 'array',
                              items: {
                                type: 'object',
                                properties: {
                                  id: { type: 'string' },
                                  label: { type: 'string' },
                                  detail: { type: 'string' },
                                  pearl: { type: 'string' },
                                  example: { type: 'string' },
                                },
                                required: ['id', 'label', 'detail'],
                              },
                            },
                          },
                          required: ['id', 'label', 'detail', 'children'],
                        },
                      },
                    },
                    required: ['id', 'label', 'detail', 'children'],
                  },
                  slides: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        narration: { type: 'string' },
                        bulletPoints: { type: 'array', items: { type: 'string' } },
                        formulaOrKey: { type: 'string' },
                      },
                      required: ['title', 'narration', 'bulletPoints'],
                    },
                  },
                },
                required: ['title', 'description', 'difficulty', 'durationMin', 'objectives', 'keyPoints', 'references', 'mindMap', 'slides'],
              },
            },
          },
          false,
          36000
        ),
      ]);

      const proseParts = [p1Settled, p2Settled, p3Settled]
        .filter((r): r is PromiseFulfilledResult<{ interaction: any; modelUsed: string }> => r.status === 'fulfilled')
        .map((r) => stripLeakedCodeOrJson(r.value.interaction?.output_text || '', { allowCode: isCoding }))
        .filter(Boolean);

      if (proseParts.length === 0) {
        const firstErr = [p1Settled, p2Settled, p3Settled].find((r): r is PromiseRejectedResult => r.status === 'rejected');
        throw firstErr?.reason || new Error('Could not generate lesson content.');
      }

      const modelUsed =
        ([p1Settled, p2Settled, p3Settled].find((r): r is PromiseFulfilledResult<{ interaction: any; modelUsed: string }> => r.status === 'fulfilled')?.value.modelUsed) ||
        'gemini-3.5-flash-lite';
      let cleanContent = proseParts.join('\n\n');

      // Parse metadata safely (fallback gracefully if Call B failed so the full lesson is ALWAYS returned!)
      const meta =
        metaSettled.status === 'fulfilled'
          ? safeJsonParse(metaSettled.value.interaction?.output_text, null)
          : null;

      // If metadata suggested better English imageKeywords and we had none, try a quick second lookup
      let finalImages = fetchedImages;
      if (finalImages.length === 0 && meta?.imageKeywords) {
        finalImages = await fetchEducationalImages(meta.imageKeywords, system, 3);
      }

      // Embed up to 2 crisp retrieved Wikimedia educational images inside the lesson content!
      if (finalImages.length > 0 && !/!\[[^\]]*\]\(https?:\/\//.test(cleanContent)) {
        const figHeader = lang === 'fa' ? '\n\n## تصاویر علمی و مرجع بالینی\n\n' : '\n\n## Reference Educational Images\n\n';
        const figMarkdown = finalImages
          .slice(0, 2)
          .map((img) => `![${img.title} (${img.attribution || 'Wikimedia Commons'})](${img.url})`)
          .join('\n\n');
        cleanContent = `${cleanContent}${figHeader}${figMarkdown}`;
      }

      const title = meta?.title || cleanTopic.slice(0, 96);
      const description =
        meta?.description ||
        (lang === 'fa'
          ? `درس جامع علمی و بالینی درباره «${cleanTopic}» بر اساس آخرین گایدلاین‌ها`
          : `Comprehensive physician-grade lesson on ${cleanTopic}`);
      const objectives = Array.isArray(meta?.objectives) && meta.objectives.length > 0 ? meta.objectives : [];
      const keyPoints = Array.isArray(meta?.keyPoints) && meta.keyPoints.length > 0 ? meta.keyPoints : [];
      const references = Array.isArray(meta?.references) ? [...meta.references] : [];
      const mindMap = meta?.mindMap?.children?.length
        ? meta.mindMap
        : buildFallbackMindMap(title, description, keyPoints);
      const slides =
        Array.isArray(meta?.slides) && meta.slides.length > 0
          ? meta.slides
          : [
              {
                title,
                narration: description,
                bulletPoints: objectives.length > 0 ? objectives.slice(0, 4) : keyPoints.slice(0, 4),
              },
            ];

      res.json({
        lesson: {
          title,
          description,
          difficulty: meta?.difficulty || level,
          durationMin: Number(meta?.durationMin) || 35,
          objectives,
          content: cleanContent,
          keyPoints,
          references,
          mindMap,
          slides,
        },
        sources: webSources,
        images: finalImages,
        modelUsed,
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/expand-lesson', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { title = '', content = '', system = 'medicine', lang = 'fa' } = req.body || {};
      const cleanTitle = String(title || '').trim();
      const cleanExisting = String(content || '').trim();
      if (!cleanTitle && !cleanExisting) {
        return res.status(400).json({ error: 'Lesson title or content is required.' });
      }
      const isCoding = system === 'programming' || system === 'ai';
      const langRule =
        lang === 'fa'
          ? 'به زبان فارسی علمی، کاملاً مفصل و کتابی (همراه با اصطلاحات تخصصی در پرانتز انگلیسی) بنویس.'
          : 'Write in thorough, exhaustive academic textbook English.';

      const [deepPart1, deepPart2] = await Promise.allSettled([
        createInteractionResilient(
          ai,
          {
            input: `Significantly EXPAND and DEEPEN the theoretical, mechanistic, diagnostic/protocol, and comparison depth of this lesson into a full reference textbook chapter (~1,300 words).\nTitle: "${cleanTitle}"\nExisting brief content (preserve all good points, expand every stub into rich multi-paragraph explanations + add a detailed Markdown comparison table + 1 \`\`\`diagram JSON block):\n${cleanExisting.slice(0, 5000)}`,
            system_instruction: `${LEARNER_PROFILE_PROMPT}\n${langRule}\nNever summarize — expand every point thoroughly with concrete details, mechanisms, criteria, and tables.`,
          },
          false,
          45000
        ),
        createInteractionResilient(
          ai,
          {
            input: `Write the SECOND HALF of the expanded textbook chapter for "${cleanTitle}" (~1,200 words) covering: advanced clinical/practical applications, pharmacology/safety or pitfalls, 2 complete worked cases/examples step-by-step, 1 quantitative \`\`\`chart JSON block if relevant, and 4 detailed MCQs with explanations.\nExisting content summary:\n${cleanExisting.slice(0, 2500)}`,
            system_instruction: `${LEARNER_PROFILE_PROMPT}\n${langRule}\nDo NOT repeat basic definitions from Part 1; deliver deep practical management, worked cases, pearls, and MCQs.`,
          },
          false,
          45000
        ),
      ]);

      const parts = [deepPart1, deepPart2]
        .filter((r): r is PromiseFulfilledResult<{ interaction: any; modelUsed: string }> => r.status === 'fulfilled')
        .map((r) => stripLeakedCodeOrJson(r.value.interaction?.output_text || '', { allowCode: isCoding }))
        .filter(Boolean);

      if (parts.length === 0) {
        const rej = [deepPart1, deepPart2].find((r): r is PromiseRejectedResult => r.status === 'rejected');
        throw rej?.reason || new Error('Could not expand lesson content.');
      }

      res.json({
        content: parts.join('\n\n'),
        durationMin: Math.max(45, Math.round(parts.join(' ').split(/\s+/).length / 45)),
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/daily-package', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. بسته تطبیقی آفلاین در دسترس است.',
      });
    }
    try {
      const { budgetMin = 90, pendingTopics = [], weakAreas = [], useWebSearch = true, lang = 'fa' } = req.body || {};

      let discoveryText = '';
      let discoverySources: LiveWebSource[] = [];
      if (useWebSearch) {
        const webRes = await runLiveWebSearch(
          'diabetes guidelines 2025 OR regenerative medicine stem cell skin OR medical AI LLM clinical safety',
          3
        );
        discoveryText = webRes.summaryText;
        discoverySources = webRes.sources;
      }

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Build today's personalized 7-track learning plan totaling ~${budgetMin} minutes.
Pending / Requested topics (NOT completed): ${JSON.stringify(pendingTopics).slice(0, 3500)}
Weak areas / open mistakes: ${JSON.stringify(weakAreas).slice(0, 1500)}
${discoveryText ? `Live scientific discovery retrieved today:\n${discoveryText.slice(0, 3000)}` : ''}
Language: ${lang === 'fa' ? 'Persian with English terms' : 'English'}.`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\nCreate 7 balanced blocks across: medicine, aesthetic, biomedical, ai, programming, english, spanish/career. Never mark pending items as completed. Include a concise scientificDiscoveryNote summarizing only real retrieved findings.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              scientificDiscoveryNote: { type: 'string' },
              blocks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    system: { type: 'string' },
                    titleFa: { type: 'string' },
                    titleEn: { type: 'string' },
                    allocatedMin: { type: 'number' },
                    reasonFa: { type: 'string' },
                    reasonEn: { type: 'string' },
                  },
                  required: ['system', 'titleFa', 'titleEn', 'allocatedMin', 'reasonFa'],
                },
              },
            },
            required: ['scientificDiscoveryNote', 'blocks'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text);
      if (!parsed?.blocks) {
        return res.status(502).json({ error: 'Could not parse AI daily package JSON.' });
      }
      res.json({ ...parsed, sources: discoverySources });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/translate-article', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. می‌توانید متن یا JSON آماده را به صورت دستی وارد کنید.',
      });
    }
    try {
      const { title = '', text = '', url = '', useWebSearch = false, lang = 'fa' } = req.body || {};
      if (!text.trim() && !url.trim() && !title.trim()) {
        return res.status(400).json({ error: 'Provide article text, PDF extract, or URL/title.' });
      }

      let groundedContext = '';
      let webSources: LiveWebSource[] = [];
      if (useWebSearch && (url.trim() || title.trim())) {
        const webRes = await runLiveWebSearch(url.trim() || title.trim(), 3);
        groundedContext = webRes.summaryText;
        webSources = webRes.sources;
      }

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Analyze and translate this scientific article into structured LUMI sections (target learner: Iranian MD, B1-B2 English, PhD 2028 researcher).
Title: ${title}
URL/DOI provided: ${url}
Article Text Provided:
${String(text).slice(0, 14000)}
${groundedContext ? `\nWeb Grounded Context:\n${groundedContext.slice(0, 4000)}` : ''}
Primary output language: ${lang === 'fa' ? 'Persian with English terms in parentheses' : 'English'}.`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\nProduce ALL 8 sections strictly grounded in provided text/web grounding: originalExcerpt, persianTranslation (faithful academic Persian), scientificExplanation (step-by-step mechanisms/methods), importantFiguresAndTables, vocabulary (term, meaningFa, usageNote), criticalAppraisal (study design, bias, limitations, relevance to 2028 PhD/scoping review), relatedLessons, and references (only verifiable citations). Also generate 4 flashcards and 3 MCQs.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              authors: { type: 'string' },
              year: { type: 'string' },
              journal: { type: 'string' },
              doiOrUrl: { type: 'string' },
              sections: {
                type: 'object',
                properties: {
                  originalExcerpt: { type: 'string' },
                  persianTranslation: { type: 'string' },
                  scientificExplanation: { type: 'string' },
                  importantFiguresAndTables: { type: 'string' },
                  vocabulary: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        term: { type: 'string' },
                        meaningFa: { type: 'string' },
                        usageNote: { type: 'string' },
                      },
                      required: ['term', 'meaningFa', 'usageNote'],
                    },
                  },
                  criticalAppraisal: { type: 'string' },
                  relatedLessons: { type: 'array', items: { type: 'string' } },
                  references: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'originalExcerpt',
                  'persianTranslation',
                  'scientificExplanation',
                  'importantFiguresAndTables',
                  'vocabulary',
                  'criticalAppraisal',
                  'relatedLessons',
                  'references',
                ],
              },
              flashcards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { front: { type: 'string' }, back: { type: 'string' } },
                  required: ['front', 'back'],
                },
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    answerIndex: { type: 'number' },
                    explanation: { type: 'string' },
                  },
                  required: ['question', 'options', 'answerIndex', 'explanation'],
                },
              },
            },
            required: ['title', 'sections'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text);
      if (!parsed?.sections) {
        return res.status(502).json({ error: 'Could not parse structured article translation JSON.' });
      }
      res.json({ article: parsed, sources: webSources });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/analyze-source', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { title = '', text = '', system = 'medicine', lang = 'fa' } = req.body || {};
      if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Extracted source text is required.' });
      }

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Extract structured chapters, study path, key tables/points, and starter flashcards from this uploaded document (${system}):\nTitle: ${title}\nText:\n${String(text).slice(0, 14000)}\nLanguage: ${lang === 'fa' ? 'Persian' : 'English'}.`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\nNever invent sections not present in the provided text.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summaryMarkdown: { type: 'string' },
              chapters: { type: 'array', items: { type: 'string' } },
              flashcards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { front: { type: 'string' }, back: { type: 'string' } },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['summaryMarkdown', 'chapters', 'flashcards'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text);
      if (!parsed?.summaryMarkdown) {
        return res.status(502).json({ error: 'Could not parse source analysis JSON.' });
      }
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/generate-quiz', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { topic, notes = '', system = 'medicine', count = 6, lang = 'fa' } = req.body || {};
      if (!topic && !notes) {
        return res.status(400).json({ error: 'Topic or notes required.' });
      }

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Generate ${Math.min(10, Math.max(3, Number(count) || 6))} diverse high-yield exam questions for "${topic || system}" (${system}). Include a mix of: "mcq" (4 options, answerIndex 0..3), "tf" (answerBool), "ordering" (steps array in correct order), and "osce" (practical checklist rubric). Language: ${lang === 'fa' ? 'Persian (with English technical terms)' : 'English'}.\n${notes ? `Source material:\n${String(notes).slice(0, 4500)}` : ''}`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\nCreate scientifically rigorous questions with clear explanations.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    kind: { type: 'string' },
                    difficulty: { type: 'string' },
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    answerIndex: { type: 'number' },
                    answerBool: { type: 'boolean' },
                    answerText: { type: 'string' },
                    steps: { type: 'array', items: { type: 'string' } },
                    rubric: { type: 'array', items: { type: 'string' } },
                    explanation: { type: 'string' },
                  },
                  required: ['kind', 'question', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text);
      if (!parsed?.questions) {
        return res.status(502).json({ error: 'Could not parse quiz questions JSON.' });
      }
      res.json({ questions: parsed.questions });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/generate-flashcards', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { topic, notes = '', count = 8, lang = 'fa' } = req.body || {};
      if (!topic && !notes) {
        return res.status(400).json({ error: 'Topic or notes required.' });
      }

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Generate ${Math.min(12, Math.max(4, Number(count) || 8))} high-yield spaced-repetition flashcards for: "${topic || 'Provided notes'}".\nLanguage: ${lang === 'fa' ? 'Persian (with English technical terms)' : 'English'}.\n${notes ? `Notes:\n${String(notes).slice(0, 4500)}` : ''}`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\nEach flashcard tests ONE atomic concept with front, back, hint, mnemonic, and example.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                    hint: { type: 'string' },
                    mnemonic: { type: 'string' },
                    example: { type: 'string' },
                    tag: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['cards'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text);
      if (!parsed?.cards) {
        return res.status(502).json({ error: 'Could not parse flashcards JSON.' });
      }
      res.json({ cards: parsed.cards });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/grade-answer', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است.',
      });
    }
    try {
      const { question, expectedAnswer, userAnswer, rubric = [], lang = 'fa' } = req.body || {};
      if (!question || !userAnswer) {
        return res.status(400).json({ error: 'Question and userAnswer are required.' });
      }

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Question: ${question}\nExpected answer / model response: ${expectedAnswer || 'Evaluate scientifically.'}\nRubric items: ${(rubric || []).join('; ')}\nStudent answer: ${userAnswer}\nLanguage for feedback: ${lang === 'fa' ? 'Persian' : 'English'}.`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\nGrade strictly and constructively from 0 to 100.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'number' },
              passed: { type: 'boolean' },
              feedback: { type: 'string' },
              strengths: { type: 'array', items: { type: 'string' } },
              missingPoints: { type: 'array', items: { type: 'string' } },
              improvedAnswer: { type: 'string' },
            },
            required: ['score', 'passed', 'feedback', 'strengths', 'missingPoints', 'improvedAnswer'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text);
      if (!parsed) {
        return res.status(502).json({ error: 'Could not parse grading JSON.' });
      }
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (/(?:index\.html|sw\.js|manifest\.webmanifest)$/.test(filePath)) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.use((_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUMI Academy server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
