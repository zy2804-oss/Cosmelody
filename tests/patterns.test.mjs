import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('../patterns.js',import.meta.url),'utf8');
const load = localStorage => vm.runInNewContext(script + '\nPatterns',{localStorage});
const makeStore = () => {
  const values = new Map([['my-universe-demo-1','untouched']]);
  return {values, getItem:key => values.get(key), setItem:(k,v) => values.set(k,v), removeItem:key => values.delete(key)};
};
const song = {id:'s', from:'f', pattern:'11?', by:'Maker', cat:'Music', kind:'Song', relationshipType:'composer'};

test('a separate bounded history survives reload and excludes private fields', () => {
  const store = makeStore(), log = load(store);
  for (let i=0; i<300; i++) log.record('explore',{...song,id:String(i),quote:'SECRET',note:'SECRET',photo:'SECRET'});
  const raw = store.values.get('my-universe-patterns-1');
  assert.equal(JSON.parse(raw).length,256);
  assert.ok(!raw.includes('SECRET'));
  const token = log.record('accept',song);
  const reloaded = load(store);
  assert.ok(reloaded.profile().rates('11?').acceptance > .5);
  assert.equal(reloaded.record('undo',{token}),true);
  assert.equal(reloaded.undo(token),false);
  assert.equal(reloaded.profile().rates('11?').acceptance,null);
  reloaded.reset();
  assert.deepEqual([...store.values],[['my-universe-demo-1','untouched']]);
});

test('intentional actions have more influence than browsing and transfer to similar works', () => {
  const interest = action => {
    const log = load();
    log.record(action,song);
    return log.profile().preference({...song,id:'unseen'});
  };
  for (const action of ['connect','save','accept','favorite','later']) assert.ok(interest(action) > interest('explore'));
  assert.ok(interest('dismiss') < .5);
  const log = load();
  log.record('connect',song);
  assert.ok(log.profile([],{id:'f'}).preference(song) > log.profile([],{id:'other'}).preference(song));
  assert.equal(log.profile().preference({cat:'Games'}),null);
});

test('pattern outcomes and conditional transitions use explicit decisions only', () => {
  const log = load();
  const record = (action,pattern) => log.record(action,{...song,pattern});
  record('accept','10?');
  record('dismiss','01?');
  record('accept','11?');
  record('accept','01?');
  record('save','10?');
  record('later','00?');
  const profile = log.profile();
  assert.equal(profile.rates('01?').acceptance,.5);
  assert.ok(profile.rates('01?').transition < .5);
  assert.ok(profile.rates('11?').transition > .5);
  assert.equal(profile.rates('00?').acceptance,null);
  assert.equal(profile.rates('111').transition,null);
  assert.equal(profile.rates('110').transition,null);
});

test('a large library cannot drown out a rejection of a specific creator', () => {
  const log = load();
  const library = Array.from({length:200},(_,i) => ({cat:'Music',kind:'Song',by:'Other'+i}));
  log.record('dismiss',song);
  assert.ok(log.profile(library).preference({cat:'Music',kind:'Song',by:'Maker'}) < .5);
});

test('invalid or full storage and invalid actions cannot interrupt the journal', () => {
  const log = load({getItem:() => 'oops', setItem(){ throw Error('full'); }});
  assert.equal(log.record('unknown',song),null);
  assert.equal(log.record('save',{}),null);
  const id = log.record('save',song);
  assert.ok(log.profile().preference(song) > .5);
  assert.equal(log.undo(id),true);
  assert.equal(log.profile().preference(song),null);
});
