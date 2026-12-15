import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup() {
  const src = ['patterns','ranking'].map(name => readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8'));
  return vm.runInNewContext(src.join('\n') + '\n({Ranking,Patterns})');
}
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-10, a + ' != ' + b);

test('normalizes the configured five weights over the signals actually known', () => {
  const {Ranking:r} = setup();
  const signals = {relevance:1,personal:.8,community:.2,timeliness:.6,discovery:.4};
  close(r.score(signals),.35+.3*.8+.15*.2+.1*.6+.1*.4);
  close(r.score({...signals,community:null}),(.35+.3*.8+.1*.6+.1*.4)/.85);
  close(r.score({...signals,community:0}),.35+.3*.8+.1*.6+.1*.4);
  close(r.score({...signals,relevance:10,discovery:-1},{personal:0,community:0,timeliness:0}),.35/.45);
  close(r.score({relevance:NaN}),0);
});

test('unknown signals remain distinct from weak signals, even at cold start', () => {
  const {Ranking:r} = setup();
  const rows = r.order([{id:'a',confidence:.9},{id:'b',confidence:.9,personal:1,community:0},
    {id:'c',confidence:.9,personal:1,community:1},{id:'d',personal:0,year:'unknown'}]);
  const at = id => rows.find(x => x.id === id);
  assert.equal(at('a').pattern,'1??');
  assert.equal(at('a').signals.personal,null);
  assert.equal(at('b').pattern,'110');
  assert.equal(at('c').pattern,'111');
  assert.equal(at('d').pattern,'?0?');
  assert.equal(at('d').signals.timeliness,null);
});

test('deterministic triplets select a documented relationship, a match and a cross-category discovery', () => {
  const {Ranking:r} = setup();
  const source = {id:'x',cat:'Music',kind:'Song'};
  const rows = [
    {id:'a',cat:'Music',by:'A',relevance:1,personal:.5,discovery:.1,verified:true},
    {id:'b',cat:'Music',by:'A',relevance:.9,personal:.5,discovery:.1},
    {id:'c',cat:'Music',by:'B',relevance:.7,personal:1,discovery:.2},
    {id:'d',cat:'Screen',by:'C',relevance:.65,personal:.3,discovery:.95}
  ];
  const result = r.order(rows,{source});
  assert.equal(result.map(c => c.id).join(''),'acdb');
  assert.equal(result.map(c => c.slot).join(','),'strong,personal,discovery,strong');
  assert.equal(rows[0].score,undefined);
  assert.deepEqual(result,r.order(rows,{source}));
});

test('semantic duplicates, source and saved IDs disappear while covers and remakes survive', () => {
  const {Ranking:r} = setup();
  const row = {id:'s1',title:'The  Song',by:'Maker',kind:'Song',year:'1994',confidence:.8};
  const result = r.order([row,{...row,id:'s2',title:'The Song!',verified:true},{...row,id:'s3',by:'Cover'},
    {...row,id:'s4',year:2005},{id:'excluded'},{id:'self'},{id:'s1',title:'alternate'}],
    {source:{id:'self'},existing:[{id:'excluded'}]});
  assert.equal(result.map(c => c.id).sort().join(','),'s2,s3,s4');
});

test('a personal match keeps its slot even against a high-scoring unknown', () => {
  const {Ranking:r} = setup();
  const result = r.order([{id:'first',verified:true,relevance:1},{id:'unknown',relevance:.95},
    {id:'personal',relevance:.5,personal:.8}]);
  assert.equal(result[1].id,'personal');
  assert.equal(result[2].pattern,'1??');
});

test('acceptance and transition learning can break a tie without creating community interest', () => {
  const {Ranking:r,Patterns:p} = setup();
  const candidate = {id:'a',relevance:.8,personal:.8};
  const before = r.order([candidate])[0];
  p.record('accept',{id:'old',pattern:'11?'});
  p.record('accept',{id:'new',pattern:'11?'});
  const after = r.order([candidate])[0];
  assert.ok(after.score > before.score);
  assert.ok(after.rates.acceptance > .5 && after.rates.transition > .5);
  assert.equal(after.signals.community,null);
});
