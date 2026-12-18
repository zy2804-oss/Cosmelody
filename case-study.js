/* Public example knowledge, separate from the visitor's stars, notes and links. */
const CaseStudy = (() => {
  const sources = {
    recording:{label:'Official recording credits',url:'https://www.youtube.com/watch?v=aZ1hziFhj1o'},
    release:{label:'Original Fearless release',url:'https://www.youtube.com/watch?v=xjFj0xWCALc'},
    studio:{label:'MIX recording credits',url:'https://www.mixonline.com/recording/taylor-swift-love-story'},
    film:{label:'Film pressbook (synopsis and song credits)',url:'https://pad.mymovies.it/filmclub/2010/01/014/MyMovies.pdf'},
    soundtrack:{label:'IMDb soundtrack credits',url:'https://www.imdb.com/title/tt0892318/soundtrack/'},
    play:{label:'Folger Shakespeare Library',url:'https://www.folger.edu/explore/shakespeares-works/romeo-and-juliet/'},
    reference:{label:'Billboard review, October 11, 2008',url:'https://www.worldradiohistory.com/Archive-All-Music/Billboard/00s/2008/BB-2008-10-11.pdf#page=50'}
  };
  const specs = [
    ['song','sox13','Love Story','Taylor Swift','2008','Song','Music','Taylor Swift’s song from Fearless, in its original 2008 recording.',{Lyrics:'Taylor Swift',Music:'Taylor Swift',Producer:'Nathan Chapman, Taylor Swift',Album:'Fearless',Version:'Original recording (2008)',Language:'English'},['recording','release','studio']],
    ['taylor','pex0','Taylor Swift','Singer, songwriter and producer','','Person','People','The singer, sole songwriter and co-producer of the original Love Story recording.',{'Known for':'Singing, songwriting and producing'},['recording','release']],
    ['nathan','p-nathan-chapman','Nathan Chapman','Record producer','','Person','People','Producer of the original Love Story recording, alongside Taylor Swift.',{'Known for':'Producing Taylor Swift’s original recordings'},['recording','studio']],
    ['album','album-fearless-2008','Fearless','Taylor Swift','2008','Album','Music','Taylor Swift’s 2008 album, including the original recording of Love Story.',{Artist:'Taylor Swift',Version:'Original album (2008)',Includes:'Love Story',Language:'English'},['release']],
    ['film','letters-to-juliet-2010','Letters to Juliet','Gary Winick','2010','Film','Screen','A film about letters to Juliet in Verona and a search for a lost love. Its soundtrack includes Love Story.',{Director:'Gary Winick',Setting:'Verona, Italy','Song featured':'Love Story — Taylor Swift (original recording)',Language:'English'},['film','soundtrack']],
    ['play','bk-romeo','Romeo and Juliet','William Shakespeare','1597','Play','Books','Shakespeare’s tragedy of two young lovers from feuding families. First printed in 1597.',{Author:'William Shakespeare',Form:'Play',Language:'English',Characters:'Romeo, Juliet, Mercutio, Tybalt'},['play']],
    ['shakespeare','p-william-shakespeare','William Shakespeare','Playwright and poet','','Person','People','The playwright and poet who wrote Romeo and Juliet.',{'Known for':'Plays and poetry',Author:'Romeo and Juliet'},['play']]
  ];
  const nodes = {};
  for (const [key,fallback,title,by,year,kind,cat,line,more,refs] of specs) {
    const old = Object.values(WORKS).find(w => w.title === title && w.by === by && w.year === year && (w.kind === kind || key === 'play' && w.kind === 'Book'));
    const id = old?.id || fallback;
    WORKS[id] = {...(old || WORKS[id] || {}),id,title,by,year,kind,cat,line,more:{...(old?.more || {}),...more},
      genre:old?.genre || [],tags:old?.tags || [],img:old?.img || '',out:old?.out || null,
      src:Object.fromEntries(refs.map(k => [sources[k].label,sources[k].url])),caseKey:key};
    nodes[key] = id;
  }
  const edge = (from,to,type,label,forward,reverse,refs) => ({id:from+'-'+type+'-'+to,from:nodes[from],to:nodes[to],type,label,
    forward:{head:forward[0],say:forward[1]},reverse:{head:reverse[0],say:reverse[1]},
    sources:refs.map(k => sources[k]),status:'verified'});
  const edges = [
    edge('song','taylor','written_performed_by','Written and performed by',['The songwriter','She wrote both the words and music for Love Story.'],['A song she wrote','Taylor Swift wrote and performed Love Story.'],['recording']),
    edge('song','nathan','produced_by','Produced by',['The producer','Nathan Chapman produced the original recording with Taylor Swift.'],['A recording he produced','Nathan Chapman produced Love Story with Taylor Swift. He is not its songwriter.'],['recording','studio']),
    edge('song','album','appears_on','Appears on',['The album','The original recording appears on Taylor Swift’s 2008 album Fearless.'],['A song on this album','Love Story appears on the original 2008 album Fearless.'],['release']),
    edge('song','film','featured_in','Featured in',['On screen','This film features Love Story on its soundtrack.'],['Music in this film','The film features Taylor Swift’s original recording of Love Story, released before the film.'],['film','soundtrack']),
    edge('song','play','references','References',['Behind the lyrics','The song reimagines the lovers from Shakespeare’s play.'],['A new voice for the story','The song reimagines the lovers from Shakespeare’s play.'],['reference']),
    edge('play','shakespeare','written_by','Written by',['The playwright','William Shakespeare wrote Romeo and Juliet.'],['A play he wrote','William Shakespeare wrote Romeo and Juliet.'],['play']),
    edge('film','play','cultural_connection','Cultural connection',['The world of Juliet','The film follows letters to Juliet in Verona, rather than retelling the play.'],['Juliet in Verona','Letters to Juliet follows letters to Juliet in Verona, rather than retelling the play.'],['film','play']),
    edge('album','taylor','album_by','Album by',['The artist','Fearless is Taylor Swift’s original 2008 album.'],['An album she recorded','Taylor Swift recorded Fearless, released in 2008.'],['release'])
  ];
  const fold = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  function key(id) {
    const exact = Object.keys(nodes).find(k => nodes[k] === id); if (exact) return exact;
    const w = Store.work(id); if (!w) return null;
    return Object.keys(nodes).find(k => { const n = WORKS[nodes[k]]; return fold(w.title) === fold(n.title) && w.cat === n.cat &&
      (!n.year || String(w.year) === n.year) && (n.kind === 'Person' || fold(w.by) === fold(n.by)); }) || null;
  }
  function id(k) {
    if (Store.has(nodes[k])) return nodes[k];
    return Store.ids().find(i => key(i) === k) || nodes[k];
  }
  function around(source) {
    const k = key(source); if (!k) return [];
    const base = nodes[k], rows = edges.filter(e => e.from === base || e.to === base).map(e => {
      const reverse = e.to === base, target = reverse ? e.from : e.to, targetKey = Object.keys(nodes).find(k => nodes[k] === target);
      return {id:id(targetKey),...e[reverse ? 'reverse' : 'forward'],edge:e,reverse};
    });
    const order = k === 'song' ? ['film','play','taylor','nathan','album'] : [];
    return order.length ? rows.sort((a,b) => order.indexOf(key(a.id))-order.indexOf(key(b.id))) : rows;
  }
  /* The example on the first page: its words at the top left and its star on the map. Put away for now.
     Everything else about it stays. To bring it back, set this to true. */
  const featured = false;
  let touring = false;
  const sky = () => (!featured && !touring && !Store.s.drafts?.[id('song')]?.note) || Store.has(id('song')) ? [] : [{id:id('song'),p:[.32,.32,-.83]}];
  return {nodes,edges,sources,key,id,around,sky,featured,preview(on){touring=on;}};
})();

