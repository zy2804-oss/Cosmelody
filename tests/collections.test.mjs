import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {load} from './app.mjs';

const KEY = 'my-universe-demo-1', again = a => load(Object.fromEntries(a.storage)), ids = a => a.Clues.ready().map(c => c.id).join();
const full = load();

test('hiding a collection takes only that one away, and Undo puts back only that one', () => {
  const a = load(), before = JSON.stringify(a.Clues.ready()), stars = JSON.stringify(a.Store.s.stars), links = JSON.stringify(a.Store.s.links), [x,y] = a.Clues.ready();
  const first = a.Clues.hide(x.id); assert.equal(first.ok,true); const second = a.Clues.hide(y.id); assert.equal(second.ok,true);
  assert.equal(a.Clues.hidden().length,2); assert.ok(!ids(a).includes(x.id));
  assert.equal(second.undo(),true); assert.ok(ids(a).includes(y.id)); assert.ok(!ids(a).includes(x.id),'the other one stays hidden');
  first.undo(); assert.equal(JSON.stringify(a.Clues.ready()),before); assert.equal(JSON.stringify(a.Store.s.stars),stars); assert.equal(JSON.stringify(a.Store.s.links),links);
});

test('all of them can be hidden, the page loaded again, and each one brought back once', () => {
  let a = load(); const was = a.Clues.ready().map(c => [c.id,c.title,[...c.ids].sort().join()].join('|')).sort().join('\n');
  for (let c; (c = a.Clues.ready()[0]);) assert.equal(a.Clues.hide(c.id).ok,true);
  a = again(a); assert.equal(a.Clues.ready().length,0); const n = a.Clues.hidden().length; assert.ok(n >= 2);
  for (const h of a.Clues.hidden()) { assert.equal(a.Clues.restore(h.id).ok,true); assert.equal(a.Clues.restore(h.id).ok,false,'a second press does nothing'); }
  a = again(a); assert.equal(a.Clues.hidden().length,0); assert.equal(a.Clues.ready().map(c => [c.id,c.title,[...c.ids].sort().join()].join('|')).sort().join('\n'),was);
});

test('a name and members the visitor chose come back, a deleted star does not', () => {
  let a = load(); const c = a.Clues.ready()[0], [gone,left] = c.ids, other = a.Store.ids().find(i => !c.ids.includes(i));
  a.Clues.edit(c.id,{title:'My own name',drop:[left],add:[other]}); a.Clues.hide(c.id); assert.equal(a.Clues.hidden()[0].title,'My own name');
  a.Store.remove(gone); a = again({storage:(a.Store.write(),a.storage)}); a.Clues.restore(c.id); const back = a.Clues.ready().filter(x => x.id === c.id);
  assert.equal(back.length,1); assert.equal(back[0].title,'My own name'); assert.ok(back[0].ids.includes(other)); assert.ok(!back[0].ids.includes(gone)); assert.ok(!back[0].ids.includes(left)); assert.ok(!a.Store.has(gone));
  a.Clues.hide(c.id); a.Clues.restore(c.id); assert.equal(a.Clues.ready().filter(x => x.title === 'My own name').length,1);
});

test('nothing is offered for a collection whose stars are all gone', () => {
  const a = load(), c = a.Clues.ready()[0]; a.Clues.hide(c.id); for (const i of c.ids) a.Store.remove(i);
  const h = a.Clues.hidden().find(x => x.id === c.id); assert.equal(h.ids.length,0); assert.equal(h.title,c.title); const r = a.Clues.restore(c.id); assert.equal(r.ok,false); assert.equal(r.empty,true);
});

test('collections hidden by the earlier version are found again where they can be, and never thrown away', () => {
  const s = JSON.parse(JSON.stringify(full.Store.s)), c = full.Clues.ready()[0]; delete s.hidden; delete s.brought; s.letgo = [c.id,'time-1930','nobody-knows'];
  const a = load({[KEY]:JSON.stringify(s)}), h = a.Clues.hidden(); assert.equal(h.find(x => x.id === c.id).ids.length,c.ids.length); assert.equal(h.find(x => x.id === 'time-1930').title,'The 1930s'); assert.equal(h.length,2);
  assert.equal(a.Clues.restore(c.id).ok,true); assert.equal(a.Store.s.letgo.join(),'time-1930,nobody-knows');
});

test('a browser that cannot save leaves both lists as they were', () => {
  const a = load(), c = a.Clues.ready()[0], list = ids(a), set = a.storage.set; a.storage.set = () => { throw Error('QuotaExceededError'); };
  assert.equal(a.Clues.hide(c.id).ok,false); assert.equal(ids(a),list); assert.equal(a.Clues.hidden().length,0);
  a.storage.set = set; a.Clues.hide(c.id); a.storage.set = () => { throw Error('QuotaExceededError'); }; assert.equal(a.Clues.restore(c.id).ok,false); assert.equal(a.Clues.hidden().length,1); assert.ok(!ids(a).includes(c.id));
});

test('a collection that was put together anew does not come in by its name while one is hidden', () => {
  const a = load(), c = a.Clues.ready()[0]; a.Clues.hide(c.id); assert.ok(!a.Clues.ready().some(x => x.title.toLowerCase() === c.title.toLowerCase()));
});

test('what a source writes for nothing is not a value, and nothing else is', () => {
  const line = /^const blank = .*$/m.exec(readFileSync(new URL('../script.js',import.meta.url),'utf8'))[0], blank = Function(line + ';return blank')();
  for (const v of ['','  ',null,undefined,'N/A','n/a','Not found','Unknown','none','-','—','?',[],['','N/A']]) assert.equal(blank(v),true,JSON.stringify(v));
  for (const v of [0,'0','Unknown Pleasures','None but the Brave','1994',['a'],'N']) assert.equal(blank(v),false,JSON.stringify(v));
});

test('a lookup that reached nobody says so, one that found nothing does not', async () => {
  const w = `Store.work('dream')`, far = load(); await assert.rejects(far.run(`Facts.fill(${w})`));
  const near = load(undefined,{fetch:async () => Response.json({results:[],recordings:[],search:[],query:{search:[]},entities:{}})}); assert.equal(await near.run(`Facts.fill(${w})`),null);
});
