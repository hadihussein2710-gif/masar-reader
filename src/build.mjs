import { readFile, writeFile } from 'node:fs/promises';
const local = (path) => new URL(path, import.meta.url);
const [template, reader, app] = await Promise.all(
  ['index.template.html', 'reader.mjs', 'app.js'].map(path => readFile(local(path), 'utf8'))
);
const code = reader.replace(/^export function /gmu, 'function ') + '\n' + app;
const html = template.replace('/* BUILD:SCRIPT */', () => code.replace(/<\/script/giu, '<\\/script'));
const target = local('../index.html');
if (process.argv.includes('--check')) {
  if (await readFile(target, 'utf8') !== html) throw new Error('Run npm run build and commit index.html');
} else await writeFile(target, html);
