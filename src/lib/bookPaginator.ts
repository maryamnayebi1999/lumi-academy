export interface BookChapter {
  title: string;
  pageIndex: number;
}

export interface BookPage {
  index: number;
  kind: 'cover' | 'content' | 'summary';
  chapterTitle: string;
  markdown: string;
}

export interface PaginatedBook {
  pages: BookPage[];
  chapters: BookChapter[];
}

export interface BookLessonInput {
  title: string;
  description?: string;
  content?: string;
  objectives?: string[];
  keyPoints?: string[];
  references?: string[];
}

/**
 * Splits Markdown into atomic blocks (headings, tables, fenced code/chart/diagram blocks,
 * images, lists, blockquotes, paragraphs) so visual elements are NEVER cut in half across book pages.
 */
export function splitMarkdownBlocks(markdown: string): string[] {
  const lines = String(markdown || '').replace(/\r/g, '').split('\n');
  const blocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced block (```chart, ```diagram, ```python, etc.)
    if (line.trim().startsWith('```')) {
      const buf: string[] = [line];
      i++;
      while (i < lines.length) {
        buf.push(lines[i]);
        if (lines[i].trim().startsWith('```')) {
          i++;
          break;
        }
        i++;
      }
      blocks.push(buf.join('\n'));
      continue;
    }

    // Markdown Table (keep entire table together on one page)
    if (/^\|.+\|\s*$/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const buf: string[] = [line, lines[i + 1]];
      i += 2;
      while (i < lines.length && /^\|.+\|\s*$/.test(lines[i])) {
        buf.push(lines[i++]);
      }
      blocks.push(buf.join('\n'));
      continue;
    }

    // Image figure
    if (/^!\[[^\]]*\]\([^)\s]+\)\s*$/.test(line.trim())) {
      blocks.push(line.trim());
      i++;
      continue;
    }

    // Heading
    if (/^#{1,4}\s+/.test(line)) {
      blocks.push(line);
      i++;
      continue;
    }

    // List (group consecutive bullets up to 6 items per block so long lists paginate cleanly)
    if (/^\s*([-*]|\d+[.)])\s+/.test(line)) {
      const buf: string[] = [];
      let count = 0;
      while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i]) && count < 6) {
        buf.push(lines[i++]);
        count++;
      }
      blocks.push(buf.join('\n'));
      continue;
    }

    // Blockquote
    if (/^>\s+/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s+/.test(lines[i])) {
        buf.push(lines[i++]);
      }
      blocks.push(buf.join('\n'));
      continue;
    }

    // Horizontal rule
    if (/^-{3,}$/.test(line.trim())) {
      blocks.push(line.trim());
      i++;
      continue;
    }

    // Paragraph (single non-empty line or joined lines until blank/block marker)
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^\s*([-*]|\d+[.)])\s+/.test(lines[i]) &&
      !/^>\s+/.test(lines[i]) &&
      !/^\|.+\|\s*$/.test(lines[i]) &&
      !/^!\[[^\]]*\]\([^)\s]+\)\s*$/.test(lines[i].trim())
    ) {
      buf.push(lines[i++]);
    }
    blocks.push(buf.join('\n'));
  }

  return blocks;
}

