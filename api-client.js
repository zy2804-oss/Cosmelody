/* Only catalogue identities cross the network. Keep notes, graph and ranking in this tab. */
const Discovery = (() => {
  const configured = document.currentScript?.dataset.apiOrigin || '';
  const origin = (() => {
    if (['127.0.0.1', 'localhost'].includes(location.hostname)) return location.origin;
    if (!configured || location.origin !== 'https://zy2804-oss.github.io' ||
        !['/Cosmelody/','/My-Universe/'].some(p => location.pathname.startsWith(p))) return '';
    try {
      const url = new URL(configured);
      return url.protocol === 'https:' && url.origin === configured ? url.origin : '';
    } catch { return ''; }
  })();
  const memo = new Map();
  const identity = w => ({title:w.title, by:w.by || '', year:String(w.year || ''), kind:w.kind});
  const catalog = new Map(Object.values(WORKS).map(w => [w.id, identity(w)]));
  const same = (a,b) => a && b && ['kind','title','by','year'].every(k => a[k] === b[k]);
  const supported = w => w && Object.hasOwn(KINDS,w.kind) && w.kind !== 'Personal star' &&
    !w.own && w.at !== 'hand' && w.cat === KINDS[w.kind];
  // Capture search results before the Add form allows private edits. Unprovenanced
  // custom stars from older journals remain usable locally.
  function rememberPublic(w) {
    if (!supported(w) || catalog.has(w.id) || w.publicRef || Store.s.custom[w.id]) return;
    // Spotify's developer policy does not allow its content to be given to an AI model.
    if (['Apple Music','Open Library','Wikipedia'].includes(w.at) ||
        (w.kind === 'Film' && w.out?.[0] === 'Wikipedia' && /^f\d{4}/.test(w.id))) {
      w.publicRef = identity(w);
    }
  }
  function ref(w) {
    if (!supported(w)) return null;
    const plain = identity(w);
    if (!same(plain,catalog.get(w.id) || w.publicRef)) return null;
    if (!plain.title.trim() || plain.title.length > 160 || plain.by.length > 160 ||
        !/^(?:\d{4})?$/.test(plain.year)) return null;
    return plain;
  }
  const text = (s,n) => typeof s === 'string' && s.length <= n && !!s.trim() && !/[\u0000-\u0008\u000b-\u001f]/.test(s);
  function checked(item, explore) {
    if (!item || !text(item.explanation,500) || !text(item.relationshipType,80) ||
        !Number.isFinite(item.confidence) || item.confidence < 0 || item.confidence > 1 ||
        !['interpretive','reflection'].includes(item.classification) || item.verified !== false) return null;
    const out = {explanation:item.explanation.trim(), relationshipType:item.relationshipType,
      confidence:item.confidence, classification:item.classification, verified:false, evidence:[]};
    if (!explore) return ['title','by','kind','category','year'].some(k => k in item) ? null : out;
    if (!text(item.title,160) || typeof item.by !== 'string' || item.by.length > 180 ||
        !Object.hasOwn(KINDS,item.kind) || item.kind === 'Personal star' || KINDS[item.kind] !== item.category ||
        !/^(?:\d{4})?$/.test(String(item.year ?? ''))) return null;
    return {...out,title:item.title.trim(),by:item.by.trim(),year:String(item.year ?? ''),kind:item.kind,cat:item.category};
  }
  async function request(path, payload, signal) {
    if (!origin || signal?.aborted || Object.values(payload).some(v => !v)) return [];
    const body = JSON.stringify(payload), key = path + body, cached = memo.get(key);
    if (cached?.until > Date.now()) return cached.items;
    const controller = new AbortController(), abort = () => controller.abort();
    const timer = setTimeout(abort,16000);
    signal?.addEventListener('abort',abort,{once:true});
    try {
      const res = await fetch(origin + '/api/' + path, {method:'POST',headers:{'Content-Type':'application/json'},
        body,signal:controller.signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return [];
      const data = await res.json();
      if (!Array.isArray(data?.items) || data.items.length > 12 || controller.signal.aborted) return [];
      const items = data.items.map(v => checked(v,path === 'explore')).filter(Boolean);
      if (path === 'connections' && (items.length !== 3 || selectThree(items).length !== 3)) return [];
      if (items.length) {
        if (memo.size >= 50) memo.delete(memo.keys().next().value);
        memo.set(key,{items,until:Date.now()+300000});
      }
      return items;
    } catch { return []; }
    finally { clearTimeout(timer); signal?.removeEventListener('abort',abort); }
  }
  const norm = s => Mind.norm(s);
  // Resolve IDs against the public, bundled library only. Model text cannot
  // create stars, attribute credits or turn an interpretation into a fact.
  function candidates(id, items) {
    const excluded = new Set([...Store.ids(), ...Store.s.passed, ...Store.s.later.map(x => x.id), id]);
    const out = [];
    for (const item of items) {
      const matches = [...catalog].filter(([,w]) => w.kind === item.kind &&
        norm(w.title) === norm(item.title) && (!item.by || norm(item.by) === norm(w.by)));
      if (matches.length !== 1) continue;
      const [key,work] = matches[0];
      if (excluded.has(key) || !ref(Store.work(key))) continue;
      excluded.add(key);
      out.push({...item,...work,id:key,remote:true,via:[],head:label(item),say:item.explanation});
    }
    return out;
  }
  function label(item) {
    return item.classification === 'reflection' ? 'A question' : 'Interpretation';
  }
  /* What this person did themselves. The stars, notes and links that the demo opens with are nobody's taste. */
  function personal() {
    const S = Store.s, auto = /^I wrote “/, works = list => list.map(Store.work).filter(Boolean);
    const links = S.links.filter(([a,b,k,why]) => k === 'mine' && !auto.test(why || '') && !SEED.links.some(l => l[0] === a && l[1] === b && l[3] === why));
    return {links:works(links.flatMap(l => l.slice(0,2)).filter(id => Store.work(id)?.cat !== 'Personal Stars')),
      saves:works(Store.ids().filter(id => !(SEED.stars[id] && S.stars[id].at < 1e12))).filter(w => w.cat !== 'Personal Stars')};
  }
  const context = () => ({existing:Store.ids().map(Store.work), passed:Store.s.passed.map(Store.work).filter(Boolean), ...personal()});
  /* Two steps. First everything that may be worth meeting: what facts lead to, what AI found, and what nothing leads to
     yet but that shares an idea with the notes or the lyrics. Then all of it is weighed in one way. */
  function order(id, remote = [], {seed, skip, now} = {}) {
    const local = Find.ways(id), source = Store.work(id), known = new Set([...local,...remote].map(o => o.id));
    const ideas = Signals.candidates(id,{now}).filter(o => !known.has(o.id));
    const rows = [...local,...remote,...ideas].filter(o => !skip?.has(o.id)).map(o => {
      const w = Store.work(o.id), fit = Signals.fits(o.id,{now}), words = Signals.alike(id,o.id);
      const relationshipType = o.relationshipType || (o.quote ? 'personal_note' : o.via?.length ? 'indirect' : o.head);
      return {...o,relationshipType,...identity(w),cat:w.cat,genre:w.genre,notes:fit.score,
        lyrics:words.score,music:Signals.sound(source,w),fresh:Facts.found.has(o.id),
        why:{notes:fit.shared.map(s => s.concept),lyrics:words.shared.map(s => s.concept)}};
    });
    return Ranking.order(rows,{source,seed,...context()});
  }
  function record(action,id,from='',item={}) {
    const w = Store.work(id);
    if (!w) return null;
    return Patterns.record(action,{id,from,cat:w.cat,kind:w.kind,by:w.by,
      relationshipType:item.relationshipType || '', pattern:item.pattern});
  }
  function selectThree(rows) {
    const types = new Set(), seen = new Set(), out = [];
    for (const row of rows) {
      const why = norm(row.explanation), type = norm(row.relationshipType);
      if (seen.has(why) || types.has(type) || !why) continue;
      types.add(type); seen.add(why); out.push(row);
      if (out.length === 3) break;
    }
    return out;
  }
  // Reuse the existing optional hint and reason field. With no response the
  // original form, including its copy and tab order, stays completely intact.
  function bindReasons(form,a,b,signal) {
    const input = form.querySelector('textarea');
    const hint = form.querySelector('label > span.m');
    const kinds = form.elements.kind;
    let picked = null;
    request('connections',{a:ref(Store.work(a)),b:ref(Store.work(b))},signal).then(items => {
      const choices = selectThree(items);
      if (signal.aborted || !form.isConnected || !hint || choices.length !== 3) return;
      let index = -1, previous = kinds.value;
      const fact = form.querySelector('input[value="fact"]');
      const sync = () => {
        if (picked && !input.value.startsWith(picked.explanation)) {
          picked = null; index = -1;
        }
        fact.disabled = !!picked;
        if (picked) kinds.value = 'mine';
        hint.textContent = index < 0 ? 'Try 1/3' : index === 2 ? 'Clear' : 'Try ' + (index+2) + '/3';
        hint.title = index === 2 ? 'Remove suggestion and keep my words' :
          label(choices[index+1]) + ' · ' + choices[index+1].explanation;
        hint.setAttribute('aria-label',hint.textContent + ' · ' + hint.title);
      };
      const cycle = event => {
        event.preventDefault();
        if (!picked) previous = kinds.value;
        const mine = picked ? input.value.slice(picked.explanation.length).replace(/^\n/,'') : input.value;
        index = index === 2 ? -1 : index + 1;
        picked = choices[index] || null;
        input.value = [picked?.explanation,mine].filter(Boolean).join('\n');
        if (!picked) kinds.value = previous;
        input.scrollTop = 0;
        sync();
      };
      hint.setAttribute('role','button');
      hint.tabIndex = 0;
      hint.onclick = cycle;
      hint.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') cycle(e); };
      input.addEventListener('input',sync);
      sync();
    });
    return {current:() => picked};
  }
  return {
    ref, rememberPublic, label, order, personal, context, record, candidates, selectThree, bindReasons,
    explore:(id,signal) => request('explore',{star:ref(Store.work(id))},signal),
    connections:(a,b,signal) => request('connections',{a:ref(Store.work(a)),b:ref(Store.work(b))},signal)
  };
})();
