export interface MindMapNode {
  id: string;
  label: string;
  detail: string;
  color?: string;
  pearl?: string;
  children?: MindMapNode[];
}

export interface LayoutNode {
  id: string;
  label: string;
  detail: string;
  pearl?: string;
  color: string;
  depth: number;
  x: number;
  y: number;
  parentId: string | null;
  branchIndex: number;
  hasChildren: boolean;
  childCount: number;
}

export interface LayoutEdge {
  from: string;
  to: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  depth: number;
}

const BRANCH_PALETTE = ['#7f8cff', '#e7a8db', '#59d6f2', '#e0c080', '#9be3ff', '#b58cff'];

export function computeMindMapLayout(
  root: MindMapNode,
  collapsedIds: Set<string> = new Set(),
  centerX = 520,
  centerY = 340
): { nodes: LayoutNode[]; edges: LayoutEdge[]; width: number; height: number } {
  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];

  const rootChildren = root.children || [];
  nodes.push({
    id: root.id,
    label: root.label,
    detail: root.detail,
    pearl: root.pearl,
    color: root.color || '#b89aff',
    depth: 0,
    x: centerX,
    y: centerY,
    parentId: null,
    branchIndex: -1,
    hasChildren: rootChildren.length > 0,
    childCount: rootChildren.length,
  });

  if (collapsedIds.has(root.id) || rootChildren.length === 0) {
    return { nodes, edges, width: centerX * 2, height: centerY * 2 };
  }

  // Split main branches symmetrically on left and right halves for readable horizontal tree flow
  const rightCount = Math.ceil(rootChildren.length / 2);
  const rightBranches = rootChildren.slice(0, rightCount);
  const leftBranches = rootChildren.slice(rightCount);

  const countVisibleLeaves = (node: MindMapNode): number => {
    if (!node.children || node.children.length === 0 || collapsedIds.has(node.id)) return 1;
    return node.children.reduce((acc, c) => acc + countVisibleLeaves(c), 0);
  };

  const levelGapX = 240;
  const leafStepY = 74;

  const layoutSide = (branches: MindMapNode[], side: 1 | -1, startBranchIdx: number) => {
    const totalLeaves = branches.reduce((acc, b) => acc + countVisibleLeaves(b), 0);
    const totalHeight = Math.max(220, (totalLeaves - 1) * leafStepY);
    let cursorY = centerY - totalHeight / 2;

    const place = (node: MindMapNode, depth: number, parent: LayoutNode, color: string, branchIdx: number) => {
      const spanLeaves = countVisibleLeaves(node);
      const spanHeight = (spanLeaves - 1) * leafStepY;
      const nodeY = cursorY + spanHeight / 2;
      const nodeX = centerX + side * depth * levelGapX;

      const placed: LayoutNode = {
        id: node.id,
        label: node.label,
        detail: node.detail,
        pearl: node.pearl,
        color,
        depth,
        x: nodeX,
        y: nodeY,
        parentId: parent.id,
        branchIndex: branchIdx,
        hasChildren: Boolean(node.children && node.children.length > 0),
        childCount: node.children?.length || 0,
      };
      nodes.push(placed);
      edges.push({
        from: parent.id,
        to: placed.id,
        x1: parent.x,
        y1: parent.y,
        x2: placed.x,
        y2: placed.y,
        color,
        depth,
      });

      if (node.children && node.children.length > 0 && !collapsedIds.has(node.id)) {
        for (const child of node.children) {
          place(child, depth + 1, placed, color, branchIdx);
        }
      } else {
        cursorY += leafStepY;
      }
    };

    branches.forEach((b, i) => {
      const bi = startBranchIdx + i;
      const color = b.color || BRANCH_PALETTE[bi % BRANCH_PALETTE.length];
      place(b, 1, nodes[0], color, bi);
    });
  };

  layoutSide(rightBranches, 1, 0);
  if (leftBranches.length > 0) layoutSide(leftBranches, -1, rightCount);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - 130);
    maxX = Math.max(maxX, n.x + 130);
    minY = Math.min(minY, n.y - 60);
    maxY = Math.max(maxY, n.y + 60);
  }
  const padX = Math.max(0, -minX + 30);
  const padY = Math.max(0, -minY + 30);
  if (padX > 0 || padY > 0) {
    for (const n of nodes) {
      n.x += padX;
      n.y += padY;
    }
    for (const e of edges) {
      e.x1 += padX;
      e.y1 += padY;
      e.x2 += padX;
      e.y2 += padY;
    }
  }

  return {
    nodes,
    edges,
    width: Math.max(1040, Math.ceil(maxX + padX + 40)),
    height: Math.max(540, Math.ceil(maxY + padY + 40)),
  };
}

