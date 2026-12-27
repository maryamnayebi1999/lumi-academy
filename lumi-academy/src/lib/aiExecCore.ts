import { newSM2 } from './sm2';
import { today } from './util';

export type SmartExecutionAction =
  | 'answer'
  | 'explain'
  | 'summarize'
  | 'lesson'
  | 'flashcards'
  | 'vocab'
  | 'quiz'
  | 'mindmap'
  | 'studyplan'
  | 'medicalcase'
  | 'research'
  | 'compare'
  | 'translate'
  | 'writing'
  | 'speaking'
  | 'mistakes';

export interface MappedCardInput {
  front: string;
  back: string;
  hint?: string;
  mnemonic?: string;
  example?: string;
  tag?: string;
}

export interface MappedQuestionInput {
  kind?: string;
  difficulty?: string;
  question: string;
  options?: string[];
  answer?: unknown;
  answerIndex?: number;
  answerBool?: boolean;
  answerText?: string;
  steps?: string[];
  rubric?: string[];
  explanation?: string;
}

export interface MappedTaskInput {
  date?: string;
  title?: string;
  titleFa?: string;
  titleEn?: string;
  minutes?: number;
  allocatedMin?: number;
  system?: string;
  subject?: string;
  priority?: string;
}

export function mapSmartCardsToStore(
  rawCards: MappedCardInput[],
  ctx: { system?: string; sub?: string; source?: string },
  created: string
) {
  const sys = ctx.system || 'medicine';
  const sub = ctx.sub || '';
  const source = ctx.source || 'lumi-ai';
  return (Array.isArray(rawCards) ? rawCards : [])
    .filter((c) => c && typeof c.front === 'string' && c.front.trim() && typeof c.back === 'string' && c.back.trim())
    .slice(0, 60)
    .map((c) => ({
      system: sys,
      sub,
      front: c.front.trim(),
      back: c.back.trim(),
      hint: typeof c.hint === 'string' ? c.hint.trim() : '',
      mnemonic: typeof c.mnemonic === 'string' ? c.mnemonic.trim() : '',
      example: typeof c.example === 'string' ? c.example.trim() : '',
      tag: typeof c.tag === 'string' ? c.tag.trim() : '',
      ...newSM2(),
      due: created || today(),
      created,
      source,
    }));
}

export function mapSmartQuestionsToStore(
  rawQuestions: MappedQuestionInput[],
  ctx: { system?: string; sub?: string; source?: string },
  created: string
) {
  const sys = ctx.system || 'medicine';
  const sub = ctx.sub || '';
  const source = ctx.source || 'lumi-ai';
  return (Array.isArray(rawQuestions) ? rawQuestions : [])
    .filter((q) => q && typeof q.question === 'string' && q.question.trim())
    .slice(0, 40)
    .map((q) => {
      const k = ['mcq', 'tf', 'short', 'ordering', 'osce', 'fill', 'case'].includes(String(q.kind))
        ? String(q.kind)
        : 'mcq';
      const options = Array.isArray(q.options) ? q.options.map((o) => String(o)) : [];
      let answer: unknown = q.answer;
      if (k === 'mcq' || (k === 'case' && options.length > 0)) {
        if (typeof q.answerIndex === 'number') {
          answer = Math.max(0, Math.min(options.length - 1, q.answerIndex));
        } else if (typeof q.answer === 'number') {
          answer = Math.max(0, Math.min(Math.max(0, options.length - 1), q.answer));
        } else {
          answer = 0;
        }
      } else if (k === 'tf') {
        answer = typeof q.answerBool === 'boolean' ? q.answerBool : q.answer === true || String(q.answer).toLowerCase() === 'true';
      } else if (q.answerText !== undefined) {
        answer = String(q.answerText);
      } else {
        answer = answer === undefined || answer === null ? '' : String(answer);
      }

      return {
        system: sys,
        sub,
        kind: k,
        difficulty: q.difficulty || 'intermediate',
        question: q.question.trim(),
        options,
        answer,
        steps: Array.isArray(q.steps) ? q.steps.map((s) => String(s)) : [],
        rubric: Array.isArray(q.rubric) ? q.rubric.map((r) => String(r)) : [],
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
        created,
        source,
      };
    });
}

