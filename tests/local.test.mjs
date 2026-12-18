import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { createLocalServer } from '../backend/local.mjs';

async function start(t, options) {
  const server = createLocalServer(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return 'http://127.0.0.1:' + server.address().port;
}

test('only the app, lazy catalog and supported artwork can be served', async t => {
  const origin = await start(t);
  for (const path of ['/', '/index.html', '/style.css?v=9', '/artwork/catalog.js', '/films.js', '/artwork/sky/home.jpg', '/artwork/dj-cat.webp', '/guide.js', '/guide.css', '/tour.js', '/tour.css', '/case-study.js', '/artwork/guide-cat.webp', '/artwork/guide-tabby.png']) {
    const response = await fetch(origin + path, { method: 'HEAD' });
    assert.equal(response.status, 200, path);
    assert.ok(Number(response.headers.get('content-length')) > 0);
  }
  for (const path of ['/.env', '/.env.example', '/.git/config', '/backend/worker.js', '/tests/local.test.mjs', '/artwork/%2e%2e%2f.env', '//.env', '/docs/home.jpg']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
  }
  // A forged Host must never work, even if its matching Origin is also supplied.
  const status = await new Promise((resolve, reject) => {
    request(origin, { headers: { host: 'foreign.invalid' } }, res => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject).end();
  });
  assert.equal(status, 403);
});

test('an allowlisted file cannot be a symlink to private data', async t => {
  const root = await mkdtemp(join(tmpdir(), 'universe-api-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, '.env'), 'private');
  await symlink('.env', join(root, 'script.js'));
  const origin = await start(t, { root });
  assert.equal((await fetch(origin + '/script.js')).status, 404);
});

test('local API requires same origin, bounded JSON and a known path', async t => {
  const calls = [];
  const worker = { async fetch(req, env) {
    calls.push({ url: req.url, body: await req.json(), env, headers: req.headers });
    return Response.json({ items: [] });
  } };
  const origin = await start(t, { worker, env: { UNRELATED: 'ignore', OPENAI_MODEL: 'test' } });
  const send = (headers, body = '{}', path = '/api/explore') => fetch(origin + path, {
    method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers }, body
  });
  assert.equal((await send({ origin: 'https://foreign.invalid' })).status, 403);
  assert.equal((await send({ origin: '' })).status, 403);
  assert.equal((await send({ 'content-type': 'text/plain' })).status, 415);
  assert.equal((await send({}, 'x'.repeat(4097))).status, 413);
  const chunked = await new Promise((resolve, reject) => {
    const req = request(origin + '/api/explore', {
      method: 'POST', headers: { origin, 'content-type': 'application/json' }
    }, res => { res.resume(); resolve(res.statusCode); });
    req.on('error', reject);
    req.write('x'.repeat(4096));
    req.end('x');
  });
  assert.equal(chunked, 413);
  assert.equal((await send({}, '{}', '/api/unknown')).status, 405);
  assert.equal(calls.length, 0);
  for (const path of ['/api/explore', '/api/connections']) {
    const response = await send({ cookie: 'private', authorization: 'ignore' }, '{"test":true}', path);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { items: [] });
    const call = calls.at(-1);
    assert.equal(call.url, origin + path);
    assert.equal(call.headers.has('cookie'), false);
    assert.equal(call.headers.has('authorization'), false);
    assert.deepEqual(call.body, { test: true });
    assert.deepEqual(call.env, { LOCAL_DEV: '1', OPENAI_MODEL: 'test' });
  }
});

test('worker exceptions produce a generic error with no private content', async t => {
  const origin = await start(t, { worker: { fetch() { throw new Error('private'); } } });
  const response = await fetch(origin + '/api/explore', {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: '{}'
  });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'unavailable' });
});
