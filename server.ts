import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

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
    error: err?.message || 'AI request failed. Please verify your API key configuration in Settings > Secrets.',
  });
}

function safeJsonParse(raw: string | undefined, fallback?: any) {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. لطفاً آن را در Settings > Secrets بررسی کنید.',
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
          ? 'پاسخ را به زبان فارسی علمی، دقیق، خوش‌ساختار (با تیتر، بولت، و در صورت نیاز جدول Markdown) بنویس. اصطلاحات تخصصی پزشکی/فنی را در پرانتز انگلیسی هم بیاور.'
          : 'Write a scientifically accurate, well-structured response in English using Markdown headings, bullets, and tables where helpful.';

      const safetyNote =
        system === 'medicine' || system === 'aesthetic'
          ? 'For clinical or aesthetic medicine topics, emphasize evidence-based guidelines, red flags, and safety pearls, and note that content is educational.'
          : '';

      const systemInstruction = [
        'You are LUMI AI, an elite academic tutor embedded inside LUMI Academy (covering Medicine, Aesthetic Medicine, Programming, AI, Research, and Languages).',
        'Be concise yet thorough, scientific, visually organized with Markdown tables and bold key points, and pedagogically brilliant.',
        langNote,
        safetyNote,
        context ? `Current learning context:\n${String(context).slice(0, 6000)}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const trimmedHistory = Array.isArray(history) ? history.slice(-6) : [];
      const historyBlock = trimmedHistory
        .map((m: any) => `${m.role === 'assistant' ? 'LUMI AI' : 'Student'}: ${String(m.text || '').slice(0, 1200)}`)
        .join('\n');

      const finalInput = historyBlock
        ? `Conversation so far:\n${historyBlock}\n\nStudent: ${prompt.trim()}`
        : prompt.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: finalInput,
        system_instruction: systemInstruction,
        ...(useWebSearch ? { tools: [{ type: 'google_search' }] } : {}),
        store: false,
      });

      const text = interaction.output_text || '';
      const sources = useWebSearch ? extractCitations(interaction) : [];
      res.json({ text, sources, webGrounded: Boolean(useWebSearch) });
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

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Create a rich, scientifically accurate hierarchical mind map for: "${topic.trim()}".\n${notes ? `Additional context:\n${String(notes).slice(0, 4000)}` : ''}\nLanguage: ${lang === 'fa' ? 'Persian (with key English technical terms in parentheses)' : 'English'}.`,
        system_instruction:
          'Generate a well-balanced educational mind map with 1 root topic, 4-5 main branches, and 2-4 sub-nodes per branch. Every node must have a concise label, a rich explanation (detail), and an optional short pearl/formula.',
        store: false,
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

      const webSources: Array<{ url: string; title?: string }> = [];
      let webContext = '';
      if (useWebSearch) {
        const searchRes = await ai.interactions.create({
          model: 'gemini-helium',
          input: `Summarize the most current scientific facts, guidelines, and key comparisons for: "${topic.trim()}" (field: ${system}).`,
          tools: [{ type: 'google_search' }],
          store: false,
        });
        webContext = searchRes.output_text || '';
        webSources.push(...extractCitations(searchRes));
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Create a complete, publication-grade interactive lesson about: "${topic.trim()}" (domain: ${system}, difficulty: ${level}, language: ${lang === 'fa' ? 'Persian with English medical/tech terms' : 'English'}).\n${webContext ? `Latest web-grounded evidence to incorporate:\n${webContext.slice(0, 4500)}` : ''}`,
        system_instruction:
          'Write an extraordinary lesson containing: markdown content with clear headings AND at least one rich Markdown comparison table; learning objectives; keyPoints; references; a structured hierarchical mindMap (root -> 4 branches -> 2-3 leaves); and 4 cinema storyboard slides for visual/narrated learning.',
        store: false,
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

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Generate ${Math.min(10, Math.max(3, Number(count) || 6))} diverse high-yield exam questions for "${topic || system}" (${system}). Include a mix of: "mcq" (4 options, answer is 0-based index number), "tf" (answer boolean true/false), "ordering" (steps array in correct order — UI will shuffle), and "osce" (practical clinical/technical scenario with rubric checklist items). Language: ${lang === 'fa' ? 'Persian (with English technical terms)' : 'English'}.\n${notes ? `Source material:\n${String(notes).slice(0, 4500)}` : ''}`,
        system_instruction:
          'Create scientifically rigorous questions with clear explanations. For mcq set options array of 4 strings and answerIndex 0..3. For tf set answerBool. For ordering set steps array in CORRECT logical order. For osce set rubric array of 3-5 concrete practical checklist criteria.',
        store: false,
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

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Generate ${Math.min(12, Math.max(4, Number(count) || 8))} high-yield spaced-repetition flashcards for: "${topic || 'Provided notes'}".\nLanguage: ${lang === 'fa' ? 'Persian (with English technical terms)' : 'English'}.\n${notes ? `Notes:\n${String(notes).slice(0, 4500)}` : ''}`,
        system_instruction:
          'Each flashcard must test ONE atomic concept. Include front (sharp question/prompt), back (concise structured answer), hint (memory cue), mnemonic (creative memory hook), and example (short real-world/clinical example).',
        store: false,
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

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Question: ${question}\nExpected answer / model response: ${expectedAnswer || 'Evaluate scientifically.'}\nRubric items: ${(rubric || []).join('; ')}\nStudent answer: ${userAnswer}\nLanguage for feedback: ${lang === 'fa' ? 'Persian' : 'English'}.`,
        system_instruction:
          'Grade the student answer strictly and constructively from 0 to 100. Return score, passed (score >= 65), strengths array, missingPoints array, and improvedAnswer.',
        store: false,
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
