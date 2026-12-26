import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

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

async function createInteractionResilient(
  ai: GoogleGenAI,
  params: Record<string, any>
): Promise<{ interaction: any; modelUsed: string }> {
  const models = ['gemini-3.5-flash-lite', 'gemini-helium'];
  let lastErr: any;
  for (const model of models) {
    try {
      const cfg =
        model === 'gemini-helium'
          ? { thinking_level: 'low', ...(params.generation_config || {}) }
          : params.generation_config;
      const interaction = await ai.interactions.create({
        ...params,
        model,
        ...(cfg ? { generation_config: cfg } : {}),
        store: false,
      });
      return { interaction, modelUsed: model };
    } catch (err: any) {
      lastErr = err;
      if (params.tools || params.generation_config || model === 'gemini-helium') {
        try {
          const { tools: _omitTools, generation_config: _omitCfg, ...bareParams } = params;
          const interaction = await ai.interactions.create({
            ...bareParams,
            model,
            store: false,
          });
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
          ? 'پاسخ را به زبان فارسی علمی، دقیق، خوش‌ساختار (با تیتر، بولت، و جدول Markdown) بنویس و اصطلاحات تخصصی را در پرانتز انگلیسی بیاور.'
          : 'Write a scientifically accurate, well-structured response in English using Markdown headings, bullets, and comparison tables.';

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
        model: 'gemini-helium',
        input: `Create a rich, scientifically accurate hierarchical mind map for: "${topic.trim()}".\n${notes ? `Additional context:\n${String(notes).slice(0, 4000)}` : ''}\nLanguage: ${lang === 'fa' ? 'Persian (with key English technical terms in parentheses)' : 'English'}.`,
        system_instruction:
          `${LEARNER_PROFILE_PROMPT}\nGenerate a well-balanced educational mind map with 1 root topic, 4-5 main branches, and 2-4 sub-nodes per branch.`,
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
              color: { type: 'string' },
              children: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    detail: { type: 'string' },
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
      const { topic, system = 'medicine', level = 'intermediate', lang = 'fa', useWebSearch = false } = req.body || {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Topic is required.' });
      }

      let webSources: LiveWebSource[] = [];
      let webContext = '';
      if (useWebSearch) {
        const webRes = await runLiveWebSearch(`${topic.trim()} ${system}`, 3);
        webContext = webRes.summaryText;
        webSources = webRes.sources;
      }

      const templateHint =
        system === 'medicine'
          ? 'Follow the 18-part clinical template (Objectives, Definition, Pathophysiology, Epidemiology, Presentation, Differential, Diagnostic Algorithm, Labs/Imaging, Outpatient vs Emergency Treatment, Pharmacology/Precautions, Red Flags, Admission/Referral, Follow-up, Pearls, Mistakes, Case Scenario, MCQs, Summary) with comparison tables.'
          : system === 'aesthetic'
          ? 'Follow the 15-part aesthetic template (MOA, Formulation, Evidence vs Consensus, Patient Selection, Contraindications, Facial Anatomy, Planning, Product Comparison Table, Expected Outcomes, Adverse Effects, Complications/Emergency, Educational vs Approved Label note, Post-care, Consultation, References).'
          : system === 'biomedical'
          ? 'Include molecular mechanisms, laboratory workflows from zero (safety, sterile technique, controls, limitations, interpretation) and comparison tables.'
          : 'Write step-by-step from fundamentals to applied mastery with comparison tables, practical exercises, and common mistakes.';

      const { interaction } = await createInteractionResilient(ai, {
        model: 'gemini-helium',
        input: `Create a complete, publication-grade interactive lesson about: "${topic.trim()}" (domain: ${system}, difficulty: ${level}, language: ${lang === 'fa' ? 'Persian with English medical/tech terms in parentheses' : 'English'}).\n${webContext ? `Verified live web evidence:\n${webContext.slice(0, 4500)}` : ''}`,
        system_instruction: `${LEARNER_PROFILE_PROMPT}\n${templateHint}\nReturn markdown content with rich comparison tables, at least 1 structured \`\`\`diagram fenced JSON block ({"type":"flow","title":"...","steps":[{"title":"...","detail":"..."}]}) and when quantitative metrics exist 1 \`\`\`chart fenced JSON block ({"type":"bar","title":"...","unit":"...","data":[{"label":"...","value":80}]}), objectives, keyPoints, verifiable references (no fabricated DOIs), a 4-branch mindMap, and 4 cinema slides.`,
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
              content: { type: 'string' },
              keyPoints: { type: 'array', items: { type: 'string' } },
              references: { type: 'array', items: { type: 'string' } },
              mindMap: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  label: { type: 'string' },
                  detail: { type: 'string' },
                  children: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        label: { type: 'string' },
                        detail: { type: 'string' },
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
            required: ['title', 'description', 'difficulty', 'durationMin', 'objectives', 'content', 'keyPoints', 'references', 'mindMap', 'slides'],
          },
        },
      });

      const lesson = safeJsonParse(interaction.output_text);
      if (!lesson) {
        return res.status(502).json({ error: 'Could not parse generated lesson JSON.' });
      }
      res.json({ lesson, sources: webSources });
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
    app.use(express.static(distDir));
    app.use((_req, res) => {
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
