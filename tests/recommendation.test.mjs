import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load} from './app.mjs';

/* A person with real notes: the demo's own are emptied, and each note has a day. */
const NOW = Date.UTC(2026,11,17), DAY = 864e5, ORDER = ['after','anti','woods','chung','sunset','grrl','dalian'];
function person(notes = [],{age = 1} = {}) {
  const a = load(); for (const id of a.Store.ids()) a.Store.s.stars[id].note = '';
  notes.forEach((n,i) => Object.assign(a.Store.s.stars[ORDER[i]],{note:n,noteAt:NOW-age*DAY})); return a;
}
const about = (a,c) => a.Signals.profile({now:NOW}).of(c), order = (a,id,o) => a.Discovery.order(id,[],{now:NOW,seed:'fixed',...o}), ids = l => l.map(x => x.id);

test('T01 one note that says summer ten times weighs as much as one that says it once', () => {
  const once = person(['summer']), ten = person([Array(10).fill('summer').join(' ')]);
  assert.equal(about(ten,'summer').interest,about(once,'summer').interest); assert.equal(about(ten,'summer').notes.length,1);
});
test('T02 five notes about loving summer weigh more than one', () => {
  assert.ok(about(person(Array(5).fill('I love summer.')),'summer').interest > about(person(['I love summer.']),'summer').interest+.3);
});
test('T03 deleting four of the five brings the weight back to that of one', () => {
  const a = person(Array(5).fill('I love summer.')), before = about(a,'summer').interest; ORDER.slice(1,5).forEach(id => a.Store.s.stars[id].note = '');
  assert.ok(before > about(a,'summer').interest); assert.equal(about(a,'summer').interest,about(person(['I love summer.']),'summer').interest);
  a.Store.s.stars.after.note = 'I love winter.'; assert.equal(about(a,'summer'),null); assert.equal(about(a,'winter').liking,'like');
});
test('T04 hating something is never a liking, in two languages, and only mentioning it is neither', () => {
  for (const t of ['I hate summer.','I never liked summer.','我讨厌夏天','我不喜欢夏天']) { const a = person([t]), s = about(a,'summer'); assert.equal(s.liking,'dislike',t); assert.ok(s.net < 0,t); assert.ok(a.Signals.fits('ly-summer',{now:NOW}).score < .5,t); assert.ok(!ids(a.Signals.candidates('anti',{now:NOW})).includes('ly-summer'),t); }
  assert.equal(about(person(['It was raining that night.']),'rain').liking,'unknown'); assert.equal(about(person(['Rain reminds me of my childhood.']),'rain').liking,'unknown');
  assert.equal(about(person(['I love rainy nights.']),'rain').liking,'like'); assert.equal(about(person(['我不讨厌下雨']),'rain').liking,'unknown');
  const both = person(['I hate rain but I love the sea.']); assert.equal(about(both,'rain').liking,'dislike'); assert.equal(about(both,'sea').liking,'like');
});
test('T05 a work that nothing leads to can be found through a note, and reaches the three stars', () => {
  const a = person(['Summer by the sea, and then we parted.']), led = new Set(ids(a.Find.ways('after')));
  const found = a.Signals.candidates('after',{now:NOW}).filter(c => !led.has(c.id)); assert.ok(found.length);
  for (const c of found) { assert.equal(c.graph,0); assert.ok(c.say); assert.ok(c.evidence.length); }
  const three = order(a,'after').slice(0,3); assert.ok(three.some(c => c.theme && !led.has(c.id)),JSON.stringify(three.map(c => c.id)));
});
test('T06 a song without words available is recommended as before, and its words count as unknown', () => {
  const a = person(), row = order(a,'anti').find(c => c.id === 'cruel'); assert.equal(a.Signals.lyrics('cruel'),null); assert.equal(row.parts.relevance.lyrics,null); assert.ok(row.score > 0);
});
test('T07 nobody else is made up: the community signal stays unknown and its weight is shared out', () => {
  const a = person(['I love summer.']); for (const c of order(a,'anti')) { assert.equal(c.signals.community,null); assert.equal(c.pattern[2],'?'); const s = c.signals, W = a.Ranking.weights, k = Object.keys(W).filter(x => s[x] != null); assert.ok(Math.abs(c.score-k.reduce((n,x) => n+W[x]*s[x],0)/k.reduce((n,x) => n+W[x],0)) < 1e-9); }
});
test('T08 Not for me is final, however well it fits, and under another number too', () => {
  const a = person(['I love summer.','I love summer.']); assert.ok(ids(order(a,'anti')).includes('ly-summer')); a.Store.s.passed.push('ly-summer');
  assert.ok(!ids(order(a,'anti')).includes('ly-summer')); a.DJ.said = 'summer'; assert.ok(!a.DJ.rows({now:NOW}).some(r => r.id === 'ly-summer'));
  a.WORKS.copy = {...a.WORKS['ly-summer'],id:'copy'}; a.Lyrics.put({...a.Lyrics.get('ly-summer'),workId:'copy',recordingId:'copy'}); assert.ok(!ids(order(a,'anti')).includes('copy'));
});
test('T09 the same rules hold for another language and another singer', () => {
  const en = person(['The moon over the river that night.']), zh = person(['那晚江边的月亮']); const same = a => [...ids(a.Signals.candidates('after',{now:NOW}))].sort().join(); assert.ok(same(en)); assert.equal(same(en),same(zh));
  const l = en.Signals.candidates('after',{now:NOW}).map(c => en.WORKS[c.id]); assert.ok(l.some(w => /Mandarin/.test(w.more.Language)) && l.some(w => /English/.test(w.more.Language)));
});
test('T10 the same notes, day and seed give the same result', () => {
  const run = () => JSON.stringify(order(person(['I love summer by the sea.','下雨的夜晚']),'after').map(c => [c.id,c.slot,c.score])); assert.equal(run(),run());
  const dj = () => { const a = person(['下雨的夜晚，我一个人在街上散步']); a.DJ.said = 'A rainy night'; return JSON.stringify(a.DJ.rows({now:NOW}).map(r => [r.id,r.score])); }; assert.equal(dj(),dj());
});
test('T11 refreshing changes the stars, and every one of them still has its reason', () => {
  const a = person(['I love summer by the sea.','那晚的月亮很美']), thirds = new Set(), seen = new Set();
  for (let i = 0; i < 40; i++) { const l = order(a,'anti',{seed:'s'+i}).slice(0,3); thirds.add(l[2].id); l.forEach(c => assert.ok(c.say || c.quote)); } assert.ok(thirds.size > 2); 
  const first = order(a,'anti',{skip:seen}).slice(0,3); first.forEach(c => seen.add(c.id)); const next = order(a,'anti',{skip:seen,seed:'again'}).slice(0,3); assert.ok(next.length && next.every(c => !seen.has(c.id)));
});
test('T12 what the demo opens with says nothing about a new visitor', () => {
  const a = load(); assert.ok(a.Store.ids().some(id => a.Store.s.stars[id].note)); assert.equal(a.Signals.profile({now:NOW}).list.length,0);
  const p = a.Discovery.personal(); assert.equal(p.saves.length,0); assert.equal(p.links.length,0); for (const c of order(a,'anti')) assert.equal(c.signals.personal,null);
  a.Store.s.stars.dream.note += ' I love summer.'; assert.equal(a.Signals.profile({now:NOW}).of('summer').liking,'like');
});

