import cardiologyImg from '../assets/images/lesson_cardiology_ecg_1798272482446.jpg';
import facialAnatomyImg from '../assets/images/lesson_facial_anatomy_1798272482844.jpg';
import neuralNetworkImg from '../assets/images/lesson_neural_network_1798272481683.jpg';
import reactArchImg from '../assets/images/lesson_react_architecture_1798272482666.jpg';
import researchPicoImg from '../assets/images/lesson_research_pico_1798272483665.jpg';
import { MindMapNode } from '../lib/learning';
import { newSM2 } from '../lib/sm2';
import { today } from '../lib/util';

export interface StorySlide {
  title: string;
  narration: string;
  bulletPoints: string[];
  formulaOrKey?: string;
  imageUrl?: string;
}

export interface QuestChoice {
  label: string;
  outcome: string;
  nextStep: number | 'win' | 'fail';
  xpDelta: number;
  isOptimal?: boolean;
}

export interface QuestStep {
  scene: string;
  vitalsOrData?: string;
  prompt: string;
  choices: QuestChoice[];
}

export interface DecisionQuest {
  id: string;
  system: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  steps: QuestStep[];
}

export const SUBJECT_IMAGES: Record<string, string> = {
  medicine: cardiologyImg,
  aesthetic: facialAnatomyImg,
  programming: reactArchImg,
  ai: neuralNetworkImg,
  research: researchPicoImg,
  language: researchPicoImg,
};

export interface SeedLesson {
  id: string;
  system: string;
  sub: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  durationMin: number;
  imageUrl: string;
  imageCaption: string;
  objectives: string[];
  content: string;
  keyPoints: string[];
  references: string[];
  mindMap: MindMapNode;
  slides: StorySlide[];
  done: boolean;
  created: string;
  seeded: boolean;
}

