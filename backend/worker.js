import {suggestions} from './ai.js';
import {validate,digest,jsonBounded} from './validation.js';
import {allow} from './quota.js';
export {Quota} from './quota.js';

const cache = new Map(), ttl = 30 * 60 * 1000;
function remember(key,items) {
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  cache.set(key,{until:Date.now()+ttl,items});
}

function allowedOrigin(origin,env) {
  if (!origin) return false;
  if (env.LOCAL_DEV === '1') return /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(origin);
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim());
  return origin.startsWith('https://') && list.includes(origin);
}

async function handle(request,env) {
  const origin = request.headers.get('origin');
  const headers = new Headers({'cache-control':'no-store','x-content-type-options':'nosniff',vary:'Origin'});
  const respond = (status,data) => Response.json(data,{status,headers});
  const limited = () => {
    headers.set('retry-after','60');
    return respond(429,{error:'limited'});
  };
  const {pathname} = new URL(request.url);
  if (pathname === '/' && request.method === 'GET' && env.LOCAL_DEV !== '1')
    return Response.redirect('https://zy2804-oss.github.io/My-Universe/',302);
  if (pathname !== '/api/explore' && pathname !== '/api/connections') return respond(404,{error:'not_found'});
  if (!allowedOrigin(origin,env)) return respond(403,{error:'forbidden'});
  headers.set('access-control-allow-origin',origin);
  if (request.method === 'OPTIONS') {
    headers.set('access-control-allow-methods','POST');
    headers.set('access-control-allow-headers','Content-Type');
    headers.set('access-control-max-age','600');
    return new Response(null,{status:204,headers});
  }
  if (request.method !== 'POST') return respond(405,{error:'method'});
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || ''))
    return respond(415,{error:'content_type'});
  let refs;
  try { refs = validate(await jsonBounded(request,4096),pathname === '/api/explore'); }
  catch (e) { return e.message === 'size' ? respond(413,{error:'too_large'}) : respond(400,{error:'invalid'}); }
  if (!refs) return respond(400,{error:'invalid'});
  if (!env.OPENAI_API_KEY?.trim() || (!env.QUOTA && !env.DB && env.LOCAL_DEV !== '1'))
    return respond(503,{error:'unavailable'});

  const ctl = new AbortController();
  const timeout = setTimeout(() => ctl.abort(),14000);
  const cancel = () => ctl.abort();
  request.signal?.addEventListener('abort',cancel,{once:true});
  try {
    if (request.signal?.aborted) return respond(499,{error:'cancelled'});
    // Persist only short-lived, keyed client digests in quota counters. Never
    // forward client identities, origin headers or browsing history to the model.
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const bucket = await digest([env.OPENAI_API_KEY,Math.floor(Date.now()/60000),ip].join('|'));
    if (!await allow(env,bucket)) return limited();
    const key = await digest(JSON.stringify([env.OPENAI_API_KEY,env.OPENAI_MODEL,refs]));
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return respond(200,{items:hit.items});
    if (!await allow(env,'model')) return limited();
    const items = await suggestions(refs,env,ctl.signal);
    if (ctl.signal.aborted) return respond(504,{error:'timeout'});
    remember(key,items);
    return respond(200,{items});
  } catch {
    return ctl.signal.aborted ? respond(504,{error:'timeout'}) : respond(502,{error:'upstream'});
  } finally {
    clearTimeout(timeout);
    request.signal?.removeEventListener('abort',cancel);
  }
}

export default {
  async fetch(request,env) {
    try { return await handle(request,env); }
    catch { return Response.json({error:'unavailable'},{status:503,headers:{'cache-control':'no-store'}}); }
  }
};