/* Browser history holds navigation only; journals remain in Store. */
const Journey = (() => {
  const states = new Map(); let path = [], back = '';
  const routeKey = r => r.view + (r.id ? '-'+r.id : '');
  function enter(next,prev,old) {
    if (prev && old) states.set(routeKey(prev),{scroll:old.el.scrollTop,side:old.el.querySelector('.side')?.scrollTop || 0,
      more:!old.el.querySelector('[data-more]')?.classList.contains('shut'),
      connections:old.el.querySelector('[data-list]')?.getAttribute('aria-expanded') === 'true',
      extra:old.el.querySelector('[data-case-more]')?.open,
      details:[...old.el.querySelectorAll('details')].map(d => d.open)});
    const route = routeKey(next), saved = history.state?.universeJourney;
    if (saved?.route === route) { path = saved.ids; back = saved.back; }
    else {
      back = prev ? routeKey(prev) : 'home';
      if (['star','explore','near'].includes(next.view)) {
        const at = path.indexOf(next.id);
        path = at >= 0 ? path.slice(0,at+1) : [...path,next.id];
      } else path = [];
      history.replaceState({...history.state,universeJourney:{route,ids:path,back}},'',location.href);
    }
  }
  function html(current) {
    return path.length ? `<nav class="case-path m" aria-label="Exploration path">${path.map((id,i) => `${i ? '<span aria-hidden="true">/</span>' : ''}<a href="#star-${esc(id)}"${id === current ? ' aria-current="page"' : ''}>${esc(T(id))}</a>`).join('')}</nav>` : '';
  }
  function restore(p,r) {
    const s = states.get(routeKey(r)); if (!s) return;
    const more = p.el.querySelector('[data-mo]'), fold = p.el.querySelector('[data-more]');
    if (more && fold && !fold.classList.contains('shut') !== s.more) more.click();
    const list = p.el.querySelector('[data-list]'); if (list && s.connections) list.click();
    const extra = p.el.querySelector('[data-case-more]'); if (extra) extra.open = !!s.extra;
    p.el.querySelectorAll('details').forEach((d,i) => { d.open = !!s.details?.[i]; });
    const side = p.el.querySelector('.side'); if (side) side.scrollTop = s.side;
    p.el.scrollTop = s.scroll;
  }
  return {enter,html,restore,get back(){return back;}};
})();

