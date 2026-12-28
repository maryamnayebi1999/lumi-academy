export interface Sub {
  id: string;
  en: string;
  fa: string;
}

export interface System {
  id: string;
  en: string;
  fa: string;
  subtitleFa: string;
  subtitleEn: string;
  colors: [string, string, string];
  glow: string;
  radius: number;
  speed: number;
  size: number;
  ring: boolean;
  kind: 'bands' | 'blobs' | 'grid' | 'neural' | 'shelves';
  subs: Sub[];
}

const S = (id: string, en: string, fa: string): Sub => ({ id, en, fa });

export interface SubCluster {
  id: string;
  fa: string;
  en: string;
  icon: string;
  subIds: string[];
}

export const SYSTEMS: System[] = [
  {
    id: 'medicine',
    en: 'Medical Sciences & Clinical Medicine',
    fa: 'علوم پزشکی و طب بالینی',
    subtitleFa: '۲۳ شاخه بالینی مبتنی بر شواهد · تفکیک درمان سرپایی و اورژانس',
    subtitleEn: '23 Evidence-Based Clinical Disciplines · Outpatient vs Emergency Reasoning',
    colors: ['#2a3fb5', '#5a6cf0', '#9a7bff'],
    glow: '#7f8cff',
    radius: 5.2,
    speed: 0.048,
    size: 1.05,
    ring: false,
    kind: 'bands',
    subs: [
      S('internal', 'Internal Medicine', 'طب داخلی'),
      S('emergency', 'Emergency Medicine', 'طب اورژانس'),
      S('cardiology', 'Cardiology', 'قلب و عروق'),
      S('endocrinology', 'Endocrinology', 'غدد و متابولیسم'),
      S('dermatology', 'Dermatology', 'پوست'),
      S('infectious', 'Infectious Diseases', 'بیماری‌های عفونی'),
      S('neurology', 'Neurology', 'مغز و اعصاب'),
      S('gastroenterology', 'Gastroenterology', 'گوارش'),
      S('nephrology', 'Nephrology', 'نفرولوژی و کلیه'),
      S('pulmonology', 'Pulmonology', 'ریه و تنفس'),
      S('rheumatology', 'Rheumatology', 'روماتولوژی'),
      S('hematology', 'Hematology', 'هماتولوژی و خون'),
      S('oncology', 'Oncology', 'انکولوژی'),
      S('gynecology', 'Obstetrics & Gynecology', 'زنان و زایمان'),
      S('pediatrics', 'Pediatrics', 'کودکان'),
      S('psychiatry', 'Psychiatry', 'روان‌پزشکی'),
      S('family', 'Family Medicine', 'پزشکی خانواده'),
      S('preventive', 'Preventive Medicine', 'پزشکی پیشگیری'),
      S('pharmacology', 'Clinical Pharmacology', 'فارماکولوژی بالینی'),
      S('critical-care', 'Critical Care & ICU', 'مراقبت‌های ویژه و ICU'),
      S('radiology', 'Radiology & Medical Imaging', 'رادیولوژی و تصویربرداری'),
      S('pathology', 'Pathology', 'پاتولوژی'),
      S('nuclear-medicine', 'Nuclear Medicine', 'پزشکی هسته‌ای'),
    ],
  },
  {
    id: 'aesthetic',
    en: 'Aesthetic & Regenerative Aesthetics',
    fa: 'پزشکی زیبایی و بازساختی',
    subtitleFa: 'آناتومی، رئولوژی، تزریقات ایمن، بیواستیمولاتورها، لیزر و مدیریت عوارض',
    subtitleEn: 'Anatomy, Rheology, Safe Injectables, Biostimulators, EBD & Complications',
    colors: ['#a2509a', '#e7a8db', '#c9a8ff'],
    glow: '#f0a8e0',
    radius: 7.4,
    speed: 0.042,
    size: 0.96,
    ring: true,
    kind: 'blobs',
    subs: [
      S('anatomy', 'Facial Anatomy & Vascular Map', 'آناتومی و عروق صورت'),
      S('aging', 'Facial Aging & Proportions', 'پیری صورت و تناسبات زیبایی'),
      S('consult', 'Assessment, Consent & Documentation', 'ارزیابی، رضایت‌نامه و مستندسازی'),
      S('botox', 'Botulinum Toxin', 'بوتولینوم توکسین'),
      S('fillers', 'HA Fillers & Rheology', 'فیلرهای هیالورونیک و رئولوژی'),
      S('md-codes', 'MD Codes & Treatment Planning', 'MD Codes و طراحی درمان'),
      S('cannula-needle', 'Cannula vs Needle Techniques', 'تکنیک کانولا در برابر سوزن'),
      S('complications', 'Vascular Occlusion & Hyaluronidase', 'انسداد عروقی و هیالورونیداز'),
      S('boosters', 'Skin Boosters (Profhilo/Jalupro/Redensity)', 'اسکین بوسترها (Profhilo/Jalupro/Redensity)'),
      S('pdrn', 'Polynucleotides & PDRN', 'پلی‌نوکلئوتیدها و PDRN'),
      S('prp', 'PRP & Regenerative Aesthetics', 'PRP و زیبایی بازساختی'),
      S('meso', 'Mesotherapy & Meso-Gel', 'مزوتراپی و مزوژل'),
      S('biostim', 'Biostimulators (PLLA & CaHA)', 'بیواستیمولاتورها (PLLA و CaHA)'),
      S('fat', 'Fat-Dissolving Treatments', 'درمان‌های چربی‌سوزی تزریقی'),
      S('devices', 'Microneedling, Lasers & RF Devices', 'میکرونیدلینگ، لیزر و RF'),
      S('skin-conditions', 'Acne Scars, Melasma & Skin Barrier', 'اسکار آکنه، ملاسما و سد پوستی'),
      S('clinic-mgmt', 'Aesthetic Clinic Management & Products', 'مدیریت کلینیک و کتابخانه محصولات'),
    ],
  },
  {
    id: 'biomedical',
    en: 'Biomedical Sciences & Regenerative Medicine',
    fa: 'علوم زیست‌پزشکی و طب بازساختی',
    subtitleFa: 'سلول‌های بنیادی، ترمیم پوست، ماتریکس خارج‌سلولی، سرطان و تکنیک‌های آزمایشگاهی از صفر',
    subtitleEn: 'Stem Cells, Skin Repair, ECM, Cancer Biology & Lab Techniques From Zero',
    colors: ['#1d6b66', '#46c7b4', '#a7ffea'],
    glow: '#5de8d1',
    radius: 9.6,
    speed: 0.036,
    size: 0.92,
    ring: false,
    kind: 'blobs',
    subs: [
      S('stem-cells', 'Stem Cells, MSCs & iPSCs', 'سلول‌های بنیادی، MSC و iPSC'),
      S('signaling', 'Cell Differentiation & Signaling', 'تمایز و پیام‌رسانی سلولی'),
      S('tissue-eng', 'Tissue Engineering & 3D Bioprinting', 'مهندسی بافت و بیوپرینت سه‌بعدی'),
      S('skin-repair', 'Wound Healing & Skin Regeneration', 'ترمیم زخم و بازسازی پوست'),
      S('ecm-fibroblasts', 'Collagen, ECM & Fibroblasts', 'کلاژن، ECM و فیبروبلاست‌ها'),
      S('senescence', 'Cellular Senescence & Aging Biology', 'پیری سلولی و زیست‌شناسی پیری'),
      S('immunology', 'Molecular Biology & Immunology', 'زیست‌شناسی مولکولی و ایمونولوژی'),
      S('cancer-bio', 'Cancer Biology, Melanoma & Immunotherapy', 'زیست‌شناسی سرطان، ملانوما و ایمونوتراپی'),
      S('biomaterials', 'Biomaterials & Translational Medicine', 'بیومواد و پزشکی ترجمه‌ای'),
      S('cell-culture', 'Lab Safety, Sterile Tech & Cell Culture', 'ایمنی آزمایشگاه، استریل و کشت سلول'),
      S('lab-assays', 'PCR, Western Blot, ELISA, Flow & IHC', 'تکنیک‌های PCR، وسترن بلات، ELISA، فلو و IHC'),
      S('exp-design', 'Experimental Design, Controls & Interpretation', 'طراحی آزمایش، کنترل‌ها و تفسیر داده'),
    ],
  },
  {
    id: 'ai',
    en: 'Cancer Research & Medical AI',
    fa: 'پژوهش سرطان و AI پزشکی',
    subtitleFa: 'هوش مصنوعی پزشکی، ایمنی LLM، مرور ساختارمند PRISMA-ScR و پروژه Scoping Review',
    subtitleEn: 'Medical AI, Oncology/Radiology AI, LLM Safety & Scoping Review Research',
    colors: ['#3a1596', '#8b4dff', '#e0c8ff'],
    glow: '#b58cff',
    radius: 11.8,
    speed: 0.031,
    size: 0.98,
    ring: true,
    kind: 'neural',
    subs: [
      S('ai-fund', 'AI, ML & Deep Learning Fundamentals', 'مبانی هوش مصنوعی، ML و یادگیری عمیق'),
      S('nn', 'Neural Networks, NLP & LLMs', 'شبکه‌های عصبی، NLP و مدل‌های زبانی'),
      S('medical-ai', 'Medical AI & Clinical Decision Support', 'هوش مصنوعی پزشکی و تصمیم‌یار بالینی'),
      S('imaging-ai', 'AI in Radiology, Derm & Pathology', 'AI در رادیولوژی، درماتولوژی و پاتولوژی'),
      S('oncology-ai', 'AI in Cancer Research & Oncology', 'AI در پژوهش سرطان و انکولوژی'),
      S('ai-safety', 'AI Safety, Hallucinations, Bias & XAI', 'ایمنی، توهم، سوگیری و هوش مصنوعی توضیح‌پذیر'),
      S('metrics', 'Sensitivity, Specificity & Clinical Evaluation', 'حساسیت، ویژگی و ارزیابی بالینی مدل‌ها'),
      S('scoping-review', 'Scoping Review: Harmful AI Medical Advice', 'مرور دامنه‌ای: خطاهای مضر AI در توصیه پزشکی'),
      S('prisma-jbi', 'PRISMA-ScR, JBI & PubMed Search', 'پروتکل PRISMA-ScR، JBI و جستجوی PubMed'),
    ],
  },
  {
    id: 'programming',
    en: 'Programming, Data Science & Python',
    fa: 'برنامه‌نویسی، علم داده و پایتون',
    subtitleFa: 'شروع سیستماتیک از صفر تا تحلیل داده‌های پزشکی و ساخت پورتفولیو',
    subtitleEn: 'Systematic From Zero to Medical Data Analysis & Portfolio Projects',
    colors: ['#0f2a4a', '#2fa3c7', '#8ff0ff'],
    glow: '#59d6f2',
    radius: 14.0,
    speed: 0.026,
    size: 0.88,
    ring: false,
    kind: 'grid',
    subs: [
      S('prog-logic', 'Programming Logic & Problem Solving', 'منطق برنامه‌نویسی و حل مسئله'),
      S('python', 'Python Basics, Structures & OOP', 'مبانی پایتون، ساختارها و شیءگرایی'),
      S('data-tools', 'NumPy, Pandas & Visualization', 'NumPy، Pandas و مصورسازی داده'),
      S('stats-ml', 'Statistics, Scikit-learn & Deep Learning', 'آمار، Scikit-learn و یادگیری عمیق'),
      S('med-data', 'Medical Datasets & Imaging Workflows', 'دیتاست‌های پزشکی و پردازش تصویر'),
      S('git', 'Git, GitHub, APIs & Web Basics', 'گیت، گیت‌هاب، API و مبانی وب'),
      S('projects', 'Practical Projects & CV Portfolio', 'پروژه‌های عملی و پورتفولیو رزومه'),
    ],
  },
  {
    id: 'english',
    en: 'English — Medical & Academic',
    fa: 'انگلیسی پزشکی و آکادمیک',
    subtitleFa: 'متناسب با سطح B1–B2 · نگارش علمی، مقاله‌خوانی، آیلتس آکادمیک و OET پزشکی',
    subtitleEn: 'Tailored to B1–B2 · Medical & Academic Writing, IELTS Academic & OET Medicine',
    colors: ['#27468f', '#6aa0ff', '#d7c6ff'],
    glow: '#8fb4ff',
    radius: 16.2,
    speed: 0.022,
    size: 0.92,
    ring: false,
    kind: 'bands',
    subs: [
      S('general-b2', 'General English (B1–B2 Bridge)', 'انگلیسی عمومی (تقویت B1–B2 به C1)'),
      S('med-english', 'Medical Terminology & Clinical English', 'انگلیسی پزشکی و اصطلاحات بالینی'),
      S('academic-writing', 'Academic Writing & Paper Reading', 'نگارش آکادمیک و خواندن مقاله علمی'),
      S('ielts', 'IELTS Academic Strategy', 'آمادگی آیلتس آکادمیک'),
      S('oet', 'OET Medicine (Speaking/Writing)', 'OET پزشکی (مکالمه و نامه ارجاع)'),
      S('vocab', 'Medical & Academic Vocabulary', 'واژگان تخصصی و آکادمیک'),
      S('grammar', 'Grammar & Mistake Correction', 'گرامر و تحلیل خطاهای رایج'),
    ],
  },
  {
    id: 'spanish',
    en: 'Spanish Language Academy',
    fa: 'آکادمی زبان اسپانیایی',
    subtitleFa: 'آموزش پله‌پله از الفبا و صرف فعل تا مکالمه روزمره و اسپانیایی پزشکی',
    subtitleEn: 'Step-by-Step Grammar, Verb Conjugation, Everyday & Medical Spanish',
    colors: ['#7c2d4a', '#e3778f', '#ffd3b6'],
    glow: '#ff96ad',
    radius: 18.4,
    speed: 0.019,
    size: 0.86,
    ring: false,
    kind: 'bands',
    subs: [
      S('es-basics', 'Spanish Foundations & Pronunciation', 'مبانی و تلفظ اسپانیایی'),
      S('es-grammar', 'Progressive Grammar & Conjugation', 'گرامر پله‌پله و صرف افعال'),
      S('es-daily', 'Everyday Conversation & Listening', 'مکالمه روزمره و شنیدار'),
      S('es-medical', 'Medical Spanish & Clinical Scenarios', 'اسپانیایی پزشکی و سناریوی بالینی'),
      S('es-vocab', 'Spaced Repetition Vocabulary', 'واژگان با مرور فاصله‌دار'),
    ],
  },
  {
    id: 'career',
    en: 'International Career & 2028 PhD Pathway',
    fa: 'مسیر بین‌المللی و دکترای ۲۰۲۸',
    subtitleFa: 'نقشه راه دکترای فول‌فاند ۲۰۲۸ (اروپا، استرالیا، کانادا، سوئیس)، AMC، عمان و رزومه آکادمیک',
    subtitleEn: '2028 Funded PhD Roadmap (Europe/Australia/Canada/Switzerland), AMC, Oman & CV',
    colors: ['#4a3a2a', '#b9965f', '#e9d8b0'],
    glow: '#e0c080',
    radius: 20.6,
    speed: 0.016,
    size: 0.94,
    ring: true,
    kind: 'shelves',
    subs: [
      S('phd-2028', '2028 Funded PhD Roadmap & Regions', 'نقشه راه دکترای ۲۰۲۸ (اروپا، استرالیا، کانادا، سوئیس)'),
      S('amc', 'AMC Australia Preparation', 'آمادگی آزمون AMC استرالیا'),
      S('oman', 'Oman GP Licensing Exam', 'آمادگی آزمون پزشک عمومی عمان'),
      S('academic-cv', 'Academic CV, Research Profile & Statement', 'رزومه آکادمیک، پروفایل پژوهشی و انگیزه‌نامه'),
      S('phd-proposal', 'PhD Proposals & Supervisor Networking', 'پروپوزال دکترا و مکاتبه با اساتید'),
      S('interviews', 'PhD & Clinical Interview Preparation', 'آمادگی مصاحبه‌های دکترا و بالینی'),
    ],
  },
];

