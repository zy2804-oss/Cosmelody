/* What a work is about, and what its owner keeps writing about.
   Lyrics say something about a song. Notes say something about a person. The two are kept apart, and meet only here.
   Nothing leaves the browser: every note is read in this file and nowhere else.
   Writing about a thing often is not the same as liking it, so a liking is only counted where the words say so. */
const Signals = (() => {
  const VERSION = 'signals-1';
  const CONFIG = {
    top:12,                                       /* keywords kept for one song */
    repeat:3,                                     /* a word said more often than this counts no more */
    half:90,                                      /* days until a note weighs half */
    say:{like:1,memory:.6,mention:.45},           /* one note, by what it says */
    step:.5,                                      /* how much one whole "like" adds */
    floor:{note:.16,profile:.16,lyrics:.2},       /* below this, two things do not share enough to be offered */
    one:{any:.5,feeling:.3,weak:.35},             /* the most that a single shared idea, feeling or unsure word can give */
    relevance:{graph:.5,music:.2,lyrics:.3},      /* inside R */
    personal:{notes:.35,links:.30,saves:.20,actions:.15} /* inside P */
  };
  const DAY = 864e5, fold = s => Han.fold(String(s || '')), clamp = n => Math.max(0,Math.min(1,n));

  /* one idea in two languages: id | what to call it | kind | English | Chinese (simplified; the text is folded first) */
  const TABLE = `sea|the sea|place|seas?|seaside|ocean|beach(?:es)?|shore|waves?|coast|tide\t海边|大海|海洋|海滩|沙滩|海浪|海风|看海|(?<![上])海(?!报|关|鲜|淀|外)
river|rivers|place|rivers?|streams?|creek\t河边|江水|(?<![黑浙镇])江(?!苏|西)|小河|河流|溪
mountain|mountains|place|mountains?|hills?|valleys?|glens?\t山(?!东|西|寨)
city|the city|place|cit(?:y|ies)|downtown|streets?|alleys?|skyline\t城市|街|胡同|巷
home|home|place|home(?:town|sick)?\t回家|家乡|故乡|故国|老家
garden|gardens and fields|place|gardens?|meadows?|fields?|parks?\t花园|田野|草地|公园|芳草
school|school days|place|school|classroom|campus|teachers?\t学校|教室|校园|老师|同学
summer|summer|time|summer(?:s|time)?\t夏天|夏日|夏夜|盛夏|暑假
autumn|autumn|time|autumns?|harvest\t秋(?!千)
winter|winter|time|winters?|snow(?:s|y|ing|fall)?\t冬天|冬日|下雪|雪(?!糕|碧)
spring|spring|time|spring(?:time)?\t春(?!节|晚)
night|the night|time|nights?|midnight|evenings?|late at night\t夜|今宵|今夕|晚上|[那昨今每当]晚
dusk|sunset|time|sunsets?|dusk|twilight|golden hour|golden light|golden sunlight\t日落|夕阳|黄昏|傍晚|晚霞
morning|early morning|time|mornings?|dawn|sunrise|daybreak\t清晨|早晨|早上|日出|黎明
past|the years gone by|time|years ago|passage of time|long ago|the old days|bygone\t往事|去年|从前|那些年|时光|岁月
rain|rain|imagery|rain(?:s|y|ed|ing)?|drizzl\\w*|storms?\t雨
moon|the moon|imagery|moon(?:light|lit)?\t(?<![一二三四五六七八九十0-9个每这上下几本])月(?!份|底|初|饼|经|薪|亮湾)|婵娟
stars|the stars|imagery|stars?|star(?:light|ry)\t星星|星空|繁星
flowers|flowers|imagery|flowers?|roses?|blossoms?|petals?\t花(?!时间|钱|了|费|样|生)
wind|the wind|imagery|winds?|breezes?\t风(?!格|景|险|波|味|扇|衣)
light|sunlight|imagery|sunlight|sunshine|daylight\t阳光|日光
lamps|city lights|imagery|neon|lamps?|lanterns?|city lights\t灯
wings|flying|imagery|wings?|fly(?:ing)?|birds?\t飞翔|翅膀|乘风|小鸟
water|water|imagery|waters?\t春水|流水
wine|a drink|imagery|wine|whisk(?:e)?y|beers?|drunk\t酒|相留醉
dream|dreams|imagery|dream(?:s|t|y|ed|er|ing)?\t梦
walking|walking|scene|walk(?:s|ed|ing)?|wander\\w*|stroll\\w*\t散步|走路|闲逛|漫步
dancing|dancing|scene|danc(?:e|es|ed|ing)|sway\\w*\t跳舞|起舞|舞池
driving|the road|scene|driv(?:e|es|ing)|highway|road trip\t开车|公路|古道
train|trains|scene|trains?|railway|station\t火车|地铁|车站
waiting|waiting|scene|wait(?:s|ed|ing)?\t等待|等你|在等
parting|parting|scene|part(?:ed|ing)|farewells?|good-?byes?|must go|leave me|left me\t离别|告别|分别|分手|别时|离合|离愁|再见|送别|离开
reunion|meeting again|scene|reunions?|reunited|meet again|come ye back|come back\t重逢|团圆|再会|相聚|千里共
tears|tears|scene|tears?|weep\\w*|cr(?:y|ies|ied|ying)\t泪|哭
childhood|childhood|memory|childhood|as a (?:child|kid)|when i was (?:little|young|small|a child|a kid)|grew up|growing up\t小时候|童年|儿时
family|family|memory|famil(?:y|ies)|mothers?|mom|mum|fathers?|dad|grandmothers?|grandma|grandpa|grandfathers?|parents\t妈妈|母亲|爸爸|父亲|奶奶|爷爷|外婆|外公|家人
friends|friends|memory|friends?|friendships?|besties?\t朋友|闺蜜|知交|友情
romance|love|emotion|lovers?|in love|romance|romantic|love affair|first love|lovin|my love|sweethearts?\t爱情|恋爱|爱人|恋人|初恋|暗恋
nostalgia|nostalgia|emotion|nostalgi\\w*|bittersweet\t怀旧|怀念|回首
sadness|sadness|emotion|sad(?:ness|ly)?|sorrows?|heartbr\\w*|melanchol\\w*|blue mood\t难过|悲伤|忧伤|伤心|愁|悲欢|长恨
solitude|being alone|emotion|alone|lonel\\w*|solitude|by myself\t孤独|寂寞|一个人|独自|独上
longing|longing|emotion|longing|yearn\\w*|miss(?:ed|ing)? (?:you|him|her|them)\t想念|思念|相思
joy|happiness|emotion|happ(?:y|ier|iness|ily)|joy\\w*|laugh\\w*\t开心|快乐|幸福|高兴
calm|calm|emotion|calm\\w*|quiet\\w*|peaceful|hush(?:ed)?|gentle\t安静|平静|宁静|温柔
hope|hope|emotion|hop(?:e|es|ed|eful|ing)\t希望|但愿
fear|fear|emotion|afraid|fears?|scared|anxi\\w*|uneasy\t害怕|焦虑|不安
anger|anger|emotion|angry|anger|rage\t生气|愤怒`.split('\n').map(l => { const [head,zh] = l.split('\t'), [id,label,category,...en] = head.split('|'); return {id,label,category,en:new RegExp('\\b(?:' + en.join('|') + ')\\b','giu'),zh:new RegExp(zh,'gu')}; });
  const IDEA = new Map(TABLE.map(t => [t.id,t])), MARK = /^\s*[[(（【]?\s*(?:verse|chorus|bridge|intro|outro|hook|refrain|pre-?chorus|主歌|副歌|间奏|間奏|尾奏|桥段)\s*\d*\s*[\])）】]?\s*:?\s*$/i;
  /* said to be absent, or only compared with. 无言 and 不堪 are words of their own */
  const NOT_EN = /\b(?:no|not|never|without|nor|neither|cannot|\w+n['’]t)\b(?:\s+[\w'’-]+){0,3}\s*$/i, NOT_ZH = /(?:不(?!知|堪|胜|应|断)|没有?|(?<![^\s])无(?!奈|言|眠)|未|莫)[^，。、\s]{0,3}$/u;
  const LIKE_EN = /\b(?:like|as if)\s+(?:an?\s+|the\s+)?(?:\w+\s+){0,1}$|\bas \w+ as (?:an?\s+|the\s+)?$/i, LIKE_ZH = /(?:好像|就像|恰似|仿佛|像|如|似)[^，。、\s]{0,3}$/u;

  /* every place where an idea is named in one line */
  function ideas(line) {
    const t = fold(line), out = []; for (const c of TABLE) for (const re of [c.en,c.zh]) for (const m of t.matchAll(re)) if (m[0]) {
      const before = t.slice(0,m.index), zh = re === c.zh; out.push({c,at:m.index,len:m[0].length,term:line.slice(m.index,m.index+m[0].length),negated:(zh ? NOT_ZH : NOT_EN).test(before),figure:(zh ? LIKE_ZH : LIKE_EN).test(before)}); }
    /* a longer phrase holds the shorter one: golden sunlight is a sunset word, not two things */
    return out.filter(a => !out.some(b => b !== a && b.at <= a.at && b.at+b.len >= a.at+a.len && b.len > a.len));
  }

  /* ---------------------------------------------------------------- what a song says */
  const cache = new Map(); let rare = null, rareOf = '';
  /* an idea that many works share says little about one of them */
  function idf(id) {
    const key = Lyrics.ids().join() + Object.keys(WORKS).length; if (rareOf !== key) { rareOf = key; rare = new Map(); let n = 0; for (const x of Lyrics.ids()) { n++; const seen = new Set(); Lyrics.get(x).text.split('\n').forEach(l => ideas(l).forEach(i => seen.add(i.c.id))); seen.forEach(c => rare.set(c,(rare.get(c) || 0)+1)); } rare.n = n; }
    return .35+.65*Math.log((rare.n+1)/((rare.get(id) || 0)+1))/Math.log(rare.n+1);
  }
  function lyrics(id) {
    const r = Lyrics.get(id); if (!r) return null; const key = [id,r.hash,VERSION,CONFIG.top,Lyrics.ids().length].join('|'); if (cache.has(key)) return cache.get(key);
    const lines = new Map(); r.text.split('\n').forEach((l,i) => { const k = Mind.norm(l); if (!k || MARK.test(l)) return; if (lines.has(k)) lines.get(k).ids.push(i+1); else lines.set(k,{text:l,ids:[i+1]}); });
    const found = new Map(); for (const l of lines.values()) { const here = new Set(); for (const i of ideas(l.text)) { if (here.has(i.c.id)) continue; here.add(i.c.id); if (!found.has(i.c.id)) found.set(i.c.id,[]); found.get(i.c.id).push({...i,line:l.ids[0]}); } }
    const items = [...found].map(([c,hits]) => { const real = hits.filter(h => !h.negated), use = real.length ? real : hits, tf = 1+Math.log2(Math.min(CONFIG.repeat,use.length)), sure = !real.length ? .2 : real.every(h => h.figure) ? .45 : .9; return {term:use[0].term,normalizedConcept:c,category:IDEA.get(c).category,raw:tf*idf(c),confidence:sure,negated:!real.length,language:r.language,sourceType:'lyrics',workId:r.workId,recordingId:r.recordingId,evidenceLineIds:use.map(h => h.line),extractorVersion:VERSION}; });
    const max = Math.max(...items.map(i => i.raw),1e-9), out = items.map(({raw,...i}) => ({...i,weight:+(raw/max).toFixed(3)})).sort((a,b) => b.weight*b.confidence-a.weight*a.confidence || a.normalizedConcept.localeCompare(b.normalizedConcept)).slice(0,CONFIG.top); cache.set(key,out); return out;
  }
  /* what the catalogue says about a work without its words: the feelings it is filed under, and its one line. Less sure than lyrics */
  const TAG = {dreamy:'dream',walking:'walking',city:'city',happy:'joy',nostalgic:'nostalgia',rain:'rain',calm:'calm',lonely:'solitude',romantic:'romance',night:'night'};
  function catalogue(w) {
    const out = new Map(), put = (c,term,confidence) => { if (!out.has(c)) out.set(c,{term,normalizedConcept:c,category:IDEA.get(c).category,weight:.7,confidence,negated:false,language:'en',sourceType:'catalogue',workId:w.id,recordingId:'',evidenceLineIds:[],extractorVersion:VERSION}); };
    for (const t of w.tags || []) if (TAG[t]) put(TAG[t],t,IDEA.get(TAG[t]).category === 'emotion' ? .5 : .65); if (WORKS[w.id] && !w.made) ideas(w.line || '').forEach(i => !i.negated && !i.figure && put(i.c.id,i.term,.6)); return [...out.values()];
  }
  function about(id) { const w = Store.work(id); if (!w || w.cat === 'Personal Stars' || w.at === 'hand') return []; const l = lyrics(id) || [], have = new Set(l.map(i => i.normalizedConcept)); return [...l,...catalogue(w).filter(i => !have.has(i.normalizedConcept))]; }

  /* how much two lists share. Several small agreements add up; one alone is never much */
  function match(a,b) {
    const B = new Map(b.filter(i => !i.negated).map(i => [i.normalizedConcept,i])), shared = a.filter(i => !i.negated && B.has(i.normalizedConcept)).map(i => { const j = B.get(i.normalizedConcept); return {concept:i.normalizedConcept,a:i,b:j,n:i.weight*j.weight*Math.min(i.confidence,j.confidence)}; }).sort((x,y) => y.n-x.n);
    let score = 1-shared.reduce((p,s) => p*(1-s.n),1); if (shared.length === 1) { const s = shared[0]; score = Math.min(score,CONFIG.one.any); if (s.a.category === 'emotion') score = Math.min(score,CONFIG.one.feeling); if (Math.min(s.a.confidence,s.b.confidence) < .6) score = Math.min(score,CONFIG.one.weak); }
    return {score:+score.toFixed(4),shared};
  }

  /* ---------------------------------------------------------------- what a note says */
  const HATE = /\b(?:hate[ds]?|dislike[ds]?|can(?:no|['’])t (?:stand|bear)|loathe|detest|despise|sick of|tired of)\b|\b(?:do|does|did|would|could)(?:n['’]t| not)\s+(?:\w+\s+){0,2}(?:like|love|enjoy)\b|\bnever (?:really )?(?:like|love|enjoy)[ds]?\b|讨厌|不(?:太|怎么|是很)?喜欢|不爱|厌恶|受不了|最烦|恨(?!不得)/iu;
  const LOVE = /\b(?:I|we)(?:['’]ve|['’]d| have)?(?:\s+(?:really|still|always|just|do|also|so|truly|secretly|have|always)){0,3}\s+(?:love|loved|like|liked|enjoy|enjoyed|adore|adored)\b|^\s*(?:love|loving|adore)\b|\bmy favou?rite\b|\bfond of\b|喜欢|最爱|很爱|超爱|好爱|热爱|爱上|迷恋|享受/iu;
  const DENY = /\b(?:don['’]t|do not|didn['’]t|did not|never)\s+(?:\w+\s+)?hate[ds]?\b|\bused to (?:hate|love|like)\b|不讨厌|并不讨厌|以前(?:很)?(?:讨厌|喜欢)/iu, MEMORY = /\bremind\w*|\bremember\w*|\bmemor\w*|\bback (?:when|then)\b|\bused to\b|\bchildhood\b|想起|记得|回忆|怀念|小时候/iu;
  /* a note is read piece by piece: "I hate rain but I love the sea" holds two opinions */
  const pieces = text => { const out = []; const cut = /[.!?;\n。！？；…]+|,?\s*\b(?:but|though|although|however|yet)\b|,\s*(?:and\s+)?(?=(?:I|it|he|she|we|they|there|this|that)\b)|[，,]?(?:但是|可是|不过|然而|但(?!愿)|却)|，(?=我|他|她|它|那|这|但)/giu; let at = 0; for (const m of text.matchAll(cut)) { if (m.index > at) out.push({at,text:text.slice(at,m.index)}); at = m.index+m[0].length; } if (at < text.length) out.push({at,text:text.slice(at)}); return out; };
  const stance = piece => { const t = fold(piece); if (DENY.test(t)) return MEMORY.test(t) ? 'memory' : 'mention'; if (HATE.test(t)) return 'dislike'; if (LOVE.test(t)) return 'like'; return MEMORY.test(t) ? 'memory' : 'mention'; };
  const stanceAt = (text,at) => { const p = pieces(text).filter(x => x.at <= at).pop(); return p ? stance(p.text) : 'mention'; };

  function read(text) {
    const best = new Map(), rank = {dislike:3,like:2,memory:1,mention:0}; for (const p of pieces(String(text || ''))) { const s = stance(p.text); for (const i of ideas(p.text)) { if (i.negated && s !== 'dislike' && !DENY.test(fold(p.text))) continue; const o = {normalizedConcept:i.c.id,category:i.c.category,term:i.term,stance:s,at:p.at+i.at,len:i.len,quote:quote(text,p,i)}, was = best.get(i.c.id); if (!was || rank[s] > rank[was.stance]) best.set(i.c.id,o); } } return [...best.values()];
  }
  const quote = (text,p,i) => { let q = p.text.trim(); if (q.length > 60) q = /[㐀-鿿]/.test(q) ? p.text.slice(Math.max(0,i.at-8),i.at+i.len+8).trim() : DJ_AROUND(text,p.at+i.at); return q.replace(/^[“"'(\s,，]+|[”"'),，;:.\s]+$/g,''); };
  const DJ_AROUND = (note,at) => { const a = Math.max(0,note.lastIndexOf(' ',Math.max(0,at-18))), b = note.indexOf(' ',at+14); return note.slice(a,b < 0 ? undefined : b).trim(); };

  /* the demo opens with notes that nobody using it wrote. They are there to be read, and say nothing about this person */
  const sample = id => { const s = Store.s.stars[id], d = SEED.stars[id]; return !!(s && d && d[3] === s.note && !(s.added || []).length); };
  const journal = id => Store.s.stars[id] || Store.s.drafts?.[id];
  const when = s => s.noteAt || (s.at > 1e12 ? s.at : 0);
  function noteOf(id) {
    const s = journal(id); if (!s || sample(id)) return []; const gone = (s.removed || []).map(Mind.norm), l = read(s.note).filter(i => !Mind.muted(i.quote) && !gone.some(g => g && (Mind.norm(i.term) === g || g.includes(Mind.norm(i.term)))));
    for (const a of s.added || []) for (const i of ideas(a)) if (!l.some(x => x.normalizedConcept === i.c.id)) l.push({normalizedConcept:i.c.id,category:i.c.category,term:i.term,stance:'mention',at:-1,len:0,quote:''}); return l;
  }

  /* who this person is in their own words, over all their notes. Built again from what is there now, so a note that is gone leaves nothing behind */
  let kept = null, keptOf = '';
  function profile({now = Date.now()} = {}) {
    const ids = [...new Set([...Store.ids(),...Object.keys(Store.s.drafts || {}).filter(id => Store.work(id))])].filter(id => { const s = journal(id); return (s.note.trim() || (s.added || []).length) && !sample(id); }).sort(), key = Math.floor(now/DAY) + JSON.stringify([Store.s.muted,ids.map(id => { const s = journal(id); return [id,s.note,s.added,s.removed,when(s)]; })]); if (key === keptOf) return kept;
    const map = new Map(); for (const id of ids) { const t = when(journal(id)), age = t ? Math.max(0,(now-t)/DAY) : CONFIG.half, fresh = Math.pow(.5,age/CONFIG.half); for (const i of noteOf(id)) { if (!map.has(i.normalizedConcept)) map.set(i.normalizedConcept,{concept:i.normalizedConcept,label:IDEA.get(i.normalizedConcept).label,category:i.category,up:1,down:1,likes:0,dislikes:0,notes:[]}); const c = map.get(i.normalizedConcept); if (i.stance === 'dislike') { c.down *= 1-.7*fresh; c.dislikes++; } else { c.up *= 1-CONFIG.step*CONFIG.say[i.stance]*fresh; if (i.stance === 'like') c.likes++; } c.notes.push({star:id,quote:i.quote,stance:i.stance,fresh:+fresh.toFixed(3)}); } }
    const list = [...map.values()].map(({up,down,...c}) => { const interest = +(1-up).toFixed(4), against = +(1-down).toFixed(4); return {...c,interest,against,net:+(interest-against).toFixed(4),liking:c.dislikes && against >= interest ? 'dislike' : c.likes ? 'like' : 'unknown'}; }).sort((a,b) => b.net-a.net || b.notes.length-a.notes.length || a.concept.localeCompare(b.concept));
    keptOf = key; return kept = {notes:ids.length,list,of:c => map.has(c) ? list.find(x => x.concept === c) : null,version:VERSION};
  }
  const asItems = (list,k) => list.map(c => ({normalizedConcept:c.concept,category:c.category,weight:c[k],confidence:1,negated:false}));
  /* P from notes, around .5: above it the notes lean towards this work, below it away from it. Null when nothing can be said */
  function fits(id,opts) {
    const p = profile(opts), what = about(id); if (!p.list.length || !what.some(i => !i.negated)) return {score:null,shared:[],against:[]};
    const yes = match(asItems(p.list.filter(c => c.net > 0),'net'),what), no = match(asItems(p.list.filter(c => c.net < 0).map(c => ({...c,off:-c.net})),'off'),what);
    /* notes that never touch on what this work is about say nothing about it: that is unknown, not a no */
    if (!yes.shared.length && !no.shared.length) return {score:null,shared:[],against:[]}; return {score:+clamp(.5+.5*Math.min(1,yes.score*1.6)-.5*Math.min(1,no.score*2)).toFixed(4),shared:yes.shared,against:no.shared};
  }
  /* R from lyrics: only where at least one side really has words, and both sides have evidence */
  function alike(a,b) { const la = lyrics(a), lb = lyrics(b); if (!la && !lb) return {score:null,shared:[]}; const x = about(a), y = about(b); return x.length && y.length ? match(x,y) : {score:null,shared:[]}; }
  /* R from music: a genre in common says something. Two different labels say nothing, since labels are rarely complete */
  function sound(a,b) { if (a.cat !== 'Music' || b.cat !== 'Music') return null; const A = new Set((a.genre || []).map(Mind.norm)), B = (b.genre || []).map(Mind.norm), n = B.filter(g => A.has(g)).length; return n ? .5+.5*n/new Set([...A,...B]).size : null; }

  /* a song that names two people of one story is about that story. One name alone could be anybody */
  function names(id) { const r = Lyrics.get(id); if (!r) return []; const t = r.text.replace(/\s+/g,' '); return Object.values({...WORKS,...Store.s.custom}).filter(w => w.id !== id && (w.more || {}).Characters).map(w => ({id:w.id,who:Mind.split(w.more.Characters).filter(n => new RegExp('\\b' + n.replace(/[^\p{L}\p{N} ]/gu,'.') + '\\b','u').test(t))})).filter(x => x.who.length > 1); }

  const labels = (shared,n = 3) => { const l = shared.slice(0,n).map(s => IDEA.get(s.concept || s).label); return l.length > 1 ? l.slice(0,-1).join(', ') + ' and ' + l[l.length-1] : l[0] || ''; };
  const list = l => l.length > 1 ? l.slice(0,-1).join(', ') + ' and ' + l[l.length-1] : l[0] || '';
  /* the second half of a reason: what is true about the work, and where that is known from */
  function holds(w,shared,tail = '') {
    const sung = shared.filter(s => s.b.sourceType === 'lyrics'); if (sung.length) return 'The words of this song hold ' + labels(sung) + tail + '.';
    return 'This one is marked as ' + list([...new Set(shared.slice(0,3).map(s => String(s.b.term).toLowerCase()))]) + ' here.';
  }

  /* ---------------------------------------------------------------- works nothing leads to yet, except what they are about */
  function candidates(from,opts = {}) {
    const w = Store.work(from); if (!w) return []; const S = Store.s, free = id => !Store.has(id) && !S.passed.includes(id) && !S.later.some(x => x.id === id), mine = noteOf(from), p = profile(opts), likes = p.list.filter(c => c.net > 0 && (c.notes.length > 1 || c.likes)), out = [];
    const told = new Set(names(from).map(x => x.id)); for (const x of names(from)) if (free(x.id)) out.push({id:x.id,via:[],theme:true,graph:.9,head:'Named in the lyrics',relationshipType:'lyrical_reference',say:'The song names ' + (x.who.length > 2 ? x.who.slice(0,-1).join(', ') + ' and ' + x.who[x.who.length-1] : x.who.join(' and ')) + ', who come from this story.',evidence:x.who});
    for (const id of Object.keys({...WORKS,...S.custom})) {
      if (id === from || told.has(id) || !free(id)) continue; const c = Store.work(id), what = about(id); if (!what.length || c.kind === 'Person') continue;
      const fit = fits(id,opts); if (fit.score !== null && fit.score < .5) continue;
      const here = match(mine.filter(i => i.stance !== 'dislike').map(i => ({...i,weight:CONFIG.say[i.stance] < .5 ? .7 : 1,confidence:1,negated:false})),what), often = match(asItems(likes,'net'),what), sing = alike(from,id), base = {id,via:[],theme:true,graph:0}, enough = m => m.shared.length > 1 || (m.shared.length === 1 && m.shared[0].b.sourceType === 'lyrics'); /* one label in a catalogue is not a reason to bring something up */
      if (here.score >= CONFIG.floor.note && enough(here)) { const s = here.shared[0]; out.push({...base,head:'From my note',relationshipType:'note_theme',quote:s.a.quote || undefined,say:holds(c,here.shared,', too'),match:here.score,evidence:here.shared}); }
      else if (often.score >= CONFIG.floor.profile && enough(often)) { const loved = often.shared.every(s => (p.of(s.concept) || {}).likes); out.push({...base,head:'From my notes',relationshipType:'notes_theme',say:(loved ? 'You like ' : 'You often write about ') + labels(often.shared) + '. ' + (often.shared.some(s => s.b.sourceType === 'lyrics') ? 'The words of this song share that.' : holds(c,often.shared)),match:often.score,evidence:often.shared}); }
      else if (sing.score !== null && sing.score >= CONFIG.floor.lyrics && sing.shared.length > 1) out.push({...base,head:'From the lyrics',relationshipType:lyrics(from) && lyrics(id) ? 'lyrical_similarity' : 'shared_theme',say:'Related themes in the lyrics: ' + labels(sing.shared) + '.',match:sing.score,evidence:sing.shared});
    }
    return out.sort((a,b) => (b.match || 1)-(a.match || 1) || a.id.localeCompare(b.id));
  }
  return {CONFIG,VERSION,ideas,lyrics,about,match,read,stanceAt,profile,fits,alike,sound,names,candidates,labels,holds,noteOf,sample,label:c => IDEA.get(c).label};
})();
