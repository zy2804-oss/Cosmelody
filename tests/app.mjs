/* The app without a page: the files in the order index.html loads them, for tests that need everything up to the DJ. */
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
export function load(saved,{root = new URL('../',import.meta.url),fetch = async () => { throw Error('offline'); }} = {}) {
  const read = f => readFileSync(new URL(f,root),'utf8'), storage = new Map(Object.entries(saved || {}));
  const scope = vm.createContext({window:{},Intl,URL,AbortController,setTimeout,clearTimeout,fetch,addEventListener(){},location:new URL('https://example.org/'),
    document:{currentScript:{dataset:{}},addEventListener(){}},localStorage:{getItem:k => storage.get(k) ?? null,setItem:(k,v) => storage.set(k,v),removeItem:k => storage.delete(k)}});
  const files = [...read('index.html').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]), stop = files.indexOf('sky.js');
  for (const f of files.slice(0,stop)) vm.runInContext(read(f),scope,{filename:f});
  vm.runInContext('const T = id => Store.work(id).title, esc = s => String(s);',scope); const page = read('script.js'), dj = page.slice(page.indexOf('const HEAR = {'),page.indexOf('PAGES.dj = {')); vm.runInContext(dj,scope,{filename:'script.js (DJ)'});
  const app = vm.runInContext('({Store,WORKS,SEED,Mind,Find,Patterns,Ranking,Discovery,DJ,Signals:typeof Signals === "undefined" ? null : Signals,Lyrics:typeof Lyrics === "undefined" ? null : Lyrics,Clues})',scope); return {...app,storage,run:code => vm.runInContext(code,scope)};
}
