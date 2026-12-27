export interface EducationalImageHit {
  url: string;
  title: string;
  attribution?: string;
  sourceUrl?: string;
}

const IMAGE_QUERY_MAP: Array<[RegExp, string]> = [
  [/سی[\s‌]*تی|ct\s*scan|computed\s*tomography|hrct|brain\s*ct|chest\s*ct|رادیولوژی|radiology/i, 'CT scan medical radiology axial'],
  [/ام[\s‌]*آر[\s‌]*آی|mri\s*scan|magnetic\s*resonance/i, 'MRI scan brain axial radiology'],
  [/نوار\s*قلب|ecg|ekg|electrocardiogram|stemi|afib|آریتمی|arrhythmia|av\s*block|قلب/i, '12 lead ECG electrocardiogram normal STEMI'],
  [/آناتومی\s*صورت|اناتومی\s*صورت|facial\s*anatomy|botox|بوتاکس|فیلر|filler|vascular|شریان\s*صورت|angular\s*artery|smas/i, 'facial arteries muscles anatomy illustration'],
  [/پوست|skin\s*layers|dermis|epidermis|رئولوژی|هیالورونیک|hyaluronic|collagen|کلاژن/i, 'human skin anatomy layers diagram'],
  [/سوختگی|burn|parkland|پارکلند|زخم|wound\s*healing/i, 'burn depth skin degree medical diagram'],
  [/دیابت|diabetes|dka|hhs|insul|انسولین|sglt2|glp-1/i, 'diabetes mellitus pancreas insulin mechanism diagram'],
  [/فشار\s*خون|hypertension|bp\s*guide/i, 'hypertension blood pressure vascular diagram'],
  [/شوک|سپسیس|sepsis|septic\s*shock/i, 'septic shock microcirculation organ diagram'],
  [/ریه|تنفس|pneumonia|پنومونی|آسم|asthma|copd|chest\s*x-?ray|cxr|گرافی\s*قفسه/i, 'chest X-ray normal anatomy lung'],
  [/تخمدان\s*پلی|pcos|polycystic\s*ovary/i, 'polycystic ovary syndrome PCOS diagram'],
  [/سلول\s*بنیادی|stem\s*cell|msc|ipsc|exosome|اگزوزوم/i, 'mesenchymal stem cell differentiation diagram'],
  [/pcr|qpcr|elisa|western\s*blot|flow\s*cytometry|فلوسیتومتری|آزمایشگاه/i, 'polymerase chain reaction PCR diagram'],
  [/مغز|سکت[هۀ]\s*مغزی|stroke|سرگیجه|vertigo|سردرد|headache|اعصاب/i, 'human brain cerebral arteries anatomy'],
  [/کلیه|نفرون|aki|ckd|renal|nephron/i, 'human kidney nephron anatomy diagram'],
  [/کبد|liver|hepat|گوارش/i, 'human liver biliary anatomy diagram'],
  [/ملانوما|سرطان\s*پوست|melanoma|dermoscopy|درموسکوپی/i, 'melanoma dermoscopy clinical image'],
  [/هوش\s*مصنوعی|neural\s*network|transformer|llm|machine\s*learning/i, 'artificial neural network architecture diagram'],
];

export function extractLessonImageQuery(topic: string, system = 'medicine'): string {
  const raw = String(topic || '').trim();
  for (const [re, enQuery] of IMAGE_QUERY_MAP) {
    if (re.test(raw)) return enQuery;
  }
  const latin = (raw.match(/[A-Za-z][A-Za-z0-9-]{2,}/g) || [])
    .filter((w) => !/^(the|and|for|with|from|lesson|guide|guideline|clinical|medical|part|step)$/i.test(w))
    .slice(0, 4)
    .join(' ');
  if (latin.length >= 4) {
    const suffix = system === 'medicine' ? 'medical anatomy diagram' : system === 'aesthetic' ? 'anatomy dermatology' : 'diagram';
    return `${latin} ${suffix}`;
  }
  if (system === 'aesthetic') return 'facial anatomy muscles arteries illustration';
  if (system === 'biomedical') return 'stem cell biology diagram';
  if (system === 'medicine') return 'clinical anatomy medical diagram';
  if (system === 'ai') return 'neural network diagram';
  return 'scientific diagram illustration';
}

export function extractPlainSummaryFromBrokenJson(raw: string): string {
  const t = String(raw || '').trim();
  // Pull readable title/steps/labels if a chart/diagram block got slightly truncated
  const titleMatch = t.match(/"title"\s*:\s*"([^"]+)"/);
  const lines: string[] = [];
  if (titleMatch?.[1]) lines.push(`**${titleMatch[1]}**`);
  const itemMatches = [...t.matchAll(/"(?:label|title)"\s*:\s*"([^"]+)"(?:\s*,\s*"(?:detail|value|note)"\s*:\s*"?([^",}\]]+)"?)?/g)];
  for (const m of itemMatches) {
    if (m[1] === titleMatch?.[1]) continue;
    if (m[2]) lines.push(`- **${m[1]}**: ${m[2]}`);
    else lines.push(`- ${m[1]}`);
  }
  return lines.join('\n');
}

