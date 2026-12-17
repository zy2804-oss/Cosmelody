/* Music comes first from where people listen to it.
   Apple Music: the song, the album, its cover, the year, the genre and a link. Its public search needs no key.
   Spotify: the portrait of an artist, the cover of an album, and a link. Its own search needs a key, so a page is
   reached through the Spotify number that Wikidata keeps, and shown with the public embed service.
   MusicBrainz is asked after them, only for what neither tells: who wrote, composed, arranged and produced it. */
const Music = (() => {
  const norm = s => Mind.norm(s), KANA = /[぀-ヿ]/, HANGUL = /[가-힣]/, WD_LIKE = /\b(live|remix|karaoke|instrumental|tribute|cover|demo|sped up|slowed|mixed|dj mix)\b|伴奏|現場|现场|演唱會|演唱会|翻唱|原唱/i;
  const bare = s => String(s || '').replace(/\s+-\s+(Single|EP)$/i,'').replace(/\s*[([（【][^)\]）】]*[)\]）】]\s*/g,' ').trim() || String(s || '');
  const people = s => String(s || '').split(/\s*[,、，&＆]\s*|\s+(?:and|feat\.?|with|x)\s+/i).filter(Boolean);
  /* each shop of Apple Music writes names its own way: Stefanie Sun is 孫燕姿 in Taiwan and Yanzi Sun in the United States, with fewer songs */
  const aka = n => { const p = Object.values({...WORKS,...Store.s.custom}).find(x => x.kind === 'Person' && Facts.called(x).has(norm(n))); return p ? [...Facts.called(p)] : []; };
  const shops = (t,names = [],lang = '') => KANA.test(t) || /japanese/i.test(lang) ? ['JP','US'] : HANGUL.test(t) ? ['US','TW'] : Han.any.test(t) || /mandarin|cantonese|chinese|hokkien/i.test(lang) || names.some(n => Han.any.test(n) && !KANA.test(n)) ? ['TW','HK','US'] : ['US','GB'];
  const GENRE = {'R&B/Soul':'R&B','Hip-Hop/Rap':'Hip-hop','Original Score':'Soundtrack','華語流行樂':'Mandopop','粵語流行樂':'Cantopop','台語流行樂':'Taiwanese pop','華語搖滾':'Rock','華語嘻哈':'Hip-hop','韓國流行樂':'K-Pop','日本流行樂':'J-Pop','流行樂':'Pop','搖滾':'Rock','搖滾樂':'Rock','獨立搖滾':'Indie rock','獨立流行樂':'Indie pop','另類音樂':'Alternative','嘻哈':'Hip-hop','嘻哈/饒舌':'Hip-hop','R&B/靈魂樂':'R&B','電子音樂':'Electronic','舞曲':'Dance','爵士樂':'Jazz','古典音樂':'Classical','民謠':'Folk','原聲帶':'Soundtrack','世界音樂':'World','創作歌手':'Singer-songwriter',
    'ポップ':'Pop','ロック':'Rock','オルタナティブ':'Alternative','エレクトロニック':'Electronic','ダンス':'Dance','ヒップホップ/ラップ':'Hip-hop','R&B/ソウル':'R&B','ジャズ':'Jazz','クラシック':'Classical','サウンドトラック':'Soundtrack','アニメ':'Anime','歌謡曲':'Kayokyoku','フォーク':'Folk','演歌':'Enka'};
  const genre = r => { const g = String(r.primaryGenreName || '').replace('／','/'); return GENRE[g] || (g && !/[^\x00-\x7F]/.test(g) ? g : ''); };
  const day = r => { const d = (r.releaseDate || '').slice(0,10); return d && d !== '1970-01-01' ? d : '9999'; }, big = r => (r.artworkUrl100 || '').replace('100x100bb','600x600bb');

  /* Apple answers about twenty questions a minute. Nothing is asked twice, and after a refusal it is left alone for a minute. */
  const pool = new Map(), kept = new Map(), bought = new Map(); let rest = 0, lost = 0;
  async function apple(path,signal) {
    if (kept.has(path)) return kept.get(path); if (Date.now() < rest) throw Error('resting');
    let r; try { r = await fetch('https://itunes.apple.com/' + path,{signal}); } catch (e) { if (e.name === 'TypeError' && ++lost > 1) rest = Date.now()+60000; throw e; }
    lost = 0; if (!r.ok) { rest = Date.now()+60000; throw Error(r.status); }
    const l = (await r.json()).results || []; kept.set(path,l); l.forEach(x => { if (x.wrapperType === 'track' && x.kind === 'song') pool.set(x.trackId,x); if (x.wrapperType === 'collection') bought.set(x.collectionId,x); }); return l;
  }
  const search = (term,entity,shop,limit,signal) => apple('search?entity=' + entity + '&limit=' + limit + '&country=' + shop + '&term=' + encodeURIComponent(term),signal);
  const shopOf = r => ((r.trackViewUrl || r.collectionViewUrl || '').match(/apple\.com\/(\w\w)\//) || [0,'us'])[1].toUpperCase();

  /* one song is on many albums. The first one it came out on is the one with its own cover, not a best-of made later */
  async function firsts(groups,signal) {
    const need = new Set(); let shop = 'US'; for (const g of groups) if (new Set(g.map(r => r.collectionId)).size > 1) g.forEach(r => { if (r.collectionId && !bought.has(r.collectionId)) { need.add(r.collectionId); shop = shopOf(r); } });
    if (need.size) await apple('lookup?country=' + shop + '&id=' + [...need].slice(0,120).join(','),signal).catch(() => {});
    const late = r => { const c = bought.get(r.collectionId) || {}, by = r.collectionArtistName || c.artistName; return (by && norm(by) !== norm(r.artistName) ? 4 : 0) + (/精選|精选|新歌|金曲|經典|经典|全紀錄|合輯|\b(best|hits|greatest|essentials?|collection|anthology|classics|playlist)\b|ベスト|베스트/i.test(r.collectionName || '') ? 2 : 0) + (WD_LIKE.test(r.collectionName || '') ? 3 : 0); };
    const when = r => (((bought.get(r.collectionId) || {}).releaseDate || '').slice(0,10)) || '9999';
    return groups.map(g => [...g].sort((a,b) => late(a)-late(b) || when(a).localeCompare(when(b)) || day(a).localeCompare(day(b)))[0]);
  }
  const named = by => people(by).map(n => Facts.spoken(n)).join(', ');
  const facts = (r,g = [r]) => { const d = day(r) === '9999' ? g.map(day).sort()[0] : day(r), album = String(r.collectionName || '').replace(/\s+-\s+(Single|EP)$/i,''); return {img:big(r),album:norm(bare(album)) === norm(bare(r.trackName)) ? '' : album,year:d === '9999' ? '' : d.slice(0,4),genre:genre(r),url:r.trackViewUrl || r.collectionViewUrl || ''}; };
  const work = (r,g) => { const f = facts(r,g); return {id:'i' + r.trackId,title:bare(r.trackName),by:named(r.artistName),year:f.year,kind:'Song',cat:'Music',genre:f.genre ? [f.genre] : [],tags:[],img:f.img,more:f.album ? {Album:f.album} : {},line:'',at:'Apple Music',out:f.url ? ['Apple Music',f.url] : null}; };
  const sets = rows => { const m = new Map(); rows.forEach(r => { const k = norm(bare(r.trackName)) + '|' + r.artistId; (m.get(k) || m.set(k,[]).get(k)).push(r); }); return [...m.values()]; };
  const plain = r => r.trackName && !WD_LIKE.test(r.trackName);

  /* what the search box finds */
  async function songs(q,signal) {
    const t = q.replace(',',' ').trim(), names = aka(q.split(',')[0]).concat(q.includes(',') ? aka(q.split(',')[1]) : []); let rows = [];
    for (const s of shops(t,names).slice(0,2)) { rows = (await search(t,'song',s,50,signal)).filter(plain); if (rows.length > 2) break; }
    const g = sets(rows).slice(0,10), best = await firsts(g,signal); return best.map((r,i) => work(r,g[i]));
  }
  /* a singer or band by name, when Apple knows exactly that name */
  async function artists(q,signal) {
    const n = q.split(',')[0].trim(), r = (await search(n,'musicArtist',shops(n,aka(n))[0],3,signal))[0]; if (!r || (norm(r.artistName) !== norm(n) && !aka(n).includes(norm(r.artistName)))) return [];
    return [{id:'m' + r.artistId,title:Facts.spoken(r.artistName),by:'Singer or band',year:'',kind:'Person',cat:'People',genre:genre(r) ? [genre(r)] : [],tags:[],img:'',more:{},line:'',at:'Apple Music',out:['Apple Music',r.artistLinkUrl]}];
  }
  /* is this the same singer: by any name known here, or because Apple itself leads from one name to the other */
  const numbers = async (name,shop,known,signal) => { const l = await search(name,'musicArtist',shop,5,signal), other = (a,b) => /^[\x00-\x7F]*$/.test(a) !== /^[\x00-\x7F]*$/.test(b); return new Set(l.filter((r,i) => known.has(norm(r.artistName)) || (!i && other(r.artistName,name))).map(r => r.artistId)); };

  /* the same song or album on Apple Music. Title and singer have to agree, otherwise there is no answer rather than a wrong cover */
  async function match(w,signal) {
    const album = w.kind === 'Album'; if (!album && w.kind !== 'Song') return null;
    const singers = people(w.by), alias = String(w.aka || '').split(/[\s,]+/).filter(x => Han.any.test(x) || HANGUL.test(x)), known = new Set([...singers.flatMap(n => [norm(n),...aka(n)]),...alias.map(norm)]); if (!singers.length) return null;
    const titles = new Set([w.title,bare(w.title),...String(w.aka || '').split(/[\s,]+/)].map(norm).filter(Boolean)), same = r => titles.has(norm(bare(album ? r.collectionName : r.trackName))), sings = r => people(r.artistName).some(n => known.has(norm(n))) || known.has(norm(r.artistName));
    /* alone first, then with others. A tribute that only names the singer among others, years later, is another record */
    const own = l => { const a = l.filter(r => people(r.artistName).every(n => known.has(norm(n))) || known.has(norm(r.artistName))); return a.length ? a : l.filter(r => !w.year || Math.abs(day(r).slice(0,4)-w.year) < 6); };
    const done = async l => { const g = [l.filter(r => r.artistId === l[0].artistId)], [r] = album ? [g[0].sort((a,b) => day(a).localeCompare(day(b)))[0]] : await firsts(g,signal); return facts(r,g[0]); };
    const loud = WD_LIKE.test(w.title), ok = r => same(r) && (loud || album || plain(r));
    const near = album ? [] : own([...pool.values()].filter(r => ok(r) && sings(r))); if (near.length) return done(near);
    for (const s of shops(w.title,[...alias,...known],(w.more || {}).Language)) {
      const l = (await search(bare(w.title) + ' ' + singers[0],album ? 'album' : 'song',s,25,signal)).filter(ok); let hit = own(l.filter(sings));
      if (!hit.length && l.length) { const n = await numbers(singers[0],s,known,signal); hit = l.filter(r => n.has(r.artistId)); }
      if (hit.length) return done(hit);
    }
    /* the search leaves some songs out, though the singer's own page has them */
    const shop = shops(w.title,[...alias,...known],(w.more || {}).Language)[0], n = [...await numbers(singers[0],shop,known,signal)][0]; if (!n) return null;
    const l = (await apple('lookup?entity=' + (album ? 'album' : 'song') + '&limit=200&country=' + shop + '&id=' + n,signal)).filter(r => r.wrapperType !== 'artist' && ok(r)); return l.length ? done(l) : null;
  }
  /* the songs people play most by one singer */
  async function more(name,signal) {
    const known = new Set([norm(name),...aka(name)]), shop = shops(name,[...known])[0], n = [...await numbers(name,shop,known,signal)][0]; if (!n) return [];
    const g = sets((await apple('lookup?entity=song&limit=30&country=' + shop + '&id=' + n,signal)).filter(r => r.wrapperType === 'track' && plain(r))).slice(0,8), best = await firsts(g,signal);
    return best.map((r,i) => ({...work(r,g[i]),by:people(r.artistName).length > 1 ? named(r.artistName) : Facts.spoken(name)}));
  }

  /* Spotify shows a page to anyone who has its address */
  async function spotify(url,signal) {
    const r = await fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(url),{signal}); if (!r.ok) throw Error(r.status); const j = await r.json(), small = j.thumbnail_url || '', large = small.replace('ab67616100005174','ab6761610000e5eb').replace('ab67616d00001e02','ab67616d0000b273');
    const there = large !== small && typeof Image !== 'undefined' && await new Promise(y => { const i = new Image(); i.onload = () => y(true); i.onerror = () => y(false); i.src = large; setTimeout(() => y(false),5000); });
    return {title:j.title || '',img:there ? large : small};
  }
  const musical = w => w.kind === 'Person' && /\b(singer|songwriter|musician|music|rapper|band|boyband|group|duo|composer|lyricist|producer|dj|pianist|guitarist|vocalist)\b/i.test((w.by || '') + ' ' + (w.line || ''));

  /* where to listen. An address that is known is used, and a search on that service stands in for one that is not */
  function heard(w,name,url) { if (!url) return; w.listen = {...w.listen,[name]:url}; if (WORKS[w.id] && !Store.s.custom[w.id]) (Store.s.listen = Store.s.listen || {})[w.id] = w.listen; }
  function links(w) {
    const example = typeof CaseStudy !== 'undefined' && w.cat === 'Music' && CaseStudy.key(w.id);
    const out = example ? [[example === 'song' ? 'Official recording' : 'Original album',CaseStudy.sources[example === 'song' ? 'recording' : 'release'].url]] : w.out && w.out[1] ? [[w.out[0],w.out[1]]] : [], has = n => out.some(x => x[0] === n), song = w.kind === 'Song' || w.kind === 'Album', q = encodeURIComponent(w.title + ' ' + people(w.by)[0] + (example ? ' 2008' : ''));
    for (const [n,find] of [['Apple Music','https://music.apple.com/us/search?term='],['Spotify','https://open.spotify.com/search/']]) if (!has(n)) { const u = (!example && (w.listen || {})[n]) || (song && w.at !== 'hand' && w.by ? find + q : ''); if (u) out.push([n,u]); }
    return out;
  }
  for (const id in Store.s.listen || {}) if (WORKS[id]) WORKS[id].listen = Store.s.listen[id];
  return {songs,artists,match,more,spotify,musical,heard,links,bare,shops};
})();
