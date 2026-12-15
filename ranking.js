/* Rank already sourced candidates. No requests, randomness or journal writes here. */
const Ranking = (() => {
  const weights = Object.freeze({relevance:.35, personal:.30, community:.15, timeliness:.10, discovery:.10});
  const clamp = n => Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : null;
  const norm = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const bit = (value, threshold) => value == null ? '?' : value >= threshold ? '1' : '0';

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

  function order(candidates, {source = {}, existing = [], weights:overrides, year = new Date().getUTCFullYear()} = {}) {
    const profile = Patterns.profile(existing,source);
    const creators = new Set(existing.map(w => norm(w.by)).filter(Boolean));
    function evaluate(c) {
      // The legacy rank is a distance (0 for a direct memory, 6 for a two-hop path).
      const relevance = clamp(c.relevance) ?? clamp(c.confidence) ??
        (Number.isFinite(c.rank) ? 1/(1 + Math.max(0,c.rank)/6) : null);
      const personal = clamp(c.personal) ?? profile.preference(c);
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
      return {...c,pattern,rates,signals,score:score(signals,overrides)};
    }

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
    const pool = candidates.filter(c => c?.id).map(evaluate)
      .sort((a,b) => Number(b.verified === true)-Number(a.verified === true) || b.score-a.score)
      .filter(c => !duplicate(c));

    const result = [];
    const slots = [['strong','relevance'],['personal','personal'],['discovery','discovery']];
    while (pool.length) {
      const paths = new Set(), authors = new Set(), categories = new Set();
      const path = c => c.via?.[0] || c.relationshipType || c.head;
      for (const [slot,focus] of slots) {
        if (!pool.length) break;
        let best = -Infinity, index = 0;
        const hasMatch = slot === 'personal' && pool.some(c => c.signals.personal >= .6);
        pool.forEach((c,i) => {
          const signal = c.signals[focus];
          if (hasMatch && (signal == null || signal < .6)) return;
          let value = signal == null ? c.score : .6*c.score + .4*signal;
          if (slot === 'strong' && c.verified === true) value += .09;
          if (paths.has(path(c))) value -= .14;
          if (authors.has(norm(c.by))) value -= .12;
          if (slot === 'discovery' && categories.has(c.cat)) value -= .12;
          if (value > best) { best = value; index = i; }
        });
        const [chosen] = pool.splice(index,1);
        if (path(chosen)) paths.add(path(chosen));
        if (chosen.by) authors.add(norm(chosen.by));
        if (chosen.cat) categories.add(chosen.cat);
        result.push({...chosen,slot});
      }
    }
    return result;
  }

  return {weights, score, order};
})();
