/* The wider shelf: things to find, the people behind them, and how they are tied. Added to data.js.
   FACTS holds only what can be checked. Nothing here guesses at a feeling. */
(() => {
  const add = (id,title,by,year,kind,cat,genre,more = {},line = '',aka = '') => { WORKS[id] = {id,title,by,year:String(year || ''),kind,cat,genre:genre ? genre.split(', ') : [],tags:[],more,out:null,line,aka,img:''}; };
  const patch = (id,o) => { const w = WORKS[id], {more,...r} = o; Object.assign(w,r); if (more) w.more = {...w.more,...more}; };

  /* ---- the first stars: what was missing, looked up in December 2026 */
  patch('dream',{aka:'梦中人 夢中人 Dream Person',more:{Language:'Cantonese'}});
  patch('smoke',{aka:'又见炊烟 You Jian Chui Yan',line:'Teresa Teng sang it first, in 1978. The melody is older still, a Japanese children’s song.',more:{Lyrics:'Zhuang Nu 莊奴',Music:'Minoru Kainuma 海沼實',Language:'Mandarin','First sung':'Teresa Teng, 1978'}});
  patch('grrl',{year:'2025',more:{Lyrics:'SAILORR, Starrah, Teo Halm',Producer:'Zach Ezzy, Adam Krevlin',Label:'BuVision',Language:'English'}});
  patch('nine',{year:'2024',more:{Music:'Vegyn, Ethan P. Flynn',Producer:'Vegyn',Label:'PLZ Make It Ruins',Language:'English'}});
  patch('cactus',{year:'2021',aka:'仙人掌',genre:['Indie folk'],more:{Lyrics:'LÜCY, Déjà Fu',Music:'LÜCY',Language:'Mandarin, English'}});
  patch('under',{more:{Lyrics:'Queen, David Bowie',Music:'Queen, David Bowie',Language:'English'}});
  patch('june',{aka:'June Jasmine Liu Yue Mo Li',more:{Language:'Taiwanese Hokkien'}});
  patch('chung',{aka:'重庆森林 重慶森林',more:{Language:'Cantonese, Mandarin'}}); patch('after',{more:{Language:'English'}}); patch('faye',{aka:'王菲 Wang Fei'});
  patch('crystal',{aka:'孽子 Niezi'}); patch('mood',{aka:'花样年华 花樣年華',more:{Language:'Cantonese'}}); patch('wong',{aka:'王家卫 王家衛'}); patch('nwbook',{aka:'挪威的森林'}); patch('murakami',{aka:'村上春樹 村上春树'});
  patch('dreams',{more:{Language:'English'}}); patch('calif',{more:{Language:'English'}}); patch('nwsong',{more:{Language:'English'}}); patch('random',{aka:'胡思亂想 胡思乱想',more:{Language:'Cantonese'}});
  for (const id of ['yumeji','clair','lawrence']) patch(id,{more:{Language:'No words'}}); for (const id of ['space','pink','nina','teardrop']) patch(id,{more:{Language:'English'}});

  /* ---- two producers' worth of road, and the songs June named */
  const JA = 'Taylor Swift, Jack Antonoff';
  add('woods','Out of the Woods','Taylor Swift',2014,'Song','Music','Synth-pop',{Lyrics:JA,Music:JA,Producer:JA,Album:'1989',Label:'Big Machine',Language:'English'});
  add('anti','Anti-Hero','Taylor Swift',2022,'Song','Music','Synth-pop',{Lyrics:JA,Music:JA,Producer:JA,Album:'Midnights',Label:'Republic',Language:'English'});
  add('cruel','Cruel Summer','Taylor Swift',2019,'Song','Music','Synth-pop',{Lyrics:JA + ', Annie Clark',Music:JA + ', Annie Clark',Producer:JA,Album:'Lover',Label:'Republic',Language:'English'});
  add('green','Green Light','Lorde',2017,'Song','Music','Electropop',{Lyrics:'Lorde, Jack Antonoff, Joel Little',Music:'Lorde, Jack Antonoff, Joel Little',Producer:'Lorde, Jack Antonoff, Frank Dukes',Album:'Melodrama',Language:'English'});
  add('mariners','Mariners Apartment Complex','Lana Del Rey',2018,'Song','Music','Soft rock',{Lyrics:'Lana Del Rey, Jack Antonoff',Music:'Lana Del Rey, Jack Antonoff',Producer:'Jack Antonoff, Lana Del Rey',Album:'Norman Fucking Rockwell!',Language:'English'});
  add('sunset','Sunset Glow','BIGBANG',2008,'Song','Music','K-pop',{Lyrics:'G-Dragon, Lee Young-hoon',Music:'Lee Young-hoon, G-Dragon, Teddy Park',Producer:'G-Dragon, Teddy Park',Album:'Remember',Label:'YG',Language:'Korean, English','First sung':'Lee Moon-sae, 1988'},'A remake of Lee Moon-sae’s song from 1988.','붉은 노을 Byulkeun Noeul 红霞');
  add('sunset88','붉은 노을','Lee Moon-sae',1988,'Song','Music','Korean ballad',{Lyrics:'Lee Young-hoon',Music:'Lee Young-hoon',Producer:'Lee Young-hoon',Language:'Korean'},'','Sunset Glow 이문세');
  add('eyes','Eyes, Nose, Lips','TAEYANG',2014,'Song','Music','R&B',{Lyrics:'Teddy Park, TAEYANG',Music:'Teddy Park, Dee.P, P.K, Bekuh Boom',Producer:'TAEYANG, Dee.P, Teddy Park',Album:'Rise',Label:'YG',Language:'Korean'},'','눈, 코, 입 눈코입 眼鼻嘴');
  add('smoke78','又見炊煙','Teresa Teng',1978,'Song','Music','Mandopop',{Lyrics:'Zhuang Nu 莊奴',Music:'Minoru Kainuma 海沼實',Language:'Mandarin'},'','又见炊烟 鄧麗君 邓丽君');
  add('satonoaki','里の秋','Masako Kawada',1945,'Song','Music','Japanese children’s song',{Lyrics:'Nobuo Saito',Music:'Minoru Kainuma 海沼實',Language:'Japanese'},'A mother and child wait for the father to come home.','Sato no Aki 故鄉的秋天');
  add('tian','甜蜜蜜','Teresa Teng',1979,'Song','Music','Mandopop',{Lyrics:'Zhuang Nu 莊奴',Language:'Mandarin'},'The melody comes from an Indonesian folk song, Dayung Sampan.','Tian Mi Mi 鄧麗君 邓丽君');
  add('smalltown','小城故事','Teresa Teng',1979,'Song','Music','Mandopop',{Lyrics:'Zhuang Nu 莊奴',Music:'Weng Ching-hsi',Language:'Mandarin'},'','Small Town Story 鄧麗君 邓丽君');
  add('hongdou','紅豆','Faye Wong',1998,'Song','Music','Mandopop',{Lyrics:'Lin Xi 林夕',Music:'Jim Lau',Producer:'Faye Wong, Alvin Leong',Album:'唱遊',Language:'Mandarin'},'','红豆 Red Bean Hong Dou 王菲');
  add('eyesonme','Eyes on Me','Faye Wong',1999,'Song','Music','Pop ballad',{Lyrics:'Kako Someya',Music:'Nobuo Uematsu',Language:'English'},'','王菲');
  add('bluebeard','Bluebeard','Cocteau Twins',1993,'Song','Music','Dream pop',{Album:'Four-Calendar Café',Language:'English'});
  add('nights','Nights','Frank Ocean',2016,'Song','Music','R&B',{Producer:'Frank Ocean, Vegyn',Album:'Blonde',Language:'English'});
  add('pookie','POOKIE’S REQUIEM','SAILORR',2024,'Song','Music','R&B',{Language:'English'});
  add('losing','Losing My Religion','R.E.M.',1991,'Song','Music','Alternative rock',{Album:'Out of Time',Language:'English'});
  add('lala','La La Land','Damien Chazelle',2016,'Film','Screen','Musical, Romance',{'Director, writer':'Damien Chazelle',Cast:'Ryan Gosling, Emma Stone, John Legend',Score:'Justin Hurwitz','Songs in it':'City of Stars',Language:'English'},'','lalaland 爱乐之城 樂來越愛你');
  add('citystars','City of Stars','Ryan Gosling and Emma Stone',2016,'Song','Music','Film music',{Lyrics:'Benj Pasek, Justin Paul',Music:'Justin Hurwitz',Language:'English'});
  add('whiplash','Whiplash','Damien Chazelle',2014,'Film','Screen','Drama',{'Director, writer':'Damien Chazelle',Cast:'Miles Teller, J. K. Simmons',Score:'Justin Hurwitz',Language:'English'},'','爆裂鼓手');
  add('clueless','Clueless','Amy Heckerling',1995,'Film','Screen','Comedy, Teen',{'Director, writer':'Amy Heckerling',Cast:'Alicia Silverstone, Stacey Dash, Brittany Murphy',Language:'English'});
  add('comrades','Comrades: Almost a Love Story','Peter Chan',1996,'Film','Screen','Romance, Drama',{Cast:'Maggie Cheung, Leon Lai',Language:'Cantonese, Mandarin'},'','甜蜜蜜');
  add('lovegen','Love Generation','Fuji Television',1997,'Series','Screen','Drama',{Language:'Japanese'},'','ラブジェネレーション 恋爱世纪');
  add('ff8','Final Fantasy VIII','Square',1999,'Game','Games','Role-playing',{Developer:'Square','Music in it':'Eyes on Me'},'','最终幻想8');
  add('fuzao','浮躁','Faye Wong',1996,'Album','Music','Alternative',{Language:'Mandarin'},'','Fuzao Restless 王菲');
  add('invisible','隱形人','Stefanie Sun',2005,'Song','Music','Mandopop',{Lyrics:'Xiaohan 小寒',Music:'林毅心, 黃韻仁',Producer:'李偲菘',Album:'完美的一天',Language:'Mandarin'},'','隐形人 孫燕姿 孙燕姿');
  add('mylove','我的愛','Stefanie Sun','','Song','Music','Mandopop',{Lyrics:'Xiaohan 小寒',Language:'Mandarin'},'','我的爱 孫燕姿 孙燕姿');
  add('rainyday','雨天','Stefanie Sun',2006,'Song','Music','Mandopop',{Lyrics:'Xiaohan 小寒',Language:'Mandarin'},'','孫燕姿 孙燕姿');
  add('bottomless','無底洞','Tanya Chua',2003,'Song','Music','Mandopop',{Lyrics:'Xiaohan 小寒',Music:'黃韻仁',Producer:'黃韻仁',Album:'陌生人',Language:'Mandarin'},'','无底洞 蔡健雅');

  /* ---- people who stand behind more than one thing */
  add('p-antonoff','Jack Antonoff','Producer and songwriter','','Person','People','Pop',{'Known for':'Producing, songwriting'},'','');
  add('p-zhuang','Zhuang Nu 莊奴','Lyricist','','Person','People','Mandopop',{'Known for':'Writing words for Teresa Teng'},'','庄奴');
  add('p-linxi','Lin Xi 林夕','Lyricist','','Person','People','Cantopop, Mandopop',{'Known for':'Writing words for Faye Wong'},'','Albert Leung');
  add('p-xiaohan','Xiaohan 小寒','Lyricist','','Person','People','Mandopop',{'Known for':'Writing words for Stefanie Sun and Tanya Chua'});
  add('p-teddy','Teddy Park','Producer and songwriter','','Person','People','K-pop',{'Known for':'Producing for BIGBANG and Taeyang'});
  add('p-leeyh','Lee Young-hoon','Composer','','Person','People','Korean ballad',{Born:'1960, Seoul','Known for':'Ballads for Lee Moon-sae'},'','이영훈');
  add('p-kainuma','Minoru Kainuma 海沼實','Composer','','Person','People','Japanese children’s song',{'Known for':'Children’s songs'});
  add('p-vegyn','Vegyn','Producer and musician','','Person','People','Electronic',{'Known for':'Producing for Frank Ocean, his own records'});
  add('p-zhangyd','Zhang Yadong 張亞東','Producer and guitarist','','Person','People','Alternative, Mandopop',{'Known for':'Producing for Faye Wong and Pu Shu'},'','张亚东');
  add('p-chazelle','Damien Chazelle','Film director','','Person','People','Film',{'Known for':'Directing, writing'});
  add('p-hurwitz','Justin Hurwitz','Composer','','Person','People','Film music',{'Known for':'Scores for Damien Chazelle'});
  add('p-ezzy','Zach Ezzy','Producer','','Person','People','R&B',{'Known for':'Producing for SAILORR'});
  add('p-uematsu','Nobuo Uematsu','Composer','','Person','People','Game music',{'Known for':'Music for Final Fantasy'});
  add('taeyang','TAEYANG','Singer, one of BIGBANG','','Person','People','K-pop, R&B',{'Known for':'Singing'},'','태양 太阳 太陽');
  add('teng','Teresa Teng','Singer','','Person','People','Mandopop',{'Known for':'Singing in Mandarin, Japanese and Cantonese'},'','鄧麗君 邓丽君');

  /* ---- more to find. Name, maker and year only; the rest is looked up when it is added. */
  const shelf = (kind,cat,rows) => rows.trim().split('\n').forEach((r,i) => { const [t,by,y,g,l,aka] = r.split('|'); add(kind.toLowerCase().slice(0,2) + 'x' + i,t,by,y,kind,cat,g,l ? {Language:l} : {},'',aka || ''); });
  shelf('Song','Music',`Bohemian Rhapsody|Queen|1975|Rock|English
Heroes|David Bowie|1977|Art rock|English
Hey Jude|The Beatles|1968|Rock|English
Imagine|John Lennon|1971|Soft rock|English
Dancing Queen|ABBA|1976|Disco|English
Billie Jean|Michael Jackson|1982|Pop|English
Running Up That Hill|Kate Bush|1985|Art pop|English
Fade Into You|Mazzy Star|1993|Dream pop|English
Creep|Radiohead|1992|Alternative rock|English
Someone Like You|Adele|2011|Pop ballad|English
Blinding Lights|The Weeknd|2019|Synth-pop|English
bad guy|Billie Eilish|2019|Electropop|English
Let It Happen|Tame Impala|2015|Psychedelic pop|English
Love Story|Taylor Swift|2008|Country pop|English
Haru Haru|BIGBANG|2008|K-pop|Korean|하루하루 一天一天
Dynamite|BTS|2020|K-pop, Disco|English|方彈少年團 防弹少年团
Spring Day|BTS|2017|K-pop|Korean|봄날 春日
Ditto|NewJeans|2022|K-pop|Korean, English
First Love|Hikaru Utada|1999|R&B|Japanese, English|宇多田光
Plastic Love|Mariya Takeuchi|1984|City pop|Japanese, English|竹内まりや 竹內瑪莉亞
晴天|Jay Chou|2003|Mandopop|Mandarin|Sunny Day 周杰倫 周杰伦
七里香|Jay Chou|2004|Mandopop|Mandarin|Common Jasmine Orange 周杰倫 周杰伦
約定|Faye Wong|1997|Mandopop, Cantopop|Cantonese|约定 王菲
遇見|Stefanie Sun|2003|Mandopop|Mandarin|遇见 孫燕姿 孙燕姿
La Vie en rose|Édith Piaf|1947|Chanson|French
Ne me quitte pas|Jacques Brel|1959|Chanson|French`);
  shelf('Film','Screen',`Spirited Away|Hayao Miyazaki|2001|Animation, Fantasy|Japanese|千与千寻 千と千尋の神隠し
My Neighbor Totoro|Hayao Miyazaki|1988|Animation|Japanese|龙猫 となりのトトロ
Your Name|Makoto Shinkai|2016|Animation, Romance|Japanese|你的名字 君の名は
Drive My Car|Ryusuke Hamaguchi|2021|Drama|Japanese|驾驶我的车
Shoplifters|Hirokazu Kore-eda|2018|Drama|Japanese|小偷家族
Parasite|Bong Joon Ho|2019|Thriller, Comedy|Korean|寄生虫 기생충
Burning|Lee Chang-dong|2018|Mystery, Drama|Korean|燃烧
Decision to Leave|Park Chan-wook|2022|Mystery, Romance|Korean|分手的决心
Happy Together|Wong Kar-wai|1997|Romance, Drama|Cantonese, Mandarin, Spanish|春光乍泄 春光乍洩
Fallen Angels|Wong Kar-wai|1995|Drama|Cantonese|堕落天使 墮落天使
Days of Being Wild|Wong Kar-wai|1990|Drama|Cantonese|阿飞正传 阿飛正傳
2046|Wong Kar-wai|2004|Romance, Science fiction|Cantonese, Mandarin, Japanese
Yi Yi|Edward Yang|2000|Drama|Mandarin, Taiwanese Hokkien|一一
A Brighter Summer Day|Edward Yang|1991|Drama|Mandarin|牯岭街少年杀人事件
Farewell My Concubine|Chen Kaige|1993|Drama|Mandarin|霸王别姬
Crouching Tiger, Hidden Dragon|Ang Lee|2000|Wuxia|Mandarin|卧虎藏龙
Amélie|Jean-Pierre Jeunet|2001|Romance, Comedy|French|天使爱美丽
Portrait of a Lady on Fire|Céline Sciamma|2019|Romance, Drama|French|燃烧女子的肖像
Cinema Paradiso|Giuseppe Tornatore|1988|Drama|Italian|天堂电影院`);
  shelf('Series','Screen',`Friends|David Crane and Marta Kauffman|1994|Sitcom|English|老友记
Fleabag|Phoebe Waller-Bridge|2016|Comedy, Drama|English|伦敦生活
Normal People|BBC Three|2020|Romance, Drama|English|正常人
Stranger Things|The Duffer Brothers|2016|Science fiction|English|怪奇物语
Reply 1988|tvN|2015|Family, Comedy|Korean|请回答1988 응답하라 1988
Squid Game|Hwang Dong-hyuk|2021|Thriller|Korean|鱿鱼游戏
Twin Peaks|Mark Frost and David Lynch|1990|Mystery|English|双峰`);
  shelf('Book','Books',`Kafka on the Shore|Haruki Murakami|2002|Novel|Japanese|海边的卡夫卡
1Q84|Haruki Murakami|2009|Novel|Japanese
Taipei People|Pai Hsien-yung|1971|Short stories|Chinese|台北人 白先勇
Love in a Fallen City|Eileen Chang|1943|Novella|Chinese|倾城之恋 張愛玲 张爱玲
To Live|Yu Hua|1993|Novel|Chinese|活着 余华
Fortress Besieged|Qian Zhongshu|1947|Novel|Chinese|围城 钱钟书
The Three-Body Problem|Liu Cixin|2008|Science fiction|Chinese|三体 刘慈欣
Kitchen|Banana Yoshimoto|1988|Novella|Japanese|厨房 吉本芭娜娜
The Little Prince|Antoine de Saint-Exupéry|1943|Novella|French|小王子
Pride and Prejudice|Jane Austen|1813|Novel|English|傲慢与偏见
The Bell Jar|Sylvia Plath|1963|Novel|English|钟形罩
One Hundred Years of Solitude|Gabriel García Márquez|1967|Novel|Spanish|百年孤独
Never Let Me Go|Kazuo Ishiguro|2005|Novel|English|别让我走
Normal People|Sally Rooney|2018|Novel|English|正常人
Beloved|Toni Morrison|1987|Novel|English|宠儿`);
  shelf('Game','Games',`Stardew Valley|ConcernedApe|2016|Farming, Life|  |星露谷物语
The Legend of Zelda: Breath of the Wild|Nintendo|2017|Open world|  |塞尔达传说 旷野之息
Animal Crossing: New Horizons|Nintendo|2020|Life|  |动物森友会 动森
Journey|Thatgamecompany|2012|Adventure|  |风之旅人
Life Is Strange|Dontnod|2015|Adventure|  |奇异人生
Undertale|Toby Fox|2015|Role-playing
Disco Elysium|ZA/UM|2019|Role-playing|  |极乐迪斯科
Persona 5|Atlus|2016|Role-playing|  |女神异闻录5
The Last of Us|Naughty Dog|2013|Adventure|  |最后生还者
Minecraft|Mojang|2011|Sandbox|  |我的世界
It Takes Two|Hazelight|2021|Co-op|  |双人成行
Genshin Impact|miHoYo|2020|Open world|  |原神
Black Myth: Wukong|Game Science|2024|Action|  |黑神话 悟空`);
  shelf('Person','People',`Taylor Swift|Singer and songwriter||Pop||霉霉
BIGBANG|K-pop group||K-pop||빅뱅
G-Dragon|Rapper, singer and producer||K-pop||권지용 權志龍 权志龙
Stefanie Sun|Singer||Mandopop||孫燕姿 孙燕姿
Jay Chou|Singer and songwriter||Mandopop||周杰倫 周杰伦
Eason Chan|Singer||Cantopop, Mandopop||陳奕迅 陈奕迅
Lana Del Rey|Singer and songwriter||Pop
Lorde|Singer and songwriter||Pop
Frank Ocean|Singer and songwriter||R&B
David Bowie|Singer and songwriter||Art rock
Björk|Singer and producer||Art pop
Ryuichi Sakamoto|Composer||Film score||坂本龍一 坂本龙一
Hayao Miyazaki|Film director||Animation||宮崎駿 宫崎骏
Edward Yang|Film director||Film||楊德昌 杨德昌
Sofia Coppola|Film director||Film
Eileen Chang|Novelist||Fiction||張愛玲 张爱玲
Pai Hsien-yung|Novelist||Fiction||白先勇`);
  for (const id in WORKS) if (WORKS[id].more.Language !== undefined && !WORKS[id].more.Language.trim()) delete WORKS[id].more.Language;
})();

