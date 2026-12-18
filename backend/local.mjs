// A loopback-only preview. Never serve the repository itself as a directory.
import { createServer } from 'node:http';
import { realpathSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const assets = new Set([
  'index.html', 'style.css', 'artwork/catalog.js', 'data.js', 'library.js', 'films.js',
  'store.js', 'mind.js', 'clues.js', 'sky.js', 'motion.js', 'cat.js', 'connections.js',
  'case-study.js', 'script.js', 'api-client.js', 'patterns.js', 'ranking.js', 'guide.js', 'guide.css', 'tour.js', 'tour.css', 'facts.js', 'music.js', 'han.js', 'lyrics.js', 'signals.js', 'names.js', 'effects.js'
]);
const types = {
  '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'
};
const maxBody = 4096;

export function createLocalServer({ root = project, env = {}, worker } = {}) {
  const base = realpathSync(root);
  const local = { LOCAL_DEV: '1' };
  for (const key of ['OPENAI_API_KEY', 'OPENAI_MODEL', 'MONTHLY_REQUEST_LIMIT']) {
    if (env[key]) local[key] = env[key];
  }
  return createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    const fail = (status, error) => {
      req.resume();
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error }));
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    const { localPort, remoteAddress } = req.socket;
    const host = req.headers.host;
    if (remoteAddress !== '127.0.0.1' || !['127.0.0.1', 'localhost'].some(h => host === h + ':' + localPort)) {
      return fail(403, 'forbidden');
    }
    const path = req.url.split('?')[0];
    if (path === '/api/explore' || path === '/api/connections') {
      const origin = 'http://' + host;
      if (req.method !== 'POST') return fail(405, 'method');
      if (req.headers.origin !== origin || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
        return fail(403, 'forbidden');
      }
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return fail(415, 'content_type');
      if (Number(req.headers['content-length']) > maxBody) return fail(413, 'too_large');
      try {
        const chunks = [];
        let size = 0;
        for await (const part of req.iterator({ destroyOnReturn: false })) {
          if ((size += part.length) > maxBody) return fail(413, 'too_large');
          chunks.push(part);
        }
        const controller = new AbortController();
        res.once('close', () => controller.abort());
        const request = new Request(origin + path, {
          method: 'POST', body: Buffer.concat(chunks), signal: controller.signal,
          headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': remoteAddress }
        });
        const handler = worker || (await import('./worker.js')).default;
        const response = await handler.fetch(request, local, { waitUntil: p => Promise.resolve(p).catch(() => {}) });
        const body = Buffer.from(await response.arrayBuffer());
        if (response.headers.has('retry-after')) res.setHeader('Retry-After', response.headers.get('retry-after'));
        res.writeHead(response.status, { 'Content-Type': 'application/json' });
        res.end(body);
      } catch {
        fail(503, 'unavailable');
      }
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405, 'method');
    const name = path === '/' ? 'index.html' : path.slice(1);
    if (!path.startsWith('/') || (!assets.has(name) && !/^artwork\/(?:sky\/)?[\w-]+\.(?:jpg|png|webp)$/.test(name))) {
      return fail(404, 'not_found');
    }
    try {
      const file = join(base, name);
      if (await realpath(file) !== file) return fail(404, 'not_found');
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)], 'Content-Length': data.length });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      fail(404, 'not_found');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.loadEnvFile(join(project, '.env')); }
  catch (error) { if (error.code !== 'ENOENT') throw new Error('Cannot load project .env'); }
  const port = Number(process.env.PORT || 8793);
  const server = createLocalServer({ env: process.env });
  server.listen(port, '127.0.0.1', () => {
    console.log('Cosmelody  http://127.0.0.1:' + server.address().port);
  });
}