export const MEDICINE_CLUSTERS: SubCluster[] = [
  {
    id: 'emergency-icu',
    fa: 'اورژانس، ICU و فارماکولوژی',
    en: 'Emergency, Critical Care & Pharmacology',
    icon: '🚨',
    subIds: ['emergency', 'critical-care', 'pharmacology'],
  },
  {
    id: 'internal-cardio',
    fa: 'طب داخلی، قلب، ریه و گوارش',
    en: 'Internal, Cardiology, Pulmonology & GI',
    icon: '🫀',
    subIds: ['internal', 'cardiology', 'endocrinology', 'pulmonology', 'gastroenterology'],
  },
  {
    id: 'nephro-immune',
    fa: 'کلیه، خون، روماتولوژی، عفونی و سرطان',
    en: 'Nephrology, Heme, Rheum, ID & Oncology',
    icon: '🩸',
    subIds: ['nephrology', 'rheumatology', 'hematology', 'infectious', 'oncology'],
  },
  {
    id: 'women-peds-psych',
    fa: 'زنان، کودکان، روان‌پزشکی و خانواده',
    en: 'OB/GYN, Pediatrics, Psychiatry & Family',
    icon: '👶',
    subIds: ['gynecology', 'pediatrics', 'psychiatry', 'family', 'preventive'],
  },
  {
    id: 'neuro-paraclinical',
    fa: 'مغز و اعصاب، پوست، رادیولوژی و پاتولوژی',
    en: 'Neurology, Derm, Radiology & Pathology',
    icon: '🔬',
    subIds: ['neurology', 'dermatology', 'radiology', 'pathology', 'nuclear-medicine'],
  },
];

