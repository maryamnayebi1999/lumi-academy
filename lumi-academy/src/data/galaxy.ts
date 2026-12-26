export interface Sub { id: string; en: string; fa: string }
export interface System {
  id: string; en: string; fa: string; colors: [string, string, string]; glow: string;
  radius: number; speed: number; size: number; ring: boolean; kind: 'bands' | 'blobs' | 'grid' | 'neural' | 'shelves'; subs: Sub[];
}
const S = (id: string, en: string, fa: string): Sub => ({ id, en, fa });

export const SYSTEMS: System[] = [
  { id: 'medicine', en: 'Medicine Galaxy', fa: 'کهکشان پزشکی', colors: ['#2a3fb5', '#5a6cf0', '#9a7bff'], glow: '#7f8cff', radius: 6.5, speed: 0.07, size: 1.0, ring: false, kind: 'bands',
    subs: [S('internal','Internal Medicine','طب داخلی'),S('emergency','Emergency Medicine','طب اورژانس'),S('cardiology','Cardiology','قلب و عروق'),S('dermatology','Dermatology','پوست'),S('endocrinology','Endocrinology','غدد'),S('infectious','Infectious Diseases','بیماری‌های عفونی'),S('neurology','Neurology','مغز و اعصاب'),S('gynecology','Gynecology','زنان'),S('pediatrics','Pediatrics','کودکان'),S('surgery','Surgery','جراحی'),S('pharmacology','Pharmacology','داروشناسی'),S('guidelines','Clinical Guidelines','گایدلاین‌های بالینی'),S('iran-residency','Iranian Medical Residency','دستیاری پزشکی ایران'),S('amc','AMC Australia','AMC استرالیا'),S('oman','Oman Medical Preparation','آمادگی پزشکی عمان')] },
  { id: 'aesthetic', en: 'Aesthetic Medicine Galaxy', fa: 'کهکشان پزشکی زیبایی', colors: ['#a2509a', '#e7a8db', '#c9a8ff'], glow: '#f0a8e0', radius: 8.4, speed: 0.055, size: 0.95, ring: true, kind: 'blobs',
    subs: [S('anatomy','Facial Anatomy','آناتومی صورت'),S('botox','Botulinum Toxin','بوتولینوم توکسین'),S('fillers','Dermal Fillers','فیلرهای پوستی'),S('md-codes','MD Codes','MD Codes'),S('boosters','Skin Boosters','اسکین بوستر'),S('meso','Mesotherapy','مزوتراپی'),S('prp','PRP','PRP'),S('biostim','Biostimulators','بیواستیمولاتورها'),S('fat','Fat Dissolving','چربی‌سوزی تزریقی'),S('laser','Laser Devices','دستگاه‌های لیزر'),S('complications','Complication Management','مدیریت عوارض'),S('consult','Patient Consultation','مشاوره بیمار'),S('products','Product Library','کتابخانه محصولات'),S('protocols','Injection Protocols','پروتکل‌های تزریق')] },
  { id: 'programming', en: 'Programming Galaxy', fa: 'کهکشان برنامه‌نویسی', colors: ['#0f2a4a', '#2fa3c7', '#8ff0ff'], glow: '#59d6f2', radius: 10.2, speed: 0.045, size: 0.85, ring: false, kind: 'grid',
    subs: [S('html','HTML','HTML'),S('css','CSS','CSS'),S('js','JavaScript','جاوااسکریپت'),S('react','React','ری‌اکت'),S('ts','TypeScript','تایپ‌اسکریپت'),S('python','Python','پایتون'),S('git','Git and GitHub','گیت و گیت‌هاب'),S('frontend','Frontend Development','توسعه فرانت‌اند'),S('backend','Backend Development','توسعه بک‌اند'),S('projects','Projects','پروژه‌ها'),S('exercises','Coding Exercises','تمرین‌های کدنویسی')] },
  { id: 'ai', en: 'Artificial Intelligence Galaxy', fa: 'کهکشان هوش مصنوعی', colors: ['#3a1596', '#8b4dff', '#e0c8ff'], glow: '#b58cff', radius: 12.0, speed: 0.038, size: 1.05, ring: true, kind: 'neural',
    subs: [S('ai-fund','AI Fundamentals','مبانی هوش مصنوعی'),S('ml','Machine Learning','یادگیری ماشین'),S('dl','Deep Learning','یادگیری عمیق'),S('nn','Neural Networks','شبکه‌های عصبی'),S('nlp','Natural Language Processing','پردازش زبان طبیعی'),S('cv','Computer Vision','بینایی ماشین'),S('medical-ai','Medical AI','هوش مصنوعی پزشکی'),S('ai-research','AI Research','پژوهش هوش مصنوعی'),S('ai-projects','Practical Projects','پروژه‌های عملی')] },
  { id: 'research', en: 'Research Galaxy', fa: 'کهکشان پژوهش', colors: ['#4a3a2a', '#b9965f', '#e9d8b0'], glow: '#e0c080', radius: 13.8, speed: 0.032, size: 0.9, ring: true, kind: 'shelves',
    subs: [S('ideas','Research Ideas','ایده‌های پژوهشی'),S('articles','Scientific Articles','مقالات علمی'),S('litreview','Literature Review','مرور متون'),S('pico','PICO','PICO'),S('methodology','Research Methodology','روش‌شناسی پژوهش'),S('design','Study Design','طراحی مطالعه'),S('extraction','Data Extraction','استخراج داده'),S('thesis','Thesis Workspace','فضای پایان‌نامه'),S('refs','Reference Management','مدیریت منابع'),S('rprojects','Research Projects','پروژه‌های پژوهشی')] },
  { id: 'language', en: 'Language Galaxy', fa: 'کهکشان زبان', colors: ['#27468f', '#6aa0ff', '#d7c6ff'], glow: '#8fb4ff', radius: 15.6, speed: 0.027, size: 0.95, ring: false, kind: 'bands',
    subs: [S('english','English','انگلیسی'),S('spanish','Spanish','اسپانیایی'),S('med-english','Medical English','انگلیسی پزشکی'),S('oet','OET Medicine','OET پزشکی'),S('ielts','IELTS','آیلتس'),S('vocab','Vocabulary','واژگان'),S('grammar','Grammar','گرامر'),S('reading','Reading','خواندن'),S('writing','Writing','نوشتن'),S('listening','Listening','شنیدن'),S('speaking','Speaking','صحبت کردن')] },
];

export const sysById = (id: string) => SYSTEMS.find((s) => s.id === id);
export const subLabel = (sysId: string, subId: string, lang: 'fa' | 'en') => {
  const s = sysById(sysId)?.subs.find((x) => x.id === subId);
  return s ? s[lang] : subId;
};

export const NAV = [
  { id: 'library', glyph: '✦', hue: '#B89AFF' },
  { id: 'planner', glyph: '☾', hue: '#E7A8DB' },
  { id: 'calendar', glyph: '✧', hue: '#D7C6FF' },
  { id: 'quizzes', glyph: '◈', hue: '#8fb4ff' },
  { id: 'flashcards', glyph: '❖', hue: '#E7A8DB' },
  { id: 'analytics', glyph: '☄', hue: '#9be3ff' },
  { id: 'ai', glyph: '✺', hue: '#fff3b0' },
  { id: 'profile', glyph: '❂', hue: '#D7D2E5' },
  { id: 'settings', glyph: '⚙', hue: '#B89AFF' },
] as const;
