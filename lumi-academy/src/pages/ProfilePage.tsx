import { Stats, ACHIEVEMENT_IDS } from '../lib/stats';
import { useI18n } from '../i18n';
import { usePref } from '../lib/hooks';

export default function ProfilePage({ stats }: { stats: Stats }) {
  const { t } = useI18n(); const [name, setName] = usePref('name', ''); const [goal, setGoal] = usePref('goal', '60');
  return (
    <div>
      <label>{t('name')}<input dir="auto" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>{t('dailyGoal')}<input type="number" min={5} value={goal} onChange={(e) => setGoal(String(Math.max(5, Number(e.target.value) || 60)))} /></label>
      <h3>{t('achievements')}</h3>
      <div className="row">{ACHIEVEMENT_IDS.map((a) => <span key={a} className={'chip' + (stats.achievements.includes(a) ? ' on' : ' off')}>{stats.achievements.includes(a) ? '★' : '☆'} {t('ach.' + a)}</span>)}</div>
      <p className="muted">{t('streak')}: {stats.streak} · {t('totalTime')}: {stats.totalMinutes} {t('min')}</p>
    </div>
  );
}
