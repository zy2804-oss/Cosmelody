/* Public catalog; personal notes and saved stars live separately in localStorage. */
window.UNIVERSE_DATA = {
artworks: [
['chungking','Chungking Express','Film','Wong Kar-wai','1994',['city','dreamy','nostalgic'],'Two stories of fleeting encounters in Hong Kong.'],
['faye','Faye Wong','Artist','Singer & actor','',['dreamy','city'],'A voice that moves between Cantopop and dream pop.'],
['random','Random Thoughts','Album','Faye Wong','1994',['dreamy','alternative'],'A meeting of alternative pop and Cantonese song.'],
['dreamlover','夢中人 · Dream Lover','Song','Faye Wong','1994',['dreamy','walking','city','happy'],'An invitation to get lost in the city.'],
['dreams','Dreams','Song','The Cranberries','1992',['dreamy','happy','energetic','walking'],'Bright guitars and an open-hearted rush.'],
['california','California Dreamin’','Song','The Mamas & the Papas','1965',['nostalgic','city','walking'],'A daydream of somewhere warmer.'],
['wong','Wong Kar-wai','Artist','Film director','',['city','cinematic','romantic'],'Stories told through color, music, and missed encounters.'],
['norwegian','Norwegian Wood','Book','Haruki Murakami','1987',['nostalgic','lonely','reading'],'A novel of memory, love, and loss.'],
['beatleswood','Norwegian Wood (This Bird Has Flown)','Song','The Beatles','1965',['calm','nostalgic','acoustic','reading'],'A small, enigmatic story in acoustic color.'],
['murakami','Haruki Murakami','Artist','Novelist','',['nostalgic','lonely'],'Fiction shaped by memory and musical echoes.'],
['mood','In the Mood for Love','Film','Wong Kar-wai','2000',['romantic','cinematic','rain'],'An intimate study of longing and restraint.'],
['yumeji','Yumeji’s Theme','Song','Shigeru Umebayashi','1991',['romantic','cinematic','rain','lonely'],'A waltz that seems to hold time still.'],
['space','Space Song','Song','Beach House','2015',['dreamy','night','lonely'],'A slow drift through dream pop.'],
['pink','Pink Moon','Song','Nick Drake','1972',['calm','night','lonely','acoustic'],'An intimate voice, a guitar, a passing moon.'],
['clair','Clair de lune','Song','Claude Debussy','1905',['calm','night','rain','instrumental','focus','reading'],'Piano music with the softness of moonlight.'],
['lawrence','Merry Christmas Mr. Lawrence','Song','Ryuichi Sakamoto','1983',['cinematic','calm','instrumental','nostalgic','focus'],'A lyrical meeting of tenderness and tension.'],
['nina','Feeling Good','Song','Nina Simone','1965',['happy','energetic','walking'],'A powerful performance full of possibility.'],
['teardrop','Teardrop','Song','Massive Attack','1998',['night','rain','city','focus'],'A heartbeat beneath a suspended voice.'],
['cherry','Depression Cherry','Album','Beach House','2015',['dreamy','night'],'An enveloping world of hazy guitars and synths.']
].map(([id,title,type,creator,year,tags,description])=>({id,title,type,creator,year,tags,description})),
relationships: [
['chungking','dreamlover','Soundtrack','Faye Wong’s Dream Lover is featured in the film.','documented','https://www.criterion.com/current/posts/6640-a-cantopop-dream-girl-s-first-film-reverie'],
['chungking','california','Soundtrack','California Dreamin’ recurs in the film.','documented','https://www.bfi.org.uk/features/wong-kar-wai-music-soundtracks'],
['dreamlover','dreams','Original version','Dream Lover is a Cantonese cover of Dreams.','documented','https://www.criterion.com/current/posts/6640-a-cantopop-dream-girl-s-first-film-reverie'],
['chungking','wong','Director','Directed by Wong Kar-wai.','documented','https://www.bfi.org.uk/features/wong-kar-wai-music-soundtracks'],
['chungking','faye','Cast','Faye Wong plays Faye in the film.','documented','https://www.criterion.com/current/posts/6640-a-cantopop-dream-girl-s-first-film-reverie'],
['dreamlover','faye','Performer','Performed by Faye Wong.','documented','https://www.criterion.com/current/posts/6640-a-cantopop-dream-girl-s-first-film-reverie'],
['dreamlover','random','Album','Dream Lover appears on Random Thoughts.','documented','https://en.wikipedia.org/wiki/Chungking_Express'],
['norwegian','beatleswood','Music reference','The novel takes its name from the Beatles song.','documented','https://en.wikipedia.org/wiki/Norwegian_Wood_(novel)'],
['norwegian','murakami','Author','Written by Haruki Murakami.','documented','https://en.wikipedia.org/wiki/Norwegian_Wood_(novel)'],
['wong','mood','Filmography','Another film directed by Wong Kar-wai.','documented','https://www.bfi.org.uk/features/wong-kar-wai-music-soundtracks'],
['mood','yumeji','Soundtrack','This piece, originally written for Yumeji, is used in In the Mood for Love.','documented','https://www.abc.net.au/listen/programs/screen-sounds/screen-sounds/13283194'],
['space','cherry','Album','Space Song is a track on Depression Cherry.','documented','https://beachhouse.bandcamp.com/album/depression-cherry'],
['chungking','norwegian','Urban solitude','A curator’s association through longing and emotional distance.','interpretive',''],
['yumeji','lawrence','Cinematic atmosphere','A curator’s association through lyrical, cinematic melancholy.','interpretive',''],
['space','clair','After dark','A curator’s association through a feeling of quiet suspension.','interpretive','']
].map(([from,to,label,description,kind,source],i)=>({id:'r'+i,from,to,label,description,kind,source})),
seed:['chungking','dreamlover','faye','norwegian','mood','space','pink','random']
};

