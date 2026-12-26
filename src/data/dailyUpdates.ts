import dailyHeroImg from '../assets/images/daily_briefing_hero_1798282854914.jpg';
import articleWorldImg from '../assets/images/article_world_journal_1798282855344.jpg';
import biomedicalStemImg from '../assets/images/lesson_biomedical_stemcells_1798274952665.jpg';
import clinicalEmergencyImg from '../assets/images/lesson_clinical_emergency_1798274951749.jpg';
import facialAnatomyImg from '../assets/images/lesson_facial_anatomy_1798272482844.jpg';
import researchPicoImg from '../assets/images/lesson_research_pico_1798272483665.jpg';
import eduFacialVascularImg from '../assets/images/edu_facial_vascular_atlas_1798284464658.jpg';
import eduDiabetesCardiorenalImg from '../assets/images/edu_diabetes_cardiorenal_1798284466410.jpg';
import eduSepticShockImg from '../assets/images/edu_septic_shock_microcirculation_1798284467626.jpg';
import eduHyaluronicSkinImg from '../assets/images/edu_hyaluronic_rheology_skin_1798284467197.jpg';
import eduMedicalAiImg from '../assets/images/edu_medical_ai_pipeline_1798284468121.jpg';
import { MindMapNode } from '../lib/learning';
import { StorySlide } from './seedContent';

export interface DailyMasterLesson {
  id: string;
  system: string;
  sub: string;
  badgeFa: string;
  badgeEn: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string;
  descriptionEn: string;
  imageUrl: string;
  durationMin: number;
  objectivesFa: string[];
  contentFa: string;
  keyPointsFa: string[];
  references: string[];
  mindMap: MindMapNode;
  slides: StorySlide[];
  spanishMicroTip: string;
  englishB2Term: string;
  pythonSnippet: string;
}

export interface DailyBilingualArticle {
  id: string;
  topicTag: string;
  titleEn: string;
  titleFa: string;
  journal: string;
  year: string;
  url: string;
  imageUrl: string;
  englishSummaryB2: string;
  persianTranslation: string;
  scientificExplanationFa: string;
  chartOrTableMd: string;
  criticalAppraisalFa: string;
  vocabulary: Array<{ term: string; meaningFa: string; usageNote: string }>;
  references: string[];
}

export function dayIndexFromDate(dateStr: string): number {
  const clean = (dateStr || '').replace(/[^0-9]/g, '');
  const n = Number(clean) || 20260101;
  const y = Math.floor(n / 10000);
  const m = Math.floor((n % 10000) / 100);
  const d = n % 100;
  return Math.abs(y * 372 + m * 31 + d);
}

