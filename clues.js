/* Collections: what the universe notices by itself, as a curator.
   A Personal Star is made by the visitor. A Collection is made here, and stays one: the visitor may rename it, take a star out or add one, or let it go.
   It needs at least five different stars, and each of them has to show its reason: the visitor's own words first, then a fact.
   People and works already have stars of their own, so they never become the subject of a collection. */
const Clues = (() => {
  const LEAST = 5, norm = s => Mind.norm(s);
  /* what a work is about when neither the note nor the credits say so */
  const SCENES = {chung:{dance:'Faye dances to California Dreamin’ behind the counter'},after:{dance:'The last dance is cut with strobe light',decade:['1990','Set in the late 1990s']},mood:{decade:['1960','Set in 1960s Hong Kong']}};
  const PLACES = 'Beijing|北京;Shanghai|上海;Hong Kong|香港;Taipei|台北|臺北;Dalian|大连|大連;Chengdu|成都;Guangzhou|广州;Shenzhen|深圳;Hangzhou|杭州;Nanjing|南京;Qinghai|青海;Yunnan|云南;Tibet|西藏;Singapore|新加坡;Tokyo|东京|東京;Kyoto|京都;Osaka|大阪;Seoul|首尔|서울;Busan|釜山;Bangkok|曼谷;New York|纽约|紐約;Los Angeles|洛杉矶;San Francisco|旧金山;Chicago|芝加哥;London|伦敦|倫敦;Edinburgh|爱丁堡;Durham|杜伦;Paris|巴黎;Berlin|柏林;Rome|罗马;Lisbon|里斯本;Barcelona|巴塞罗那;Helsinki|赫尔辛基;Istanbul|伊斯坦布尔'.split(';').map(l => l.split('|'));
  const MOODS = [['Happiness',/\bhapp(?:y|iness|ily)\b|\bjoy\w*|\blaugh\w*|\bplayful\b|开心|快乐|幸福|高兴/i],['Nostalgia',/\bnostalgi\w*|\bi (?:still )?remember\b|\bbrings? (?:me )?back\b|\bin my memory\b|\bchildhood\b|\bback then\b|怀旧|怀念|想起|小时候|回忆/i],['Solitude',/\balone\b|\blonel\w*|\bsolitude\b|\bby myself\b|孤独|寂寞|一个人/i],['Melancholy',/\bmelanchol\w*|\bsad(?:ness)?\b|\bbittersweet\b|\bcry(?:ing)?\b|\btears?\b|忧伤|难过|悲伤|眼泪/i],['Calm',/\bcalm\w*|\bquiet\w*|\bpeaceful\b|\bgentle\b|\bstill(?:ness)\b|安静|平静|温柔/i],['Longing',/\bmiss(?:ed|ing)? (?:you|him|her|them|home)\b|\blonging\b|\byearn\w*|想念|思念/i],['Hope',/\bhope\w*|希望/i],['Dreaming',/\bdream(?:ing|y|s|t|ed|like)?\b(?! lover| pop)|做梦|梦|夢/i],['Courage',/\bbrave\w*|\bcourage\w*|\bfearless\b|勇敢|勇气/i]];
  const SITES = [['On the Dance Floor',/\bdanc\w*|\bsway\w*|跳舞|舞池/i,'dance'],['Rainy Days',/\brain(?:y|ing|s|ed)?\b|\bdrizzle\b|下雨|雨/i],['Late Nights',/\blate[- ]night\b|\bnights?\b|\bmidnight\b|\b[2-4] ?am\b|深夜|夜晚|夜里/i],['Wandering',/\bwander\w*|\bwalk(?:ed|ing|s)?\b|\bstroll\w*|散步|闲逛/i],['Golden Light',/\bgolden\b|\bsunsets?\b|\bsunlight\b|夕阳|日落|阳光/i],['On the Road',/\bdriv(?:e|es|ing)\b|\bhighway\b|\bon the (?:bus|train|road)\b|开车|火车|公路/i],['By the Sea',/\bsea\b|\bocean\b|\bbeach\b|\bwaves\b|海边|大海/i],['Summer',/\bsummers?\b|夏天/i],['Autumn',/\bautumn\b|\bthe fall of\b|秋/i],['Winter',/\bwinter\b|\bsnow\w*|冬天|雪/i],['Spring',/\bspring(?:time)?\b|春天/i],['The Kitchen Table',/\bkitchen\b|\bdinner\b|\bcooking\b|厨房|做饭/i]];
  /* the piece of her own sentence that holds the word, or the part of it that says enough */
  const own = (id,re) => { const note = Store.s.stars[id].note, m = note.match(re); if (m) { const ks = Mind.words(id), k = ks.find(x => m.index >= x.at && m.index < x.at+x.len); let q = (k && /\s|[㐀-鿿]/.test(note.substr(k.at,k.len)) ? note.substr(k.at,k.len) : /[㐀-鿿]/.test(m[0]) ? m[0] : DJ.around(note,m.index)).replace(/^[“"(\s]+|[”"),;:.\s]+$/g,''); return {quote:q}; }
    const w = Store.work(id); if (w.cat === 'Personal Stars' && !String(w.genre).includes('collection')) { const t = [w.title,w.by].find(x => re.test(x)); if (t) return {quote:t}; } const l = Store.near(id).find(l => l.k === 'mine' && re.test(l.why)); return l ? {quote:l.why} : null; };
  const fact = say => say ? {say} : null;
  const field = (w,re) => { for (const k of ['Made in','Born','Setting','When']) { const v = (w.more || {})[k]; if (v && re.test(v)) return k === 'Made in' ? 'Made in ' + v : k === 'Born' ? 'Born in ' + v.replace(/^\d{4},\s*/,'') : v; } return ''; };
  const line = {Place:n => 'The same place runs through ' + n + ' things you kept.',Time:n => cap(n) + ' things you kept belong to the same years.',Mood:n => 'You came back to this feeling in ' + n + ' places.',Scene:n => 'The same scene returns in ' + n + ' things you kept.',Sound:n => cap(n) + ' things you kept share this sound.',Words:n => 'The same words come back in ' + n + ' of your notes.',Experience:n => cap(n) + ' things you kept belong to the same part of your life.'};

  function all() {
    const S = Store.s, old = new Set(S.kept.map(k => k.star)) /* stars an earlier version made out of a collection are not a reason for one */, ids = Store.ids().filter(id => !old.has(id)), out = [], put = (id,type,title,test) => { const why = {}; for (const i of ids) { const e = test(i,Store.work(i)); if (e) why[i] = e; } out.push({id,type,title,why}); };
    PLACES.forEach(p => { const re = new RegExp(p.map(x => /[a-z]/i.test(x) ? '\\b' + x + '\\b' : x).join('|'),'i'); put('place-' + norm(p[0]),'Place',p[0],(i,w) => own(i,re) || fact(field(w,re))); });
    new Set(ids.flatMap(i => [Store.work(i).year,((SCENES[i] || {}).decade || [])[0]]).filter(Boolean).map(y => String(y).slice(0,3)).filter(d => d !== String(new Date().getFullYear()).slice(0,3) /* being recent is not a theme */)).forEach(d => put('time-' + d + '0','Time','The ' + d + '0s',(i,w) => String(w.year).startsWith(d) ? fact('From ' + w.year) : ((SCENES[i] || {}).decade || [''])[0].startsWith(d) ? fact(SCENES[i].decade[1]) : own(i,new RegExp('\\b(?:' + d + '\\d|the ' + d.slice(2) + '0s)','i'))));
    MOODS.forEach(([t,re]) => put('mood-' + norm(t),'Mood',t,i => own(i,re))); SITES.forEach(([t,re,k]) => put('scene-' + norm(t),'Scene',t,i => own(i,re) || fact((SCENES[i] || {})[k])));
    const sounds = new Map(); ids.forEach(i => { const w = Store.work(i), s = S.stars[i]; if (w.cat === 'Music') [...w.genre.filter(g => !s.gDrop.includes(g)),...s.gAdd].forEach(g => sounds.set(norm(g),g)); }); sounds.forEach((g,k) => put('sound-' + k,'Sound',g,(i,w) => w.cat === 'Music' && [...w.genre,...S.stars[i].gAdd].some(x => norm(x) === k && !S.stars[i].gDrop.includes(x)) ? fact(g) : own(i,new RegExp('\\b' + g.replace(/[^\p{L}\p{N} ]/gu,'.') + '\\b','i'))));
    /* words of her own that no list could foresee. A name is not a theme. */
    const said = new Map(); ids.forEach(i => Mind.words(i).forEach(k => { const key = norm(k.label); if (key.length > 1 && !/^\p{Lu}/u.test(k.label)) (said.get(key) || said.set(key,{t:k.label,why:{}}).get(key)).why[i] = {quote:S.stars[i].note.substr(k.at,k.len)}; })); said.forEach((x,k) => out.push({id:'word-' + k,type:'Words',title:cap(x.t),why:x.why}));
    (S.found || []).forEach(f => out.push({...f,why:Object.fromEntries(Object.entries(f.why).filter(([i,e]) => ids.includes(i) && (!e.quote || S.stars[i].note.includes(e.quote))))}));
    return out;
  }
  const taken = title => { const k = norm(title); return Store.ids().some(id => { const w = Store.work(id); return norm(w.title) === k && !Store.s.kept.some(x => x.star === id); }) || Object.values(WORKS).some(w => (w.kind === 'Person' || w.cat === 'Screen') && norm(w.title) === k); };
  /* what the visitor has confirmed about one: {title, drop, add} */
  const edited = id => { const e = (Store.s.edits || {})[id]; return e && (e.title || (e.drop || []).length || (e.add || []).length) ? e : null; };
  const apply = (c,e) => { const why = {...c.why}; ((e && e.drop) || []).forEach(i => delete why[i]); ((e && e.add) || []).forEach(i => Store.has(i) && (why[i] = why[i] || {mine:true})); const ids = Object.keys(why); return {...c,title:(e && e.title) || c.title,why,ids,line:c.say || line[c.type](word(ids.length)),found:c}; };
  /* five or more, not let go, no two saying the same thing. One that was corrected by hand stays, whatever happens to the count */
  function ready() {
    const S = Store.s, out = [], mine = c => Object.values(c.why).filter(e => e.quote).length, away = new Set(hidden().map(h => norm(h.title))), found = all(), back = S.brought || {};
    /* one that was brought back keeps its stars, also when nobody would gather them today */
    for (const id in back) { const c = found.find(x => x.id === id) || found[found.push({id,type:back[id].type,title:back[id].title,say:back[id].say,why:{}})-1]; for (const i of back[id].ids) if (Store.has(i) && !c.why[i]) c.why[i] = {kept:true}; }
    const list = found.map(c => ({...c,n:Object.keys(c.why).length,own:!!edited(c.id) || !!back[c.id]})).filter(c => c.n && !S.letgo.includes(c.id) && (c.own || c.n >= LEAST && !taken(c.title) && !away.has(norm(c.title))));
    list.sort((a,b) => b.own-a.own || mine(b)/b.n-mine(a)/a.n || b.n-a.n); for (const c of list) { const same = !c.own && out.some(o => { const n = Object.keys(c.why).filter(i => o.why[i]).length; return n/Math.min(c.n,o.n) >= .8; }); if (!same) out.push(c); }
    return out.slice(0,Math.max(8,out.filter(c => c.own).length)).map(c => apply(c,edited(c.id))).filter(c => c.ids.length > 1 || (back[c.id] && c.ids.length));
  }

  /* ---- put out of sight, and brought back. Only the collection is hidden: its stars, notes and links are not touched.
     What is kept is its name, its kind and which stars were in it. Never a note, so a reason is read again when it comes back. */
  function hidden() {
    const S = Store.s, kept = S.hidden || {}; let found; const old = id => { found = found || all(); const c = found.find(x => x.id === id), d = /^time-(\d{3}0)$/.exec(id); return c ? {title:c.title,type:c.type,say:c.say,ids:Object.keys(c.why)} : d ? {title:'The ' + d[1] + 's',type:'Time',ids:[]} : null; };
    return S.letgo.map(id => { const h = kept[id] || old(id); if (!h) return null; const e = edited(id) || {}, drop = e.drop || [], ids = [...new Set([...h.ids,...(e.add || [])])].filter(i => !drop.includes(i) && Store.has(i)); return {id,title:e.title || h.title,type:h.type,say:h.say,found:h.title,all:h.ids,ids}; }).filter(Boolean);
  }
  /* each of these says whether it could be saved. When it could not, everything is as it was */
  function change(id,work) {
    const S = Store.s, was = {letgo:[...S.letgo],hidden:(S.hidden || {})[id],brought:(S.brought || {})[id]}, put = (k,v) => { const all = S[k] = S[k] || {}; if (v) all[id] = v; else delete all[id]; }, undo = () => { if (!was.letgo.includes(id)) S.letgo = S.letgo.filter(x => x !== id); else if (!S.letgo.includes(id)) S.letgo.push(id); put('hidden',was.hidden); put('brought',was.brought); };
    work(S,put); if (Store.write()) return {ok:true,undo:() => { undo(); return Store.write(); }}; undo(); return {ok:false,undo:() => true};
  }
  const hide = id => { const c = ready().find(x => x.id === id); return !c ? {ok:false} : change(id,(S,put) => { if (!S.letgo.includes(id)) S.letgo.push(id); put('hidden',{title:c.found.title,type:c.type,say:c.say,ids:Object.keys(c.found.why)}); }); };
  const restore = id => { const h = hidden().find(x => x.id === id); if (!h || !h.ids.length) return {ok:false,empty:!!h}; return change(id,(S,put) => { S.letgo = S.letgo.filter(x => x !== id); put('hidden',null); put('brought',{title:h.found,type:h.type,say:h.say,ids:h.all}); }); };
  const because = e => !e ? '' : e.quote ? 'You wrote “' + e.quote + '”' : e.mine ? 'Added by me' : e.kept ? 'It was here before' : e.say;
  const edit = (id,e) => { const all = Store.s.edits = Store.s.edits || {}; if (e.title || e.drop.length || e.add.length) all[id] = {title:e.title,drop:[...e.drop],add:[...e.add]}; else delete all[id]; Store.save(); };
  return {ready,hidden,hide,restore,because,edit,edited,apply,LEAST,taken};
})();
