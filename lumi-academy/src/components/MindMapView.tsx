import { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Globe,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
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
  const [newLabel, setNewLabel] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const layout = useMemo(() => computeMindMapLayout(data, collapsed), [data, collapsed]);
  const selected = layout.nodes.find((n) => n.id === selectedId) || layout.nodes[0];
  const totalNodes = useMemo(() => countMindMapNodes(data), [data]);

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddChild = () => {
    if (!onChange || !selected || !newLabel.trim()) return;
    const child: MindMapNode = {
      id: 'node-' + Date.now().toString(36),
      label: newLabel.trim(),
      detail: newDetail.trim() || (fa ? 'توضیح تکمیلی را اینجا وارد کنید.' : 'Add explanation here.'),
      color: selected.color,
    };
    onChange(addChildToMindMap(data, selected.id, child));
    setNewLabel('');
    setNewDetail('');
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

  const handleUpdateDetail = (val: string) => {
    if (!onChange || !selected) return;
    onChange(updateMindMapNode(data, selected.id, { detail: val }));
  };

  const nodeW = (depth: number) => (depth === 0 ? 196 : depth === 1 ? 168 : 156);
  const nodeH = (depth: number) => (depth === 0 ? 64 : 50);

  return (
    <div className={'mm-shell' + (expanded ? ' mm-fullscreen' : '')}>
      <div className="mm-toolbar">
        <div className="row" style={{ margin: 0 }}>
          <span className="mm-meta">
            {totalNodes} {fa ? 'گره علمی' : 'nodes'}
          </span>
          <button className="btn sm" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))} aria-label="Zoom in">
            <ZoomIn size={15} />
          </button>
          <button className="btn sm" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))} aria-label="Zoom out">
            <ZoomOut size={15} />
          </button>
          <button className="btn sm" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} aria-label="Reset view">
            <RotateCcw size={15} />
          </button>
          <button className="btn sm" onClick={() => setExpanded((v) => !v)} aria-label="Toggle fullscreen">
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>

        {onGenerateAI && (
          <div className="mm-ai-bar">
            <input
              dir="auto"
              placeholder={fa ? 'ساخت مایندمپ با AI برای مبحث...' : 'AI Mind Map topic...'}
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
              {generating ? (fa ? 'در حال ساخت...' : 'Building...') : (fa ? 'ساخت با AI' : 'Generate')}
            </button>
          </div>
        )}
      </div>

      <div className="mm-workspace">
        <div
          className="mm-canvas-wrap"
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
                  <path
                    key={`${e.from}-${e.to}`}
                    d={d}
                    fill="none"
                    stroke={e.color}
                    strokeOpacity={e.depth === 1 ? 0.72 : 0.45}
                    strokeWidth={e.depth === 1 ? 2.6 : 1.7}
                  />
                );
              })}
            </svg>

            {layout.nodes.map((n) => {
              const w = nodeW(n.depth);
              const h = nodeH(n.depth);
              const isSel = selected?.id === n.id;
              const isCollapsed = collapsed.has(n.id);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`mm-node mm-d${Math.min(n.depth, 2)}${isSel ? ' sel' : ''}`}
                  style={{
                    left: n.x - w / 2,
                    top: n.y - h / 2,
                    width: w,
                    minHeight: h,
                    ['--nc' as any]: n.color,
                  }}
                >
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
                      {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {selected && (
          <aside className="mm-inspector">
            <div className="row between" style={{ margin: 0 }}>
              <span className="mm-depth-label">
                {selected.depth === 0 ? (fa ? 'مفهوم مرکزی' : 'Core concept') : selected.depth === 1 ? (fa ? 'شاخه اصلی' : 'Main branch') : (fa ? 'زیرمفهوم علمی' : 'Sub-concept')}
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
                onChange={(e) => handleUpdateDetail(e.target.value)}
              />
            ) : (
              <p dir="auto" className="mm-detail">{selected.detail}</p>
            )}
            {selected.pearl && (
              <div className="mm-pearl" dir="auto">
                <small>{fa ? 'نکته طلایی / فرمول' : 'Key pearl / formula'}</small>
                <div>{selected.pearl}</div>
              </div>
            )}

            <div className="row">
              <button
                className="btn sm primary"
                onClick={() =>
                  openAIDock({
                    contextTitle: selected.label,
                    context: `Mind map node: ${selected.label}\nDetail: ${selected.detail}`,
                    prompt: fa ? `مفهوم «${selected.label}» را عمیق‌تر و با یک مثال بالینی/عملی و جدول خلاصه توضیح بده.` : `Explain "${selected.label}" deeply with a practical example and summary table.`,
                    system,
                    autoSend: true,
                  })
                }
              >
                <Sparkles size={14} />
                {fa ? 'توضیح AI' : 'Explain with AI'}
              </button>
              <button
                className="btn sm"
                onClick={() =>
                  openAIDock({
                    contextTitle: selected.label,
                    context: `Mind map node: ${selected.label}`,
                    prompt: fa ? `آخرین شواهد، گایدلاین‌ها یا منابع معتبر اینترنتی درباره «${selected.label}» را جستجو و خلاصه کن.` : `Search latest evidence and guidelines on "${selected.label}" and summarize.`,
                    system,
                    useWebSearch: true,
                    autoSend: true,
                  })
                }
              >
                <Globe size={14} />
                {fa ? 'جستجو در وب' : 'Web search'}
              </button>
            </div>

            {onChange && (
              <div className="mm-add-child">
                <small className="muted">{fa ? 'افزودن زیرشاخه به این گره' : 'Add child branch'}</small>
                <input
                  dir="auto"
                  placeholder={fa ? 'عنوان زیرشاخه جدید' : 'New sub-node title'}
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                />
                <input
                  dir="auto"
                  placeholder={fa ? 'توضیح کوتاه (اختیاری)' : 'Short note (optional)'}
                  value={newDetail}
                  onChange={(e) => setNewDetail(e.target.value)}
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