export function normalizeStudyPlanTasks(
  input: { tasks?: MappedTaskInput[]; blocks?: MappedTaskInput[]; text?: string },
  opts: { defaultDate: string; defaultSystem?: string; defaultSub?: string; lang?: 'fa' | 'en' }
) {
  const sys = opts.defaultSystem || 'medicine';
  const sub = opts.defaultSub || '';
  const fa = opts.lang !== 'en';
  const out: Array<{
    date: string;
    title: string;
    minutes: number;
    system: string;
    sub: string;
    subject: string;
    priority: string;
    done: boolean;
    source: string;
  }> = [];

  if (Array.isArray(input.tasks) && input.tasks.length > 0) {
    for (const t of input.tasks.slice(0, 30)) {
      const title = (t.title || '').trim();
      if (!title) continue;
      out.push({
        date: t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : opts.defaultDate,
        title,
        minutes: Math.max(5, Math.min(360, Number(t.minutes) || 30)),
        system: t.system || sys,
        sub,
        subject: t.subject || '',
        priority: t.priority || 'high',
        done: false,
        source: 'lumi-ai',
      });
    }
    return out;
  }

  if (Array.isArray(input.blocks) && input.blocks.length > 0) {
    for (const b of input.blocks.slice(0, 20)) {
      const title = (fa ? b.titleFa || b.titleEn : b.titleEn || b.titleFa) || b.title || '';
      if (!title.trim()) continue;
      out.push({
        date: opts.defaultDate,
        title: title.trim(),
        minutes: Math.max(5, Math.min(240, Number(b.allocatedMin || b.minutes) || 25)),
        system: b.system || sys,
        sub,
        subject: b.system || sys,
        priority: 'high',
        done: false,
        source: 'lumi-ai',
      });
    }
    return out;
  }

  if (input.text) {
    const lines = input.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^([-*•]|\d+[.)])\s+/.test(l))
      .slice(0, 10);
    for (const line of lines) {
      const clean = line.replace(/^([-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, '').trim();
      if (clean.length < 4) continue;
      const minMatch = /(\d{1,3})\s*(?:min|دقیقه)/i.exec(clean);
      const mins = minMatch ? Math.max(5, Math.min(180, Number(minMatch[1]))) : 25;
      out.push({
        date: opts.defaultDate,
        title: clean.slice(0, 140),
        minutes: mins,
        system: sys,
        sub,
        subject: sys,
        priority: 'high',
        done: false,
        source: 'lumi-ai',
      });
    }
  }

  return out;
}

export function extractCardsFromMarkdownFallback(text: string): MappedCardInput[] {
  const out: MappedCardInput[] = [];
  const blocks = String(text || '').split(/\n{2,}/);
  for (const b of blocks) {
    const qa = /(?:سؤال|Q|Front|پرسش)[:：]\s*(.+)\n(?:پاسخ|A|Back|جواب)[:：]\s*([\s\S]+)/i.exec(b.trim());
    if (qa) {
      out.push({ front: qa[1].trim(), back: qa[2].trim() });
    }
  }
  if (out.length > 0) return out.slice(0, 20);

  const bullets = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•]\s+.+[:：—-].+/.test(l))
    .slice(0, 12);

  for (const line of bullets) {
    const clean = line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '');
    const sepIdx = clean.search(/[:：—]/);
    if (sepIdx > 2 && sepIdx < clean.length - 3) {
      out.push({
        front: clean.slice(0, sepIdx).trim(),
        back: clean.slice(sepIdx + 1).trim(),
      });
    }
  }
  return out;
}

export function inferBestActionFromPrompt(promptText: string): SmartExecutionAction {
  const t = String(promptText || '').toLowerCase();
  if (/فلش\s*کارت|flashcard|کارت\s*مرور/.test(t)) return 'flashcards';
  if (/آزمون|کوئیز|سؤال\s*تستی|quiz|mcq|osce/.test(t)) return 'quiz';
  if (/مایند\s*مپ|نقشه\s*ذهنی|mind\s*map/.test(t)) return 'mindmap';
  if (/برنامه\s*مطالعه|پلنر|study\s*plan|برنامه\s*روز/.test(t)) return 'studyplan';
  if (/درس\s*(کامل|جدید|بساز)|ساخت\s*درس|create\s*lesson/.test(t)) return 'lesson';
  if (/کیس\s*بالینی|medical\s*case|clinical\s*case/.test(t)) return 'medicalcase';
  if (/واژگان|vocabulary|لغت/.test(t)) return 'vocab';
  return 'answer';
}
