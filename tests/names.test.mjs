import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load} from './app.mjs';

const a = load(), N = code => a.run('Names.'+code), j = v => JSON.stringify(v);

test('the category, the two kinds and the genre each have one name', () => {
  assert.equal(N("cat('Screen')"),'Films & TV'); assert.equal(N("kind('Film')"),'Film'); assert.equal(N("kind('Series')"),'TV Series'); assert.equal(N("genre('Drama')"),'Drama');
  assert.equal(N("kind('Personal star')"),'Personal Star'); for (const c of ['Music','Books','People','Games','Personal Stars']) assert.equal(N(`cat(${j(c)})`),c);
});

test('the same job and the same thing are called the same everywhere', () => {
  assert.equal(N("field('Music')"),N("tie('The composer')")); assert.equal(N("field('Score')"),'Composer'); assert.equal(N("field('Lyrics')"),N("tie('The lyricist')"));
  assert.equal(j(N("genres(['Film music','Film score','Soundtrack','K-Pop','Drama'])")),j(['Film score','K-pop','Drama'])); assert.equal(N("field('constructor')"),'constructor');
});

test('kinds read well inside a sentence', () => {
  const c = (k,n) => a.run(`Names.count(${j(k)},${n},x => 'two')`);
  assert.equal(c('Series',1),'a TV series'); assert.equal(c('Series',2),'two TV series'); assert.equal(c('Person',2),'two people'); assert.equal(c('Album',1),'an album'); assert.equal(c('Personal star',2),'two personal stars');
});

test('what is stored keeps the values it had', () => {
  const works = Object.values(a.WORKS); assert.ok(works.some(w => w.kind === 'Series' && w.cat === 'Screen')); assert.ok(!works.some(w => w.kind === 'TV Series' || w.cat === 'Films & TV')); assert.ok(a.run('CATS').includes('Screen')); assert.equal(a.run('KINDS.Series'),'Screen');
});

test('an empty detail is not listed twice under one name', () => {
  const f = l => j(a.run(`Names.once(${j(l)})`));
  assert.equal(f([['Songs in it',''],['Song featured','Love Story']]),j([['Song featured','Love Story']])); assert.equal(f([['Songs in it',''],['Song featured','']]),j([['Songs in it','']])); assert.equal(f([['Songs in it','a'],['Song featured','b']]),j([['Songs in it','a'],['Song featured','b']]));
});

test('a TV series is found by the old word and by the new one', () => {
  const hits = q => a.run(`Search.shelf(${j(q)})`).filter(w => w.kind === 'Series').length; assert.ok(hits('tv series')); assert.ok(hits('series'));
});

test('the example is put away with its star, and nothing of it is lost', () => {
  assert.equal(a.run('CaseStudy.featured'),false); assert.equal(a.run('CaseStudy.sky().length'),0); assert.equal(a.run("CaseStudy.around(CaseStudy.id('song')).length"),5); assert.equal(a.run("Store.work(CaseStudy.id('song')).title"),'Love Story');
});
