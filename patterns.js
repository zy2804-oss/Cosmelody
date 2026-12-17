/* This small local feedback log belongs to the browser, separate from the journal. */
const Patterns = (() => {
  const KEY = 'my-universe-patterns-1', LIMIT = 256;
  const impact = Object.freeze({connect:4, favorite:5, save:3, accept:4, later:1, dismiss:-4, skip:-1.3, explore:.25});
  const word = (v, max = 90) => typeof v === 'string' ? v.trim().slice(0,max) : '';
  const creator = item => item.kind === 'Person' || item.cat === 'Personal Stars' ? '' :
    word(item.by,120).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
  // Use a whitelist even when callers pass a complete work or a recommendation.
  function event(action, item, token) {
    if (!item || !Object.hasOwn(impact,action) || !word(item.id) || !word(token)) return null;
    const pattern = word(item.pattern);
    return {
      action, token, id:word(item.id), from:word(item.from), by:creator(item),
      cat:word(item.cat,24), kind:word(item.kind,24), relationshipType:word(item.relationshipType,64),
      pattern:/^[01?]{3}$/.test(pattern) ? pattern : ''
    };
  }
  let events = [], serial = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) events = saved.slice(-LIMIT)
      .map(e => event(e?.action,e?.cat === 'Themes' ? {...e,cat:'Personal Stars',kind:'Personal star'} : e,e?.token)).filter(Boolean);
  } catch { /* An unavailable store still permits learning in this tab. */ }
  function persist() {
    try {
      if (events.length) localStorage.setItem(KEY,JSON.stringify(events));
      else localStorage.removeItem(KEY);
    } catch { /* No journal data is displaced if storage fills up. */ }
  }
  function undo(token) {
    const index = events.findIndex(e => e.token === token);
    if (index < 0) return false;
    events.splice(index,1);
    persist();
    return true;
  }
  function record(action, item = {}) {
    if (action === 'undo') return undo(item?.token);
    const token = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + (++serial);
    const e = event(action,item,token);
    if (!e) return null;
    events.push(e);
    if (events.length > LIMIT) events.shift();
    persist();
    return token;
  }
  function reset() { events = []; persist(); }

  // A profile is rebuilt once per ranking pass, so undo also removes learned transitions.
  function profile(existing = [], source = {}) {
    const interests = new Map(), outcomes = new Map(), transitions = new Map();
    // A large shelf of one genre should not drown out a more specific rejection.
    const caps = {by:6,kind:1.4,cat:.8,relationship:3.5,path:2.5};
    let previous = '';
    function features(item) {
      return [
        ['by',creator(item),1], ['kind',item.kind,.25], ['cat',item.cat,.15],
        ['relationship',item.relationshipType,.6],
        ['path',source.id && item.cat && source.id + ':' + item.cat,.5]
      ];
    }
    function learn(item, weight) {
      for (const [type,value,factor] of features(item)) {
        if (!value || (type === 'path' && item.from !== source.id)) continue;
        const key = type + ':' + value;
        interests.set(key,(interests.get(key) || 0) + weight * factor);
      }
    }
    function observe(table,key,accepted) {
      const count = table.get(key) || {yes:0,total:0};
      count.total++;
      if (accepted) count.yes++;
      table.set(key,count);
    }
    // Saved metadata is a weak prior. Explicit decisions outweigh exploratory taps.
    for (const work of existing) learn(work,.22);
    events.forEach((e,i) => {
      learn(e,impact[e.action] * Math.pow(.5,(events.length - 1 - i)/64));
      if (!e.pattern || e.action === 'explore' || e.action === 'later' || e.action === 'skip') return;
      const accepted = e.action !== 'dismiss';
      observe(outcomes,e.pattern,accepted);
      if (previous) observe(transitions,previous + '>' + e.pattern,accepted);
      if (accepted) previous = e.pattern;
    });
    const leaning = (table,item) => {
      let sum = 0, known = false;
      for (const [type,value] of features(item)) {
        const key = type + ':' + value;
        if (!value || !table.has(key)) continue;
        sum += Math.max(-caps[type],Math.min(caps[type],table.get(key)));
        known = true;
      }
      return known ? .5 + .5 * Math.tanh(sum/5) : null;
    };
    /* The same history in three separate parts, so that one decision is never counted in two of them.
       links: what the visitor tied together. saves: what they kept themselves. actions: what they took or refused. */
    function parts({links = [], saves = []} = {}) {
      const L = new Map(), K = new Map(), A = new Map();
      const into = (table,item,weight) => {
        const rows = features(item); if (item.genre) item.genre.forEach(g => rows.push(['genre',String(g).toLowerCase(),.5]));
        for (const [type,value,factor] of rows) if (value && type !== 'path') table.set(type + ':' + value,(table.get(type + ':' + value) || 0) + weight * factor);
      };
      links.forEach(w => into(L,w,2)); saves.forEach(w => into(K,w,1));
      events.forEach((e,i) => {
        if (e.action === 'connect') return;
        const weight = impact[e.action] * Math.pow(.5,(events.length - 1 - i)/64);
        for (const [type,value,factor] of features(e)) if (value && !(type === 'path' && e.from !== source.id))
          A.set(type + ':' + value,(A.get(type + ':' + value) || 0) + weight * factor);
      });
      const read = (table,item) => {
        let sum = 0, known = false; const rows = features(item); (item.genre || []).forEach(g => rows.push(['genre',String(g).toLowerCase(),.5]));
        for (const [type,value] of rows) {
          const key = type + ':' + value, cap = caps[type] || 1.5;
          if (value && table.has(key)) { known = true; sum += Math.max(-cap,Math.min(cap,table.get(key))); }
        }
        return known ? .5 + .5 * Math.tanh(sum/5) : null;
      };
      return item => ({links:read(L,item), saves:read(K,item), actions:read(A,item)});
    }
    // Two pseudocounts limit the influence of a single decision. Missing data stays unknown.
    const probability = count => count ? (count.yes + 1)/(count.total + 2) : null;
    return {
      parts,
      preference:item => leaning(interests,item),
      rates(pattern) {
        return {
          acceptance:probability(outcomes.get(pattern)),
          // P(accept this pattern | last accepted pattern). Dismissals count as failures.
          transition:probability(transitions.get(previous + '>' + pattern))
        };
      }
    };
  }
  return {record, undo, reset, profile};
})();
