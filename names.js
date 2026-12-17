/* What things are called on the page. One idea has one name, everywhere.
   Only the words that are read are decided here. What is saved, sent, searched for or compared keeps the value it always had
   (a TV series is still stored as 'Series' in 'Screen'), so nothing kept by an earlier version has to change.

   Films & TV   the category
   Film         one film
   TV Series    one series, of any length and from any country
   Drama        a genre, of a film or of a series. Never a kind of work */
const Names = (() => {
  const CAT = {Screen:'Films & TV'};
  const KIND = {Series:'TV Series','Personal star':'Personal Star'};
  const FIELD = {Lyrics:'Lyricist',Music:'Composer',Score:'Composer','Songs in it':'Music in it','Song featured':'Music in it'};
  const GENRE = {'film music':'Film score','film score':'Film score',soundtrack:'Film score','original score':'Film score','k-pop':'K-pop','j-pop':'J-pop','hip-hop':'Hip-hop'};
  /* the job someone did is called the same in the details, in Explore and on a link */
  const TIE = {'The lyricist':'Lyricist','The composer':'Composer','The producer':'Producer','The director':'Director','The screenwriter':'Screenwriter','The arranger':'Arranger','The translator':'Translator','The writer':'Author','The person':'','The same writer':'Same Author','From the same album':'Same Album'};
  const of = (map,v) => Object.hasOwn(map,v) ? map[v] : v;
  const cat = c => of(CAT,c), kind = k => of(KIND,k), field = f => of(FIELD,f), tie = t => of(TIE,t);
  /* two stored details can share a name. The empty one is then not asked for a second time */
  const once = list => list.filter(([k,v],i) => v || !list.some(([o,x],j) => j !== i && field(o) === field(k) && (x || j < i)));
  const genre = g => of(GENRE,String(g).toLowerCase()) === String(g).toLowerCase() ? g : of(GENRE,String(g).toLowerCase());
  const genres = l => [...new Set((l || []).map(genre))];
  /* inside a sentence: a film, two films, a TV series, two TV series, three people */
  const many = {Person:'people',Series:'TV series'}, one = {Series:'TV series'};
  const count = (k,n,word) => n > 1 ? word(n) + ' ' + (many[k] || kind(k).toLowerCase() + 's') : (/^[aeiou]/i.test(k) ? 'an ' : 'a ') + (one[k] || kind(k).toLowerCase());
  return {cat,kind,field,tie,genre,genres,count,once};
})();
