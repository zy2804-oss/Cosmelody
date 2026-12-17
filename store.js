/* A cover for everything. Where a real one cannot load, the title itself becomes one. */
const Covers = (() => {
  const bad = new Set(), made = new Map(), HUE = {Music:[172,200],Screen:[205,228],Books:[150,176],People:[188,160],Games:[160,214]};
  function draw(w) {
    const key = w.title + w.kind + w.by; if (made.has(key)) return made.get(key);
    const W = 480, H = w.cat === 'Screen' ? 595 : w.cat === 'Books' ? 725 : w.cat === 'Games' ? 480 : 480, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W; cv.height = H; let s = [...key].reduce((a,x) => (a*31+x.codePointAt(0))%2147483647,7); const r = () => (s = (s*16807)%2147483647)/2147483647, [a,b] = HUE[w.cat] || HUE.Music;
    c.fillStyle = `hsl(${b} 34% 8%)`; c.fillRect(0,0,W,H);
    for (let i = 0; i < 3; i++) { const x = W*r(), y = H*(.1+.8*r()), q = W*(.45+.5*r()), g = c.createRadialGradient(x,y,0,x,y,q); g.addColorStop(0,`hsl(${a+(b-a)*r()} 42% ${i ? 22 : 34}% / .85)`); g.addColorStop(1,'transparent'); c.fillStyle = g; c.fillRect(0,0,W,H); }
    for (let i = 0; i < 900; i++) { c.globalAlpha = .05+.35*r()*r(); c.fillStyle = r() < .2 ? '#f6e7d2' : '#d8ebe8'; const q = .6+1.3*r(); c.fillRect(W*r(),H*r(),q,q); } c.globalAlpha = 1;
    const zh = /[㐀-鿿぀-ヿ가-힣]/.test(w.title), words = zh ? [...w.title] : w.title.split(' '), font = n => `500 ${n}px 'Helvetica Neue', Helvetica, Arial, 'PingFang TC', 'PingFang SC', 'Noto Sans TC', sans-serif`, box = W-56, lay = n => { c.font = font(n); if ('letterSpacing' in c) c.letterSpacing = zh ? '0px' : -n*.055 + 'px'; const out = []; let l = ''; for (const x of words) { const t = l ? l + (zh ? '' : ' ') + x : x; if (c.measureText(t).width > box && l) { out.push(l); l = x; } else l = t; } out.push(l); return out; };
    let n = zh ? 96 : 92, lines = lay(n); while (n > 26 && (lines.length > 4 || lines.some(l => c.measureText(l).width > box))) lines = lay(n -= 4); const y0 = (H-480)/2+480-26-(lines.length-1)*n*.98; c.fillStyle = '#E9EEEC'; c.textBaseline = 'alphabetic'; lines.forEach((l,i) => c.fillText(l,28,y0+i*n*.98-4));
    const u = cv.toDataURL('image/jpeg',.86); made.set(key,u); return u;
  }
  /* a picture that will not load is swapped for the drawn one, everywhere it shows */
  let missed = 0, shown = 0; const miss = src => { if (src && /^https?:/.test(src)) { bad.add(src); missed++; } }, bar = {has:src => bad.has(src) || (missed > 2 && !shown && /^https?:/.test(src))};
  document.addEventListener('load',e => { if (e.target.tagName === 'IMG' && /^https?:/.test(e.target.getAttribute('src') || '')) shown++; },true);
  document.addEventListener('error',e => { const i = e.target; if (i.tagName !== 'IMG' || !/^https?:/.test(i.getAttribute('src') || '')) return; miss(i.getAttribute('src')); const id = i.dataset.cover, w = id && (known.get(id) || Store.work(id)); if (w && w.cat !== 'Personal Stars') i.src = draw(w); },true); const known = new Map();
  return {draw,bad:bar,miss,known};
})();

