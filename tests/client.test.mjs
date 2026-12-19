import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {shelf} from '../backend/shelf.js';
import {readFileSync} from 'node:fs';

const script = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
function app(fetch,initial,location = new URL('http://127.0.0.1:8793/')) {
  const storage = new Map();
  if (initial) storage.set('my-universe-demo-1',JSON.stringify(initial));
  const scope = vm.createContext({
    window:{}, Intl, URL, AbortController, setTimeout, clearTimeout, fetch, addEventListener(){},
    document:{currentScript:{dataset:{apiOrigin:script('index.html').match(/data-api-origin="([^"]+)"/)[1]}},addEventListener(){}},
    location,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
  });
  for (const file of ['artwork/catalog.js','data.js','library.js','lyrics.js','patterns.js','ranking.js','han.js','store.js','mind.js','signals.js','facts.js','music.js','api-client.js']) {
    vm.runInContext(script(file),scope,{filename:file});
  }
  return vm.runInContext('const T = id => Store.work(id).title; ({Discovery,Store,Patterns,WORKS})',scope);
}
const idea = {
  title:'My Neighbor Totoro',kind:'Film',category:'Screen',by:'Hayao Miyazaki',year:'',
  classification:'interpretive',explanation:'How does the pacing change?',confidence:.7,
  relationshipType:'contrast',verified:false,evidence:[]
};
test('only this GitHub Pages project uses the production API, and loopback stays local', async () => {
  const urls = [];
  for (const address of ['https://zy2804-oss.github.io/Cosmelody/#explore-anti',
    'https://zy2804-oss.github.io/Other/', 'https://example.org/My-Universe/',
    'file:///My-Universe/index.html', 'http://localhost:8793/']) {
    const {Discovery} = app(async url => {
      urls.push(url);
      return Response.json({items:[idea]});
    },undefined,new URL(address));
    await Discovery.explore('anti');
  }
  assert.deepEqual(urls, ['https://my-universe-api-zy2804.kx2230.chatgpt.site/api/explore','http://localhost:8793/api/explore']);
  const old = [];
  const {Discovery:before} = app(async url => { old.push(url); return Response.json({items:[idea]}); },undefined,new URL('https://zy2804-oss.github.io/My-Universe/'));
  await before.explore('anti');
  assert.deepEqual(old, ['https://my-universe-api-zy2804.kx2230.chatgpt.site/api/explore']);
});
test('only the four public fields leave the browser, never custom edits or private stars', async () => {
  const calls = [];
  const {Discovery:d,Store:s} = app(async (url,opts)=>{
    calls.push([url,JSON.parse(opts.body)]);
    return Response.json({items:[idea]});
  });
  Object.assign(s.s.stars.anti,{note:'private',photo:'data:secret',cr:{Producer:'private'}});
  s.s.links.push(['anti','after','mine','private']);
  await d.explore('anti');
  await d.connections('anti','after');
  await d.explore('anti');
  await d.explore('beijing');
  await d.connections('happy','anti');
  s.s.custom.mine = {id:'mine',title:'private',kind:'Person',cat:'People',at:'hand'};
  await d.explore('mine');
  s.work('anti').title = 'private';
  await d.explore('anti');
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0][1],{star:{title:'Anti-Hero',kind:'Song',by:'Taylor Swift',year:'2022'}});
  assert.deepEqual(Object.keys(calls[1][1]),['a','b']);
  assert.ok(!JSON.stringify(calls).includes('private'));
});
test('unverified facts, invalid URLs, unknown categories and bad responses fail closed', async () => {
  const fake = {...idea,classification:'fact',verified:true,evidence:[{url:'https://malicious.example',label:'Title'}]};
  for (const fn of [
    async()=>Response.json({items:[fake,{...idea,category:'Music'},{...idea,confidence:2}]}),
    async()=>Response.json({items:'wrong shape'}),
    async()=>new Response('error',{status:503}), async()=>{throw Error('offline');}
  ]) {
    const {Discovery:d}=app(fn);
    assert.equal((await d.explore('anti')).length,0);
    assert.equal((await d.connections('anti','after')).length,0);
    assert.ok(d.order('anti').length >= 3);
  }
});
test('remote works deduplicate, survive Later/reload, and never add links on suggestion',async()=>{
  const {Discovery:d,Store:s} = app(async()=>Response.json({items:[idea,idea]}));
  const before=JSON.stringify(s.s);
  const rows=d.candidates('anti',await d.explore('anti'));
  assert.equal(rows.length,1);
  assert.equal(JSON.stringify(s.s),before);
  const id=rows[0].id;
  assert.ok(d.order('anti',rows).some(w=>w.id===id));
  s.hold(id);
  s.s.later.push({id,from:'anti'});
  const again=app(null,s.s);
  assert.equal(again.Store.work(id).title,idea.title);
  assert.equal(again.Discovery.candidates('anti',[idea]).length,0);
  assert.equal(again.Discovery.candidates('anti',[{...idea,title:'Anti-Hero',kind:'Song',by:'Taylor Swift',cat:'Music'}]).length,0);
  assert.deepEqual(JSON.parse(JSON.stringify(again.Store.s)),JSON.parse(JSON.stringify(s.s)));
});
test('unknown titles and unsourced model credits never enter the local library',()=>{
  const {Discovery:d,WORKS} = app(null);
  const before=JSON.stringify(WORKS);
  assert.equal(d.candidates('anti',[{...idea,by:'Another director'},{...idea,title:'Unknown work'}]).length,0);
  assert.equal(JSON.stringify(WORKS),before);
  const rows = Object.values(WORKS).filter(w=>['Song','Album','Film','Series','Book','Game','Person'].includes(w.kind))
    .map(w=>[w.title,w.by,w.kind]);
  assert.deepEqual(JSON.parse(JSON.stringify(rows)),shelf);
});
test('Connect deduplicates both explanations and perspectives',()=>{
  const {Discovery:d}=app(null);
  const choices=d.selectThree([idea,{...idea,relationshipType:'same words'},
    {...idea,explanation:'New words, same perspective'},
    {...idea,explanation:'A second thought',relationshipType:'sound'},
    {...idea,explanation:'A third thought',relationshipType:'memory'}]);
  assert.equal(choices.length,3);
  assert.equal(choices[2].relationshipType,'memory');
});
test('a personal star never leaves the browser, whether it came with the demo or was made by hand', async () => {
  const calls = [];
  const {Discovery:d,Store:s} = app(async (url,opts) => { calls.push(opts.body); return Response.json({items:[idea]}); });
  s.add({id:'own1',title:'My grandmother',by:'',year:'',kind:'Personal star',cat:'Personal Stars',genre:[],tags:[],more:{},at:'hand'},[],{});
  for (const id of ['beijing','happy','dalian','own1']) {
    assert.equal(d.ref(s.work(id)),null);
    await d.explore(id);
    await d.connections(id,'anti');
  }
  assert.equal(calls.length,0);
});
test('stars saved as Themes open as Personal Stars, and none is lost', () => {
  const was = JSON.parse(JSON.stringify(app(null).Store.s));
  was.custom.old1 = {id:'old1',title:'Old feeling',by:'A feeling I named',year:'',kind:'Theme',cat:'Themes',genre:['A feeling'],tags:[],more:{}};
  was.stars.old1 = {...was.stars.happy,note:'kept'};
  const count = Object.keys(was.stars).length, {Store:s} = app(null,was);
  assert.equal(s.work('old1').cat,'Personal Stars');
  assert.equal(s.work('old1').kind,'Personal star');
  assert.equal(s.work('old1').by,'');
  assert.equal(s.work('old1').genre.length,0);
  assert.equal(s.s.stars.old1.note,'kept');
  assert.equal(s.ids().length,count);
});
