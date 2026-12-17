/* Rank already sourced candidates. No requests and no journal writes here. Chance only enters the third place of each
   three, and only from a seed, so the same seed, history and day give the same result. */
const Ranking = (() => {
  const weights = Object.freeze({relevance:.35, personal:.30, community:.15, timeliness:.10, discovery:.10});
  const clamp = n => Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : null;
  const norm = s => { const t = String(s || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,''); return typeof Han === 'undefined' ? t : Han.fold(t); };
  const bit = (value, threshold) => value == null ? '?' : value >= threshold ? '1' : '0';

  /* What R and P are made of. A part that is missing is left out and the others share its weight. A part that is 0 counts as 0. */
  const within = Object.freeze({
    relevance:Object.freeze({graph:.50, music:.20, lyrics:.30}),
    personal:Object.freeze({notes:.35, links:.30, saves:.20, actions:.15})
  });
  function blend(parts, shares) {
    let sum = 0, total = 0;
    for (const key of Object.keys(shares)) { const v = clamp(parts?.[key]); if (v == null) continue; sum += v*shares[key]; total += shares[key]; }
    return total ? sum/total : null;
  }
  /* the same seed always gives the same row of numbers */
  function dice(seed) {
    let a = 2166136261; for (const c of String(seed)) a = Math.imul(a ^ c.codePointAt(0),16777619);
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15),1 | a); t = (t + Math.imul(t ^ (t >>> 7),61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0)/4294967296; };
  }
  /* Third place: among the best few that are good enough, the better ones more often. Second place: the same among three that
     are almost as good, so that one favourite is not next to every star. First place: always the best. */
  const CHANCE = Object.freeze({discovery:{range:8, near:.72, power:2}, personal:{range:3, near:.88, power:2}});

  function score(signals, overrides = {}) {
    let sum = 0, total = 0;
    for (const key of Object.keys(weights)) {
      const v = clamp(signals[key]);
      if (v == null) continue;
      const w = Number.isFinite(overrides[key]) ? Math.max(0,overrides[key]) : weights[key];
      sum += w*v;
      total += w;
    }
    return total ? sum/total : 0;
  }

  function rate(candidates, {source = {}, existing = [], weights:overrides, year = new Date().getUTCFullYear(), links, saves} = {}) {
    const profile = Patterns.profile(existing,source), own = links || saves ? profile.parts({links,saves}) : null;
    const creators = new Set(existing.map(w => norm(w.by)).filter(Boolean));
    function evaluate(c) {
      // The legacy rank is a distance (0 for a direct memory, 6 for a two-hop path).
      const graph = clamp(c.graph) ?? clamp(c.confidence) ??
        (Number.isFinite(c.rank) ? 1/(1 + Math.max(0,c.rank)/6) : null);
      const r = {graph, music:clamp(c.music), lyrics:clamp(c.lyrics)};
      const relevance = clamp(c.relevance) ?? blend(r,within.relevance);
      const p = own ? {notes:clamp(c.notes), ...own(c)} : null;
      const personal = clamp(c.personal) ?? (own ? blend(p,within.personal) : profile.preference(c));
      const community = clamp(c.community);
      const pattern = bit(relevance,.65) + bit(personal,.6) + bit(community,.6);
      const rates = profile.rates(pattern);
      const date = Number(c.year);
      const timeliness = clamp(c.timeliness) ??
        (Number.isInteger(date) && date > 0 && date <= year ? 1/(1 + (year-date)/10) : null);
      const discovery = clamp(c.discovery) ?? (source.cat && c.cat ?
        .5 * Number(c.cat !== source.cat) + .3 * Number(!!c.by && !creators.has(norm(c.by))) +
          .2 * Number(!!c.via?.length) : null);

      // A/B/C describe the evidence seen before feedback. Apply learned probabilities
      // within the personal share only, without changing their meaning or inventing C.
      const feedback = [rates.acceptance,rates.transition].filter(v => v != null);
      let adjusted = personal;
      if (feedback.length) {
        const learned = feedback.reduce((a,b) => a+b,0)/feedback.length;
        // Positive evidence should never lower a strong prior, even on the first click.
        const delta = 2 * learned - 1;
        adjusted = personal == null ? learned :
          personal + .3 * delta * (delta > 0 ? 1 - personal : personal);
      }
      const signals = {relevance,personal:adjusted,community,timeliness,discovery};
      return {...c,pattern,rates,signals,parts:{relevance:r,personal:p},score:score(signals,overrides)};
    }
    return candidates.filter(c => c?.id).map(evaluate);
  }

  function order(candidates, options = {}) {
    const {source = {}, existing = [], passed = [], seed} = options, roll = seed == null ? null : dice(seed);

    // Prefer documented versions when two catalogues describe the same work.
    // A remake or a cover by a different artist is still a separate discovery.
    const ids = new Set(), works = new Map();
    function duplicate(c) {
      if (!c?.id || ids.has(c.id)) return true;
      ids.add(c.id);
      const title = norm(c.title);
      if (!title) return false;
      const key = [c.kind,title,c.kind === 'Person' ? '' : norm(c.by)].join('|');
      const years = works.get(key) || new Set(), date = String(c.year || '');
      if (years.has(date) || years.has('') || (years.size && !date)) return true;
      years.add(date);
      works.set(key,years);
      return false;
    }
    duplicate(source);
    existing.forEach(duplicate);
    // What was refused stays refused, also under another number from another catalogue.
    const refused = new Set(passed.map(w => [w.kind,norm(w.title),w.kind === 'Person' ? '' : norm(w.by)].join('|'))), refusedIds = new Set(passed.map(w => w.id));
    const pool = rate(candidates,options)
      .filter(c => !refusedIds.has(c.id) && !(norm(c.title) && refused.has([c.kind,norm(c.title),c.kind === 'Person' ? '' : norm(c.by)].join('|'))))
      .sort((a,b) => Number(b.verified === true)-Number(a.verified === true) || b.score-a.score)
      .filter(c => !duplicate(c));

    const result = [];
    const slots = [['strong','relevance'],['personal','personal'],['discovery','discovery']];
    while (pool.length) {
      const paths = new Set(), authors = new Set(), categories = new Set();
      const path = c => c.via?.[0] || c.relationshipType || c.head;
      for (const [slot,focus] of slots) {
        if (!pool.length) break;
        let best = -Infinity, index = 0; const values = [];
        const hasMatch = slot === 'personal' && pool.some(c => c.signals.personal >= .6);
        pool.forEach((c,i) => {
          const signal = c.signals[focus];
          if (hasMatch && (signal == null || signal < .6)) return;
          // The first place is for what can be checked, when there is such a thing.
          if (slot === 'strong' && c.theme && pool.some(x => !x.theme)) return;
          let value = signal == null ? c.score : .6*c.score + .4*signal;
          if (slot === 'strong' && c.verified === true) value += .09;
          if (paths.has(path(c))) value -= .14;
          if (authors.has(norm(c.by))) value -= .12;
          if (slot === 'discovery' && categories.has(c.cat)) value -= .12;
          // A work that nothing leads to but an idea is the least expected one.
          if (slot === 'discovery' && c.theme) value += .06;
          values.push([i,value]);
          if (value > best) { best = value; index = i; }
        });
        const luck = CHANCE[slot];
        if (luck && roll && values.length) {
          // Something found further out gets in once in every three, if there is any.
          const missing = slot === 'discovery' && !result.slice(-2).some(c => c.fresh), news = missing ? values.filter(([i]) => pool[i].fresh) : [];
          const from = news.length ? news : values, top = Math.max(...from.map(v => v[1]));
          const range = from.filter(v => v[1] >= top - Math.abs(top)*(1-luck.near)).sort((a,b) => b[1]-a[1] || String(pool[a[0]].id).localeCompare(String(pool[b[0]].id))).slice(0,luck.range);
          const odds = range.map(v => Math.pow(Math.max(.001,v[1]),luck.power)), sum = odds.reduce((a,b) => a+b,0);
          let at = roll()*sum; index = range[range.length-1][0];
          for (let k = 0; k < range.length; k++) if ((at -= odds[k]) <= 0) { index = range[k][0]; break; }
        }
        const [chosen] = pool.splice(index,1);
        if (path(chosen)) paths.add(path(chosen));
        if (chosen.by) authors.add(norm(chosen.by));
        if (chosen.cat) categories.add(chosen.cat);
        result.push({...chosen,slot});
      }
    }
    return result;
  }

  return {weights, within, CHANCE, score, blend, rate, order};
})();