/* ties that can be checked: [from, to, one sentence] */
const FACTS = [
  ...RELATED.filter(r => r[3]).map(r => [...r.slice(0,3),r[1] === 'dreams' ? 'The original' : undefined]),
  ['sunset','sunset88','BIGBANG remade this song twenty years after Lee Moon-sae first sang it.','The original'],
  ['sunset','eyes','Taeyang is one of the five voices of BIGBANG. This is him on his own, six years later.','A member, alone'],
  ['sunset','taeyang','Taeyang is one of the five voices on Sunset Glow.'],['eyes','taeyang','Taeyang sings Eyes, Nose, Lips, and helped write and produce it.'],
  ['smoke','smoke78','Teresa Teng sang it first, seventeen years before Faye Wong.','Who sang it first'],['smoke78','satonoaki','The melody began as this Japanese children’s song.','Where the melody began'],['smoke','satonoaki','The melody began as this Japanese children’s song.','Where the melody began'],
  ['smoke78','teng','Teresa Teng sang it first.'],['tian','teng','Teresa Teng sings it.'],['smalltown','teng','Teresa Teng sings it.'],
  ['tian','comrades','The film takes its Chinese title and its theme from this song.'],
  ['faye','hongdou','Faye Wong sings it, with words by Lin Xi.'],['faye','eyesonme','Faye Wong sings it, in English, for a video game.','In another language'],['eyesonme','ff8','Eyes on Me is the love theme of this game.'],
  ['hongdou','lovegen','Lin Xi took the red beans from a scene in this drama.','Where the words began'],
  ['faye','p-zhangyd','He plays guitar on her album 浮躁, and went on to produce the ones after it.','The producer she met later'],['faye','fuzao','Faye Wong wrote most of the music on it herself.'],['fuzao','p-zhangyd','Zhang Yadong plays guitar on 浮躁.'],
  ['faye','p-linxi','Lin Xi wrote the words for many of her songs.','The lyricist'],
  ['dream','bluebeard','The title song of the same album, 胡思亂想, is a cover of this.','From the same album'],
  ['grrl','pookie','The song that made SAILORR known, six months earlier.','The song before it'],
  ['nine','p-vegyn','Vegyn made Another 9 Days, and worked on Frank Ocean’s Blonde before it.','The producer'],['nights','p-vegyn','Vegyn co-produced Nights.'],
  ['after','losing','Sophie sings it at karaoke in Aftersun.','Heard in the film'],
  ['lala','citystars','The two leads sing it in La La Land.','Heard in the film'],
  ['crystal','box2','Pai Hsien-yung wrote this one twelve years earlier.','The same writer']
];