export function stripLeakedCodeOrJson(md: string, opts?: { allowCode?: boolean }): string {
  let out = String(md || '').replace(/\r/g, '').trim();
  if (!out) return '';

  const allowCode = Boolean(opts?.allowCode);

  // 1. If the entire response was accidentally wrapped inside ```markdown ... ``` or ```md ... ```, unwrap it.
  const wholeWrap = out.match(/^```(?:markdown|md)\s*\n([\s\S]*?)\n```$/i);
  if (wholeWrap) out = wholeWrap[1].trim();

  // 2. If the model accidentally returned a JSON object containing a "content" string field, extract it.
  if (out.startsWith('{') && /"content"\s*:/.test(out)) {
    try {
      const parsed = JSON.parse(out);
      if (typeof parsed?.content === 'string' && parsed.content.length > 40) {
        out = parsed.content.trim();
      }
    } catch {
      // Truncated JSON wrapper: try pulling the escaped string value after "content": "
      const m = out.match(/"content"\s*:\s*"([\s\S]+)$/);
      if (m?.[1]) {
        out = m[1]
          .replace(/",?\s*"(?:keyPoints|references|mindMap|slides)"[\s\S]*$/, '')
          .replace(/\\n/g, '\n')
          .replace(/\\"/g, '"')
          .replace(/\\t/g, '  ')
          .trim();
      }
    }
  }

  // 3. Handle fenced code blocks cleanly so raw JSON dumps NEVER leak into lessons.
  out = out.replace(/```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g, (full, rawLang, body) => {
    const lang = String(rawLang || '').toLowerCase().trim();
    const trimmedBody = String(body || '').trim();

    if (lang === 'markdown' || lang === 'md') {
      return trimmedBody;
    }

    if (lang === 'chart' || lang === 'diagram') {
      try {
        JSON.parse(trimmedBody);
        return full;
      } catch {
        const readable = extractPlainSummaryFromBrokenJson(trimmedBody);
        return readable || '';
      }
    }

    if (lang === 'json' || (!lang && trimmedBody.startsWith('{') && trimmedBody.endsWith('}'))) {
      try {
        const obj = JSON.parse(trimmedBody);
        if (obj && (Array.isArray(obj.steps) || Array.isArray(obj.data))) {
          return extractPlainSummaryFromBrokenJson(trimmedBody);
        }
      } catch {
        // Fall through
      }
      if (!allowCode) {
        return extractPlainSummaryFromBrokenJson(trimmedBody);
      }
    }

    if (!allowCode && (!lang || lang === 'text' || lang === 'plaintext') && /"title"\s*:|"steps"\s*:|"type"\s*:/.test(trimmedBody)) {
      return extractPlainSummaryFromBrokenJson(trimmedBody);
    }

    return full;
  });

  // 4. Clean any dangling unclosed ``` fence at the very end (caused by truncation).
  const fenceCount = (out.match(/^```/gm) || []).length;
  if (fenceCount % 2 === 1) {
    out = out.replace(/\n```[a-zA-Z0-9_-]*[\s\S]*$/, '').trim();
  }

  // 5. Collapse excessive blank lines.
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

export function buildFallbackMindMap(title: string, description: string, keyPoints: string[]) {
  const cleanTitle = (title || 'Lesson Overview').slice(0, 72);
  const items = (keyPoints || []).filter(Boolean).slice(0, 8);
  const groups: Array<{ id: string; label: string; detail: string; children: Array<{ id: string; label: string; detail: string }> }> = [];

  if (items.length === 0) {
    groups.push({
      id: 'b-1',
      label: 'Core Principles',
      detail: description || cleanTitle,
      children: [{ id: 'b-1-1', label: cleanTitle, detail: description || cleanTitle }],
    });
  } else {
    const chunkSize = Math.ceil(items.length / Math.min(4, items.length));
    let bi = 0;
    for (let i = 0; i < items.length; i += chunkSize) {
      const slice = items.slice(i, i + chunkSize);
      bi++;
      groups.push({
        id: `branch-${bi}`,
        label: slice[0].length > 34 ? `${slice[0].slice(0, 34)}…` : slice[0],
        detail: slice[0],
        children: slice.map((pt, j) => ({
          id: `branch-${bi}-${j + 1}`,
          label: pt.length > 36 ? `${pt.slice(0, 36)}…` : pt,
          detail: pt,
        })),
      });
    }
  }

  return {
    id: 'root',
    label: cleanTitle,
    detail: description || cleanTitle,
    children: groups,
  };
}
