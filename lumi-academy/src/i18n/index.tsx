import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { pref } from '../lib/util';

export type Lang = 'fa' | 'en';
const fa: Record<string, string> = {
  moveHere: 'انتقال به این بخش', mistakeAnalysis: 'تحلیل‌های ذخیره‌شده‌ی اشتباهات', analyzeMistakes: 'تحلیل اشتباهات با LUMI AI', 'tab.results': 'پاسخ‌ها و خلاصه‌ها', copy: 'کپی', savedResults: 'نتایج ذخیره‌شده', assistant: 'دستیار', pickSubject: 'برای ذخیره‌ی این نوع محتوا ابتدا موضوع و زیرموضوع را انتخاب کنید.', openIt: 'مشاهده',
  tagline: 'جهان دانش تو', greeting: 'سلام', goal: 'هدف امروز', progress: 'پیشرفت کلی', streak: 'روز پیاپی', todayStudy: 'مطالعه امروز', min: 'دقیقه',
  askAI: 'LUMI AI', back: 'بازگشت به کهکشان', close: 'بستن', open: 'باز کردن', save: 'ذخیره', cancel: 'انصراف', delete: 'حذف', edit: 'ویرایش', add: 'افزودن', search: 'جستجو', empty: 'هنوز چیزی اینجا نیست.', title: 'عنوان', description: 'توضیح', content: 'محتوا', subject: 'موضوع', tags: 'برچسب‌ها', notes: 'یادداشت‌ها', date: 'تاریخ', done: 'انجام شد', all: 'همه', yes: 'بله', no: 'خیر',
  'nav.library': 'کتابخانه شخصی', 'nav.planner': 'برنامه مطالعه', 'nav.calendar': 'تقویم', 'nav.quizzes': 'آزمون‌ها', 'nav.flashcards': 'فلش‌کارت', 'nav.analytics': 'تحلیل یادگیری', 'nav.ai': 'LUMI AI', 'nav.profile': 'پروفایل', 'nav.settings': 'تنظیمات',
  'tab.lessons': 'درس‌ها', 'tab.case': 'کیس‌های بالینی', 'tab.note': 'یادداشت', 'tab.calc': 'محاسبات', 'tab.cards': 'فلش‌کارت', 'tab.docs': 'منابع', 'tab.ai': 'LUMI AI', 'tab.product': 'محصولات', 'tab.protocol': 'پروتکل‌ها', 'tab.snippet': 'کدها', 'tab.project': 'پروژه‌ها', 'tab.article': 'مقالات', 'tab.pico': 'PICO', 'tab.vocab': 'واژگان', 'tab.quiz': 'آزمون',
  warnMedical: 'هشدار: این محتوا آموزشی است و جایگزین قضاوت بالینی نیست. هر محتوای بالینی را با آخرین گایدلاین‌های معتبر تطبیق دهید. LUMI صحت یا به‌روز بودن هیچ گایدلاینی را تأیید نمی‌کند.',
  warnAesthetic: 'هشدار ایمنی: محتوای زیبایی فقط آموزشی است؛ شواهد قطعی را از روش‌های نامطمئن جدا کنید و پروتکل‌ها را با منابع و دستورالعمل رسمی محصول بررسی کنید.',
  lessonNew: 'درس جدید', objectives: 'اهداف یادگیری', difficulty: 'سطح', duration: 'مدت (دقیقه)', keyPoints: 'نکات کلیدی', references: 'منابع', markDone: 'تکمیل شد', beginner: 'مقدماتی', intermediate: 'متوسط', advanced: 'پیشرفته',
  prompt: 'پرامپت', copyPrompt: 'کپی پرامپت', openChatGPT: 'باز کردن ChatGPT', askChatGPT: 'پرسیدن از ChatGPT', pasteResponse: 'پاسخ ChatGPT را اینجا بچسبانید', validate: 'اعتبارسنجی', importResult: 'ذخیره در LUMI', history: 'تاریخچه درخواست‌ها', reuse: 'استفاده مجدد', exportMd: 'خروجی Markdown', copied: 'کپی شد ✓', copyFail: 'کپی خودکار ممکن نشد؛ متن را دستی انتخاب و کپی کنید.',
  manualNote: 'این روند خودکار نیست: پرامپت را کپی کنید، در ChatGPT ارسال کنید، سپس پاسخ را به LUMI برگردانید.',
  step1: '۱. پرامپت را بسازید', step2: '۲. در ChatGPT ارسال کنید', step3: '۳. پاسخ را بچسبانید', step4: '۴. بررسی و ذخیره',
  longWarn: 'متن طولانی است و ممکن است از حد عملی کلیپ‌بورد/پیام ChatGPT بیشتر شود. از بخش‌بندی استفاده کنید.', chunk: 'بخش', of: 'از',
  flashFront: 'روی کارت', flashBack: 'پشت کارت', due: 'موعد مرور', showAnswer: 'نمایش پاسخ', again: 'دوباره', hard: 'سخت', good: 'خوب', easy: 'آسان', noDue: 'امروز کارتی برای مرور نیست 🎉',
  startQuiz: 'شروع آزمون', timed: 'زمان‌دار (دقیقه، ۰ = بدون زمان)', question: 'سؤال', answer: 'پاسخ', explanation: 'توضیح', finish: 'پایان', next: 'بعدی', score: 'نمره', mistakes: 'پاسخ‌های اشتباه', iWasRight: 'درست بود', iWasWrong: 'غلط بود',
  upload: 'بارگذاری فایل', addLink: 'افزودن لینک', addNote: 'افزودن یادداشت', progressLabel: 'پیشرفت مطالعه', highlight: 'هایلایت', sendAI: 'ارسال به LUMI AI', bookmark: 'نشانک', category: 'دسته‌بندی', author: 'نویسنده',
  today: 'امروز', week: 'هفته', month: 'ماه', pomodoro: 'پومودورو', start: 'شروع', pause: 'توقف', reset: 'بازنشانی', habits: 'عادت‌ها', goals: 'اهداف', dailyGoal: 'هدف روزانه (دقیقه)', logSession: 'ثبت جلسه مطالعه',
  totalTime: 'کل زمان مطالعه', lessonsDone: 'درس‌های تکمیل‌شده', quizScore: 'میانگین آزمون', retention: 'ماندگاری فلش‌کارت', weekly: 'فعالیت هفتگی', weak: 'موضوعات ضعیف', trend: 'روند اشتباهات', achievements: 'دستاوردها',
  language: 'زبان', reducedMotion: 'کاهش حرکت', quality: 'کیفیت گرافیک', backup: 'پشتیبان‌گیری', export: 'خروجی JSON', import: 'بازیابی از فایل', resetAll: 'پاک کردن همه داده‌ها', name: 'نام',
  'ach.firstLesson': 'اولین درس', 'ach.tenLessons': '۱۰ درس', 'ach.streak3': '۳ روز پیاپی', 'ach.streak7': '۷ روز پیاپی', 'ach.hours10': '۱۰ ساعت مطالعه', 'ach.reviews100': '۱۰۰ مرور', 'ach.cards50': '۵۰ فلش‌کارت', 'ach.perfectQuiz': 'آزمون کامل',
  noWebGL: 'WebGL در این دستگاه در دسترس نیست؛ نمای ساده کهکشان نمایش داده می‌شود.',
};
const en: Record<string, string> = {
  moveHere: 'Move here', mistakeAnalysis: 'Saved mistake analyses', analyzeMistakes: 'Analyze mistakes with LUMI AI', 'tab.results': 'Answers & summaries', copy: 'Copy', savedResults: 'Saved results', assistant: 'Assistant', pickSubject: 'Choose a subject and sub-subject before saving this content type.', openIt: 'Open',
  tagline: 'Your Universe of Knowledge', greeting: 'Hello', goal: "Today's goal", progress: 'Overall progress', streak: 'day streak', todayStudy: 'Studied today', min: 'min',
  askAI: 'LUMI AI', back: 'Back to galaxy', close: 'Close', open: 'Open', save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', add: 'Add', search: 'Search', empty: 'Nothing here yet.', title: 'Title', description: 'Description', content: 'Content', subject: 'Subject', tags: 'Tags', notes: 'Notes', date: 'Date', done: 'Done', all: 'All', yes: 'Yes', no: 'No',
  'nav.library': 'Personal Library', 'nav.planner': 'Study Planner', 'nav.calendar': 'Calendar', 'nav.quizzes': 'Quizzes & Exams', 'nav.flashcards': 'Flashcards', 'nav.analytics': 'Learning Analytics', 'nav.ai': 'LUMI AI', 'nav.profile': 'Profile', 'nav.settings': 'Settings',
  'tab.lessons': 'Lessons', 'tab.case': 'Clinical cases', 'tab.note': 'Notes', 'tab.calc': 'Calculators', 'tab.cards': 'Flashcards', 'tab.docs': 'Resources', 'tab.ai': 'LUMI AI', 'tab.product': 'Products', 'tab.protocol': 'Protocols', 'tab.snippet': 'Snippets', 'tab.project': 'Projects', 'tab.article': 'Articles', 'tab.pico': 'PICO', 'tab.vocab': 'Vocabulary', 'tab.quiz': 'Quiz',
  warnMedical: 'Warning: this content is educational and not a substitute for clinical judgment. Check all clinical content against current authoritative guidelines. LUMI does not verify that any guideline is current.',
  warnAesthetic: 'Safety notice: aesthetic content is educational only. Separate established evidence from uncertain practice and check protocols against official product instructions.',
  lessonNew: 'New lesson', objectives: 'Learning objectives', difficulty: 'Difficulty', duration: 'Duration (min)', keyPoints: 'Key points', references: 'References', markDone: 'Completed', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced',
  prompt: 'Prompt', copyPrompt: 'Copy prompt', openChatGPT: 'Open ChatGPT', askChatGPT: 'Ask ChatGPT', pasteResponse: 'Paste the ChatGPT response here', validate: 'Validate', importResult: 'Import into LUMI', history: 'Request history', reuse: 'Reuse', exportMd: 'Export Markdown', copied: 'Copied ✓', copyFail: 'Automatic copy failed; select and copy the text manually.',
  manualNote: 'This is not automatic: copy the prompt, submit it in ChatGPT, then bring the answer back to LUMI.',
  step1: '1. Build prompt', step2: '2. Submit in ChatGPT', step3: '3. Paste answer', step4: '4. Review & save',
  longWarn: 'This text is long and may exceed practical clipboard or ChatGPT message limits. Use chunking.', chunk: 'Part', of: 'of',
  flashFront: 'Front', flashBack: 'Back', due: 'Due', showAnswer: 'Show answer', again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy', noDue: 'No cards due today 🎉',
  startQuiz: 'Start quiz', timed: 'Timed (minutes, 0 = untimed)', question: 'Question', answer: 'Answer', explanation: 'Explanation', finish: 'Finish', next: 'Next', score: 'Score', mistakes: 'Incorrect answers', iWasRight: 'I was right', iWasWrong: 'I was wrong',
  upload: 'Upload files', addLink: 'Add link', addNote: 'Add note', progressLabel: 'Reading progress', highlight: 'Highlight', sendAI: 'Send to LUMI AI', bookmark: 'Bookmark', category: 'Category', author: 'Author',
  today: 'Today', week: 'Week', month: 'Month', pomodoro: 'Pomodoro', start: 'Start', pause: 'Pause', reset: 'Reset', habits: 'Habits', goals: 'Goals', dailyGoal: 'Daily goal (minutes)', logSession: 'Log study session',
  totalTime: 'Total study time', lessonsDone: 'Completed lessons', quizScore: 'Average quiz score', retention: 'Flashcard retention', weekly: 'Weekly activity', weak: 'Weak topics', trend: 'Mistake trend', achievements: 'Achievements',
  language: 'Language', reducedMotion: 'Reduce motion', quality: 'Graphics quality', backup: 'Backup', export: 'Export JSON', import: 'Restore from file', resetAll: 'Erase all data', name: 'Name',
  'ach.firstLesson': 'First lesson', 'ach.tenLessons': '10 lessons', 'ach.streak3': '3-day streak', 'ach.streak7': '7-day streak', 'ach.hours10': '10 study hours', 'ach.reviews100': '100 reviews', 'ach.cards50': '50 flashcards', 'ach.perfectQuiz': 'Perfect quiz',
  noWebGL: 'WebGL is unavailable on this device; showing the simplified galaxy.',
};
const dict = { fa, en };

interface Ctx { lang: Lang; t: (k: string) => string; setLang: (l: Lang) => void }
const C = createContext<Ctx>({ lang: 'fa', t: (k) => k, setLang: () => {} });
export const useI18n = () => useContext(C);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>((pref.get('lang', 'fa') as Lang) || 'fa');
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr'; }, [lang]);
  const setLang = (l: Lang) => { pref.set('lang', l); setL(l); };
  const t = (k: string) => dict[lang][k] ?? dict.en[k] ?? k;
  return <C.Provider value={{ lang, t, setLang }}>{children}</C.Provider>;
}
