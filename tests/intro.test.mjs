import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load} from './app.mjs';

test('the tour preview is temporary and has no journal or link side effects', () => {
  const {Store,run} = load(), c = run('CaseStudy'), before = JSON.stringify(Store.s);
  c.preview(true);
  assert.equal(c.sky()[0].id,c.id('song'));
  c.preview(false);
  assert.equal(c.sky().length,0);
  assert.equal(JSON.stringify(Store.s),before);
});
test('a note on an example survives reload without collecting or linking it', () => {
  const {Store,run,storage} = load(), id = run("CaseStudy.id('song')");
  assert.equal(run('IntroNote').commit(id,'','x'),'');
  const next = load(Object.fromEntries(storage));
  assert.equal(next.Store.has(id),false);
  assert.equal(next.Store.s.drafts[id].note,'x');
  assert.equal(next.run('CaseStudy.sky()')[0].id,id);
  assert.equal(next.Store.s.links.some(l=>l.includes(id)),false);
});
for (const id of ['after','sox13']) test('failed save rolls back and allows retry for '+id, () => {
  const {Store,run} = load(), note = run('IntroNote'), before = JSON.stringify(Store.s);
  const original = Store.s.stars[id]?.note || '';
  assert.ok(note.commit(id,original,'  '));
  const write = Store.write;
  Store.write = () => false;
  assert.match(note.commit(id,original,'x'),/Try again/);
  assert.equal(JSON.stringify(Store.s),before);
  Store.write = write;
  assert.equal(note.commit(id,original,'x'),'');
  const after = JSON.stringify(Store.s);
  assert.match(note.commit(id,original,'y'),/changed/);
  assert.equal(note.commit(id,'x','x'),'');
  assert.equal(JSON.stringify(Store.s),after);
});

test('the three Explore choices save only the selected song and survive reload', () => {
  const {Store,run,storage} = load();
  const original=run('CaseStudy.id("song")');
  const stars=JSON.stringify(Store.s.stars), links=JSON.stringify(Store.s.links);
  assert.equal(run('IntroNote').commit(original,'','original'),'');
  const choices=run('NoteSongs').choices(original,[]);
  assert.equal(new Set(choices.map(x=>x.id)).size,3);
  for (const {id} of choices) {
    assert.equal(Store.work(id).kind,'Song');
    assert.equal(Store.has(id),false);
    assert.notEqual(id,original);
  }
  const selected=choices[0].id;
  assert.equal(run('IntroNote').commit(selected,'','new'),'');
  const next=load(Object.fromEntries(storage)).Store;
  assert.equal(next.work(selected).title,'You Belong With Me');
  assert.equal(next.s.drafts[selected].note,'new');
  assert.equal(next.s.drafts[original].note,'original');
  assert.equal(next.s.drafts[choices[1].id],undefined);
  assert.equal(JSON.stringify(next.s.stars),stars);
  assert.equal(JSON.stringify(next.s.links),links);
});