export const SEED_LESSONS: SeedLesson[] = [
  {
    id: 'seed-lesson-ecg',
    system: 'medicine',
    sub: 'cardiology',
    title: 'تفسیر سیستماتیک نوار قلب (ECG) و تشخیص سریع آریتمی‌های حیاتی',
    description: 'رویکرد ۶‌مرحله‌ای بالینی، جدول مقایسه امواج و فواصل، مایندمپ تعاملی سیستم هدایتی و کیس‌های اورژانس',
    difficulty: 'intermediate',
    durationMin: 35,
    imageUrl: cardiologyImg,
    imageCaption: 'مسیر هدایت الکتریکی قلب (SA Node ← AV Node ← His-Purkinje) هم‌راستا با امواج P-QRS-T',
    objectives: [
      'محاسبه دقیق ضربان قلب (Rate)، ریتم و محور الکتریکی (Axis) در کمتر از ۳۰ ثانیه',
      'تشخیص افتراقی بلوک‌های AV درجه ۱، ۲ (Mobitz I/II) و ۳ با جدول مقایسه‌ای',
      'شناسایی الگوی ST-Elevation بر اساس نواحی کرونری (LAD, RCA, LCx)',
    ],
    content: `## ۱. رویکرد ۶‌مرحله‌ای سیستماتیک به ECG

برای اینکه هیچ یافته خطرناکی در اورژانس از دست نرود، همیشه نوار قلب را به این ترتیب ثابت بررسی کنید:

1. **سرعت و ریتم (Rate & Rhythm):** قانون ۳۰۰ (300 / تعداد مربع بزرگ بین دو R) یا در ریتم نامنظم تعداد QRS در نوار ۶ ثانیه‌ای × ۱۰.
2. **موج P و نسبت P:QRS:** آیا پیش از هر QRS موج P مثبت در لید II وجود دارد؟
3. **فاصله PR (طبیعی: 120–200ms یا ۳ تا ۵ مربع کوچک):** طولانی‌تر از یک مربع بزرگ = بلوک AV.
4. **کمپلکس QRS (طبیعی: < 120ms):** پهن شدن نشان‌دهنده BBB، ریتم بطنی یا هایپرکالمی است.
5. **قطعه ST و موج T:** صعود ST در ۲ لید مجاور ≥ 1mm (یا معیارهای V2/V3) نیازمند ارزیابی فوری STEMI است.
6. **فاصله QT اصلاح‌شده (QTc):** اگر > 500ms شود، خطر **Torsades de Pointes** بالا می‌رود.

## ۲. جدول مقایسه‌ای امواج، فواصل و هشدارهای بالینی

| شاخص ECG | مقدار طبیعی | مدت (مربع کوچک) | معنای فیزیولوژیک | یافته پاتولوژیک کلیدی |
| :--- | :--- | :--- | :--- | :--- |
| **موج P** | < 2.5mm ارتفاع | < 3 مربع | دپولاریزاسیون دهلیزی | P پولموناله (بلند) / P میتراله (دوشاخه) |
| **فاصله PR** | 120–200 ms | 3–5 مربع | تأخیر هدایت در گره AV | کوتاه (WPW) / طولانی (بلوک AV درجه ۱) |
| **کمپلکس QRS** | < 120 ms | < 3 مربع | دپولاریزاسیون بطنی | پهن (VT، LBBB/RBBB، هایپرکالمی) |
| **قطعه ST** | ایزوالکتریک | — | فاز پلاتو بطنی | Elevation (انفارکتوس/پریکاردیت) / Depression |
| **QTc (مرد/زن)** | < 450 / < 460 ms | متغیر | کل زمان د/رپولاریزاسیون | > 500 ms ← ریسک Torsades |

## ۳. نقشه نواحی انفارکتوس (STEMI Territory Table)

| ناحیه آناتومیک | لیدهای دارای ST-Elevation | شریان کرونری محتمل | تغییر معکوس (Reciprocal) |
| :--- | :--- | :--- | :--- |
| **Inferior** | II, III, aVF | RCA (80%) یا LCx | ST-Depression در I, aVL |
| **Anterior / Septal** | V1–V4 | LAD | II, III, aVF |
| **Lateral** | I, aVL, V5–V6 | LCx یا Diagonal | III, aVF |
| **Posterior** | V7–V9 (معمولاً Depression در V1–V3) | PDA | موج R بلند در V1–V2 |`,
    keyPoints: [
      'در STEMI تحتانی (Inferior)، همیشه لید V4R را برای بررسی انفارکتوس بطن راست بگیرید و از نیترات پرهیز کنید.',
      'تفاوت Mobitz I و II: در نوع I فاصله PR به تدریج بلندتر می‌شود؛ در نوع II فاصله PR ثابت است و ناگهان موج P حذف می‌شود (خطر پیشرفت به بلوک کامل).',
      'هر تاکی‌کاردی با QRS پهن را تا خلاف آن ثابت نشده، VT در نظر بگیرید.',
    ],
    references: [
      'ESC 2023 Guidelines for Acute Coronary Syndromes',
      'AHA/ACC/HRS Guideline for Management of Ventricular Arrhythmias',
      'LITFL ECG Library — Systematic Interpretation Framework',
    ],
    mindMap: {
      id: 'ecg-root',
      label: 'تفسیر سیستماتیک ECG',
      detail: 'چارچوب سریع بالینی برای تحلیل امواج، فواصل، آریتمی‌ها و ایسکمی میوکارد در ۶ گام دقیق.',
      color: '#7f8cff',
      children: [
        {
          id: 'ecg-rate',
          label: '۱. ریتم و ضربان',
          detail: 'تعیین منظم بودن فاصله R-R و محاسبه سرعت ضربان دهلیزی و بطنی.',
          color: '#59d6f2',
          children: [
            { id: 'ecg-300', label: 'قانون ۳۰۰', detail: '300 تقسیم بر تعداد مربع‌های بزرگ بین دو موج R متوالی (فقط در ریتم منظم).', pearl: '300, 150, 100, 75, 60, 50' },
            { id: 'ecg-6s', label: 'نوار ۶ ثانیه‌ای', detail: 'تعداد QRS در ۳۰ مربع بزرگ ضرب در ۱۰ برای ریتم‌های نامنظم مثل AFib.' },
          ],
        },
        {
          id: 'ecg-pr',
          label: '۲. بلوک‌های AV',
          detail: 'بررسی فاصله PR بین ۱۲۰ تا ۲۰۰ میلی‌ثانیه و ارتباط P با QRS.',
          color: '#e7a8db',
          children: [
            { id: 'ecg-m1', label: 'Mobitz I (Wenckebach)', detail: 'طولانی شدن تدریجی PR تا حذف یک QRS؛ معمولاً خوش‌خیم و بالای گره AV.' },
            { id: 'ecg-m2', label: 'Mobitz II', detail: 'فاصله PR ثابت با حذف ناگهانی QRS؛ خطرناک و نیازمند پیس‌میکر.', pearl: 'PR ثابت = خطر بالا' },
          ],
        },
        {
          id: 'ecg-qrs',
          label: '۳. عرض QRS',
          detail: 'کمتر از ۱۲۰ms یعنی هدایت طبیعی از His-Purkinje؛ پهن‌تر از ۳ مربع کوچک غیرطبیعی است.',
          color: '#e0c080',
          children: [
            { id: 'ecg-vt', label: 'تاکی‌کاردی QRS پهن', detail: 'VT تا خلاف آن ثابت شود؛ به‌دنبال AV dissociation و Capture beat بگردید.' },
            { id: 'ecg-k', label: 'هایپرکالمی', detail: 'موج T نوک‌تیز، صاف شدن P، پهن شدن QRS و الگوی Sine wave.' },
          ],
        },
        {
          id: 'ecg-st',
          label: '۴. ایسکمی و ST',
          detail: 'شناسایی الگوی صعود ST بر اساس مجاورت لیدها و تغییرات معکوس (Reciprocal).',
          color: '#b58cff',
          children: [
            { id: 'ecg-inf', label: 'Inferior (II, III, aVF)', detail: 'معمولاً انسداد RCA؛ بررسی V4R برای درگیری بطن راست الزامی است.', pearl: 'III > II ← انسداد RCA' },
            { id: 'ecg-ant', label: 'Anterior (V1–V4)', detail: 'انسداد LAD؛ بالاترین ریسک شوک کاردیوژنیک و نارسایی قلبی.' },
          ],
        },
      ],
    },
    slides: [
      {
        title: 'صحنه ۱: گره SA فرمانده ارکستر قلب',
        narration: 'هر ضربان قلب از گره سینوسی در دهلیز راست آغاز می‌شود. موج دپولاریزاسیون به صورت موج P در نوار قلب ثبت شده و پیام را به گره AV می‌رساند.',
        bulletPoints: ['منشأ طبیعی ریتم: SA Node (60–100 bpm)', 'موج P مثبت در لید II و منفی در aVR', 'نسبت ۱:۱ میان P و QRS نشانه ریتم سینوسی است'],
        formulaOrKey: 'HR = 300 ÷ Large Boxes',
        imageUrl: cardiologyImg,
      },
      {
        title: 'صحنه ۲: مکث استراتژیک در گره AV',
        narration: 'گره AV عمداً پیام را بین ۱۲۰ تا ۲۰۰ میلی‌ثانیه نگه می‌دارد تا دهلیزها فرصت تخلیه خون به بطن‌ها را داشته باشند. هر اختلال در این مکث، بلوک AV ایجاد می‌کند.',
        bulletPoints: ['PR طبیعی: ۳ تا ۵ مربع کوچک', 'PR کوتاه (<120ms): پیش‌تحریکی مثل سندرم WPW', 'PR ثابت با افت QRS: Mobitz II نیازمند اقدام فوری'],
        formulaOrKey: 'PR Normal: 120–200 ms',
      },
      {
        title: 'صحنه ۳: شلیک سریع بطنی و نقشه ایسکمی',
        narration: 'پس از عبور از دسته هیس و الیاف پورکنژ، بطن‌ها هم‌زمان منقبض می‌شوند و کمپلکس باریک QRS شکل می‌گیرد. بلافاصله بعد از آن قطعه ST وضعیت اکسیژن‌رسانی عضله قلب را فاش می‌کند.',
        bulletPoints: ['QRS باریک: < 120 ms', 'صعود ST در ۲ لید مجاور: مشکوک به STEMI', 'تغییرات Reciprocal قطعیت تشخیص را بالا می‌برند'],
        formulaOrKey: 'II, III, aVF → Inferior (RCA)',
      },
      {
        title: 'صحنه ۴: چک‌لیست ۳۰ ثانیه‌ای اورژانس',
        narration: 'قبل از هر تصمیمی ۶ شاخص را مرور کن: Rate، Rhythm، P، PR، QRS، و ST/QTc. این نظم ذهنی جان بیماران را نجات می‌دهد.',
        bulletPoints: ['QTc > 500ms: خطر آریتمی Torsades', 'در Inferior MI از نیترات بدون بررسی RV پرهیز کنید', 'در شک بالینی، ECG سریال هر ۱۵ دقیقه بگیرید'],
        formulaOrKey: '6-Step Rapid Audit',
      },
    ],
    done: false,
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-lesson-facial-anatomy',
    system: 'aesthetic',
    sub: 'anatomy',
    title: 'آناتومی لایه‌ای صورت، نواحی پرخطر عروقی و مدیریت انسداد عروقی (Vascular Occlusion)',
    description: 'ساختار ۵ لایه صورت، جدول عمق و عروق پرخطر در تزریق فیلر، مایندمپ نقاط ایمن و پروتکل نجات اورژانسی',
    difficulty: 'advanced',
    durationMin: 40,
    imageUrl: facialAnatomyImg,
    imageCaption: 'مسیر شریان‌های کلیدی صورت (Facial, Angular, Supratrochlear) در نسبت با عضلات و صفحات تزریق',
    objectives: [
      'درک دقیق ۵ لایه آناتومیک صورت (پوست، چربی سطحی، SMAS، فضای عمقی، پریوست)',
      'تطبیق هر ناحیه تزریق با شریان اصلی پرخطر و عمق ایمن‌تر',
      'اجرای بدون خطای پروتکل اورژانسی تزریق هیالورونیداز در انسداد عروقی',
    ],
    content: `## ۱. معماری ۵‌لایه صورت (Rule of Five)

قاعده طلایی تزریق ایمن درک این است که **در کدام صفحه (Plane) کار می‌کنید**:
- **لایه ۱:** پوست (Dermis / Epidermis)
- **لایه ۲:** بافت چربی سطحی (Subcutaneous Fat)
- **لایه ۳:** سیستم آپونوروتیک عضلانی سطحی (SMAS) و عضلات میمیک
- **لایه ۴:** فضاهای چربی عمقی و لیگامان‌های نگهدارنده (Retaining Spaces)
- **لایه ۵:** پریوست و استخوان (Periosteum)

## ۲. جدول ایمنی و نواحی پرخطر عروقی (High-Risk Danger Zones)

| ناحیه آناتومیک | شریان اصلی پرخطر | لایه/عمق حساس | عارضه احتمالی | اصل ایمنی کلیدی |
| :--- | :--- | :--- | :--- | :--- |
| **Glabella (خط اخم)** | Supratrochlear & Supraorbital | ساب‌کوتانیوس/سطحی | کوری / نکروز پیشانی | دوز بسیار کم، تزریق بسیار سطحی یا پرهیز |
| **Nose (بینی)** | Dorsal Nasal & Lateral Nasal | ساب‌درمال / SMAS | ایسکمی نوک بینی / نابینایی | تزریق دقیق روی خط وسط و پریوست |
| **Nasolabial Fold** | Facial / Angular Artery | ساب‌درمال تا عمقی | نکروز پره بینی (Ala) | کانولا در سطح، یا بولوس عمقی روی استخوان در Pyriform |
| **Temple (شقیقه)** | Superficial Temporal (STA) | فاسیای سطحی گیجگاهی | هماتوم / ایسکمی | تزریق عمقی تا روی استخوان (One up, One over) |
| **Lips (لب)** | Superior & Inferior Labial | عمق عضله Orbicularis | کبودی / ایسکمی لب | معمولاً عمق سطحی‌تر (ساب‌موکوزال) نسبت به شریان |

## ۳. پروتکل اورژانسی انسداد عروقی (Vascular Occlusion)

1. **توقف فوری تزریق** به محض سفید شدن پوست (Blanching)، درد شدید نامتناسب یا الگوی شبکه‌ای بنفش (Livedo Reticularis).
2. **آزمایش Capillary Refill Time (CRT):** در صورت تأخیر بیش از ۳ ثانیه ← انسداد فعال.
3. **تزریق High-Dose Hyaluronidase:** به صورت پالسی (Pulse Dosing) هر ۶۰ دقیقه تا بازگشت پرفیوژن کامل پوستی؛ همراه با ماساژ ملایم و کمپرس گرم.
4. **ارجاع اورژانسی چشم‌پزشکی** در هرگونه تغییر بینایی (نقص میدان دید، درد پشت چشم یا پتوز).`,
    keyPoints: [
      'آسپیراسیون منفی هرگز ایمنی ۱۰۰٪ ایجاد نمی‌کند؛ حرکت پیوسته (Linear Threading) و فشار کم کلید اصلی پیشگیری است.',
      'بیشترین شانس بازگشت بافت در انسداد عروقی وابسته به تشخیص زودهنگام و دوز کافی هیالورونیداز در ساعات نخست است.',
      'الگوی Livedo Reticularis می‌تواند با چند ساعت تأخیر ظاهر شود؛ همیشه آموزش علائم هشدار به بیمار را مستند کنید.',
    ],
    references: [
      'ACE Group World — Management of Vascular Occlusion Guidelines',
      'De Maio M. MD Codes™: A Methodological Approach to Facial Aesthetic Treatment',
      'Cotofana S. et al. Layered Facial Anatomy for Safe Injectable Procedures',
    ],
    mindMap: {
      id: 'fac-root',
      label: 'آناتومی ایمن صورت',
      detail: 'شناخت دقیق لایه‌های ۵گانه، عروق پرخطر و پاسخ سریع به عوارض تزریق فیلر.',
      color: '#e7a8db',
      children: [
        {
          id: 'fac-layers',
          label: '۵ لایه صورت',
          detail: 'از پوست تا پریوست؛ هر ناحیه صفحه ایمن اختصاصی دارد.',
          color: '#f0a8e0',
          children: [
            { id: 'fac-l1', label: 'درم و ساب‌درم', detail: 'مناسب برای اسکین بوستر و خطوط بسیار ظریف سطحی.' },
            { id: 'fac-l5', label: 'روی پریوست', detail: 'مناسب برای بولوس‌های ساختاری گونه، چانه و شقیقه با ایمنی بیشتر در نواحی انتخابی.' },
          ],
        },
        {
          id: 'fac-danger',
          label: 'نواحی قرمز عروقی',
          detail: 'ارتباط آناستوموتیک بین شریان کاروتید خارجی و شریان افتالمیک.',
          color: '#ff9db1',
          children: [
            { id: 'fac-glab', label: 'Glabella & Nose', detail: 'بالاترین خطر عارضه بینایی به دلیل آناستوموز مستقیم با شریان افتالمیک.', pearl: 'بالاترین ریسک نابینایی' },
            { id: 'fac-nlf', label: 'Nasolabial (Pyriform)', detail: 'عبور Facial/Angular artery در نزدیکی پره بینی.' },
          ],
        },
        {
          id: 'fac-vo',
          label: 'مدیریت Vascular Occlusion',
          detail: 'پروتکل پالسی هیالورونیداز برای بازگرداندن جریان خون.',
          color: '#7f8cff',
          children: [
            { id: 'fac-sign', label: 'علائم تشخیص', detail: 'Blanching، Livedo Reticularis، درد نامتناسب و CRT > 3 ثانیه.' },
            { id: 'fac-hyal', label: 'Pulse Hyaluronidase', detail: 'تزریق دوز بالای هیالورونیداز در کل ناحیه ایسکمیک و ارزیابی مجدد هر ۶۰ دقیقه.' },
          ],
        },
      ],
    },
    slides: [
      {
        title: 'صحنه ۱: پنج طبقه صورت را ببین',
        narration: 'صورت یک سطح صاف نیست؛ یک ساختمان پنج‌طبقه است. قبل از لمس سرنگ، دقیقاً مشخص کن نوک سوزن یا کانولا در کدام طبقه قرار دارد.',
        bulletPoints: ['۱: پوست | ۲: چربی سطحی | ۳: SMAS', '۴: فضای عمقی | ۵: استخوان و پریوست', 'شریان‌های اصلی معمولاً در لایه‌های ۲ و ۳ حرکت می‌کنند'],
        formulaOrKey: '5-Layer Safety Map',
        imageUrl: facialAnatomyImg,
      },
      {
        title: 'صحنه ۲: مثلث پرخطر عروقی',
        narration: 'گلابل، بینی و شیار نازولبیال به دلیل اتصال شریان‌های سطحی به شریان مرکزی شبکیه (Ophthalmic)، حساس‌ترین مناطق تزریق هستند.',
        bulletPoints: ['تزریق با حداقل فشار پیستون', 'استفاده از دوزهای بسیار کوچک (Micro-bolus)', 'مراقب آناتومی‌های غیراستاندارد در بیماران جراحی‌شده باشید'],
        formulaOrKey: 'Low Pressure + Slow Speed',
      },
      {
        title: 'صحنه ۳: لحظه طلایی تشخیص انسداد',
        narration: 'اگر پوست سفید شد، طرح شبکه‌ای بنفش پیدا کرد یا بیمار درد شدید حس کرد، زمان مهم‌ترین داروی توست: تزریق را متوقف کن و CRT را بسنج.',
        bulletPoints: ['CRT > 3s نشانه کاهش جدی خون‌رسانی است', 'هیالورونیداز را با پروتکل پالسی هر ساعت تکرار کن', 'بیمار را تا بازگشت کامل رنگ پوست ترک نکن'],
        formulaOrKey: 'CRT > 3s → Act Immediately',
      },
    ],
    done: false,
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-lesson-react',
    system: 'programming',
    sub: 'react',
    title: 'معماری مدرن React و TypeScript: جریان داده، رندر بهینه و الگوهای State',
    description: 'درک چرخه رندر، جدول مقایسه Hooks، مایندمپ مدیریت وضعیت و بهینه‌سازی بدون پیچیدگی اضافی',
    difficulty: 'intermediate',
    durationMin: 30,
    imageUrl: reactArchImg,
    imageCaption: 'معماری کامپوننت‌محور و جریان داده یک‌طرفه (Unidirectional Data Flow) در React',
    objectives: [
      'درک دقیق اینکه چه عواملی باعث Re-render شدن یک کامپوننت می‌شوند',
      'انتخاب صحیح بین useState، useReducer، useMemo و Context در پروژه‌های واقعی',
      'طراحی Props و State با تایپ‌های امن TypeScript',
    ],
    content: `## ۱. فرمول بنیادین React

در React، رابط کاربری یک تابع خالص از وضعیت (State) است:

\`\`\`tsx
UI = f(state, props)
\`\`\`

هر بار \`state\` یا \`props\` تغییر کند، React تابع کامپوننت را دوباره اجرا می‌کند (Render)، خروجی جدید را با Virtual DOM قبلی مقایسه می‌کند (Reconciliation)، و فقط حداقل تغییرات را به DOM واقعی اعمال می‌کند.

## ۲. جدول مقایسه Hooks کلیدی و کاربرد صحیح آن‌ها

| Hook | کاربرد اصلی | چه زمانی استفاده کنیم؟ | اشتباه رایج |
| :--- | :--- | :--- | :--- |
| **useState** | وضعیت محلی ساده | فرم‌ها، مودال‌ها، تب فعال | ذخیره مقادیر مشتق‌شده (Derived State) |
| **useReducer** | ماشین وضعیت پیچیده | چندین فیلد وابسته به هم، undo/redo | استفاده برای یک boolean ساده |
| **useEffect** | همگام‌سازی با دنیای بیرون | fetch، event listeners، تایمرها | محاسبه داده که در Render انجام می‌شود |
| **useMemo** | کش کردن محاسبات سنگین | فیلتر یا مرتب‌سازی لیست‌های بزرگ | استفاده روی هر عبارت سبک |
| **useRef** | ارجاع پایدار بدون Re-render | DOM node، شناسه interval، WebGL ref | جایگزین State برای نمایش در UI |

## ۳. الگوی کلین TypeScript

\`\`\`tsx
interface LessonCardProps {
  title: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  onOpen: (id: string) => void;
}
\`\`\``,
    keyPoints: [
      'هرگز داده قابل محاسبه از State موجود را در یک State جدا ذخیره نکنید؛ مستقیم محاسبه کنید.',
      'useEffect فقط برای Synchronize کردن با سیستم‌های بیرونی است، نه زنجیره‌ای از setStateها.',
      'کلید (key) در لیست‌ها باید یک شناسه پایدار باشد، نه index آرایه هنگام جابه‌جایی یا حذف آیتم‌ها.',
    ],
    references: [
      'React Official Docs — You Might Not Need an Effect',
      'TypeScript Handbook — Narrowing and Discriminated Unions',
    ],
    mindMap: {
      id: 'react-root',
      label: 'معماری React & TS',
      detail: 'اصول رندرینگ قابل پیش‌بینی، کامپوننت‌سازی تمیز و کنترل جریان داده.',
      color: '#59d6f2',
      children: [
        {
          id: 'react-render',
          label: 'چرخه Render',
          detail: 'تغییر State یا Props باعث اجرا شدن مجدد کامپوننت و Commit تغییرات می‌شود.',
          color: '#8ff0ff',
          children: [
            { id: 'react-reconcile', label: 'Reconciliation', detail: 'مقایسه درخت جدید با قبلی و استفاده از key برای شناسایی المان‌ها.' },
            { id: 'react-pure', label: 'خلوص رندر', detail: 'در طول رندر نباید side-effect ایجاد شود.' },
          ],
        },
        {
          id: 'react-hooks',
          label: 'مدیریت State & Effects',
          detail: 'انتخاب Hook مناسب از باگ‌های همزمانی جلوگیری می‌کند.',
          color: '#7f8cff',
          children: [
            { id: 'react-state', label: 'useState / useReducer', detail: 'منبع حقیقت واحد (Single Source of Truth) بسازید.' },
            { id: 'react-effect', label: 'useEffect Cleanup', detail: 'همیشه تایمرها و listenerها را در return پاکسازی کنید.' },
          ],
        },
        {
          id: 'react-ts',
          label: 'ایمنی TypeScript',
          detail: 'تایپ‌های دقیق خطاها را قبل از اجرا در مرورگر می‌گیرند.',
          color: '#e7a8db',
          children: [
            { id: 'react-union', label: 'Discriminated Unions', detail: 'مدل‌سازی دقیق حالت‌های loading / error / success.' },
          ],
        },
      ],
    },
    slides: [
      {
        title: 'صحنه ۱: UI تابعی از State است',
        narration: 'در React دیگر با DOM مستقیماً دست‌وپنجه نرم نمی‌کنی؛ فقط وضعیت را تغییر می‌دهی و React خودش تصویر نهایی را با کمترین هزینه می‌سازد.',
        bulletPoints: ['Single Source of Truth', 'جریان داده از بالا به پایین (Props)', 'رویدادها از پایین به بالا (Callbacks)'],
        formulaOrKey: 'UI = f(state)',
        imageUrl: reactArchImg,
      },
      {
        title: 'صحنه ۲: کی از useEffect استفاده کنیم؟',
        narration: 'هر وقت چیزی بیرون از React وجود دارد — مثل API، localStorage، یا تایمر — جای آن در useEffect است. اگر فقط محاسبه ساده است، مستقیم در بدنه کامپوننت بنویس.',
        bulletPoints: ['مشتقات داده ← مستقیم محاسبه کن', 'فراخوانی سرور ← داخل Effect با AbortController', 'همیشه Cleanup function بنویس'],
        formulaOrKey: 'Sync, not compute!',
      },
    ],
    done: false,
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-lesson-nn',
    system: 'ai',
    sub: 'nn',
    title: 'شبکه‌های عصبی عمیق و Backpropagation: از پرسترون تا Transformer',
    description: 'ساختار لایه‌ها، جدول توابع فعال‌سازی، مایندمپ آموزش مدل و فرمول گرادیان کاهشی',
    difficulty: 'intermediate',
    durationMin: 35,
    imageUrl: neuralNetworkImg,
    imageCaption: 'جریان انتشار به جلو (Forward Pass) و بازگشت خطا در لایه‌های شبکه عصبی عمیق',
    objectives: [
      'درک شهودی Forward Pass، Loss Function و Backpropagation',
      'انتخاب تابع فعال‌سازی و Loss مناسب بر اساس نوع مسئله',
      'تشخیص و رفع Overfitting و Vanishing Gradient',
    ],
    content: `## ۱. چرخه آموزش یک شبکه عصبی

هر گام آموزش شامل ۴ مرحله تکرارشونده است:
1. **Forward Pass:** محاسبه خروجی پیش‌بینی‌شده \`ŷ = f(Wx + b)\`
2. **Loss Computation:** اندازه‌گیری فاصله پیش‌بینی با پاسخ واقعی \`L(ŷ, y)\`
3. **Backpropagation:** محاسبه گرادیان خطا نسبت به هر وزن با قاعده زنجیره‌ای (Chain Rule)
4. **Weight Update:** حرکت خلاف جهت گرادیان: \`w ← w - η · ∂L/∂w\`

## ۲. جدول مقایسه توابع فعال‌سازی (Activation Functions)

| تابع | فرمول / بازه خروجی | مزیت اصلی | چالش یا محدودیت | کاربرد متداول |
| :--- | :--- | :--- | :--- | :--- |
| **ReLU** | \`max(0, x)\` ← \`[0, ∞)\` | سریع، کاهش Vanishing Gradient | Dying ReLU برای x < 0 | لایه‌های پنهان CNN و MLP |
| **GELU** | هموار و احتمالاتی | عملکرد عالی در مدل‌های زبانی | کمی محاسبات سنگین‌تر | Transformers / LLM |
| **Sigmoid** | \`(0, 1)\` | تفسیر مستقیم به‌عنوان احتمال | اشباع و گرادیان صفر در دو سر | طبقه‌بندی دودویی (خروجی) |
| **Softmax** | جمع احتمالات = 1 | توزیع احتمال چندکلاسه | حساس به مقادیر بسیار بزرگ | لایه خروجی چندکلاسه |

## ۳. تشخیص Overfitting و روش‌های کنترل

اگر **Training Loss** کاهش یابد ولی **Validation Loss** صعودی شود، مدل دچار بیش‌برازش شده است. راهکارها: **Dropout**، **Weight Decay (L2)**، افزایش تنوع داده (**Data Augmentation**)، و **Early Stopping**.`,
    keyPoints: [
      'بدون تابع فعال‌سازی غیرخطی، حتی ۱۰۰ لایه شبکه عصبی معادل یک رگرسیون خطی ساده است.',
      'یادگیری با AdamW معمولاً سریع‌تر از SGD همگرا می‌شود؛ Learning Rate Scheduler کلید دقت بالا است.',
      'در داده پزشکی (Imbalanced Data)، فقط به Accuracy اعتماد نکنید؛ AUROC، F1 و Sensitivity را ببینید.',
    ],
    references: [
      'Goodfellow, Bengio, Courville — Deep Learning',
      'Vaswani et al. Attention Is All You Need',
    ],
    mindMap: {
      id: 'nn-root',
      label: 'شبکه‌های عصبی عمیق',
      detail: 'هسته یادگیری عمیق شامل لایه‌ها، خطا، بهینه‌سازی و تعمیم‌پذیری.',
      color: '#b58cff',
      children: [
        {
          id: 'nn-train',
          label: 'حلقه آموزش',
          detail: '۴ گام تکراری برای تنظیم خودکار وزن‌ها.',
          color: '#7f8cff',
          children: [
            { id: 'nn-fwd', label: 'Forward Pass', detail: 'ضرب ماتریسی ورودی در وزن‌ها + بایاس + تابع غیرخطی.' },
            { id: 'nn-bp', label: 'Backpropagation', detail: 'استفاده از Chain Rule برای پخش خطا به لایه‌های قبلی.', pearl: 'w ← w - η∇L' },
          ],
        },
        {
          id: 'nn-act',
          label: 'توابع فعال‌سازی',
          detail: 'ایجاد غیرخطی‌بودن برای یادگیری الگوهای پیچیده.',
          color: '#e7a8db',
          children: [
            { id: 'nn-relu', label: 'ReLU / GELU', detail: 'انتخاب استاندارد لایه‌های پنهان.' },
            { id: 'nn-sm', label: 'Softmax', detail: 'تبدیل Logits به احتمالات جمع‌بسته به ۱.' },
          ],
        },
        {
          id: 'nn-reg',
          label: 'کنترل Overfitting',
          detail: 'تضمین عملکرد خوب روی داده دیده‌نشده.',
          color: '#e0c080',
          children: [
            { id: 'nn-drop', label: 'Dropout & L2', detail: 'جلوگیری از وابستگی افراطی به یک نورون خاص.' },
            { id: 'nn-early', label: 'Early Stopping', detail: 'توقف آموزش به محض افت عملکرد Validation.' },
          ],
        },
      ],
    },
    slides: [
      {
        title: 'صحنه ۱: نورون مصنوعی چگونه تصمیم می‌گیرد؟',
        narration: 'هر نورون مجموع وزن‌دار ورودی‌ها را حساب می‌کند و بعد از یک فیلتر غیرخطی تصمیم می‌گیرد چقدر سیگنال را به لایه بعد عبور دهد.',
        bulletPoints: ['ورودی × وزن + بایاس', 'عبور از تابع فعال‌سازی (ReLU/GELU)', 'بدون غیرخطی‌بودن، عمق شبکه بی‌معنی است'],
        formulaOrKey: 'y = σ(W·x + b)',
        imageUrl: neuralNetworkImg,
      },
      {
        title: 'صحنه ۲: هنر یادگیری از اشتباه (Backprop)',
        narration: 'مدل ابتدا حدس می‌زند، سپس خطای خود را می‌سنجد و با قاعده زنجیره‌ای سهم هر وزن را در آن اشتباه پیدا کرده و اصلاحش می‌کند.',
        bulletPoints: ['تابع خطا: Cross-Entropy / MSE', 'نرخ یادگیری (η) اندازه گام اصلاح است', 'توزیع نامتعادل داده ← بررسی F1 و Recall'],
        formulaOrKey: 'θ ← θ - η · ∇L(θ)',
      },
    ],
    done: false,
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-lesson-pico',
    system: 'research',
    sub: 'pico',
    title: 'طراحی سؤال پژوهشی استاندارد با چارچوب PICO و انتخاب نوع مطالعه',
    description: 'فرموله‌سازی دقیق سؤال بالینی، جدول انتخاب Study Design بر اساس نوع سؤال و استراتژی جستجوی PubMed',
    difficulty: 'beginner',
    durationMin: 25,
    imageUrl: researchPicoImg,
    imageCaption: 'ساختاردهی دقیق شواهد علمی از تعریف PICO تا استخراج داده و تحلیل متون',
    objectives: [
      'تبدیل یک ابهام بالینی به سؤال جستجوپذیر PICO در کمتر از ۵ دقیقه',
      'انتخاب بهترین طرح مطالعه (RCT, Cohort, Case-Control, Systematic Review)',
      'ساخت رشته جستجوی Boolean با MeSH Terms در PubMed',
    ],
    content: `## ۱. چهار ستون PICO

| مؤلفه | توضیح دقیق | مثال بالینی | کلیدواژه Boolean |
| :--- | :--- | :--- | :--- |
| **P — Population** | جمعیت یا بیماری هدف | بزرگسالان مبتلا به میگرن مزمن | \`"Chronic Migraine"[MeSH]\` |
| **I — Intervention** | مداخله یا مواجهه اصلی | تزریق توکسین بوتولینوم A | \`AND "Botulinum Toxins, Type A"\` |
| **C — Comparison** | گروه مقایسه یا درمان استاندارد | پلاسبو یا توپیرامات خوراکی | \`AND ("Placebo" OR "Topiramate")\` |
| **O — Outcome** | پیامد قابل اندازه‌گیری | کاهش تعداد روزهای سردرد در ماه | \`AND "headache days"\` |

## ۲. جدول انتخاب بهترین نوع مطالعه (Study Design)

| نوع سؤال پژوهشی | بهترین طرح مطالعه | دلیل علمی |
| :--- | :--- | :--- |
| **درمان (Therapy)** | RCT یا Systematic Review of RCTs | حداقل سوگیری و کنترل مخدوش‌گرها |
| **تشخیص (Diagnosis)** | Cross-Sectional (مقایسه با Gold Standard) | محاسبه حساسیت، ویژگی و Likelihood Ratio |
| **پیش‌آگهی (Prognosis)** | Cohort Study | پیگیری طولی پیامد در طول زمان |
| **اتیولوژی / آسیب (Harm)** | Cohort یا Case-Control | اخلاقاً نمی‌توان مواجهه مضر را در RCT تحمیل کرد |`,
    keyPoints: [
      'از عملگر OR برای مترادف‌های یک مفهوم و از AND برای اتصال ستون‌های PICO استفاده کنید.',
      'همیشه DOI و PMID منابع پیشنهادی AI را به صورت دستی در PubMed یا Crossref راستی‌آزمایی کنید.',
    ],
    references: [
      'Cochrane Handbook for Systematic Reviews of Interventions',
      'Oxford Centre for Evidence-Based Medicine (OCEBM) Levels of Evidence',
    ],
    mindMap: {
      id: 'pico-root',
      label: 'سؤال پژوهشی PICO',
      detail: 'مسیر تبدیل ایده خام به پروتکل استاندارد جستجو و مقاله علمی.',
      color: '#e0c080',
      children: [
        { id: 'pico-p', label: 'P: جمعیت هدف', detail: 'سن، جنس، شدت بیماری و معیارهای ورود/خروج.' },
        { id: 'pico-i', label: 'I: مداخله / مواجهه', detail: 'دارو، روش درمانی، یا تست تشخیصی جدید.' },
        { id: 'pico-c', label: 'C: گروه مقایسه', detail: 'پلاسبو، درمان خط اول استاندارد، یا عدم مداخله.' },
        { id: 'pico-o', label: 'O: پیامد اصلی', detail: 'باید عینی، قابل اندازه‌گیری و دارای بازه زمانی مشخص باشد.' },
      ],
    },
    slides: [
      {
        title: 'صحنه ۱: سؤال خوب = نیمی از مقاله',
        narration: 'یک جستجوی مبهم هزاران مقاله نامرتبط می‌آورد. چارچوب PICO دقیقاً مشخص می‌کند چه کسی، چه مداخله‌ای، در برابر چه جایگزینی و با چه پیامدی بررسی می‌شود.',
        bulletPoints: ['P: Population', 'I: Intervention | C: Comparison', 'O: Outcome قابل سنجش'],
        formulaOrKey: '(P) AND (I) AND (C) AND (O)',
        imageUrl: researchPicoImg,
      },
    ],
    done: false,
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-lesson-oet',
    system: 'language',
    sub: 'oet',
    title: 'ارتباط بالینی در OET Medicine: همدلی، شفاف‌سازی و ساختار نامه ارجاع',
    description: 'عبارات طلایی صحبت با بیمار، جدول مقایسه ساختار Clinical Letter و تکنیک‌های نمره A/B',
    difficulty: 'intermediate',
    durationMin: 25,
    imageUrl: researchPicoImg,
    imageCaption: 'چارچوب ارتباط بالینی حرفه‌ای در آزمون‌های OET و مصاحبه‌های پزشکی بین‌المللی',
    objectives: [
      'بکارگیری عبارات همدلانه (Empathic Phrases) بدون زبان ماشینی',
      'تنظیم پاراگراف‌بندی دقیق نامه ارجاع OET در ۵ گام',
      'تبدیل اصطلاحات تخصصی پزشکی به زبان ساده قابل فهم برای بیمار',
    ],
    content: `## ۱. تبدیل اصطلاحات پزشکی به زبان ساده بیمار (Plain Language)

| اصطلاح تخصصی (Jargon) | معادل شفاف برای بیمار (Patient-Friendly) |
| :--- | :--- |
| **Dyspnoea** | shortness of breath / difficulty breathing |
| **Hypertension** | high blood pressure |
| **Analgesic** | pain relief / painkiller |
| **Benign** | harmless / not cancerous |
| **Myocardial infarction** | heart attack |

## ۲. ساختار طلایی نامه ارجاع OET (180–200 کلمه)

1. **Purpose Paragraph:** چرا و چه کسی را ارجاع می‌دهید؟
2. **Main Clinical History:** فقط اطلاعات مرتبط با مشکل فعلی را انتخاب کنید (همه یادداشت‌ها را کپی نکنید!).
3. **Examination & Investigations:** یافته‌های کلیدی و نتایج مهم آزمایشگاهی.
4. **Management Given:** داروهایی که شروع شده و پاسخ بیمار.
5. **Action Required:** دقیقاً از همکار مقصد چه درخواستی دارید؟`,
    keyPoints: [
      'در OET Speaking همیشه ابتدا احساس و نگرانی بیمار را به رسمیت بشناسید (ICE: Ideas, Concerns, Expectations).',
      'در OET Writing انتخاب اطلاعات مرتبط (Relevance) بسیار مهم‌تر از نوشتن همه جزئیات پرونده است.',
    ],
    references: [
      'OET Official Preparation Guide — Medicine',
      'Calgary-Cambridge Guide to the Medical Interview',
    ],
    mindMap: {
      id: 'oet-root',
      label: 'موفقیت در OET Medicine',
      detail: 'ترکیب تسلط زبانی با مهارت ارتباط بالینی واقعی و همدلانه.',
      color: '#8fb4ff',
      children: [
        { id: 'oet-sp', label: 'Speaking (Role-play)', detail: 'جمع‌آوری شرح‌حال با ICE، توضیح ساده و چک کردن درک بیمار.' },
        { id: 'oet-wr', label: 'Writing (Referral Letter)', detail: 'انتخاب فقط اطلاعات مرتبط با گیرنده نامه و لحن حرفه‌ای.' },
        { id: 'oet-vocab', label: 'Plain Language', detail: 'پرهیز از Jargon سنگین هنگام توضیح تشخیص برای بیمار.' },
      ],
    },
    slides: [
      {
        title: 'صحنه ۱: اول همدلی، بعد اطلاعات',
        narration: 'در OET بیمار فقط یک پرونده نیست. وقتی می‌پرسید چه نگرانی خاصی در ذهن دارد، هم نمره بالینی می‌گیرید و هم اعتماد او را جلب می‌کنید.',
        bulletPoints: ['Ideas: خودش چه حدسی می‌زند؟', 'Concerns: از چه چیزی نگران است؟', 'Expectations: انتظار چه کمکی دارد؟'],
        formulaOrKey: 'ICE Framework',
      },
    ],
    done: false,
    created: today(),
    seeded: true,
  },
];

