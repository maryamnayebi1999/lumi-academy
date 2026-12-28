export const today = () => ymd(new Date());
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s: string, n: number) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
export const download = (name: string, text: string, mime = 'application/json') => {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
};
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    try {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch { return false; }
  }
}
export const pref = {
  get: (k: string, d: string) => localStorage.getItem('lumi.' + k) ?? d,
  set: (k: string, v: string) => {
    localStorage.setItem('lumi.' + k, v);
    try {
      localStorage.setItem('lumi.accountDirtyAt.v1', new Date().toISOString());
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event('lumi-pref'));
    window.dispatchEvent(new Event('lumi-sync-needed'));
  },
};

export interface JDate { y: number; m: number; d: number }
const jf = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
export function toJalali(date: Date): JDate {
  const o: Record<string, number> = {};
  jf.formatToParts(date).forEach((p) => { if (p.type === 'year' || p.type === 'month' || p.type === 'day') o[p.type] = parseInt(p.value, 10); });
  return { y: o.year, m: o.month, d: o.day };
}
/** Gregorian dates (as Date at noon) for every day of a Jalali month. */
export function jalaliMonthDays(jy: number, jm: number): Date[] {
  const approx = new Date(jy + 621, 2, 21, 12); approx.setDate(approx.getDate() + Math.round((jm - 1) * 30.4));
  let cur = new Date(approx);
  for (let i = 0; i < 80; i++) {
    const j = toJalali(cur);
    if (j.y === jy && j.m === jm && j.d === 1) break;
    const diff = (j.y - jy) * 372 + (j.m - jm) * 31 + (j.d - 1);
    cur.setDate(cur.getDate() - Math.sign(diff || 1));
  }
  const days: Date[] = [];
  for (let i = 0; i < 32; i++) {
    const d = new Date(cur); d.setDate(cur.getDate() + i); const j = toJalali(d);
    if (j.y !== jy || j.m !== jm) break; days.push(d);
  }
  return days;
}
export const addJMonth = (j: { y: number; m: number }, n: number) => { const t = j.y * 12 + (j.m - 1) + n; return { y: Math.floor(t / 12), m: (t % 12) + 1 }; };