/* What this visitor has: stars, notes, links, Later, kept threads. Saved in their own browser. */
const Store = (() => {
  const KEY = 'my-universe-demo-1', blank = () => ({note:'',added:[],removed:[],renamed:{},gAdd:[],gDrop:[],cr:{},photo:''});
  const seed = () => {
    const order = 'anti woods sunset dream smoke chung grrl nine after cactus june faye under beijing crystal happy a24 dalian'.split(' '), stars = {};
    for (const id in SEED.stars) { const [x,y,z,note] = SEED.stars[id]; stars[id] = {...blank(),p:[x,y,z],note,at:1000 - order.indexOf(id)}; }
    return {v:2,stars,links:SEED.links.map(l => [...l]),later:SEED.later.map(id => ({id,from:'dream'})),passed:[],kept:[],letgo:[],custom:{},mix:65};
  };
  let S, can = true;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch { can = false; }
  if (!S || !S.stars) S = seed();
  /* someone who used the first demo keeps everything, and gets the three new stars */
  Object.values(S.custom || {}).forEach(w => { if (w.cat === 'Themes') { w.cat = 'Personal Stars'; w.kind = 'Personal star'; } if (w.cat === 'Personal Stars' && / I named$/.test(w.by)) { w.by = ''; w.genre = []; } });
  if (!S.v) { const n = seed(); S.v = 2; for (const id of ['anti','woods','sunset']) if (!S.stars[id]) { S.stars[id] = n.stars[id]; S.stars[id].at = Date.now(); } if (!S.links.some(l => l[0] === 'woods' && l[1] === 'anti')) S.links.push(['woods','anti','fact','The same singer']); }
  for (const id in S.more || {}) if (WORKS[id]) WORKS[id].more = {...WORKS[id].more,...S.more[id]};
  let timer;
  const write = () => { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY,JSON.stringify(S)); can = true; } catch { can = false; } return can; };
  addEventListener('pagehide',() => timer && write());
  const api = {
    get s() { return S; }, get can() { return can; },
    save() { clearTimeout(timer); timer = setTimeout(write,350); }, write,
    reset() { Patterns.reset(); S = seed(); write(); },
    work: id => S.custom[id] || WORKS[id],
    has: id => !!S.stars[id],
    /* her photo, then the real cover, then one drawn from the title */
    cover(id) { const w = api.work(id); if (!w) return ''; return (S.stars[id] && S.stars[id].photo) || (w.img && !Covers.bad.has(w.img) ? w.img : '') || (w.cat === 'Personal Stars' ? '' : Covers.draw(w)); },
    hold(id) { const w = WORKS[id]; if (w && w.made) S.custom[id] = w; },
    by(id) { const w = api.work(id); return [w.by,w.year].filter(Boolean).join(', '); },
    ids: () => Object.keys(S.stars).sort((a,b) => S.stars[b].at - S.stars[a].at),
    near: id => S.links.filter(l => l[0] === id || l[1] === id).map(l => ({id:l[0] === id ? l[1] : l[0],k:l[2],why:l[3]})),
    // Keep one undirected edge per pair and retain its orientation for Sky.sync.
    changeLink(from, to, next) {
      if (from === to || !api.has(from) || !api.has(to)) return false;
      const index = S.links.findIndex(([a,b]) =>
        (a === from && b === to) || (a === to && b === from));
      const old = S.links[index];
      const links = S.links.slice();
      if (next) {
        if (!['mine','fact','guess'].includes(next.k)) return false;
        const endpoints = old ? old.slice(0,2) : [from,to];
        links[index < 0 ? links.length : index] = [...endpoints,next.k,(next.why ?? '').trim()];
      } else {
        if (!old) return false;
        links.splice(index,1);
      }
      const previous = S.links;
      S.links = links;
      if (write()) return true;
      S.links = previous;
      api.save();
      return false;
    },
    /* a new star settles near what it is linked to, and never on top of another */
    spot(links) {
      let p = [0,0,0]; links.forEach(([id]) => S.stars[id] && S.stars[id].p.forEach((v,i) => p[i] += v)); if (!links.length) p = [.25,-.8,.4];
      const l0 = Math.hypot(...p) || 1, push = links.length > 1 ? .16 : .55; p = [p[0]/l0+.4*push,p[1]/l0-.9*push,p[2]/l0+.2*push];
      for (let n = 0; n < 60; n++) { const l = Math.hypot(...p) || 1; p = p.map(v => v/l*.95); for (const id in S.stars) { const q = S.stars[id].p, v = p.map((a,i) => a-q[i]), m = Math.hypot(...v) || .01; if (m < .5) p = p.map((a,i) => a+v[i]/m*(.5-m)*.5); } }
      return p.map(v => +v.toFixed(4));
    },
    /* links: [[id, why, kind]] */
    add(work,links,extra) {
      if (!WORKS[work.id] || work.made) S.custom[work.id] = work;
      S.stars[work.id] = {...blank(),p:api.spot(links),at:Date.now(),...extra};
      for (const [id,why,k] of links) if (S.stars[id]) S.links.push([work.id,id,k,why]);
      S.later = S.later.filter(x => x.id !== work.id); api.save();
    },
    remove(id) {
      const was = JSON.stringify(S); delete S.stars[id]; S.links = S.links.filter(l => l[0] !== id && l[1] !== id); S.kept = S.kept.filter(k => k.star !== id); api.save();
      return () => { S = JSON.parse(was); api.save(); };
    },
    snapshot() { const was = JSON.stringify(S); return () => { S = JSON.parse(was); api.save(); }; }
  };
  return api;
})();