export const SEED_QUESTIONS = [
  {
    id: 'seed-q-1',
    system: 'medicine',
    sub: 'cardiology',
    kind: 'mcq',
    difficulty: 'intermediate',
    question: 'بیمار ۶۲ ساله با درد قفسه سینه فشاری و ST-Elevation در لیدهای II, III, aVF و افت ST در I, aVL مراجعه کرده است. اقدام حیاتی بعدی پیش از تجویز نیترات چیست؟',
    options: [
      'شروع فوری دوز بالای نیتروگلیسیرین وریدی',
      'گرفتن لیدهای سمت راست (V4R) برای بررسی انفارکتوس بطن راست',
      'تجویز وراپامیل برای کاهش ضربان قلب',
      'انتظار ۲ ساعته برای نتیجه تروپونین دوم',
    ],
    answer: 1,
    explanation: 'در STEMI تحتانی (انسداد احتمالی RCA) همیشه باید لید V4R بررسی شود. در صورت درگیری بطن راست، نیترات باعث افت شدید پیش‌بار (Preload) و شوک می‌شود.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-2',
    system: 'medicine',
    sub: 'cardiology',
    kind: 'ordering',
    difficulty: 'intermediate',
    question: 'مراحل تفسیر سیستماتیک نوار قلب (ECG) را به ترتیب صحیح بچینید:',
    steps: [
      'محاسبه سرعت و منظم بودن ریتم (Rate & Rhythm)',
      'بررسی موج P و نسبت آن با کمپلکس QRS',
      'اندازه‌گیری فاصله PR (۱۲۰ تا ۲۰۰ میلی‌ثانیه)',
      'بررسی عرض کمپلکس QRS (< ۱۲۰ میلی‌ثانیه)',
      'ارزیابی قطعه ST، موج T و فاصله QTc',
    ],
    explanation: 'داشتن نظم ثابت در بررسی ECG مانع از غفلت از بلوک‌های هدایتی یا طولانی بودن QT هنگام تمرکز صرف روی قطعه ST می‌شود.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-3',
    system: 'aesthetic',
    sub: 'anatomy',
    kind: 'osce',
    difficulty: 'advanced',
    question: 'آزمون عملی (OSCE): دقایقی پس از تزریق فیلر در ناحیه نازولبیال، بیمار از درد ناگهانی شکایت می‌کند و رنگ پوست پره بینی سفید شده و الگوی شبکه‌ای بنفش دیده می‌شود. چک‌لیست اقدامات حیاتی را اجرا کنید:',
    rubric: [
      'توقف فوری تزریق و خارج کردن سوزن/کانولا بدون ادامه تزریق',
      'بررسی زمان پرشدگی مویرگی (Capillary Refill Time > 3s) و ثبت عکس بالینی',
      'شروع تزریق پالسی High-Dose Hyaluronidase در ناحیه ایسکمیک',
      'ماساژ ملایم، کمپرس گرم و بررسی بینایی بیمار برای رد عارضه افتالمیک',
      'برنامه‌ریزی پایش مجدد هر ۶۰ دقیقه تا بازگشت کامل پرفیوژن و مستندسازی کامل',
    ],
    explanation: 'انسداد عروقی (Vascular Occlusion) یک اورژانس زمانی است. تشخیص سریع، توقف تزریق، و پروتکل پالسی هیالورونیداز شانس نجات بافت را به حداکثر می‌رساند.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-4',
    system: 'aesthetic',
    sub: 'anatomy',
    kind: 'fill',
    difficulty: 'beginner',
    question: 'آنزیم اصلی برای حل کردن فوری فیلرهای بر پایه هیالورونیک اسید در انسداد عروقی چه نام دارد؟ (انگلیسی)',
    answer: 'Hyaluronidase',
    explanation: 'Hyaluronidase با شکستن پیوندهای اسید هیالورونیک به بازگشایی فوری جریان خون در انسداد ناشی از فیلر HA کمک می‌کند.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-5',
    system: 'programming',
    sub: 'react',
    kind: 'mcq',
    difficulty: 'intermediate',
    question: 'کدام گزینه کاربرد صحیح hook `useRef` در React را نشان می‌دهد؟',
    options: [
      'ذخیره مقداری که با تغییر آن حتماً باید رابط کاربری فوراً دوباره رندر شود',
      'نگهداری ارجاع پایدار به DOM یا شناسه تایمر بدون ایجاد Re-render',
      'جایگزینی کامل useState در فرم‌های کنترل‌شده',
      'اجرای خودکار کد پس از هر تغییر CSS',
    ],
    answer: 1,
    explanation: 'تغییر `ref.current` باعث re-render نمی‌شود؛ به همین دلیل برای DOM refs، timer IDs، و WebGL/canvas refs ایده‌آل است.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-6',
    system: 'ai',
    sub: 'nn',
    kind: 'tf',
    difficulty: 'beginner',
    question: 'در شبکه‌های عصبی عمیق، اگر هیچ تابع فعال‌سازی غیرخطی (مثل ReLU یا GELU) وجود نداشته باشد، اضافه کردن ۱۰ لایه پنهان قدرت مدل را نسبت به یک لایه خطی افزایش می‌دهد.',
    answer: false,
    explanation: 'ترکیب چندین تبدیل خطی همچنان یک تبدیل خطی است! غیرخطی‌بودن توابع فعال‌سازی تنها دلیل توانایی شبکه برای یادگیری الگوهای پیچیده است.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-7',
    system: 'research',
    sub: 'pico',
    kind: 'mcq',
    difficulty: 'beginner',
    question: 'برای پاسخ به یک سؤال در مورد **پیش‌آگهی (Prognosis)** یک بیماری در طول زمان، کدام طرح مطالعه مناسب‌ترین گزینه است؟',
    options: [
      'Case Report',
      'Cohort Study',
      'Cross-sectional Survey',
      'Editorial Opinion',
    ],
    answer: 1,
    explanation: 'مطالعه هم‌گروهی (Cohort) با پیگیری طولی افراد در معرض و بدون مواجهه، بهترین طرح عملی برای سنجش پیش‌آگهی و سیر بیماری است.',
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-q-8',
    system: 'language',
    sub: 'oet',
    kind: 'short',
    difficulty: 'intermediate',
    question: 'عبارت تخصصی "Dyspnoea" را در مکالمه با بیمار در آزمون OET Speaking چگونه به زبان ساده بیان می‌کنید؟',
    answer: 'shortness of breath / difficulty breathing',
    explanation: 'استفاده از زبان ساده و پرهیز از اصطلاحات تخصصی در مکالمه با بیمار یکی از معیارهای اصلی نمره بالای ارتباط بالینی در OET است.',
    created: today(),
    seeded: true,
  },
];

