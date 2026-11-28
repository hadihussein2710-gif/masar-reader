const SPACE = /[\p{Zs}\t]+/gu;
const PAGE = /^\[\[(?:page|صفحة)(?:\s+(.+?))?\]\]$/iu;
const HEADING = /^(#{1,6})[\t ]+(.+?)\s*$/u;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/u;

export function parseDocument(source) {
  const pages = [];
  let page = { label: '', blocks: [] };
  let paragraph = [];
  let fence = null;
  let code = [];
  const flush = () => {
    if (paragraph.length) {
      page.blocks.push({ type: 'paragraph', text: paragraph.join('\n') });
      paragraph = [];
    }
  };
  const flushCode = () => {
    page.blocks.push({ type: 'code', text: code.join('\n') });
    code = [];
    fence = null;
  };
  const finish = () => {
    flush();
    if (page.blocks.length) pages.push(page);
  };
  const lines = source.replace(/^\uFEFF/u, '').replace(/\r\n?/gu, '\n').split(/(\f|\n)/u);
  for (let i = 0; i < lines.length; i += 2) {
    const raw = lines[i];
    const line = raw.trim();
    const separator = lines[i + 1];
    const matchFence = FENCE.exec(raw);
    if (fence) {
      if (matchFence && matchFence[1][0] === fence[0] &&
          matchFence[1].length >= fence.length && !matchFence[2].trim()) flushCode();
      else code.push(raw + (separator === '\f' ? '\f' : ''));
    } else {
      const pageMatch = PAGE.exec(line);
      const heading = HEADING.exec(line);
      if (pageMatch) {
        finish();
        page = { label: (pageMatch[1] ?? '').replace(SPACE, ' ').trim(), blocks: [] };
      } else if (matchFence) {
        flush();
        fence = matchFence[1];
      } else if (heading) {
        flush();
        const headingText = heading[2].replace(/[\t ]+#+$/u, '').trim();
        page.blocks.push({ type: 'heading', level: heading[1].length, text: headingText || heading[2] });
      } else if (!line) {
        flush();
      } else {
        paragraph.push(raw.trimEnd());
      }
      if (separator === '\f' && !fence) { finish(); page = { label: '', blocks: [] }; }
    }
  }
  if (fence) flushCode();
  finish();
  return pages.map((item, pageIndex) => {
    const parents = [];
    return {
      label: item.label, id: 'page-' + (pageIndex + 1),
      blocks: item.blocks.map((block, blockIndex) => {
        if (block.type !== 'heading') return block;
        while (parents.length && parents.at(-1) >= block.level) parents.pop();
        parents.push(block.level);
        return { ...block, depth: Math.min(2 + parents.length, 6), id: 'heading-' + (pageIndex + 1) + '-' + (blockIndex + 1) };
      })
    };
  });
}
