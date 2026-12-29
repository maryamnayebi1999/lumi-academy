import { put, putMany, uid } from '../db/db';
import { addXP } from './aiBus';
import { apiFetchJson } from './apiClient';
import { LiveSource, runServerOrClientWebSearch } from './liveWeb';
import { today } from './util';
import {
  extractCardsFromMarkdownFallback,
  mapSmartCardsToStore,
  mapSmartQuestionsToStore,
  normalizeStudyPlanTasks,
  SmartExecutionAction,
} from './aiExecCore';
import { extractJson, toMarkdown, validate } from '../ai/validate';
import { ACTIONS } from '../ai/prompts';
import { resolveLessonImage } from '../data/seedContent';
import { stripLeakedCodeOrJson } from './lessonSanitizer';

export interface AutonomousExecutionParams {
  actionId: string;
  request: string;
  material?: string;
  system?: string;
  sub?: string;
  difficulty?: string;
  useWebSearch?: boolean;
  lang: 'fa' | 'en';
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface AutonomousExecutionResult {
  ok: boolean;
  actionId: string;
  savedType: string;
  title: string;
  markdownPreview: string;
  sources: LiveSource[];
  countSaved: number;
  savedId?: string;
  destinationRoute: string;
  destinationLabelFa: string;
  destinationLabelEn: string;
  xpEarned: number;
  error?: string;
}

function destFor(type: string, system: string, sub: string) {
  switch (type) {
    case 'lesson':
      return {
        route: system && sub ? `subject/${system}/${sub}` : 'hub',
        fa: 'ذخیره خودکار در تب «درس‌ها»',
        en: 'Auto-saved to Subject Lessons',
      };
    case 'flashcards':
    case 'vocabulary':
      return {
        route: system && sub ? `subject/${system}/${sub}` : 'flashcards',
        fa: 'ذخیره خودکار در استودیو فلش‌کارت',
        en: 'Auto-saved to Flashcards Studio',
      };
    case 'quiz':
      return {
        route: system && sub ? `subject/${system}/${sub}` : 'quizzes',
        fa: 'ذخیره خودکار در بانک سؤالات و آزمون‌ها',
        en: 'Auto-saved to Quiz Bank',
      };
    case 'studyplan':
      return {
        route: 'planner',
        fa: 'افزوده شد به پلنر و تقویم مطالعه',
        en: 'Auto-added to Study Planner & Calendar',
      };
    case 'mindmap':
      return {
        route: 'mindmaps',
        fa: 'ذخیره خودکار در اطلس مایندمپ‌ها',
        en: 'Auto-saved to Mind Maps Atlas',
      };
    case 'medicalcase':
      return {
        route: system && sub ? `subject/${system}/${sub}` : 'cases',
        fa: 'ذخیره خودکار در کیس‌های بالینی',
        en: 'Auto-saved to Clinical Cases',
      };
    default:
      return {
        route: system && sub ? `subject/${system}/${sub}` : 'ai',
        fa: 'ذخیره خودکار در یادداشت‌ها و نتایج AI',
        en: 'Auto-saved to Notes & AI Results',
      };
  }
}

export async function executeLumiAiAction(params: AutonomousExecutionParams): Promise<AutonomousExecutionResult> {
  const {
    actionId,
    request,
    material = '',
    system = 'medicine',
    sub = '',
    difficulty = 'intermediate',
    useWebSearch = true,
    lang,
    history = [],
  } = params;
  const fa = lang === 'fa';
  const sys = system || 'medicine';
  const act = (actionId || 'ask') as SmartExecutionAction;
  const topicText = (request || material || '').trim();

  if (!topicText) {
    return {
      ok: false,
      actionId: act,
      savedType: 'error',
      title: fa ? 'درخواست خالی است' : 'Empty request',
      markdownPreview: '',
      sources: [],
      countSaved: 0,
      destinationRoute: 'ai',
      destinationLabelFa: '',
      destinationLabelEn: '',
      xpEarned: 0,
      error: fa ? 'لطفاً موضوع یا سؤال خود را بنویسید.' : 'Please enter a topic or request.',
    };
  }

  const todayStr = today();

  try {
    // 1. LESSON: call /api/ai/generate-lesson and save directly into `lessons`
    if (act === 'lesson') {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-lesson',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: material ? `${topicText}\n\n${material.slice(0, 4000)}` : topicText,
            system: sys,
            level: difficulty,
            lang,
            useWebSearch,
          }),
        },
        lang
      );
      if (!res.ok || !res.data?.lesson) throw new Error(res.error || (fa ? 'خطا در تولید درس با AI.' : 'AI lesson generation failed.'));
      const data = res.data;
      const gen = data.lesson;
      const refs: string[] = Array.isArray(gen.references) ? [...gen.references] : [];
      const sources: LiveSource[] = Array.isArray(data.sources) ? data.sources : [];
      sources.slice(0, 4).forEach((s) => refs.push(`${s.title || s.url} — ${s.url}`));

      const newId = uid();
      const fetchedImages = Array.isArray(data.images) ? data.images : [];
      const primaryImage =
        resolveLessonImage(sys, sub, `${gen.title || ''} ${topicText}`) ||
        fetchedImages[0]?.url;
      const cleanContent = stripLeakedCodeOrJson(gen.content || '', {
        allowCode: sys === 'programming' || sys === 'ai',
      });
      await put('lessons', {
        id: newId,
        system: sys,
        sub,
        title: gen.title || topicText.slice(0, 90),
        description: gen.description || '',
        difficulty: gen.difficulty || difficulty,
        durationMin: Number(gen.durationMin) || 35,
        objectives: Array.isArray(gen.objectives) ? gen.objectives : [],
        content: cleanContent,
        keyPoints: Array.isArray(gen.keyPoints) ? gen.keyPoints : [],
        references: refs,
        mindMap: gen.mindMap,
        slides: Array.isArray(gen.slides) ? gen.slides : [],
        imageUrl: primaryImage,
        imageCaption: gen.title || topicText.slice(0, 90),
        galleryImages: fetchedImages,
        done: false,
        created: todayStr,
        source: 'lumi-ai-auto',
      });
      await put('history', { id: uid(), date: todayStr, ts: Date.now(), action: act, subject: sys, prompt: topicText, imported: true });
      addXP(40);
      const dest = destFor('lesson', sys, sub);
      return {
        ok: true,
        actionId: act,
        savedType: 'lesson',
        title: gen.title || topicText.slice(0, 90),
        markdownPreview: `${gen.description || ''}\n\n${cleanContent.slice(0, 1200)}`,
        sources,
        countSaved: 1,
        savedId: newId,
        destinationRoute: dest.route,
        destinationLabelFa: dest.fa,
        destinationLabelEn: dest.en,
        xpEarned: 40,
      };
    }

    // 2. FLASHCARDS / VOCAB: call /api/ai/generate-flashcards and save directly into `cards`
    if (act === 'flashcards' || act === 'vocab') {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-flashcards',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topicText,
            notes: material.slice(0, 4500),
            count: 8,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !Array.isArray(res.data?.cards)) throw new Error(res.error || (fa ? 'خطا در تولید فلش‌کارت.' : 'Flashcard generation failed.'));
      const data = res.data;
      const mapped = mapSmartCardsToStore(data.cards, { system: sys, sub, source: 'lumi-ai-auto' }, todayStr).map((c) => ({
        id: uid(),
        ...c,
      }));
      if (mapped.length === 0) throw new Error(fa ? 'فلش‌کارت معتبری تولید نشد.' : 'No valid flashcards generated.');
      await putMany('cards', mapped);
      await put('history', { id: uid(), date: todayStr, ts: Date.now(), action: act, subject: sys, prompt: topicText, imported: true });
      addXP(25);
      const dest = destFor('flashcards', sys, sub);
      return {
        ok: true,
        actionId: act,
        savedType: 'flashcards',
        title: topicText.slice(0, 72),
        markdownPreview: mapped.slice(0, 4).map((c, idx) => `${idx + 1}. **${c.front}**\n   ↳ ${c.back}`).join('\n\n'),
        sources: [],
        countSaved: mapped.length,
        destinationRoute: dest.route,
        destinationLabelFa: dest.fa,
        destinationLabelEn: dest.en,
        xpEarned: 25,
      };
    }

    // 3. QUIZ: call /api/ai/generate-quiz and save directly into `questions`
    if (act === 'quiz') {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-quiz',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topicText,
            notes: material.slice(0, 4500),
            system: sys,
            count: 6,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !Array.isArray(res.data?.questions)) throw new Error(res.error || (fa ? 'خطا در تولید آزمون.' : 'Quiz generation failed.'));
      const data = res.data;
      const mapped = mapSmartQuestionsToStore(data.questions, { system: sys, sub, source: 'lumi-ai-auto' }, todayStr).map((q) => ({
        id: uid(),
        ...q,
      }));
      if (mapped.length === 0) throw new Error(fa ? 'سؤال معتبری تولید نشد.' : 'No valid quiz questions generated.');
      await putMany('questions', mapped);
      await put('history', { id: uid(), date: todayStr, ts: Date.now(), action: act, subject: sys, prompt: topicText, imported: true });
      addXP(30);
      const dest = destFor('quiz', sys, sub);
      return {
        ok: true,
        actionId: act,
        savedType: 'quiz',
        title: topicText.slice(0, 72),
        markdownPreview: mapped.slice(0, 4).map((q, idx) => `${idx + 1}. [${q.kind.toUpperCase()}] ${q.question}`).join('\n\n'),
        sources: [],
        countSaved: mapped.length,
        destinationRoute: dest.route,
        destinationLabelFa: dest.fa,
        destinationLabelEn: dest.en,
        xpEarned: 30,
      };
    }

    // 4. MINDMAP: call /api/ai/generate-mindmap and save as structured interactive mindMap note + attached if lesson exists
    if (act === 'mindmap') {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-mindmap',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topicText,
            notes: material.slice(0, 4000),
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data?.mindMap) throw new Error(res.error || (fa ? 'خطا در تولید مایندمپ.' : 'Mind map generation failed.'));
      const data = res.data;
      const mm = data.mindMap;
      const outlineLines: string[] = [`- **${mm.label || mm.title || topicText}**`];
      for (const b of mm.children || []) {
        outlineLines.push(`  - **${b.label}**: ${b.detail || ''}`);
        for (const c of b.children || []) {
          outlineLines.push(`    - ${c.label}: ${c.detail || ''}`);
        }
      }
      const noteId = uid();
      await put('notes', {
        id: noteId,
        kind: 'note',
        system: sys,
        sub,
        title: mm.title || mm.label || topicText.slice(0, 70),
        body: outlineLines.join('\n'),
        fields: { type: 'mindmap', mindMap: mm, action: 'mindmap', ai: true },
        date: todayStr,
      });
      await put('history', { id: uid(), date: todayStr, ts: Date.now(), action: act, subject: sys, prompt: topicText, imported: true });
      addXP(25);
      const dest = destFor('mindmap', sys, sub);
      return {
        ok: true,
        actionId: act,
        savedType: 'mindmap',
        title: mm.title || mm.label || topicText.slice(0, 70),
        markdownPreview: outlineLines.join('\n'),
        sources: [],
        countSaved: 1,
        savedId: noteId,
        destinationRoute: dest.route,
        destinationLabelFa: dest.fa,
        destinationLabelEn: dest.en,
        xpEarned: 25,
      };
    }

    // 5. STUDYPLAN: call /api/ai/chat requesting strict studyplan tasks JSON and auto-insert into `tasks`
    if (act === 'studyplan') {
      const res = await apiFetchJson<any>(
        '/api/ai/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Create a concrete study schedule for today (${todayStr}) and the upcoming days about:\n"${topicText}"\n${material ? `Context:\n${material.slice(0, 2500)}` : ''}\nReply ONLY with a valid JSON object: {"tasks":[{"date":"${todayStr}","title":"...","minutes":30,"priority":"high"}]}.`,
            system: sys,
            useWebSearch: false,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || (fa ? 'خطا در ساخت برنامه مطالعه.' : 'Study plan generation failed.'));
      const data = res.data;
      const json = extractJson(data.text || '');
      const tasks = normalizeStudyPlanTasks(
        json?.tasks ? { tasks: json.tasks } : json?.data?.tasks ? { tasks: json.data.tasks } : { text: data.text || '' },
        { defaultDate: todayStr, defaultSystem: sys, defaultSub: sub, lang }
      ).map((t) => ({ id: uid(), ...t }));

      if (tasks.length === 0) {
        tasks.push({
          id: uid(),
          date: todayStr,
          title: topicText.slice(0, 120),
          minutes: 30,
          system: sys,
          sub,
          subject: sys,
          priority: 'high',
          done: false,
          source: 'lumi-ai',
        });
      }

      await putMany('tasks', tasks);
      await put('history', { id: uid(), date: todayStr, ts: Date.now(), action: act, subject: sys, prompt: topicText, imported: true });
      addXP(20);
      const dest = destFor('studyplan', sys, sub);
      return {
        ok: true,
        actionId: act,
        savedType: 'studyplan',
        title: fa ? `${tasks.length} برنامه به پلنر اضافه شد` : `${tasks.length} tasks added to Planner`,
        markdownPreview: tasks.map((t) => `- [${t.date}] **${t.title}** (${t.minutes} min)`).join('\n'),
        sources: [],
        countSaved: tasks.length,
        destinationRoute: dest.route,
        destinationLabelFa: dest.fa,
        destinationLabelEn: dest.en,
        xpEarned: 20,
      };
    }

    // 6. GENERAL / RESEARCH / CASE / SUMMARY / TRANSLATE / WRITING -> call /api/ai/chat with live web grounding + auto-save
    const actDef = ACTIONS.find((a) => a.id === act);
    const augmentedPrompt = [
      actDef ? `Task: ${actDef.task}` : '',
      topicText,
      material ? `\nReference Material:\n${material.slice(0, 6000)}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const res = await apiFetchJson<any>(
      '/api/ai/chat',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: augmentedPrompt,
          history,
          useWebSearch,
          lang,
          system: sys,
        }),
      },
      lang
    );
    if (!res.ok || !res.data) {
      // Fallback: if AI backend or key is missing (e.g. GitHub Pages) but web search is enabled, perform live web search automatically
      if ((res.noBackend || res.status === 503) && useWebSearch) {
        const webRes = await runServerOrClientWebSearch(topicText);
        if (webRes.sources.length > 0) {
          const md = webRes.sources
            .map((s, idx) => `${idx + 1}. **[${s.title}](${s.url})** ${s.meta ? `(${s.meta})` : ''}\n${s.snippet || ''}`)
            .join('\n\n');
          const noteId = uid();
          await put('notes', {
            id: noteId,
            kind: act === 'medicalcase' ? 'case' : 'note',
            system: sys,
            sub,
            title: topicText.slice(0, 75),
            body: md,
            fields: { type: act, action: act, ai: true, webOnly: true },
            date: todayStr,
          });
          const dest = destFor('note', sys, sub);
          return {
            ok: true,
            actionId: act,
            savedType: 'web-research',
            title: topicText.slice(0, 75),
            markdownPreview: md,
            sources: webRes.sources,
            countSaved: webRes.sources.length,
            savedId: noteId,
            destinationRoute: dest.route,
            destinationLabelFa: fa ? 'منابع زنده اینترنت یافت و در یادداشت‌ها ذخیره شد' : 'Live sources retrieved & saved',
            destinationLabelEn: 'Live web sources retrieved & saved',
            xpEarned: 15,
          };
        }
      }
      throw new Error(res.error || (fa ? 'خطا در ارتباط با هوش مصنوعی.' : 'AI request failed.'));
    }
    const data = res.data;

    const replyText = String(data.text || '').trim();
    const sources: LiveSource[] = Array.isArray(data.sources) ? data.sources : [];
    const srcBlock = sources.length
      ? `\n\n### ${fa ? 'منابع علمی استخراج‌شده' : 'Verified Sources'}\n${sources.map((s) => `- [${s.title}](${s.url})`).join('\n')}`
      : '';
    const fullMd = `${replyText}${srcBlock}`;
    const noteId = uid();
    const kind = act === 'medicalcase' ? 'case' : 'note';
    await put('notes', {
      id: noteId,
      kind,
      system: sys,
      sub,
      title: topicText.slice(0, 75),
      body: fullMd,
      fields: { type: act === 'medicalcase' ? 'medicalcase' : act, action: act, ai: true },
      date: todayStr,
    });
    await put('history', { id: uid(), date: todayStr, ts: Date.now(), action: act, subject: sys, prompt: topicText, response: replyText.slice(0, 12000), imported: true });
    addXP(20);
    const dest = destFor(kind === 'case' ? 'medicalcase' : 'note', sys, sub);
    return {
      ok: true,
      actionId: act,
      savedType: kind === 'case' ? 'medicalcase' : actDef?.type || 'answer',
      title: topicText.slice(0, 75),
      markdownPreview: fullMd,
      sources,
      countSaved: 1,
      savedId: noteId,
      destinationRoute: dest.route,
      destinationLabelFa: dest.fa,
      destinationLabelEn: dest.en,
      xpEarned: 20,
    };
  } catch (err: any) {
    return {
      ok: false,
      actionId: act,
      savedType: 'error',
      title: topicText.slice(0, 60),
      markdownPreview: '',
      sources: [],
      countSaved: 0,
      destinationRoute: 'ai',
      destinationLabelFa: '',
      destinationLabelEn: '',
      xpEarned: 0,
      error: err?.message || (fa ? 'خطا در اجرای خودکار LUMI AI.' : 'Autonomous LUMI AI execution failed.'),
    };
  }
}

