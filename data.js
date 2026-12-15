/* my universe: the works, how they relate, and the stars the demo opens with.
   Everything a visitor changes lives in their own browser, not here. */
const ART = id => ARTWORK[id] ? 'artwork/' + ARTWORK[id][0] : '';

/* id: title, by, year, kind, category, genre, feelings, details, outside link, one line */
const WORKS = {
  dream:['Dream Lover','Faye Wong','1994','Song','Music',['Cantopop','Alternative rock'],'dreamy walking city happy',{Lyrics:'周禮茂',Music:'Dolores O’Riordan, Noel Hogan',Album:'Random Thoughts 胡思亂想',Label:'Cinepoly'},['Spotify','https://open.spotify.com/track/0T15exEGIIFqUaqr0LQCca'],'A Cantonese cover of Dreams by The Cranberries. It plays in Chungking Express.'],
  faye:['Faye Wong','Singer and actor','','Person','People',['Cantopop','Mandopop'],'dreamy city',{'Also known as':'王菲, Shirley Wong',Born:'1969, Beijing','Known for':'Singing, acting'},['Spotify','https://open.spotify.com/artist/3df3XLKuqTQ6iOSmi0K3Wp'],'A person’s page gathers what I already keep of theirs.'],
  chung:['Chungking Express','Wong Kar-wai','1994','Film','Screen',['Romance','Drama'],'city dreamy nostalgic',{'Director, writer':'Wong Kar-wai',Cast:'Brigitte Lin, Takeshi Kaneshiro, Tony Leung, Faye Wong',Camera:'Christopher Doyle, Andrew Lau',Score:'Frankie Chan, Roel A. García','Songs in it':'California Dreamin’, Dream Lover',Studio:'Jet Tone','Made in':'Hong Kong'},['Criterion','https://www.criterion.com/films/226-chungking-express'],'Two stories of passing strangers in Hong Kong.'],
  nine:['Another 9 Days','Vegyn, Ethan P. Flynn','','Song','Music',['Electronic'],'dreamy rain energetic',{Album:'The Road To Hell Is Paved With Good Intentions'},['Spotify','https://open.spotify.com/album/6geXPbIGVA3lSoA9CrQGhR'],''],
  happy:['Happy Melancholy','A feeling I named','','Personal star','Personal Stars',['A feeling'],'dreamy nostalgic',{},null,'My phrase for music that holds brightness and melancholy together.'],
  grrl:['GRRL’S GRRL','SAILORR','','Song','Music',['R&B'],'happy dreamy',{Album:'From Florida’s Finest'},['Apple Music','https://music.apple.com/us/song/1889635442'],''],
  smoke:['又見炊煙','Faye Wong','1995','Song','Music',['Mandopop'],'nostalgic calm',{Album:'菲靡靡之音'},['Spotify','https://open.spotify.com/album/57NgpkHRpu570AWChaGXZF'],''],
  beijing:['Beijing','A place I walked through','','Personal star','Personal Stars',['A place'],'city',{When:'Late autumn'},null,'Only my own words here. Nothing is looked up.'],
  dalian:['Dalian','A place I was happy in','','Personal star','Personal Stars',['A place'],'city happy',{},null,'Only my own words here. Nothing is looked up.'],
  cactus:['CACTUS','LÜCY','','Song','Music',[],'happy nostalgic',{Album:'LÜCY'},['Spotify','https://open.spotify.com/album/1Eq1IRbDhCLWfjbp0pNQ1p'],''],
  under:['Under Pressure','Queen and David Bowie','1981','Song','Music',['Rock'],'cinematic nostalgic',{Album:'Hot Space'},['Spotify','https://open.spotify.com/track/11IzgLRXV7Cgek3tEgGgjw'],'It plays in the last dance of Aftersun.'],
  after:['Aftersun','Charlotte Wells','2022','Film','Screen',['Drama'],'cinematic nostalgic',{'Director, writer':'Charlotte Wells',Cast:'Paul Mescal, Frankie Corio','Songs in it':'Under Pressure'},['A24','https://a24films.com/films/aftersun'],'A daughter looks back at a holiday with her father.'],
  a24:['A24 Music','A24','','Label','Screen',['Film music'],'cinematic',{'Made by':'A24'},['A24 Music','https://music.a24films.com/'],'A label for film music, and a way to find more of it.'],
  june:['六月茉莉','Traditional Taiwanese folk song','','Song','Music',['Folk'],'nostalgic calm',{},null,'A traditional song with many recordings.'],
  crystal:['Crystal Boys','Pai Hsien-yung','1983','Book','Books',['Novel'],'nostalgic',{'Original title':'孽子',Language:'Chinese',Translator:'Howard Goldblatt','Music in it':'六月茉莉'},['Open Library','https://openlibrary.org/search?q=Crystal+Boys+Pai+Hsien-yung'],''],

  dreams:['Dreams','The Cranberries','1992','Song','Music',['Alternative rock','Dream pop'],'dreamy happy energetic walking',{Lyrics:'Dolores O’Riordan',Music:'Noel Hogan, Dolores O’Riordan',Producer:'Stephen Street',Album:'Everybody Else Is Doing It, So Why Can’t We?',Label:'Island'},['Spotify','https://open.spotify.com/track/2tosLyJ1ESL7Y79tOJIw8o'],''],
  calif:['California Dreamin’','The Mamas & the Papas','1965','Song','Music',['Folk rock'],'nostalgic city walking',{Lyrics:'John Phillips, Michelle Phillips',Music:'John Phillips, Michelle Phillips',Producer:'Lou Adler',Label:'Dunhill'},null,'It keeps playing in Chungking Express.'],
  nwsong:['Norwegian Wood','The Beatles','1965','Song','Music',['Folk rock'],'calm nostalgic',{Lyrics:'John Lennon, Paul McCartney',Music:'John Lennon, Paul McCartney',Producer:'George Martin',Album:'Rubber Soul',Label:'Parlophone'},null,''],
  nwbook:['Norwegian Wood','Haruki Murakami','1987','Book','Books',['Novel'],'nostalgic lonely',{'Original title':'ノルウェイの森',Language:'Japanese',Publisher:'Kodansha','Music in it':'Norwegian Wood, The Beatles'},null,'A novel of memory, love and loss.'],
  murakami:['Haruki Murakami','Novelist','','Person','People',['Fiction'],'nostalgic lonely',{'Known for':'Novels, short stories'},null,''],
  mood:['In the Mood for Love','Wong Kar-wai','2000','Film','Screen',['Drama','Romance'],'romantic cinematic rain',{'Director, writer':'Wong Kar-wai',Cast:'Maggie Cheung, Tony Leung','Songs in it':'Yumeji’s Theme','Made in':'Hong Kong'},null,'An intimate study of longing and restraint.'],
  wong:['Wong Kar-wai','Film director','','Person','People',['Film'],'city cinematic romantic',{'Known for':'Directing, writing'},null,''],
  random:['Random Thoughts','Faye Wong','1994','Album','Music',['Cantopop','Alternative rock'],'dreamy',{Label:'Cinepoly'},null,''],
  yumeji:['Yumeji’s Theme','Shigeru Umebayashi','1991','Song','Music',['Film score'],'romantic cinematic rain lonely',{Music:'Shigeru Umebayashi'},null,'A waltz that seems to hold time still.'],
  space:['Space Song','Beach House','2015','Song','Music',['Dream pop'],'dreamy night lonely',{Album:'Depression Cherry'},null,''],
  cherry:['Depression Cherry','Beach House','2015','Album','Music',['Dream pop'],'dreamy night',{},null,''],
  pink:['Pink Moon','Nick Drake','1972','Song','Music',['Folk'],'calm night lonely',{Album:'Pink Moon'},null,''],
  clair:['Clair de lune','Claude Debussy','1905','Song','Music',['Classical'],'calm night rain focus',{Music:'Claude Debussy'},null,''],
  lawrence:['Merry Christmas Mr. Lawrence','Ryuichi Sakamoto','1983','Song','Music',['Film score'],'cinematic calm nostalgic focus',{Music:'Ryuichi Sakamoto'},null,''],
  nina:['Feeling Good','Nina Simone','1965','Song','Music',['Jazz'],'happy energetic walking',{},null,''],
  teardrop:['Teardrop','Massive Attack','1998','Song','Music',['Trip hop'],'night rain city focus',{Album:'Mezzanine'},null,''],
  gta:['GTA Online','Rockstar Games','2013','Game','Games',['Action adventure'],'energetic night city',{Developer:'Rockstar North',Publisher:'Rockstar Games',Platforms:'PlayStation, Xbox, PC','Music in it':'K.U.L.T. 99.1 FM'},['Official site','https://www.rockstargames.com/gta-online'],'Radio stations are part of driving through Los Santos.'],
  kult:['K.U.L.T. 99.1 FM','Julian Casablancas','2020','Radio','Music',['In-game radio'],'energetic night',{},null,'A radio station inside GTA Online.']
};
for (const id in WORKS) {
  const [title,by,year,kind,cat,genre,tags,more,out,line] = WORKS[id];
  WORKS[id] = {id,title,by,year,kind,cat,genre,tags:tags.split(' '),more,out,line,img:id === 'happy' ? '' : ART(id)};
}
/* where a square crop should look */
Object.entries({after:'50% 62%',chung:'62% 50%',crystal:'50% 30%',dalian:'22% 50%',faye:'52% 50%',gta:'50% 50%'}).forEach(([id,p]) => WORKS[id].pos = p);