export const SEED_CARDS = [
  {
    id: 'seed-c-1',
    system: 'medicine',
    sub: 'cardiology',
    front: 'فاصله PR طبیعی در ECG چقدر است و کوتاه‌تر از آن نشانه چیست؟',
    back: '۱۲۰ تا ۲۰۰ میلی‌ثانیه (۳ تا ۵ مربع کوچک). کوتاه‌تر از ۱۲۰ms نشانه پیش‌تحریکی (مثل سندرم WPW) است.',
    hint: 'به تعداد مربع کوچک فکر کن (هر مربع = 40ms)',
    mnemonic: '۳ تا ۵ مربع: اگر کمتر شد "راه میان‌بر" وجود دارد!',
    example: 'موج Delta + PR کوتاه = WPW',
    tag: 'ECG',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-2',
    system: 'medicine',
    sub: 'cardiology',
    front: 'تفاوت کلیدی بلوک AV نوع Mobitz I و Mobitz II چیست؟',
    back: 'Mobitz I: طولانی شدن تدریجی PR تا حذف QRS (معمولاً خوش‌خیم).\nMobitz II: فاصله PR ثابت با حذف ناگهانی QRS (خطرناک، نیازمند پیس‌میکر).',
    hint: 'PR متغیر در برابر PR ثابت',
    mnemonic: 'Longer, longer, longer, drop → Wenckebach!',
    example: 'در MI قدامی، Mobitz II اورژانسی است.',
    tag: 'Arrhythmia',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-3',
    system: 'medicine',
    sub: 'cardiology',
    front: 'در STEMI تحتانی (II, III, aVF) کدام لید تکمیلی حیاتی است و کدام دارو ممنوع می‌شود؟',
    back: 'لید V4R برای رد درگیری بطن راست. در صورت مثبت بودن، از نیترات‌ها پرهیز کنید.',
    hint: 'بطن راست وابسته به Preload است.',
    mnemonic: 'Inferior → Look Right (V4R), Hold Nitro!',
    example: 'ST-elevation در III > II به نفع انسداد RCA است.',
    tag: 'Emergency',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-4',
    system: 'aesthetic',
    sub: 'anatomy',
    front: 'سه علامت کلاسیک انسداد عروقی (Vascular Occlusion) بعد از تزریق فیلر چیست؟',
    back: '۱. سفید شدن پوست (Blanching)\n۲. الگوی شبکه‌ای بنفش (Livedo Reticularis)\n۳. درد شدید نامتناسب و CRT > 3 ثانیه',
    hint: 'رنگ، طرح، درد و زمان پرشدگی مویرگی',
    mnemonic: 'B-L-P: Blanching, Livedo, Pain',
    example: 'توقف فوری و تزریق پالسی Hyaluronidase.',
    tag: 'Safety',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-5',
    system: 'aesthetic',
    sub: 'anatomy',
    front: 'چرا ناحیه Glabella بالاترین ریسک عارضه بینایی را دارد؟',
    back: 'به دلیل عبور شریان‌های Supratrochlear و Supraorbital که مستقیماً به شریان افتالمیک و شریان مرکزی شبکیه آناستوموز دارند.',
    hint: 'اتصال شریان کاروتید خارجی به داخلی',
    mnemonic: 'Glabella → Direct Ophthalmic Highway',
    example: 'تزریق بسیار سطحی یا استفاده از دوز میکرو با فشار کم.',
    tag: 'Danger Zone',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-6',
    system: 'programming',
    sub: 'react',
    front: 'چرا نباید از index آرایه به عنوان `key` در لیست‌های پویا در React استفاده کرد؟',
    back: 'هنگام حذف، درج یا مرتب‌سازی، indexها جابه‌جا می‌شوند و React وضعیت (State) و انیمیشن را به آیتم اشتباه متصل می‌کند.',
    hint: 'Reconciliation بر پایه identity است.',
    mnemonic: 'Key = شناسنامه آیتم، نه شماره صندلی!',
    example: 'استفاده از `item.id` پایدار.',
    tag: 'React',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-7',
    system: 'ai',
    sub: 'nn',
    front: 'اگر Training Loss کم شود ولی Validation Loss بالا برود، چه اتفاقی افتاده است؟',
    back: 'Overfitting (بیش‌برازش). راهکارها: Dropout، Weight Decay، Data Augmentation و Early Stopping.',
    hint: 'حفظ کردن داده آموزشی به جای یادگیری الگو',
    mnemonic: 'Gap widens → Model memorizes!',
    example: 'معمولاً در دیتاست‌های کوچک پزشکی سریع‌تر رخ می‌دهد.',
    tag: 'Deep Learning',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-8',
    system: 'research',
    sub: 'pico',
    front: 'حروف PICO در طراحی سؤال پژوهش مخفف چیست؟',
    back: 'P: Population/Problem\nI: Intervention/Exposure\nC: Comparison\nO: Outcome',
    hint: '۴ ستون جستجوی ساختاریافته',
    mnemonic: 'چه کسی، چه کاری، در برابر چه، چه نتیجه‌ای؟',
    example: 'مبنای ساخت جستجوی PubMed با AND / OR.',
    tag: 'EBM',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
  {
    id: 'seed-c-9',
    system: 'language',
    sub: 'oet',
    front: 'در آزمون OET Speaking مخفف ICE چیست؟',
    back: 'Ideas (تصور بیمار)، Concerns (نگرانی اصلی)، Expectations (انتظار از ویزیت).',
    hint: 'ساختار پرسش همدلانه',
    mnemonic: 'قبل از توضیح علمی، ذهن بیمار را بخوان!',
    example: 'What worries you most about these symptoms?',
    tag: 'OET',
    ...newSM2(),
    created: today(),
    seeded: true,
  },
];

export const DECISION_QUESTS: DecisionQuest[] = [
  {
    id: 'quest-stemi',
    system: 'medicine',
    title: 'مأموریت اورژانس: درد قفسه سینه نیمه‌شب',
    subtitle: 'تصمیم‌گیری بالینی در ۲ مرحله بحرانی با XP و تحلیل علمی فوری',
    imageUrl: cardiologyImg,
    steps: [
      {
        scene: 'مرد ۵۸ ساله با تعریق سرد و درد فشاری قفسه سینه وارد تریاژ می‌شود. در ECG صعود ST به میزان ۳ میلی‌متر در لیدهای II, III, aVF دیده می‌شود.',
        vitalsOrData: 'BP: 88/54 mmHg · HR: 56 bpm · SpO2: 96%',
        prompt: 'اولین تصمیم درمانی صحیح شما چیست؟',
        choices: [
          {
            label: 'شروع فوری نیتروگلیسیرین زیرزبانی برای کنترل درد',
            outcome: 'خطا! فشار بیمار پایین است و احتمال درگیری بطن راست بالاست؛ نیترات فشار را به شدت سقوط داد.',
            nextStep: 'fail',
            xpDelta: -10,
          },
          {
            label: 'گرفتن لید V4R و شروع مایع‌درمانی محتاطانه (Normal Saline)',
            outcome: 'عالی! V4R صعود ST را نشان داد و با حفظ Preload فشار بیمار پایدار شد.',
            nextStep: 1,
            xpDelta: 40,
            isOptimal: true,
          },
          {
            label: 'تکرار ECG پس از یک ساعت بدون اقدام فعال',
            outcome: 'تأخیر در پرفیوژن مجدد (Reperfusion) موجب آسیب برگشت‌ناپذیر میوکارد می‌شود.',
            nextStep: 'fail',
            xpDelta: -10,
          },
        ],
      },
      {
        scene: 'فشار بیمار پس از بولوس سرم به 104/68 رسید و لید V4R مثبت است. مرکز PCI تا ۲۵ دقیقه دیگر آماده است.',
        vitalsOrData: 'Door-to-Balloon Target: < 90 min · V4R: +2mm ST Elevation',
        prompt: 'بهترین استراتژی برای پرفیوژن مجدد و ضدپلاکت چیست؟',
        choices: [
          {
            label: 'فعال‌سازی فوری تیم Primary PCI همراه با آسپرین و P2Y12 inhibitor',
            outcome: 'موفقیت کامل! زمان Door-to-Balloon زیر ۵۵ دقیقه ثبت شد و بیمار با ثبات همودینامیک به بخش CCU منتقل شد.',
            nextStep: 'win',
            xpDelta: 60,
            isOptimal: true,
          },
          {
            label: 'ترخیص بیمار با نسخه بتابلوکر خوراکی',
            outcome: 'بیمار در مرحله حاد STEMI است و ترخیص خطر ایست قلبی فوری دارد.',
            nextStep: 'fail',
            xpDelta: -10,
          },
        ],
      },
    ],
  },
  {
    id: 'quest-vo',
    system: 'aesthetic',
    title: 'سناریوی نجات: انسداد عروقی پس از فیلر',
    subtitle: 'مدیریت دقیق دقایق طلایی در مطب زیبایی بر پایه پروتکل ACE',
    imageUrl: facialAnatomyImg,
    steps: [
      {
        scene: 'در حین تزریق فیلر اسید هیالورونیک در ناحیه پره بینی (Alar Base)، متوجه سفید شدن ناگهانی پوست و درد شدید بیمار می‌شوید.',
        vitalsOrData: 'Capillary Refill Time: 5s (تاخیردار) · الگوی اولیه: Blanching',
        prompt: 'اقدام اول شما چیست؟',
        choices: [
          {
            label: 'توقف فوری تزریق، بررسی دقیق CRT و شروع پروتکل پالسی هیالورونیداز',
            outcome: 'درست و حیاتی! تشخیص زودهنگام کلید بازگشت خون‌رسانی کامل بافت است.',
            nextStep: 'win',
            xpDelta: 75,
            isOptimal: true,
          },
          {
            label: 'ادامه تزریق با سرعت بیشتر برای عبور از ناحیه سفیدشده',
            outcome: 'بسیار خطرناک! افزایش فشار داخل عروق خطر نکروز گسترده و آمبولی شبکیه را بالا می‌برد.',
            nextStep: 'fail',
            xpDelta: -15,
          },
        ],
      },
    ],
  },
];