/* reading a note: names and places first, then feelings */
function extract(text) {
  const out = [], names = new Set(Store.ids().map(id => Store.work(id).title)), put = (label,at,len) => { if (!out.some(o => o.label.toLowerCase() === label.toLowerCase())) out.push({label,at,len}); };
  const small = new Set('The A An I It Its In On At My We He She They This That And But So When Where With Of For To Once After Before Then There Here If Later Now Still Maybe Because While Every Some Her His'.split(' '));
  for (const m of text.matchAll(/[A-Z][\p{L}’']*(?:-[\p{L}]+)*(?:\s+[A-Z][\p{L}’']*(?:-[\p{L}]+)*)*/gu)) {
    let w = m[0].replace(/\s+I$/,''), at = m.index; const start = at;
    while (small.has(w.split(/\s/)[0]) && /\s/.test(w)) { const cut = w.match(/^\S+\s+/)[0].length; w = w.slice(cut); at += cut; }
    const opens = start === 0 || /[.!?\n]\s*$/.test(text.slice(0,start));
    if (w.length < 3 || small.has(w) || (opens && !/\s/.test(w) && !names.has(w))) continue; put(w,at,w.length);
  }
  const feel = [[/\bdream\w*/i,'dream'],[/\b(remember\w*|memor\w*)/i,'memory'],[/\b(wander|walk)\w*/i,'walking'],[/\balleys?\b/i,'alleys'],[/\brain\w*/i,'rain'],[/\b(nights?|midnight)\b/i,'night'],[/\bsunsets?\b/i,'sunset'],[/\bautumn\b/i,'autumn'],[/\bwinter\b/i,'winter'],[/\bsummer\b/i,'summer'],[/\bhapp(y|iness|ily)\b/i,'happy'],[/\blove\b/i,'love'],[/\blonel(y|iness)\b/i,'lonely'],[/\bquiet\w*/i,'quiet'],[/\bhome\b/i,'home'],[/\b(friends?|friendship|bestie)\b/i,'friendship'],[/\bdanc\w*/i,'dancing'],[/\bhope\w*/i,'hope'],[/\bcit(y|ies)\b/i,'city'],[/\bwarm\w*/i,'warm'],[/\bcold\b/i,'cold'],[/秋/,'秋天'],[/夜|晚上/,'夜晚'],[/雨/,'雨'],[/梦|夢/,'梦'],[/走路|散步/,'散步'],[/胡同/,'胡同'],[/开心|快乐/,'开心'],[/想念|怀念/,'想念'],[/朋友/,'朋友'],[/家/,'家']];
  for (const [re,label] of feel) for (const m of text.matchAll(new RegExp(re.source,'gi'))) if (!out.some(o => m.index >= o.at && m.index < o.at+o.len)) { put(label,m.index,m[0].length); break; }
  return out.sort((a,b) => a.at-b.at).slice(0,24);
}

const COUNT = ['no','one','two','three','four','five','six','seven','eight','nine','ten'], word = n => COUNT[n] || String(n), cap = s => s.charAt(0).toUpperCase() + s.slice(1);

