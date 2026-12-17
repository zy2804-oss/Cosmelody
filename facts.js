/* Facts: what can be checked about a work, and where it was checked.

   Each category has its own sources. All of these answer a web page directly and need no key.

     Music    MusicBrainz: who wrote, arranged and produced it. Apple Music: search and cover. Cover Art Archive: cover if Apple has none.
              Albums use Wikidata.
     Screen   Wikidata: director, writer, cast, camera, score, studio. Wikipedia: search and poster.
     Games    Wikidata: developer, publisher, platforms, series. Wikipedia: search and cover.
     Books    Open Library: search, first year, every edition and its cover. Wikidata: original title, adaptations.
     People   Wikidata: one identity for one person, whatever the work or the spelling. Wikipedia: search and portrait.
     Personal Stars   nothing. They are the visitor's own.

   A fact is only kept when the work is certainly the same one: the maker matches, or the page it came from names it.
   Nothing here is written by AI, and nothing the visitor typed is ever replaced. */
const Facts = (() => {
  const norm = s => Mind.norm(s), MANY = ['en','mul','zh','ja','ko'];
  const WD = 'https://www.wikidata.org/', API = WD + 'w/api.php?format=json&origin=*&';
  const ask = async (url,signal) => { let r = await fetch(url,{signal}); if (r.status === 429) { await new Promise(y => setTimeout(y,1500)); r = await fetch(url,{signal}); } if (!r.ok) throw Error(r.status); return r.json(); };

  /* ---------------------------------------------------------------- Wikidata */
  /* who made it, and the words a description uses for this kind of thing */
  const KIND = {
    Film:{maker:['P57'],is:/\b(film|movie)\b/i}, Series:{maker:['P170','P57','P58'],also:['P449'],is:/\b(series|sitcom|drama|miniseries|anime)\b/i},
    Game:{maker:['P178','P123'],is:/\bgame\b/i}, Book:{maker:['P50'],is:/\b(novel|novella|book|memoir|stories|story|poem|poetry|essay|literary|written work|collection)\b/i},
    Song:{maker:['P175'],is:/\b(song|single|composition)\b/i}, Album:{maker:['P175'],is:/\balbum|EP\b/i}, Person:{maker:[],is:/./}
  };
  /* the detail shown, the Wikidata property behind it, and how many to keep */
  const SHOWN = {
    Film:[['Director','P57',3],['Writer','P58',4],['Cast','P161',8],['Camera','P344',2],['Score','P86',3],['Studio','P272',3],['Made in','P495',3],['Language','P364',4],['Based on','P144',2]],
    Series:[['Created by','P170',3],['Director','P57',3],['Cast','P161',8],['Score','P86',3],['Shown on','P449',2],['Made in','P495',3],['Language','P364',4],['Based on','P144',2]],
    Game:[['Developer','P178',3],['Publisher','P123',3],['Platforms','P400',6],['Score','P86',3],['Part of','P179',1],['Based on','P144',2]],
    Book:[['Language','P407',2],['Part of','P179',1],['Based on','P144',2],['Adapted as','P4969',4]],
    Album:[['Producer','P162',4],['Label','P264',2]],
    Person:[['Member of','P463',3],['Known for','P800',4]]
  };
  const place = c => +((((c.qualifiers || {}).P1545 || [])[0] || {}).datavalue || {}).value || 999;
  const live = (e,p) => { const all = ((e.claims || {})[p] || []).filter(c => c.rank !== 'deprecated' && c.mainsnak.datavalue), best = all.filter(c => c.rank === 'preferred'); return (best.length ? best : all).sort((a,b) => place(a)-place(b)); };
  const value = c => c.mainsnak.datavalue.value, ids = (e,p) => live(e,p).map(value).map(v => v && v.id).filter(Boolean);
  /* a claim copied over from a Wikipedia has no source of its own */
  const cited = c => (c.references || []).some(r => Object.keys(r.snaks || {}).some(p => !['P143','P4656','P813'].includes(p)));
  const year = e => live(e,'P577').map(c => (String(value(c).time || '').match(/^\+(\d{4})/) || [])[1]).filter(Boolean).sort()[0] || '';
  const said = e => ['en','mul','zh','ja','ko'].map(l => (e.labels || {})[l]).filter(Boolean)[0]?.value || '';
  const names = e => [...new Set([...Object.values(e.labels || {}).map(x => x.value),...Object.values(e.aliases || {}).flat().map(x => x.value)])];
  async function entities(list,props,signal) { const out = {}; for (let i = 0; i < list.length; i += 45) Object.assign(out,(await ask(API + 'action=wbgetentities&props=' + encodeURIComponent(props) + '&languages=' + encodeURIComponent(MANY.join('|')) + '&ids=' + encodeURIComponent(list.slice(i,i+45).join('|')),signal)).entities || {}); return out; }

  const TRADES = [/\b(singer|songwriter|musician|musical artist|rapper|composer|lyricist|producer|pianist|guitarist|vocalist|dj)\b/i,/\b(actor|actress)\b/i,/\b(writer|novelist|author|poet|essayist)\b/i,/\b(director|filmmaker|screenwriter)\b/i,/\b(band|boyband|group|duo|trio)\b/i];
  /* which Wikidata entry is this work? No answer is better than a wrong one */
  async function identify(w,signal) {
    const K = KIND[w.kind], page = /^w(\d+)$/.exec(w.id); if (!K) return null;
    const known = w.wd || (page && Object.values((await ask('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageprops&ppprop=wikibase_item&pageids=' + page[1],signal)).query?.pages || {})[0]?.pageprops?.wikibase_item);
    if (known) return (await entities([known],'claims|labels|aliases|descriptions|sitelinks',signal))[known] || null;
    const title = w.title.replace(/\s*[㐀-鿿぀-ヿ]+$/,'') || w.title, han = /[㐀-鿿]/.test(title), l = await ask(API + 'action=wbsearchentities&type=item&limit=12&uselang=en&language=' + (han ? 'zh' : 'en') + '&search=' + encodeURIComponent(title),signal);
    const found = (l.search || []).map(x => x.id); if (!found.length) return null;
    const all = Object.values(await entities(found,'claims|labels|aliases|descriptions|sitelinks',signal)).filter(e => names(e).some(n => norm(n) === norm(title)));
    if (w.kind === 'Person') {
      /* the same line of work, then far better known than any namesake: three times the Wikipedia pages */
      const jobs = TRADES.filter(t => t.test(w.by || '')), pages = e => Object.keys(e.sitelinks || {}).length;
      const fits = all.filter(e => jobs.some(t => t.test((e.descriptions?.en || {}).value || ''))).sort((a,b) => pages(b)-pages(a)), [a,b] = fits;
      return a && (!b || (pages(a) > 9 && pages(a) >= pages(b)*3)) ? a : null;
    }
    const right = all.filter(e => K.is.test((e.descriptions?.en || {}).value || '')), named = [...K.maker,...(K.also || [])], makers = [...new Set(right.flatMap(e => named.flatMap(p => ids(e,p))))];
    const who = makers.length ? await entities(makers,'labels|aliases',signal) : {}, by = Mind.split(String(w.by || '').replace(/\s+and\s+|\s*&\s*/g,',')).map(norm).filter(Boolean);
    const same = right.filter(e => named.some(p => ids(e,p).some(id => who[id] && names(who[id]).some(n => by.includes(norm(n))))));
    if (same.length) return same.find(e => !w.year || Math.abs(year(e)-w.year) < 2) || same[0];
    const near = right.filter(e => w.year && Math.abs(year(e)-w.year) < 2); return !by.length && near.length === 1 ? near[0] : null;
  }

  async function wikidata(w,signal) {
    const e = await identify(w,signal); if (!e) return null;
    const want = SHOWN[w.kind], more = {}, loose = [], refs = new Set(['P19','P136'].flatMap(p => ids(e,p).slice(0,2)));
    want.forEach(([,p,n]) => ids(e,p).slice(0,n).forEach(id => refs.add(id)));
    const L = refs.size ? await entities([...refs],'labels',signal) : {}, name = id => (L[id] ? said(L[id]) : '').replace(/ language$/,'');
    for (const [k,p,n] of want) { const c = live(e,p).filter(x => value(x) && value(x).id).slice(0,n), t = [...new Set(c.map(x => name(value(x).id)).filter(Boolean))]; if (t.length) { more[k] = t.join(', '); if (!c.some(cited)) loose.push(k); } }
    if (w.kind === 'Film' && more.Director && more.Director === more.Writer) { more['Director, writer'] = more.Director; delete more.Director; delete more.Writer; }
    if (w.kind === 'Film' || w.kind === 'Series') { const t = live(e,'P2047')[0]; if (t && w.kind === 'Film') more.Length = Math.round(+value(t).amount) + ' minutes'; const s = live(e,'P2437')[0], n = live(e,'P1113')[0]; if (s) more.Seasons = String(+value(s).amount); if (n) more.Episodes = String(+value(n).amount); }
    if (w.kind === 'Book') { const t = live(e,'P1476')[0]; if (t && norm(value(t).text) !== norm(w.title)) more['Original title'] = value(t).text; }
    if (w.kind === 'Person') {
      const b = live(e,'P569')[0], y = b && (String(value(b).time).match(/^\+(\d{4})/) || [])[1], at = ids(e,'P19').map(name)[0]; if (y || at) more.Born = [y,at].filter(Boolean).join(', ');
      const east = ids(e,'P27').some(q => ['Q148','Q8646','Q14773','Q865','Q17','Q884','Q334'].includes(q)), own = live(e,'P1559').map(c => value(c).text)[0] || east && ['zh','ja','ko'].map(l => (e.labels[l] || {}).value).find(n => n && norm(n) !== norm(w.title)); if (own && norm(own) !== norm(w.title)) more['Also known as'] = own;
    }
    const out = {more,loose,wd:e.id,names:names(e),year:w.kind === 'Person' ? '' : year(e),genre:ids(e,'P136').slice(0,2).map(name).filter(g => g && !/ with | about /.test(g)).map(g => cap(g.replace(/ (film|novel|video game|fiction)$/i,''))),src:{Wikidata:WD + 'wiki/' + e.id}};
    if (w.kind === 'Person') out.genre = [];
    return out;
  }

  /* a face for a person, only when it is certainly them */
  async function portrait(w,signal) {
    const e = await identify(w,signal); if (!e) return ''; const id = live(e,'P1902').map(value)[0], file = live(e,'P18').map(value)[0], page = ((e.sitelinks || {}).enwiki || {}).title;
    /* a musician looks the way they do on Spotify */
    if (id && Music.musical(w)) { const url = 'https://open.spotify.com/artist/' + id, s = await Music.spotify(url,signal).catch(() => null); if (s && s.img) { Music.heard(w,'Spotify',url); return s.img; } }
    if (file) return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=500'; if (!page) return '';
    const j = await ask('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=any&titles=' + encodeURIComponent(page),signal);
    return ((Object.values((j.query || {}).pages || {})[0] || {}).thumbnail || {}).source || '';
  }

  /* an album that Apple Music does not have: its cover on Spotify, reached by the number Wikidata keeps */
  async function sleeve(w,signal) {
    const e = await identify(w,signal), id = e && live(e,'P2205').map(value)[0]; if (!id) return '';
    const url = 'https://open.spotify.com/album/' + id, s = await Music.spotify(url,signal); if (s.img) Music.heard(w,'Spotify',url); return s.img;
  }

  /* ---------------------------------------------------------------- one person, one star */
  const called = w => { const han = /[㐀-鿿぀-ヿ가-힣]+/g, t = [w.title,w.aka || ''].join(' '); return new Set([w.title,w.title.replace(han,''),w.aka || '',(w.more || {})['Also known as'] || '',...(t.match(han) || [])].map(norm).filter(x => x.length > 1)); };
  /* 林夕 in a catalogue is Lin Xi 林夕 here: a name that is known keeps the form it has */
  const spoken = name => { const n = norm(name), o = Object.values({...WORKS,...Store.s.custom}).find(x => x.kind === 'Person' && !x.made && called(x).has(n)); return o ? o.title : name; };
  /* the star that is already this person. "sure" when the identity is the same, otherwise the visitor is asked */
  function twin(w,known = []) {
    if (w.kind !== 'Person') return null; const mine = called(w); known.forEach(n => mine.add(norm(n)));
    for (const id of Store.ids()) { const o = Store.work(id); if (id === w.id || o.kind !== 'Person') continue; if (w.wd && idOf(o) === w.wd) return {id,sure:true}; if (w.wd && idOf(o)) continue; if ([...called(o)].some(n => mine.has(n))) return {id,sure:false}; }
    return null;
  }
  const idOf = w => w.wd || (Store.s.wd || {})[w.id];

  /* named in the credits, though not behind the work: an actor, a camera, a studio */
  const SEEN = {Cast:'is in it',Camera:'shot it',Developer:'made it',Studio:'produced it'};
  function credited(person,work) { const n = called(person), st = Store.s.stars[work.id]; for (const k in SEEN) { const list = Mind.split((st && st.cr[k]) ?? (work.more || {})[k]); if (list.some(x => n.has(norm(x)))) return person.title.replace(/\s*[㐀-鿿]+$/,'') + ' ' + SEEN[k]; } return ''; }
  /* a book and its film, a game and its series: only when both are known here by title and kind */
  function ties(w,more) {
    const out = [], all = Object.values({...WORKS,...Store.s.custom});
    const put = (k,kinds,say) => Mind.split(more[k]).forEach(t => { const hits = all.filter(o => o.id !== w.id && kinds.includes(o.kind) && norm(o.title) === norm(t)); if (hits.length === 1) out.push([w.id,hits[0].id,say]); });
    put('Based on',['Book','Film','Series','Game'],w.title + ' is based on it.'); put('Adapted as',['Film','Series','Game'],'It was adapted from ' + w.title + '.'); if (w.kind === 'Person') put('Member of',['Person'],w.title + ' is a member.');
    return out;
  }

  /* ---------------------------------------------------------------- everything known about one work */
  async function fill(w,signal) {
    if (w.cat === 'Personal Stars' || w.own || (typeof CaseStudy !== 'undefined' && CaseStudy.key(w.id))) return null;
    let f = null;
    /* Apple Music says what the song is, MusicBrainz who made it. The earliest year is MusicBrainz's to say */
    let lost = null; const miss = e => { lost = e; return null; }, a = w.cat === 'Music' ? await Music.match(w,signal).catch(miss) : null;
    if (w.kind === 'Song') { const s = await Search.fill(w,signal).catch(e => { lost = e; return w; }); f = s === w ? null : {more:s.more,year:s.year,genre:s.genre,src:s.src || {},loose:[],names:[],img:s.img}; }
    else f = await wikidata(w,signal).catch(e => { if (a) return null; throw e; });
    if (a) { f = f || {more:{...w.more},year:w.year || a.year,genre:[],src:{},loose:[],names:[]}; f = {...f,img:a.img || f.img,genre:a.genre ? [a.genre] : f.genre,year:f.year || a.year,more:{...(a.album && w.kind === 'Song' ? {Album:a.album} : {}),...f.more},src:{'Apple Music':a.url,...f.src},listen:a.url}; }
    if (w.at === 'Open Library' || /^b/.test(w.id) && w.kind === 'Book') { const u = w.out && w.out[1]; f = f || {more:{},loose:[],names:[],year:'',genre:[],src:{}}; if (u) f.src['Open Library'] = u; }
    /* nothing found and nothing reached are two different answers */
    if (!f && lost) throw lost;
    if (f) f.ties = ties(w,f.more);
    return f;
  }
  /* ---------------------------------------------------------------- further out: works that are not on the shelf yet
     From one star to the people behind it, and from them to what else they made. Every step is a fact on Wikidata,
     so the sentence on the card can be checked. Mind.ways finds the new works by their credits, like any other. */
  const MADE = {P676:'Lyrics',P86:'Music',P162:'Producer',P57:'Director',P58:'Writer',P50:'Author',P178:'Developer',P175:'By',P161:'Cast',P170:'Created by'};
  const TRADE = {Lyrics:'Lyricist',Music:'Composer',Score:'Composer',Producer:'Producer',Arranger:'Producer',Director:'Director',Writer:'Writer','Director, writer':'Director',Author:'Writer',Translator:'Writer'};
  const IS = {Q7366:'Song',Q134556:'Song',Q105543609:'Song',Q55850593:'Song',Q55850643:'Song',Q482994:'Album',Q169930:'Album',Q11424:'Film',Q5398426:'Series',Q7889:'Game',Q7725634:'Book',Q8261:'Book',Q571:'Book',Q47461344:'Book'};
  const found = new Set(), asked = new Map();
  const about = e => (e.descriptions?.en || {}).value || '';
  function kindOf(e) {
    const d = about(e); if (/\b(soundtrack|compilation|live album|tour|concert|discography|re-recorded|box set|video album|character|list)\b/i.test(d)) return null;
    if (/\b(album|EP)\b/i.test(d)) return 'Album'; if (/\b(song|single)\b/i.test(d)) return 'Song'; if (/\bvideo game\b/i.test(d)) return 'Game';
    if (/\b(television|tv) (series|drama|show)\b|\bminiseries\b/i.test(d)) return 'Series'; if (/\bfilm\b/i.test(d) && ids(e,'P57').length) return 'Film';
    if (/\b(novel|novella|book|memoir|short story)\b/i.test(d) && ids(e,'P50').length) return 'Book'; 
    /* described in no English words, as many Chinese songs and books are: what it is an instance of says it as well */
    return d ? null : ids(e,'P31').map(q => IS[q]).find(Boolean) || null;
  }
  const around = (id,signal) => { if (!asked.has(id)) asked.set(id,look(id,signal).catch(() => { asked.delete(id); return []; })); return asked.get(id); };
  async function look(id,signal) {
    const w = Store.work(id); if (!w || w.cat === 'Personal Stars' || w.at === 'hand') return [];
    if (w.kind === 'Song' && !Mind.hands(w).size && !w.src) learn(w,await fill(w,signal));
    /* who: named by the work itself, then by the credits written here */
    const me = await identify(w,signal).catch(() => null), who = new Map(); let sung = false;
    /* a singer leads to the songs people play most, from Apple Music */
    const played = async name => (await Music.more(name,signal).catch(() => [])).filter(x => norm(x.title) !== norm(w.title) && !Object.values({...WORKS,...Store.s.custom}).some(o => o.kind === 'Song' && norm(o.title) === norm(x.title) && norm(o.by) === norm(x.by))).slice(0,6).map(x => { WORKS[x.id] = {...x,made:true}; found.add(x.id); FACTS.push([id,x.id,w.kind === 'Person' ? w.title.replace(/\s*[㐀-鿿]+$/,'') + ' sings it.' : name + ' recorded this one too.','By ' + name]); return x.id; });
    const heard = w.kind === 'Person' && Music.musical(w) && /singer|rapper|band|group|duo|vocalist/i.test(w.by) ? await played(w.title) : [];
    if (w.kind === 'Person') { if (me) who.set(me.id,w.title); }
    else {
      if (me) { const l = (w.cat === 'Music' ? ['P162','P676','P86'] : ['P57','P58','P50','P178','P170','P86','P162']).flatMap(p => ids(me,p).slice(0,2)).slice(0,6), L = l.length ? await entities([...new Set(l)],'labels',signal) : {}; for (const q of l) if (L[q]) who.set(q,spoken(said(L[q])));
        /* most songs lead back to their own singer: the others lead somewhere new */
        if (w.cat === 'Music') for (const q of ids(me,'P175')) if (who.size > 1) who.delete(q); }
      const names = [...Mind.hands(w).values()].filter(h => ![...who.values()].some(n => norm(n) === norm(h.name))).slice(0,4);
      for (const [h,e] of await Promise.all(names.map(async h => [h,await identify({id:'',title:h.name,by:TRADE[h.roles[0]] || '',kind:'Person'},signal).catch(() => null)]))) if (e) who.set(e.id,spoken(h.name));
      /* a song with no other name to it leads to what else its singer recorded */
      if (!who.size && w.cat === 'Music') { const n = Mind.split(w.by)[0]; if (n) heard.push(...await played(n)); const e = heard.length ? null : me && ids(me,'P175')[0] ? {id:ids(me,'P175')[0]} : n && await identify({id:'',title:n,by:'Singer, band',kind:'Person'},signal).catch(() => null); if (e) { who.set(e.id,spoken(n)); sung = true; } }
    }
    const people = [...who.keys()].filter(q => /^Q\d+$/.test(q)).slice(0,6), self = me && /^Q\d+$/.test(me.id) && w.kind !== 'Person' ? me.id : ''; if (!people.length && !self) return heard;
    /* what it is based on and what was made from it stand first, then what the same people made, the best known first */
    const ties = self ? [...ids(me,'P144').map(q => ({w:q,r:'from',p:''})),...ids(me,'P4969').map(q => ({w:q,r:'to',p:''})),...((await ask(API + 'action=query&list=search&srlimit=10&srsort=incoming_links_desc&srsearch=' + encodeURIComponent('haswbstatement:P144=' + self),signal)).query?.search || []).map(x => ({w:x.title,r:'to',p:''}))] : [];
    const made = people.length ? (await ask('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(`SELECT DISTINCT ?w ?r ?p ?n WHERE { VALUES ?p { ${people.map(q => 'wd:' + q).join(' ')} } VALUES (?prop ?r) { ${Object.keys(MADE).filter(p => w.kind === 'Person' || (sung ? p === 'P175' : !['P175','P161'].includes(p))).map(p => `(wdt:${p} "${p}")`).join(' ')} } ?w ?prop ?p . ?w wikibase:sitelinks ?n . FILTER(?n > 0) } ORDER BY DESC(?n) LIMIT 90`),signal)).results.bindings.map(b => ({w:b.w.value.split('/').pop(),r:b.r.value,p:b.p.value.split('/').pop()})) : [];
    /* the people take turns, and a part in a film comes after what someone made */
    const turn = {}, nth = new Map(); made.forEach(r => { const k = r.p + r.w; if (!nth.has(k)) { turn[r.p] = (turn[r.p] || 0)+1; nth.set(k,turn[r.p]); } });
    const rows = [...ties,...made.map((r,i) => ({r,i,n:nth.get(r.p + r.w)+(r.r === 'P161' ? 99 : 0)})).sort((a,b) => a.n-b.n || a.i-b.i).map(x => x.r)];
    const works = await entities([...new Set(rows.map(r => r.w))].filter(q => q !== self).slice(0,60),'claims|labels|aliases|descriptions',signal);
    const makers = {}; for (const q in works) { const k = kindOf(works[q]); if (k) makers[q] = KIND[k].maker.flatMap(p => ids(works[q],p)).slice(0,2); }
    const M = Object.values(makers).flat(), L = M.length ? await entities([...new Set(M)],'labels|aliases',signal) : {}, out = [...heard], count = {};
    for (const q of [...new Set(rows.map(r => r.w))]) {
      const e = works[q], kind = e && kindOf(e); if (!kind || !makers[q].length) continue;
      const mine = rows.filter(r => r.w === q), lead = mine[0].p || 'self', key = lead + kind; if ((count[key] || 0) > 3 || out.length > 19) continue;
      const title = said(e).replace(/\s*[(（][^()（）]*(歌曲|专辑|專輯|小说|小說|电影|電影|song|album|film|novel)[)）]$/i,''), by = [...new Set(makers[q].map(m => L[m] ? spoken(said(L[m])) : '').filter(Boolean))].join(', ').replace(/^various artists$/i,'Various artists'), all = {...WORKS,...Store.s.custom}, aka = new Set(names(e).map(norm)), credit = new Set(makers[q].flatMap(m => L[m] ? names(L[m]) : []).map(norm));
      /* something that is here already under any of its names is not new */
      const here = Object.values(all).find(o => o.wd === q || (o.kind === kind && o.id !== id && (aka.has(norm(o.title)) || String(o.aka || '').split(/\s+/).some(x => x.length > 1 && /[㐀-鿿]/.test(x) && aka.has(norm(x)))) && (Mind.split(o.by).some(n => credit.has(norm(n))) || norm(o.by) === norm(by)))), to = here ? here.id : 'd' + q;
      if (to === id) continue;
      if (!here) {
        const more = {}; for (const r of mine) { const k = MADE[r.r] === 'Music' && ['Film','Series','Game'].includes(kind) ? 'Score' : MADE[r.r]; if (k && !['By','Cast','Author','Created by'].includes(k)) more[k] = [...new Set([...Mind.split(more[k]),who.get(r.p)])].join(', '); }
        if (kind === 'Film' && more.Director) more.Director = by; if (more.Director && more.Director === more.Writer) { more['Director, writer'] = more.Director; delete more.Director; delete more.Writer; }
        WORKS[to] = {id:to,title,by,year:year(e),kind,cat:KINDS[kind],genre:[],tags:[],more,out:['Wikidata',WD + 'wiki/' + q],line:'',img:'',at:'Wikidata',wd:q,src:{Wikidata:WD + 'wiki/' + q},made:true};
        found.add(to); out.push(to); count[key] = (count[key] || 0)+1;
      }
      const tell = (say,head) => { if (say && !FACTS.some(f => (f[0] === id && f[1] === to) || (f[0] === to && f[1] === id))) FACTS.push([id,to,say,head]); }, me1 = w.title.replace(/\s*[㐀-鿿]+$/,'');
      for (const r of mine) {
        const n = who.get(r.p);
        if (r.r === 'from') tell(w.title + ' is based on it.'); else if (r.r === 'to') tell('It is based on ' + w.title + '.'); else if (r.r === 'P161') tell(me1 + ' is in it.');
        else if (r.r === 'P178') tell(n + ' made this one too.','Same makers'); else if (r.r === 'P170') { if (!mine.some(x => x.p === r.p && x.r !== 'P170')) tell(w.kind === 'Person' ? me1 + ' created it.' : n + ' created this one' + (me && ids(me,'P170').includes(r.p) ? ' too.' : '.'),w.kind === 'Person' ? '' : 'Same makers'); }
        else if (sung) tell(n + ' recorded this one too.','By ' + n);
        /* named by Wikidata on both, though the star here does not say so itself */
        else if (w.kind !== 'Person' && me && !Mind.hands(w).has(Mind.norm(n))) {
          const part = (e,k) => [...new Set(Object.keys(MADE).filter(p => !['P175','P161','P178','P170'].includes(p) && ids(e,p).includes(r.p)).map(p => MADE[p] === 'Music' && ['Film','Series','Game'].includes(k) ? 'Score' : MADE[p]))], a = part(me,w.kind), b = part(e,kind), both = Mind.shared(a,b);
          if (a.length && b.length) tell(both.length ? n + ' ' + Mind.did(both) + ' both.' : n + ' ' + Mind.did(a) + ' ' + w.title + ', and ' + Mind.did(b) + ' this one.','Through ' + Mind.ROLES[a[0]][0].toLowerCase());
        }
      }
    }
    return out;
  }
  /* what was there stays: it was chosen by hand, or checked before */
  function learn(w,f) {
    if (!f) return false; const S = Store.s, before = Object.keys(w.more || {}).length;
    const add = {...f.more}; for (const k in add) if (k in Mind.ROLES || k === 'Cast') add[k] = [...new Set(Mind.split(add[k]).map(spoken))].join(', ');
    if ((w.more || {})['Director, writer']) { delete add.Director; delete add.Writer; }
    const fresh = Object.keys(add).filter(k => !(w.more || {})[k]); w.more = {...add,...w.more};
    /* a first release can only move back in time */
    if (f.year && (!w.year || (w.kind === 'Song' && f.year < w.year))) { w.year = f.year; if (w.publicRef) w.publicRef = {...w.publicRef,year:f.year}; }
    if (!(w.genre || []).length) w.genre = f.genre || []; if (f.wd) w.wd = f.wd; if (f.img && !w.img) w.img = f.img; if (f.listen) Music.heard(w,'Apple Music',f.listen);
    w.src = {...w.src,...f.src}; w.loose = [...new Set([...(w.loose || []),...f.loose.filter(k => fresh.includes(k))])];
    if (f.ties && f.ties.length) { const had = (S.ties = S.ties || {})[w.id] || []; S.ties[w.id] = [...had,...f.ties.filter(t => !had.some(h => h[1] === t[1]))]; }
    if (WORKS[w.id] && !S.custom[w.id]) { (S.more = S.more || {})[w.id] = w.more; (S.src = S.src || {})[w.id] = {src:w.src,loose:w.loose}; if (w.wd) (S.wd = S.wd || {})[w.id] = w.wd; }
    Store.save(); return Object.keys(w.more).length > before;
  }
  for (const id in Store.s.src || {}) if (WORKS[id] && !(typeof CaseStudy !== 'undefined' && CaseStudy.key(id))) Object.assign(WORKS[id],Store.s.src[id]);
  /* "Facts from MusicBrainz and Wikidata." When Wikidata gives a detail without a source, that is said too */
  function from(w) {
    const l = Object.entries(w.src || {}).filter(([,u]) => /^https:\/\//.test(u)); if (!l.length) return '';
    const links = l.map(([n,u]) => `<a class="u" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`), loose = (w.loose || []).some(k => (w.more || {})[k]);
    return `Facts from ${links.length > 1 ? links.slice(0,-1).join(', ') + ' and ' + links[links.length-1] : links[0]}${loose ? ', which gives no source of its own for some of them' : ''}.`;
  }

  /* ---------------------------------------------------------------- the edition someone really held */
  const LANG = {eng:'English',jpn:'Japanese',chi:'Chinese',fre:'French',ger:'German',spa:'Spanish',ita:'Italian',por:'Portuguese',kor:'Korean',dut:'Dutch',rus:'Russian',pol:'Polish',swe:'Swedish',dan:'Danish',nor:'Norwegian',fin:'Finnish',tur:'Turkish',cze:'Czech',gre:'Greek',heb:'Hebrew',ara:'Arabic',vie:'Vietnamese',tha:'Thai',rum:'Romanian',hun:'Hungarian',cat:'Catalan',ukr:'Ukrainian'};
  async function editions(w,signal) {
    let key = (/^b(OL\d+W)$/.exec(w.id) || [])[1];
    if (!key) { const j = await ask('https://openlibrary.org/search.json?limit=5&fields=key,title,author_name,edition_count&q=' + encodeURIComponent(w.title + ' ' + w.by),signal), l = (j.docs || []).filter(d => norm(d.title) === norm(w.title)).sort((a,b) => b.edition_count-a.edition_count); if (!l.length) return []; key = l[0].key.replace('/works/',''); }
    const j = await ask('https://openlibrary.org/works/' + key + '/editions.json?limit=200',signal), seen = new Set();
    return (j.entries || []).map(e => ({title:e.title || w.title,publisher:(e.publishers || [])[0] || '',year:(String(e.publish_date || '').match(/\b(1[4-9]|20)\d\d\b/) || [''])[0],lang:LANG[String(((e.languages || [])[0] || {}).key || '').replace('/languages/','')] || '',isbn:(e.isbn_13 || e.isbn_10 || [])[0] || '',cover:(e.covers || []).find(c => c > 0)}))
      .filter(e => e.cover && !seen.has(e.cover) && seen.add(e.cover)).sort((a,b) => (a.lang || '~').localeCompare(b.lang || '~') || a.year.localeCompare(b.year)).slice(0,60)
      .map(e => ({...e,small:'https://covers.openlibrary.org/b/id/' + e.cover + '-M.jpg',img:'https://covers.openlibrary.org/b/id/' + e.cover + '-L.jpg',label:[e.publisher,e.year,e.lang].filter(Boolean).join(', ') || e.title}));
  }
  /* shows them in a box, and gives back the one that is chosen */
  async function choose(box,w,done) {
    if (!box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false; box.innerHTML = '<p role="status" style="color:var(--glow)">Looking for editions</p>'; let l = [];
    try { l = await editions(w); } catch { box.innerHTML = '<p class="m" role="status">Open Library could not be reached from here.</p>'; return; }
    if (!box.isConnected || box.hidden) return; if (!l.length) { box.innerHTML = '<p class="m" role="status">No editions with a cover were found.</p>'; return; }
    box.innerHTML = `<p class="m">Which one did I read? ${l.length} with a cover, from Open Library</p><div class="eds">${l.map((e,i) => `<button data-ed-i="${i}"><img src="${esc(e.small)}" alt="" loading="lazy"><span class="m">${esc(e.title === w.title ? e.label : e.title + '. ' + e.label)}</span></button>`).join('')}</div>`;
    box.querySelectorAll('[data-ed-i]').forEach(b => b.onclick = () => { box.hidden = true; box.innerHTML = ''; done(l[b.dataset.edI]); });
  }
  return {fill,portrait,sleeve,called,spoken,around,found,learn,from,twin,credited,editions,choose,identify};
})();
