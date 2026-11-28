'use strict';
const byId = (id) => document.getElementById(id);
const input = {
  title: byId('document-title'), source: byId('source'), language: byId('document-language'),
  file: byId('source-file')
};
const ui = {
  reader: byId('reader'), status: byId('status'), title: byId('reading-title'), content: byId('content'),
  page: byId('page-choice'), heading: byId('heading-choice'), headingJump: byId('heading-jump'),
  prev: byId('previous'), next: byId('next'), remember: byId('remember'), resume: byId('resume'), forget: byId('forget')
};
const LANG = {ar: 'rtl', en: 'ltr', fr: 'ltr'};
const STORE = 'masar-reader-v1';
const LIMIT = 1024 * 1024;
const format = new Intl.NumberFormat('ar', { numberingSystem: 'arab', useGrouping: false });
let current, position, saved;
let storageAvailable = true;
let fileRequest = 0;

function element(tag, value) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
}
function announce(message) { ui.status.textContent = message; }
function readStorage() {
  try {
    const value = JSON.parse(localStorage.getItem(STORE) ?? 'null');
    if (value && typeof value.source === 'string' && value.source.length <= LIMIT &&
        typeof value.title === 'string' && typeof value.target === 'string' && Object.hasOwn(LANG, value.language)) return value;
  } catch { /* Invalid or unavailable storage does not prevent reading. */ }
  return null;
}
function matches(reader, snapshot) {
  return Boolean(reader && snapshot && reader.source === snapshot.source &&
    reader.title === snapshot.title && reader.language === snapshot.language);
}
function persist() {
  if (!ui.remember.checked || !current || !storageAvailable) return;
  try {
    const snapshot = {source: current.source, title: current.title, language: current.language, target: position.target};
    localStorage.setItem(STORE, JSON.stringify(snapshot));
    saved = snapshot;
    ui.forget.hidden = false;
    ui.resume.hidden = !position.target;
  } catch {
    storageAvailable = false;
    ui.remember.checked = false;
    announce('تعذّر الحفظ في هذا المتصفح. يمكنك متابعة القراءة وتنزيل النص.');
  }
}
function pageLabel(page, index) { return page.label ? 'صفحة ' + page.label : 'الصفحة ' + format.format(index + 1); }
function textHeading(tag, id, value) {
  const node = element(tag, value);
  node.id = id;
  node.tabIndex = -1;
  return node;
}

function render({source, title, language}, {focus = true, restore = false} = {}) {
  if (source.length > LIMIT || (source.match(/[\n\f]/gu)?.length ?? 0) > 10000) {
    announce('النص أكبر من الحد المدعوم. افتح جزءًا أقصر من النص.');
    input.source.focus();
    return;
  }
  const pages = parseDocument(source);
  if (!pages.length) {
    announce('أضف نصًا أولًا، أو جرّب الدرس القصير.');
    input.source.focus();
    return;
  }
  const targets = new Map();
  const headingCount = pages.reduce((sum, page) => sum + page.blocks.filter(block => block.type === 'heading').length, 0);
  const displayTitle = title || 'نص بلا عنوان';
  ui.title.textContent = displayTitle;
  if (title) ui.title.lang = language;
  else ui.title.removeAttribute('lang');
  ui.content.replaceChildren();
  ui.page.replaceChildren();
  ui.heading.replaceChildren(new Option('اختر عنوانًا', ''));
  ui.headingJump.hidden = headingCount === 0;
  byId('counts').textContent = 'الصفحات: ' + format.format(pages.length) + '، العناوين داخل النص: ' + format.format(headingCount) + '.';
  const fragment = document.createDocumentFragment();
  for (const [index, page] of pages.entries()) {
    const label = pageLabel(page, index);
    const heading = textHeading('h2', page.id, label);
    heading.dir = 'auto';
    const body = element('div');
    body.lang = language;
    body.dir = LANG[language];
    targets.set(page.id, {node: heading, page: index, heading: false});
    ui.page.add(new Option(label, page.id));
    const group = element('optgroup');
    group.label = label;
    for (const block of page.blocks) {
      if (block.type === 'heading') {
        const node = textHeading('h' + block.depth, block.id, block.text);
        node.dir = 'auto';
        targets.set(block.id, {node, page: index, heading: true});
        const option = new Option(block.text, block.id);
        option.lang = language;
        group.append(option);
        body.append(node);
      } else if (block.type === 'code') {
        const pre = element('pre');
        pre.dir = 'auto';
        pre.append(element('code', block.text));
        body.append(pre);
      } else {
        const para = element('p', block.text);
        para.dir = 'auto';
        body.append(para);
      }
    }
    if (group.children.length) ui.heading.append(group);
    const returnLink = element('a', 'عودة إلى أدوات التنقّل');
    returnLink.href = '#nav-heading';
    returnLink.dataset.navReturn = '';
    const returnLine = element('p');
    returnLine.className = 'reading-controls';
    returnLine.append(returnLink);
    fragment.append(heading, body, returnLine);
  }
  ui.content.append(fragment);
  current = {source, title, language, displayTitle, pages, targets};
  const retained = matches(current, saved);
  ui.remember.checked = retained;
  ui.forget.hidden = !saved;
  ui.resume.hidden = !retained || !targets.has(saved?.target);
  position = {page: 0, target: ''};
  syncNavigation();
  ui.reader.hidden = false;
  if (restore) announce(ui.resume.hidden ? 'استعدنا آخر نص محفوظ.' : 'استعدنا آخر نص محفوظ. زر «تابع من الموضع المحفوظ» يعيدك إلى موضعك.');
  else announce('');
  if (focus) ui.title.focus();
}