const Find = {
  ways:from => Mind.ways(from),
  how(via) { const n = new Map(); via.forEach(id => { const k = Store.work(id).kind.toLowerCase(); n.set(k,(n.get(k) || 0)+1); }); const l = [...n].map(([k,c]) => c > 1 ? word(c) + ' ' + (k === 'person' ? 'people' : k + 's') : (/^[aeiou]/.test(k) ? 'an ' : 'a ') + k); return l.length ? 'through ' + (l.length > 1 ? l.slice(0,-1).join(', ') + ' and ' : '') + l[l.length-1] : ''; },
  trail(id,from) { if (!Store.work(from)) return ''; const E = [...FACTS,...MEETS,...Store.s.links]; let ring = [[from]], seen = new Set([from]); while (ring.length) { const n = []; for (const p of ring) for (const [a,b] of E) { const at = p[p.length-1], to = a === at ? b : b === at ? a : null; if (!to || seen.has(to) || !Store.work(to)) continue; seen.add(to); if (to === id) return ['From ' + Store.work(from).title,Find.how(p.slice(1))].filter(Boolean).join(', '); n.push([...p,to]); } ring = n; } return 'From ' + Store.work(from).title; },
  /* what a newcomer could be linked to */
  links(w) {
    const out = [], put = (id,why,k) => { if (id !== w.id && Store.has(id) && !out.some(o => o[0] === id)) out.push([id,why,k]); };
    /* a tie that AI found stays a suggestion, however sure it sounds */
    for (const [a,b,say,,k = 'fact'] of [...FACTS,...Object.values(Store.s.ties || {}).flat()]) { if (a === w.id) put(b,say,k); if (b === w.id) put(a,say,k); }
    for (const id of Store.ids()) { const v = Store.work(id), say = w.kind === 'Person' ? Facts.credited(w,v) : v.kind === 'Person' ? Facts.credited(v,w) : ''; if (say) put(id,say,'fact'); }
    const own = Mind.hands(w); for (const id of Store.ids()) { if (w.kind === 'Person') { const h = [...Mind.hands(id)].find(([k]) => Mind.norm(w.title).startsWith(k) || k.startsWith(Mind.norm(w.title))); if (h) put(id,cap(Mind.did(h[1].roles).split(' and ')[0]) + ' it','fact'); } else for (const [k,h] of Mind.hands(id)) if (own.has(k)) { put(id,h.name + ' is behind both','fact'); break; } }
    const by = (w.by || '').toLowerCase();
    for (const id of Store.ids()) {
      const v = Store.work(id), note = Store.s.stars[id].note;
      if (w.cat !== 'Personal Stars' && by.length > 3 && v.by && v.by.toLowerCase().includes(by) && v.cat !== 'Personal Stars' && !/^(singer|novelist|film director)/.test(by)) put(id,'Also ' + w.by,'fact');
      if (by && v.kind === 'Person' && by.includes(v.title.toLowerCase())) put(id,'Made by ' + v.title,'fact');
      if (w.kind === 'Person' && v.by && v.by.toLowerCase().includes(w.title.toLowerCase())) put(id,'Made by ' + w.title,'fact');
      if (w.title.length > 3 && note.toLowerCase().includes(w.title.toLowerCase())) put(id,'I wrote about it in this note','mine');
    }
    if (w.cat === 'Personal Stars') {
      const words = w.title.toLowerCase().split(/[^\p{L}]+/u).filter(x => (x.length > 3 || /[㐀-鿿]/.test(x)) && !/^(first|last|this|that|these|those|with|from|when|where|what|which|someone|something|somewhere|about|after|before|into|over|your|mine|their|some|every|days?|years?|time|place|person|feeling)$/.test(x));
      for (const id of Store.ids()) for (const x of words) { const m = Store.s.stars[id].note.match(new RegExp('(?:\\S+\\s+)?\\S*' + x + '\\S*(?:\\s+\\S+)?','iu')); if (m) { put(id,'I wrote “' + m[0].replace(/^[^\p{L}]+|[^\p{L}]+$/gu,'').toLowerCase() + '”','mine'); break; } }
    }
    return out.slice(0,6);
  }
};

/* Looking online. MusicBrainz for songs, Open Library for books, Wikipedia for films, games and people. No keys.
   A page that may not call other sites (a preview, for one) falls back to the demo's own shelf, and says so. */
