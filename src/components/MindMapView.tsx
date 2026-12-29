import { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Globe,
  Lightbulb,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  addChildToMindMap,
  computeMindMapLayout,
  countMindMapNodes,
  deleteMindMapNode,
  MindMapNode,
  updateMindMapNode,
} from '../lib/learning';
import { openAIDock } from '../lib/aiBus';
import { useI18n } from '../i18n';

interface Props {
  data: MindMapNode;
  onChange?: (next: MindMapNode) => void;
  system?: string;
  onGenerateAI?: (topic: string) => Promise<void>;
  generating?: boolean;
}

export function MindMapView({ data, onChange, system = '', onGenerateAI, generating = false }: Props) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string>(data.id);
  const [zoom, setZoom] = useState<number>(0.78);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newExample, setNewExample] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const layout = useMemo(() => computeMindMapLayout(data, collapsed), [data, collapsed]);
  const selected = layout.nodes.find((n) => n.id === selectedId) || layout.nodes[0];
  const totalNodes = useMemo(() => countMindMapNodes(data), [data]);

  const query = search.trim().toLowerCase();
  const matchIds = useMemo(() => {
    if (!query) return new Set<string>();
    const s = new Set<string>();
    layout.nodes.forEach((n) => {
      if (
        n.label.toLowerCase().includes(query) ||
        (n.detail || '').toLowerCase().includes(query) ||
        (n.pearl || '').toLowerCase().includes(query) ||
        (n.example || '').toLowerCase().includes(query)
      ) {
        s.add(n.id);
      }
    });
    return s;
  }, [layout.nodes, query]);

  const directChildren = useMemo(
    () => (selected ? layout.nodes.filter((n) => n.parentId === selected.id) : []),
    [layout.nodes, selected]
  );

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const collapseAllBranches = () => {
    const next = new Set<string>();
    (data.children || []).forEach((b) => {
      if (b.children?.length) next.add(b.id);
    });
    setCollapsed(next);
  };

  const handleAddChild = () => {
    if (!onChange || !selected || !newLabel.trim()) return;
    const child: MindMapNode = {
      id: 'node-' + Date.now().toString(36),
      label: newLabel.trim(),
      detail: newDetail.trim() || (fa ? 'توضیح تکمیلی را اینجا وارد کنید.' : 'Add explanation here.'),
      example: newExample.trim() || undefined,
      color: selected.color,
    };
    onChange(addChildToMindMap(data, selected.id, child));
    setNewLabel('');
    setNewDetail('');
    setNewExample('');
    setCollapsed((prev) => {
      const n = new Set(prev);
      n.delete(selected.id);
      return n;
    });
    setSelectedId(child.id);
  };

  const handleDeleteNode = () => {
    if (!onChange || !selected || selected.id === data.id) return;
    onChange(deleteMindMapNode(data, selected.id));
    setSelectedId(data.id);
  };

  const handleUpdatePatch = (patch: Partial<Pick<MindMapNode, 'label' | 'detail' | 'pearl' | 'example'>>) => {
    if (!onChange || !selected) return;
    onChange(updateMindMapNode(data, selected.id, patch));
  };

  const nodeW = (depth: number) => (depth === 0 ? 228 : depth === 1 ? 202 : 190);
  const nodeH = (depth: number) => (depth === 0 ? 82 : depth === 1 ? 74 : 68);

  return (
    <div className={'mm-shell' + (expanded ? ' mm-fullscreen' : '')}>
      <div className="mm-toolbar">
        <div className="row" style={{ margin: 0, gap: 6 }}>
          <span className="mm-meta tabular">
            {totalNodes} {fa ? 'گره علمی' : 'nodes'}
          </span>
          <button className="btn sm" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.14).toFixed(2)))} aria-label="Zoom in">
            <ZoomIn size={14} />
          </button>
          <button className="btn sm" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.14).toFixed(2)))} aria-label="Zoom out">
            <ZoomOut size={14} />
          </button>
          <button className="btn sm" onClick={() => setCollapsed(new Set())} title={fa ? 'باز کردن همه شاخه‌ها' : 'Expand all'}>
            <ChevronsUpDown size={14} />
          </button>
          <button className="btn sm" onClick={collapseAllBranches} title={fa ? 'بستن زیرشاخه‌ها' : 'Collapse branches'}>
            <ChevronsDownUp size={14} />
          </button>
          <button className="btn sm" onClick={() => { setZoom(0.78); setPan({ x: 0, y: 0 }); }} aria-label="Reset view">
            <RotateCcw size={14} />
          </button>
          <button className="btn sm" onClick={() => setExpanded((v) => !v)} aria-label="Toggle fullscreen">
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>

        <div className="mm-search-box">
          <Search size={13} />
          <input
            dir="auto"
            placeholder={fa ? 'جستجو در نقشه...' : 'Search nodes...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {query && <span className="tabular">{matchIds.size}</span>}
        </div>

        {onGenerateAI && (
          <div className="mm-ai-bar">
            <input
              dir="auto"
              placeholder={fa ? 'ساخت مایندمپ مفصل با AI...' : 'AI deep mind map topic...'}
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
            />
            <button
              className="btn primary sm"
              disabled={generating || !aiTopic.trim()}
              onClick={async () => {
                await onGenerateAI(aiTopic.trim());
                setAiTopic('');
              }}
            >
              <Sparkles size={14} />
              {generating ? (fa ? 'در حال ساخت...' : 'Building...') : (fa ? 'ساخت عمیق با AI' : 'Generate')}
            </button>
          </div>
        )}
      </div>

      <div className="mm-workspace">
        <div
          className="mm-canvas-wrap"
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              setZoom((z) => Math.max(0.4, Math.min(1.8, +(z + (e.deltaY < 0 ? 0.08 : -0.08)).toFixed(2))));
            }
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d) return;
            setPan({ x: d.px + (e.clientX - d.x), y: d.py + (e.clientY - d.y) });
          }}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerLeave={() => { dragRef.current = null; }}
        >
          <div
            className="mm-canvas"
            style={{
              width: layout.width,
              height: layout.height,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <svg
              className="mm-svg"
              width={layout.width}
              height={layout.height}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              aria-hidden
            >
              {layout.edges.map((e) => {
                const mx = (e.x1 + e.x2) / 2;
                const d = `M ${e.x1} ${e.y1} C ${mx} ${e.y1}, ${mx} ${e.y2}, ${e.x2} ${e.y2}`;
                return (
                  <g key={`${e.from}-${e.to}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={e.color}
                      strokeOpacity={e.depth === 1 ? 0.16 : 0.08}
                      strokeWidth={e.depth === 1 ? 8 : 5}
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={e.color}
                      strokeOpacity={e.depth === 1 ? 0.85 : 0.56}
                      strokeWidth={e.depth === 1 ? 2.8 : 1.9}
                      strokeLinecap="round"
                    />
                    <circle cx={e.x2} cy={e.y2} r={e.depth === 1 ? 4 : 3} fill={e.color} />
                  </g>
                );
              })}
            </svg>

            {layout.nodes.map((n) => {
              const w = nodeW(n.depth);
              const h = nodeH(n.depth);
              const isSel = selected?.id === n.id;
              const isCollapsed = collapsed.has(n.id);
              const isHit = matchIds.has(n.id);
              const isDim = query && !isHit;
              const preview = (n.detail || '').trim();
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`mm-node mm-d${Math.min(n.depth, 2)}${isSel ? ' sel' : ''}${isHit ? ' hit' : ''}${isDim ? ' dim' : ''}`}
                  style={{
                    left: n.x - w / 2,
                    top: n.y - h / 2,
                    width: w,
                    minHeight: h,
                    ['--nc' as any]: n.color,
                  }}
                >
                  <div className="mm-node-head">
                    <span className="mm-node-label" dir="auto">{n.label}</span>
                    {n.hasChildren && n.depth > 0 && (
                      <span
                        className="mm-collapse-toggle"
                        role="button"
                        tabIndex={0}
                        aria-label={isCollapsed ? 'Expand branch' : 'Collapse branch'}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          toggleCollapse(n.id);
                        }}
                        onKeyDown={(ev) => {
                          if (ev.key === 'Enter' || ev.key === ' ') {
                            ev.stopPropagation();
                            toggleCollapse(n.id);
                          }
                        }}
                      >
                        {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                      </span>
                    )}
                  </div>
                  {preview && preview !== n.label && (
                    <span className="mm-node-preview" dir="auto">
                      {preview.slice(0, 56)}{preview.length > 56 ? '…' : ''}
                    </span>
                  )}
                  <div className="mm-node-meta">
                    {n.hasChildren && <span className="tabular">{n.childCount} {fa ? 'شاخه' : 'sub'}</span>}
                    {n.pearl && <span className="mm-badge-pearl"><Lightbulb size={10} /> {fa ? 'نکته' : 'Pearl'}</span>}
                    {n.example && <span className="mm-badge-ex">{fa ? 'مثال' : 'Ex'}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {selected && (
          <aside className="mm-inspector">
            <div className="row between" style={{ margin: 0 }}>
              <span className="mm-depth-label">
                {selected.depth === 0
                  ? (fa ? 'مفهوم مرکزی' : 'Core concept')
                  : selected.depth === 1
                  ? (fa ? 'شاخه اصلی' : 'Main branch')
                  : (fa ? 'زیرمفهوم تفصیلی' : 'Detailed sub-concept')}
              </span>
              {onChange && selected.id !== data.id && (
                <button className="btn sm danger" onClick={handleDeleteNode} aria-label="Delete node">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <h4 dir="auto" style={{ color: selected.color }}>{selected.label}</h4>

            {onChange ? (
              <textarea
                dir="auto"
                rows={4}
                value={selected.detail}
                onChange={(e) => handleUpdatePatch({ detail: e.target.value })}
              />
            ) : (
              <p dir="auto" className="mm-detail">{selected.detail}</p>
            )}

            {(selected.pearl || onChange) && (
              <div className="mm-pearl" dir="auto">
                <small><Lightbulb size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /> {fa ? 'نکته طلایی / فرمول / عدد کلیدی' : 'Key pearl / formula'}</small>
                {onChange ? (
                  <input
                    dir="auto"
                    value={selected.pearl || ''}
                    placeholder={fa ? 'افزودن نکته طلایی یا فرمول...' : 'Add key pearl...'}
                    onChange={(e) => handleUpdatePatch({ pearl: e.target.value })}
                    style={{ background: 'transparent', border: 0, color: 'inherit', padding: '2px 0', width: '100%' }}
                  />
                ) : (
                  <div>{selected.pearl}</div>
                )}
              </div>
            )}

            {(selected.example || onChange) && (
              <div className="mm-example" dir="auto">
                <small>{fa ? 'مثال عملی / بالینی' : 'Practical / clinical example'}</small>
                {onChange ? (
                  <input
                    dir="auto"
                    value={selected.example || ''}
                    placeholder={fa ? 'افزودن مثال واقعی...' : 'Add concrete example...'}
                    onChange={(e) => handleUpdatePatch({ example: e.target.value })}
                    style={{ background: 'transparent', border: 0, color: 'inherit', padding: '2px 0', width: '100%' }}
                  />
                ) : (
                  <div>{selected.example}</div>
                )}
              </div>
            )}

            {directChildren.length > 0 && (
              <div className="mm-children-list">
                <small className="muted">{fa ? `زیرشاخه‌ها (${directChildren.length})` : `Sub-branches (${directChildren.length})`}</small>
                {directChildren.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="mm-child-jump"
                    onClick={() => setSelectedId(ch.id)}
                  >
                    <span dir="auto">{ch.label}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="row" style={{ margin: '4px 0' }}>
              <button
                className="btn sm primary"
                onClick={() =>
                  openAIDock({
                    contextTitle: selected.label,
                    context: `Mind map node: ${selected.label}\nDetail: ${selected.detail}\nPearl: ${selected.pearl || ''}\nExample: ${selected.example || ''}`,
                    prompt: fa ? `مفهوم «${selected.label}» را عمیق‌تر و با ۲ مثال بالینی/عملی و جدول مقایسه توضیح بده.` : `Explain "${selected.label}" deeply with 2 practical examples and a comparison table.`,
                    system,
                    autoSend: true,
                  })
                }
              >
                <Sparkles size={13} />
                {fa ? 'توضیح عمیق AI' : 'Deep AI'}
              </button>
              <button
                className="btn sm"
                onClick={() =>
                  openAIDock({
                    contextTitle: selected.label,
                    context: `Mind map node: ${selected.label}`,
                    prompt: fa ? `آخرین یافته‌ها و گایدلاین‌های معتبر درباره «${selected.label}» را جستجو و خلاصه کن.` : `Search latest evidence on "${selected.label}".`,
                    system,
                    useWebSearch: true,
                    autoSend: true,
                  })
                }
              >
                <Globe size={13} />
                {fa ? 'یافته‌های وب' : 'Web'}
              </button>
            </div>

            {onChange && (
              <div className="mm-add-child">
                <small className="muted">{fa ? 'افزودن زیرشاخه جدید' : 'Add child branch'}</small>
                <input
                  dir="auto"
                  placeholder={fa ? 'عنوان زیرشاخه' : 'New sub-node title'}
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                />
                <input
                  dir="auto"
                  placeholder={fa ? 'توضیح علمی کوتاه' : 'Short explanation'}
                  value={newDetail}
                  onChange={(e) => setNewDetail(e.target.value)}
                />
                <input
                  dir="auto"
                  placeholder={fa ? 'مثال عملی (اختیاری)' : 'Example (optional)'}
                  value={newExample}
                  onChange={(e) => setNewExample(e.target.value)}
                />
                <button className="btn sm" onClick={handleAddChild} disabled={!newLabel.trim()}>
                  <Plus size={14} />
                  {fa ? 'افزودن گره' : 'Add node'}
                </button>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
