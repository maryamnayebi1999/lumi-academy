import { useState } from 'react';
import { Award, CheckCircle2, Compass, GraduationCap, ShieldAlert, Sparkles } from 'lucide-react';
import {
  DEFAULT_LEARNER_PROFILE,
  LearnerProfile,
  PHD_2028_MILESTONES,
  STATUS_META,
} from '../data/personalCurriculum';
import { useStore } from '../db/db';
import { useI18n } from '../i18n';
import { go, usePref } from '../lib/hooks';
import { ACHIEVEMENT_IDS, Stats } from '../lib/stats';
import { auditHistoryIntegrity } from '../lib/curriculumEngine';

function loadProfile(): LearnerProfile {
  try {
    const raw = localStorage.getItem('lumi.profile.v1');
    if (raw) return { ...DEFAULT_LEARNER_PROFILE, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_LEARNER_PROFILE;
}

export default function ProfilePage({ stats }: { stats: Stats }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const curriculum = useStore('curriculum');
  const docs = useStore('docs');
  const [name, setName] = usePref('name', DEFAULT_LEARNER_PROFILE.nameFa);
  const [goal, setGoal] = usePref('goal', String(DEFAULT_LEARNER_PROFILE.dailyBudgetMin));
  const [profile, setProfile] = useState<LearnerProfile>(loadProfile);
  const [savedFlag, setSavedFlag] = useState(false);

  const audit = auditHistoryIntegrity(curriculum, docs);

  const saveProfile = (next: LearnerProfile) => {
    setProfile(next);
    try {
      localStorage.setItem('lumi.profile.v1', JSON.stringify(next));
      setName(fa ? next.nameFa : next.nameEn);
      setGoal(String(next.dailyBudgetMin));
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const countByStatus = (st: keyof typeof STATUS_META) =>
    curriculum.filter((c: any) => c.status === st).length;

  return (
    <div className="profile-intel">
      <div className="glass-in row between">
        <div>
          <span className="lesson-kicker">
            {fa ? 'پروفایل یادگیرنده و معماری مسیر علمی' : 'Master Learning Profile & Career Architecture'}
          </span>
          <h2 style={{ margin: '4px 0' }} dir="auto">
            {fa ? profile.nameFa : profile.nameEn}
          </h2>
          <div className="muted sm" dir="auto">
            {fa ? profile.professionFa : profile.professionEn} · {profile.age} {fa ? 'ساله' : 'y/o'} · {profile.medicalBackground}
          </div>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className="btn sm primary" onClick={() => go('daily')}>
            <Sparkles size={14} /> {fa ? 'بسته یادگیری امروز' : "Today's Learning"}
          </button>
          <button className="btn sm" onClick={() => go('history')}>
            {fa ? 'ممیزی تاریخچه' : 'History Audit'}
          </button>
        </div>
      </div>

      <div className="kpis" style={{ margin: '12px 0' }}>
        <div className="kpi glass-in">
          <small>{fa ? 'زبان انگلیسی' : 'English Level'}</small>
          <b style={{ fontSize: 16 }} className="tabular">{profile.englishLevel}</b>
        </div>
        <div className="kpi glass-in">
          <small>{fa ? 'برنامه‌نویسی' : 'Programming'}</small>
          <b style={{ fontSize: 16 }}>{fa ? 'مبتدی سیستماتیک' : 'Beginner'}</b>
        </div>
        <div className="kpi glass-in">
          <small>{fa ? 'مباحث درخواستی در صف' : 'Requested Topics'}</small>
          <b className="tabular">{audit.requestedTopicsCount} ({fa ? 'تکمیل‌نشده' : 'Pending'})</b>
        </div>
        <div className="kpi glass-in">
          <small>{fa ? 'هدف دکترا' : 'PhD Target'}</small>
          <b className="tabular">{profile.targetPhdYear} · Funded</b>
        </div>
      </div>

      <div className="grid2">
        <div className="card-in">
          <h3 style={{ marginTop: 0 }}>
            <GraduationCap size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
            {fa ? 'پروژه پژوهشی فعال و مسیرهای شغلی' : 'Active Research & Licensing Tracks'}
          </h3>
          <div className="note-box" dir="auto">
            <b>{fa ? 'پروژه Scoping Review:' : 'Active Scoping Review:'}</b>
            <div>{profile.activeResearchTitle}</div>
          </div>
          <div style={{ marginTop: 10 }}>
            <small className="muted">{fa ? 'آموزش‌های زیبایی قبلی (در حال ارتقای علمی، نه تکمیل‌شده):' : 'Prior Aesthetic Training (In Progress):'}</small>
            <div className="row" style={{ marginTop: 4 }}>
              {profile.priorAestheticTraining.map((tr) => (
                <span key={tr} className="chip on">{tr}</span>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 10 }}>
            <small className="muted">{fa ? 'مسیرهای موازی آزمون و اپلای:' : 'Career & Exam Pathways:'}</small>
            <div className="row" style={{ marginTop: 4 }}>
              {profile.careerTracks.map((tr) => (
                <span key={tr} className="chip">{tr}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="card-in">
          <h3 style={{ marginTop: 0 }}>
            <Compass size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
            {fa ? 'وضعیت صادقانه سرفصل‌ها' : 'Honest Curriculum Status Ledger'}
          </h3>
          <ul className="list">
            <li><span>{fa ? 'درخواستی قبلی (Requested)' : 'Requested'}</span><b className="tabular">{countByStatus('requested')}</b></li>
            <li><span>{fa ? 'در حال یادگیری (In Progress / Started)' : 'In Progress / Started'}</span><b className="tabular">{countByStatus('in_progress') + countByStatus('started')}</b></li>
            <li><span>{fa ? 'نیازمند مرور (Needs Review)' : 'Needs Review'}</span><b className="tabular">{countByStatus('needs_review')}</b></li>
            <li><span>{fa ? 'تکمیل‌شده یا مسلط (Completed / Mastered)' : 'Completed / Mastered'}</span><b className="tabular ok">{countByStatus('completed') + countByStatus('mastered')}</b></li>
          </ul>
          <div className="muted sm">
            {fa
              ? 'هیچ مبحث درخواستی یا کتاب در دسترس به صورت خودکار تکمیل‌شده ثبت نمی‌شود.'
              : 'No requested curriculum record or available source is ever auto-marked completed.'}
          </div>
        </div>
      </div>

      <h3>{fa ? 'نقشه راه دکترای فول‌فاند ۲۰۲۸ (اروپا، استرالیا، کانادا، سوئیس)' : '2028 Funded PhD Roadmap'}</h3>
      <div className="grid2">
        {PHD_2028_MILESTONES.map((m) => (
          <div key={m.phase} className="glass-in">
            <b style={{ color: 'var(--lilac)' }}>{fa ? m.phase : m.en}</b>
            <ul className="hist" style={{ fontSize: 13 }}>
              {m.items.map((it) => (
                <li key={it} dir="auto">{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <h3>{fa ? 'ویرایش پروفایل و بودجه روزانه مطالعه' : 'Edit Profile & Daily Study Budget'}</h3>
      <div className="glass-in">
        <div className="grid2">
          <label>
            {t('name')} (FA)
            <input
              dir="auto"
              value={profile.nameFa}
              onChange={(e) => setProfile({ ...profile, nameFa: e.target.value })}
            />
          </label>
          <label>
            {t('name')} (EN)
            <input
              dir="ltr"
              value={profile.nameEn}
              onChange={(e) => setProfile({ ...profile, nameEn: e.target.value })}
            />
          </label>
          <label>
            {t('dailyGoal')}
            <input
              type="number"
              min={15}
              max={360}
              value={profile.dailyBudgetMin}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  dailyBudgetMin: Math.max(15, Number(e.target.value) || 90),
                })
              }
            />
          </label>
          <label>
            {fa ? 'سطح انگلیسی فعلی' : 'English Level'}
            <input
              dir="auto"
              value={profile.englishLevel}
              onChange={(e) => setProfile({ ...profile, englishLevel: e.target.value })}
            />
          </label>
        </div>
        <label>
          {fa ? 'عنوان پروژه پژوهشی فعال' : 'Active Research Project Title'}
          <input
            dir="auto"
            value={profile.activeResearchTitle}
            onChange={(e) => setProfile({ ...profile, activeResearchTitle: e.target.value })}
          />
        </label>
        <div className="row">
          <button className="btn primary" onClick={() => saveProfile(profile)}>
            <CheckCircle2 size={15} /> {t('save')}
          </button>
          {savedFlag && <span className="ok">{fa ? 'پروفایل ذخیره شد ✓' : 'Profile saved ✓'}</span>}
        </div>
      </div>

      <h3>
        <ShieldAlert size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
        {fa ? 'منابع پزشکی مرجع و قواعد آموزشی' : 'Preferred Clinical Sources & Teaching Rules'}
      </h3>
      <div className="glass-in">
        <div className="row" style={{ marginTop: 0 }}>
          {profile.preferredMedicalSources.map((src) => (
            <span key={src} className="chip">{src}</span>
          ))}
        </div>
        <ul className="hist" style={{ fontSize: 13 }}>
          {profile.preferredTeachingStyle.map((rule) => (
            <li key={rule} dir="auto">{rule}</li>
          ))}
        </ul>
      </div>

      <h3>
        <Award size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
        {t('achievements')}
      </h3>
      <div className="row">
        {ACHIEVEMENT_IDS.map((a) => (
          <span key={a} className={'chip' + (stats.achievements.includes(a) ? ' on' : ' off')}>
            {stats.achievements.includes(a) ? '★' : '☆'} {t('ach.' + a)}
          </span>
        ))}
      </div>
      <p className="muted">
        {name ? `${name} · ` : ''}
        {t('streak')}: {stats.streak} · {t('totalTime')}: {stats.totalMinutes} {t('min')} · {t('goal')}: {goal} {t('min')}
      </p>
    </div>
  );
}