/* after two refusals in a row the page knows it may not call out, and stops trying */
const Net = {fails:0,get shut() { return this.fails > 1; }};
const Search = (() => {
  const get = async (url,signal) => { let r; try { r = await fetch(url,{signal}); } catch (e) { if (e.name === 'TypeError') Net.fails++; throw e; } Net.fails = 0; if (!r.ok) throw Error(r.status); return r.json(); };
  const esc = s => s.replace(/["\\]/g,'\\$&'), make = o => ({year:'',img:'',genre:[],tags:[],more:{},out:null,line:'',...o});
  /* songs: Apple’s catalogue knows covers and dates. The year is the earliest release found, never a reissue. */
  async function songs(q,s) {
    const j = await get('https://itunes.apple.com/search?entity=song&limit=25&term=' + encodeURIComponent(q.replace(',',' ')),s), by = new Map();
    for (const r of j.results || []) { if (!r.trackName || /\b(live|remix|karaoke|instrumental|tribute|cover)\b/i.test(r.trackName + ' ' + (r.collectionName || ''))) continue; const k = Mind.norm(r.trackName.replace(/\s*[([].*$/,'') + r.artistName), y = (r.releaseDate || '').slice(0,10), d = y && y !== '1970-01-01' ? y : '9999', had = by.get(k); if (!had) by.set(k,{r,d}); else if (d < had.d) by.set(k,{r:/taylor’s|taylor's/i.test(r.trackName) ? had.r : r,d}); }
    return [...by.values()].slice(0,5).map(({r,d}) => make({id:'i' + r.trackId,title:r.trackName.replace(/\s*\((feat|with)[^)]*\)/i,''),by:r.artistName,year:d === '9999' ? '' : d.slice(0,4),kind:'Song',cat:'Music',genre:r.primaryGenreName ? [r.primaryGenreName] : [],img:(r.artworkUrl100 || '').replace('100x100bb','600x600bb'),more:r.collectionName ? {Album:r.collectionName} : {},mbq:1,at:'Apple Music',out:r.trackViewUrl ? ['Apple Music',r.trackViewUrl] : null}));
  }
  async function books(q,s) {
    const j = await get('https://openlibrary.org/search.json?limit=3&fields=key,title,author_name,first_publish_year,cover_i&q=' + encodeURIComponent(q.replace(',',' ')),s);
    return (j.docs || []).filter(d => d.cover_i).slice(0,3).map(d => make({id:'b' + d.key.replace(/\W|works/g,''),title:d.title,by:(d.author_name || [])[0] || '',year:String(d.first_publish_year || ''),kind:'Book',cat:'Books',img:'https://covers.openlibrary.org/b/id/' + d.cover_i + '-L.jpg',at:'Open Library',out:['Open Library','https://openlibrary.org' + d.key]}));
  }
  async function wiki(q,s) {
    const j = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=10&prop=description%7Cpageimages&piprop=thumbnail&pithumbsize=500&pilicense=any&gsrsearch=' + encodeURIComponent(q),s);
    const kinds = [[/\bvideo game\b/i,'Game','Games'],[/\b(television|tv|drama|web|anime) (series|sitcom|drama)\b|\bminiseries\b|\bsitcom\b/i,'Series','Screen'],[/\bfilm\b(?!.*\b(director|actor|actress|producer|score|soundtrack|company|festival|series|critic|composer)\b)/i,'Film','Screen'],[/\b(singer|musician|band|boyband|boy group|girl group|musical group|duo|rapper|actor|actress|film director|filmmaker|director|novelist|writer|author|composer|poet|artist)\b/i,'Person','People']];
    return Object.values((j.query || {}).pages || {}).sort((a,b) => a.index-b.index).map(p => { const t = p.description || '', k = kinds.find(x => x[0].test(t)); if (!k) return null; const by = (t.match(/\bby (.+)$/i) || [])[1];
      return make({id:'w' + p.pageid,title:p.title.replace(/\s*\([^)]*\)$/,''),by:k[1] === 'Person' ? cap(t.replace(/\s*\([^)]*\)/,'')) : by || '',year:k[1] === 'Person' ? '' : (t.match(/\b(1[89]|20)\d\d\b/) || [''])[0],kind:k[1],cat:k[2],img:(p.thumbnail || {}).source || '',line:cap(t) + '.',at:'Wikipedia',out:['Wikipedia','https://en.wikipedia.org/?curid=' + p.pageid]}); })
      .filter(Boolean).slice(0,5);
  }
  return {
    /* every source on its own: one that is slow or down does not hold the others */
    async online(q,signal) {
      const r = await Promise.allSettled([songs(q,signal),books(q,signal),wiki(q,signal)]), ok = r.filter(x => x.status === 'fulfilled');
      if (!ok.length) throw Error('offline');
      const lists = ok.map(x => x.value), out = [], t = q.split(',')[0].trim().toLowerCase();
      while (lists.some(l => l.length)) for (const l of lists) if (l.length) out.push(l.shift());
      return out.sort((a,b) => (Mind.norm(b.title) === Mind.norm(t)) - (Mind.norm(a.title) === Mind.norm(t))).slice(0,12);
    },
    /* the shelf that comes with the page: instant, forgiving about spaces, accents and one wrong letter */
    shelf(q) {
      const t = Mind.norm(q.split(',')[0]), who = Mind.norm(q.split(',')[1] || ''); if (!t) return [];
      const near = (a,b) => { if (Math.abs(a.length-b.length) > 1 || a.length < 5) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i+1) === b.slice(i+1) || a.slice(i+1) === b.slice(i) || a.slice(i) === b.slice(i+1); };
      /* a match starts where a word starts, so "la la" is La La Land and not El Alamein */
      const han = /[㐀-鿿぀-ヿ가-힣]/.test(t), at = (n,raw) => { if (!n.includes(t)) return false; if (han) return true; const l = raw.split(/[^\p{L}\p{N}’']+/u).map(Mind.norm).filter(Boolean); return l.some((x,i) => l.slice(i).join('').startsWith(t)); };
      const score = (n,aka,by,rest,raw) => n === t ? 0 : aka.some(x => x === t) ? .5 : n.startsWith(t) ? 1 : at(n,raw[0]) || aka.some(x => x.includes(t)) ? 2 : at(by,raw[1]) ? 3 : at(rest,raw[2]) ? 4 : near(n,t) ? 5 : 9;
      const l = Object.values({...WORKS,...Store.s.custom}).filter(w => w.cat !== 'Personal Stars' && !w.made && !Store.has(w.id)).map(w => ({w,n:score(Mind.norm(w.title),(w.aka || '').split(/\s*,\s*/).flatMap(x => [Mind.norm(x),...x.split(' ').map(Mind.norm)]).filter(Boolean),Mind.norm(w.by + Object.values(w.more || {}).join(' ')),Mind.norm([w.kind,w.cat,w.genre.join(' '),(w.more || {}).Language || ''].join(' ')),[w.title,w.by + ' ' + Object.values(w.more || {}).join(' '),[w.kind,w.cat,w.genre.join(' '),(w.more || {}).Language || ''].join(' ')])}));
      const known = new Set(Object.values(WORKS).filter(w => w.kind === 'Film').map(w => Mind.norm(w.title) + w.year));
      for (const f of Films.list) { if (known.has(f.n + f.y)) continue; const n = score(f.n,[],f.c,f.g,[f.t,f.d + ' ' + f.k,'film screen ' + f.gs]); if (n < 9) l.push({f,n:n+.2}); }
      return l.filter(x => x.n < 9 && (!who || Mind.norm(x.w ? x.w.by + x.w.title : x.f.c).includes(who))).sort((a,b) => a.n-b.n || (b.f ? +b.f.y : 2100)-(a.f ? +a.f.y : 2100)).filter((x,i,a) => !x.f || a.slice(0,i).filter(y => y.f).length < 40).slice(0,60).map(x => x.w || Films.work(x.f));
    },
    async fill(w,signal) {
      if (w.kind !== 'Song') return w;
      const wait = n => new Promise(r => setTimeout(r,n)), calm = async u => { for (let i = 0; ; i++) try { return await get(u,signal); } catch (e) { if (i > 2 || (signal && signal.aborted)) throw e; await wait(1400); } };
      const MB = 'https://musicbrainz.org/ws/2/', clean = w.title.replace(/\s*[([].*$/,''), N = Mind.norm, ask = (what,q,n) => calm(MB + what + '/?fmt=json&limit=' + n + '&query=' + encodeURIComponent(q));
      /* 红豆 and 紅豆 are one title: MusicBrainz searches both, so two Chinese titles of one length are taken as the same */
      const han = t => /^\p{Script=Han}+$/u.test(t), same = t => N(t) === N(clean) || (han(N(t)) && han(N(clean)) && N(t).length === N(clean).length);
      const rough = r => /live|remix|demo|karaoke|video|instrumental/i.test(r.disambiguation || '') ? 1 : 0, pick = f => (f.recordings || []).filter(r => same(r.title)).sort((a,b) => rough(a)-rough(b) || (a['first-release-date'] || '9').localeCompare(b['first-release-date'] || '9'));
      let recs = pick(await ask('recording','recording:"' + esc(clean) + '" AND artist:"' + esc(w.by) + '"',25));
      /* Apple says Faye Wong and MusicBrainz says 王菲: find the artist by any of their names first */
      if (!recs.length) {
        await wait(1100); const who = ((await ask('artist','artist:"' + esc(w.by) + '" OR alias:"' + esc(w.by) + '"',5)).artists || []).find(a => [a.name,a['sort-name'],...(a.aliases || []).map(x => x.name)].some(n => N(n) === N(w.by)));
        if (who) { await wait(1100); recs = pick(await ask('recording','recording:"' + esc(clean) + '" AND arid:' + who.id,50)); }
      }
      if (!recs.length) return w;
      const first = recs.map(x => (x['first-release-date'] || '').slice(0,4)).filter(Boolean).sort()[0];
      /* some versions have no credits written down, so up to three are asked */
      let j = null; for (const r of recs.slice(0,3)) { await wait(1100); const x = await calm(MB + 'recording/' + r.id + '?fmt=json&inc=artist-credits+releases+genres+artist-rels+work-rels+work-level-rels'); j = j || x; if ((x.relations || []).some(y => y.work || y.type === 'producer')) { j = x; break; } }
      const more = {...w.more}, names = {}, LANG = {eng:'English',kor:'Korean',jpn:'Japanese',cmn:'Mandarin',yue:'Cantonese',zho:'Chinese',fra:'French',spa:'Spanish',deu:'German',ita:'Italian',por:'Portuguese',nan:'Taiwanese Hokkien',zxx:'No words'}; (j.relations || []).forEach(r => r.work && (r.work.languages || [r.work.language]).forEach(l => LANG[l] && (names.Language = names.Language || new Set()).add(LANG[l])));
      /* the singer keeps the name this star already uses */
      const sung = j['artist-credit'] || [], me = new Set(sung.length === 1 ? [sung[0].name,(sung[0].artist || {}).name].map(N) : []);
      const put = (k,n) => { if (n && me.has(N(n))) n = w.by; if (n) (names[k] = names[k] || new Set()).add(n); }, scan = rels => (rels || []).forEach(r => { const n = (r.artist || {}).name; if (r.type === 'producer') put('Producer',n); if (/arranger$|^orchestrator$/.test(r.type)) put('Arranger',n); if (r.type === 'performance' && (r.attributes || []).includes('cover')) put('Version','A cover'); if (r.type === 'composer' || r.type === 'writer') put('Music',n); if (r.type === 'lyricist' || r.type === 'writer') put('Lyrics',n); if (r.work) scan(r.work.relations); });
      scan(j.relations); for (const k in names) more[k] = [...names[k]].join(', ');
      const g = (j.genres || []).sort((a,b) => b.count-a.count).slice(0,2).map(g => cap(g.name)); /* the label and the cover count only from the first real album or single, never from a compilation */
      const rel = (recs[0].releases || []).filter(x => x.status !== 'Bootleg' && x['release-group'] && /Album|Single|EP/.test(x['release-group']['primary-type'] || '') && !(x['release-group']['secondary-types'] || []).length && (x.date || '').slice(0,4) === (recs[0]['first-release-date'] || '-').slice(0,4)).sort((a,b) => a.date.localeCompare(b.date))[0];
      if (rel && !more.Label) try { await wait(1100); const l = [...new Set(((await calm('https://musicbrainz.org/ws/2/release/' + rel.id + '?fmt=json&inc=labels'))['label-info'] || []).map(x => x.label && x.label.name).filter(n => n && n !== '[no label]'))]; if (l.length) more.Label = l.slice(0,2).join(', '); } catch { /* the rest is still true */ }
      const group = rel && rel['release-group'] && rel['release-group'].id;
      return {...w,more,img:w.img || (group ? 'https://coverartarchive.org/release-group/' + group + '/front-500' : ''),src:{MusicBrainz:'https://musicbrainz.org/recording/' + j.id},year:first && (!w.year || first < w.year) ? first : w.year,genre:g.length ? g : w.genre};
    },
    async art(w) {
      const album = w.kind === 'Album', N = Mind.norm, t = N(w.title), han = /^\p{Script=Han}+$/u, j = await get('https://itunes.apple.com/search?entity=' + (album ? 'album' : 'song') + '&limit=10&term=' + encodeURIComponent(w.title + ' ' + w.by));
      const alike = x => { const n = N(String((album ? x.collectionName : x.trackName) || '').replace(/\s*[([].*$/,'')); return n === t || n === N(w.title.replace(/\s*[([].*$/,'')) || (han.test(n) && han.test(t) && n.length === t.length); };
      const m = (j.results || []).find(x => alike(x) && (N(x.artistName).includes(N(w.by.split(',')[0]).slice(0,8)) || /[㐀-鿿]/.test(w.by))); return m ? m.artworkUrl100.replace('100x100bb','600x600bb') : ''; },
    async poster(w) { const l = await wiki(w.title + ' ' + (w.kind === 'Person' ? '' : w.year + ' ' + (w.kind === 'Game' ? 'video game' : w.kind === 'Series' ? 'television series' : w.kind.toLowerCase()))); const m = l.find(x => Mind.norm(x.title) === Mind.norm(w.title.replace(/[㐀-鿿]/g,''))) ; return m ? m.img : ''; },
    async link(url,signal) { const j = await get('https://open.spotify.com/oembed?url=' + encodeURIComponent(url),signal); return make({id:'s' + (url.match(/(\w{16,})/) || [0,Date.now().toString(36)])[1].slice(0,24),title:j.title,by:'',kind:'Song',cat:'Music',img:j.thumbnail_url || '',at:'Spotify',out:['Spotify',url]}); }
  };
})();

/* thirteen thousand films, fetched only when someone is looking for something */
const Films = (() => {
  let asked; const api = {list:[],load() { return asked = asked || new Promise(done => { const t = document.createElement('script'); t.src = 'films.js'; t.onload = () => { api.list = (window.FILMS || '').split('\n').map(r => { const [t,y,d,c,g,p] = r.split('\t'); return {t,y,d,k:c,p,gs:g,n:Mind.norm(t),c:Mind.norm(d + c),g:Mind.norm('film screen ' + g)}; }); window.FILMS = ''; done(); }; t.onerror = () => done(); document.head.append(t); }); },
    work(f) { const more = {}; if (f.d) more.Director = f.d; if (f.k) more.Cast = f.k.split(';').join(', '); return {id:'f' + f.y + f.n.slice(0,22),title:f.t,by:f.d || (f.k ? 'With ' + f.k.split(';').slice(0,2).join(' and ') : ''),year:f.y,kind:'Film',cat:'Screen',genre:f.gs ? f.gs.split(';') : [],tags:[],more,line:'',img:'https://upload.wikimedia.org/wikipedia/' + f.p,out:['Wikipedia','https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(f.t + ' ' + f.y + ' film')]}; }};
  return api;
})();
/* covers for things on the shelf that came without one, from Wikipedia or Apple, where the page may ask */
const Pics = (() => { const tried = new Set(); return {async find(w) { if (!w || Net.shut || (w.img && !Covers.bad.has(w.img)) || w.cat === 'Personal Stars' || tried.has(w.id)) return false; tried.add(w.id); try { const u = w.cat === 'Music' ? null : w.kind === 'Person' ? await Facts.portrait(w) : await Search.poster(w), a = w.cat === 'Music' ? await Search.art(w) : null, src = u || a; if (!src) return false; w.img = src; if (Store.s.custom[w.id]) Store.save(); else if (WORKS[w.id]) { (Store.s.imgs = Store.s.imgs || {})[w.id] = src; Store.save(); } return true; } catch { return false; } },async warm() { for (const id of Store.ids()) if (!Net.shut && Store.work(id).cat !== 'Personal Stars' && !Store.work(id).img) { await this.find(Store.work(id)); await new Promise(r => setTimeout(r,700)); } }}; })();
for (const id in Store.s.imgs || {}) if (WORKS[id] && !WORKS[id].img) WORKS[id].img = Store.s.imgs[id];
