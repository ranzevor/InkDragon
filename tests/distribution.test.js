import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import { gameServer } from '../tools/serve.js';

const game = new URL('../game/', import.meta.url);
const assets = new Map([
  ['index.html', 'text/html'], ['style.css', 'text/css'], ['seal.svg', 'image/svg+xml'],
  ...['scroll', 'valley', 'crown', 'title'].map(file => [file + '.webp', 'image/webp']),
  ...['main', 'rules', 'dragon', 'scene', 'ink', 'music', 'scroll', 'moon', 'moonlight', 'records', 'host',
    'chapters', 'formations', 'ornaments', 'challenge', 'gallery', 'online', 'pavilion']
    .map(file => [file + '.js', 'text/javascript'])
]);

test('静态入口可独立部署，样式和模块引用均能从游戏目录解析', async () => {
  assert.deepEqual((await readdir(game)).sort(), [...assets.keys()].sort());
  for (const [name, kind] of assets) {
    const bytes = await readFile(new URL(name, game));
    if (kind === 'image/webp') {
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
      continue;
    }
    const source = bytes.toString('utf8');
    const includes = source.matchAll(/(?:src=|href=|url\(|from\s+)["']([^"']+)["']/g);
    for (const [, href] of includes) {
      if (href.startsWith('#')) continue;
      assert.ok(assets.has(href.replace(/^\.\//, '')), name + ' → ' + href);
    }
    if (name === 'index.html') {
      assert.match(source, /type="module" src="main\.js"/);
      assert.match(source, /<canvas id="world"/);
    }
  }
});

test('本地服务按正确类型交付完整文件，支持 HEAD、查询参数和缺失资源', async t => {
  const server = await gameServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  for (const [name, kind] of assets) {
    const response = await fetch(base + name);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type').split(';')[0], kind);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(new URL(name, game)));
  }
  const home = await fetch(base + '?play');
  assert.equal(await home.text(), await readFile(new URL('index.html', game), 'utf8'));
  const head = await fetch(base + 'crown.webp', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal((await head.arrayBuffer()).byteLength, 0);
  assert.equal((await fetch(base + 'missing.webp')).status, 404);
  assert.equal((await fetch(base + 'README.md')).status, 404);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
});