/* what each kind of star is asked about, and which details it has room for */
const FIELDS = {
  Music:['Lyrics','Music','Producer','Album','Label'],
  Screen:['Director, writer','Cast','Camera','Score','Songs in it','Studio','Length','Made in'],
  Books:['Original title','Language','Translator','Publisher','Music in it'],
  People:['Also known as','Born','Known for'],
  Games:['Developer','Publisher','Platforms','Music in it','Hours I spent'],
  'Personal Stars':['When','My words for it']
};
const ASK = {
  Music:['Where does this song take you?','Who were you with when you first heard it?','What was the weather like?','When do you reach for it?'],
  Screen:['Which scene stayed with you?','Who did you watch it with?','What was playing when it ended?'],
  Books:['Which line did you keep?','Where were you reading it?','Who would you lend it to?'],
  People:['When did you first meet their work?','What do they make you want to make?','If you could keep only one thing of theirs?'],
  Games:['Which place in it do you go back to?','Who do you play it with?','What do you hear when you think of it?'],
  'Personal Stars':['What does it feel like?','What does it sound like?','When did you last feel it?']
};
const CATS = ['Music','Screen','Books','People','Games','Personal Stars'];

/* how works lead to one another: [from, to, one sentence, is it a fact] */
const RELATED = [
  ['dream','dreams','Dream Lover is a Cantonese cover of this song.',1],
  ['dream','random','Dream Lover is on this album.',1],
  ['chung','calif','It keeps playing in Chungking Express.',1],
  ['chung','wong','Wong Kar-wai wrote and directed Chungking Express.',1],
  ['chung','nwbook','Both are about longing in a big city.',0],
  ['nwbook','nwsong','The novel took its name from this song.',1],
  ['nwbook','murakami','Haruki Murakami wrote Norwegian Wood.',1],
  ['wong','mood','Wong Kar-wai made this one six years later.',1],
  ['mood','yumeji','This waltz returns all through the film.',1],
  ['yumeji','lawrence','Two film themes that hold their breath.',0],
  ['dreams','space','Both drift through dream pop.',0],
  ['space','cherry','Space Song is on this album.',1],
  ['space','clair','Both feel like the room after everyone has left.',0],
  ['space','pink','Two songs for the middle of the night.',0],
  ['teardrop','space','Both float over a slow pulse.',0],
  ['lawrence','clair','Piano that leaves a lot of air.',0],
  ['gta','kult','This station plays inside the game.',1],
  ['a24','mood','Another film people find through its music.',0],
  ['under','nina','Both build up until they let go.',0],
  ['grrl','nina','The same kind of confidence, sixty years apart.',0],
  ['june','pink','A quiet voice close to your ear.',0]
];

