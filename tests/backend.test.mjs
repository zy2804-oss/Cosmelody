import test from 'node:test';
import assert from 'node:assert/strict';
import api,{Quota} from '../backend/worker.js';
import {allow} from '../backend/quota.js';
import {validate} from '../backend/validation.js';
import {shelf} from '../backend/shelf.js';

const local = 'http://127.0.0.1:8090';
const env = {LOCAL_DEV:'1',OPENAI_API_KEY:'test-only'};
const song = {title:'Song A',by:'One',kind:'Song',year:'1990'};
const film = {title:'Chungking Express',by:'Wong Kar-wai',kind:'Film',year:'1994'};
const creator = {title:'One',by:'Singer',kind:'Person',year:''};
const kinds = ['theme','sound','texture','storytelling','language','perspective','mood','setting'];
const ideas = kinds.map((relationshipType,i) => ({relationshipType,classification:'interpretive',
  explanation:'How does the ' + relationshipType + ' feel in each work?',confidence:0.63}));
const pair = {a:song,b:film};
function request(path,body,headers={},method='POST',signal) {
  return new Request(local+'/api/'+path,{method,headers:{origin:local,'content-type':'application/json',...headers},
    body:method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,signal});
}
const invoke = (path,body,config=env,headers={},method='POST',signal) =>
  api.fetch(request(path,body,headers,method,signal),config);
const reply = items => Response.json({status:'completed',output:[
  {type:'reasoning',summary:[]},
  {type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify({items})}]}
]});
test('rejects arbitrary fields, private notes, invalid types, duplicates and oversized or invalid request bodies', async t => {
  t.mock.method(globalThis,'fetch',() => {throw Error('external calls forbidden')});
  for (const candidate of [{...pair,note:'private'}, {...pair,a:{...song,photo:'private'}}, {a:song,b:song},
    {a:{...song,kind:'Theme'},b:film},{a:{...song,kind:'constructor'},b:film},{a:{...song,year:1990},b:film},
    {a:{...song,by:'data:image/jpeg'},b:film}, 'bad-json']) {
    assert.equal((await invoke('connections',candidate)).status,400);
  }
  assert.equal((await invoke('explore','x'.repeat(4200))).status,413);
  assert.equal((await invoke('explore',{star:song},env,{'content-type':'text/plain'})).status,415);
  assert.equal((await invoke('unknown',pair)).status,404);
  assert.equal((await invoke('connections',pair,env,{},'GET')).status,405);
  assert.equal((await invoke('connections',pair,{LOCAL_DEV:'1'})).status,503);
  assert.equal(globalThis.fetch.mock.callCount(),0);
  assert.equal(validate({star:{...song,title:'x'.repeat(161)}},true),null);
});

test('requires explicit origins and a distributed quota outside local preview', async () => {
  const prod={OPENAI_API_KEY:'test-only',ALLOWED_ORIGINS:'https://app.example.org'};
  assert.equal((await invoke('explore',{star:film},prod)).status,403);
  const headers={origin:'https://app.example.org'};
  const preflight=await invoke('explore',null,prod,headers,'OPTIONS');
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),headers.origin);
  assert.equal((await invoke('explore',{star:film},prod,headers)).status,503);
  assert.equal((await invoke('explore',{star:film},prod,{origin:headers.origin+'.evil'})).status,403);
});

test('Explore uses only the configured OpenAI key and public shelf and caches within that identity',async t=>{
  const keys=[];
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(options.redirect,'manual');
    keys.push(options.headers.authorization);
    const json=JSON.parse(options.body);
    assert.deepEqual(JSON.parse(json.input),[song]);
    assert.ok(shelf.length && json.instructions.includes(JSON.stringify(shelf)));
    assert.equal(json.text.format.type,'json_schema');
    assert.equal(json.text.format.strict,true);
    assert.equal(json.text.format.name,'explore');
    assert.equal(json.store,false);
    assert.equal(json.model,'gpt-5.4-nano');
    assert.ok(!options.body.includes(env.OPENAI_API_KEY));
    const candidate={...ideas[0],title:film.title,kind:'Film',by:film.by};
    return reply([candidate,{...candidate,...ideas[1]},{...candidate,...ideas[2],title:song.title,kind:'Song'},
      {...candidate,...ideas[3],title:'Invalid',year:'2020'},{...candidate,...ideas[4],title:'Unsupported',evidence:[]},
      {...candidate,...ideas[5],title:'Off the catalogue',by:'Invented'}]);
  });
  for (const config of [env,env,{...env,OPENAI_API_KEY:'other-test-key'}]) {
    const response=await invoke('explore',{star:song},config);
    assert.equal(response.status,200);
    const {items}=await response.json();
    assert.deepEqual(items,[{...ideas[0],title:film.title,kind:'Film',by:film.by,year:'',category:'Screen',
      verified:false,evidence:[]}]);
  }
  assert.deepEqual(keys,['Bearer '+env.OPENAI_API_KEY,'Bearer other-test-key']);
});

