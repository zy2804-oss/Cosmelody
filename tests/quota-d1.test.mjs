import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {allow} from '../backend/quota.js';

function database(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../drizzle/0000_limits.sql',import.meta.url),'utf8'));
  let date = new Date('2026-01-31T23:59:00Z');
  // Intercept the SQLite clock, keeping the production statements unchanged.
  db.function('strftime',(fmt,now) => {
    assert.equal(now,'now');
    return fmt === '%Y%m' ? date.toISOString().slice(0,7).replace('-','') : String(+date/1000);
  });
  const DB = {prepare(sql) {
    const stmt = db.prepare(sql);
    return {bind(...values) {
      const params = Object.fromEntries(values.map((v,i)=>['?'+(i+1),v]));
      return {async run() {return {success:true,results:stmt.all(params)};}};
    }};
  }};
  return {DB,db,setDate:value=>{date = new Date(value);}};
}
const bucket = i => i.toString(16).padStart(64,'0');

test('D1 enforces one shared monthly cap and safely handles rollover and late calls',async t=>{
  const {DB,db,setDate}=database(t);
  const env = {DB, MONTHLY_REQUEST_LIMIT:'3'};
  for (const v of [0,'not-a-number',-1,0.5]) assert.equal(await allow({DB,MONTHLY_REQUEST_LIMIT:v},'model'),false);
  const burst=await Promise.all(Array.from({length:20},()=>allow({...env},'model')));
  assert.equal(burst.filter(Boolean).length,3);
  assert.equal(await allow({...env,MONTHLY_REQUEST_LIMIT:'2'},'model'),false);
  setDate('2026-02-01T00:00:00Z');
  assert.equal(await allow(env,'model'),true);
  setDate('2026-01-31T23:59:00Z');
  assert.equal(await allow(env,'model'),false);
  assert.equal(db.prepare('SELECT calls FROM api_limits').get().calls,1);
});

test('D1 combines per-client and site limits in one atomic statement with bounded storage',async t=>{
  const {DB,db,setDate}=database(t);
  const burst=await Promise.all(Array.from({length:14},()=>allow({DB},bucket(1))));
  assert.equal(burst.filter(Boolean).length,8);
  for (let i=2;i<=83;i++) assert.equal(await allow({DB},bucket(i)),true);
  assert.equal(await allow({DB},bucket(84)),false);
  assert.equal(await allow({DB},'192.0.2.101'),false);
  assert.equal(await allow({DB},'private words'),false);
  assert.equal(await allow({DB},'model'),true);
  setDate('2026-02-01T00:00:00Z');
  assert.equal(await allow({DB},bucket(84)),true);
  const rows=db.prepare('SELECT * FROM api_limits').all();
  assert.equal(rows.length,2);
  const clients = JSON.parse(rows.find(r=>r.scope==='traffic').clients);
  assert.deepEqual(clients,{[bucket(84)]:1});
});

test('D1 rejects failed or malformed writes without falling back to an in-memory quota',async()=>{
  for (const result of [undefined,{success:false,results:[{calls:1}]},{success:true,results:[]}]) {
    const DB={prepare(){return {bind(){return {run:async()=>result};}};}};
    assert.equal(await allow({DB,LOCAL_DEV:'1'},'model'),false);
  }
  const DB={prepare(){throw Error('Unavailable');}};
  assert.equal(await allow({DB,LOCAL_DEV:'1'},bucket(1)),false);
});