export const AESTHETIC_CLUSTERS: SubCluster[] = [
  {
    id: 'injectables',
    fa: 'تزریقات، بوتاکس، فیلرها و تکنیک‌ها',
    en: 'Botox, HA Fillers, MD Codes & Cannula',
    icon: '💉',
    subIds: ['botox', 'fillers', 'md-codes', 'cannula-needle'],
  },
  {
    id: 'regenerative-boosters',
    fa: 'اسکین بوستر، PDRN، PRP و بیواستیمولاتور',
    en: 'Boosters, PDRN, PRP, Meso & Biostimulators',
    icon: '🧬',
    subIds: ['boosters', 'pdrn', 'prp', 'meso', 'biostim', 'fat'],
  },
  {
    id: 'anatomy-complications',
    fa: 'آناتومی عروق، پیری و مدیریت عوارض',
    en: 'Vascular Anatomy, Aging & Hyaluronidase',
    icon: '⚠️',
    subIds: ['anatomy', 'aging', 'consult', 'complications'],
  },
  {
    id: 'devices-clinic',
    fa: 'میکرونیدلینگ، لیزر، RF، اسکار و کلینیک',
    en: 'EBD Devices, Lasers, Scars & Clinic Mgmt',
    icon: '⚡',
    subIds: ['devices', 'skin-conditions', 'clinic-mgmt'],
  },
];