// Seven visible families: music (songs/albums), film, books, people, cities,
// genres, and themes/atmospheres. Keyword associations are interpretive.
(() => {
 const d=window.UNIVERSE_DATA;
 const keywords=[
 ['hongkong','Hong Kong','City','A city to explore through cinema, music, and your own memories.'],
 ['tokyo','Tokyo','City','A place to collect impressions of literature, sound, and city life.'],
 ['dreampop','Dream pop','Genre','Atmospheric pop built around texture, hazy voices, and immersive sound.'],
 ['folk','Folk','Genre','A broad musical tradition centered on songs, storytelling, and acoustic textures.'],
 ['jazz','Jazz','Genre','A broad family of musical practices shaped by improvisation and rhythmic interplay.']
 ];
 keywords.forEach(([id,title,type,description])=>d.artworks.push({id,title,type,description,creator:'',tags:[]}));
 const tagNames={city:'Urban life',dreamy:'Dreamlike',nostalgic:'Nostalgia',lonely:'Solitude',romantic:'Romance',night:'After dark',calm:'Stillness',walking:'Wandering',happy:'Joy',energetic:'Energy',cinematic:'Cinematic',rain:'Rain',focus:'Focus',reading:'Reading',instrumental:'Without words',acoustic:'Acoustic',alternative:'Alternative'};
 [...new Set(d.artworks.flatMap(a=>a.tags))].forEach(tag=>d.artworks.push({id:'tag:'+tag,title:tagNames[tag]||tag,type:'Theme',creator:'',tags:[tag],description:'An interpretive thread through works that evoke '+(tagNames[tag]||tag).toLowerCase()+'. Your associations may be different.'}));
 d.keywordLinks=[['chungking','hongkong'],['mood','hongkong'],['norwegian','tokyo'],['faye','dreampop'],['space','dreampop'],['pink','folk'],['nina','jazz']].map(([from,to])=>({from,to,kind:'interpretive',description:'A curator-selected cultural discovery route; not a claim of origin or genre classification.'}));
 // Theme stars can lead back to works carrying that theme.
 d.artworks.filter(a=>!a.id.startsWith('tag:')).forEach(a=>a.tags.forEach(tag=>d.keywordLinks.push({from:a.id,to:'tag:'+tag,kind:'interpretive',description:'A subjective association through atmosphere or theme.'})));
})();