const DAILY_LESSONS: DailyMasterLesson[] = [
  {
    id: 'daily-master-diabetes-cardiorenal',
    system: 'medicine',
    sub: 'endocrinology',
    badgeFa: 'درس جامع روز · طب بالینی + پژوهش + زبان + پایتون',
    badgeEn: 'Daily Master Lesson · Clinical + Research + Language + Python',
    titleFa: 'مدیریت نوین دیابت نوع ۲ و حفاظت قلبی‌کلیوی (ADA 2025/2026): سرپایی در برابر اورژانس',
    titleEn: 'Modern Type 2 Diabetes & Cardiorenal Protection (ADA 2025/2026): Outpatient vs Emergency',
    descriptionFa: 'الگوریتم بالینی ۱۸‌بخشی، نمودار کاهش ریسک قلبی‌عروقی، جدول تداخلات و دوز دارویی + تمرین انگلیسی B2، اسپانیایی پزشکی و کد پایتون تحلیل HbA1c',
    descriptionEn: '18-part clinical master lesson with cardiorenal outcome chart, diagnostic flow diagram, outpatient vs ED table, plus Python HbA1c lab & B2/Spanish bridge.',
    imageUrl: dailyHeroImg,
    durationMin: 40,
    objectivesFa: [
      'تفکیک دقیق مدیریت سرپایی دیابت نوع ۲ از اورژانس‌های هیپرگلیسمیک (DKA/HHS)',
      'انتخاب هدفمند SGLT2i و GLP-1 RA در بیماران با ASCVD، نارسایی قلبی یا CKD',
      'تفسیر گام‌به‌گام الگوریتم پتانسیل عوارض دارویی (متفورمین و eGFR)',
      'کاربرد داده بالینی HbA1c در پایتون و واژگان معاینه به انگلیسی (OET/B2) و اسپانیایی',
    ],
    contentFa: `![محور محافظت قلبی‌کلیوی در دیابت نوع ۲: پانکراس، قلب و نفرون کلیه](${eduDiabetesCardiorenalImg})

## ۱. تعریف و اهمیت بالینی (ADA Standards of Care 2025/2026)
بر اساس استانداردهای به‌روز ADA (۲۰۲۵ و آپدیت ۲۰۲۵/۲۰۲۶)، انتخاب درمان در دیابت نوع ۲ دیگر صرفاً بر پایه کاهش عدد قند خون نیست، بلکه بر پایه **حفاظت مستقل قلبی‌عروقی و کلیوی (Cardiorenal Protection)** در بیماران دارای ریسک بالا یا بیماری مستقر استقرار دارد.

\`\`\`diagram
{
  "type": "flow",
  "title": "الگوریتم تصمیم‌گیری بالینی ADA در مواجهه با بیمار دیابتی",
  "subtitle": "کلیک روی هر مرحله برای مشاهده منطق بالینی",
  "steps": [
    { "badge": "STEP 1", "title": "ارزیابی اورژانس (Red Flags)", "detail": "بررسی pH، بی‌کربنات، کتون سرم/ادرار، اسمولالیته و سطح هوشیاری جهت رد DKA یا HHS قبل از نسخه سرپایی.", "alert": true },
    { "badge": "STEP 2", "title": "غربالگری ASCVD / HF / CKD", "detail": "وجود نارسایی قلبی (HF)، بیماری آترواسکلروتیک قلبی یا eGFR < 60 / UACR >= 30 mg/g مسیر درمان را مستقل از HbA1c مشخص می‌کند." },
    { "badge": "STEP 3", "title": "انتخاب ستون محافظت اندام", "detail": "در HF یا CKD: اولویت با SGLT2i (با شواهد کلیوی/قلبی)؛ در ASCVD غالب: GLP-1 RA یا SGLT2i با شواهد CV." },
    { "badge": "STEP 4", "title": "پایش سرپایی و تیتر کردن", "detail": "پایش HbA1c هر ۳ ماه تا رسیدن به هدف (<7% در اغلب بزرگسالان غیرباردار)، UACR سالانه و eGFR." }
  ]
}
\`\`\`

## ۲. نمودار مقایسه‌ای کاهش نسبی ریسک پیامدهای قلبی-کلیوی (MACE & Renal Outcomes)
\`\`\`chart
{
  "type": "bar",
  "title": "دامنه تقریبی کاهش ریسک پیامدهای بالینی در کارآزمایی‌های معیار (RHR %)",
  "unit": "% کاهش ریسک",
  "data": [
    { "label": "SGLT2i در بستری نارسایی قلبی (HHF)", "value": 32, "note": "اثر کلاس قوی در HFrEF و HFpEF (EMPA-REG / DAPA-HF / EMPEROR)" },
    { "label": "SGLT2i در پیشرفت CKD", "value": 38, "note": "کاهش کراتینین دو برابر و ESRD (CREDENCE / DAPA-CKD / EMPA-KIDNEY)" },
    { "label": "GLP-1 RA در 3-Point MACE", "value": 14, "note": "کاهش مرگ CV، MI و استروک غیرکشنده (LEADER / SUSTAIN-6 / SELECT)" },
    { "label": "کنترل فشار خون <130/80 در دیابت", "value": 24, "note": "کاهش میکروواسکولار و استروک" }
  ]
}
\`\`\`

## ۳. تفکیک مدیریت سرپایی در برابر اورژانس (Outpatient vs Emergency)
| معیار بالینی | مدیریت سرپایی (Outpatient Clinic) | مدیریت اورژانس (Emergency DKA / HHS) |
|---|---|---|
| شاخص تشخیصی کلیدی | HbA1c >= 6.5% یا FPG >= 126 mg/dL یا 2h-PG >= 200 | قند >250 + pH <7.3 + HCO3 <18 + کتون مثبت (DKA) یا اسمولالیته >320 (HHS) |
| خط اول اقدام | اصلاح سبک زندگی + متفورمین / SGLT2i / GLP-1 RA بر اساس اندام هدف | احیای مایعات کریستالوئید (NaCl 0.9%) پیش از انسولین؛ بررسی پتاسیم (K+) |
| خطای رایج بالینی | نادیده گرفتن UACR در آزمایش سالانه یا قطع نکردن SGLT2i پیش از جراحی | شروع انسولین وریدی زمانی که پتاسیم سرم < 3.3 mEq/L است (خطر آریتمی کشنده) |

## ۴. هشدارهای دارویی، تداخلات و موارد منع مصرف
- **متفورمین (Metformin):** در eGFR < 30 mL/min/1.73m² **ممنوع (Contraindicated)**؛ در eGFR 30–44 شروع جدید توصیه نمی‌شود و در بیماران قبلی کاهش دوز و پایش هر ۳–۶ ماه لازم است. ریسک کمبود ویتامین B12 در مصرف طولانی‌مدت را پایش کنید.
- **SGLT2 Inhibitors (Empagliflozin / Dapagliflozin):** خطر **Euglycemic DKA** در بیماران کم‌آب، جراحی اورژانس یا رژیم بسیار کم‌کربوهیدرات؛ حداقل ۳ روز پیش از جراحی الکتیو متوقف شود (قانون بیمار در زمان بیماری حاد: SADMANS).

## ۵. تمرین بین‌رشته‌ای روز (پایتون + انگلیسی B2 + اسپانیایی)
\`\`\`python
# تحلیل ساده HbA1c و ریسک کلیوی در بیماران دیابتی کلینیک
patients = [
    {"id": "P1", "hba1c": 8.4, "egfr": 54, "uacr": 120},
    {"id": "P2", "hba1c": 6.8, "egfr": 88, "uacr": 14},
]
high_renal_risk = [p for p in patients if p["egfr"] < 60 or p["uacr"] >= 30]
print("Patients needing SGLT2i cardiorenal review:", [p["id"] for p in high_renal_risk])
\`\`\``,
    keyPointsFa: [
      'در DKA پیش از تزریق انسولین، وضعیت پتاسیم (K+ >= 3.3) و احیای مایع اولیه چک شود.',
      'وجود albuminuria (UACR >= 30) یا eGFR < 60 اندیکاسیون مستقل برای SGLT2i است.',
      'بیماران مصرف‌کننده متفورمین طولانی‌مدت نیازمند بررسی دوره‌ای B12 در نوروپاتی محیطی هستند.',
    ],
    references: [
      'American Diabetes Association. Standards of Care in Diabetes—2025/2026. Diabetes Care.',
      'Kidney Disease: Improving Global Outcomes (KDIGO) Diabetes & CKD Clinical Practice Guideline.',
      'ESC Guidelines for the management of cardiovascular disease in patients with diabetes.',
    ],
    mindMap: {
      id: 'mm-dm-root',
      label: 'دیابت ADA 2025/2026',
      detail: 'چارچوب یکپارچه تصمیم‌گیری بالینی سرپایی و اورژانس',
      children: [
        {
          id: 'mm-dm-ed',
          label: 'اورژانس (DKA/HHS)',
          detail: 'مایع‌درمانی، کنترل پتاسیم پیش از انسولین و جستجوی عامل محرک (عفونت/انفارکتوس)',
          children: [
            { id: 'mm-dm-k', label: 'پتاسیم < 3.3', detail: 'ابتدا جایگزینی پتاسیم قبل از شروع انسولین وریدی', pearl: 'هرگز انسولین را در هیپوکالمی شدید شروع نکنید' },
            { id: 'mm-dm-edka', label: 'Euglycemic DKA', detail: 'کتواسیدوز با قند < 250 در مصرف‌کنندگان SGLT2i' },
          ],
        },
        {
          id: 'mm-dm-organ',
          label: 'محافظت قلبی‌کلیوی',
          detail: 'انتخاب درمان مستقل از HbA1c پایه در گروه‌های پرخطر',
          children: [
            { id: 'mm-dm-sglt2', label: 'SGLT2i (HF & CKD)', detail: 'کاهش بستری HF و کند شدن افت eGFR' },
            { id: 'mm-dm-glp1', label: 'GLP-1 RA (ASCVD)', detail: 'کاهش MACE و کمک به کاهش وزن' },
          ],
        },
        {
          id: 'mm-dm-safety',
          label: 'ایمنی دارو و پایش',
          detail: 'تنظیم دوز کلیوی و قانون روزهای بیماری (SADMANS)',
          children: [
            { id: 'mm-dm-met', label: 'متفورمین و eGFR', detail: 'منع در eGFR < 30 و بررسی کمبود B12' },
            { id: 'mm-dm-uacr', label: 'پایش UACR سالانه', detail: 'نشانگر زودهنگام آسیب گلومرولی' },
          ],
        },
      ],
    },
    slides: [
      {
        title: '۱. تشخیص فوری اورژانس پیش از نسخه سرپایی',
        narration: 'در بیمار دیابتی با تهوع، درد شکم یا تنفس عمیق (Kussmaul)، پیش از هر نسخه سرپایی باید کتون سرم، ABG/VBG و اسمولالیته بررسی شود.',
        bulletPoints: ['DKA: قند > 250 (جز Euglycemic)، pH < 7.3، آنیون گپ بالا', 'پتاسیم زیر 3.3 = اولویت اصلاح پتاسیم پیش از انسولین'],
        formulaOrKey: 'Anion Gap = Na - (Cl + HCO3)',
        imageUrl: clinicalEmergencyImg,
      },
      {
        title: '۲. انتخاب هوشمند دارو بر اساس اندام هدف',
        narration: 'بر اساس ADA، وجود نارسایی قلبی یا بیماری مزمن کلیه مسیر درمان را به سمت SGLT2i هدایت می‌کند حتی اگر HbA1c نزدیک هدف باشد.',
        bulletPoints: ['HF / CKD ← SGLT2i', 'ASCVD / چاقی ← GLP-1 RA یا SGLT2i'],
        formulaOrKey: 'Cardiorenal Protection > Glucose-only focus',
        imageUrl: dailyHeroImg,
      },
    ],
    englishB2Term: 'Cardiorenal risk stratification · "Patients with albuminuria benefit from early nephroprotective therapy regardless of baseline glycemic control."',
    spanishMicroTip: '¿Tiene sed excesiva o fatiga? (آیا تشنگی شدید یا خستگی دارید؟) — la glucemia (قند خون)',
    pythonSnippet: 'high_risk = [p for p in cohort if p["uacr"] >= 30 or p["egfr"] < 60]',
  },
  {
    id: 'daily-master-aesthetic-vascular',
    system: 'aesthetic',
    sub: 'complications',
    badgeFa: 'درس جامع روز · پزشکی زیبایی ایمن + آناتومی عروقی',
    badgeEn: 'Daily Master Lesson · Aesthetic Vascular Safety',
    titleFa: 'پیشگیری و مدیریت فوری انسداد عروقی فیلرهای هیالورونیک (پروتکل هیالورونیداز و آناتومی لایه‌ای)',
    titleEn: 'Prevention & Emergency Management of HA Filler Vascular Occlusion (Hyaluronidase Protocol)',
    descriptionFa: 'نقشه لایه‌ای شریان‌های پرخطر صورت، نمودار زمان طلایی مداخله، تفکیک علائم ایسکمی از کبودی عادی + نکات IFU در برابر آموزش بالینی',
    descriptionEn: 'Anatomical facial vascular danger zones, ischemia timeline chart, capillary refill assessment, and pulsed high-dose hyaluronidase protocol.',
    imageUrl: facialAnatomyImg,
    durationMin: 35,
    objectivesFa: [
      'شناخت ۵ شریان پرخطر صورت در تزریق فیلر (Glabella, Nasal, Nasolabial, Infraorbital, Temple)',
      'تشخیص افتراقی کبودی ساده (Ecchymosis) از ایسکمی شریانی (Blanching & Delayed Capillary Refill)',
      'تسلط بر گام‌های پروتکل فوری هیالورونیداز با دوز بالا بر اساس اجماع ACE World / Aesthetic Consensus',
    ],
    contentFa: `![اطلس ۵ لایه آناتومیک صورت و مسیر شریان‌های پرخطر در تزریق زیبایی](${eduFacialVascularImg})

## ۱. مکانیسم علمی و اهمیت بالینی
انسداد عروقی ناشی از فیلر هیالورونیک اسید (Vascular Occlusion) یک اورژانس زمان‌محور در کلینیک زیبایی است. تزریق داخل شریانی یا فشار خارجی شدید (Compression) بر شریان‌هایی نظیر **Angular Artery** یا **Supratrochlear/Supraorbital Artery** می‌تواند به نکروز بافتی یا در موارد رتروگراد افتالمیک به کوری منجر شود.

![میکروآناتومی پوست، رشته‌های کلاژن و توزیع ژل هیالورونیک](${eduHyaluronicSkinImg})

\`\`\`diagram
{
  "type": "flow",
  "title": "زنجیره واکنش فوری در شک به انسداد عروقی فیلر (HA Vascular Emergency)",
  "subtitle": "مبتنی بر راهنمای آموزشی اجماع ACE World — جایگزین آموزش عملی تحت نظارت و IFU محصول نیست",
  "steps": [
    { "badge": "0 MIN", "title": "توقف فوری تزریق", "detail": "با مشاهده سفیدشدگی آنی (Blanching)، درد غیرعادی شدید یا پرشدگی مویرگی > 3 ثانیه تزریق را متوقف کنید.", "alert": true },
    { "badge": "1–5 MIN", "title": "ارزیابی بینایی و پوست", "detail": "بررسی حدت بینایی، حرکات چشم و الگوی شبکه‌ای (Livedo reticularis) پیش از هر مداخله و آماده‌سازی کیت هیالورونیداز.", "alert": true },
    { "badge": "URGENT", "title": "هیالورونیداز پالسی با دوز بالا", "detail": "انفیلتراسیون مکرر هیالورونیداز در کل ناحیه ایسکمیک (هر ۶۰ دقیقه با پایش پرشدگی مویرگی تا بازگشت پرفیوژن) طبق پروتکل‌های اجماعی.", "alert": false },
    { "badge": "FOLLOW-UP", "title": "آسپرین خوراکی و پایش ۲۴-۷۲ ساعته", "detail": "تجویز ضدپلاکت در صورت عدم منع مصرف، کمپرس گرم، ماساژ ملایم و پیگیری دقیق روزانه؛ در علائم چشمی ارجاع فوری اورژانس چشم.", "alert": false }
  ]
}
\`\`\`

\`\`\`chart
{
  "type": "bar",
  "title": "ریسک نسبی عوارض عروقی بر اساس ناحیه آناتومیک صورت (بر پایه گزارش‌های مروری ثبت‌شده)",
  "unit": "شاخص ریسک",
  "data": [
    { "label": "گلابلار (Glabella)", "value": 92, "note": "ارتباط مستقیم شریان سوپراتروکلئار و سوپرااوربیتال با شریان افتالمیک" },
    { "label": "ناحیه بینی (Dorsum / Tip)", "value": 88, "note": "شریان دورسال بینی و آناستوموز با شریان انگولار" },
    { "label": "چین نازولبیال (NLF)", "value": 76, "note": "مسیر متغیر شریان فاسیال / انگولار در صفحه عمیق تا سطحی" },
    { "label": "شقیقه (Temple)", "value": 68, "note": "شریان تمپورال سطحی و ورید سنتینل" },
    { "label": "گونه جانبی (Zygomatic Arch)", "value": 34, "note": "تزریق سوپراپریوستئال عمود معمولاً حاشیه ایمنی بالاتر دارد" }
  ]
}
\`\`\`

## ۲. تمایز اطلاعات آموزشی از برچسب رسمی (IFU) و کارورزی بالینی
- آموزش تئوری آناتومی و پروتکل‌های اجماعی جایگزین بروشور رسمی محصول (IFU) و دوره‌های عملی هندزآن تحت نظارت پزشک مجرب نیست. پیش از تزریق هر برند هیالورونیداز، **تست حساسیت/سابقه آلرژی به نیش زنبور و برچسب رقیق‌سازی محصول** را کنترل کنید.

## ۳. تمرین زبان و پژوهش
- **English (B2):** *Immediate recognition of delayed capillary refill and livedo patterning is critical to prevent tissue necrosis.*
- **Spanish:** *¿Siente dolor intenso o cambios en la visión?* (آیا درد شدید یا تغییر در بینایی احساس می‌کنید؟)`,
    keyPointsFa: [
      'عدم مشاهده سفیدشدگی در لحظه تزریق به معنای عدم انسداد نیست؛ ایسکمی می‌تواند ظرف چند ساعت با الگوی Livedo ظاهر شود.',
      'کیف اورژانس کلینیک زیبایی باید همیشه ویال‌های کافی هیالورونیداز، نرمال سالین، سرنگ انسولین و آسپرین در دسترس داشته باشد.',
      'در هرگونه اختلال بینایی (Ophthalmic occlusion)، زمان طلایی بسیار کوتاه است و ارجاع فوری به مرکز چشم‌پزشکی مجهز الزامی است.',
    ],
    references: [
      'DeLorenzi C. New High Dose Pulsed Hyaluronidase Protocol for Hyaluronic Acid Filler Vascular Adverse Events. Aesthet Surg J.',
      'ACE World Group Consensus Guidelines on Management of Vascular Occlusion.',
      'Beleznay K et al. Avoiding and Treating Blindness From Fillers: A Review of the World Literature. Dermatol Surg.',
    ],
    mindMap: {
      id: 'mm-aes-vo',
      label: 'انسداد عروقی فیلر HA',
      detail: 'پیشگیری آناتومیک و پروتکل واکنش سریع',
      children: [
        {
          id: 'mm-aes-zones',
          label: 'نقاط پرخطر صورت',
          detail: 'مناطق با شریان‌های متراکم و ارتباط افتالمیک',
          children: [
            { id: 'mm-aes-glab', label: 'گلابلار و بینی', detail: 'شریان سوپراتروکلئار و دورسال نازال' },
            { id: 'mm-aes-nlf', label: 'نازولبیال و لب', detail: 'شریان انگولار و شریان‌های لبیال فوقانی/تحتانی' },
          ],
        },
        {
          id: 'mm-aes-dx',
          label: 'تشخیص سریع بالینی',
          detail: 'تفکیک از کبودی و واکنش وازوواگال',
          children: [
            { id: 'mm-aes-crt', label: 'Capillary Refill > 3s', detail: 'تأخیر برگشت رنگ پس از فشار' },
            { id: 'mm-aes-liv', label: 'الگوی Livedo', detail: 'لکه‌های شبکه‌ای بنفش-مات در مسیر عروق' },
          ],
        },
        {
          id: 'mm-aes-tx',
          label: 'پروتکل هیالورونیداز',
          detail: 'دوز بالا و تکرار ساعتی تا بازگشت جریان خون',
          children: [
            { id: 'mm-aes-pulse', label: 'تزریق پالسی هر ۶۰ دقیقه', detail: 'پوشش کل پهنه ایسکمی، نه فقط یک نقطه' },
            { id: 'mm-aes-eye', label: 'علائم چشمی', detail: 'اورژانس چشم‌پزشکی فوری' },
          ],
        },
      ],
    },
    slides: [
      {
        title: '۱. تشخیص تفاوت ایسکمی از کبودی ساده',
        narration: 'کبودی ساده بلافاصله پررنگ می‌شود اما زمان پرشدگی مویرگی اطراف آن طبیعی است؛ در انسداد عروقی رنگ‌پریدگی و سپس الگوی شبکه‌ای Livedo رخ می‌دهد.',
        bulletPoints: ['تست پرشدگی مویرگی (CRT > 3 ثانیه)', 'بررسی فوری بینایی در تزریقات میان‌صورت و پیشانی'],
        formulaOrKey: 'Blanching → Livedo → Pustulation → Necrosis',
        imageUrl: facialAnatomyImg,
      },
      {
        title: '۲. تزریق پالسی هیالورونیداز با دوز بالا',
        narration: 'طبق اجماع DeLorenzi/ACE، دوزهای کم تک‌نقطه‌ای کافی نیست؛ هیالورونیداز باید در کل بافت دچار ایسکمی پراکنده و هر ساعت تا بهبود رنگ ارزیابی شود.',
        bulletPoints: ['توقف تزریق فیلر در لحظه شک', 'ثبت دقیق عکس و مستندات بالینی ساعت‌به‌ساعت'],
        formulaOrKey: 'High-Dose Pulsed Protocol (Every 60 min)',
        imageUrl: dailyHeroImg,
      },
    ],
    englishB2Term: 'Capillary refill time · "Prompt pulsed hyaluronidase infiltration restores dermal perfusion and reduces ischemic sequelae."',
    spanishMicroTip: 'Evaluación vascular inmediata (ارزیابی فوری عروقی) — arteria facial (شریان فاسیال)',
    pythonSnippet: 'triage_alert = [zone for zone in zones if zone["ophthalmic_risk"] == "high"]',
  },
  {
    id: 'daily-master-biomedical-msc',
    system: 'biomedical',
    sub: 'skin-repair',
    badgeFa: 'درس جامع روز · علوم زیست‌پزشکی + ترمیم پوست + آزمایشگاه',
    badgeEn: 'Daily Master Lesson · MSCs, Exosomes & Skin Regeneration',
    titleFa: 'سلول‌های بنیادی مزانشیمی (MSCs) و وزیکول‌های خارج‌سلولی در ترمیم زخم پوست و کنترل کیفیت آزمایشگاهی',
    titleEn: 'Mesenchymal Stem Cells & Extracellular Vesicles in Skin Repair: Mechanisms & Lab QC',
    descriptionFa: 'مسیرهای پیام‌رسانی ترمیم پوست (TGF-beta، VEGF، ECM)، مقایسه استانداردهای ISCT، کنترل‌های آزمایشگاهی از صفر و تفسیر ELISA/Flow Cytometry',
    descriptionEn: 'Paracrine wound healing cascades, ISCT minimal MSC criteria, collagen remodeling chart, and benchtop lab QC from zero.',
    imageUrl: biomedicalStemImg,
    durationMin: 35,
    objectivesFa: [
      'درک نقش پاراکرین MSCs و اگزوزوم‌ها در ۴ فاز ترمیم زخم پوست',
      'مرور معیارهای حداقلی ISCT برای شناسایی سلول‌های بنیادی مزانشیمی انسانی',
      'طراحی کنترل مثبت، منفی و Isotype در آزمایش‌های ELISA و Flow Cytometry',
    ],
    contentFa: `## ۱. مکانیسم‌های بازساخت پوست و ماتریکس خارج‌سلولی (ECM)
بخش عمده اثر درمانی سلول‌های بنیادی مزانشیمی (MSCs) در بازسازی پوست نه از طریق جایگزینی مستقیم سلولی، بلکه از طریق **ترشح پاراکرین (Paracrine Secretome & Extracellular Vesicles)** است که ماکروفاژها را از فنوتیپ التهابی M1 به فنوتیپ ترمیمی M2 سوق می‌دهد و سنتز **کلاژن نوع I و III** را در فیبروبلاست‌های درم تنظیم می‌کند.

\`\`\`diagram
{
  "type": "flow",
  "title": "۴ فاز ترمیم زخم پوست و نقش تنظیمی MSCs / EVs",
  "subtitle": "از هموستاز تا بازآرایی ECM بدون فیبروز بیش‌ازحد",
  "steps": [
    { "badge": "PHASE 1", "title": "هموستاز و لخته فیبرینی", "detail": "فعال‌سازی پلاکت‌ها و آزادسازی PDGF و TGF-beta1 برای فراخوانی سلول‌های ایمنی." },
    { "badge": "PHASE 2", "title": "تنظیم التهاب (M1 → M2)", "detail": "MSCs با ترشح PGE2، IL-10 و TSG-6 التهاب مزمن مخرب را مهار کرده و ماکروفاژهای ترمیمی M2 را فعال می‌کنند." },
    { "badge": "PHASE 3", "title": "پرولیفراسیون و رگ‌زایی", "detail": "VEGF، FGF-2 و HGF مهاجرت کراتینوسیت‌ها و نئوآنژیوژنز بستر زخم را تقویت می‌کنند." },
    { "badge": "PHASE 4", "title": "بازآرایی کلاژن (Remodeling)", "detail": "تعادل MMP/TIMP نسبت کلاژن III اولیه به کلاژن I بالغ را بدون ایجاد اسکار هیپرتروفیک هدایت می‌کند." }
  ]
}
\`\`\`

\`\`\`chart
{
  "type": "line",
  "title": "روند تقریبی تغییرات نسبی بیان کلاژن نوع I در فازهای ترمیم زخم پوست (واحد نسبی)",
  "unit": "Relative Expression",
  "data": [
    { "label": "روز ۱", "value": 15 },
    { "label": "روز ۷", "value": 45 },
    { "label": "روز ۱۴", "value": 78 },
    { "label": "روز ۲۸", "value": 92 },
    { "label": "روز ۶۰", "value": 86 }
  ]
}
\`\`\`

## ۲. کنترل کیفیت آزمایشگاهی از صفر (Benchtop QC Checklist)
| روش آزمایشگاهی | چه چیزی را می‌سنجد؟ | کنترل الزامی برای اعتبار علمی |
|---|---|---|
| Flow Cytometry (ISCT) | مثبت بودن CD73, CD90, CD105 و منفی بودن CD34, CD45 | Isotype control + Unstained control + Viability dye |
| ELISA (VEGF / TGF-b1) | غلظت پروتئین محلول در محیط کشت شرطی | Blank + Standard Curve + Technical Duplicates |
| qRT-PCR | بیان نسبی mRNA ژن‌های COL1A1 و ACTA2 | Housekeeping Gene (GAPDH/ACTB) + No-Template Control (NTC) |`,
    keyPointsFa: [
      'در معیار ISCT، درصد بیان مارکرهای مثبت (CD73/CD90/CD105) باید ≥95% و مارکرهای خونساز (CD45/CD34) ≤2% باشد.',
      'همیشه در آزمایش qRT-PCR کنترل بدون الگو (NTC) برای رد آلودگی DNA قرار دهید.',
      'پاسخ پاراکرین اگزوزومی چالش‌های ایمنی‌زایی و ماندگاری پیوند سلول زنده را کاهش می‌دهد اما استانداردسازی MISEV2023 را می‌طلبد.',
    ],
    references: [
      'Dominici M et al. Minimal criteria for defining multipotent mesenchymal stromal cells (ISCT). Cytotherapy.',
      'Welsh JA et al. Minimal information for studies of extracellular vesicles (MISEV2023). J Extracell Vesicles.',
    ],
    mindMap: {
      id: 'mm-bio-msc',
      label: 'MSCs در ترمیم پوست',
      detail: 'بیولوژی بازساختی و استانداردهای آزمایشگاهی',
      children: [
        {
          id: 'mm-bio-para',
          label: 'مکانیسم پاراکرین',
          detail: 'تغییر M1→M2 و تحریک فیبروبلاست',
          children: [
            { id: 'mm-bio-vegf', label: 'VEGF و رگ‌زایی', detail: 'تأمین اکسیژن و تغذیه بافت گرانوله' },
            { id: 'mm-bio-ecm', label: 'تعادل MMP/TIMP', detail: 'کاهش اسکار فیبروتیک و بهبود کلاژن I' },
          ],
        },
        {
          id: 'mm-bio-qc',
          label: 'استاندارد ISCT و MISEV',
          detail: 'تأیید هویت سلول و وزیکول خارج‌سلولی',
          children: [
            { id: 'mm-bio-cd', label: 'CD73+ CD90+ CD105+', detail: 'بیش از ۹۵٪ بیان سطحی در فلوسیتومتری' },
            { id: 'mm-bio-ev', label: 'مارکرهای EV', detail: 'CD9, CD63, CD81 در وسترن بلات / نانوپارتیگل' },
          ],
        },
      ],
    },
    slides: [
      {
        title: '۱. اثر پاراکرین: کلید ترمیم پوست',
        narration: 'سلول‌های بنیادی مزانشیمی از طریق ترشح سیتوکین‌ها و وزیکول‌های خارج‌سلولی التهاب را آرام کرده و فیبروبلاست‌های بومی پوست را فعال می‌کنند.',
        bulletPoints: ['کاهش TNF-alpha و افزایش IL-10', 'افزایش رگ‌زایی از مسیر VEGF'],
        formulaOrKey: 'M1 (Pro-inflammatory) → M2 (Pro-repair)',
        imageUrl: biomedicalStemImg,
      },
    ],
    englishB2Term: 'Paracrine signaling · "Conditioned medium enriched with mesenchymal extracellular vesicles accelerates re-epithelialization."',
    spanishMicroTip: 'Células madre mesenquimales (سلول‌های بنیادی مزانشیمی) — cicatrización de heridas (ترمیم زخم)',
    pythonSnippet: 'fold_change = 2 ** (-(delta_ct_treated - delta_ct_control))  # 2^-ddCt qPCR',
  },
  {
    id: 'daily-master-ai-prisma',
    system: 'ai',
    sub: 'scoping-review',
    badgeFa: 'درس جامع روز · پژوهش AI پزشکی + پروژه Scoping Review + پایتون',
    badgeEn: 'Daily Master Lesson · Medical AI Safety & PRISMA-ScR',
    titleFa: 'طراحی Scoping Review خطاهای مضر هوش مصنوعی پزشکی (PRISMA-ScR / JBI) + معیارهای ارزیابی بالینی',
    titleEn: 'Designing a Scoping Review on Harmful Medical LLM Advice (PRISMA-ScR / JBI) & Clinical Metrics',
    descriptionFa: 'نمودار جریان PRISMA-ScR برای پروژه دکترای ۲۰۲۸، ماتریس حساسیت در برابر نرخ خطای بالینی و فرمول‌های جستجوی PubMed/Embase',
    descriptionEn: 'End-to-end PRISMA-ScR flow diagram, harm taxonomy chart, search string builder, and Python screening deduplication helper.',
    imageUrl: researchPicoImg,
    durationMin: 35,
    objectivesFa: [
      'تدوین چارچوب PCC (Population, Concept, Context) مطابق راهنمای JBI برای Scoping Review',
      'ساخت رشته جستجوی استاندارد PubMed برای شناسایی خطاهای مضر مدل‌های زبانی در توصیه پزشکی',
      'دسته‌بندی شدت آسیب بالینی (Clinical Harm Severity) در مرورهای ایمنی AI پزشکی',
    ],
    contentFa: `![خط لوله چندوجهی هوش مصنوعی پزشکی و گاردریل‌های ایمنی بالینی](${eduMedicalAiImg})

## ۱. چارچوب JBI PCC برای پروژه Scoping Review شما
برخلاف مرور نظام‌مند مداخله‌ای که از **PICO** استفاده می‌کند، برای **Scoping Review** (مانند بررسی خطاهای مضر AI در توصیه پزشکی) استاندارد JBI از **PCC** بهره می‌برد:
- **P (Population):** بیماران، مصرف‌کنندگان سلامت یا پزشکان استفاده‌کننده از توصیه‌های سلامت.
- **C (Concept):** خطاهای بالینی، توهم علمی (Hallucination)، دوز اشتباه، یا تأخیر مضر در ارجاع اورژانسی توسط مدل‌های زبانی بزرگ (LLMs).
- **C (Context):** مراقبت‌های اولیه، اورژانس، انکولوژی، پوست یا پرسش‌گرهای آنلاین عمومی.

\`\`\`diagram
{
  "type": "flow",
  "title": "چرخه استاندارد PRISMA-ScR برای پروژه مقاله مروری ۲۰۲۶–۲۰۲۸",
  "subtitle": "گام‌های قابل دفاع برای ژورنال‌های بین‌المللی و اپلای دکترا",
  "steps": [
    { "badge": "STEP 1", "title": "ثبت پروتکل (OSF / Figshare)", "detail": "تعریف معیارهای ورود/خروج و چارچوب PCC پیش از غربالگری نهایی برای شفافیت کامل." },
    { "badge": "STEP 2", "title": "جستجوی چندپایگاهی", "detail": "اجرای جستجوی هم‌زمان در PubMed/MEDLINE، Scopus، Web of Science و Embase بدون محدودیت اشتباه کلیدواژه." },
    { "badge": "STEP 3", "title": "غربالگری دو‌مرحله‌ای مستقل", "detail": "بررسی عنوان/چکیده و سپس متن کامل توسط دو داور مستقل با ثبت دقیق دلیل حذف در نمودار PRISMA." },
    { "badge": "STEP 4", "title": "استخراج داده و نقشه‌برداری خطا", "detail": "کدگذاری نوع خطای AI (تشخیص، نسخه، رد فلگ اورژانس، تعصب جمعیتی) و سطح احتمال آسیب بالینی." }
  ]
}
\`\`\`

\`\`\`chart
{
  "type": "bar",
  "title": "ابعاد کلیدی ریسک در ارزیابی پاسخ‌های پزشکی مدل‌های زبانی (چارچوب تحلیلی ایمنی بالینی)",
  "unit": "اولویت ممیزی (%)",
  "data": [
    { "label": "حذف علائم هشدار اورژانس (Missed Red Flags)", "value": 95, "note": "بالاترین پتانسیل آسیب فوری (مثل DKA یا STEMI)" },
    { "label": "دوز یا تداخل دارویی نادرست", "value": 88, "note": "مثلاً تجویز در بارداری یا نارسایی کلیه" },
    { "label": "جعل رفرنس یا DOI غیرواقعی", "value": 80, "note": "توهم استنادی (Citation Hallucination)" },
    { "label": "توصیه قطعی بدون پرسش شرح‌حال", "value": 74, "note": "اطمینان کاذب بدون شفاف‌سازی عدم قطعیت" }
  ]
}
\`\`\``,
    keyPointsFa: [
      'در Scoping Review برخلاف Systematic Review معمولاً هدف نقشه‌برداری شواهد و خلأهای پژوهشی است نه متاآنالیز آماری.',
      'ثبت تاریخ دقیق آخرین جستجو در هر پایگاه داده برای گزارش PRISMA-ScR الزامی است.',
      'ترکیب پایتون برای حذف موارد تکراری (DOI deduplication) سرعت و دقت پایان‌نامه/مقاله را چند برابر می‌کند.',
    ],
    references: [
      'Tricco AC et al. PRISMA Extension for Scoping Reviews (PRISMA-ScR): Checklist and Explanation. Ann Intern Med.',
      'Peters MDJ et al. JBI Manual for Evidence Synthesis: Scoping Reviews.',
    ],
    mindMap: {
      id: 'mm-ai-prisma',
      label: 'Scoping Review ایمنی AI',
      detail: 'مسیر علمی تا انتشار بین‌المللی برای رزومه دکترای ۲۰۲۸',
      children: [
        {
          id: 'mm-ai-pcc',
          label: 'ساختار PCC (JBI)',
          detail: 'جمعیت، مفهوم خطای مضر و بستر بالینی',
          children: [
            { id: 'mm-ai-hall', label: 'Hallucination و دوز اشتباه', detail: 'استخراج دسته‌بندی‌شده از متن مقالات' },
            { id: 'mm-ai-harm', label: 'شدت آسیب بالینی', detail: 'نبود ارجاع اورژانس در برابر اشتباه خفیف' },
          ],
        },
        {
          id: 'mm-ai-screen',
          label: 'گزارش PRISMA-ScR',
          detail: 'چک‌لیست ۲۰+۲ گانه انتشار',
          children: [
            { id: 'mm-ai-dedup', label: 'حذف تکراری با Python', detail: 'پاکسازی خروجی RIS/CSV پایگاه‌ها' },
          ],
        },
      ],
    },
    slides: [
      {
        title: '۱. چرا PCC به جای PICO در Scoping Review؟',
        narration: 'وقتی به دنبال نقشه‌برداری گسترده انواع خطاهای مدل‌های زبانی در پزشکی هستیم، چارچوب PCC (Population-Concept-Context) انعطاف علمی صحیح JBI است.',
        bulletPoints: ['ثبت پروتکل در OSF', 'گزارش شفاف چک‌لیست PRISMA-ScR'],
        formulaOrKey: 'JBI Framework: Population + Concept + Context',
        imageUrl: researchPicoImg,
      },
    ],
    englishB2Term: 'Evidence synthesis · "This scoping review maps existing taxonomies of clinically harmful hallucinations in medical large language models."',
    spanishMicroTip: 'Revisión de alcance (مرور دامنه‌ای) — sesgo algorítmico (سوگیری الگوریتمی)',
    pythonSnippet: 'unique_refs = df.drop_duplicates(subset=["doi"], keep="first")',
  },
  {
    id: 'daily-master-septic-shock',
    system: 'medicine',
    sub: 'emergency',
    badgeFa: 'درس جامع روز · طب اورژانس + سپسیس و احیای همودینامیک',
    badgeEn: 'Daily Master Lesson · Septic Shock & Microcirculation',
    titleFa: 'تشخیص و مدیریت فوری شوک سپتیک (Surviving Sepsis Campaign) و حفاظت میکروسیرکولاسیون',
    titleEn: 'Septic Shock Resuscitation & Endothelial Microcirculation Protection',
    descriptionFa: 'بسته ساعت اول (Hour-1 Bundle)، مقایسه وازوپرسورها، آنتی‌بیوتیک تجربی + تصویر آموزشی میکروسیرکولاسیون',
    descriptionEn: 'Hour-1 bundle, balanced crystalloids, norepinephrine titration, and endothelial glycocalyx dynamics.',
    imageUrl: eduSepticShockImg,
    durationMin: 35,
    objectivesFa: [
      'اجرای دقیق ۵ جزء بسته ساعت اول سپسیس بدون تأخیر در آنتی‌بیوتیک',
      'انتخاب مایع متعادل و تنظیم وازوپرسور خط اول برای هدف MAP ≥ 65 mmHg',
      'استفاده از زمان پرشدگی مویرگی (CRT) و لاکتات سریال برای هدایت احیا',
    ],
    contentFa: `![پاتوفیزیولوژی میکروسیرکولاسیون شوک سپتیک و مقایسه پیش و پس از احیا](${eduSepticShockImg})

## ۱. بسته طلایی ساعت اول (Surviving Sepsis Hour-1 Bundle)
\`\`\`diagram
{
  "type": "flow",
  "title": "زنجیره اقدام فوری در سپسیس و شوک سپتیک",
  "subtitle": "تأخیر در آنتی‌بیوتیک با افزایش مرگ‌ومیر ساعتی همراه است",
  "steps": [
    { "badge": "01", "title": "اندازه‌گیری لاکتات سرم", "detail": "اگر لاکتات اولیه > 2 mmol/L باشد، تکرار سریال هر ۲–۴ ساعت الزامی است." },
    { "badge": "02", "title": "۲ ست کشت خون پیش از آنتی‌بیوتیک", "detail": "نمونه‌گیری سریع بدون ایجاد تأخیر معنادار (>۴۵ دقیقه) در شروع آنتی‌بیوتیک." },
    { "badge": "03", "title": "آنتی‌بیوتیک وسیع‌الطیف وریدی", "detail": "تجویز فوری طی ۱ ساعت نخست متناسب با کانون احتمالی (ریه، ادرار، شکم، پوست).", "alert": true },
    { "badge": "04", "title": "احیای ۳۰ mL/kg + نوراپی‌نفرین", "detail": "در هیپوتانسیون یا لاکتات ≥ 4 وازوپرسور خط اول نوراپی‌نفرین برای MAP ≥ 65 mmHg.", "alert": true }
  ]
}
\`\`\`

## ۲. جدول مقایسه‌ای سرپایی/بخش در برابر ICU اورژانس

| معیار | سپسیس بدون شوک | شوک سپتیک (Septic Shock) |
|---|---|---|
| تعریف کلینیکی | عفونت + افزایش ≥ ۲ امتیاز SOFA | نیاز به وازوپرسور برای MAP ≥ 65 + لاکتات > 2 mmol/L علیرغم احیای مایع |
| وازوپرسور خط اول | نیاز ندارد (پایش همودینامیک) | **Norepinephrine** (و در موارد مقاوم اضافه کردن Vasopressin) |
| پایش بستر بیدار | تب، تاکی‌پنه، کانون عفونت | CRT، برون‌ده ادراری ≥ 0.5 mL/kg/h و کاهش لاکتات |`,
    keyPointsFa: [
      'در شوک سپتیک، کریستالوئیدهای متعادل (مثل رینگر لاکتات) بر نرمال سالین با حجم بالا ارجحیت دارند.',
      'پایش پاسخ دینامیک به مایع (Passive Leg Raise / Pulse Pressure Variation) از ادم ریوی پیشگیری می‌کند.',
    ],
    references: [
      'Evans L et al. Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock.',
      'ANDROMEDA-SHOCK Randomized Clinical Trial (Capillary Refill Time vs Lactate).',
    ],
    mindMap: {
      id: 'mm-sepsis-root',
      label: 'مدیریت شوک سپتیک',
      detail: 'تشخیص سریع، بسته ساعت اول و حفاظت پرفیوژن اندام',
      children: [
        { id: 'mm-sep-h1', label: 'بسته ساعت اول', detail: 'لاکتات، کشت خون، آنتی‌بیوتیک وسیع‌الطیف، ۳۰ mL/kg کریستالوئید.' },
        { id: 'mm-sep-vaso', label: 'نوراپی‌نفرین خط اول', detail: 'هدف MAP ≥ 65 mmHg و افزودن وازوپرسین در نیاز بالا.' },
        { id: 'mm-sep-crt', label: 'پایش میکروسیرکولاسیون', detail: 'CRT < 3s و پاکسازی لاکتات.' },
      ],
    },
    slides: [
      {
        title: '۱. بسته ساعت اول سپسیس',
        narration: 'هر ساعت تأخیر در شروع آنتی‌بیوتیک مناسب در شوک سپتیک، ریسک مرگ را افزایش می‌دهد. کشت خون را سریع بگیرید و بلافاصله درمان تجربی را آغاز کنید.',
        bulletPoints: ['لاکتات + کشت خون', 'آنتی‌بیوتیک وسیع‌الطیف فوری', 'کریستالوئید متعادل + نوراپی‌نفرین'],
        formulaOrKey: 'Target MAP ≥ 65 mmHg',
        imageUrl: eduSepticShockImg,
      },
    ],
    englishB2Term: 'Endothelial glycocalyx · "Capillary refill time-guided resuscitation helps avoid fluid overload in septic shock."',
    spanishMicroTip: 'Choque séptico (شوک سپتیک) — lactato sérico (لاکتات سرم)',
    pythonSnippet: 'septic_shock = (vasopressor_needed and map_mmhg >= 65 and lactate_mmol > 2.0)',
  },
];

