import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clapperboard,
  ExternalLink,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Syringe,
} from 'lucide-react';
import fillersShowcaseImg from '../assets/images/aesthetic_fillers_showcase_1798282855463.jpg';
import biostimLabImg from '../assets/images/aesthetic_biostimulator_lab_1798282853584.jpg';
import {
  AESTHETIC_PRODUCTS,
  AestheticCategory,
  AestheticProduct,
  FACIAL_ANATOMY_LAYERS,
} from '../data/aestheticCatalog';
import { useI18n } from '../i18n';
import { openAIDock } from '../lib/aiBus';
import { ChartBlock } from './VisualDiagrams';

const CAT_LABELS: Record<'all' | AestheticCategory, { fa: string; en: string }> = {
  all: { fa: 'همه محصولات زیبایی', en: 'All Products' },
  botulinum: { fa: 'بوتولینوم توکسین', en: 'Botulinum Toxins' },
  fillers: { fa: 'فیلرهای هیالورونیک (HA)', en: 'HA Fillers' },
  boosters: { fa: 'اسکین بوستر و PDRN', en: 'Boosters & PDRN' },
  biostimulators: { fa: 'بیواستیمولاتورها (PLLA/CaHA)', en: 'Biostimulators' },
  regenerative: { fa: 'PRP و لیپولیتیک', en: 'PRP & Lipolytics' },
  emergency: { fa: 'هیالورونیداز و اورژانس عروقی', en: 'Hyaluronidase Rescue' },
};

const RHEOLOGY_CHART = JSON.stringify({
  type: 'bar',
  title: 'مقایسه سفتی و الاستیسیته (تقریبی G′ بر حسب پاسکال Pa) در محصولات پرکاربرد تزریقی',
  unit: 'Pa',
  data: [
    { label: 'Radiesse (CaHA — تکیه‌گاه عمیق)', value: 650, note: 'پشتیبانی ساختاری بسیار بالا؛ غیرقابل حل با آنزیم' },
    { label: 'Juvéderm Voluma / Volux (Vycross)', value: 390, note: 'لیفت میانی صورت و خط فک روی استخوان (لایه ۵)' },
    { label: 'Teosyal RHA 2 / Redensity II', value: 165, note: 'انعطاف بالا برای نواحی پویا و شیار اشکی عمقی' },
    { label: 'Profhilo / Skin Boosters', value: 55, note: 'پخش یکنواخت در بافت بدون اثر حجم‌دهی حجیم' },
    { label: 'Polynucleotides (Nucleofill/Plinest)', value: 45, note: 'بازساخت زیستی درم بدون جذب آب اضافی' },
  ],
});

