import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load} from './app.mjs';

const example = () => { const a = load(); return {...a,c:a.run('CaseStudy')}; };

test('the example reuses the existing song, person and play and keeps original recording credits', () => {
  const {c,WORKS,Lyrics} = example();
  assert.equal(c.nodes.song,'sox13'); assert.equal(c.nodes.taylor,'pex0'); assert.equal(c.nodes.play,'bk-romeo');
  assert.equal(Object.keys(c.nodes).length,7);
  const song = WORKS[c.nodes.song];
  assert.equal(song.year,'2008'); assert.equal(song.more.Lyrics,'Taylor Swift'); assert.equal(song.more.Music,'Taylor Swift');
  assert.equal(song.more.Producer,'Nathan Chapman, Taylor Swift'); assert.match(song.more.Version,/Original/);
  assert.equal(WORKS[c.nodes.play].kind,'Play'); assert.equal(WORKS[c.nodes.play].cat,'Books');
  assert.equal(WORKS[c.nodes.album].year,'2008'); assert.equal(WORKS[c.nodes.film].more.Director,'Gary Winick');
  assert.equal(Lyrics.get(c.nodes.song),null); // Never invent or bundle copyrighted lyrics.
  for (const id of Object.values(c.nodes)) { const w = WORKS[id]; assert.ok(w.line); assert.ok(Object.values(w.src).every(u => /^https:\/\//.test(u))); }
});

test('first directions are film, play, songwriter; producer and album remain available', () => {
  const {c} = example(), rows = c.around(c.nodes.song);
  assert.deepEqual(Array.from(rows,r => c.key(r.id)),['film','play','taylor','nathan','album']);
  assert.deepEqual(Array.from(rows.slice(0,3),r => r.head),['On screen','Behind the lyrics','The songwriter']);
  assert.equal(rows[0].say,'This film features Love Story on its soundtrack.');
});

test('all five requested paths and every reverse edge work without saving any star', () => {
  const {c,Store} = example(), before = JSON.stringify(Store.s);
  for (const path of [['song','film','play','shakespeare'],['song','play','shakespeare'],['song','taylor','album','song'],['song','nathan','song'],['song','album','song']]) {
    for (let i=1;i<path.length;i++) assert.ok(c.around(c.id(path[i-1])).some(r => r.id === c.id(path[i])),path.join(' / '));
  }
  for (const edge of c.edges) {
    assert.ok(edge.type && edge.label && edge.sources.length && edge.status === 'verified');
    assert.ok(c.around(edge.from).some(r => r.edge.id === edge.id && !r.reverse));
    assert.ok(c.around(edge.to).some(r => r.edge.id === edge.id && r.reverse));
  }
  assert.match(c.around(c.nodes.film).find(r => r.id === c.nodes.play).say,/rather than retelling/);
  assert.equal(c.around(c.nodes.film).find(r => r.id === c.nodes.song).head,'Music in this film');
  assert.equal(JSON.stringify(Store.s),before);
});

test('loading the example preserves journals, photos, manual links and an existing custom identity', () => {
  const a = load(), saved = structuredClone(a.Store.s), id = 'my-original-love-story';
  saved.custom[id] = {...structuredClone(a.WORKS.sox13),id,more:{Album:'My annotated edition'}};
  saved.stars[id] = {...structuredClone(saved.stars.anti),note:'My own memory',photo:'data:image/png;base64,mine',at:Date.now()};
  saved.links.push([id,'anti','mine','My own connection']);
  const b = load({'my-universe-demo-1':JSON.stringify(saved)}), c = b.run('CaseStudy');
  assert.equal(c.id('song'),id); assert.equal(c.around(c.nodes.taylor).find(r => c.key(r.id) === 'song').id,id);
  assert.equal(JSON.stringify(b.Store.s),JSON.stringify(saved));
  b.Store.add(b.Store.work(id),[],{note:'Must not replace mine'});
  assert.equal(b.Store.s.stars[id].note,'My own memory'); assert.equal(b.Store.s.stars[id].photo,'data:image/png;base64,mine');
  assert.ok(b.Store.s.links.some(l => l[3] === 'My own connection'));
});

test('a rerecording or namesake is not the original example', () => {
  const {Store,WORKS,c} = example();
  Store.s.custom.tv = {...WORKS[c.nodes.song],id:'tv',year:'2021',title:'Love Story (Taylor’s Version)'};
  Store.s.custom.other = {...WORKS[c.nodes.song],id:'other',by:'Indila',year:'2014'};
  assert.equal(c.key('tv'),null); assert.equal(c.key('other'),null);
});

test('a private draft survives reload and moves with an explicitly saved star, counting its note once', () => {
  const {Store,Signals,WORKS,c,storage} = example(), id = c.nodes.song;
  Store.s.drafts = {[id]:{note:'I love summer by the sea.',noteAt:Date.now()}}; Store.write();
  assert.equal(Store.has(id),false); assert.equal(Signals.profile().of('summer').liking,'like');
  const reloaded = load(Object.fromEntries(storage)); assert.equal(reloaded.Store.s.drafts[id].note,Store.s.drafts[id].note);
  Store.add(WORKS[id],[],{}); assert.equal(Store.s.stars[id].note,'I love summer by the sea.');
  assert.equal(Store.s.drafts[id],undefined); assert.equal(Signals.profile().of('summer').notes.length,1);
});

test('public examples keep their cited metadata and do not fetch a different recording or sleeve', async () => {
  const {c,run} = example();
  for (const id of Object.values(c.nodes)) assert.equal(await run(`Facts.fill(Store.work(${JSON.stringify(id)}))`),null);
  assert.equal(await run('Pics.find(Store.work(CaseStudy.nodes.song))'),false);
});

test('stale automatic credits, source and cover caches cannot turn the original into the rerecording', () => {
  const a = load(), s = structuredClone(a.Store.s), id = 'sox13';
  s.more = {[id]:{Producer:'Christopher Rowe',Version:'Taylor’s Version'}};
  s.src = {[id]:{src:{Old:'https://example.org/taylors-version'},loose:[]}};
  s.imgs = {[id]:'https://example.org/2021-cover.jpg'};
  s.listen = {[id]:{Spotify:'https://open.spotify.com/track/2021-recording'}};
  s.stars[id] = {...structuredClone(s.stars.anti),note:'My real memory',photo:'data:image/png;base64,my-photo',cr:{Producer:'My own annotation'}};
  const b = load({'my-universe-demo-1':JSON.stringify(s)}), w = b.WORKS[id];
  assert.equal(w.more.Producer,'Nathan Chapman, Taylor Swift'); assert.match(w.more.Version,/2008/);
  assert.equal(w.img,''); assert.ok(w.src['Official recording credits']);
  const links = b.run('Music.links(Store.work("sox13"))');
  assert.ok(links.some(l => l[1] === 'https://www.youtube.com/watch?v=aZ1hziFhj1o'));
  assert.ok(!JSON.stringify(links).includes('2021-recording'));
  assert.equal(b.Store.cover(id),'data:image/png;base64,my-photo');
  assert.equal(b.Store.s.stars[id].cr.Producer,'My own annotation');
  assert.equal(JSON.stringify(b.Store.s),JSON.stringify(s));
});
