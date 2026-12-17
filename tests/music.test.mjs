import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const script = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const track = (trackId,trackName,artistName,collectionName,collectionId,date,artistId,shop) => ({wrapperType:'track',kind:'song',trackId,trackName,artistName,artistId,collectionName,collectionId,releaseDate:date+'T00:00:00Z',primaryGenreName:'華語流行樂',artworkUrl100:`https://art/${collectionId}/100x100bb.jpg`,trackViewUrl:`https://music.apple.com/${shop}/album/${trackId}`,shop});
/* the two shops as they really answer: the same singer under two names, and fewer songs in one of them */
const TRACKS = [
  track(1,'Kepler','Yanzi Sun','Kepler',20,'2014-02-27',7,'us'),
  track(2,'遇見','孫燕姿','Your Song (2006 新歌+精選)',21,'2003-08-22',7,'tw'), track(3,'遇見','孫燕姿','這一刻',22,'2003-08-22',7,'tw'), track(4,'遇見 (Live)','孫燕姿','Live',23,'2001-01-01',7,'tw'),
  track(5,'遇見','別人','翻唱集',24,'2010-01-01',8,'tw'), track(6,'晴天','周杰倫','葉惠美',25,'2003-07-31',9,'tw'), track(7,'雨天','周杰倫','別的',26,'2004-07-31',9,'tw'),
  track(8,'Pink Moon','AURORA & Nick Drake','A tribute',27,'2023-01-01',11,'us'), track(10,'Nights (Mixed)','Frank Ocean','A DJ Mix',30,'2021-01-01',13,'us'), track(11,'Nights','Frank Ocean','Blonde',29,'2016-08-20',13,'us'),
  track(9,'Pink Moon','Nick Drake','Pink Moon',28,'1972-02-25',12,'us')
];
const ALBUMS = [[21,'2006-09-21'],[22,'2003-08-19']].map(([collectionId,d]) => ({wrapperType:'collection',collectionId,artistName:'孫燕姿',releaseDate:d}));
function app(status = 200) {
  const calls = [];
  const fetch = async url => {
    const u = new URL(url), a = u.searchParams; calls.push(url); if (a.get('action') === 'wbsearchentities') return Response.json({search:[{id:'Q1'}]});
    if (a.get('action') === 'wbgetentities') return Response.json({entities:{Q1:{id:'Q1',labels:{en:{value:'Stefanie Sun'}},descriptions:{en:{value:'Singaporean singer'}},aliases:{},sitelinks:{},claims:{P1902:[{rank:'normal',mainsnak:{datavalue:{value:'SP7'}}}]}}}});
    if (u.hostname === 'open.spotify.com') return Response.json({title:'Stefanie Sun',thumbnail_url:'https://image-cdn.spotifycdn.com/image/x'});
    if (u.hostname !== 'itunes.apple.com') return new Response('no',{status:404});
    if (status !== 200) return new Response('slow down',{status});
    const shop = a.get('country').toLowerCase();
    if (u.pathname === '/lookup') return Response.json({results:a.get('entity') ? TRACKS.filter(t => String(t.artistId) === a.get('id') && t.shop === shop) : ALBUMS});
    if (a.get('entity') === 'musicArtist') return Response.json({results:/frank ocean/i.test(a.get('term')) ? [{artistId:13,artistName:'Frank Ocean'}] : /stefanie|孙燕姿|孫燕姿/i.test(a.get('term')) ? [{artistId:7,artistName:'孫燕姿',artistLinkUrl:'https://music.apple.com/tw/artist/7'}] : []});
    return Response.json({results:TRACKS.filter(t => t.shop === shop && t.artistId !== 13)});
  };
  const scope = vm.createContext({window:{},Intl,URL,AbortController,setTimeout,clearTimeout,fetch,addEventListener(){},location:new URL('https://example.org/'),
    document:{currentScript:{dataset:{}},addEventListener(){}},localStorage:{getItem:() => null,setItem(){},removeItem(){}}});
  for (const f of ['artwork/catalog.js','data.js','library.js','patterns.js','ranking.js','han.js','store.js','mind.js','facts.js','music.js']) vm.runInContext(script(f),scope,{filename:f});
  return {...vm.runInContext('const T = id => Store.work(id).title, esc = s => String(s); ({Music,Mind,Pics,Store,WORKS})',scope),calls};
}
const song = (title,by,more = {}) => ({id:'t',title,by,year:'',kind:'Song',cat:'Music',genre:[],tags:[],more:{},...more});