/* what the first seven notes say, read closely. Each word points at the words it came from. */
const READ = {
  dream:[['Wong Kar-wai'],['Chungking Express'],['swaying','Faye swaying'],['California Dreamin’'],['dreaming'],['holding someone close','holding her dream lover close'],['one minute']],
  nine:[['passage of time'],['church-like harmonies'],['uneasy','slightly uneasy'],['retro dance beat'],['happy melancholy'],['dreaming','sounds like dreaming'],['rain'],['inspiration'],['light energy','light, unmistakable energy']],
  grrl:[['playful'],['psychedelic bubbles'],['bestie'],['friendship'],['being girls'],['chick flick'],['vintage filter']],
  smoke:[['wandering'],['narrow alleys'],['end of autumn'],['golden sunset'],['hope','vigorous hope'],['quiet love']],
  cactus:[['Dalian'],['so happy'],['Teacher Jin']],
  under:[['embrace'],['strobe-lit dance floor'],['Aftersun']],
  june:[['mother and son','the mother and her little boy'],['laughing'],['golden sunlight'],['Crystal Boys']]
};
/* where a line in a note meets a fact about something else: [star, to, her words, the fact] */
const MEETS = [
  ['dream','calif','Faye swaying','This is the song she was swaying to. It keeps playing in Chungking Express.'],
  ['nine','space','it sounds like dreaming','Beach House is one of the bands people call dream pop.'],
  ['nine','nights','passage of time','Vegyn worked on this one too. It changes halfway, from day into night.'],
  ['grrl','clueless','a blurry chick flick','This is one, from 1995, about girls and how they look after each other.'],
  ['smoke','smoke78','A golden sunset','Zhuang Nu’s words are set at sunset too. Teresa Teng sang them first.'],
  ['smoke','smalltown','narrow alleys','Zhuang Nu, who wrote these words, also wrote this one about a small town.'],
  ['under','losing','near the end of Aftersun','In the same film, Sophie sings this one at karaoke.'],
  ['june','satonoaki','the mother and her little boy','This is a mother and child too, one autumn night, waiting for the father to come home.']
];
Object.assign(SEED.stars,{woods:[-.12,-.86,.42,''],anti:[.2,-.8,-.5,''],sunset:[-.3,.3,-.86,'']});
SEED.links.push(['woods','anti','fact','The same singer']);
FIELDS.Music = ['Lyrics','Music','Producer','Album','Label','Language']; FIELDS.Screen.splice(2,0,'Language');
const KINDS = {Song:'Music',Album:'Music',Film:'Screen',Series:'Screen',Book:'Books',Person:'People',Game:'Games','Personal star':'Personal Stars'};
