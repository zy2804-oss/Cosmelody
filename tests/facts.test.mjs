import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const script = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const id = q => ({rank:'normal',mainsnak:{datavalue:{value:{id:q}}}});
const time = y => ({rank:'normal',mainsnak:{datavalue:{value:{time:`+${y}-01-01T00:00:00Z`}}}});
const entity = (q,label,description,claims = {},aliases = [],pages = 1) => ({id:q,labels:{en:{value:label}},descriptions:{en:{value:description}},
  aliases:{zh:aliases.map(value => ({value}))},claims,sitelinks:Object.fromEntries(Array.from({length:pages},(_,i) => ['w'+i,{}]))});
const WORLD = {
  Q1:entity('Q1','Solaris','1972 film by Andrei Tarkovsky',{P57:[id('Q3')],P58:[id('Q3'),id('Q4')],P577:[time(1972)],P144:[id('Q5')]}),
  Q2:entity('Q2','Solaris','2002 film by Steven Soderbergh',{P57:[id('Q6')],P577:[time(2002)]}),
  Q3:entity('Q3','Andrei Tarkovsky','film director'), Q4:entity('Q4','Fridrikh Gorenshtein','writer'),
  Q5:entity('Q5','Norwegian Wood','novel'), Q6:entity('Q6','Steven Soderbergh','film director'),
  Q20:entity('Q20','Stalker','1979 film by Andrei Tarkovsky',{P57:[id('Q3')],P577:[time(1979)]}),
  Q21:entity('Q21','Ivan Soundtrack','soundtrack album',{P175:[id('Q3')]}),
  Q22:entity('Q22','Solyaris','1961 novel by Stanisław Lem',{P50:[id('Q23')],P577:[time(1961)]}), Q23:entity('Q23','Stanisław Lem','writer'),
  Q24:entity('Q24','A Slave of Love','1976 film',{P57:[id('Q25')],P58:[id('Q4')],P577:[time(1976)]}), Q25:entity('Q25','Nikita Mikhalkov','film director'),
  Q7:entity('Q7','Wang Fei','singer',{P31:[id('Q5h')]},['王菲'],40), Q8:entity('Q8','Wang Fei','footballer',{P31:[id('Q5h')]},[],1)
};
for (const q of ['Q7','Q8']) WORLD[q].claims.P31 = [id('Q5')];
const ROWS = [['Q1','P57','Q3'],['Q20','P57','Q3'],['Q21','P86','Q3'],['Q24','P58','Q4']];
function app(saved) {
  const calls = [], storage = new Map(); if (saved) storage.set('my-universe-demo-1',JSON.stringify(saved));
  const fetch = async url => {
    calls.push(url); const u = new URL(url), a = u.searchParams;
    if (a.get('action') === 'wbsearchentities') return Response.json({search:Object.values(WORLD).filter(e => e.labels.en.value === a.get('search')).map(e => ({id:e.id}))});
    if (a.get('action') === 'wbgetentities') return Response.json({entities:Object.fromEntries(a.get('ids').split('|').map(q => [q,WORLD[q]]))});
    if (a.get('list') === 'search') return Response.json({query:{search:a.get('srsearch') === 'haswbstatement:P144=Q1' ? [{title:'Q22'}] : []}});
    if (u.hostname === 'query.wikidata.org') return Response.json({results:{bindings:ROWS.filter(r => a.get('query').includes('wd:'+r[2]+' ')).map(([w,r,p]) => ({w:{value:'http://www.wikidata.org/entity/'+w},r:{value:r},p:{value:'http://www.wikidata.org/entity/'+p}}))}});
    if (u.pathname.endsWith('/editions.json')) return Response.json({entries:[{title:'A book',publishers:['Vintage'],publish_date:'May 2000',languages:[{key:'/languages/eng'}],covers:[12]},{title:'No cover'}]});
    if (u.pathname === '/ws/2/artist/') return Response.json({artists:[{id:'A1',name:'王菲',aliases:[{name:'Faye Wong'}]}]});
    if (u.pathname === '/ws/2/recording/') return Response.json({recordings:a.get('query').includes('arid:A1') ? [{id:'R1',title:'红豆','first-release-date':'1998-10-08'},{id:'R2',title:'红豆曲','first-release-date':'1990'}] : []});
    if (u.pathname === '/ws/2/recording/R1') return Response.json({'artist-credit':[{name:'王菲',artist:{name:'王菲'}}],relations:[{type:'producer',artist:{name:'王菲'}},{type:'performance',work:{relations:[{type:'lyricist',artist:{name:'林夕'}}]}}]});
    return new Response('no',{status:404});
  };
  const scope = vm.createContext({window:{},Intl,URL,AbortController,setTimeout,clearTimeout,fetch,addEventListener(){},location:new URL('https://example.org/'),
    document:{currentScript:{dataset:{}},addEventListener(){}},localStorage:{getItem:k => storage.get(k),setItem:(k,v) => storage.set(k,v),removeItem(){}}});
  for (const f of ['artwork/catalog.js','data.js','library.js','patterns.js','ranking.js','han.js','store.js','mind.js','facts.js','music.js']) vm.runInContext(script(f),scope,{filename:f});
  return {...vm.runInContext('const T = id => Store.work(id).title, esc = s => String(s); ({Facts,Store,Find,WORKS})',scope),calls};
}
const film = (by,year) => ({id:'t1',title:'Solaris',by,year,kind:'Film',cat:'Screen',genre:[],tags:[],more:{}});