const SEED = {
  stars:{
    dream:[.558,-.235,.523,'The first Wong Kar-wai film I ever watched was Chungking Express. I remember Faye swaying to “California Dreamin’,” dreaming a ten-minute dream of holding her dream lover close for one minute.'],
    faye:[.044,-.35,.853,''], chung:[.286,.217,.767,''],
    nine:[.967,.01,.088,'Reflective lyrics about life and the passage of time weave through church-like harmonies and a slightly uneasy atmosphere, all over a lively retro dance beat. An extension of “happy melancholy,” it sounds like dreaming: kind and dazzling, full of clouds, rain, light, and inspiration. It has a light, unmistakable energy.'],
    happy:[.728,.058,-.516,''],
    grrl:[.602,.546,.091,'Playful and light, blowing little psychedelic bubbles with my bestie. A celebration of friendship and of being girls. It feels like a blurry chick flick seen through a vintage filter.'],
    smoke:[-.537,-.061,.771,'I heard this while wandering through Beijing’s narrow alleys at the end of autumn. A golden sunset full of vigorous hope and a steady, quiet love.'],
    beijing:[-.521,.495,.482,''], dalian:[.441,-.795,-.389,''],
    cactus:[.096,-.408,-.81,'CACTUS belongs to Dalian in my memory. I was so happy with Teacher Jin then.'],
    under:[-.637,-.533,.093,'That embrace on the strobe-lit dance floor near the end of Aftersun.'],
    after:[-.955,-.017,-.097,''], a24:[-.613,-.128,-.622,''],
    june:[.045,.363,-.719,'It brings back the mother and her little boy laughing in the golden sunlight, in Crystal Boys.'],
    crystal:[-.42,.681,-.474,'']
  },
  links:[
    ['dream','chung','fact','It plays in the film'],['dream','faye','fact','She sings it'],['chung','faye','fact','She acts in it'],['faye','smoke','fact','She sings it'],
    ['smoke','beijing','mine','I heard it in its alleys'],['nine','happy','mine','I named the feeling here'],['dalian','cactus','mine','I was happy there'],['june','crystal','mine','The mother hums it'],
    ['under','after','fact','It plays in the last dance'],['after','a24','guess','The same studio'],['nine','dream','guess','Both notes dream'],['nine','grrl','guess','Both are hazy and light']
  ],
  later:['nwbook','calif']
};