(() => {
  const {artworks, relationships} = window.UNIVERSE_DATA;
  const film = artworks.find(work => work.id === 'chungking');
  Object.assign(film, {
    aliases: ['重庆森林', '重慶森林'],
    image: 'https://images.criterion.com/films/2e4a085f40d596d24e8d171a92bc2567/8BbreVEmhjgBpsnjSy0hb0d2rUp0Ic_large.jpg',
    source: 'https://www.criterion.com/films/226-chungking-express',
    credits: {
      Director: 'Wong Kar-wai',
      Cast: 'Brigitte Lin, Tony Leung Chiu-wai, Faye Wong, Takeshi Kaneshiro',
      'Original score (selected credits)': 'Frankie Chan, Roel A. García',
      'Featured songs': '夢中人 (Faye Wong), California Dreamin’ (The Mamas & the Papas)'
    }
  });
  Object.assign(artworks.find(work => work.id === 'dreamlover'), {
    aliases: ['梦中人', '夢中人', 'Dream Person'],
    spotify: 'https://open.spotify.com/track/0T15exEGIIFqUaqr0LQCca'
  });
  artworks.find(work => work.id === 'dreams').spotify = 'https://open.spotify.com/track/2tosLyJ1ESL7Y79tOJIw8o';
  artworks.push(
    {id:'gta-online', title:'Grand Theft Auto Online', type:'Game', creator:'Rockstar Games', tags:[], aliases:['GTA'], source:'https://www.rockstargames.com/gta-online', description:'A game world where radio stations and DJ sets are part of exploring Los Santos.'},
    {id:'kult-fm', title:'K.U.L.T. 99.1 FM', type:'Source', creator:'Julian Casablancas', tags:[], source:'https://ir.take2games.com/node/27316/pdf', description:'An in-game radio station introduced in The Cayo Perico Heist update.'},
    {id:'a24-music', title:'A24 Music', type:'Source', creator:'A24', tags:[], source:'https://music.a24films.com/', description:'A music discovery source with soundtrack releases and artist-curated selections.'},
    {id:'wip-hooversound', title:'Carhartt WIP Radio — Hooversound', type:'Source', creator:'Sherelle & Naina', tags:['energetic'], source:'https://www.carhartt-wip.com/en-gb/e/label-feature-hooversound', description:'A mix and interview spotlighting the London label and its roster.'}
  );
  relationships.push({from:'gta-online',to:'kult-fm',label:'In-game radio',kind:'documented',source:'https://ir.take2games.com/node/27316/pdf',description:'Rockstar introduced K.U.L.T. 99.1 FM in the Cayo Perico Heist update.'});
})();

