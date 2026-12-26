import { ContentType } from './prompts';

export interface Parsed { ok: boolean; type?: ContentType; title?: string; data?: any; errors: string[] }
const TYPES: ContentType[] = ['answer','lesson','flashcards','quiz','studyplan','research','medicalcase','vocabulary','summary','mindmap'];
const str = (v: any, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const strArr = (v: any) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 2000)).slice(0, 200) : []);

export function extractJson(raw: string): any | null {
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
  const cands = [fence?.[1], raw].filter(Boolean) as string[];
  for (const c of cands) {
    try { return JSON.parse(c.trim()); } catch { /* try braces */ }
    const a = c.indexOf('{'), b = c.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(c.slice(a, b + 1)); } catch { /* next */ } }
  }
  return null;
}

export function validate(raw: string): Parsed {
  const j = extractJson(raw);
  if (!j || typeof j !== 'object') return { ok: false, errors: ['No valid JSON found. You can still save the text as a Markdown note.'] };
  const errors: string[] = [];
  if (!TYPES.includes(j.type)) errors.push('Unknown or missing "type".');
  if (typeof j.data !== 'object' || !j.data) errors.push('Missing "data" object.');
  if (errors.length) return { ok: false, errors };
  const d = j.data; const type = j.type as ContentType; const clean: any = {};
  switch (type) {
    case 'lesson':
      clean.description = str(d.description, 2000); clean.difficulty = ['beginner','intermediate','advanced'].includes(d.difficulty) ? d.difficulty : 'intermediate';
      clean.durationMin = Math.min(600, Math.max(1, Number(d.durationMin) || 30)); clean.objectives = strArr(d.objectives); clean.content = str(d.content, 100000);
      clean.keyPoints = strArr(d.keyPoints); clean.references = strArr(d.references);
      if (!clean.content) errors.push('Lesson has no "content".'); break;
    case 'flashcards':
      clean.cards = (Array.isArray(d.cards) ? d.cards : []).filter((c: any) => c && typeof c.front === 'string' && typeof c.back === 'string').slice(0, 500).map((c: any) => ({ front: str(c.front, 2000), back: str(c.back, 4000) }));
      if (!clean.cards.length) errors.push('No valid cards (need "front" and "back").'); break;
    case 'quiz':
      clean.questions = (Array.isArray(d.questions) ? d.questions : []).filter((q: any) => q && typeof q.question === 'string' && ['mcq','tf','short','case'].includes(q.kind)).slice(0, 300).map((q: any) => {
        const options = strArr(q.options); let answer = q.answer;
        if (q.kind === 'tf') answer = answer === true || String(answer).toLowerCase() === 'true';
        else if (q.kind === 'mcq' || (q.kind === 'case' && options.length)) { const n = typeof answer === 'number' ? answer : options.findIndex((o) => o === answer); answer = n >= 0 && n < options.length ? n : 0; }
        else answer = str(String(answer ?? ''), 4000);
        return { kind: q.kind, question: str(q.question, 4000), options, answer, explanation: str(q.explanation, 4000) };
      });
      if (!clean.questions.length) errors.push('No valid questions.'); break;
    case 'studyplan':
      clean.tasks = (Array.isArray(d.tasks) ? d.tasks : []).filter((t: any) => t && typeof t.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(String(t.date))).slice(0, 500).map((t: any) => ({ date: t.date, title: str(t.title, 300), minutes: Math.min(600, Math.max(5, Number(t.minutes) || 30)), subject: str(t.subject, 100) }));
      if (!clean.tasks.length) errors.push('No valid tasks (need "date" as YYYY-MM-DD and "title").'); break;
    case 'vocabulary':
      clean.items = (Array.isArray(d.items) ? d.items : []).filter((i: any) => i && typeof i.term === 'string' && typeof i.meaning === 'string').slice(0, 500).map((i: any) => ({ term: str(i.term, 200), meaning: str(i.meaning, 1000), example: str(i.example, 1000), note: str(i.note, 1000) }));
      if (!clean.items.length) errors.push('No valid items.'); break;
    case 'medicalcase':
      Object.assign(clean, { presentation: str(d.presentation), findings: str(d.findings), differential: strArr(d.differential), reasoning: str(d.reasoning, 50000), teachingPoints: strArr(d.teachingPoints), references: strArr(d.references) }); break;
    case 'mindmap': clean.outline = str(d.outline, 50000); if (!clean.outline) errors.push('Missing "outline".'); break;
    default: clean.body = str(d.body, 100000); clean.keyPoints = strArr(d.keyPoints); clean.searchTerms = strArr(d.searchTerms); clean.references = strArr(d.references);
      if (!clean.body) errors.push('Missing "body".');
  }
  return { ok: errors.length === 0, type, title: str(j.title, 300) || 'Untitled', data: clean, errors };
}

export function toMarkdown(p: Parsed): string {
  const d = p.data || {}; const L = (a?: string[]) => (a || []).map((x) => `- ${x}`).join('\n');
  switch (p.type) {
    case 'lesson': return `# ${p.title}\n\n${d.description}\n\n## Objectives\n${L(d.objectives)}\n\n${d.content}\n\n## Key points\n${L(d.keyPoints)}\n\n## References\n${L(d.references)}`;
    case 'flashcards': return `# ${p.title}\n\n` + d.cards.map((c: any) => `**${c.front}**\n\n${c.back}\n`).join('\n');
    case 'quiz': return `# ${p.title}\n\n` + d.questions.map((q: any, i: number) => `${i + 1}. ${q.question}\n${(q.options || []).map((o: string, j: number) => `   - ${String.fromCharCode(65 + j)}. ${o}`).join('\n')}\n   - Answer: ${q.kind === 'mcq' ? String.fromCharCode(65 + q.answer) : String(q.answer)}\n   - ${q.explanation || ''}`).join('\n\n');
    case 'studyplan': return `# ${p.title}\n\n| Date | Task | Min |\n|---|---|---|\n` + d.tasks.map((t: any) => `| ${t.date} | ${t.title} | ${t.minutes} |`).join('\n');
    case 'vocabulary': return `# ${p.title}\n\n| Term | Meaning | Example |\n|---|---|---|\n` + d.items.map((i: any) => `| ${i.term} | ${i.meaning} | ${i.example} |`).join('\n');
    case 'medicalcase': return `# ${p.title}\n\n${d.presentation}\n\n## Findings\n${d.findings}\n\n## Differential\n${L(d.differential)}\n\n## Reasoning\n${d.reasoning}\n\n## Teaching points\n${L(d.teachingPoints)}\n\n## References\n${L(d.references)}`;
    case 'mindmap': return `# ${p.title}\n\n${d.outline}`;
    default: return `# ${p.title}\n\n${d.body}\n\n## Key points\n${L(d.keyPoints)}\n\n${d.searchTerms?.length ? '## Search terms\n' + L(d.searchTerms) : ''}\n\n${d.references?.length ? '## References\n' + L(d.references) : ''}`;
  }
}