const DAILY_ARTICLES: DailyBilingualArticle[] = [
  {
    id: 'bilingual-article-diabetes-cardiorenal-2025',
    topicTag: 'Clinical Medicine · Endocrinology & Cardiology',
    titleEn: 'Cardiorenal Risk-Driven Therapy in Type 2 Diabetes: Integrating SGLT2 Inhibitors and GLP-1 Receptor Agonists',
    titleFa: 'درمان مبتنی بر ریسک قلبی‌کلیوی در دیابت نوع ۲: یکپارچه‌سازی مهارکننده‌های SGLT2 و آگونیست‌های GLP-1',
    journal: 'American Diabetes Association / PubMed Clinical Synthesis',
    year: '2025',
    url: 'https://diabetesjournals.org/care',
    imageUrl: articleWorldImg,
    englishSummaryB2: `Modern Type 2 Diabetes guidelines emphasize organ protection over isolated glucose lowering. For adults with established atherosclerotic cardiovascular disease (ASCVD), heart failure (HF), or chronic kidney disease (CKD), clinicians should initiate an SGLT2 inhibitor or GLP-1 receptor agonist with proven cardiorenal benefit—even if baseline HbA1c is already near target. Regular screening of urine albumin-to-creatinine ratio (UACR) and estimated glomerular filtration rate (eGFR) identifies silent kidney progression early. During acute illness or surgery, SGLT2 inhibitors should be temporarily paused to prevent euglycemic diabetic ketoacidosis.`,
    persianTranslation: `گایدلاین‌های نوین دیابت نوع ۲ بر محافظت از اندام‌های حیاتی به جای تمرکز صرف بر کاهش عدد قند خون تأکید می‌کنند. در بزرگسالان مبتلا به بیماری آترواسکلروتیک قلبی‌عروقی (ASCVD)، نارسایی قلبی (HF) یا بیماری مزمن کلیه (CKD)، پزشک باید درمان با مهارکننده SGLT2 یا آگونیست گیرنده GLP-1 دارای شواهد معتبر قلبی‌کلیوی را آغاز کند—حتی اگر HbA1c پایه نزدیک به هدف باشد. غربالگری منظم نسبت آلبومین به کراتینین ادرار (UACR) و نرخ فیلتراسیون گلومرولی (eGFR) پیشرفت خاموش کلیوی را زودهنگام آشکار می‌سازد. در زمان بیماری حاد یا پیش از جراحی، قطع موقت SGLT2i برای پیشگیری از کتواسیدوز دیابتی با قند نرمال ضروری است.`,
    scientificExplanationFa: `مهارکننده‌های SGLT2 با مهار بازجذب سدیم و گلوکز در توبول پروگزیمال، تحویل سدیم به ماکولا دنسا را افزایش داده و از طریق فیدبک توبولوگلومرولی (Tubuloglomerular Feedback)، فشار داخل گلومرولی و هایپرفیلتراسیون را کاهش می‌دهند؛ مکانیسمی که مستقل از کاهش HbA1c از نفرون‌ها محافظت می‌کند.`,
    chartOrTableMd: `\`\`\`chart
{
  "type": "bar",
  "title": "مقایسه اولویت اندام هدف در انتخاب دارو (امتیاز کاربرد بالینی نسبی)",
  "unit": "اولویت گایدلاین",
  "data": [
    { "label": "SGLT2i در نارسایی قلبی (HF)", "value": 98 },
    { "label": "SGLT2i در CKD با آلبومینوری", "value": 96 },
    { "label": "GLP-1 RA در ASCVD / کنترل وزن", "value": 94 },
    { "label": "فینرنون (nsMRA) در CKD باقی‌مانده", "value": 82 }
  ]
}
\`\`\``,
    criticalAppraisalFa: `نقطه قوت: تکیه بر کارآزمایی‌های تصادفی‌سازی‌شده بزرگ پیامدهای قلبی-کلیوی (CVOTs). محدودیت در طبابت روزمره: هزینه و دسترسی دارویی و لزوم آموزش دقیق بیمار درباره قانون قطع موقت در بیماری‌های حاد (Dehydration / Surgery).`,
    vocabulary: [
      { term: 'Organ protection', meaningFa: 'محافظت از اندام هدف', usageNote: 'Core paradigm shift in ADA 2025/2026' },
      { term: 'Albuminuria (UACR)', meaningFa: 'آلبومینوری / نسبت آلبومین به کراتینین ادرار', usageNote: 'Measured at least annually in T2D' },
      { term: 'Euglycemic ketoacidosis', meaningFa: 'کتواسیدوز با قند نرمال یا خفیف', usageNote: 'Critical safety red flag with SGLT2i' },
    ],
    references: [
      'ADA Standards of Care in Diabetes — Pharmacologic Approaches to Glycemic Treatment (Diabetes Care).',
      'KDIGO Clinical Practice Guideline for Diabetes Management in Chronic Kidney Disease.',
    ],
  },
  {
    id: 'bilingual-article-medical-llm-safety',
    topicTag: 'Medical AI · Clinical Safety & Scoping Review',
    titleEn: 'Evaluating Clinical Safety and Potentially Harmful Errors in Medical Large Language Models',
    titleFa: 'ارزیابی ایمنی بالینی و خطاهای بالقوه مضر در مدل‌های زبانی بزرگ پزشکی',
    journal: 'Europe PMC / Digital Medicine Safety Synthesis',
    year: '2025',
    url: 'https://europepmc.org/',
    imageUrl: articleWorldImg,
    englishSummaryB2: `Large language models (LLMs) are increasingly used by both clinicians and patients for rapid clinical synthesis. However, peer-reviewed evaluations reveal critical failure modes: confident hallucination of guideline thresholds, omission of life-threatening red flags, and inaccurate drug dosing in pregnancy or renal impairment. Because fluency can mask factual errors, structured clinical auditing—such as physician-in-the-loop verification and transparent source retrieval—is mandatory before integrating LLMs into clinical decision workflows.`,
    persianTranslation: `مدل‌های زبانی بزرگ (LLMs) به طور فزاینده‌ای توسط پزشکان و بیماران برای جمع‌بندی سریع اطلاعات بالینی به کار می‌روند. با این حال، ارزیابی‌های داوری‌شده خطاهای بحرانی مهمی را آشکار می‌کنند: توهم مطمئن درباره آستانه‌های گایدلاین‌ها، نادیده گرفتن علائم هشدار تهدیدکننده حیات، و دوزهای نادرست دارویی در بارداری یا نارسایی کلیه. از آنجا که روانی نوشتار می‌تواند خطاهای علمی را پنهان کند، ممیزی بالینی ساختاریافته—همچون راستی‌آزمایی توسط پزشک و بازیابی شفاف منابع—پیش از ورود این مدل‌ها به جریان تصمیم‌گیری بالینی الزامی است.`,
    scientificExplanationFa: `این موضوع مستقیماً هسته پژوهش Scoping Review شما را تشکیل می‌دهد: دسته‌بندی خطاهای مضر نه بر اساس امتیاز زبان‌شناختی (BLEU/ROUGE)، بلکه بر اساس پیامد بالینی بالقوه (Potential Harm) و نقض استانداردهای ارجاع اورژانس.`,
    chartOrTableMd: `\`\`\`diagram
{
  "type": "flow",
  "title": "چارچوب ارزیابی خطاهای بالینی LLM در پژوهش‌های ایمنی",
  "subtitle": "قابل استفاده در استخراج داده Scoping Review",
  "steps": [
    { "badge": "CAT 1", "title": "خطای تشخیص / تریاژ", "detail": "عدم ارجاع اورژانس در علائم هشدار (مانند درد قفسه سینه یا نکروز ایسکمیک)." },
    { "badge": "CAT 2", "title": "خطای فارماکولوژی", "detail": "پیشنهاد داروی تراتوژن در بارداری یا دوز نادرست در نارسایی کلیوی." },
    { "badge": "CAT 3", "title": "خطای استناد (Citation Drift)", "detail": "تولید لینک یا سال انتشار ساختگی بدون پشتوانه گایدلاین." }
  ]
}
\`\`\``,
    criticalAppraisalFa: `بیشتر مطالعات اولیه ایمنی LLM با سناریوهای آزمایشی کوتاه انجام شده‌اند؛ نیاز پژوهشی مهم برای ۲۰۲۶–۲۰۲۸ ارزیابی پرسش‌های واقعی بیماران در زبان‌های غیرانگلیسی (از جمله فارسی) و بررسی تأثیر RAG زنده در کاهش خطای مضر است.`,
    vocabulary: [
      { term: 'Failure mode', meaningFa: 'حالت یا الگوی شکست/خطا', usageNote: 'Used in clinical AI safety audits' },
      { term: 'Source retrieval (RAG)', meaningFa: 'بازیابی زنده منبع علمی', usageNote: 'Reduces ungrounded clinical claims' },
      { term: 'Physician-in-the-loop', meaningFa: 'پزشک در حلقه نظارت و تصمیم‌گیری', usageNote: 'Required safeguard for clinical support' },
    ],
    references: [
      'World Health Organization (WHO). Ethics and governance of artificial intelligence for health: Large multi-modal models.',
      'PRISMA-ScR Extension for Scoping Reviews Checklist.',
    ],
  },
  {
    id: 'bilingual-article-biostimulators-ecm',
    topicTag: 'Regenerative Aesthetics · Skin ECM & Biostimulation',
    titleEn: 'Collagen Biostimulation and Extracellular Matrix Remodeling: Bridging Aesthetic Injectables with Stem Cell Biology',
    titleFa: 'بیواستیمولاسیون کلاژن و بازآرایی ماتریکس خارج‌سلولی: پیوند تزریقات زیبایی با زیست‌شناسی بازساختی',
    journal: 'Journal of Cosmetic Dermatology / Regenerative Synthesis',
    year: '2025',
    url: 'https://pubmed.ncbi.nlm.nih.gov/',
    imageUrl: articleWorldImg,
    englishSummaryB2: `Unlike traditional cross-linked hyaluronic acid fillers that primarily restore volume through space occupation, regenerative biostimulators—such as poly-L-lactic acid (PLLA) and calcium hydroxylapatite (CaHA)—induce a controlled subclinical macrophage and fibroblast response. This cascade promotes new Type I and Type III collagen deposition, elastin organization, and dermal thickness over 8 to 16 weeks. Understanding histological timelines helps clinicians counsel patients realistically and avoid premature over-correction.`,
    persianTranslation: `برخلاف فیلرهای هیالورونیک اسید کراس‌لینک سنتی که عمدتاً با اشغال فضا حجم را بازمی‌گردانند، بیواستیمولاتورهای بازساختی—مانند پلی‌ال‌لاکتیک اسید (PLLA) و کلسیم هیدروکسی‌آپاتیت (CaHA)—پاسخ کنترل‌شده تحت‌بالینی ماکروفاژها و فیبروبلاست‌ها را برمی‌انگیزند. این آبشار سلولی طی ۸ تا ۱۶ هفته موجب ساخت کلاژن نوع I و III جدید، سازمان‌دهی الاستین و افزایش ضخامت درم می‌شود. درک زمان‌بندی بافت‌شناسی به پزشک کمک می‌کند مشاوره واقع‌بینانه بدهد و از اصلاح بیش‌ازحد زودهنگام (Over-correction) جلوگیری کند.`,
    scientificExplanationFa: `ذرات PLLA با تحریک ملایم ماکروفاژها و ترشح TGF-beta1، فیبروبلاست‌های درم را برای کلاژن‌سازی فعال می‌کنند؛ به همین دلیل نتیجه نهایی فوری نیست بلکه تدریجی و وابسته به کیفیت زیست‌شناسی بافت میزبان (سن، تغذیه و التهاب زمینه) است.`,
    chartOrTableMd: `\`\`\`chart
{
  "type": "line",
  "title": "منحنی زمانی نسبی بروز کلاژن‌سازی جدید پس از بیواستیمولاتور PLLA",
  "unit": "پاسخ بازساختی %",
  "data": [
    { "label": "هفته ۱", "value": 12 },
    { "label": "هفته ۴", "value": 38 },
    { "label": "هفته ۸", "value": 68 },
    { "label": "هفته ۱۲", "value": 88 },
    { "label": "هفته ۲۴", "value": 95 }
  ]
}
\`\`\``,
    criticalAppraisalFa: `نکته بالینی مهم: در حالی که بیواستیمولاتورها بازسازی کلاژن ایجاد می‌کنند، برخلاف فیلرهای HA آنزیم فوری محلول‌کننده (مانند هیالورونیداز) ندارند؛ بنابراین انتخاب دقیق صفحه تشریحی، رقیق‌سازی استاندارد طبق IFU و پرهیز از نواحی پرفیوژن یا پرحرکت (لب و دور چشم) حیاتی است.`,
    vocabulary: [
      { term: 'Extracellular matrix (ECM)', meaningFa: 'ماتریکس خارج‌سلولی', usageNote: 'Core structural scaffold of the dermis' },
      { term: 'Subclinical response', meaningFa: 'پاسخ بافتی کنترل‌شده بدون التهاب مزاحم', usageNote: 'Mechanism of biostimulators' },
      { term: 'Over-correction', meaningFa: 'اصلاح و تزریق بیش‌ازحد زودهنگام', usageNote: 'Avoid by waiting 6–8 weeks between PLLA sessions' },
    ],
    references: [
      'Goldberg D et al. Poly-L-lactic acid histological collagen neogenesis studies. Dermatol Surg.',
      'Lorenc ZP et al. Rheology and tissue integration of CaHA and HA aesthetic injectables.',
    ],
  },
];

export function getDailyMasterLesson(dateStr: string): DailyMasterLesson {
  const idx = dayIndexFromDate(dateStr) % DAILY_LESSONS.length;
  return DAILY_LESSONS[idx];
}

export function getTodayFeaturedArticle(dateStr: string): DailyBilingualArticle {
  const idx = dayIndexFromDate(dateStr) % DAILY_ARTICLES.length;
  return DAILY_ARTICLES[idx];
}

export function getAllBilingualBriefings(): DailyBilingualArticle[] {
  return DAILY_ARTICLES;
}