const Browse = (() => {
  const sources = refs => refs.map(s => ext(s.label,s.url)).join(' · ');
  const noteOf = id => Store.s.drafts?.[id]?.note || '';
  function keep(id) {
    if (Store.has(id)) return;
    const w = Store.work(id), draft = Store.s.drafts?.[id], later = Store.s.later.filter(l => l.id === id);
    Store.add(w,[],draft ? {...draft} : {}); if (Store.s.drafts) delete Store.s.drafts[id];
    const inserted = JSON.stringify(Store.s.stars[id]), token = Discovery.record('accept',id,cur.id);
    Sky.sync(); refreshTotal(); Store.write();
    Toast(w.title+' is in my universe',() => {
      if (JSON.stringify(Store.s.stars[id]) !== inserted || Store.near(id).length) return Toast('Your new notes and connections were kept. This star stays in your universe.');
      delete Store.s.stars[id];
      if (draft) (Store.s.drafts ||= {})[id] = draft;
      Store.s.later.push(...later.filter(l => !Store.s.later.some(x => x.id === l.id)));
      Patterns.undo(token); Store.write(); Sky.sync(); refreshTotal(); remake();
    });
    remake();
  }
  function actions(id) {
    return `<a class="u" href="#star-${esc(id)}">Open</a><a class="u" href="#explore-${esc(id)}">Explore</a>${Store.has(id) ? '<span class="m">In my universe</span>' : `<button data-case-save="${esc(id)}">${sign('plus')}Add</button>`}`;
  }
  function bind(root) { root.querySelectorAll('[data-case-save]').forEach(b => b.onclick = () => keep(b.dataset.caseSave)); }
  /* the sources are read on the star's own page. A card in Explore is for choosing where to go next */
  function relation(row,i,cited) {
    const w = Store.work(row.id), by = w.kind === 'Person' ? w.by : Store.by(row.id);
    return `<article class="way" data-case-target="${esc(row.id)}"><span class="m place"><b>0${i+1}</b> ${esc(row.head)}</span><h2><a href="#star-${esc(row.id)}">${esc(w.title)}</a></h2>${by ? `<span class="m">${esc(by)}</span>` : ''}<dl>${reasons({head:row.edge.label},w).map(([k,v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p><span class="m">Why this star?</span>${esc(row.say)}</p><div class="case-actions">${actions(row.id)}</div>${cited ? `<details class="case-source"><summary>Sources</summary><p>${sources(row.edge.sources)}</p><span class="m">${esc(row.reverse ? 'Reverse of: '+row.edge.label : row.edge.label)}</span></details>` : ''}</article>`;
  }
  function relations(id) { return CaseStudy.around(id).map((row,i) => relation(row,i,true)).join(''); }
  function connectionList(id) {
    return CaseStudy.key(id) ? `<details class="case-related"><summary>Explore connections (${CaseStudy.around(id).length})</summary><div>${relations(id)}</div></details>` : '';
  }
  function starHTML(r) {
    const w = Store.work(r.id), [a,b] = shape(w);
    return `<figure class="spot" style="width:${a}px;height:${b}px">${coverImg(r.id,'width:100%;height:100%','cover',w.title)}</figure><div class="side on">${Journey.html(r.id)}<section><div class="row m"><span>${esc(Names.kind(w.kind))}</span><a class="u" href="#explore-${esc(r.id)}" data-tutorial="explore">Explore</a><button data-case-save="${esc(r.id)}">Add to my universe</button></div>${H1(w.title,88,'huge')}<div class="row">${esc(Store.by(r.id))}${Music.links(w).map(l => ext(...l)).join('')}<button class="m" data-mo>Show less</button></div><div class="fold" data-more><div><div class="facts">${Object.entries(w.more || {}).filter(([,v]) => v).map(([k,v]) => `<div><span class="m">${esc(Names.field(k))}</span><span>${esc(v)}</span></div>`).join('')}</div><p class="m case-description">${esc(w.line)} ${Facts.from(w)}</p></div></div></section>

      <section class="note" aria-label="My Notes" data-tutorial="note"><div class="mod"><label class="h2" for="note">${sign('pen')}My Notes</label><span class="m" role="status" data-draft-status></span></div><div class="leaf"><div class="paper"><textarea id="note" placeholder="Write something about this memory…"></textarea></div></div><p class="m case-description">Your note stays on this device. You can write without adding this star to your universe.</p>${MUSE}</section>${connectionList(r.id)}</div>`;
  }
  function starMount(p,r) {
    bind(p.el); const more = p.el.querySelector('[data-mo]'), fold = p.el.querySelector('[data-more]');
    more.onclick = () => { const shut = fold.classList.toggle('shut'); more.textContent = shut ? 'Show more' : 'Show less'; };
    muse(p.el,ASK[Store.work(r.id).cat] || ASK['Personal Stars']);
    const ta = p.el.querySelector('#note'), status = p.el.querySelector('[data-draft-status]');
    ta.value = noteOf(r.id); status.textContent = ta.value ? 'Saved' : '';
    ta.oninput = () => { (Store.s.drafts ||= {})[r.id] = {...Store.s.drafts[r.id],note:ta.value,noteAt:Date.now()}; status.textContent = Store.write() ? 'Saved' : 'Kept until you close this page'; };
    p.el.dataset.caseNode = CaseStudy.key(r.id) || r.id;
  }
  function savedMount(p,r) {
    p.el.dataset.caseNode = CaseStudy.key(r.id) || r.id;
    if (!CaseStudy.key(r.id)) return;
    p.el.querySelector('.side').insertAdjacentHTML('afterbegin',Journey.html(r.id));
    p.el.querySelector('.side').insertAdjacentHTML('beforeend',connectionList(r.id));
    p.el.querySelector('.note').dataset.tutorial = 'note'; bind(p.el);
  }
  function exploreHTML(r) {
    const rows = CaseStudy.around(r.id), first = rows.slice(0,3), rest = rows.slice(3);
    return `<section class="ways case-ways on" data-case-node="${esc(CaseStudy.key(r.id))}">${Journey.html(r.id)}<div class="row"><h1 class="case-heading">${esc(T(r.id))}</h1><span class="m">${plural(rows.length,'connection')}</span></div>${CaseStudy.key(r.id) === 'song' ? '<p class="case-tagline">Start with a song. See where it takes you.</p>' : ''}<div class="three">${first.map((row,i) => relation(row,i)).join('')}</div>${rest.length ? `<details data-case-more class="case-more"><summary>More connections (${rest.length})</summary><div class="three">${rest.map((r,i) => relation(r,i+3)).join('')}</div></details>` : ''}</section>`;
  }
  function exploreMount(p,r) {
    bind(p.el);
    // These are public knowledge edges, never user links or positive feedback.
    Sky.offer(CaseStudy.around(r.id).slice(0,3).map(row => ({...row,via:[]})),{compact:true});
    p.leave = () => Sky.offer([]);
  }
  return {keep,actions,starHTML,starMount,savedMount,exploreHTML,exploreMount};
})();

