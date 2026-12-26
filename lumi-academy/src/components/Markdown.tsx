import { Fragment, ReactNode } from 'react';

function inline(t: string): ReactNode[] {
  const out: ReactNode[] = []; const re = /(\*\*[^*]+\*\*|`[^`]+`)/g; let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(t))) {
    if (m.index > last) out.push(t.slice(last, m.index));
    const s = m[0];
    out.push(s.startsWith('**') ? <strong key={i++}>{s.slice(2, -2)}</strong> : <code key={i++}>{s.slice(1, -1)}</code>);
    last = m.index + s.length;
  }
  if (last < t.length) out.push(t.slice(last));
  return out;
}

export function Markdown({ text }: { text: string }) {
  const lines = (text || '').replace(/\r/g, '').split('\n'); const out: ReactNode[] = []; let i = 0; let k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) {
      const buf: string[] = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++; out.push(<pre key={k++} dir="ltr" className="md-pre">{buf.join('\n')}</pre>); continue;
    }
    if (/^\|.+\|\s*$/.test(l) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = (r: string) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(l); i += 2; const rows: string[][] = [];
      while (i < lines.length && /^\|.+\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(<div key={k++} className="md-table"><table><thead><tr>{head.map((h, j) => <th key={j}>{inline(h)}</th>)}</tr></thead><tbody>{rows.map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) { const L = h[1].length; out.push(<div key={k++} dir="auto" className={'md-h md-h' + L}>{inline(h[2])}</div>); i++; continue; }
    if (/^\s*[-*]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) {
      const ordered = /^\s*\d+/.test(l); const items: string[] = [];
      while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+[.)]\s+/.test(lines[i]))) items.push(lines[i++].replace(/^\s*([-*]|\d+[.)])\s+/, ''));
      const li = items.map((x, j) => <li key={j} dir="auto">{inline(x)}</li>);
      out.push(ordered ? <ol key={k++}>{li}</ol> : <ul key={k++}>{li}</ul>); continue;
    }
    if (!l.trim()) { i++; continue; }
    out.push(<p key={k++} dir="auto">{inline(l)}</p>); i++;
  }
  return <div className="md"><Fragment>{out}</Fragment></div>;
}