export async function createCardsFromTextOrImage(params: {
  topic: string;
  notes?: string;
  system: string;
  sub?: string;
  lang: 'fa' | 'en';
  fallbackCards?: Array<{ front: string; back: string }>;
}): Promise<{ ok: boolean; count: number; mode: 'ai' | 'fallback'; error?: string }> {
  const todayStr = today();
  const res = await apiFetchJson<any>(
    '/api/ai/generate-flashcards',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: params.topic,
        notes: params.notes || '',
        count: 6,
        lang: params.lang,
      }),
    },
    params.lang
  );
  if (res.ok && Array.isArray(res.data?.cards) && res.data.cards.length > 0) {
    const mapped = mapSmartCardsToStore(res.data.cards, { system: params.system, sub: params.sub, source: 'lumi-ai-auto' }, todayStr).map((c) => ({
      id: uid(),
      ...c,
    }));
    await putMany('cards', mapped);
    addXP(20);
    return { ok: true, count: mapped.length, mode: 'ai' };
  }

  const parsedFallback = extractCardsFromMarkdownFallback(params.notes || '');
  const seedList = parsedFallback.length > 0 ? parsedFallback : params.fallbackCards || [];
  if (seedList.length > 0) {
    const mapped = mapSmartCardsToStore(seedList, { system: params.system, sub: params.sub, source: 'smart-extract' }, todayStr).map((c) => ({
      id: uid(),
      ...c,
    }));
    await putMany('cards', mapped);
    addXP(12);
    return { ok: true, count: mapped.length, mode: 'fallback' };
  }

  return { ok: false, count: 0, mode: 'fallback', error: 'No flashcards generated' };
}