/* Stage only the existing note field. Store.write is the journal's synchronous
   persistence boundary. A failed write must not leak into later autosaves. */
const IntroNote = {
  commit(id,original,text) {
    if (!text.trim()) return 'Add a thought or choose Skip for now.';
    const state = Store.s, saved = Store.has(id);
    const table = saved ? state.stars : state.drafts || {};
    const previous = table[id];
    if ((previous?.note || '') !== original) {
      return 'This note changed. Copy your text before reopening the star.';
    }
    const created = !saved && !state.drafts;
    if (created) state.drafts = table;
    // Keep live star objects intact for the existing note editor.
    const row = table[id] ||= {};
    const old = {note:row.note,noteAt:row.noteAt};
    if (text !== original) Object.assign(row,{note:text,noteAt:Date.now()});
    if (Store.write()) return '';
    if (!previous) delete table[id];
    else for (const field of Object.keys(old)) {
      if (old[field] === undefined) delete row[field];
      else row[field] = old[field];
    }
    if (created) delete state.drafts;
    return 'Couldn’t save. Your text is still here. Try again.';
  }
};

/* The original album cuts are available for the writing exercise and for
   reopening its notes, independently of the visitor's saved stars. */
const NoteSongs = (() => {
  const tracks = [
    ['fearless-belong','You Belong With Me'],
    ['fearless-white-horse','White Horse'],
    ['fearless-fifteen','Fifteen'],
    ['fearless-hey-stephen','Hey Stephen'],
    ['fearless-breathe','Breathe']
  ];
  function register() {
    for (const [id,title] of tracks) WORKS[id] ||= {
      id,title,by:'Taylor Swift',kind:'Song',cat:'Music',year:'2008',
      genre:['Country pop'],tags:[],img:'',out:null,aka:'',
      more:{Album:'Fearless',Version:'Original album (2008)',Language:'English'},
      line:'A track from Taylor Swift’s 2008 album Fearless.'
    };
  }
  function choices(source,visible) {
    const from = Store.work(source), list = [], seen = new Set();
    const add = (id,why) => {
      const w = Store.work(id);
      if (!w || w.kind!=='Song' || id===source || Store.has(id) || seen.has(id)) return;
      seen.add(id); list.push({id,why,via:[]});
    };
    if (CaseStudy.key(source)==='song') {
      register();
      for (const [id] of tracks.slice(0,2)) add(id,'From Fearless, the same 2008 album as Love Story.');
      add('cruel','Another song performed by Taylor Swift, from her 2019 album Lover.');
      for (const [id] of tracks.slice(2)) add(id,'Also on the original 2008 album Fearless.');
    } else {
      for (const id of visible) add(id,'From your Explore results.');
      if (from.by==='Taylor Swift') register();
      for (const w of Object.values(WORKS)) {
        if (w.by && w.by===(from.kind==='Person'?from.title:from.by)) add(w.id,'Also by '+w.by+'.');
      }
      if (list.length<3) for (const item of Discovery.order(source)) add(item.id,item.say || 'From your Explore results.');
      for (const w of Object.values(WORKS)) {
        const genre = from.genre?.find(g=>w.genre?.includes(g));
        if (genre) add(w.id,'Also in '+genre+'.');
        if (from.year && from.year===w.year) add(w.id,'From the same year as '+from.title+'.');
      }
    }
    return list.slice(0,3);
  }
  return {register,choices};
})();
