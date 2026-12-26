import { useState } from 'react';

const n = (v: string) => Number(v.replace(',', '.'));
const Row = ({ l, v, set }: { l: string; v: string; set: (x: string) => void }) => <label>{l}<input inputMode="decimal" dir="ltr" value={v} onChange={(e) => set(e.target.value)} /></label>;

export function Calculators() {
  const [w, setW] = useState(''); const [h, setH] = useState(''); const [age, setAge] = useState(''); const [cr, setCr] = useState(''); const [male, setMale] = useState(true);
  const [sbp, setSbp] = useState(''); const [dbp, setDbp] = useState(''); const [ca, setCa] = useState(''); const [alb, setAlb] = useState('');
  const ok = (...x: number[]) => x.every((v) => isFinite(v) && v > 0);
  const bmi = ok(n(w), n(h)) ? n(w) / Math.pow(n(h) / 100, 2) : null;
  const bsa = ok(n(w), n(h)) ? Math.sqrt((n(w) * n(h)) / 3600) : null;
  const crcl = ok(n(w), n(age), n(cr)) ? ((140 - n(age)) * n(w) * (male ? 1 : 0.85)) / (72 * n(cr)) : null;
  const map = ok(n(sbp), n(dbp)) ? (n(sbp) + 2 * n(dbp)) / 3 : null;
  const cca = ok(n(ca)) && isFinite(n(alb)) && n(alb) > 0 ? n(ca) + 0.8 * (4 - n(alb)) : null;
  const f = (x: number | null, d = 1) => (x === null ? '—' : x.toFixed(d));
  return (
    <div>
      <div className="warn sm">Educational calculators. Verify inputs/units and use institution-approved tools for clinical decisions.</div>
      <div className="grid2"><Row l="Weight (kg)" v={w} set={setW} /><Row l="Height (cm)" v={h} set={setH} /><Row l="Age (years)" v={age} set={setAge} /><Row l="Serum creatinine (mg/dL)" v={cr} set={setCr} /></div>
      <label className="chk"><input type="checkbox" checked={male} onChange={(e) => setMale(e.target.checked)} /> Male</label>
      <ul className="list">
        <li><span>BMI (kg/m²)</span><b>{f(bmi)}</b></li>
        <li><span>BSA — Mosteller (m²)</span><b>{f(bsa, 2)}</b></li>
        <li><span>CrCl — Cockcroft-Gault (mL/min, actual weight)</span><b>{f(crcl, 0)}</b></li>
      </ul>
      <div className="grid2"><Row l="SBP (mmHg)" v={sbp} set={setSbp} /><Row l="DBP (mmHg)" v={dbp} set={setDbp} /><Row l="Calcium (mg/dL)" v={ca} set={setCa} /><Row l="Albumin (g/dL)" v={alb} set={setAlb} /></div>
      <ul className="list">
        <li><span>MAP (mmHg)</span><b>{f(map, 0)}</b></li>
        <li><span>Corrected calcium (mg/dL)</span><b>{f(cca, 1)}</b></li>
      </ul>
    </div>
  );
}
