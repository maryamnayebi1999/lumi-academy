import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFallbackMindMap,
  extractLessonImageQuery,
  extractPlainSummaryFromBrokenJson,
  stripLeakedCodeOrJson,
} from './lessonSanitizer';

test('stripLeakedCodeOrJson unwraps accidental markdown outer fence', () => {
  const input = '```markdown\n## عنوان درس\nمتن علمی کامل درباره دیابت\n```';
  const out = stripLeakedCodeOrJson(input);
  assert.equal(out.includes('```'), false);
  assert.equal(out.includes('## عنوان درس'), true);
});

test('stripLeakedCodeOrJson extracts readable text from JSON wrapper and removes raw json code blocks', () => {
  const wrapped = JSON.stringify({
    title: 'ECG Guide',
    content: '## نوار قلب\nتوضیح کامل موج P و QRS\n```json\n{"type":"flow","title":"الگوریتم STEMI","steps":[{"title":"تشخیص","detail":"صعود ST"}]}\n```',
  });
  const out = stripLeakedCodeOrJson(wrapped);
  assert.equal(out.includes('## نوار قلب'), true);
  assert.equal(out.includes('```json'), false);
  assert.equal(out.includes('الگوریتم STEMI'), true);
});

test('stripLeakedCodeOrJson removes dangling unclosed code fence at truncation point', () => {
  const raw = '## مدیریت شوک سپتیک\nبسته ساعت اول شامل لاکتات و کشت خون است.\n```diagram\n{"title":"Shock","steps":[{"title":"ABC"';
  const out = stripLeakedCodeOrJson(raw);
  assert.equal(out.includes('```'), false);
  assert.equal(out.includes('شوک سپتیک'), true);
});

test('extractPlainSummaryFromBrokenJson pulls readable title and steps', () => {
  const broken = '{"title":"درمان DKA","steps":[{"title":"مایع‌درمانی","detail":"نرمال سالین"},{"title":"پتاسیم","detail":"بررسی K قبل از انسولین"}]';
  const summary = extractPlainSummaryFromBrokenJson(broken);
  assert.equal(summary.includes('درمان DKA'), true);
  assert.equal(summary.includes('مایع‌درمانی'), true);
});

test('extractLessonImageQuery maps Persian radiology, ECG, and facial anatomy topics accurately', () => {
  assert.match(extractLessonImageQuery('آموزش تفسیر سی تی اسکن مغز', 'medicine'), /CT scan/i);
  assert.match(extractLessonImageQuery('تفسیر نوار قلب و آریتمی', 'medicine'), /ECG/i);
  assert.match(extractLessonImageQuery('آناتومی صورت و بوتاکس', 'aesthetic'), /facial arteries/i);
  assert.match(extractLessonImageQuery('سوختگی و فرمول پارکلند', 'medicine'), /burn depth/i);
});

test('buildFallbackMindMap builds a valid tree even with empty keyPoints', () => {
  const mm = buildFallbackMindMap('مبحث تستی', 'توضیح کوتاه', []);
  assert.equal(mm.id, 'root');
  assert.equal(mm.children.length >= 1, true);
});