export const BIOMEDICAL_CLUSTERS: SubCluster[] = [
  {
    id: 'stem-cells-differentiation',
    fa: 'سلول‌های بنیادی، پیام‌رسانی و بافت',
    en: 'Stem Cells, Signaling & Tissue Engineering',
    icon: '🧫',
    subIds: ['stem-cells', 'signaling', 'tissue-eng'],
  },
  {
    id: 'matrix-repair',
    fa: 'ترمیم زخم، کلاژن، ECM و پیری سلولی',
    en: 'Skin Repair, Collagen, ECM & Senescence',
    icon: '🧬',
    subIds: ['skin-repair', 'ecm-fibroblasts', 'senescence'],
  },
  {
    id: 'cancer-immunology',
    fa: 'زیست‌شناسی سرطان، ملانوما و ایمونولوژی',
    en: 'Cancer Biology, Melanoma & Immunology',
    icon: '🛡️',
    subIds: ['immunology', 'cancer-bio', 'biomaterials'],
  },
  {
    id: 'lab-assays-skills',
    fa: 'تکنیک‌های آزمایشگاه، PCR، وسترن و کشت سلول',
    en: 'Cell Culture, PCR, Western Blot & Assays',
    icon: '🧪',
    subIds: ['cell-culture', 'lab-assays', 'exp-design'],
  },
];