export async function readClipboardAndAutoImport(ctx: { system?: string; sub?: string; action?: string }): Promise<{
  ok: boolean;
  raw: string;
  savedType: string;
  title: string;
  markdown: string;
  error?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
    return {
      ok: false,
      raw: '',
      savedType: '',
      title: '',
      markdown: '',
      error: 'Clipboard read is not permitted in this browser context; paste into the field below.',
    };
  }
  try {
    const raw = (await navigator.clipboard.readText()).trim();
    if (!raw) {
      return { ok: false, raw: '', savedType: '', title: '', markdown: '', error: 'Clipboard is empty.' };
    }
    const v = validate(raw);
    const todayStr = today();
    const base = { system: ctx.system || 'medicine', sub: ctx.sub || '' };

    if (v.ok && v.type) {
      const d = v.data;
      const title = v.title || 'AI Import';
      switch (v.type) {
        case 'lesson':
          await put('lessons', { id: uid(), ...base, title, description: d.description, difficulty: d.difficulty, durationMin: d.durationMin, objectives: d.objectives, content: d.content, keyPoints: d.keyPoints, references: d.references, done: false, source: 'external-ai', created: todayStr });
          break;
        case 'flashcards':
          await putMany('cards', mapSmartCardsToStore(d.cards, { ...base, source: 'external-ai' }, todayStr).map((c) => ({ id: uid(), ...c })));
          break;
        case 'quiz':
          await putMany('questions', mapSmartQuestionsToStore(d.questions, { ...base, source: 'external-ai' }, todayStr).map((q) => ({ id: uid(), ...q })));
          break;
        case 'studyplan':
          await putMany('tasks', normalizeStudyPlanTasks({ tasks: d.tasks }, { defaultDate: todayStr, defaultSystem: base.system, defaultSub: base.sub }).map((t) => ({ id: uid(), ...t })));
          break;
        case 'vocabulary':
          await putMany('cards', mapSmartCardsToStore((d.items || []).map((i: any) => ({ front: i.term, back: i.meaning, example: i.example || '', mnemonic: i.note || '' })), { ...base, source: 'external-ai' }, todayStr).map((c) => ({ id: uid(), ...c })));
          break;
        case 'medicalcase':
          await put('notes', { id: uid(), kind: 'case', ...base, title, body: toMarkdown(v), fields: { type: 'medicalcase', action: ctx.action, ai: true }, date: todayStr });
          break;
        default:
          await put('notes', { id: uid(), kind: 'note', ...base, title, body: toMarkdown(v), fields: { type: v.type, action: ctx.action, ai: true }, date: todayStr });
      }
      addXP(20);
      return { ok: true, raw, savedType: v.type, title, markdown: toMarkdown(v) };
    }

    // Save raw Markdown directly if not LUMI JSON
    await put('notes', {
      id: uid(),
      kind: 'note',
      ...base,
      title: raw.split('\n')[0].replace(/[#*]/g, '').trim().slice(0, 65) || 'External AI Note',
      body: raw,
      fields: { type: 'markdown', action: ctx.action, ai: true },
      date: todayStr,
    });
    addXP(10);
    return {
      ok: true,
      raw,
      savedType: 'note',
      title: raw.split('\n')[0].slice(0, 65),
      markdown: raw,
    };
  } catch (err: any) {
    return {
      ok: false,
      raw: '',
      savedType: '',
      title: '',
      markdown: '',
      error: err?.message || 'Clipboard access denied.',
    };
  }
}