function syncNavigation() {
  ui.page.value = current.pages[position.page].id;
  ui.heading.value = current.targets.get(position.target)?.heading ? position.target : '';
  ui.prev.disabled = position.page === 0;
  ui.next.disabled = position.page === current.pages.length - 1;
}
function goTo(id) {
  const target = current?.targets.get(id);
  if (!target) return;
  position = {page: target.page, target: id};
  syncNavigation();
  target.node.focus();
  persist();
}
function goRelative(delta) {
  const page = current?.pages[position.page + delta];
  if (page) goTo(page.id);
}

byId('editor').addEventListener('submit', event => {
  event.preventDefault();
  render({source: input.source.value, title: input.title.value.trim(), language: input.language.value});
});
input.file.addEventListener('change', async () => {
  const request = ++fileRequest;
  const file = input.file.files?.[0];
  if (!file) return;
  // Clear the chooser so a corrected file with the same name can be opened again.
  input.file.value = '';
  if (!/\.(?:txt|md|markdown)$/iu.test(file.name) || file.size > LIMIT) {
    announce('اختر ملف TXT أو Markdown حجمه واحد ميغابايت أو أقل.');
    return;
  }
  const before = input.source.value;
  try {
    const buffer = await file.arrayBuffer();
    if (request !== fileRequest) return;
    const source = new TextDecoder('utf-8', {fatal: true}).decode(buffer);
    if (source.includes('\0')) throw new Error('Unsupported text encoding');
    if (before !== input.source.value) {
      announce('تغيّر النص أثناء فتح الملف. اختر الملف مرة أخرى لاستيراده.');
      return;
    }
    input.source.value = source;
    input.title.value = file.name.replace(/\.(?:txt|md|markdown)$/iu, '').slice(0, 160);
    announce('تم استيراد الملف. اضغط «افتح في القارئ» عند الانتهاء من المراجعة.');
  } catch {
    if (request === fileRequest) announce('تعذّرت قراءة الملف. احفظه كنص بترميز UTF-8 ثم أعد فتحه.');
  }
});
byId('page-jump').addEventListener('submit', event => { event.preventDefault(); goTo(ui.page.value); });
ui.headingJump.addEventListener('submit', event => {
  event.preventDefault();
  if (ui.heading.value) goTo(ui.heading.value);
  else { announce('اختر عنوانًا أولًا.'); ui.heading.focus(); }
});
ui.prev.addEventListener('click', () => goRelative(-1));
ui.next.addEventListener('click', () => goRelative(1));
ui.resume.addEventListener('click', () => { if (matches(current, saved)) goTo(saved.target); });
byId('reading-link').addEventListener('click', event => { event.preventDefault(); ui.title.focus(); });
ui.content.addEventListener('click', event => {
  if (event.target.matches('[data-nav-return]')) { event.preventDefault(); byId('nav-heading').focus(); }
});
function forgetSaved() {
  const returnFocus = document.activeElement === ui.forget;
  try {
    localStorage.removeItem(STORE);
    saved = null;
    ui.remember.checked = false;
    ui.resume.hidden = true;
    ui.forget.hidden = true;
    if (returnFocus) ui.remember.focus();
    announce('حُذف النص والموضع المحفوظان من هذا المتصفح.');
  } catch {
    ui.remember.checked = Boolean(matches(current, saved));
    announce('تعذّر حذف النسخة المحفوظة من داخل الأداة.');
  }
}
ui.forget.addEventListener('click', forgetSaved);
ui.remember.addEventListener('change', () => {
  if (ui.remember.checked) {
    storageAvailable = true;
    persist();
    if (ui.remember.checked) announce('تم حفظ النص. يتحدّث الموضع عند استخدام أزرار التنقّل في مسار.');
    return;
  }
  forgetSaved();
});

