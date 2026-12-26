import { useMemo, useState } from 'react';
import { ACTIONS } from '../ai/prompts';
import { del, put, useStore } from '../db/db';
import { SYSTEMS, subLabel } from '../data/galaxy';
import { useI18n } from '../i18n';
import { copyText, download } from '../lib/util';
import { Markdown } from './Markdown';

export function AIResults({ system = '', sub = '', action = '' }: { system?: string; sub?: string; action?: string }) {
  const { t, lang } = useI18n(); const notes = useStore('notes'); const [q, setQ] = useState(''); const [f, setF] = useState(system); const [open, setOpen] = useState<string | null>(null); const [msg, setMsg] = useState('');
  const list = useMemo(() => notes.filter((n: any) => ((n.kind === 'note' && (n.fields?.ai || n.fields?.type)) || n.kind === 'case') && (!action || n.fields?.action === action)
    && (system ? (n.system === system && (!sub || n.sub === sub)) || !n.system : !f || n.system === f)
    && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q.toLowerCase()))).sort((a: any, b: any) => (b.date + b.id).localeCompare(a.date + a.id)), [notes, q, f, system, sub, action]);
  const label = (n: any) => { const a = ACTIONS.find((x) => x.id === (n.fields?.action || (n.kind === 'case' ? 'medicalcase' : ''))); return a ? a[lang] : n.fields?.type || 'AI'; };
  return (
    <div>
      <div className="row"><input dir="auto" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        {!system && <select value={f} onChange={(e) => setF(e.target.value)}><option value="">{t('all')}</option>{SYSTEMS.map((s) => <option key={s.id} value={s.id}>{s[lang]}</option>)}</select>}</div>
      {list.length === 0 && <p className="muted">{t('empty')}</p>}
      {list.map((n: any) => (
        <div key={n.id} className="card-in">
          <div className="row between"><button className="linklike" onClick={() => setOpen(open === n.id ? null : n.id)}><b dir="auto">{n.title}</b></button>
            <span className="chip on">{label(n)}</span></div>
          <small className="muted">{n.date}{n.system ? ' · ' + (SYSTEMS.find((s) => s.id === n.system)?.[lang] || '') + (n.sub ? ' / ' + subLabel(n.system, n.sub, lang) : '') : ''}</small>
          {open === n.id && <>
            <Markdown text={n.body} />
            <div className="row">
              <button className="chip" onClick={async () => setMsg((await copyText(n.body)) ? t('copied') : t('copyFail'))}>{t('copy')}</button>
              <button className="chip" onClick={() => download((n.title || 'lumi') + '.md', n.body, 'text/markdown')}>{t('exportMd')}</button>
              {system && !n.system && <button className="chip" onClick={() => put('notes', { ...n, system, sub })}>↪ {t('moveHere')}</button>}
              <button className="chip" onClick={() => del('notes', n.id)}>{t('delete')}</button>{msg && <span className="muted">{msg}</span>}
            </div></>}
        </div>))}
    </div>
  );
}
