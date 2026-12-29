import { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FileJson,
  FileText,
  Globe,
  Languages,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { LessonAnnotator } from '../components/LessonAnnotator';
import { Markdown } from '../components/Markdown';
import { getAllBilingualBriefings, getTodayFeaturedArticle } from '../data/dailyUpdates';
import { del, put, putMany, uid, useStore } from '../db/db';
import { useI18n } from '../i18n';
import { addXP } from '../lib/aiBus';
import { validateArticleTranslationPayload } from '../lib/curriculumEngine';
import { runServerOrClientWebSearch } from '../lib/liveWeb';
import { newSM2 } from '../lib/sm2';
import { today } from '../lib/util';
import { apiFetchJson } from '../lib/apiClient';
import { extractText, kindOf } from '../library/extract';

const ARTICLE_TABS = [
  { id: 'translation', fa: 'ترجمه فارسی + انگلیسی', en: 'FA + EN Bilingual' },
  { id: 'explanation', fa: 'توضیح علمی', en: 'Scientific Explanation' },
  { id: 'tables', fa: 'شکل‌ها و جدول‌ها', en: 'Figures & Tables' },
  { id: 'vocab', fa: 'واژگان تخصصی', en: 'Vocabulary' },
  { id: 'appraisal', fa: 'نقد و ارزیابی علمی', en: 'Critical Appraisal' },
  { id: 'related', fa: 'درس‌های مرتبط', en: 'Related Lessons' },
  { id: 'refs', fa: 'منابع', en: 'References' },
] as const;

export default function ArticlesPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const todayStr = today();
  const articles = useStore('articles');

  const todayBriefing = useMemo(() => getTodayFeaturedArticle(todayStr), [todayStr]);
  const allBriefings = useMemo(getAllBilingualBriefings, []);
  const [briefingIdx, setBriefingIdx] = useState(() =>
    Math.max(0, allBriefings.findIndex((b) => b.id === todayBriefing.id))
  );
  const activeBriefing = allBriefings[briefingIdx] || todayBriefing;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [secTab, setSecTab] = useState<(typeof ARTICLE_TABS)[number]['id']>('translation');

  // Live Translator & Web Fetch inputs
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [useWeb, setUseWeb] = useState(true);
  const [busy, setBusy] = useState(false);
  const [liveFetchBusy, setLiveFetchBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const cur: any = articles.find((a: any) => a.id === selectedId);

  const onFileUpload = async (files: FileList | null) => {
    if (!files?.[0]) return;
    const f = files[0];
    const kind = kindOf(f);
    if (!kind || kind === 'image') {
      setMsg(fa ? 'فرمت فایل باید PDF، DOCX، TXT یا MD باشد.' : 'Upload PDF, DOCX, TXT, or MD.');
      return;
    }
    try {
      setBusy(true);
      const extracted = await extractText(f, kind);
      if (!title.trim()) setTitle(f.name.replace(/\.[^.]+$/, ''));
      setRawText(extracted.slice(0, 20000));
      setMsg(fa ? `متن فایل «${f.name}» استخراج شد.` : `Extracted text from ${f.name}.`);
    } catch (e: any) {
      setMsg(e?.message || 'Extraction error');
    } finally {
      setBusy(false);
    }
  };

  const fetchLatestWorldPaperAndTranslate = async (topicQuery: string) => {
    if (liveFetchBusy) return;
    setLiveFetchBusy(true);
    setMsg('');
    try {
      const searchRes = await runServerOrClientWebSearch(topicQuery);
      const first = searchRes.sources[0];
      if (!first) {
        setMsg(fa ? 'نتیجه‌ای از پایگاه‌های زنده یافت نشد؛ عبارت دیگری امتحان کنید.' : 'No live papers found.');
        return;
      }
      const res = await apiFetchJson<any>(
        '/api/ai/translate-article',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: first.title || topicQuery,
            url: first.url,
            text: `${first.title}\n${first.meta || ''}\n${first.snippet || ''}`,
            useWebSearch: true,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || (fa ? 'خطا در دریافت زنده مقاله روز.' : 'Live paper fetch failed.'));
      const data = res.data;
      const gen = data.article;
      const newId = uid();
      await put('articles', {
        id: newId,
        title: gen.title || first.title,
        authors: gen.authors || '',
        year: gen.year || '2025/2026',
        journal: gen.journal || first.meta || 'Live Scientific Web',
        doiOrUrl: gen.doiOrUrl || first.url,
        sections: gen.sections,
        flashcards: gen.flashcards || [],
        questions: gen.questions || [],
        sources: searchRes.sources,
        readingStatus: 'currently_reading',
        added: todayStr,
      });
      addXP(35);
      setSelectedId(newId);
      setSecTab('translation');
    } catch (err: any) {
      setMsg(err?.message || (fa ? 'خطا در دریافت زنده مقاله روز.' : 'Live paper fetch failed.'));
    } finally {
      setLiveFetchBusy(false);
    }
  };

  const runTranslator = async () => {
    if (busy || (!rawText.trim() && !url.trim() && !title.trim())) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/translate-article',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            url: url.trim(),
            text: rawText.trim(),
            useWebSearch: useWeb,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || (fa ? 'خطا در ترجمه مقاله.' : 'Article translation failed.'));
      const data = res.data;

      const gen = data.article;
      const newId = uid();
      await put('articles', {
        id: newId,
        title: gen.title || title.trim() || 'Scientific Article',
        authors: gen.authors || '',
        year: gen.year || '',
        journal: gen.journal || '',
        doiOrUrl: gen.doiOrUrl || url.trim(),
        sections: gen.sections,
        flashcards: gen.flashcards || [],
        questions: gen.questions || [],
        sources: data.sources || [],
        readingStatus: 'currently_reading',
        added: todayStr,
      });
      addXP(35);
      setSelectedId(newId);
      setSecTab('translation');
      setTitle('');
      setUrl('');
      setRawText('');
    } catch (err: any) {
      setMsg(err?.message || (fa ? 'خطا در ترجمه زنده؛ از ورود JSON دستی استفاده کنید.' : 'Translation failed; use manual JSON import.'));
    } finally {
      setBusy(false);
    }
  };

  const saveOfflinePlain = async () => {
    if (!title.trim() && !rawText.trim()) return;
    const newId = uid();
    await put('articles', {
      id: newId,
      title: title.trim() || 'Saved Article Excerpt',
      authors: '',
      year: '',
      journal: '',
      doiOrUrl: url.trim(),
      sections: {
        originalExcerpt: rawText.trim(),
        persianTranslation: '',
        scientificExplanation: fa
          ? 'این مقاله به صورت آفلاین ذخیره شد. می‌توانید متن ترجمه‌شده از هوش مصنوعی خارجی را به صورت JSON وارد کنید.'
          : 'Saved offline.',
        importantFiguresAndTables: '',
        vocabulary: [],
        criticalAppraisal: '',
        relatedLessons: [],
        references: url.trim() ? [url.trim()] : [],
      },
      readingStatus: 'available',
      added: todayStr,
    });
    setSelectedId(newId);
    setSecTab('translation');
    setTitle('');
    setUrl('');
    setRawText('');
  };

  const importStructuredJson = async () => {
    const res = validateArticleTranslationPayload(jsonInput);
    if (!res.ok || !res.article) {
      setMsg(res.error || 'Invalid article JSON');
      return;
    }
    const newId = uid();
    await put('articles', {
      id: newId,
      ...res.article,
      readingStatus: 'currently_reading',
      added: todayStr,
    });
    setSelectedId(newId);
    setSecTab('translation');
    setJsonInput('');
    setMsg(fa ? 'مقاله ساختاریافته با ۸ بخش وارد شد ✓' : 'Structured 8-section article imported ✓');
  };

  const exportCardsFromArticle = async (art: any) => {
    const generated: any[] = [];
    if (Array.isArray(art.flashcards)) {
      art.flashcards.forEach((c: any) =>
        generated.push({
          id: uid(),
          system: 'ai',
          sub: 'scoping-review',
          front: c.front,
          back: c.back,
          tag: art.title.slice(0, 32),
          ...newSM2(),
          created: todayStr,
        })
      );
    }
    if (Array.isArray(art.sections?.vocabulary)) {
      art.sections.vocabulary.forEach((v: any) =>
        generated.push({
          id: uid(),
          system: 'english',
          sub: 'academic-writing',
          front: v.term,
          back: `${v.meaningFa}\n${v.usageNote || ''}`,
          tag: 'Article Vocab',
          ...newSM2(),
          created: todayStr,
        })
      );
    }
    if (generated.length) {
      await putMany('cards', generated);
      setMsg(fa ? `${generated.length} فلش‌کارت به بانک اضافه شد ✓` : `${generated.length} flashcards added ✓`);
    }
  };

  if (cur) {
    const sec = cur.sections || {};
    return (
      <div>
        <div className="row between">
          <button className="btn sm" onClick={() => setSelectedId(null)}>
            ← {fa ? 'بازگشت به مقالات روز' : 'All Articles'}
          </button>
          <div className="row" style={{ margin: 0 }}>
            <button className="btn sm primary" onClick={() => exportCardsFromArticle(cur)}>
              <Plus size={14} /> {fa ? 'ساخت فلش‌کارت و واژگان' : 'Create Flashcards'}
            </button>
            <button
              className="btn sm danger"
              onClick={async () => {
                await del('articles', cur.id);
                setSelectedId(null);
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="glass-in">
          <h2 style={{ margin: '0 0 6px' }} dir="auto">{cur.title}</h2>
          <div className="muted sm">
            {[cur.authors, cur.journal, cur.year, cur.doiOrUrl].filter(Boolean).join(' · ') || cur.added}
          </div>
          {cur.sources?.length > 0 && (
            <div className="ai-sources">
              <small>{fa ? 'منابع وب بررسی‌شده:' : 'Web Grounding:'}</small>
              {cur.sources.map((s: any) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={12} /> {s.title || s.url}
                </a>
              ))}
            </div>
          )}
        </div>

        {msg && <div className="note-box">{msg}</div>}

        <div className="tabs">
          {ARTICLE_TABS.map((tb) => (
            <button
              key={tb.id}
              className={'chip' + (secTab === tb.id ? ' on' : '')}
              onClick={() => setSecTab(tb.id)}
            >
              {fa ? tb.fa : tb.en}
            </button>
          ))}
        </div>

        <LessonAnnotator targetType="article" targetId={cur.id} targetTitle={cur.title} system="ai">
          {(highlights) => (
            <div dir="auto">
              {secTab === 'translation' && (
                <div className="bilingual-split">
                  <div className="bilingual-pane">
                    <h4><span>ترجمه علمی فارسی</span><span>FA</span></h4>
                    <Markdown
                      text={sec.persianTranslation || (fa ? 'ترجمه فارسی هنوز ثبت نشده است.' : 'No Persian translation yet.')}
                      highlights={highlights}
                    />
                  </div>
                  <div className="bilingual-pane">
                    <h4><span>Original English Article</span><span>EN</span></h4>
                    <Markdown
                      text={sec.originalExcerpt || 'No original English text saved.'}
                      highlights={highlights}
                    />
                  </div>
                </div>
              )}
              {secTab === 'explanation' && <Markdown text={sec.scientificExplanation || '—'} highlights={highlights} />}
              {secTab === 'tables' && <Markdown text={sec.importantFiguresAndTables || '—'} highlights={highlights} />}
              {secTab === 'vocab' && (
                <div className="md-table">
                  <table>
                    <thead>
                      <tr>
                        <th>{fa ? 'اصطلاح علمی' : 'Term'}</th>
                        <th>{fa ? 'معادل فارسی' : 'Persian Meaning'}</th>
                        <th>{fa ? 'کاربرد' : 'Usage Note'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(sec.vocabulary || []).map((v: any, idx: number) => (
                        <tr key={idx}>
                          <td dir="ltr"><b>{v.term}</b></td>
                          <td>{v.meaningFa}</td>
                          <td className="muted">{v.usageNote}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {secTab === 'appraisal' && <Markdown text={sec.criticalAppraisal || '—'} highlights={highlights} />}
              {secTab === 'related' && (
                <ul className="hist">
                  {(sec.relatedLessons || []).map((r: string, i: number) => <li key={i}>{r}</li>)}
                </ul>
              )}
              {secTab === 'refs' && (
                <ul className="hist">
                  {(sec.references || []).map((r: string, i: number) => <li key={i}>{r}</li>)}
                </ul>
              )}
            </div>
          )}
        </LessonAnnotator>
      </div>
    );
  }

  return (
    <div>
      {/* FEATURED DAILY BILINGUAL GLOBAL BRIEFING & ARTICLE */}
      <article className="daily-hero-card">
        <div className="daily-hero-media">
          <img src={activeBriefing.imageUrl} alt={activeBriefing.titleEn} />
          <div className="cinema-scrim" />
          <div className="daily-hero-overlay">
            <span className="lesson-kicker">
              <Languages size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 5 }} />
              {fa ? `مقاله و دستاورد نوین روز (${todayStr}) · دوزبانه فارسی و انگلیسی` : `Daily World Scientific Briefing (${todayStr})`}
            </span>
            <h2 dir="auto">{fa ? activeBriefing.titleFa : activeBriefing.titleEn}</h2>
            <p className="sm" style={{ margin: 0, color: '#dfd7f7' }} dir="ltr">
              {activeBriefing.titleEn} · {activeBriefing.journal} ({activeBriefing.year})
            </p>
          </div>
        </div>

        <div className="daily-hero-body">
          <div className="row between" style={{ marginTop: 0 }}>
            <div className="row" style={{ margin: 0 }}>
              {allBriefings.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  className={'chip' + (i === briefingIdx ? ' on' : '')}
                  onClick={() => setBriefingIdx(i)}
                >
                  {b.topicTag.split('·')[0].trim()}
                </button>
              ))}
            </div>
            <div className="row" style={{ margin: 0 }}>
              <button
                type="button"
                className="btn primary sm"
                disabled={liveFetchBusy}
                onClick={() => fetchLatestWorldPaperAndTranslate(activeBriefing.topicTag)}
              >
                <Globe size={13} />
                {liveFetchBusy
                  ? (fa ? 'در حال دریافت و ترجمه از وب...' : 'Fetching Live...')
                  : (fa ? 'دریافت مقاله زنده جدید از وب + ترجمه AI' : 'Fetch Fresh Web Paper + AI')}
              </button>
              <a className="btn sm" href={activeBriefing.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={13} /> {fa ? 'منبع اصلی' : 'Source'}
              </a>
            </div>
          </div>

          <LessonAnnotator
            targetType="article"
            targetId={`${activeBriefing.id}-${todayStr}`}
            targetTitle={activeBriefing.titleFa}
            system="ai"
          >
            {(highlights) => (
              <div>
                <div className="bilingual-split">
                  <div className="bilingual-pane" dir="rtl">
                    <h4>
                      <span>ترجمه علمی فارسی (مطلب روز دنیا)</span>
                      <span className="muted sm">FA</span>
                    </h4>
                    <Markdown text={activeBriefing.persianTranslation} highlights={highlights} />
                  </div>
                  <div className="bilingual-pane" dir="ltr">
                    <h4>
                      <span>Global Briefing (Clear B1–B2 Academic English)</span>
                      <span className="muted sm">EN</span>
                    </h4>
                    <Markdown text={activeBriefing.englishSummaryB2} highlights={highlights} />
                  </div>
                </div>

                <Markdown text={activeBriefing.chartOrTableMd} highlights={highlights} />

                <div className="bilingual-split">
                  <div className="bilingual-pane">
                    <h4><span>{fa ? 'تفسیر مکانیسم و نقد علمی' : 'Mechanism & Critical Appraisal'}</span></h4>
                    <p className="sm" dir="auto" style={{ margin: '0 0 8px', lineHeight: 1.75 }}>
                      {activeBriefing.scientificExplanationFa}
                    </p>
                    <p className="sm muted" dir="auto" style={{ margin: 0, lineHeight: 1.75 }}>
                      {activeBriefing.criticalAppraisalFa}
                    </p>
                  </div>
                  <div className="bilingual-pane">
                    <h4><span>{fa ? 'واژگان کلیدی مقاله امروز' : 'Key Vocabulary'}</span></h4>
                    <div className="md-table" style={{ margin: 0 }}>
                      <table>
                        <tbody>
                          {activeBriefing.vocabulary.map((v) => (
                            <tr key={v.term}>
                              <td dir="ltr"><b>{v.term}</b></td>
                              <td>{v.meaningFa}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </LessonAnnotator>
        </div>
      </article>

      {/* LIVE ARTICLE TRANSLATOR WORKBENCH */}
      <div className="lumi-viz-card">
        <div className="row between" style={{ marginTop: 0 }}>
          <strong>
            <Sparkles size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6, color: 'var(--lav)' }} />
            {fa ? 'مترجم و تحلیل‌گر ۸‌بخشی هر مقاله دلخواه (PDF / لینک / متن)' : 'Custom 8-Section Article Translator'}
          </strong>
          <label className="chk">
            <input type="checkbox" checked={useWeb} onChange={(e) => setUseWeb(e.target.checked)} />
            <Globe size={14} />
            <span>{fa ? 'تأیید زنده منبع وب' : 'Live Web Verify'}</span>
          </label>
        </div>

        <div className="grid2">
          <label>
            {fa ? 'عنوان مقاله' : 'Article Title'}
            <input dir="auto" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Potentially Harmful Errors in Medical LLMs" />
          </label>
          <label>
            {fa ? 'لینک یا DOI (اختیاری)' : 'Open-Access URL or DOI (optional)'}
            <input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://pubmed.ncbi.nlm.nih.gov/..." />
          </label>
        </div>

        <label>
          {fa ? 'چکیده یا متن مقاله (یا بارگذاری PDF/DOCX/TXT)' : 'Paste Abstract / Article Text (or upload PDF/DOCX/TXT)'}
          <textarea dir="auto" rows={4} value={rawText} onChange={(e) => setRawText(e.target.value)} />
        </label>

        <div className="row" style={{ marginBottom: 0 }}>
          <button className="btn primary" disabled={busy || (!rawText.trim() && !url.trim() && !title.trim())} onClick={runTranslator}>
            <Sparkles size={14} /> {busy ? (fa ? 'در حال ترجمه و تحلیل ۸بخشی...' : 'Translating...') : (fa ? 'ترجمه و تحلیل ۸بخشی با AI' : 'Translate & Appraise (AI)')}
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <FileText size={14} /> {fa ? 'استخراج از PDF/DOCX' : 'Extract PDF/DOCX'}
          </button>
          <button className="btn" onClick={saveOfflinePlain} disabled={!title.trim() && !rawText.trim()}>
            <BookOpen size={14} /> {fa ? 'ذخیره آفلاین' : 'Save Offline'}
          </button>
          <input ref={fileRef} type="file" hidden accept=".pdf,.docx,.txt,.md" onChange={(e) => { onFileUpload(e.target.files); e.target.value = ''; }} />
        </div>
        {msg && <div className="note-box" style={{ marginTop: 10 }}>{msg}</div>}
      </div>

      <details className="glass-in">
        <summary>
          <FileJson size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'ورود مستقیم JSON مقاله ۸‌بخشی (از هوش مصنوعی خارجی)' : 'Import Structured Article JSON'}
        </summary>
        <textarea
          dir="ltr"
          className="mono"
          rows={4}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder='{"title":"...","sections":{"originalExcerpt":"...","persianTranslation":"...","scientificExplanation":"...","importantFiguresAndTables":"...","vocabulary":[{"term":"...","meaningFa":"...","usageNote":"..."}],"criticalAppraisal":"...","relatedLessons":[],"references":[]}}'
        />
        <div className="row">
          <button className="btn primary sm" onClick={importStructuredJson} disabled={!jsonInput.trim()}>
            {fa ? 'اعتبارسنجی و ذخیره مقاله' : 'Validate & Import Article'}
          </button>
        </div>
      </details>

      <h3>
        <Layers size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
        {fa ? `مقالات شخصی ذخیره‌شده (${articles.length})` : `Saved Translated Articles (${articles.length})`}
      </h3>
      {articles.length === 0 ? (
        <p className="muted">{fa ? 'هنوز مقاله شخصی اضافه نشده است — با دکمه «دریافت مقاله زنده جدید» یا ترجمه متن بالا اولین مقاله را ذخیره کنید.' : 'No custom translated articles saved yet.'}</p>
      ) : (
        <div className="lib-grid">
          {articles.map((a: any) => (
            <button key={a.id} className="lib-card" onClick={() => setSelectedId(a.id)}>
              <span className="kind">ARTICLE · {a.added}</span>
              <b dir="auto">{a.title}</b>
              <small className="muted">{[a.journal, a.year].filter(Boolean).join(' · ') || (fa ? '۸ بخش علمی آماده' : '8 structured sections')}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