function exportDocument() {
  const doc = document.implementation.createHTMLDocument(current.displayTitle);
  doc.documentElement.lang = 'ar';
  doc.documentElement.dir = 'rtl';
  const meta = doc.createElement('meta');
  meta.setAttribute('charset', 'utf-8');
  doc.head.prepend(meta);
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  doc.head.append(viewport);
  const privacy = doc.createElement('meta');
  privacy.httpEquiv = 'Content-Security-Policy';
  privacy.content = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
  doc.head.append(privacy);
  const style = doc.createElement('style');
  style.textContent = ':root{color-scheme:light dark}body{font:1.125rem/1.8 system-ui,sans-serif;max-inline-size:46rem;margin:auto;padding:1rem;overflow-wrap:anywhere}p,pre{white-space:pre-wrap}a:focus-visible,[tabindex="-1"]:focus{outline:3px solid currentColor;outline-offset:3px}';
  doc.head.append(style);
  const main = doc.createElement('main');
  const heading = doc.createElement('h1');
  heading.textContent = current.displayTitle;
  heading.dir = 'auto';
  if (current.title) heading.lang = current.language;
  const nav = doc.createElement('nav');
  nav.setAttribute('aria-label', 'فهرس الصفحات والعناوين');
  const list = doc.createElement('ul');
  function link(text, id, language) {
    const item = doc.createElement('li');
    const anchor = doc.createElement('a');
    anchor.href = '#' + id;
    anchor.textContent = text;
    if (language) anchor.lang = language;
    item.append(anchor);
    return item;
  }
  current.pages.forEach((page, index) => {
    const item = link(pageLabel(page, index), page.id);
    const titles = page.blocks.filter(block => block.type === 'heading');
    if (titles.length) {
      const nested = doc.createElement('ul');
      for (const title of titles) nested.append(link(title.text, title.id, current.language));
      item.append(nested);
    }
    list.append(item);
  });
  nav.append(list);
  const exported = doc.importNode(ui.content, true);
  exported.removeAttribute('id');
  exported.querySelectorAll('.reading-controls').forEach(node => node.remove());
  main.append(heading, nav, exported);
  doc.body.append(main);
  const file = new Blob(['<!doctype html>\n' + doc.documentElement.outerHTML], {type: 'text/html;charset=utf-8'});
  const url = URL.createObjectURL(file);
  const download = element('a');
  download.href = url;
  download.download = 'masar-reading.html';
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  announce('تم تجهيز نسخة HTML فيها فهرس وعناوين حقيقية.');
}
byId('download').addEventListener('click', exportDocument);

byId('example').addEventListener('click', () => {
  render({
    title: 'درس قصير في الفلسفة',
    language: 'ar',
    source: `[[صفحة ١]]
# الفرق بين الرأي والمعرفة

قد يقول لك شخص إن الطريق مزدحم، فتصدّقه بناءً على خبرته. لكن الرأي يصير أقوى حين تعرف كيف توصّل إليه: هل عبر الطريق قبل دقائق، أم يكرّر ما سمعه أمس؟

## سؤال للمراجعة

لو صادف أن توقّع شخص الازدحام بلا دليل وكان توقّعه صحيحًا، فهل يكفي ذلك لنقول إنه كان يعرف؟

[[صفحة ٢]]
# الشكّ بوصفه أداة

يمكن للشكّ أن يساعدك على التمييز بين الحجة القوية والحجة الضعيفة. اسأل: ما الذي لو عرفته قد يدفعني إلى تغيير رأيي؟

## تمرين

اختر رأيًا شائعًا في محيطك. اكتب دليلًا يؤيده، وحدّد معلومة واحدة قد تدفعك إلى مراجعته.`
  });
});
saved = readStorage();
if (saved) {
  input.source.value = saved.source;
  input.title.value = saved.title;
  input.language.value = saved.language;
  render(saved, {focus:false, restore:true});
}
