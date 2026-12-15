// Sites uses D1. Standalone Workers can use a shared Durable Object instead.
// The loopback-only Node host has in-memory counters, reset on restart.
function check(state, op, limit, now) {
  if (op === 'model') {
    const month = new Date(now).toISOString().slice(0,7);
    if (state.month !== month) Object.assign(state,{month,calls:0});
    if (state.calls >= limit) return false;
    state.calls++;
  } else {
    const minute = Math.floor(now/60000);
    if (state.minute !== minute) Object.assign(state,{minute,total:0,counts:{}});
    if (state.total >= 90 || state.counts[op] >= 8) return false;
    state.counts[op] = (state.counts[op] || 0) + 1;
    state.total++;
  }
  return true;
}

function cap(env) {
  const n = Number(env.MONTHLY_REQUEST_LIMIT ?? 1000);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}

// Each check is one atomic write at the D1 primary. Use the database clock so
// delayed requests cannot reset newer counters. Two rows cover the whole site.
const modelCounter = `
  INSERT INTO api_limits (scope, period, calls, clients)
  VALUES ('model', CAST(strftime('%Y%m','now') AS INTEGER), 1, '{}')
  ON CONFLICT(scope) DO UPDATE SET
    period = excluded.period,
    calls = CASE WHEN excluded.period > period THEN 1 ELSE calls + 1 END
  WHERE excluded.period > period OR (excluded.period = period AND calls < ?1)
  RETURNING calls`;

// The JSON object contains at most 90 one-minute digests. On rollover it is
// replaced as a whole, so old identifiers and counter rows cannot accumulate.
const trafficCounter = `
  INSERT INTO api_limits (scope, period, calls, clients)
  VALUES ('traffic', CAST(strftime('%s','now') AS INTEGER) / 60, 1, json_object(?1, 1))
  ON CONFLICT(scope) DO UPDATE SET
    period = excluded.period,
    calls = CASE WHEN excluded.period > period THEN 1 ELSE calls + 1 END,
    clients = CASE WHEN excluded.period > period THEN excluded.clients ELSE
      json_set(clients, ?2, COALESCE(json_extract(clients, ?2), 0) + 1) END
  WHERE excluded.period > period OR
    (excluded.period = period AND calls < 90 AND COALESCE(json_extract(clients, ?2), 0) < 8)
  RETURNING calls`;

async function allowD1(env,op) {
  const limit = cap(env);
  if (op === 'model' && !limit) return false;
  try {
    const stmt = op === 'model' ? env.DB.prepare(modelCounter).bind(limit)
      : env.DB.prepare(trafficCounter).bind(op,'$."' + op + '"');
    const result = await stmt.run();
    const calls = result?.results?.[0]?.calls;
    return result?.success === true && Number.isSafeInteger(calls) && calls > 0 &&
      calls <= (op === 'model' ? limit : 90);
  } catch { return false; }
}

export class Quota {
  constructor(ctx,env) { this.ctx = ctx; this.env = env; }
  async fetch(request) {
    const op = new URL(request.url).pathname.slice(1);
    if (!/^(?:model|[a-f0-9]{64})$/.test(op)) return new Response(null,{status:400});
    const allowed = await this.ctx.blockConcurrencyWhile(async () => {
      const state = await this.ctx.storage.get('counts') || {};
      const ok = check(state,op,cap(this.env),Date.now());
      if (ok) await this.ctx.storage.put('counts',state);
      return ok;
    });
    return new Response(null,{status:allowed ? 204 : 429});
  }
}

const local = {};
export async function allow(env,op) {
  if (typeof op !== 'string' || !/^(?:model|[a-f0-9]{64})$/.test(op)) return false;
  if (env.DB) return allowD1(env,op);
  if (env.QUOTA) {
    const instance = env.QUOTA.get(env.QUOTA.idFromName('universe-v1'));
    const response = await instance.fetch('https://internal/' + op);
    return response.status === 204;
  }
  return env.LOCAL_DEV === '1' && check(local,op,cap(env),Date.now());
}
