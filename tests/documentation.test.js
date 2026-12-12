import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('中英文入口的源码版本、运行方式、许可徽章和相对链接保持一致', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const badges = new Map([
    ['source-' + pkg.version, 'package.json'],
    ['code-Apache--2.0', 'LICENSES/Apache-2.0.txt'],
    ['art%20%26%20docs-CC%20BY%204.0', 'LICENSES/CC-BY-4.0.txt']
  ]);
  for (const name of ['README.md', 'README.en.md']) {
    const text = await read(name);
    assert.ok(text.includes(name === 'README.md' ? '(README.en.md)' : '(README.md)'));
    assert.ok(text.includes(pkg.engines.node.slice(2)));
    assert.match(text, /npm start/);
    assert.match(text, /npm test/);
    assert.match(text, /!\[[^\]]+\]\(game\/scroll\.webp\)/);
    for (const [badge, target] of badges) {
      const marker = '(https://img.shields.io/badge/' + badge + '-';
      const match = text.split(marker)[1];
      assert.ok(match && match.slice(6).startsWith(')](' + target + ')'), badge);
    }
    for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:/.test(href)) continue;
      const target = new URL(href, root);
      assert.ok(target.href.startsWith(root.href), href);
      await stat(target);
    }
  }
});

test('代码和美术分别指向相应的完整许可文本', async () => {
  const license = await read('LICENSE');
  for (const [name, end] of [
    ['Apache-2.0', 'END OF TERMS AND CONDITIONS'],
    ['CC-BY-4.0', 'Section 8']
  ]) {
    const path = 'LICENSES/' + name + '.txt';
    assert.ok(license.includes(path));
    assert.ok((await read(path)).includes(end));
  }
  const seal = await read('game/seal.svg');
  assert.match(seal, /<title>[^<]+<\/title>/);
  assert.match(seal, /<desc>[^<]+<\/desc>/);
});