test('a Chinese song is looked for in the shop that has it, and gets the cover of the album it came out on', async () => {
  const {Music} = app(), m = await Music.match(song('遇見','Stefanie Sun'));
  assert.equal(m.album,'這一刻'); assert.equal(m.img,'https://art/22/600x600bb.jpg'); assert.equal(m.year,'2003'); assert.equal(m.genre,'Mandopop');
});
test('simplified and traditional are one title, but two titles of one length are not', async () => {
  const {Music,Mind} = app();
  assert.equal((await Music.match(song('遇见','孙燕姿'))).album,'這一刻');
  assert.equal((await Music.match(song('晴天','Jay Chou'))).album,'葉惠美');
  assert.equal(Mind.norm('隱形人'),Mind.norm('隐形人')); assert.notEqual(Mind.norm('晴天'),Mind.norm('雨天'));
});
test('another singer, or a later tribute, never lends its cover', async () => {
  const {Music} = app();
  assert.equal(await Music.match(song('遇見','Someone Else')),null);
  assert.equal((await Music.match(song('Pink Moon','Nick Drake',{year:'1972'}))).year,'1972');
});
test('searching a singer shows songs under the name this app uses', async () => {
  const {Music} = app(), l = await Music.songs('孙燕姿'), me = l.find(x => x.title === '遇見' && x.by === 'Stefanie Sun');
  assert.ok(me.img); assert.equal(me.out[0],'Apple Music'); assert.equal(l.some(x => /live/i.test(x.title)),false);
  assert.equal((await Music.artists('孙燕姿'))[0].title,'Stefanie Sun');
});
test('a song from the shelf keeps its cover and link after it is added', async () => {
  const {Pics,Store,WORKS} = app(), w = Object.values(WORKS).find(x => x.title === '遇見');
  assert.equal(await Pics.find(w),true); Store.add(w,[],{});
  assert.equal(Store.s.imgs[w.id],'https://art/22/600x600bb.jpg'); assert.match(Store.s.listen[w.id]['Apple Music'],/^https:\/\/music\.apple\.com/);
});
test('when Apple Music asks for a pause it gets one', async () => {
  const {Music,calls} = app(403); await assert.rejects(Music.match(song('遇見','Stefanie Sun'))); await assert.rejects(Music.songs('anything')); assert.equal(calls.length,1);
});
test('every song can be heard on both services, and one typed by hand is not searched for', () => {
  const {Music} = app(), l = Music.links(song('遇見','Stefanie Sun')).map(x => x[0]);
  assert.deepEqual([...l],['Apple Music','Spotify']); assert.equal(Music.links(song('Mine','Me',{at:'hand'})).length,0);
});
test('a song the search leaves out is found on the page of its singer', async () => {
  const {Music} = app(); assert.equal((await Music.match(song('Nights','Frank Ocean'))).album,'Blonde');
});
test('a singer found on Wikipedia is shown as on Spotify, and a photo of the user is left alone', async () => {
  const {Pics,WORKS,Store} = app(), w = Object.values(WORKS).find(x => x.title === 'Stefanie Sun'); w.img = 'https://thumb.wikimedia.org/a.jpg';
  assert.equal(await Pics.find(w),true); assert.match(w.img,/spotifycdn/); assert.match(Store.s.listen[w.id].Spotify,/SP7$/);
  assert.equal(Pics.wants({...w,listen:undefined,img:'data:image/jpeg;base64,AA'}),false);
});