test('a repeated chorus counts up to a limit, and section names are no words', () => {
  const a = load(), put = (id,text) => { a.WORKS[id] = {...a.WORKS.cruel,id,title:id,tags:[],line:''}; a.Lyrics.put({workId:id,text,source:'test',licence:'user-provided',language:'en'}); }, of = id => Object.fromEntries(a.Signals.lyrics(id).map(i => [i.normalizedConcept,i]));
  put('x1','[Chorus]\nThe rain\nA train\n' + 'The rain\n'.repeat(20)); put('x2','The rain\nA train'); const many = of('x1'), few = of('x2'); assert.equal(many.rain.weight,few.rain.weight); assert.deepEqual([...many.rain.evidenceLineIds],[2]);
  assert.ok(a.Signals.lyrics('ly-moon').length <= a.Signals.CONFIG.top);
});
test('what is denied or only compared with is not what a song is about', () => {
  const a = load(); a.WORKS.x = {...a.WORKS.cruel,id:'x',title:'x',tags:[],line:''}; a.Lyrics.put({workId:'x',text:'There is no rain tonight\nYour hair is like the sea\nWe are dancing',source:'test',licence:'user-provided',language:'en'});
  const l = Object.fromEntries(a.Signals.lyrics('x').map(i => [i.normalizedConcept,i])); assert.equal(l.rain.negated,true); assert.ok(l.sea.confidence < l.dancing.confidence);
  assert.equal(a.Signals.match(a.Signals.lyrics('x'),a.Signals.lyrics('ly-rouge')).shared.some(s => s.concept === 'rain'),false);
});
test('two people of one story name the story, one name does not', () => {
  const a = load(), sing = (id,text) => { a.WORKS[id] = {...a.WORKS.cruel,id,title:id}; a.Store.add(a.WORKS[id],[],{}); a.Lyrics.put({workId:id,text,source:'test',licence:'user-provided',language:'en'}); return a.Signals.candidates(id,{now:NOW}); };
  const both = sing('n1','You were my Romeo\nand I was Juliet').find(c => c.id === 'bk-romeo'); assert.equal(both.relationshipType,'lyrical_reference'); assert.match(both.say,/Romeo and Juliet/);
  assert.ok(!sing('n2','Juliet called me today').some(c => c.relationshipType === 'lyrical_reference')); assert.ok(sing('n3','Elizabeth met Darcy').some(c => c.relationshipType === 'lyrical_reference'));
});
test('words without a source or a licence are not taken', () => {
  const a = load(); assert.equal(a.Lyrics.put({workId:'anti',text:'x',source:'',licence:'public-domain'}),null); assert.equal(a.Lyrics.put({workId:'anti',text:'x',source:'web',licence:'unknown'}),null); assert.equal(a.Lyrics.get('anti'),null);
});
test('changed words are read again, the same words are not', () => {
  const a = load(), r = {workId:'anti',source:'test',licence:'user-provided',language:'en'}; a.Lyrics.put({...r,text:'rain'}); const one = a.Signals.lyrics('anti'); assert.equal(a.Signals.lyrics('anti'),one); a.Lyrics.put({...r,text:'the sea'}); assert.equal(a.Signals.lyrics('anti')[0].normalizedConcept,'sea');
});
test('an older note weighs less, and a real zero is not the same as unknown', () => {
  assert.ok(about(person(['I love summer.'],{age:300}),'summer').interest < about(person(['I love summer.']),'summer').interest);
  const {Ranking:r} = load(); assert.equal(r.blend({graph:1,music:0,lyrics:null},r.within.relevance),.5/.7); assert.equal(r.blend({graph:1,music:null,lyrics:null},r.within.relevance),1); assert.equal(r.blend({},r.within.relevance),null);
});
test('Explore and the DJ share one taste, and one press is counted once', () => {
  const a = person(), row = () => order(a,'anti').find(c => c.id === 'cruel'); assert.equal(row().parts.personal.actions,null); const t = a.Discovery.record('accept','green','anti',{}); const up = row().parts.personal.actions; assert.ok(up > .5); a.DJ.said = 'Surprise me';
  assert.equal(a.DJ.rows({now:NOW}).find(r => r.id === 'cruel').parts.personal.actions > .5,true); a.Patterns.undo(t); assert.equal(row().parts.personal.actions,null);
  a.Store.changeLink('anti','after',{k:'mine',why:'One summer'}); a.Discovery.record('connect','after','anti',{}); assert.ok(row().parts.personal.links > .5); assert.equal(row().parts.personal.actions,null);
});
test('a theme is never called a fact, and nothing is sent anywhere', () => {
  const asked = []; const a = load(null,{fetch:async u => { asked.push(u); throw Error('offline'); }}); Object.assign(a.Store.s.stars.after,{note:'I love summer by the sea.',noteAt:NOW}); const l = order(a,'after').filter(c => c.theme); assert.ok(l.length);
  l.forEach(c => { assert.notEqual(c.verified,true); assert.ok(['note_theme','notes_theme','lyrical_similarity','shared_theme','lyrical_reference'].includes(c.relationshipType)); }); a.DJ.said = 'sea'; a.DJ.pick({now:NOW}); assert.equal(asked.length,0);
});
