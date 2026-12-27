import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { SYSTEMS, sysById } from '../data/galaxy';
import {
  EDUCATIONAL_IMAGE_PLATES,
  EducationalImagePlate,
  filterEducationalPlates,
} from '../data/educationalImages';
import { useI18n } from '../i18n';
import { createCardsFromTextOrImage, executeLumiAiAction } from '../lib/autoExecuteAi';
import { go } from '../lib/hooks';

export default function VisualAtlasPage({ system = '' }: { system?: string }) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [sysFilter, setSysFilter] = useState(system);
  const [query, setQuery] = useState('');
  const [activePlate, setActivePlate] = useState<EducationalImagePlate | null>(null);
  const [cardBusyId, setCardBusyId] = useState<string | null>(null);
  const [cardBanner, setCardBanner] = useState('');

  // Quick 1-click AI Visual Lesson + Diagram builder
  const [diagramTopic, setDiagramTopic] = useState('');
  const [diagramBusy, setDiagramBusy] = useState(false);
  const [diagramStatus, setDiagramStatus] = useState<{ ok: boolean; msg: string; route?: string } | null>(null);

  const plates = useMemo(
    () => filterEducationalPlates(EDUCATIONAL_IMAGE_PLATES, system || sysFilter, query),
    [system, sysFilter, query]
  );

  const buildCardsFromPlate = async (plate: EducationalImagePlate) => {
    setCardBusyId(plate.id);
    setCardBanner('');
    const takeaways = (fa ? plate.takeawaysFa : plate.takeawaysEn).join('\n');
    const fallback = (fa ? plate.takeawaysFa : plate.takeawaysEn).map((pt, idx) => ({
      front: `${fa ? plate.titleFa : plate.titleEn} — ${fa ? 'نکته' : 'Point'} ${idx + 1}`,
      back: pt,
    }));
    const res = await createCardsFromTextOrImage({
      topic: fa ? plate.titleFa : plate.titleEn,
      notes: `${fa ? plate.captionFa : plate.captionEn}\n${takeaways}`,
      system: plate.system,
      sub: plate.sub,
      lang,
      fallbackCards: fallback,
    });
    setCardBusyId(null);
    if (res.ok) {
      setCardBanner(
        fa
          ? `${res.count} فلش‌کارت هوشمند از این تصویر ساخته و در استودیو فلش‌کارت ذخیره شد ✓`
          : `${res.count} smart flashcards generated and saved from this visual plate ✓`
      );
    }
  };

  const generateVisualLesson = async () => {
    if (!diagramTopic.trim() || diagramBusy) return;
    setDiagramBusy(true);
    setDiagramStatus(null);
    const res = await executeLumiAiAction({
      actionId: 'lesson',
      request: diagramTopic.trim(),
      system: system || sysFilter || 'medicine',
      useWebSearch: true,
      lang,
    });
    setDiagramBusy(false);
    if (res.ok) {
      setDiagramTopic('');
      setDiagramStatus({
        ok: true,
        msg: fa
          ? `درس مصور «${res.title}» همراه با دیاگرام و جدول ساخته و ذخیره شد.`
          : `Visual lesson "${res.title}" with diagrams & tables created and saved.`,
        route: res.destinationRoute,
      });
    } else {
      setDiagramStatus({ ok: false, msg: res.error || 'Generation failed' });
    }
  };

  return (
    <div className="atlas-shell">
      <div className="row between" style={{ marginTop: 0 }}>
        <div>
          <h2 className="serif" style={{ margin: 0 }}>
            {fa ? 'گالری و اطلس تصاویر آموزشی LUMI' : 'LUMI Educational Visual Atlas'}
          </h2>
          <p className="muted sm" style={{ margin: '4px 0 0' }}>
            {fa
              ? 'نقشه‌های آناتومی عروقی، میکروسیرکولاسیون، رئولوژی پوست، شماتیک‌های بالینی و دیاگرام‌های یادگیری در یک نگاه'
              : 'High-resolution anatomical plates, cardiorenal & shock pathways, lab workflows, and interactive schematics'}
          </p>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className="btn sm" onClick={() => go('flashcards')}>
            {fa ? 'استودیو فلش‌کارت' : 'Flashcards'}
          </button>
          <button className="btn sm" onClick={() => go('mindmaps')}>
            {fa ? 'اطلس مایندمپ‌ها' : 'Mind Maps'}
          </button>
        </div>
      </div>

      {/* Interactive Built-In Scientific SVG Schematics */}
      <div className="edu-schematic-grid">
        <div className="edu-schematic-card">
          <div className="row between" style={{ marginTop: 0 }}>
            <strong style={{ fontSize: 14, color: '#f4c6ea' }}>
              <Layers size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
              {fa ? 'شماتیک ۵ لایه صورت و زون‌های پرخطر عروقی' : '5-Layer Facial Planes & Arterial Zones'}
            </strong>
            <button className="chip" onClick={() => go('subject/aesthetic/anatomy')}>
              {fa ? 'درس مرتبط' : 'Lesson'}
            </button>
          </div>
          <svg viewBox="0 0 540 185" className="edu-svg-canvas" style={{ direction: 'ltr' }} role="img" aria-label="5-Layer Facial Anatomy Schematic">
            <defs>
              <linearGradient id="skinGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9c68d8" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#e7a8db" stopOpacity="0.34" />
              </linearGradient>
              <linearGradient id="smasGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f06b8b" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#ff9db1" stopOpacity="0.24" />
              </linearGradient>
            </defs>
            <rect x="14" y="14" width="280" height="24" rx="6" fill="url(#skinGrad)" stroke="#d9b8ff" strokeOpacity="0.45" />
            <rect x="14" y="44" width="280" height="24" rx="6" fill="rgba(224,192,128,0.18)" stroke="#e0c080" strokeOpacity="0.4" />
            <rect x="14" y="74" width="280" height="28" rx="6" fill="url(#smasGrad)" stroke="#ff8da8" strokeOpacity="0.55" />
            <rect x="14" y="108" width="280" height="24" rx="6" fill="rgba(93,232,209,0.14)" stroke="#5de8d1" strokeOpacity="0.4" />
            <rect x="14" y="138" width="280" height="28" rx="6" fill="rgba(130,152,255,0.22)" stroke="#8fb4ff" strokeOpacity="0.5" />

            {/* Arterial path running in Layer 2/3 danger corridor */}
            <path d="M 28 62 Q 110 48, 180 84 T 282 72" fill="none" stroke="#ff5c7c" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="132" cy="67" r="4.5" fill="#ff5c7c" />
            <circle cx="212" cy="83" r="4.5" fill="#ff5c7c" />

            <g fill="#f5efff" fontSize="10.5" fontFamily="Vazirmatn, sans-serif" textAnchor="start">
              <text x="308" y="30">1. Skin (Dermis) · بوسترها</text>
              <text x="308" y="60">2. Superficial Fat · شریان سطحی</text>
              <text x="308" y="92">3. SMAS / Mimetic · Angular Art.</text>
              <text x="308" y="124">4. Deep Fat Compartments</text>
              <text x="308" y="156">5. Periosteum · بولوس استخوانی</text>
            </g>
          </svg>
        </div>

        <div className="edu-schematic-card">
          <div className="row between" style={{ marginTop: 0 }}>
            <strong style={{ fontSize: 14, color: '#8ff0ff' }}>
              <Layers size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
              {fa ? 'الگوریتم تریاژ بالینی: سرپایی در برابر اورژانس' : 'Clinical Triage: Outpatient vs Emergency'}
            </strong>
            <button className="chip" onClick={() => go('subject/medicine/endocrinology')}>
              {fa ? 'درس مرتبط' : 'Lesson'}
            </button>
          </div>
          <svg viewBox="0 0 540 185" className="edu-svg-canvas" style={{ direction: 'ltr' }} role="img" aria-label="Clinical Triage Schematic">
            <rect x="16" y="14" width="508" height="36" rx="10" fill="rgba(115,66,236,0.28)" stroke="#bfa4ff" strokeOpacity="0.6" />
            <text x="270" y="36" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'ارزیابی فوری Red Flags: ABC · هوشیاری · همودینامیک · pH / لاکتات / کتون' : 'Immediate Red Flag Audit: ABC · Mental Status · Vitals · Lactate / Ketones'}
            </text>

            <line x1="170" y1="50" x2="138" y2="74" stroke="#ff7c98" strokeWidth="2" />
            <line x1="370" y1="50" x2="402" y2="74" stroke="#5ce2c8" strokeWidth="2" />

            <rect x="16" y="76" width="244" height="94" rx="12" fill="rgba(255,92,124,0.14)" stroke="#ff7c98" strokeOpacity="0.55" />
            <text x="138" y="99" textAnchor="middle" fill="#ffbbc9" fontSize="11.5" fontWeight="700" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'مسیر اورژانس (Emergency)' : 'Emergency Pathway'}
            </text>
            <text x="138" y="122" textAnchor="middle" fill="#f8e8ee" fontSize="9.8" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'DKA / HHS · شوک سپتیک · STEMI · انسداد عروقی' : 'DKA/HHS · Septic Shock · STEMI · Vascular Occl.'}
            </text>
            <text x="138" y="146" textAnchor="middle" fill="#ffd9e2" fontSize="9.3" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'احیای مایع + K+ پیش از انسولین / باندل سپسیس' : 'Fluids + Check K+ pre-insulin / Hour-1 Bundle'}
            </text>

            <rect x="280" y="76" width="244" height="94" rx="12" fill="rgba(92,226,200,0.12)" stroke="#5ce2c8" strokeOpacity="0.55" />
            <text x="402" y="99" textAnchor="middle" fill="#a8fff0" fontSize="11.5" fontWeight="700" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'مسیر سرپایی (Outpatient)' : 'Outpatient Clinic'}
            </text>
            <text x="402" y="122" textAnchor="middle" fill="#e0fff9" fontSize="9.8" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'محافظت اندام: SGLT2i · GLP-1RA' : 'Organ Care: SGLT2i (HF/CKD) · GLP-1RA'}
            </text>
            <text x="402" y="146" textAnchor="middle" fill="#c7f7ee" fontSize="9.3" fontFamily="Vazirmatn, sans-serif">
              {fa ? 'پایش HbA1c، UACR، eGFR و فشار خون' : 'Monitor HbA1c, UACR, eGFR & Safety Plan'}
            </text>
          </svg>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="glass-in">
        <div className="row" style={{ marginTop: 0 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', insetInlineStart: 12, top: '50%', transform: 'translateY(-50%)', color: '#bfa4ff' }} />
            <input
              dir="auto"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingInlineStart: 36 }}
              placeholder={fa ? 'جستجو در تصاویر (مثلاً: عروق صورت، دیابت، شوک سپتیک، آزمایشگاه...)' : 'Search plates (facial vessels, diabetes, septic shock, lab...)'}
            />
          </div>
        </div>

        {!system && (
          <div className="row" style={{ marginBottom: 0 }}>
            <button className={'chip' + (!sysFilter ? ' on' : '')} onClick={() => setSysFilter('')}>
              {fa ? `همه تصاویر (${EDUCATIONAL_IMAGE_PLATES.length})` : `All (${EDUCATIONAL_IMAGE_PLATES.length})`}
            </button>
            {SYSTEMS.map((s) => (
              <button key={s.id} className={'chip' + (sysFilter === s.id ? ' on' : '')} onClick={() => setSysFilter(s.id)}>
                {s[lang]}
              </button>
            ))}
          </div>
        )}
      </div>

      {cardBanner && (
        <div className="okbox row between">
          <span><CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />{cardBanner}</span>
          <button className="btn sm" onClick={() => go('flashcards')}>{fa ? 'مرور فلش‌کارت‌ها →' : 'Open Flashcards →'}</button>
        </div>
      )}

      {/* Visual Plates Gallery */}
      {plates.length === 0 ? (
        <p className="muted">{fa ? 'تصویری مطابق فیلتر یافت نشد.' : 'No images match this filter.'}</p>
      ) : (
        <div className="atlas-img-grid">
          {plates.map((plate) => {
            const sys = sysById(plate.system);
            return (
              <article key={plate.id} className="atlas-img-card" style={{ ['--plate-glow' as any]: sys?.glow || '#bfa4ff' }}>
                <button type="button" className="atlas-img-thumb" onClick={() => setActivePlate(plate)}>
                  <img src={plate.imageUrl} alt={fa ? plate.titleFa : plate.titleEn} referrerPolicy="no-referrer" loading="lazy" />
                  <div className="cinema-scrim" />
                  <span className="atlas-img-zoom">
                    <Eye size={14} /> {fa ? 'بزرگ‌نمایی و نکات' : 'Inspect'}
                  </span>
                </button>
                <div className="atlas-img-body">
                  <small className="atlas-img-cat" style={{ color: sys?.glow || '#ebaed8' }}>
                    {fa ? plate.categoryFa : plate.categoryEn}
                  </small>
                  <h3 dir="auto">{fa ? plate.titleFa : plate.titleEn}</h3>
                  <p dir="auto" className="muted sm">{fa ? plate.captionFa : plate.captionEn}</p>
                  <div className="row" style={{ marginTop: 'auto', marginBottom: 0 }}>
                    <button type="button" className="btn sm primary" onClick={() => setActivePlate(plate)}>
                      {fa ? 'مشاهده کامل' : 'Open Plate'}
                    </button>
                    <button
                      type="button"
                      className="btn sm"
                      disabled={cardBusyId === plate.id}
                      onClick={() => buildCardsFromPlate(plate)}
                    >
                      <Sparkles size={13} />
                      {cardBusyId === plate.id ? (fa ? 'در حال ساخت...' : 'Building...') : fa ? 'تبدیل به فلش‌کارت' : 'To Cards'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 1-Click Autonomous AI Visual Diagram & Lesson Builder */}
      <div className="ai-builder-box glass-in">
        <strong>
          <Sparkles size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'ساخت فوری درس مصور و دیاگرام جدید با LUMI AI (بدون کپی‌پست)' : 'Auto-Generate Visual Lesson & Flow Diagram with LUMI AI'}
        </strong>
        <div className="row" style={{ marginBottom: 0 }}>
          <input
            dir="auto"
            style={{ flex: 1, minWidth: 220 }}
            value={diagramTopic}
            onChange={(e) => setDiagramTopic(e.target.value)}
            placeholder={fa ? 'مثلاً: الگوریتم احیای سوختگی و فرمول پارکلند، آناتومی عضلات بوتاکس پیشانی، یا کشت سلول...' : 'Topic for instant illustrated lesson & diagram...'}
          />
          <button className="btn primary" disabled={diagramBusy || !diagramTopic.trim()} onClick={generateVisualLesson}>
            {diagramBusy ? (fa ? 'در حال طراحی و ذخیره...' : 'Generating...') : fa ? 'ساخت و ذخیره خودکار' : 'Auto-Create & Save'}
          </button>
        </div>
        {diagramStatus && (
          <div className={diagramStatus.ok ? 'okbox row between' : 'warn'} style={{ marginBottom: 0 }}>
            <span>{diagramStatus.msg}</span>
            {diagramStatus.route && (
              <button className="btn sm primary" onClick={() => go(diagramStatus.route!)}>
                {fa ? 'باز کردن درس ←' : 'Open Lesson →'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activePlate && (
        <div className="atlas-lightbox-backdrop" onClick={() => setActivePlate(null)}>
          <div className="atlas-lightbox glass" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={fa ? activePlate.titleFa : activePlate.titleEn}>
            <div className="row between" style={{ marginTop: 0 }}>
              <div>
                <small style={{ color: sysById(activePlate.system)?.glow || '#ebaed8' }}>
                  {fa ? activePlate.categoryFa : activePlate.categoryEn}
                </small>
                <h3 dir="auto" style={{ margin: '2px 0 0', color: '#fff' }}>{fa ? activePlate.titleFa : activePlate.titleEn}</h3>
              </div>
              <button className="btn sm" onClick={() => setActivePlate(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="atlas-lightbox-imgwrap">
              <img src={activePlate.imageUrl} alt={fa ? activePlate.titleFa : activePlate.titleEn} referrerPolicy="no-referrer" />
            </div>

            <p dir="auto" style={{ margin: 0, lineHeight: 1.8 }}>{fa ? activePlate.captionFa : activePlate.captionEn}</p>

            <div className="card-in" style={{ margin: 0 }}>
              <strong style={{ fontSize: 13.5, color: '#e5dbff' }}>{fa ? 'نکات کلیدی بالینی و علمی این تصویر:' : 'Key Clinical & Scientific Takeaways:'}</strong>
              <ul style={{ margin: '8px 0 0', paddingInlineStart: 20, lineHeight: 1.85 }}>
                {(fa ? activePlate.takeawaysFa : activePlate.takeawaysEn).map((pt) => (
                  <li key={pt} dir="auto">{pt}</li>
                ))}
              </ul>
            </div>

            <div className="row between" style={{ marginBottom: 0 }}>
              <div className="row" style={{ margin: 0 }}>
                <button
                  className="btn primary"
                  disabled={cardBusyId === activePlate.id}
                  onClick={() => buildCardsFromPlate(activePlate)}
                >
                  <Sparkles size={15} />
                  {cardBusyId === activePlate.id ? (fa ? 'در حال ساخت کارت...' : 'Creating...') : fa ? 'ساخت فلش‌کارت از این تصویر' : 'Create Flashcards from Image'}
                </button>
                <button className="btn" onClick={() => { setActivePlate(null); go(`subject/${activePlate.system}/${activePlate.sub}`); }}>
                  <ArrowUpRight size={15} /> {fa ? 'رفتن به درس و آکادمی مرتبط' : 'Open Related Lesson'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
