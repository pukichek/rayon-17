import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const root = new URL('../', import.meta.url);

export async function makeStandalone() {
  const [html, css, js] = await Promise.all(['index.html', 'src/game.css', 'src/game.js'].map(file => readFile(new URL(file, root), 'utf8')));
  const cssTag = '<link rel="stylesheet" href="./src/game.css">';
  const jsTag = '<script src="./src/game.js?v=11.2"></script>';
  for (const tag of [cssTag, jsTag]) {
    if (html.split(tag).length !== 2) throw new Error('Expected exactly one ' + tag);
  }
  if (/<\/style\s*>/i.test(css) || /<\/script\s*>/i.test(js)) {
    throw new Error('Inline closing tag in source: escape it before building HTML.');
  }
  return html.replace(cssTag, () => '<style>' + css + '</style>')
    .replace(jsTag, () => '<script>' + js + '</script>');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const html = await makeStandalone();
  await mkdir(new URL('dist/', root), { recursive: true });
  await writeFile(new URL('dist/rayon-17.html', root), html, 'utf8');
  console.log('Built dist/rayon-17.html');
}
