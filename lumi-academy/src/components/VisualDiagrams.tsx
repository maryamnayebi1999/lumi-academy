import { useState } from 'react';
import { extractPlainSummaryFromBrokenJson } from '../lib/lessonSanitizer';

export interface ChartDatum {
  label: string;
  value: number;
  value2?: number;
  note?: string;
}

export interface ChartSpec {
  type?: 'bar' | 'compare' | 'line';
  title: string;
  unit?: string;
  seriesA?: string;
  seriesB?: string;
  data: ChartDatum[];
}

export interface DiagramStep {
  title: string;
  detail: string;
  badge?: string;
  alert?: boolean;
}

export interface DiagramSpec {
  type?: 'flow' | 'layers';
  title: string;
  subtitle?: string;
  steps: DiagramStep[];
}

export function parseVisualBlock<T>(raw: string): T | null {
  try {
    const parsed = JSON.parse(raw.trim());
    if (parsed && typeof parsed === 'object') return parsed as T;
    return null;
  } catch {
    return null;
  }
}

export function ChartBlock({ raw }: { raw: string }) {
  const spec = parseVisualBlock<ChartSpec>(raw);
  if (!spec || !Array.isArray(spec.data) || spec.data.length === 0) {
    const summary = extractPlainSummaryFromBrokenJson(raw);
    if (!summary) return null;
    return (
      <div className="lumi-viz-card" dir="auto">
        {summary.split('\n').map((ln, idx) => (
          <div key={idx} style={{ marginBottom: 4 }}>{ln.replace(/\*\*/g, '')}</div>
        ))}
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...spec.data.flatMap((d) => [Number(d.value) || 0, Number(d.value2) || 0])
  );

  if (spec.type === 'line' && spec.data.length >= 2) {
    const W = 540;
    const H = 175;
    const padX = 36;
    const padY = 22;
    const innerW = W - padX * 2;
    const innerH = H - padY * 2;
    const pts = spec.data.map((d, i) => {
      const x = padX + (i / (spec.data.length - 1)) * innerW;
      const y = padY + innerH - ((Number(d.value) || 0) / maxVal) * innerH;
      return { x, y, d };
    });
    const pathD = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaD = `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${(H - padY).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padY).toFixed(1)} Z`;

    return (
      <div className="lumi-viz-card">
        <div className="lumi-viz-head">
          <span className="lumi-viz-title" dir="auto">{spec.title}</span>
          {spec.unit && <span className="lumi-viz-sub" dir="auto">{spec.unit}</span>}
        </div>
        <svg viewBox={`0 0 ${W} ${H + 22}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="lumiAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#67d8f0" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#7342ec" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padY + innerH * (1 - frac);
            return (
              <line
                key={frac}
                x1={padX}
                y1={y}
                x2={W - padX}
                y2={y}
                stroke="rgba(191,164,255,0.14)"
                strokeDasharray="3 4"
              />
            );
          })}
          <path d={areaD} fill="url(#lumiAreaGrad)" />
          <path d={pathD} fill="none" stroke="#67d8f0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map((p, idx) => (
            <g key={idx}>
              <circle cx={p.x} cy={p.y} r="4.5" fill="#e5dbff" stroke="#7342ec" strokeWidth="2" />
              <text x={p.x} y={p.y - 9} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="600">
                {p.d.value}
              </text>
              <text x={p.x} y={H + 10} textAnchor="middle" fill="#c7bede" fontSize="10.5">
                {p.d.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div className="lumi-viz-card">
      <div className="lumi-viz-head">
        <span className="lumi-viz-title" dir="auto">{spec.title}</span>
        <span className="lumi-viz-sub" dir="auto">
          {spec.seriesA && spec.seriesB ? `${spec.seriesA} / ${spec.seriesB}` : spec.unit || ''}
        </span>
      </div>
      <div className="lumi-bar-list">
        {spec.data.map((d, idx) => {
          const pct1 = Math.max(4, Math.round(((Number(d.value) || 0) / maxVal) * 100));
          const has2 = typeof d.value2 === 'number';
          const pct2 = has2 ? Math.max(4, Math.round(((Number(d.value2) || 0) / maxVal) * 100)) : 0;
          return (
            <div key={idx}>
              <div className="lumi-bar-row">
                <span dir="auto" style={{ color: '#ebe4ff' }}>{d.label}</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div className="lumi-bar-track">
                    <div className="lumi-bar-fill" style={{ width: `${pct1}%` }} />
                  </div>
                  {has2 && (
                    <div className="lumi-bar-track">
                      <div
                        className="lumi-bar-fill"
                        style={{
                          width: `${pct2}%`,
                          background: 'linear-gradient(90deg, #ebaed8, #f5c242)',
                        }}
                      />
                    </div>
                  )}
                </div>
                <span className="lumi-bar-val">
                  {d.value}
                  {has2 ? ` / ${d.value2}` : ''}
                  {spec.unit && !spec.seriesB ? ` ${spec.unit}` : ''}
                </span>
              </div>
              {d.note && (
                <div className="muted sm" dir="auto" style={{ marginTop: 2 }}>
                  {d.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DiagramBlock({ raw }: { raw: string }) {
  const spec = parseVisualBlock<DiagramSpec>(raw);
  const [active, setActive] = useState(0);

  if (!spec || !Array.isArray(spec.steps) || spec.steps.length === 0) {
    const summary = extractPlainSummaryFromBrokenJson(raw);
    if (!summary) return null;
    return (
      <div className="lumi-viz-card" dir="auto">
        {summary.split('\n').map((ln, idx) => (
          <div key={idx} style={{ marginBottom: 4 }}>{ln.replace(/\*\*/g, '')}</div>
        ))}
      </div>
    );
  }

  const sel = spec.steps[Math.min(active, spec.steps.length - 1)];

  return (
    <div className="lumi-viz-card">
      <div className="lumi-viz-head">
        <span className="lumi-viz-title" dir="auto">{spec.title}</span>
        {spec.subtitle && <span className="lumi-viz-sub" dir="auto">{spec.subtitle}</span>}
      </div>
      <div
        className="lumi-flow-track"
        style={spec.type === 'layers' ? { gridTemplateColumns: '1fr' } : undefined}
      >
        {spec.steps.map((st, idx) => (
          <button
            key={idx}
            type="button"
            className={'lumi-flow-step' + (active === idx ? ' on' : '')}
            style={st.alert ? { borderColor: 'rgba(255,107,138,0.45)' } : undefined}
            onClick={() => setActive(idx)}
          >
            <span className="lumi-flow-num">
              {st.badge || `STEP ${idx + 1}`}
            </span>
            <b dir="auto">{st.title}</b>
            <small dir="auto">{st.detail.slice(0, 74)}{st.detail.length > 74 ? '…' : ''}</small>
          </button>
        ))}
      </div>
      {sel && (
        <div className="lumi-flow-inspector" dir="auto">
          <b>{sel.title}: </b>
          <span>{sel.detail}</span>
        </div>
      )}
    </div>
  );
}
