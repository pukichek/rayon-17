import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { makeStandalone } from '../scripts/build.mjs';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');

test('Original V10 remains intact', async () => {
  const original = Buffer.from(await read('rayon-17-v10.html'), 'utf8');
  const hash = createHash('sha1').update('blob ' + original.length + '\0').update(original).digest('hex');
  assert.equal(hash, 'e342967e87b99024d7940461d659333b573ada34');
});
test('Entry point links its stylesheet and classic script once', async () => {
  const html = await read('index.html');
  assert.equal(html.split('<link rel="stylesheet" href="./src/game.css">').length, 2);
  assert.equal(html.split('<script src="./src/game.js?v=11.2"></script>').length, 2);
  assert.ok(html.includes('id="r17"'));
  for (const name of ['world','map','fx','hud','control','foot-control','joystick']) {
    assert.ok(new RegExp('class="[^"]*\\b' + name + '\\b').test(html), name);
  }
  assert.ok(html.indexOf('class="sheet"') < html.indexOf('<script src="./src/game.js?v=11.2">'));
});
test('Standalone build keeps exactly the current CSS and JS', async () => {
  const html = await makeStandalone();
  const css = await read('src/game.css');
  const js = await read('src/game.js');
  assert.ok(html.includes('<style>' + css + '</style>'));
  assert.ok(html.includes('<script>' + js + '</script>'));
  assert.ok(!html.includes('src="./src/game.js?v=11.2"'));
  assert.ok(!html.includes('href="./src/game.css"'));
});

test('Tracked V11 HTML matches current standalone build', async()=>{assert.equal(await read('rayon-17-v11.html'),await makeStandalone())});

test('Cache-independent play page matches V11.2 build', async()=>{assert.equal(await read('play-v11-2.html'),await makeStandalone())});
