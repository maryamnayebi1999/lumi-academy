import { Fragment, ReactNode, useState } from 'react';
import { ChartBlock, DiagramBlock } from './VisualDiagrams';
import { stripLeakedCodeOrJson } from '../lib/lessonSanitizer';

export interface TextHighlight {
  id: string;
  quote: string;
  color: 'amber' | 'mint' | 'violet' | 'rose';
}

function applyHighlights(chunk: string, highlights: TextHighlight[], keyBase: string): ReactNode {
  if (!highlights.length || !chunk) return chunk;
  const active = highlights.filter((h) => h.quote && chunk.includes(h.quote));
  if (!active.length) return chunk;

  // Apply the first matching highlight cleanly and recurse on left/right remainder
  const hl = active[0];
  const idx = chunk.indexOf(hl.quote);
  if (idx === -1) return chunk;
  const before = chunk.slice(0, idx);
  const matched = chunk.slice(idx, idx + hl.quote.length);
  const after = chunk.slice(idx + hl.quote.length);
  return (
    <Fragment key={keyBase}>
      {before ? applyHighlights(before, active.slice(1), `${keyBase}-l`) : null}
      <mark className={`lumi-hl-${hl.color}`}>{matched}</mark>
      {after ? applyHighlights(after, active, `${keyBase}-r`) : null}
    </Fragment>
  );
}

function inline(t: string, highlights: TextHighlight[] = []): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*\n]+?(?:\*[^*\n]+\*[^*\n]*)*\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(t))) {
    if (m.index > last) {
      out.push(applyHighlights(t.slice(last, m.index), highlights, `txt-${i++}`));
    }
    const s = m[0];
    if (s.startsWith('**') && s.endsWith('**')) {
      out.push(<strong key={i++}>{inline(s.slice(2, -2), highlights)}</strong>);
    } else if (s.startsWith('*') && s.endsWith('*')) {
      out.push(<em key={i++}>{applyHighlights(s.slice(1, -1), highlights, `em-${i}`)}</em>);
    } else if (s.startsWith('`')) {
      out.push(<code key={i++}>{s.slice(1, -1)}</code>);
    } else {
      const lm = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(s);
      if (lm) {
        out.push(
          <a key={i++} href={lm[2]} target="_blank" rel="noopener noreferrer" className="md-link">
            {lm[1]} ↗
          </a>
        );
      } else {
        out.push(s);
      }
    }
    last = m.index + s.length;
  }
  if (last < t.length) {
    out.push(applyHighlights(t.slice(last), highlights, `tail-${i}`));
  }
  return out;
}

function MdFigure({ src, alt, fallbackSrc }: { src: string; alt: string; fallbackSrc?: string }) {
  const [useFallback, setUseFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const activeSrc = useFallback && fallbackSrc ? fallbackSrc : src;

  return (
    <figure className="md-figure">
      {!failed && activeSrc ? (
        <img
          src={activeSrc}
          alt={alt || 'Lesson illustration'}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (!useFallback && fallbackSrc && fallbackSrc !== src) {
              setUseFallback(true);
            } else {
              setFailed(true);
            }
          }}
        />
      ) : (
        <div className="md-figure-fallback">
          <span dir="auto">✦ {alt || 'تصویر علمی درس'}</span>
        </div>
      )}
      {alt && <figcaption dir="auto">{alt}</figcaption>}
    </figure>
  );
}

export function Markdown({
  text,
  highlights = [],
  allowCode = false,
  fallbackImage,
}: {
  text: string;
  highlights?: TextHighlight[];
  allowCode?: boolean;
  fallbackImage?: string;
}) {
  const safeText = stripLeakedCodeOrJson(text || '', { allowCode });
  const lines = safeText.replace(/\r/g, '').split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) {
      const lang = l.slice(3).trim().toLowerCase();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      const blockText = buf.join('\n');
      if (lang === 'chart') {
        out.push(<ChartBlock key={k++} raw={blockText} />);
      } else if (lang === 'diagram') {
        out.push(<DiagramBlock key={k++} raw={blockText} />);
      } else if (lang === 'markdown' || lang === 'md') {
        out.push(<Markdown key={k++} text={blockText} highlights={highlights} allowCode={allowCode} fallbackImage={fallbackImage} />);
      } else if (lang === 'json' && !allowCode) {
        // Never render leaked raw JSON blobs inside clinical lessons
        continue;
      } else {
        out.push(<pre key={k++} dir="ltr" className="md-pre">{blockText}</pre>);
      }
      continue;
    }
    const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(l.trim());
    if (imgMatch) {
      out.push(<MdFigure key={k++} alt={imgMatch[1]} src={imgMatch[2]} fallbackSrc={fallbackImage} />);
      i++;
      continue;
    }
    if (/^\|.+\|\s*$/.test(l) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = (r: string) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(l);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\|.+\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(
        <div key={k++} className="md-table">
          <table>
            <thead>
              <tr>{head.map((h, j) => <th key={j}>{inline(h, highlights)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, a) => (
                <tr key={a}>{r.map((c, j) => <td key={j}>{inline(c, highlights)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) {
      const L = h[1].length;
      out.push(<div key={k++} dir="auto" className={'md-h md-h' + L}>{inline(h[2], highlights)}</div>);
      i++;
      continue;
    }
    if (/^\s*[-*]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) {
      const ordered = /^\s*\d+/.test(l);
      const items: string[] = [];
      while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+[.)]\s+/.test(lines[i]))) {
        items.push(lines[i++].replace(/^\s*([-*]|\d+[.)])\s+/, ''));
      }
      const li = items.map((x, j) => <li key={j} dir="auto">{inline(x, highlights)}</li>);
      out.push(ordered ? <ol key={k++}>{li}</ol> : <ul key={k++}>{li}</ul>);
      continue;
    }
    if (/^>\s+/.test(l)) {
      out.push(<blockquote key={k++} dir="auto" className="md-quote">{inline(l.replace(/^>\s+/, ''), highlights)}</blockquote>);
      i++;
      continue;
    }
    if (/^-{3,}$/.test(l.trim())) {
      out.push(<hr key={k++} style={{ border: 0, borderTop: '1px solid rgba(184,154,255,.16)', margin: '10px 0' }} />);
      i++;
      continue;
    }
    if (!l.trim()) {
      i++;
      continue;
    }
    out.push(<p key={k++} dir="auto">{inline(l, highlights)}</p>);
    i++;
  }
  return <div className="md"><Fragment>{out}</Fragment></div>;
}