test('the maker decides which work it is, and an uncertain one gets no facts', async () => {
  const {Facts} = app();
  assert.equal((await Facts.fill(film('Andrei Tarkovsky','1972'))).wd,'Q1');
  assert.equal((await Facts.fill(film('Steven Soderbergh',''))).wd,'Q2');
  assert.equal(await Facts.fill(film('Someone Else','1972')),null);
  assert.equal(await Facts.fill(film('','')),null);
});
test('director and writer are told apart, sources are kept, and what was typed stays', async () => {
  const {Facts} = app(), w = {...film('Andrei Tarkovsky','1972'),more:{Writer:'Mine'}};
  Facts.learn(w,await Facts.fill(w));
  assert.equal(w.more.Director,'Andrei Tarkovsky');
  assert.equal(w.more.Writer,'Mine');
  assert.equal(w.src.Wikidata,'https://www.wikidata.org/wiki/Q1');
  assert.match(Facts.from(w),/Facts from .*Wikidata/);
});
test('an adaptation becomes a fact between two works that are known here', async () => {
  const {Facts,Store,Find} = app(), w = film('Andrei Tarkovsky','1972');
  Store.add(Store.work('nwbook'),[],{}); Facts.learn(w,await Facts.fill(w));
  const link = Find.links(w).find(l => l[0] === 'nwbook');
  assert.equal(link[2],'fact'); assert.match(link[1],/based on it/);
});
test('one person is one star: another spelling is asked about, a namesake is not', async () => {
  const {Facts} = app(), w = {id:'t2',title:'Wang Fei',by:'Singer',year:'',kind:'Person',cat:'People',genre:[],tags:[],more:{}}, f = await Facts.fill(w);
  assert.equal(f.wd,'Q7'); Facts.learn(w,f);
  assert.deepEqual({...Facts.twin(w,f.names)},{id:'faye',sure:false});
  assert.equal(Facts.twin({...w,title:'Nobody Here',aka:'',more:{}},[]),null);
});
test('an actor who is kept is linked to the film by its cast', () => {
  const {Find} = app(), w = {...film('X','1994'),more:{Cast:'Someone, Faye Wong'}};
  assert.deepEqual([...Find.links(w).find(l => l[0] === 'faye')],['faye','Faye Wong is in it','fact']);
});
test('a portrait belongs to the right person, or there is none', async () => {
  const {Facts} = app(), who = (title,by) => ({id:'t3',title,by,kind:'Person',cat:'People',more:{}});
  WORLD.Q7.claims.P18 = [{rank:'normal',mainsnak:{datavalue:{value:'Wang Fei.jpg'}}}];
  assert.equal(await Facts.portrait(who('Wang Fei','Singer')),'https://commons.wikimedia.org/wiki/Special:FilePath/Wang%20Fei.jpg?width=500');
  assert.equal(await Facts.portrait(who('Wang Fei','Novelist')),'');
});
test('a Chinese song is found under its singer’s other name and in either script, and its people keep one name', async () => {
  const {Facts} = app(), w = {id:'i1',title:'紅豆',by:'Faye Wong',year:'',kind:'Song',cat:'Music',genre:[],tags:[],more:{}};
  Facts.learn(w,await Facts.fill(w));
  assert.equal(w.year,'1998');
  assert.equal(w.more.Producer,'Faye Wong');
  assert.equal(w.more.Lyrics,'Lin Xi 林夕');
});
test('personal stars and things added by hand are never looked up', async () => {
  const {Facts,Store,calls} = app();
  assert.equal(await Facts.fill(Store.work('beijing')),null);
  assert.equal(await Facts.fill({...film('Andrei Tarkovsky','1972'),own:true}),null);
  assert.equal(calls.length,0);
});
test('editions come with a cover, a publisher, a year and a language', async () => {
  const {Facts} = app(), l = await Facts.editions({id:'bOL1W',title:'A book',by:'',kind:'Book'});
  assert.equal(l.length,1); assert.equal(l[0].label,'Vintage, 2000, English');
});