export function getSystemClusters(systemId: string): SubCluster[] {
  if (systemId === 'medicine') return MEDICINE_CLUSTERS;
  if (systemId === 'aesthetic') return AESTHETIC_CLUSTERS;
  if (systemId === 'biomedical') return BIOMEDICAL_CLUSTERS;
  return [];
}

// Normalize legacy system IDs from earlier versions so stored user data remains reachable
export function normalizeSystemId(id?: string): string {
  if (!id) return 'medicine';
  if (id === 'language') return 'english';
  if (id === 'research') return 'biomedical';
  return SYSTEMS.some((s) => s.id === id) ? id : 'medicine';
}

export const sysById = (id: string) => {
  const norm = normalizeSystemId(id);
  return SYSTEMS.find((s) => s.id === norm);
};

export const subLabel = (sysId: string, subId: string, lang: 'fa' | 'en') => {
  const s = sysById(sysId)?.subs.find((x) => x.id === subId);
  return s ? s[lang] : subId;
};

// Primary 9 orbital navigation hubs on the cosmic ring
export const NAV = [
  { id: 'daily', glyph: '✦', hue: '#B89AFF' },
  { id: 'articles', glyph: '✧', hue: '#5de8d1' },
  { id: 'library', glyph: '▤', hue: '#8fb4ff' },
  { id: 'quizzes', glyph: '◈', hue: '#59d6f2' },
  { id: 'flashcards', glyph: '❖', hue: '#E7A8DB' },
  { id: 'mistakes', glyph: '⚑', hue: '#ff96ad' },
  { id: 'analytics', glyph: '☄', hue: '#e0c080' },
  { id: 'ai', glyph: '✺', hue: '#fff3b0' },
  { id: 'profile', glyph: '❂', hue: '#D7D2E5' },
] as const;

