import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, Award } from 'lucide-react';
import { StorySlide } from '../data/seedContent';
import { addXP } from '../lib/aiBus';
import { useI18n } from '../i18n';

interface Props {
  title: string;
  slides: StorySlide[];
  fallbackImage?: string;
}

export function StoryCinemaPlayer({ title, slides, fallbackImage }: Props) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [rewarded, setRewarded] = useState(false);

  const cur = slides[idx];

  useEffect(() => {
    setIdx(0);
    setPlaying(false);
    setRewarded(false);
  }, [title, slides.length]);

  useEffect(() => {
    if (!playing || !slides.length) return;
    const t = setInterval(() => {
      setIdx((prev) => {
        if (prev + 1 >= slides.length) {
          setPlaying(false);
          if (!rewarded) {
            addXP(30);
            setRewarded(true);
          }
          return prev;
        }
        return prev + 1;
      });
    }, 6000);
    return () => clearInterval(t);
  }, [playing, slides.length, rewarded]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !cur) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${cur.title}. ${cur.narration}`);
    u.lang = fa ? 'fa-IR' : 'en-US';
    u.rate = 0.96;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  if (!slides.length || !cur) {
    return <p className="muted">{fa ? 'هنوز اسلاید داستانی برای این درس ثبت نشده است.' : 'No story slides available yet.'}</p>;
  }

  const nextSlide = () => {
    if (idx + 1 < slides.length) {
      setIdx(idx + 1);
    } else if (!rewarded) {
      addXP(30);
      setRewarded(true);
    }
  };

  const pct = Math.round(((idx + 1) / slides.length) * 100);
  const bgImg = cur.imageUrl || fallbackImage;

  return (
    <div className="cinema-stage">
      <div className="cinema-screen">
        {bgImg && (
          <img
            src={bgImg}
            alt={cur.title}
            className="cinema-bg"
            referrerPolicy="no-referrer"
          />
        )}
        <div className="cinema-scrim" />
        <div className="cinema-content">
          <div className="cinema-meta">
            <span>{fa ? `صحنه ${idx + 1} از ${slides.length}` : `Scene ${idx + 1} of ${slides.length}`}</span>
            {cur.formulaOrKey && <span className="cinema-formula" dir="ltr">{cur.formulaOrKey}</span>}
          </div>
          <h3 dir="auto">{cur.title}</h3>
          <p dir="auto" className="cinema-narration">{cur.narration}</p>
          <ul className="cinema-bullets">
            {cur.bulletPoints.map((b, i) => (
              <li key={i} dir="auto">{b}</li>
            ))}
          </ul>
          {rewarded && idx === slides.length - 1 && (
            <div className="cinema-reward">
              <Award size={16} />
              <span>{fa ? '+30 XP تکمیل درس داستانی ثبت شد!' : '+30 XP Story lesson completed!'}</span>
            </div>
          )}
        </div>
      </div>

      <div className="cinema-progress">
        <i style={{ width: `${pct}%` }} />
      </div>

      <div className="cinema-controls">
        <button className="btn sm" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
          {fa ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {fa ? 'قبلی' : 'Prev'}
        </button>
        <button className="btn primary sm" onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing ? (fa ? 'توقف' : 'Pause') : (fa ? 'پخش خودکار' : 'Autoplay')}
        </button>
        <button className="btn sm" onClick={toggleSpeak} aria-label="Read narration aloud">
          {speaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
          {speaking ? (fa ? 'قطع صدا' : 'Stop audio') : (fa ? 'خوانش صوتی' : 'Narrate')}
        </button>
        <button className="btn sm" onClick={nextSlide}>
          {idx + 1 >= slides.length ? (fa ? 'ثبت تکمیل' : 'Finish') : (fa ? 'بعدی' : 'Next')}
          {fa ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>
    </div>
  );
}
