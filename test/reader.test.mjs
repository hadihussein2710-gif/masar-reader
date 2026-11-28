import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDocument } from '../src/reader.mjs';

test('plain Arabic text preserves punctuation, order, and paragraphs', () => {
  const [page] = parseDocument('\uFEFFسؤال؟\r\nالسطر التالي.\r\n\r\nفقرة ثانية.');
  assert.deepEqual(page.blocks, [
    {type:'paragraph', text:'سؤال؟\nالسطر التالي.'},
    {type:'paragraph', text:'فقرة ثانية.'}
  ]);
});

test('recognizes explicit page markers in Arabic and English and form feeds', () => {
  const pages = parseDocument('[[صفحة ٧]]\nأ\fب\n[[PAGE ix]]\nج\n[[page]]\nد');
  assert.deepEqual(pages.map(page => page.label), ['٧', '', 'ix', '']);
  assert.deepEqual(pages.map(page => page.blocks[0].text), ['أ', 'ب', 'ج', 'د']);
});

test('normalizes heading levels without gaps even if Markdown jumps a level', () => {
  const [page] = parseDocument('### عنوان أول\n##### فرع\n###### أعمق\n# عنوان جديد ###\n## فرع جديد');
  assert.deepEqual(page.blocks.map(block => block.depth), [3, 4, 5, 3, 4]);
  assert.equal(page.blocks[3].text, 'عنوان جديد');
});

test('caps document headings at h6 and generates unique anchors', () => {
  const pages = parseDocument([1,2,3,4,5,6].map(level => '#'.repeat(level) + ' مكرّر').join('\n') + '\f# مكرّر');
  assert.deepEqual(pages[0].blocks.map(block => block.depth), [3,4,5,6,6,6]);
  const ids = pages.flatMap(page => [page.id, ...page.blocks.map(block => block.id)]);
  assert.equal(new Set(ids).size, ids.length);
});

test('does not interpret markers or headings in fenced code', () => {
  const [page] = parseDocument('```txt\n# example\n[[page 9]]\n```\n# Title');
  assert.deepEqual(page.blocks[0], {type:'code', text:'# example\n[[page 9]]'});
  assert.equal(page.blocks[1].text, 'Title');
});

test('discards only empty pages and never parses raw HTML as markup', () => {
  assert.deepEqual(parseDocument(' \n\f\n[[page x]]\n'), []);
  const [page] = parseDocument('[[page a]]\n[[page b]]\n<img onerror="alert(1)">');
  assert.equal(page.label, 'b');
  assert.equal(page.blocks[0].text, '<img onerror="alert(1)">');
});
