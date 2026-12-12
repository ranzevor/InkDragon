import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const game = new URL('../game/', import.meta.url);
const formats = new Map([
  ['html', 'text/html; charset=utf-8'],
  ['css', 'text/css; charset=utf-8'],
  ['js', 'text/javascript; charset=utf-8'],
  ['webp', 'image/webp'],
  ['svg', 'image/svg+xml']
]);

export async function gameServer() {
  const entries = await readdir(game, { withFileTypes: true });
  const paths = new Map();
  for (const entry of entries) {
    const format = formats.get(entry.name.split('.').at(-1));
    if (!format || !entry.isFile() || entry.name.startsWith('.')) continue;
    paths.set('/' + entry.name, { url: new URL(entry.name, game), format });
  }
  if (!paths.has('/index.html')) throw new Error('缺少 game/index.html');
  paths.set('/', paths.get('/index.html'));

  return createServer(async (request, response) => {
    if (request.method !== 'HEAD' && request.method !== 'GET') {
      response.writeHead(405, { Allow: 'HEAD, GET' }).end();
      return;
    }
    const file = paths.get(request.url.split('?')[0]);
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    try {
      const data = await readFile(file.url);
      response.writeHead(200, {
        'Content-Type': file.format,
        'Content-Length': data.length,
        'Cache-Control': 'no-cache'
      });
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.argv[2] ?? 8080);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('端口应为 0 至 65535 的整数');
  }
  const server = await gameServer();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? '端口已占用。可运行 node tools/serve.js 0 自动选取端口。' : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    console.log('墨龙 · 逐日   http://127.0.0.1:' + server.address().port + '/');
  });
}