export interface WorkspaceSection {
  id: string;
  route: string;
  fa: string;
  en: string;
  group: 'core' | 'academies' | 'research' | 'practice' | 'intelligence';
  descFa: string;
  descEn: string;
}

// All 23 Requested Sections mapped cleanly inside LUMI Academy
export const ALL_SECTIONS: WorkspaceSection[] = [
  { id: 's1', route: 'profile', group: 'core', fa: '۱. پروفایل یادگیری من', en: '1. My Learning Profile', descFa: 'پیشینه پزشکی، سطح B1–B2، مسیر دکترای ۲۰۲۸ و زمان مطالعه', descEn: 'MD profile, B1–B2 English, 2028 PhD goals & daily time budget' },
  { id: 's2', route: 'daily', group: 'core', fa: '۲. موتور یادگیری روزانه هوشمند', en: '2. Daily Learning Engine', descFa: 'بسته روزانه ۷مسیره، کشف مقاله روز و ثبت بازخورد واقعی', descEn: '7-track daily bundle, scientific discovery & offline JSON import' },
  { id: 's3', route: 'planet/medicine', group: 'academies', fa: '۳. آکادمی علوم پزشکی و بالینی', en: '3. Medical Academy', descFa: '۲۳ شاخه بالینی + قالب ۱۸بخشی درس + سرپایی در برابر اورژانس', descEn: '23 clinical disciplines + 18-part lesson template' },
  { id: 's4', route: 'planet/aesthetic', group: 'academies', fa: '۴. آکادمی پزشکی زیبایی و بازساختی', en: '4. Aesthetic Academy', descFa: '۳۳ سرفصل زیبایی، آناتومی عروقی و مدیریت عوارض', descEn: '33 aesthetic topics, vascular safety & biostimulators' },
  { id: 's5', route: 'planet/biomedical', group: 'academies', fa: '۵. آکادمی پژوهش زیست‌پزشکی', en: '5. Biomedical Research Academy', descFa: 'سلول بنیادی، ترمیم پوست، سرطان و ۱۴ تکنیک آزمایشگاهی از صفر', descEn: 'Stem cells, skin repair, oncology & 14 lab techniques' },
  { id: 's6', route: 'planet/ai', group: 'academies', fa: '۶. آکادمی پژوهش سرطان و AI پزشکی', en: '6. Cancer & Medical AI Academy', descFa: 'هوش مصنوعی بالینی + پروژه Scoping Review (PRISMA-ScR)', descEn: 'Clinical AI, safety & Scoping Review workspace' },
  { id: 's7', route: 'planet/programming', group: 'academies', fa: '۷. آکادمی برنامه‌نویسی و علم داده', en: '7. Programming & Data Science', descFa: 'پایتون از صفر، NumPy/Pandas، دیتاست پزشکی و پروژه‌ها', descEn: 'Python from zero, Pandas, ML & portfolio projects' },
  { id: 's8', route: 'planet/english', group: 'academies', fa: '۸. آکادمی انگلیسی پزشکی و آکادمیک', en: '8. English Academy', descFa: 'تقویت B1–B2، آیلتس آکادمیک، OET پزشکی و مقاله‌خوانی', descEn: 'B1–B2 bridge, IELTS Academic, OET & scientific reading' },
  { id: 's9', route: 'planet/spanish', group: 'academies', fa: '۹. آکادمی زبان اسپانیایی', en: '9. Spanish Academy', descFa: 'گرامر تدریجی، صرف فعل، مکالمه و اسپانیایی پزشکی', descEn: 'Progressive grammar, conjugation & medical Spanish' },
  { id: 's10', route: 'planet/career', group: 'academies', fa: '۱۰. آکادمی مسیر بین‌المللی و دکترا', en: '10. International Career & 2028 PhD', descFa: 'AMC، عمان، رزومه پژوهشی، پروپوزال و بورسیه ۲۰۲۸', descEn: '2028 funded PhD, AMC, Oman GP & academic CV' },
  { id: 's11', route: 'library?tab=research', group: 'research', fa: '۱۱. کتابخانه پژوهشی', en: '11. Research Library', descFa: 'مقالات، گایدلاین‌ها، مرورهای نظام‌مند و استخراج داده', descEn: 'Peer-reviewed guidelines, scoping reviews & protocols' },
  { id: 's12', route: 'articles', group: 'research', fa: '۱۲. مترجم علمی مقالات', en: '12. Scientific Article Translator', descFa: 'ترجمه ۸بخشی مقاله، جدول، واژگان، نقد علمی و تولید کارت', descEn: '8-part structured article translation, appraisal & cards' },
  { id: 's13', route: 'library', group: 'research', fa: '۱۳. کتاب‌ها و منابع من', en: '13. My Books & Sources', descFa: 'کتاب، PDF، یادداشت و ویدیوها با وضعیت مطالعه دقیق', descEn: 'Books, PDFs, links & reading status tracker' },
  { id: 's14', route: 'flashcards', group: 'practice', fa: '۱۴. فلش‌کارت‌های هوشمند', en: '14. Flashcards', descFa: 'یادآوری فعال سه‌بعدی، سرنخ، رمز حافظه و بازی تطبیق', descEn: '3D active recall cards, mnemonics & match mode' },
  { id: 's15', route: 'quizzes', group: 'practice', fa: '۱۵. بانک سؤالات و آزمون‌ها', en: '15. Question Bank', descFa: 'چهارگزینه‌ای، ترتیب مراحل، جای‌خالی و آزمون عملی OSCE', descEn: 'MCQ, ordering, fill-in-the-blank & OSCE exams' },
  { id: 's16', route: 'cases', group: 'practice', fa: '۱۶. شبیه‌ساز کیس‌های بالینی', en: '16. Clinical Case Simulator', descFa: 'تصمیم‌گیری مرحله‌ای اورژانس، زیبایی و تشخیص افتراقی', descEn: 'Stepwise emergency, aesthetic & outpatient simulations' },
  { id: 's17', route: 'mindmaps', group: 'practice', fa: '۱۷. اطلس مایندمپ‌های گرافیکی', en: '17. Mind Maps', descFa: 'درخت‌های مفهومی تعاملی با قابلیت ویرایش و گسترش AI', descEn: 'Interactive visual concept trees across all academies' },
  { id: 's17b', route: 'images', group: 'practice', fa: 'گالری و اطلس تصاویر آموزشی', en: 'Educational Visual Atlas', descFa: 'نقشه‌های آناتومی عروقی، میکروسیرکولاسیون، رئولوژی پوست و شماتیک‌ها', descEn: 'Interactive schematics, vascular maps & clinical plates' },
  { id: 's18', route: 'revision', group: 'practice', fa: '۱۸. سیستم مرور هوشمند (۱ تا ۶۰ روز)', en: '18. Smart Revision', descFa: 'بازه‌های ۱، ۳، ۷، ۱۴، ۳۰ و ۶۰ روزه + تشدید نقاط ضعف', descEn: 'Adaptive 1/3/7/14/30/60-day schedule & weak-area boost' },
  { id: 's19', route: 'mistakes', group: 'practice', fa: '۱۹. دفتر خطاها و نقاط ضعف', en: '19. Mistake Notebook', descFa: 'تحلیل ریشه اشتباهات آزمون‌ها و ردیابی حل کامل خطاها', descEn: 'Root-cause error analysis & targeted remediation' },
  { id: 's20', route: 'analytics', group: 'intelligence', fa: '۲۰. تحلیل یادگیری و گزارش‌ها', en: '20. Learning Analytics & Reports', descFa: 'گزارش واقعی پایان جلسه، هفتگی و ماهانه بدون داده ساختگی', descEn: 'Real-activity session, weekly & monthly reports' },
  { id: 's21', route: 'ai', group: 'intelligence', fa: '۲۱. معلم خصوصی هوشمند LUMI', en: '21. AI Personal Tutor', descFa: 'تیوتر وفادار به پروفایل من + جستجوی زنده علمی و حالت دستی', descEn: 'Profile-aware tutor + live web grounding & JSON mode' },
  { id: 's22', route: 'history', group: 'intelligence', fa: '۲۲. تاریخچه یادگیری و وضعیت سرفصل‌ها', en: '22. Learning History', descFa: 'تفکیک صادقانه: علاقه‌مند، درخواستی، در حال یادگیری، مسلط', descEn: 'Honest topic status audit & full curriculum timeline' },
  { id: 's23', route: 'planner', group: 'intelligence', fa: '۲۳. برنامه‌ریز برنامه درسی و تقویم', en: '23. Curriculum Planner', descFa: 'پومودورو، عادت‌ها، تقویم شمسی/میلادی و نقشه ۲۰۲۸', descEn: 'Pomodoro, Jalali/Gregorian calendar & 2028 milestones' },
];
