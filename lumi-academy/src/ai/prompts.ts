export type ContentType = 'answer' | 'lesson' | 'flashcards' | 'quiz' | 'studyplan' | 'research' | 'medicalcase' | 'vocabulary' | 'summary' | 'mindmap';
export interface ActionDef { id: string; type: ContentType; fa: string; en: string; task: string; medical?: boolean }

export const ACTIONS: ActionDef[] = [
  { id: 'ask', type: 'answer', fa: 'پرسیدن سؤال', en: 'Ask a question', task: 'Answer my question clearly and accurately.' },
  { id: 'explain', type: 'answer', fa: 'توضیح مبحث دشوار', en: 'Explain a difficult topic', task: 'Explain this topic step by step, from fundamentals to advanced details, with analogies and common misconceptions.' },
  { id: 'summarize', type: 'summary', fa: 'خلاصه‌سازی سند', en: 'Summarize a document', task: 'Summarize the provided material faithfully. Do not add facts that are not in the material; mark any addition clearly as "outside the material".' },
  { id: 'lesson', type: 'lesson', fa: 'ساخت درس', en: 'Create a lesson', task: 'Create a complete structured lesson: learning objectives, detailed explanation, important definitions, tables, practical examples, clinical or real-world applications, common mistakes, key takeaways, review questions, references only when you are certain they exist.' },
  { id: 'flashcards', type: 'flashcards', fa: 'ساخت فلش‌کارت', en: 'Generate flashcards', task: 'Create high-quality atomic flashcards (one fact per card) for active recall.' },
  { id: 'quiz', type: 'quiz', fa: 'ساخت آزمون', en: 'Generate a quiz', task: 'Create a quiz mixing multiple-choice, true/false and short-answer questions, each with an explanation.' },
  { id: 'studyplan', type: 'studyplan', fa: 'برنامه مطالعه', en: 'Create a study plan', task: 'Create a realistic dated study plan with daily tasks and durations in minutes. Include review days.' },
  { id: 'mistakes', type: 'answer', fa: 'تحلیل پاسخ‌های اشتباه', en: 'Analyze incorrect answers', task: 'Analyze my incorrect answers: identify the underlying knowledge gaps, explain each error, and suggest what to review.' },
  { id: 'medicalcase', type: 'medicalcase', fa: 'تحلیل/ساخت کیس بالینی', en: 'Explain / create a medical case', task: 'Create or analyze an educational clinical case with a stepwise differential diagnosis and reasoning. Educational only.', medical: true },
  { id: 'research', type: 'research', fa: 'پژوهش یک موضوع', en: 'Research a topic', task: 'Give a structured overview of this research topic, key concepts, typical study designs, and open questions. You cannot browse unless I tell you the search was done; do NOT invent citations. Suggest search terms I can use in PubMed/Europe PMC.' },
  { id: 'compare', type: 'research', fa: 'مقایسه مقالات علمی', en: 'Compare scientific articles', task: 'Compare the provided articles (design, population, outcomes, limitations, bias risk, conclusions) in a table, using only the text I provided.' },
  { id: 'mindmap', type: 'mindmap', fa: 'ساخت مایند مپ', en: 'Create a mind map', task: 'Create a hierarchical mind map outline of this topic.' },
  { id: 'translate', type: 'answer', fa: 'ترجمه و توضیح متن انگلیسی', en: 'Translate & explain English text', task: 'Translate the English text into Persian, then explain difficult vocabulary, grammar and idioms.' },
  { id: 'vocab', type: 'vocabulary', fa: 'تمرین واژگان', en: 'Vocabulary exercises', task: 'Create a vocabulary set with meaning, example sentence, and a short mnemonic or note.' },
  { id: 'writing', type: 'answer', fa: 'تصحیح نوشتار', en: 'Writing correction', task: 'Correct my writing: show the corrected version, list each error with a brief grammar explanation, and rate it against the target exam criteria if specified.' },
  { id: 'speaking', type: 'answer', fa: 'شبیه‌سازی گفتاری / مکالمه', en: 'Speaking / conversation practice', task: 'Create a realistic speaking-test or conversation script with model answers and feedback criteria.' },
];