test('exploring reaches works that are not on the shelf, each with a reason that can be checked', async () => {
  const {Facts,Store,Find,WORKS} = app(), w = {...film('Andrei Tarkovsky','1972'),more:{Director:'Andrei Tarkovsky'}};
  Store.add(w,[],{});
  const got = await Facts.around('t1'), say = Object.fromEntries(Find.ways('t1').map(o => [o.id,o.say]));
  assert.deepEqual([...got].sort(),['dQ20','dQ22','dQ24']);
  assert.equal(say.dQ20,'Andrei Tarkovsky directed this one too.');
  assert.equal(say.dQ22,'It is based on Solaris.');
  assert.equal(say.dQ24,'Fridrikh Gorenshtein wrote the script for both.');
  assert.equal(WORKS.dQ20.out[1],'https://www.wikidata.org/wiki/Q20');
  assert.equal(WORKS.dQ20.year,'1979');
});
test('a found work can be kept, and is not offered again', async () => {
  const {Facts,Store,Find} = app(); Store.add(film('Andrei Tarkovsky','1972'),[],{}); await Facts.around('t1');
  Store.add(Store.work('dQ20'),[['t1','Andrei Tarkovsky directed both.','fact']],{});
  assert.equal(Store.has('dQ20'),true); assert.equal(Store.s.custom.dQ20.title,'Stalker');
  assert.equal(Find.ways('t1').some(o => o.id === 'dQ20'),false);
});
test('nothing is asked about a personal star or a star typed by hand', async () => {
  const {Facts,Store,calls} = app(); Store.add({...film('Me','1972'),id:'p1',kind:'',cat:'Personal Stars'},[],{}); Store.add({...film('Me','1972'),id:'h1',at:'hand'},[],{});
  assert.equal((await Facts.around('p1')).length + (await Facts.around('h1')).length,0); assert.equal(calls.length,0);
});

test('a song leads past its own singer to the people behind it', async () => {
  const {Facts,Store,Find} = app();
  WORLD.Q30 = entity('Q30','Anti','song by Star',{P175:[id('Q31')],P676:[id('Q31')],P162:[id('Q32')]}); WORLD.Q31 = entity('Q31','Star','singer'); WORLD.Q32 = entity('Q32','Knob','record producer');
  WORLD.Q33 = entity('Q33','Elsewhere','song by Other',{P175:[id('Q34')],P162:[id('Q32')]}); WORLD.Q34 = entity('Q34','Other','singer');
  ROWS.push(['Q33','P162','Q32'],['Q30','P162','Q32']);
  Store.add({id:'t9',title:'Anti',by:'Star',year:'',kind:'Song',cat:'Music',genre:[],tags:[],more:{Lyrics:'Star',Producer:'Knob'},src:{}},[],{});
  const got = await Facts.around('t9'); assert.deepEqual([...got],['dQ33']);
  assert.equal(Find.ways('t9').find(o => o.id === 'dQ33').say,'Knob produced this one too.');
});
