/* Words of songs the app may read, and where they are from.
   Only words that are free to use: poems and songs printed before 1929. The words of newer songs belong to their writers,
   so for those there is no text here, and the app says nothing about what they sing of.
   A recording can change a line. That is why each entry names the printed words it holds, not the recording. */
const Lyrics = (() => {
  const all = new Map(), LICENCE = ['public-domain','user-provided','licensed'];
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0),16777619); return (h >>> 0).toString(36); };
  /* one record for one recording. Without a source and a licence it is not taken */
  function put(r) {
    if (!r || !r.workId || !r.text || !r.source || !LICENCE.includes(r.licence)) return null;
    const o = {recordingId:r.workId,language:'',sourceUrl:'',version:'original',...r,hash:hash(r.text),fetchedAt:r.fetchedAt || '2026-12-17',status:'available'}; all.set(o.workId,o); return o;
  }
  const PD = (workId,language,source,sourceUrl,text) => put({workId,language,source,sourceUrl,licence:'public-domain',version:'as printed',text});
  const song = (id,title,by,year,genre,more,line,aka = '') => { WORKS[id] = {id,title,by,year,kind:'Song',cat:'Music',genre:[genre],tags:[],more,out:null,line,aka,img:''}; };

  const DDYQ = {Album:'淡淡幽情',Language:'Mandarin'};
  song('ly-moon','但願人長久','Faye Wong','1995','Mandopop',{Lyrics:'Su Shi 蘇軾',Music:'Liang Hong-zhi 梁弘志',Album:'菲靡靡之音',Language:'Mandarin','First sung':'Teresa Teng, 1983'},'The words are a poem Su Shi wrote in 1076.','但愿人长久 王菲');
  song('ly-tower','獨上西樓','Teresa Teng','1983','Mandopop',{Lyrics:'Li Yu 李煜',...DDYQ},'The words are a poem by Li Yu, from the tenth century.','独上西楼 鄧麗君 邓丽君');
  song('ly-sorrow','幾多愁','Teresa Teng','1983','Mandopop',{Lyrics:'Li Yu 李煜',...DDYQ},'The words are a poem by Li Yu, from the tenth century.','几多愁 鄧麗君 邓丽君');
  song('ly-dusk','人約黃昏後','Teresa Teng','1983','Mandopop',{Lyrics:'Ouyang Xiu 歐陽修',...DDYQ},'The words are a poem by Ouyang Xiu, from the eleventh century.','人约黄昏后 鄧麗君 邓丽君');
  song('ly-rouge','胭脂淚','Teresa Teng','1983','Mandopop',{Lyrics:'Li Yu 李煜',...DDYQ},'The words are a poem by Li Yu, from the tenth century.','胭脂泪 鄧麗君 邓丽君');
  song('ly-farewell','送別','Chyi Yu','2020','Mandopop',{Lyrics:'Li Shutong 李叔同',Music:'John P. Ordway',Language:'Mandarin'},'Li Shutong wrote the words in 1915, to an American melody.','送别 齊豫 齐豫');
  song('ly-danny','Danny Boy','Johnny Cash','1965','Country',{Lyrics:'Frederic Weatherly',Album:'Orange Blossom Special',Language:'English'},'The words are from 1913.');
  song('ly-dreamer','Beautiful Dreamer','Roy Orbison','1963','Rock',{Lyrics:'Stephen Foster',Music:'Stephen Foster',Album:'In Dreams',Language:'English'},'Stephen Foster’s song was printed in 1864.');
  song('ly-water','The Water Is Wide','Karla Bonoff','1979','Folk rock',{Album:'Restless Nights',Language:'English'},'An old British folk song, printed in 1906.');
  song('ly-summer','In the Good Old Summertime','Nat King Cole','1963','Easy listening',{Lyrics:'Ren Shields',Music:'George Evans',Language:'English'},'The song is from 1902.');
  song('ly-sea','By the Beautiful Sea','Julie London','1959','Vocal jazz',{Lyrics:'Harold Atteridge',Music:'Harry Carroll',Language:'English'},'The song is from 1914.');
  song('ly-harvest','Shine On Harvest Moon','Leon Redbone','1976','Jazz',{Lyrics:'Jack Norworth',Music:'Nora Bayes, Jack Norworth',Album:'Double Time',Language:'English'},'The song is from 1908.');

  const WS = 'https://zh.wikisource.org/wiki/', WP = 'https://en.wikipedia.org/wiki/';
  PD('ly-moon','zh','Su Shi, 水調歌頭, 1076',WS + '水調歌頭_(明月幾時有)',`明月幾時有，把酒問青天
不知天上宮闕，今夕是何年
我欲乘風歸去
又恐瓊樓玉宇，高處不勝寒
起舞弄清影，何似在人間
轉朱閣，低綺戶，照無眠
不應有恨，何事長向別時圓
人有悲歡離合，月有陰晴圓缺，此事古難全
但願人長久，千里共嬋娟`);
  PD('ly-tower','zh','Li Yu, 相見歡, tenth century',WS + '相見歡_(無言獨上西樓)',`無言獨上西樓，月如鉤
寂寞梧桐深院鎖清秋
剪不斷，理還亂，是離愁
別是一般滋味在心頭`);
  PD('ly-sorrow','zh','Li Yu, 虞美人, tenth century',WS + '虞美人_(李煜)',`春花秋月何時了，往事知多少
小樓昨夜又東風，故國不堪回首月明中
雕欄玉砌應猶在，只是朱顏改
問君能有幾多愁，恰似一江春水向東流`);
  PD('ly-dusk','zh','Ouyang Xiu, 生查子, eleventh century',WS + '生查子_(歐陽修)',`去年元夜時，花市燈如晝
月上柳梢頭，人約黃昏後
今年元夜時，月與燈依舊
不見去年人，淚濕春衫袖`);
  PD('ly-rouge','zh','Li Yu, 相見歡, tenth century',WS + '相見歡_(林花謝了春紅)',`林花謝了春紅，太匆匆
無奈朝來寒雨晚來風
胭脂淚，相留醉，幾時重
自是人生長恨水長東`);
  PD('ly-farewell','zh','Li Shutong, 送別, 1915',WS + '送別',`長亭外，古道邊，芳草碧連天
晚風拂柳笛聲殘，夕陽山外山
天之涯，地之角，知交半零落
一壺濁酒盡餘歡，今宵別夢寒`);
  PD('ly-danny','en','Frederic Weatherly, 1913',WP + 'Danny_Boy',`Oh, Danny boy, the pipes, the pipes are calling
From glen to glen, and down the mountain side
The summer's gone, and all the roses falling
'Tis you, 'tis you must go and I must bide
But come ye back when summer's in the meadow
Or when the valley's hushed and white with snow
'Tis I'll be here in sunshine or in shadow
Oh, Danny boy, oh Danny boy, I love you so`);
  PD('ly-dreamer','en','Stephen Foster, 1864',WP + 'Beautiful_Dreamer',`Beautiful dreamer, wake unto me
Starlight and dewdrops are waiting for thee
Sounds of the rude world, heard in the day
Lull'd by the moonlight have all pass'd away
Beautiful dreamer, out on the sea
Mermaids are chaunting the wild lorelie`);
  PD('ly-water','en','Cecil Sharp, Folk Songs from Somerset, 1906',WP + 'The_Water_Is_Wide_(song)',`The water is wide, I cannot get o'er
And neither have I wings to fly
Give me a boat that will carry two
And both shall row, my love and I`);
  PD('ly-summer','en','Ren Shields, 1902',WP + 'In_the_Good_Old_Summer_Time',`In the good old summer time
In the good old summer time
Strolling through the shady lanes
With your baby mine
You hold her hand and she holds yours
And that's a very good sign
In the good old summer time`);
  PD('ly-sea','en','Harold Atteridge, 1914',WP + 'By_the_Beautiful_Sea_(song)',`By the sea, by the sea, by the beautiful sea
You and I, you and I, oh how happy we'll be
By the sea, by the sea, by the beautiful sea`);
  PD('ly-harvest','en','Jack Norworth, 1908',WP + 'Shine_On,_Harvest_Moon',`Shine on, shine on, harvest moon
Up in the sky
I ain't had no lovin'
Since April, January, June or July
Snow time ain't no time to stay
Outdoors and spoon
Shine on, shine on, harvest moon
For me and my gal`);

  /* a story with its people in it, for songs that name them. From the books themselves */
  WORKS['bk-romeo'] = {id:'bk-romeo',title:'Romeo and Juliet',by:'William Shakespeare',year:'1597',kind:'Book',cat:'Books',genre:['Tragedy'],tags:[],more:{Language:'English',Characters:'Romeo, Juliet, Mercutio, Tybalt'},out:null,line:'A play.',aka:'罗密欧与朱丽叶 羅密歐與茱麗葉',img:''};
  const pride = Object.values(WORKS).find(w => w.kind === 'Book' && w.title === 'Pride and Prejudice'); if (pride) pride.more = {...pride.more,Characters:'Elizabeth, Darcy, Bingley, Wickham'};
  const prince = Object.values(WORKS).find(w => w.kind === 'Book' && w.title === 'The Little Prince'); if (prince) prince.more = {...prince.more,Characters:'Little Prince, the Fox, the Rose'};

  return {put,get:id => all.get(id) || null,drop:id => all.delete(id),ids:() => [...all.keys()],hash};
})();