export function AestheticAtlas() {
  const { lang } = useI18n();
  const fa = lang === 'fa';

  const [cat, setCat] = useState<'all' | AestheticCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedLayerId, setSelectedLayerId] = useState(FACIAL_ANATOMY_LAYERS[0].id);
  const [activeProd, setActiveProd] = useState<AestheticProduct | null>(AESTHETIC_PRODUCTS[0]);
  const [procStepIdx, setProcStepIdx] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AESTHETIC_PRODUCTS.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!q) return true;
      return [p.name, p.manufacturer, p.activeIngredient, ...p.commercialBrands]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [cat, search]);

  const activeLayer = FACIAL_ANATOMY_LAYERS.find((l) => l.id === selectedLayerId) || FACIAL_ANATOMY_LAYERS[0];

  return (
    <div className="atlas-shell">
      {/* Showcase Banner */}
      <div className="daily-hero-card">
        <div className="daily-hero-media">
          <img
            src={cat === 'biostimulators' || cat === 'boosters' ? biostimLabImg : fillersShowcaseImg}
            alt="Aesthetic Medicine Product Atlas"
          />
          <div className="cinema-scrim" />
          <div className="daily-hero-overlay">
            <span className="lesson-kicker">
              {fa ? 'دایرةالمعارف علمی محصولات پزشکی زیبایی · برندهای تجاری + رئولوژی + آناتومی و ویدئو' : 'Aesthetic Product Atlas · Brands, Rheology, Anatomy & Education'}
            </span>
            <h2>
              {fa
                ? 'مرجع جامع محصولات تزریقی زیبایی، تکنیک تزریق و ایمنی عروقی'
                : 'Comprehensive Aesthetic Injectables, Anatomical Planes & Safety Atlas'}
            </h2>
          </div>
        </div>
        <div className="daily-hero-body" style={{ paddingTop: 12, paddingBottom: 12 }}>
          <div className="muted sm" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={16} color="#f5c242" style={{ flexShrink: 0 }} />
            <span>
              {fa
                ? 'تأکید حرفه‌ای: اطلاعات رئولوژی، صفحات تزریق و نام‌های تجاری صرفاً آموزشی است و جایگزین بروشور رسمی محصول (IFU)، دوزهای تاییدشده سازنده و آموزش عملی هندزآن تحت نظارت پزشک مجرب نیست.'
                : 'Educational reference only; never replaces manufacturer IFU or supervised hands-on training.'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive 5-Layer Anatomy & Rheology Side-by-Side */}
      <div className="atlas-two-col">
        <div className="lumi-viz-card" style={{ margin: 0 }}>
          <div className="lumi-viz-head">
            <span className="lumi-viz-title">
              <Layers size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
              {fa ? 'نقشه ۵ لایه آناتومیک صورت و ریسک عروقی' : '5 Facial Anatomical Planes'}
            </span>
            <span className="lumi-viz-sub">{fa ? 'روی هر لایه کلیک کنید' : 'Select a plane'}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {FACIAL_ANATOMY_LAYERS.map((layer) => {
              const isSel = layer.id === activeLayer.id;
              const riskColor =
                layer.vascularRisk === 'High'
                  ? '#ff7a98'
                  : layer.vascularRisk === 'Moderate'
                  ? '#f5c242'
                  : '#5ce2c8';
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={'lumi-flow-step' + (isSel ? ' on' : '')}
                  style={{ padding: '10px 12px' }}
                >
                  <div className="row between" style={{ margin: 0, width: '100%' }}>
                    <b dir="auto" style={{ fontSize: 13 }}>{fa ? layer.nameFa : layer.nameEn}</b>
                    <span className="sm tabular" style={{ color: riskColor }}>
                      {layer.depthMm} · {layer.vascularRisk} Risk
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="lumi-flow-inspector" dir="auto" style={{ marginTop: 10 }}>
            <div><b>{fa ? 'ساختارهای کلیدی:' : 'Key Structures:'}</b> {activeLayer.keyStructures}</div>
            <div style={{ marginTop: 4 }}><b>{fa ? 'محصولات متناسب:' : 'Aligned Modalities:'}</b> {activeLayer.suitableProducts}</div>
            <div style={{ marginTop: 4, color: '#ffced8' }}>
              <AlertTriangle size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 5 }} />
              {activeLayer.dangerNoteFa}
            </div>
          </div>
        </div>

        <ChartBlock raw={RHEOLOGY_CHART} />
      </div>

      {/* Category Filter & Search */}
      <div className="lumi-annot-bar" style={{ marginTop: 2, marginBottom: 2 }}>
        <div className="row" style={{ margin: 0 }}>
          {(Object.keys(CAT_LABELS) as Array<'all' | AestheticCategory>).map((c) => (
            <button
              key={c}
              type="button"
              className={'chip' + (cat === c ? ' on' : '')}
              onClick={() => setCat(c)}
            >
              {fa ? CAT_LABELS[c].fa : CAT_LABELS[c].en}
            </button>
          ))}
        </div>
        <input
          dir="auto"
          style={{ width: 'min(260px, 100%)' }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={fa ? 'جستجوی برند (مثلاً Profhilo, Sculptra, Botox)...' : 'Search brand or active...'}
        />
      </div>

      {/* Product Encyclopedia Grid */}
      <div className="atlas-grid">
        {filtered.map((p) => {
          const isSelected = activeProd?.id === p.id;
          return (
            <div
              key={p.id}
              className="atlas-card"
              style={isSelected ? { borderColor: '#ebaed8', boxShadow: '0 0 0 1px rgba(235,174,216,.35)' } : undefined}
            >
              <div className="atlas-card-head">
                <div>
                  <span className="kind" style={{ color: 'var(--rose)' }}>
                    {fa ? CAT_LABELS[p.category].fa : CAT_LABELS[p.category].en}
                  </span>
                  <h3 style={{ margin: '4px 0', fontSize: 16, color: '#fff' }} dir="ltr">
                    {p.name}
                  </h3>
                  <div className="sm" style={{ color: '#e9c7f7' }} dir="ltr">
                    {p.commercialBrands.join(' · ')}
                  </div>
                </div>
              </div>

              <div className="atlas-spec-grid">
                <div>
                  <small>{fa ? 'ترکیب و غلظت' : 'Composition / Spec'}</small>
                  <span dir="auto">{p.concentrationOrSpec}</span>
                </div>
                <div>
                  <small>{fa ? 'عمق و صفحه آناتومیک' : 'Anatomical Plane'}</small>
                  <span dir="auto">{p.anatomicalPlane}</span>
                </div>
                <div>
                  <small>{fa ? 'ابزار تزریق' : 'Needle / Cannula'}</small>
                  <span dir="auto">{p.deliveryTool}</span>
                </div>
                <div>
                  <small>{fa ? 'شرکت سازنده / رئولوژی' : 'Maker / Rheology'}</small>
                  <span dir="auto">
                    {p.manufacturer}
                    {p.gPrimePa ? ` · G′ ~${p.gPrimePa} Pa` : ''}
                  </span>
                </div>
              </div>

              <div className="sm" dir="auto" style={{ lineHeight: 1.7 }}>
                <b style={{ color: 'var(--cyan)' }}>{fa ? 'نحوه تزریق علمی: ' : 'Technique: '}</b>
                {p.techniqueSummaryFa}
              </div>

              <div className="sm" dir="auto" style={{ lineHeight: 1.65 }}>
                <b style={{ color: '#7be0ac' }}>{fa ? 'اندیکاسیون‌ها: ' : 'Indications: '}</b>
                {p.indicationsFa.join(' • ')}
              </div>

              <div className="sm" dir="auto" style={{ lineHeight: 1.65, color: '#ffd5df' }}>
                <b>{fa ? 'ممنوعیت‌ها و عوارض: ' : 'Contraindications & AEs: '}</b>
                {[...p.contraindicationsFa.slice(0, 2), ...p.adverseEffectsFa.slice(0, 1)].join(' • ')}
              </div>

              <div className="row" style={{ marginTop: 'auto', marginBottom: 0 }}>
                <button
                  type="button"
                  className="btn primary sm"
                  onClick={() => {
                    setActiveProd(p);
                    setProcStepIdx(0);
                  }}
                >
                  <Clapperboard size={14} /> {fa ? 'فیلم آموزشی و مراحل تزریق' : 'Procedure Steps & Video'}
                </button>
                <a
                  className="btn sm"
                  href={p.educationalVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={13} /> {p.educationalSourceName}
                </a>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() =>
                    openAIDock({
                      contextTitle: p.name,
                      context: `${p.name}\nBrands: ${p.commercialBrands.join(', ')}\nPlane: ${p.anatomicalPlane}\nNote: ${p.safetyAndIfuNoteFa}`,
                      prompt: fa
                        ? `درباره محصول زیبایی ${p.commercialBrands[0]} (${p.name}) نکات پیشرفته بالینی، رقیق‌سازی/رئولوژی و مدیریت عوارضش را با رفرنس معتبر توضیح بده.`
                        : `Explain advanced clinical nuances and complication safeguards for ${p.commercialBrands[0]}.`,
                      system: 'aesthetic',
                      useWebSearch: true,
                    })
                  }
                >
                  <Sparkles size={13} /> AI
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Procedure Storyboard & Educational Video Reference Drawer */}
      {activeProd && (
        <section className="lumi-viz-card" style={{ borderColor: 'rgba(235, 174, 216, 0.45)' }}>
          <div className="lumi-viz-head">
            <div>
              <span className="lesson-kicker">
                <Syringe size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 5 }} />
                {fa ? 'شبیه‌ساز گام‌به‌گام تکنیک و مرجع ویدئویی معتبر' : 'Interactive Procedure Storyboard & Video Reference'}
              </span>
              <h3 style={{ margin: '4px 0 0', color: '#fff' }} dir="ltr">
                {activeProd.commercialBrands[0]} — {activeProd.name}
              </h3>
            </div>
            <a
              className="btn primary sm"
              href={activeProd.educationalVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Play size={14} /> {fa ? 'مشاهده مرجع آموزشی رسمی' : 'Open Official Video/Resource'}
            </a>
          </div>

          <div className="lumi-flow-track">
            {activeProd.procedureSteps.map((st, idx) => (
              <button
                key={idx}
                type="button"
                className={'lumi-flow-step' + (procStepIdx === idx ? ' on' : '')}
                onClick={() => setProcStepIdx(idx)}
              >
                <span className="lumi-flow-num">{`STEP ${idx + 1}`}</span>
                <b dir="auto">{st.stepTitle}</b>
                <small dir="auto">{st.detail.slice(0, 82)}…</small>
              </button>
            ))}
          </div>

          {activeProd.procedureSteps[procStepIdx] && (
            <div className="lumi-flow-inspector" dir="auto">
              <div><b>{activeProd.procedureSteps[procStepIdx].stepTitle}</b></div>
              <p style={{ margin: '6px 0' }}>{activeProd.procedureSteps[procStepIdx].detail}</p>
              <div style={{ color: '#fae7be', fontSize: 13 }}>
                <AlertTriangle size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 5 }} />
                <b>{fa ? 'نکته ایمنی و IFU: ' : 'Safety Cue: '}</b>
                {activeProd.procedureSteps[procStepIdx].safetyCue}
              </div>
              <div className="muted sm" style={{ marginTop: 6 }}>
                {activeProd.safetyAndIfuNoteFa}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
