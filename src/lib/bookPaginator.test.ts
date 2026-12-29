import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { compactStrokePoints, paginateLessonIntoBook, splitMarkdownBlocks } from './bookPaginator';

describe('bookPaginator', () => {
  it('keeps Markdown tables and diagram blocks intact across pages', () => {
    const md = [
      '## 1. Intro',
      'Some explanatory text paragraph that introduces the chapter nicely.',
      '',
      '| Drug | Dose | Note |',
      '| --- | --- | --- |',
      '| A | 10 mg | First line |',
      '| B | 20 mg | Second line |',
      '',
      '```diagram',
      '{"type":"flow","title":"Algo","steps":[{"title":"Step 1","detail":"Check airway"}]}',
      '```',
      '',
      '## 2. Next Section',
      'Detailed follow-up notes and clinical reasoning across the section.',
    ].join('\n');

    const blocks = splitMarkdownBlocks(md);
    assert.ok(blocks.some((b) => b.startsWith('| Drug |') && b.includes('| B | 20 mg |')));
    assert.ok(blocks.some((b) => b.startsWith('```diagram') && b.endsWith('```')));

    const book = paginateLessonIntoBook({
      title: 'Test Textbook',
      description: 'Overview',
      content: md,
      keyPoints: ['Point 1'],
      references: ['Ref 1'],
    }, 520);

    assert.equal(book.pages[0].kind, 'cover');
    assert.equal(book.pages[book.pages.length - 1].kind, 'summary');
    assert.ok(book.pages.length >= 4);
    assert.ok(book.chapters.length >= 3);

    // Every table block must stay whole on a single page
    const tablePages = book.pages.filter((p) => p.markdown.includes('| Drug |'));
    assert.equal(tablePages.length, 1);
    assert.ok(tablePages[0].markdown.includes('| B | 20 mg |'));
  });

  it('compacts vector ink strokes without losing endpoints', () => {
    const pts = [
      { x: 0.1, y: 0.1 },
      { x: 0.1005, y: 0.1005 },
      { x: 0.25, y: 0.35 },
      { x: 0.5, y: 0.6 },
    ];
    const compacted = compactStrokePoints(pts);
    assert.equal(compacted.length, 3);
    assert.deepEqual(compacted[0], { x: 0.1, y: 0.1 });
    assert.deepEqual(compacted[2], { x: 0.5, y: 0.6 });
  });
});