test('Connect returns exactly three distinct suggestions without factual assertions',async t=>{
  const three=ideas.slice(0,3);
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    const json=JSON.parse(options.body);
    assert.deepEqual(JSON.parse(json.input),[song,creator]);
    assert.equal(json.store,false);
    assert.equal(json.model,'custom-model');
    assert.equal(json.text.format.name,'connections');
    assert.ok(!json.instructions.includes(JSON.stringify(shelf)));
    return reply(three);
  });
  const response=await invoke('connections',{a:song,b:creator},{...env,OPENAI_MODEL:'custom-model'});
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).items,three.map(item=>({...item,verified:false,evidence:[]})));
  assert.equal(globalThis.fetch.mock.callCount(),1);
});

test('model assertions, duplicates, invalid scores and upstream errors fail closed without leaking content', async t => {
  const three=ideas.slice(0,3);
  let upstream;
  t.mock.method(globalThis,'fetch',async () => upstream);
  for (const response of [reply([{...three[0],verified:true},...three.slice(1)]),
    reply([{...three[0],classification:'fact'},...three.slice(1)]),
    reply([{...three[0],confidence:2},...three.slice(1)]),
    reply([three[0],three[0],three[2]]),new Response('private note or secret',{status:500}),
    Response.redirect('https://example.org/unexpected',307),
    Response.json({status:'incomplete',output:[]}),
    Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'refusal'}]}]})]) {
    upstream=response;
    const r=await invoke('connections',pair,env,{'cf-connecting-ip':'192.0.2.25'});
    assert.equal(r.status,502);
    assert.deepEqual(await r.json(),{error:'upstream'});
  }
});

test('quota holds across requests and supports a zero monthly cap', async () => {
  const store=new Map();
  const ctx={blockConcurrencyWhile:task=>task(),storage:{
    get:async k=>structuredClone(store.get(k)),put:async (k,v)=>store.set(k,structuredClone(v))}};
  const config={MONTHLY_REQUEST_LIMIT:'1'};
  const obj=new Quota(ctx,config);
  config.QUOTA={idFromName:x=>x,get:()=>({fetch:url=>obj.fetch(new Request(url))})};
  assert.equal(await allow(config,'model'),true);
  assert.equal(await allow(config,'model'),false);
  for (let n=0;n<8;n++) assert.equal(await allow(config,'a'.repeat(64)),true);
  assert.equal(await allow(config,'a'.repeat(64)),false);
  assert.equal((await invoke('connections',pair,{...env,MONTHLY_REQUEST_LIMIT:'0'})).status,429);
});

test('no configured server key means no outgoing request, even when a client supplies one',async t=>{
  t.mock.method(globalThis,'fetch',()=>{ throw Error('external call forbidden'); });
  for (const [path,payload] of [['explore',{star:song}],['connections',pair]]) {
    const result=await invoke(path,payload,{LOCAL_DEV:'1',OPENAI_API_KEY:'  '},
      {Authorization:'Bearer ignored','x-api-key':'ignored'});
    assert.equal(result.status,503);
    assert.deepEqual(await result.json(),{error:'unavailable'});
  }
  assert.equal(globalThis.fetch.mock.callCount(),0);
});

test('aborted requests do not reach a provider',async t=>{
  t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected query')});
  const ctl=new AbortController(); ctl.abort();
  const response=await invoke('connections',pair,env,{},'POST',ctl.signal);
  assert.equal(response.status,499);
  assert.equal(globalThis.fetch.mock.callCount(),0);
});