// The seven journal entries at the center of the demo, with their supplied memories.
(() => {
  const d = window.UNIVERSE_DATA;
  Object.assign(d.artworks.find(work => work.id === 'dreamlover'), {title:'Dream Lover', aliases:['梦中人','夢中人','Dream Person']});
  const works = [
    {id:'another-nine-days',title:'Another 9 Days',creator:'Vegyn, Ethan P. Flynn',tags:['dreamy','rain','energetic'],source:'https://open.spotify.com/album/6geXPbIGVA3lSoA9CrQGhR',description:'From The Road To Hell Is Paved With Good Intentions.'},
    {id:'grrls-grrl',title:"GRRL'S GRRL",creator:'SAILORR',tags:['happy','dreamy'],source:'https://music.apple.com/us/song/1889635442',description:"From FROM FLORIDA’S FINEST."},
    {id:'cactus-lucy',title:'CACTUS',creator:'LÜCY',tags:['happy','nostalgic'],source:'https://open.spotify.com/album/1Eq1IRbDhCLWfjbp0pNQ1p',description:'A track from LÜCY’s self-titled album.'},
    {id:'you-jian-chui-yan',title:'又見炊煙',aliases:['又见炊烟','You Jian Chui Yan'],creator:'Faye Wong',year:'1995',tags:['nostalgic','calm'],source:'https://open.spotify.com/album/57NgpkHRpu570AWChaGXZF',description:'Faye Wong’s recording from 菲靡靡之音.'},
    {id:'under-pressure',title:'Under Pressure',creator:'Queen & David Bowie',tags:['cinematic','nostalgic'],spotify:'https://open.spotify.com/track/11IzgLRXV7Cgek3tEgGgjw',description:'The Spotify link opens the 2011 remaster.'},
    {id:'june-jasmine',title:'六月茉莉',aliases:['June Jasmine','Liu Yue Mo Li'],creator:'Traditional Taiwanese folk song',tags:['nostalgic','calm'],source:'https://collections.nmth.gov.tw/CollectionContent.aspx?a=132&rno=2010.026.0003',description:'A traditional song with multiple recorded versions.'}
  ];
  d.artworks.push(...works.map(work => ({...work,type:'Song'})),
    {id:'aftersun',title:'Aftersun',type:'Film',creator:'Charlotte Wells',tags:['cinematic','nostalgic'],source:'https://a24films.com/films/aftersun',description:'A daughter looks back at a holiday with her father.'},
    {id:'crystal-boys',title:'Crystal Boys',type:'Book',creator:'Pai Hsien-yung',tags:['nostalgic'],description:'The novel recalled in the note on 六月茉莉.'},
    {id:'beijing',title:'Beijing',type:'Theme',creator:'',tags:['city'],description:'A place remembered through a song and the light in its alleys.'},
    {id:'happy-melancholy',title:'Happy Melancholy',type:'Theme',creator:'',tags:['dreamy','nostalgic'],description:'A personal phrase for music that holds brightness and melancholy together.'},
    {id:'dalian',title:'Dalian',type:'Theme',creator:'',tags:['city'],description:'A place associated with a song and a happy memory.'}
  );
  d.demoStars = [
    ['dreamlover',-82,-32,-60,'The first Wong Kar-wai film I ever watched was Chungking Express. I remember Faye swaying to “California Dreamin’,” dreaming a ten-minute dream of holding her dream lover close for one minute.'],
    ['another-nine-days',55,-146,35,'Reflective lyrics about life and the passage of time weave through church-like harmonies and a slightly uneasy atmosphere, all over a lively retro dance beat. An extension of “happy melancholy,” it sounds like dreaming: kind and dazzling, full of clouds, rain, light, and inspiration. It has a light, unmistakable energy.'],
    ['grrls-grrl',-232,-120,65,'Playful and light, blowing little psychedelic bubbles with my bestie. A celebration of friendship and of being girls. It feels like a blurry chick flick seen through a vintage filter.'],
    ['cactus-lucy',-237,72,-25,'CACTUS belongs to Dalian in my memory. I was so happy with Teacher Jin then.'],
    ['you-jian-chui-yan',58,76,-15,'I heard this while wandering through Beijing’s narrow alleys at the end of autumn. A golden sunset full of vigorous hope and a steady, quiet love.'],
    ['under-pressure',222,-24,-50,'That embrace on the strobe-lit dance floor near the end of Aftersun.'],
    ['june-jasmine',-59,155,45,'She cupped water in her hands and poured it over her little boy’s plump, pale body, softly humming “June Jasmine.” He laughed, and his mother laughed too. Their bright, joyful laughter echoed in the golden sunlight.\n\n— Pai Hsien-yung, Crystal Boys (translated from the supplied excerpt)'],
    ['chungking',-180,-12,48,''], ['faye',11,-31,72,''], ['aftersun',293,68,48,''],
    ['a24-music',312,-118,115,''], ['crystal-boys',-180,168,115,''],
    ['beijing',160,134,70,''], ['happy-melancholy',147,-174,90,''], ['dalian',-330,121,65,'']
  ];
  d.demoLinks = [
    {from:'dreamlover',to:'chungking',kind:'documented',label:'Featured song',description:'Faye Wong’s Cantonese version appears in Chungking Express.',source:'https://www.criterion.com/current/posts/6640-a-cantopop-dream-girl-s-first-film-reverie'},
    {from:'dreamlover',to:'faye',kind:'documented',label:'Performer',description:'Performed by Faye Wong.',source:'https://open.spotify.com/track/0T15exEGIIFqUaqr0LQCca'},
    {from:'chungking',to:'faye',kind:'documented',label:'Cast',description:'Faye Wong plays Faye in the film.',source:'https://www.criterion.com/films/226-chungking-express'},
    {from:'faye',to:'you-jian-chui-yan',kind:'documented',label:'Performer',description:'Faye Wong’s recording appears on 菲靡靡之音.',source:'https://open.spotify.com/album/57NgpkHRpu570AWChaGXZF'},
    {from:'you-jian-chui-yan',to:'beijing',kind:'personal',label:'Heard in',description:'A late-autumn walk through Beijing alleys.'},
    {from:'another-nine-days',to:'happy-melancholy',kind:'personal',label:'Mood',description:'The journal describes this track as an extension of happy melancholy.'},
    {from:'another-nine-days',to:'dreamlover',kind:'interpretive',label:'Shared imagery',description:'Both journal entries use dreams to describe what the music evokes.'},
    {from:'another-nine-days',to:'grrls-grrl',kind:'interpretive',label:'Shared imagery',description:'The notes connect hazy imagery with a light, playful energy.'},
    {from:'dalian',to:'cactus-lucy',kind:'personal',label:'Memory',description:'Connected to a happy memory in Dalian.'},
    {from:'under-pressure',to:'aftersun',kind:'documented',label:'Featured song',description:'A rendition appears in the last dance sequence.',source:'https://kinolab.org/FilmClip.php?id=3284'},
    {from:'aftersun',to:'a24-music',kind:'interpretive',label:'Discovery route',description:'Follow the film’s A24 connection to discover other screen music.',source:'https://a24films.com/films/aftersun'},
    {from:'june-jasmine',to:'crystal-boys',kind:'personal',label:'Literary memory',description:'This song brings to mind the mother and child scene quoted in the journal.'}
  ];
  d.relationships.push(...d.demoLinks.filter(relation => relation.kind === 'documented'));
})();