export function countMindMapNodes(root: MindMapNode): number {
  return 1 + (root.children || []).reduce((sum, c) => sum + countMindMapNodes(c), 0);
}

export function addChildToMindMap(root: MindMapNode, parentId: string, child: MindMapNode): MindMapNode {
  if (root.id === parentId) {
    return { ...root, children: [...(root.children || []), child] };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => addChildToMindMap(c, parentId, child)),
  };
}

export function updateMindMapNode(
  root: MindMapNode,
  nodeId: string,
  patch: Partial<Pick<MindMapNode, 'label' | 'detail' | 'pearl'>>
): MindMapNode {
  if (root.id === nodeId) {
    return { ...root, ...patch };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => updateMindMapNode(c, nodeId, patch)),
  };
}

export function deleteMindMapNode(root: MindMapNode, nodeId: string): MindMapNode {
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.filter((c) => c.id !== nodeId).map((c) => deleteMindMapNode(c, nodeId)),
  };
}

export type QuizKind = 'mcq' | 'tf' | 'short' | 'case' | 'ordering' | 'osce' | 'fill';

export interface QuizEvalResult {
  correct: boolean;
  ratio: number; // 0..1
  feedback?: string;
}

export function evaluateOrderingAnswer(correctSteps: string[], userSteps: string[]): QuizEvalResult {
  if (!correctSteps.length || correctSteps.length !== userSteps.length) {
    return { correct: false, ratio: 0 };
  }
  let matches = 0;
  for (let i = 0; i < correctSteps.length; i++) {
    if (correctSteps[i] === userSteps[i]) matches++;
  }
  const ratio = matches / correctSteps.length;
  return { correct: matches === correctSteps.length, ratio };
}

export function evaluateRubricChecklist(rubricCount: number, checkedIndices: number[]): QuizEvalResult {
  if (rubricCount <= 0) return { correct: true, ratio: 1 };
  const uniqueChecked = new Set(checkedIndices.filter((i) => i >= 0 && i < rubricCount));
  const ratio = uniqueChecked.size / rubricCount;
  return { correct: ratio >= 0.7, ratio };
}

export function evaluateFillBlank(expected: string, actual: string): QuizEvalResult {
  const norm = (s: string) => s.trim().toLowerCase().replace(/[\s.,،؛!?؟]+/g, ' ');
  const e = norm(expected);
  const a = norm(actual);
  if (!e || !a) return { correct: false, ratio: 0 };
  if (a === e || a.includes(e) || (e.length >= 4 && e.includes(a) && a.length >= e.length * 0.7)) {
    return { correct: true, ratio: 1 };
  }
  return { correct: false, ratio: 0 };
}

export function computeLevelFromXP(xp: number): {
  level: number;
  currentLevelXP: number;
  nextLevelXP: number;
  progress: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const perLevel = 250;
  const level = Math.floor(safeXp / perLevel) + 1;
  const currentLevelXP = safeXp % perLevel;
  return {
    level,
    currentLevelXP,
    nextLevelXP: perLevel,
    progress: currentLevelXP / perLevel,
  };
}

export interface MatchTile {
  id: string;
  pairId: string;
  kind: 'front' | 'back';
  text: string;
  matched: boolean;
}

export function buildMatchBoard(
  items: Array<{ id: string; front: string; back: string }>,
  maxPairs = 6,
  seedOffset = 0
): MatchTile[] {
  const picked = items.slice(0, maxPairs);
  const tiles: MatchTile[] = [];
  for (const it of picked) {
    tiles.push({ id: `f-${it.id}`, pairId: it.id, kind: 'front', text: it.front, matched: false });
    tiles.push({ id: `b-${it.id}`, pairId: it.id, kind: 'back', text: it.back, matched: false });
  }
  // Deterministic swap-based shuffle when seedOffset is provided, otherwise random
  let s = seedOffset || Math.floor(Math.random() * 100000) + 1;
  const nextRand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

export function isMatchPair(a: MatchTile, b: MatchTile): boolean {
  return a.id !== b.id && a.pairId === b.pairId && a.kind !== b.kind;
}