function estimateBlockWeight(block: string): number {
  const trimmed = block.trim();
  if (/^```(chart|diagram)/i.test(trimmed)) return 360;
  if (/^```/.test(trimmed)) return 260 + Math.min(260, trimmed.split('\n').length * 22);
  if (/^!\[[^\]]*\]\(/.test(trimmed)) return 300;
  if (/^\|.+\|/.test(trimmed)) {
    const rows = trimmed.split('\n').length;
    return Math.min(540, 120 + rows * 44);
  }
  if (/^#{1,2}\s+/.test(trimmed)) return 110;
  if (/^#{3,4}\s+/.test(trimmed)) return 75;
  if (/^-{3,}$/.test(trimmed)) return 25;
  return Math.max(55, Math.min(480, Math.ceil(trimmed.length * 0.72)));
}

/**
 * Turns a lesson record into realistic multi-page book spreads with:
 * - Page 0: Dedicated Title / Cover Page + Objectives
 * - Content pages: Cleanly grouped blocks, starting a new page when budget is full or on major chapters
 * - Final page: Key Takeaways & References (when present)
 */
export function paginateLessonIntoBook(
  lesson: BookLessonInput,
  pageBudget = 680
): PaginatedBook {
  const safeBudget = Math.max(420, Math.min(1100, pageBudget));
  const pages: BookPage[] = [];
  const chapters: BookChapter[] = [];

  // Cover page
  const coverTitle = lesson.title || 'Untitled Chapter';
  pages.push({
    index: 0,
    kind: 'cover',
    chapterTitle: coverTitle,
    markdown: lesson.description || '',
  });
  chapters.push({ title: coverTitle, pageIndex: 0 });

  const blocks = splitMarkdownBlocks(lesson.content || '');
  let curBlocks: string[] = [];
  let curWeight = 0;
  let activeChapter = coverTitle;

  const flush = () => {
    if (curBlocks.length === 0) return;
    // Don't leave a lone heading orphaned at the bottom of a page
    const idx = pages.length;
    pages.push({
      index: idx,
      kind: 'content',
      chapterTitle: activeChapter,
      markdown: curBlocks.join('\n\n'),
    });
    curBlocks = [];
    curWeight = 0;
  };

  for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
    const block = blocks[bIdx];
    const trimmed = block.trim();
    const isMajorHeading = /^#{1,2}\s+/.test(trimmed);
    const weight = estimateBlockWeight(block);

    if (isMajorHeading) {
      const headingText = trimmed.replace(/^#{1,2}\s+/, '').trim();
      // Start a new page if the current page already has meaningful content (> 42% full)
      if (curBlocks.length > 0 && curWeight > safeBudget * 0.42) {
        flush();
      }
      // Look ahead: avoid putting a heading on the page if the very next block won't fit with it
      const nextWeight = bIdx + 1 < blocks.length ? estimateBlockWeight(blocks[bIdx + 1]) : 0;
      if (curBlocks.length > 0 && curWeight + weight + Math.min(nextWeight, 220) > safeBudget) {
        flush();
      }
      activeChapter = headingText;
      chapters.push({ title: headingText, pageIndex: pages.length });
    } else if (curBlocks.length > 0 && curWeight + weight > safeBudget) {
      flush();
    }

    curBlocks.push(block);
    curWeight += weight;

    // If a single block (like a giant table or chart) fills most of a page, give it breathing room
    if (weight >= safeBudget * 0.85) {
      flush();
    }
  }
  flush();

  const hasSummary =
    (Array.isArray(lesson.keyPoints) && lesson.keyPoints.length > 0) ||
    (Array.isArray(lesson.references) && lesson.references.length > 0);
  if (hasSummary) {
    const summaryIdx = pages.length;
    pages.push({
      index: summaryIdx,
      kind: 'summary',
      chapterTitle: 'جمع‌بندی و منابع',
      markdown: '',
    });
    chapters.push({ title: 'جمع‌بندی و منابع', pageIndex: summaryIdx });
  }

  return { pages, chapters };
}

export interface InkPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface InkStroke {
  tool: 'pen' | 'highlighter' | 'eraser';
  color: string;
  width: number;
  points: InkPoint[];
}

/**
 * Downsamples ink points slightly so vector drawings remain smooth yet ultra-compact
 * for both localStorage and Firestore cloud sync.
 */
export function compactStrokePoints(points: InkPoint[], minDist = 0.0035): InkPoint[] {
  if (points.length <= 2) return points;
  const out: InkPoint[] = [{ x: +points[0].x.toFixed(4), y: +points[0].y.toFixed(4) }];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = out[out.length - 1];
    const p = points[i];
    if (Math.hypot(p.x - prev.x, p.y - prev.y) >= minDist) {
      out.push({ x: +p.x.toFixed(4), y: +p.y.toFixed(4) });
    }
  }
  const last = points[points.length - 1];
  out.push({ x: +last.x.toFixed(4), y: +last.y.toFixed(4) });
  return out;
}