const SCHEMAS: Record<ContentType, string> = {
  lesson: '{"lumi":1,"type":"lesson","title":"","data":{"description":"","difficulty":"beginner|intermediate|advanced","durationMin":30,"objectives":["..."],"content":"Markdown body, may include tables","keyPoints":["..."],"references":["only real, verifiable references"]}}',
  flashcards: '{"lumi":1,"type":"flashcards","title":"","data":{"cards":[{"front":"","back":""}]}}',
  quiz: '{"lumi":1,"type":"quiz","title":"","data":{"questions":[{"kind":"mcq|tf|short|case","question":"","options":["A","B","C","D"],"answer":"for mcq: the index number (0-based); for tf: true or false; for short: model answer text","explanation":""}]}}',
  studyplan: '{"lumi":1,"type":"studyplan","title":"","data":{"tasks":[{"date":"YYYY-MM-DD","title":"","minutes":45,"subject":""}]}}',
  research: '{"lumi":1,"type":"research","title":"","data":{"body":"Markdown","keyPoints":["..."],"searchTerms":["..."],"references":["only real, verifiable references"]}}',
  medicalcase: '{"lumi":1,"type":"medicalcase","title":"","data":{"presentation":"","findings":"","differential":["..."],"reasoning":"Markdown","teachingPoints":["..."],"references":["only real, verifiable references"]}}',
  vocabulary: '{"lumi":1,"type":"vocabulary","title":"","data":{"items":[{"term":"","meaning":"","example":"","note":""}]}}',
  answer: '{"lumi":1,"type":"answer","title":"short title of the question/topic","data":{"body":"Markdown: the full direct answer / explanation / correction (NOT a summary)","keyPoints":["..."],"references":["only real, verifiable references"]}}',
  summary: '{"lumi":1,"type":"summary","title":"","data":{"body":"Markdown","keyPoints":["..."]}}',
  mindmap: '{"lumi":1,"type":"mindmap","title":"","data":{"outline":"Markdown nested bullet list"}}',
};

export const MAX_CHARS = 12000;

export interface BuildOpts { action: ActionDef; subject: string; request: string; material: string; lang: 'fa' | 'en'; difficulty?: string; medicalSafety: boolean; aestheticSafety: boolean; part?: [number, number] }

export function buildPrompt(o: BuildOpts): string {
  const L = o.lang === 'fa' ? 'Persian (keep medical/technical terms in English in parentheses)' : 'English';
  const safety = [
    'ACCURACY RULES: Do not fabricate facts, drug doses, guidelines, DOIs or citations. If unsure, say "uncertain". You cannot see my files except text pasted below. You have not searched the internet unless you actually did so in this chat, and if you did, say so.',
    o.medicalSafety ? 'MEDICAL SAFETY: Educational content only, not clinical advice. Name the guideline/source for clinical claims, state that I must verify against the current version, and never claim a guideline is current.' : '',
    o.aestheticSafety ? 'AESTHETIC MEDICINE: Give evidence-based educational explanations. Clearly label what is established evidence vs. expert opinion vs. uncertain practice. Highlight contraindications and complication risks.' : '',
  ].filter(Boolean).join('\n');
  const parts = [
    `You are the AI tutor for my personal learning platform LUMI Academy.`,
    `TASK: ${o.action.task}`,
    `SUBJECT: ${o.subject || 'General'}`,
    o.difficulty ? `DIFFICULTY: ${o.difficulty}` : '',
    `OUTPUT LANGUAGE: ${L}`,
    o.request ? `MY REQUEST:\n${o.request}` : '',
    safety,
    o.part ? `This material is split in parts. This is part ${o.part[0]} of ${o.part[1]}. ${o.part[0] < o.part[1] ? 'Reply only with the JSON for this part; I will send the next parts separately.' : ''}` : '',
    o.material ? `--- MATERIAL START ---\n${o.material}\n--- MATERIAL END ---` : '',
    `OUTPUT FORMAT: Reply with ONE JSON object inside a single \`\`\`json code block and nothing else. Shape:\n${SCHEMAS[o.action.type]}\nUse valid JSON (double quotes, no trailing commas, escape newlines as \\n inside strings).`,
  ];
  return parts.filter(Boolean).join('\n\n');
}

export function chunkText(text: string, size = MAX_CHARS): string[] {
  if (text.length <= size) return [text];
  const out: string[] = []; let cur = '';
  for (const para of text.split(/\n\n+/)) {
    if ((cur + '\n\n' + para).length > size && cur) { out.push(cur); cur = ''; }
    if (para.length > size) { for (let i = 0; i < para.length; i += size) out.push(para.slice(i, i + size)); } else cur = cur ? cur + '\n\n' + para : para;
  }
  if (cur) out.push(cur);
  return out;
}
