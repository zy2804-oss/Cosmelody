/* Pages. Each one gives: html, the place the camera stands, and where it keeps a star's cover. */
const $ = (s,r = document) => r.querySelector(s), $$ = (s,r = document) => [...r.querySelectorAll(s)], esc = s => String(s ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isZh = s => /[㐀-鿿]/.test(s), T = id => Store.work(id).title, go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
const plural = (n,w) => n + ' ' + w + (n === 1 ? '' : 's'), size = (t,b = 88) => Math.round(t.length > 24 ? b*.5 : t.length > 17 ? b*.64 : t.length > 13 ? b*.78 : b);
const H1 = (t,b,cls = '') => `<h1 class="${cls}${isZh(t) ? ' zh' : ''}" style="font-size:min(${size(t,b)}px,${t.length > 17 ? 12 : 17}vw)">${esc(t)}</h1>`;
/* a cover's natural shape on a star page */
/* a category as it is written in the address: #cat-personal-stars */
const slug = c => c.toLowerCase().replace(/ /g,'-');
const shape = w => w.cat === 'Personal Stars' ? [300,200] : w.cat === 'Games' || w.kind === 'Label' || w.kind === 'Radio' ? [300,169] : w.cat === 'Books' ? [184,278] : w.cat === 'Screen' ? [208,258] : [232,232];
const coverImg = (id,style = '',cls = 'cover',alt = '') => `<img class="${cls}" data-cover="${esc(id)}" src="${esc(Store.cover(id))}" alt="${esc(alt)}" style="object-position:${Store.work(id).pos || '50% 50%'};${style}">`;
const ext = (n,h,c = 'u') => /^https:\/\//.test(h) ? `<a class="${c}" href="${esc(h)}" target="_blank" rel="noopener">${esc(n)} ↗</a>` : '';
const COPYRIGHT = (home = false) => `<${home ? 'div' : 'footer'} class="copyright${home ? ' home-copyright' : ''}"><p>© 2026 Cosmelody. Created by Korina Xiang, June Yang, Qilin Chen, and Yifei Zhu.</p><p>All rights reserved for original project content. Third-party music, artwork, images, and other materials belong to their respective copyright holders.</p></${home ? 'div' : 'footer'}>`;

/* one set of line drawings, all on the same 24 square with the same stroke. They never stand in for a name: the words or a label say it */
const SIGN = {pen:'M4 20h16M6 16l.8-3.2L16.6 3a1.9 1.9 0 0 1 2.7 2.7L9.4 15.4z',pencil:'M4 20l1-4.2L16.4 4.4a2 2 0 0 1 2.9 0l.3.3a2 2 0 0 1 0 2.9L8.2 19zM14.5 6.5l3 3',plus:'M12 5v14M5 12h14',link:'M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8',spark:'M12 4l1.7 5.3L19 11l-5.3 1.7L12 18l-1.7-5.3L5 11l5.3-1.7zM19 3v4M21 5h-4',again:'M20 11a8 8 0 1 0-2.3 6.6M20 5v6h-6',renew:'M4 11a8 8 0 0 1 13.7-4.6L20 8.5M20 4v4.5h-4.5M20 13a8 8 0 0 1-13.7 4.6L4 15.5M4 20v-4.5h4.5',camera:'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z',bookmark:'M7 4h10v16l-5-4-5 4z',hidden:'M4 4l16 16M9.5 5.4A9.6 9.6 0 0 1 12 5c5 0 8.300 4.200 9.300 7-.4 1.100-1.200 2.500-2.500 3.800M6.200 7.400C4.400 8.700 3.200 10.600 2.700 12c1 2.800 4.300 7 9.300 7 1.700 0 3.200-.5 4.500-1.200'};
const sign = n => `<svg data-sign class="sign" aria-hidden="true" viewBox="0 0 24 24"><path d="${SIGN[n]}"/></svg>`;
/* what a source writes when it has nothing. What the visitor typed is never judged by this */
const blank = v => v == null || (Array.isArray(v) ? !v.some(x => !blank(x)) : /^\s*(?:|n\/?a|not found|not available|unknown|none|null|undefined|tbd|[-–—?]+)\s*$/i.test(String(v)) && v !== 0);

const Toast = (() => { const el = $('#toast'); let timer, since = 0, left = 0, begun = 0; const run = () => { clearTimeout(timer); begun = performance.now(); timer = setTimeout(() => el.classList.remove('on'),left); }, wait = () => { clearTimeout(timer); left = Math.max(1500,left-(performance.now()-begun)); }; el.addEventListener('pointerenter',wait); el.addEventListener('pointerleave',run); el.addEventListener('focusin',wait); el.addEventListener('focusout',run); addEventListener('hashchange',() => { if (performance.now()-since > 2500) el.classList.remove('on'); }); return (text,undo,label = 'Undo') => { since = performance.now(); clearTimeout(timer); el.innerHTML = `<span>${esc(text)}</span>${undo ? `<button class="u">${esc(label)}</button>` : ''}`; if (undo) $('button',el).onclick = () => { el.classList.remove('on'); undo(); }; el.classList.add('on'); left = undo ? (label === 'Undo' ? 6500 : 12000) : 3600; run(); }; })();

let cur = null, page = null, trail = [];
const refreshTotal = () => $('#total').textContent = Object.keys(Store.s.stars).length;
const typist = (el,lines,on) => { if (Sky.still.matches) { el.textContent = lines[0]; return () => {}; } let n = 0, at = lines[0].length, way = -1, t; el.textContent = lines[0]; const tick = () => { let w = 70; if (on() && !document.hidden) { at += way; if (way < 0 && at <= 0) { at = 0; way = 1; n = (n+1)%lines.length; w = 350; } else if (way > 0 && at >= lines[n].length) { way = -1; w = 2500; } else if (way < 0) w = 24; el.textContent = lines[n].slice(0,at); } t = setTimeout(tick,w); }; t = setTimeout(tick,2500); return () => clearTimeout(t); };

const PAGES = {}, RELATION = {mine:'My memory',fact:'Fact',guess:'Suggested'};
/* ------------------------------------------------------------------ home: all stars, one in focus, or one category */
PAGES.home = {
  bg:'home', nav:'home', close:null,
  html:() => `${CaseStudy.featured ? `<section class="case-start on" aria-label="Featured exploration" data-tutorial="love-story"><span class="m">Featured example</span><p class="m">Start with a song. See where it takes you.</p><a href="#near-${CaseStudy.id('song')}" data-case-node="song">Love Story <span class="m">Taylor Swift · 2008 · Original recording</span></a></section>` : ''}<section class="tag" aria-label="Star in focus" aria-live="polite"></section><section class="kind" aria-label="One category" hidden></section><p class="relation" role="status" data-relation></p>
<nav class="sr" aria-label="All stars">${[...Store.ids(),...CaseStudy.sky().map(n => n.id)].map(id => `<a href="#near-${id}">${esc(T(id))}</a>`).join('')}</nav>
<footer class="foot"><p class="counts"><span><b data-n></b><i data-nw style="font-style:normal"></i></span><span><b data-l></b><i data-lw style="font-style:normal"></i></span></p>
<div class="cats on">${CATS.map(c => `<button data-cat="${c}" aria-pressed="false">${esc(Names.cat(c))}</button>`).join('')}</div>
<div class="tools on">
<input type="range" min="60" max="220" value="100" aria-label="Zoom"><button data-re class="away">Recenter</button><button data-pause>Pause</button></div></footer>`,
  mount(p,r) {
    const el = p.el, range = $('input[type=range]',el);
    $$('[data-cat]',el).forEach(b => b.onclick = () => go(cur.view === 'cat' && cur.id === slug(b.dataset.cat) ? 'home' : 'cat-' + slug(b.dataset.cat)));
    $('.sr',el).addEventListener('click',event => {
      const link = event.target.closest('a');
      if (!link || cur.view !== 'cat') return;
      event.preventDefault();
      this.tap(link.hash.slice(6));
    });
    /* Recenter is only there once the sky has been moved */
    p.off = setInterval(() => $('[data-re]',el).classList.toggle('away',!Sky.moved()),300); const say = $('[data-relation]',el); Sky.online = l => { say.classList.toggle('on',!!l); if (!l) { say.textContent = ''; return; } say.innerHTML = `<b>${esc(T(l.a))}</b> <span class="m">and</span> <b>${esc(T(l.b))}</b><span class="rel ${l.k}">${RELATION[l.k]}</span>${l.why ? `<span class="why-line">${esc(l.why)}</span>` : ''}`; };
    p.leave = () => { clearInterval(p.off); Sky.hushLine(); Sky.online = null; }; range.oninput = () => { Sky.hushLine(); Sky.zoom(range.value/100); }; Sky.onzoom = z => range.value = z*100;
    $('[data-re]',el).onclick = () => { range.value = 100; go('home'); Sky.home(); }; $('[data-pause]',el).onclick = e => { Sky.S.paused = !Sky.S.paused; e.currentTarget.textContent = Sky.S.paused ? 'Play' : 'Pause'; };
    $('[data-pause]',el).textContent = Sky.S.paused ? 'Play' : 'Pause'; Sky.setTag($('.tag',el)); p.first = true; this.update(p,r); Move.rise($$('.foot>*',el),introDelay,90);
  },
  camera(r,o) {
    const saved = r.camera;
    const zoom = saved?.zoom ?? (['home','cat'].includes(Sky.S.place) ? Sky.S.zoom : 1);
    const cat = r.view === 'cat' ? CATS.find(c => slug(c) === r.id) : null;
    Sky.go(cat ? 'cat' : 'home', {...o, cat, focus:r.view === 'near' ? r.id : null, saved});
    Sky.zoom(zoom);
  },
  update(p,r) {
    const el = p.el, tag = $('.tag',el), kind = $('.kind',el), cat = r.view === 'cat' ? CATS.find(c => slug(c) === r.id) : null, ids = [...Store.ids(),...CaseStudy.sky().map(n => n.id)].filter(id => !cat || Store.work(id).cat === cat), nl = Store.s.links.length;
    const start = $('.case-start',el); if (start) start.hidden = r.view !== 'home';
    Move.tick($('[data-n]',el),Store.ids().length+CaseStudy.sky().length); Move.tick($('[data-l]',el),nl); $('[data-nw]',el).textContent = Store.ids().length+CaseStudy.sky().length === 1 ? 'star' : 'stars'; $('[data-lw]',el).textContent = nl === 1 ? 'connection' : 'connections'; $$('[data-cat]',el).forEach(b => b.setAttribute('aria-pressed',String(b.dataset.cat === cat))); $('input[type=range]',el).value = Sky.S.zoom*100;
    if (r.view === 'near') { const id = r.id, w = Store.work(id), n = CaseStudy.key(id) ? CaseStudy.around(id).length : Store.near(id).length, [a,b] = shape(w); tag.hidden = false; tag.removeAttribute('data-set');
      tag.innerHTML = `${Store.cover(id) ? `<a class="on" href="#star-${id}" aria-label="Open this star" style="flex:none">${coverImg(id,`width:${Math.min(236,Math.round(168*a/b))}px`)}</a>` : ''}<div class="on"><h1 class="${isZh(w.title) ? 'zh' : ''}" style="font-size:${w.title.length > 12 ? 48 : 68}px">${esc(w.title)}</h1>${Store.by(id) ? `<span class="m">${esc(Store.by(id))}</span><br>` : ''}<span class="m">${plural(n,'connection')}</span><span style="display:flex;gap:28px;line-height:44px;height:34px"><a class="u" href="#star-${id}">Open</a><a class="u" href="#explore-${id}">Explore</a></span></div>`;
      const d = p.first && page === null ? 520 : 260; Move.title($('h1',tag),d); Move.rise($$('div>span',tag),d+70,50);
    } else { tag.hidden = true; tag.innerHTML = ''; }
    if (cat) { kind.hidden = false; kind.className = 'kind on'; kind.innerHTML = `<h1>${esc(Names.cat(cat))}</h1><div>${ids.map(id => `<div class="one" data-id="${id}"><button aria-pressed="false"><b>${esc(T(id))}</b><span>${esc(Store.by(id))}</span></button></div>`).join('') || `<p style="font-size:20px;letter-spacing:-.03em;line-height:28px">No ${cat.toLowerCase()} here yet.</p><a class="u l44" href="#add${cat === 'Personal Stars' ? '-personal' : ''}">${cat === 'Personal Stars' ? 'Make the first one' : 'Add the first one'}</a>`}</div>${cat === 'Personal Stars' && ids.length ? '<a class="u l44" href="#add-personal" style="align-self:flex-start">Make a personal star</a>' : ''}<a class="m" href="#home" style="align-self:flex-start">Show all stars</a>`;
      const list = $('div',kind);
      function bindRow(row) {
        const button = $('button',row);
        button.onclick = () => PAGES.home.tap(row.dataset.id);
        button.onpointerenter = event => {
          if (event.pointerType !== 'touch') Sky.S.hover = row.dataset.id;
        };
        button.onpointerleave = () => Sky.S.hover = null;
        button.onfocus = () => { if (button.matches(':focus-visible')) Sky.S.hover = row.dataset.id; };
        button.onblur = () => Sky.S.hover = null;
      }
      p.peek = id => {
        Sky.S.peek = id;
        Sky.S.hover = null;
        kind.classList.toggle('picked',Boolean(id));
        $('.outside',list)?.remove();
        if (id && !ids.includes(id)) {
          list.insertAdjacentHTML('afterbegin', `<div class="one outside" data-id="${esc(id)}"><button><b>${esc(T(id))}</b><span>${esc(Names.cat(Store.work(id).cat))}</span></button></div>`);
          bindRow(list.firstElementChild);
        }
        for (const row of $$('.one',list)) {
          const selected = row.dataset.id === id;
          row.classList.toggle('sel',selected);
          $('button',row).setAttribute('aria-pressed',String(selected));
          $('a',row)?.remove();
          if (selected) row.insertAdjacentHTML('beforeend',`<a class="u" href="#star-${esc(id)}">Open</a>`);
        }
      };
      $$('.one',kind).forEach(bindRow);
      p.peek(Sky.S.peek || null);
      Move.title($('h1',kind),120); Move.rise($$('.one,.kind>div>p,.kind>div>a,.kind>a',kind.parentNode),260,45);
    } else { kind.hidden = true; kind.innerHTML = ''; }
    p.first = false;
  },
  tap(id) {
    if (cur.view === 'cat') {
      if (id && id === Sky.S.peek) go('star-' + id);
      else page.peek(id || null);
    } else if (id) {
      go((cur.view === 'near' && cur.id === id ? 'star-' : 'near-') + id);
    } else if (cur.view === 'near') go('home');
  },
  slot:(p,id) => $('.tag [data-cover="' + id + '"]',p.el)
};
let introDelay = 120;

/* ------------------------------------------------------------------ star page */
const LONG = 420;
/* a question to start from. It belongs to the page, not to the note, so it is quieter than what is written */
const MUSE = `<div class="muse"><div class="m"><span>${sign('spark')}A little inspiration</span><button data-q aria-label="Another prompt" title="Another prompt">${sign('again')}</button></div><p data-ask></p></div>`;
/* pressing for another question leaves the note as it is: the cursor, what is selected, and what is not saved yet */
const muse = (root,list,at = 0) => { const p = $('[data-ask]',root), b = $('[data-q]',root); let n = at; p.textContent = list[n%list.length]; b.onpointerdown = e => e.preventDefault(); b.onclick = () => { n = (n+1)%list.length; Fx.turn(b); Fx.replace(p,list[n]); }; return {get at() { return n; },to(l) { list = l; p.textContent = l[n%l.length]; }}; };
PAGES.star = {
  bg:'detail', nav:'home', scrollNarrow:true, ok:r => !!Store.work(r.id),
  cover:id => { const w = Store.work(id), [a,b] = shape(w); return [a,b,w.cat === 'Personal Stars' ? 46 : 8]; },
  camera(r,o) { Sky.go('star',{...o,focus:r.id,lock:true,cover:Store.cover(r.id) || Store.work(r.id).cat === 'Personal Stars' ? this.cover(r.id) : [60,60,6]}); Sky.S.lit = Math.min(1,(Store.s.stars[r.id]?.note || Store.s.drafts?.[r.id]?.note || '').length/170); },
  html(r) {
    if (!Store.has(r.id)) return Browse.starHTML(r);
    const id = r.id, w = Store.work(id), [a,b] = shape(w), c = Store.cover(id), th = w.cat === 'Personal Stars', pic = `<input class="sr" type="file" accept="image/*">`;
    return `<figure class="spot" style="width:${a}px;height:${b}px">${c ? coverImg(id,'width:100%;height:100%','cover',w.title) : th ? `<label class="blank" style="width:100%;height:100%"><span class="lone">${sign('camera')}Add photo</span>${pic}</label>` : ''}${c && th ? `<label class="under u">Edit photo${pic}</label>` : ''}</figure>
<div class="side on"><section><div class="fold fade" data-rest><div><div data-up style="display:flex;justify-content:space-between;gap:24px" class="m"><span>${esc(Names.kind(w.kind))}</span><span style="display:flex;gap:28px"><button class="quiet" data-del>Delete</button><a class="u" style="color:var(--t)" href="#explore-${id}">Explore</a></span></div>${H1(w.title,88,'huge')}<div data-up data-meta style="display:flex;flex-wrap:wrap;gap:4px 28px"></div><div class="fold" data-more><div></div></div></div></div>
<div class="fold shut" data-small><div style="display:flex;align-items:baseline;justify-content:space-between;gap:24px"><h1 class="${isZh(w.title) ? 'zh' : ''}" style="margin:0;font-size:34px;line-height:1.25;letter-spacing:-.06em">${esc(w.title)}</h1><button data-shut>Done</button></div></div></section>
<section class="connections" aria-label="Connections" data-up></section>
<section class="note" data-up aria-label="My Notes"><div class="mod"><label class="h2" for="note">${sign('pen')}My Notes</label><span class="m" role="status" data-saved></span></div><div class="leaf"><div class="paper"><div aria-hidden="true"></div><textarea id="note" spellcheck="false" placeholder="Write something about this memory…"></textarea></div></div><button class="u" data-open style="line-height:32px;margin-top:8px" hidden>Read more</button><p class="m" data-hint style="margin-top:6px"></p>${MUSE}</section>
<section class="words fade" data-up aria-label="Keywords"></section></div>`;
  },
  mount(p,r) {
    if (!Store.has(r.id)) return Browse.starMount(p,r);
    const id = r.id, el = p.el, st = Store.s.stars[id], w = Store.work(id), side = $('.side',el), ta = $('textarea',el), ink = $('.paper>div',el), paper = $('.paper',el), ask = ASK[w.cat] || ASK['Personal Stars'];
    let editWords = false, editMore = false, more = true, full = false, allWords = false, looking = false, failed = false, read = Mind.words(id), reading = false, told = '', timer;
    const genres = () => [...w.genre.filter(g => !st.gDrop.includes(g)),...st.gAdd];
    /* what is really known. A field without a value takes its name, its place and its button with it. What the visitor typed always counts */
    const known = () => { const keys = [...new Set([...Object.keys(w.more),...FIELDS[w.cat]])].filter(k => !(k === 'Director, writer' && w.more.Director && !st.cr[k])); return Names.once(keys.map(k => [k,k in st.cr ? String(st.cr[k]).trim() : blank(w.more[k]) ? '' : String(w.more[k])])); };
    const shown = () => known().filter(([,v]) => v).length + (w.cat !== 'Personal Stars' && genres().length ? 1 : 0);
    const meta = () => { const parts = [Store.by(id) && `<span>${esc(Store.by(id))}</span>`,w.cat !== 'Personal Stars' && genres().length && `<span class="m">${esc(Names.genres(genres()).join(', '))}</span>`,...Music.links(w).map(l => ext(...l)),(shown() || editMore) && `<button class="m" data-mo style="margin-left:auto">${more ? 'Show less' : 'Show more'}</button>`]; $('[data-meta]',el).innerHTML = parts.filter(Boolean).join(''); const b = $('[data-mo]',el); if (b) b.onclick = () => { more = !more; details(); $('[data-more]',el).classList.toggle('shut',!more); meta(); if (more) Move.rise($$('.facts>div,[data-ft]',el),60,30); }; if (!b && !more) { more = true; $('[data-more]',el).classList.remove('shut'); } };
    const details = () => {
      const box = $('[data-more]>div',el), theme = w.cat === 'Personal Stars', fields = known(), list = editMore ? fields : fields.filter(([,v]) => v), field = (k,v) => `<div><span class="m">${esc(Names.field(k))}</span>${editMore ? `<input class="ed" data-k="${esc(k)}" aria-label="${esc(Names.field(k))}" value="${esc(v)}">` : k === 'My edition' ? `<button data-eds>${esc(v)}</button>` : `<span>${esc(v)}</span>`}</div>`;
      const genre = theme || !(editMore || genres().length) ? '' : `<div role="group" aria-label="Genre"><span class="m">Genre</span>${editMore ? genres().map(g => `<span class="chip">${esc(Names.genre(g))}<button data-gd="${esc(g)}" aria-label="Remove ${esc(Names.genre(g))}">×</button></span>`).join('') + '<form data-gf style="display:flex;gap:12px;padding-top:4px"><input class="ed" placeholder="Add my own" aria-label="Add my own genre"><button>Add</button></form>' : `<span>${esc(Names.genres(genres()).join(', '))}</span>`}</div>`;
      const about = [esc(w.line),Facts.from(w)].filter(Boolean).join(' '), books = w.kind === 'Book' && !editMore && !fields.some(([k,v]) => k === 'My edition' && v);
      box.innerHTML = `${genre || list.length ? `<div class="facts">${genre}${list.map(f => field(...f)).join('')}</div>` : ''}<div data-edbox hidden style="margin-top:20px"></div><div data-ft class="m" style="display:flex;flex-wrap:wrap;gap:8px 24px;margin-top:18px">${about ? `<span style="flex:1 1 260px">${about}</span>` : ''}<span style="display:flex;flex-wrap:wrap;gap:8px 24px;margin-left:auto">${looking ? '<span role="status" style="color:var(--glow)">Looking up details</span>' : failed ? '<span role="alert">Couldn’t load details.</span><button data-look style="color:var(--t)">Try again</button>' : !theme && w.at !== 'hand' && !CaseStudy.key(id) ? '<button data-look>Look up again</button>' : ''}${books ? '<button data-eds>Choose my edition</button>' : ''}<button data-ed style="color:var(--t)">${editMore ? 'Done' : sign('pencil') + 'Edit Details'}</button></span></div>`;
      $$('[data-k]',box).forEach(i => i.oninput = () => { st.cr[i.dataset.k] = i.value; Store.save(); }); $$('[data-gd]',box).forEach(b => b.onclick = () => { const g = b.dataset.gd; st.gAdd.includes(g) ? st.gAdd = st.gAdd.filter(x => x !== g) : st.gDrop.push(g); Store.save(); details(); meta(); });
      const eds = $('[data-eds]',box); if (eds) eds.onclick = () => Facts.choose($('[data-edbox]',box),w,e => { const undo = Store.snapshot(); st.photo = e.img; st.cr['My edition'] = e.label; if (e.publisher) st.cr.Publisher = e.publisher; Store.save(); remake(); Toast('This is my edition now',() => { undo(); remake(); }); });
      const f = $('[data-gf]',box); if (f) f.onsubmit = e => { e.preventDefault(); const v = $('input',f).value.trim(); if (v) { st.gAdd.push(v); st.gDrop = st.gDrop.filter(x => x !== v); Store.save(); details(); meta(); $('[data-gf] input',box).focus(); } };
      $('[data-ed]',box).onclick = () => { editMore = !editMore; details(); meta(); };
      const lk = $('[data-look]',box); if (lk) lk.onclick = async () => { if (looking) return; looking = true; failed = false; details(); try { await enrich(id,true); } catch (e) { if (e.message === 'unknown') Toast('No source could be matched to this one for certain'); else failed = true; } looking = false; if (el.isConnected) { details(); meta(); } };
    };
    const live = () => read.filter(k => !st.removed.includes(k.label));
    const inkIn = () => { const t = st.note, fresh = Mind.words(id).map(k => k.label).join('|') !== read.map(k => k.label).join('|'); let at = 0, h = ''; if (!fresh) for (const k of live()) { if (k.at < at) continue; h += esc(t.slice(at,k.at)) + '<u>' + esc(t.slice(k.at,k.at+k.len)) + '</u>'; at = k.at+k.len; } ink.innerHTML = h + esc(t.slice(at)) + '​'; return fresh; };
    const words = focus => {
      const sec = $('.words',el), fresh = inkIn(), all = [...live().map(k => ({t:st.renamed[k.label] ?? k.label,set:v => st.renamed[k.label] = v,drop:() => st.removed.push(k.label)})),...st.added.map((a,i) => ({t:a,set:v => st.added[i] = v,drop:() => st.added.splice(i,1)}))], cut = !editWords && !allWords && all.length > 9, list = cut ? all.slice(0,8) : all;
      sec.innerHTML = `<div class="m" style="display:flex;gap:24px"><h2>Keywords from my note</h2><button data-fr style="margin-left:auto;${fresh ? 'color:var(--t)' : reading ? 'color:var(--glow)' : ''}" ${reading ? 'disabled' : ''}>${reading ? 'Reading my note' : told ? told : fresh ? 'Note changed, refresh' : 'Refresh'}</button>${editWords ? '' : `<button data-aw style="color:var(--t)">${sign('plus')}Add Keyword</button>`}<button data-ew style="color:var(--t)">${editWords ? 'Done' : 'Edit'}</button></div><div class="list">${editWords ? list.map((k,i) => `<span class="chip"><input data-w="${i}" aria-label="Keyword" value="${esc(k.t)}" style="width:${Math.max(3,k.t.length+1)}ch"><button data-x="${i}" aria-label="Remove ${esc(k.t)}">×</button></span>`).join('') + '<form style="display:flex;gap:12px"><input class="ed" style="width:130px" placeholder="Add my own" aria-label="Add my own keyword"><button>Add</button></form>' : list.map(k => `<u>${esc(k.t)}</u>`).join('') + (cut ? `<button class="m" data-all>and ${all.length-8} more</button>` : '') || '<span class="m" style="font-size:15px">They appear here as you write.</span>'}</div>`;
      $('[data-fr]',sec).onclick = async () => {
        const was = read.map(k => k.label).join('|'), show = say => { told = say; words(); Move.rise($$('.list>*',sec),0,30); if (say) setTimeout(() => { told = ''; if (el.isConnected) words(); },2600); };
        if (st.note.trim() && Mind.on) { reading = true; words(); try { await Mind.read(id); } catch {} reading = false; if (!el.isConnected) return; }
        read = Mind.words(id); show(read.map(k => k.label).join('|') === was ? 'Up to date' : '');
      }; $('[data-ew]',sec).onclick = () => { editWords = !editWords; words(); }; const aw = $('[data-aw]',sec); if (aw) aw.onclick = () => { editWords = true; words(true); }; const a = $('[data-all]',sec); if (a) a.onclick = () => { allWords = true; words(); };
      $$('[data-w]',sec).forEach(i => i.oninput = () => { list[i.dataset.w].set(i.value); i.style.width = Math.max(3,i.value.length+1) + 'ch'; Store.save(); }); $$('[data-x]',sec).forEach(b => b.onclick = () => { list[b.dataset.x].drop(); Store.save(); words(); }); const f = $('form',sec); if (f) { f.onsubmit = e => { e.preventDefault(); const v = $('input',f).value.trim(); if (v) { st.added.push(v); Store.save(); words(true); } }; if (focus) $('input',f).focus(); }
    };
    const lay = () => { const n = st.note.length, long = n > LONG, narrow = Sky.narrow(); paper.className = 'paper' + (n <= 240 ? '' : long && full ? ' long' : ' mid'); $('.leaf',el).classList.toggle('folded',long && !full); $('[data-open]',el).hidden = !long || full; $('[data-rest]',el).classList.toggle('shut',full); $('[data-small]',el).classList.toggle('shut',!full); $('.note',el).style.marginTop = full ? '34px' : ''; $('[data-hint]',el).textContent = n < 50 ? 'The more you write, the brighter this star gets.' : ''; el.classList.toggle('reading',full); };
    const open = on => { full = on; lay(); if (!on) { ta.blur(); side.scrollTo({top:0,behavior:'smooth'}); } };
    mountConnections(p,id); Browse.savedMount(p,r);
    ta.value = st.note; muse(el,ask); $('[data-saved]',el).textContent = st.note ? 'Saved' : ''; meta(); details(); words(); lay();
    ta.oninput = () => { st.note = ta.value; st.noteAt = Date.now(); Sky.S.lit = Math.min(1,st.note.length/170); if (!full && st.note.length > LONG) full = true; lay(); $('[data-saved]',el).textContent = 'Saving'; clearTimeout(timer); timer = setTimeout(() => { $('[data-saved]',el).textContent = !Store.write() ? 'Kept until you close this page' : st.note ? 'Saved' : ''; Sky.sync(); },700); const hand = st.added.length || st.removed.length || Object.keys(st.renamed).length; if (!hand) read = Mind.words(id); words(); };
    ta.onfocus = () => { el.classList.add('writing'); if (st.note.length > LONG && !full) open(true); }; ta.onblur = () => el.classList.remove('writing');
    $('[data-open]',el).onclick = () => open(true); $('[data-shut]',el).onclick = () => open(false);
    $('[data-del]',el).onclick = () => { const back = Store.remove(id); Sky.sync(); refreshTotal(); p.deleted = true; go('home'); Toast(w.title + ' is gone',() => { back(); Sky.sync(); refreshTotal(); if (cur.view === 'home') PAGES.home.update(page,cur); }); };
    $$('.spot input[type=file]',el).forEach(i => i.onchange = () => photo(i.files[0],url => { st.photo = url; if (!Store.write()) Toast('This photo stays only while the page is open'); remake(); }));
  },
  tap(id) { if (id && id !== cur.id && Store.has(id)) go('star-' + id); }, slot:(p,id) => $('.spot [data-cover="' + id + '"]',p.el), delay:470
};
/* the facts behind a star: from Claude where the page may ask, otherwise from the open catalogues */
const enrich = async (id,loud) => { const w = Store.work(id); if (Mind.on && Mind.web) { Mind.learn(id,await Mind.facts(w)); } else { if (loud) Net.fails = 0; const f = await Facts.fill(w); if (!f && loud) throw Error('unknown'); Facts.learn(w,f); } Sky.sync(); };
/* after something is added: is there someone behind three of these? */
const reveal = id => {
  const S = Store.s, told = S.told = S.told || [], say = (key,text,to,label) => { told.push(key); Store.save(); setTimeout(() => Toast(text,() => go(to),label),1500); return true; };
  const c = Mind.circles().find(c => c.ready && c.ids.includes(id) && !told.includes(c.id)); if (c) return say(c.id,cap(word(c.ids.length)) + ' things you kept lead to the same person','add-' + Mind.person(c.person,c.roles),'Who is it?');
  const t = Clues.ready().find(t => t.ids.includes(id) && !told.includes(t.id)); return t ? say(t.id,cap(word(t.ids.length)) + ' things you kept have something in common','thread-' + t.id,'See what') : false;
};
const photo = (file,cb) => { if (!file) return; const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1,900/Math.max(i.width,i.height)), c = document.createElement('canvas'); c.width = i.width*k; c.height = i.height*k; c.getContext('2d').drawImage(i,0,0,c.width,c.height); URL.revokeObjectURL(u); cb(c.toDataURL('image/jpeg',.84)); }; i.onerror = () => Toast('That photo could not be read'); i.src = u; };
const remake = () => { const old = page; page = build(cur); Move.leave(old.el,{dur:160}); };

/* ------------------------------------------------------------------ explore: three ways out from one star */
const because = o => `${o.quote ? `<span class="soft">You wrote “${esc(o.quote)}”${o.about ? ' about ' + esc(T(o.about)) : ''}.</span> ` : ''}${esc(o.say)}`;
/* what a card says about itself, in a few short fields. Each of them is read off what the suggestion really rests on, and left out otherwise.
   The order of the stars is not decided here. */
const standing = (o,i,from) => { const a = Store.work(from), b = Store.work(o.id), guess = o.remote || o.classification === 'interpretive' || o.classification === 'reflection', direct = !guess && !o.theme && !o.via.length && !o.quote;
  if (direct && i === 0) return 'Direct Connection'; if (o.quote) return 'Personal Resonance'; if (i === 2 && (o.theme || guess || o.via.length || a.cat !== b.cat)) return 'Unexpected Discovery'; return direct ? 'Direct Connection' : ''; };
const GUESS = {sound:'Musical Similarity',composition:'Musical Similarity',texture:'Musical Similarity',rhythm:'Musical Similarity',visual_style:'Visual Aesthetic',theme:'Shared Theme',storytelling:'Shared Theme',symbolism:'Shared Theme',setting:'Cultural Context',language:'Cultural Context',identity:'Cultural Context',mood:'Emotional Resonance',memory:'Emotional Resonance'};
const TIE = {note_theme:RELATION.mine,notes_theme:'Shared Theme',lyrical_similarity:'Shared Theme',shared_theme:'Shared Theme',lyrical_reference:'Named in the lyrics'};
const reasons = (o,w) => {
  const head = String(o.head || ''), by = /^Through the (.+)$/.exec(head), path = !by && /^Through /.test(head), kind = w.kind === 'Person' ? '' : w.kind, cat = w.cat.toLowerCase().replace(/s$/,'') === kind.toLowerCase() ? Names.cat(w.cat) : [Names.cat(w.cat),Names.kind(kind)].filter(Boolean).join(' / ');
  let tie = o.remote ? GUESS[o.relationshipType] : TIE[o.relationshipType] || (o.quote && !path ? RELATION.mine : by ? 'Shared ' + by[1].replace(/(^|\s)\w/g,c => c.toUpperCase()) : /^The original$|^Who sang it first$/.test(head) ? 'Cover Version' : path || /^Straight from |^The person$/.test(head) ? '' : head);
  if (o.remote) tie = [tie,o.classification === 'reflection' ? 'A question from AI' : 'Suggested by AI'].filter(Boolean).join(', ');
  return [['Category',cat],['Relation',Names.tie(tie)],['Path',path ? head : '']].filter(([,v]) => v);
};
PAGES.explore = {
  bg:'detail', nav:'home', scrollNarrow:true, ok:r => !!Store.work(r.id), camera(r,o) { Sky.go('explore',{...o,focus:r.id,lock:true,cover:[40,40,30]}); Sky.S.lit = .35; },
  html:r => CaseStudy.key(r.id) ? Browse.exploreHTML(r) : `<section class="ways on">${Journey.html(r.id)}<div data-up style="display:flex;justify-content:space-between;gap:24px"><span data-head></span><span style="display:flex;gap:24px"><span class="m" role="status" data-far></span><button data-next data-decode>${sign('renew')}<span data-word>Refresh</span></button></span></div><div class="three"></div></section>`,
  mount(p,r) {
    if (CaseStudy.key(r.id)) return Browse.exploreMount(p,r);
    const el = p.el, box = $('.three',el), cards = [], btn = $('[data-next]',el);
    const ctl = new AbortController();
    const seen = new Set();
    /* the same star on the same day opens the same way. Every Refresh draws again */
    let turn = 0; const seed = () => [r.id,new Date().toISOString().slice(0,10),turn].join(':');
    let remote = [], all = Discovery.order(r.id,[],{seed:seed()}), at = 0, touched = false;
    const freeze = () => { touched = true; };
    for (const event of ['focusin','pointerdown','pointerover']) box.addEventListener(event,freeze);
    const head = say => { const n = cards.filter(Boolean).length; $('[data-head]',el).textContent = say || (n ? cap(word(n)) + (n === 1 ? ' way' : ' ways') + ' out from ' + T(r.id) : 'Nothing I can explain leads out from ' + T(r.id) + ' yet. Write about it, or connect it to another star.'); };
    const offer = () => Sky.offer(cards.filter(c => c && !c.done));
    const card = (i,o,d = 0) => { cards[i] = o; const c = document.createElement('article'); c.className = 'way'; if (!o) { box.children[i] ? box.children[i].replaceWith(c) : box.append(c); c.style.visibility = 'hidden'; return; } const w = Store.work(o.id);
      seen.add(o.id);
      const place = standing(o,i,r.id), fields = reasons(o,w), why = because(o).trim();
      c.innerHTML = `<span class="m place"><b>0${i+1}</b>${place ? ' ' + place : ''}</span><h2><a href="#star-${esc(o.id)}">${esc(w.title)}</a></h2>${(w.kind === 'Person' ? w.by : Store.by(o.id)) ? `<span class="m">${esc(w.kind === 'Person' ? w.by : Store.by(o.id))}</span>` : ''}<dl>${fields.map(([k,v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${why ? `<p><span class="m">Why this star?</span>${why}</p>` : ''}<span data-do style="display:flex;flex-wrap:wrap;gap:0 22px"><a class="u" href="#star-${esc(o.id)}">Open</a><a class="u" href="#explore-${esc(o.id)}">Explore</a><button data-add>${sign('plus')}Add</button><button data-later>${sign('bookmark')}Later</button><button class="m" data-no>Not for me</button>${o.quote ? '<button class="m" data-mute>Don’t quote this</button>' : ''}</span>`;
      box.children[i] ? box.children[i].replaceWith(c) : box.append(c); Move.rules([c],d); Move.rise(c.children,d+60,45); Pics.find(w);
      c.onpointerenter = () => Sky.S.hot = o.done ? null : o.id; c.onpointerleave = () => Sky.S.hot = null;
      const done = html => { o.done = true; Sky.S.hot = null; Move.swap($('[data-do]',c),html); }, next = () => { card(i,all[at++] || null); offer(); head(); };
      $('[data-add]',c).onclick = () => {
        if (o.done || Store.has(o.id)) return;
        // Accepting a remote recommendation adds the work only. Connect is the
        // sole confirmation step for any suggested relationship.
        const links = o.remote || o.classification === 'interpretive' ? [] : Find.links(w);
        if (!o.remote && !o.classification && (!o.theme || o.quote) && !links.some(l => l[0] === r.id) && (!o.via.length || o.quote)) {
          links.unshift([r.id,o.quote ? 'I wrote “' + o.quote + '”' : o.say,o.quote ? 'mine' : 'fact']);
        }
        const undo = Store.snapshot(), g = Sky.ghost(o.id);
        Store.add(w,links);
        const token = Discovery.record('accept',o.id,r.id,o);
        Sky.sync(); offer(); refreshTotal();
        /* what is known about it comes along by itself */
        if (!Net.shut && w.at !== 'hand') Facts.fill(w).then(f => Store.has(o.id) && Facts.learn(Store.work(o.id),f)).catch(() => {});
        if (g) Move.toNav('home',o.id,{x:g.x,y:g.y,w:64,h:64});
        done(`<a class="u" href="#star-${esc(o.id)}">In my universe, open it</a>`);
        if (!reveal(o.id)) Toast(w.title + ' is in my universe',() => {
          undo(); Patterns.undo(token); Sky.sync(); refreshTotal();
          if (!ctl.signal.aborted && cards[i] === o) { card(i,{...o,done:false}); offer(); }
        });
      };
      $('[data-later]',c).onclick = () => {
        if (o.done) return;
        const g = Sky.ghost(o.id);
        Store.hold(o.id); Store.s.later.unshift({id:o.id,from:r.id}); Store.save();
        Discovery.record('later',o.id,r.id,o);
        if (g) Move.toNav('collections',o.id,{x:g.x,y:g.y,w:64,h:64});
        done('<a class="u" href="#collections">Waiting in Later</a>'); offer();
      };
      $('[data-no]',c).onclick = () => {
        if (o.done) return;
        Store.hold(o.id); Store.s.passed.push(o.id); Store.save();
        Discovery.record('dismiss',o.id,r.id,o); next();
      };
      const mu = $('[data-mute]',c); if (mu) mu.onclick = () => { const undo = Store.snapshot(); (Store.s.muted = Store.s.muted || []).push(o.quote); Store.save(); next(); Toast('That line will not be brought up again',() => { undo(); card(i,o); offer(); }); };
    };
    const three = d => {
      /* a star that is already out there keeps its place */
      const pick = [0,1,2].map(() => all[at++] || null);
      cards.forEach((c,i) => { const j = c ? pick.findIndex(o => o && o.id === c.id) : -1; if (j > -1 && j !== i) [pick[i],pick[j]] = [pick[j],pick[i]]; });
      pick.forEach((o,i) => card(i,o,d+i*90)); offer(); head();
    };
    const rerank = () => {
      const found = Discovery.candidates(r.id,remote), unseen = Discovery.order(r.id,found,{seed:seed(),skip:seen});
      if (unseen.length) all = unseen;
      else {
        const current = new Set(cards.filter(Boolean).map(o => o.id)), fresh = Discovery.order(r.id,found,{seed:seed()});
        seen.clear();
        all = [...fresh.filter(o => !current.has(o.id)),...fresh.filter(o => current.has(o.id))];
      }
      at = 0;
    };
    btn.onclick = () => {
      freeze(); turn++; Fx.turn(btn); $('[data-far]',el).textContent = ''; rerank(); three(0);
      if (at >= all.length && !remote.length && all.length) head('That is everything I can explain from ' + T(r.id) + ' so far');
    };
    p.leave = () => ctl.abort();
    three(520);
    const started = performance.now();
    if (!all.length) btn.hidden = true;
    const far = $('[data-far]',el);
    if (!Net.shut && Store.work(r.id).cat !== 'Personal Stars') {
      far.textContent = 'Looking further';
      Facts.around(r.id).then(list => {
        if (ctl.signal.aborted || !el.isConnected) return; const n = list.filter(id => !Store.has(id) && !seen.has(id)).length; far.textContent = n ? cap(word(n)) + ' more found' : '';
        if (!n) return; btn.hidden = false; if (!touched && cards.filter(Boolean).length < 3) { seen.clear(); rerank(); three(0); far.textContent = ''; } else rerank();
      });
    }
    Discovery.explore(r.id,ctl.signal).then(items => {
      if (ctl.signal.aborted || !el.isConnected || !items.length) return;
      remote = items;
      const fresh = Discovery.order(r.id,Discovery.candidates(r.id,remote),{seed:seed()});
      btn.hidden = !fresh.length;
      // Never swap a choice under a pointer or after the reader has settled.
      if (!touched && (!all.length || performance.now()-started < 1200)) {
        if (fresh.slice(0,3).some((o,i) => o.id !== cards[i]?.id || o.say !== cards[i]?.say)) {
          all = fresh; at = 0; seen.clear(); three(0);
        } else { all = fresh; }
      } else {
        all = fresh.filter(o => !seen.has(o.id)); at = 0;
        if (all.length) btn.hidden = false;
      }
    });
  },
  tap(id) { if (!id) return; if (id === cur.id) go('star-' + id); else if (Store.work(id)) go('explore-' + id); }, slot:() => null, delay:420
};

/* ------------------------------------------------------------------ collections: put together by the universe. The visitor can correct one, and confirming keeps the corrections */
const thumbs = ids => ids.filter(id => Store.cover(id)).slice(0,5).map(id => coverImg(id)).join('');
const kinds = ids => { const n = {}; ids.forEach(id => { const k = Store.work(id).kind; n[k] = (n[k] || 0)+1; }); const l = Object.entries(n).map(([k,v]) => Names.count(k,v,word)); return l.length > 1 ? l.slice(0,-1).join(', ') + ' and ' + l[l.length-1] : l[0] || ''; };
const threadOf = id => Clues.ready().find(t => t.id === id);
const FIND = x => `<a href="#thread-${x.id}" class="tr" data-up data-c-id="${esc(x.id)}"><span style="flex:1 1 240px"><span class="big">${esc(x.title)}</span><span class="m" style="display:block;margin-top:6px">${esc(x.type === 'Words' ? 'My own words' : x.type)}. ${cap(kinds(x.ids))}</span></span><span class="th">${thumbs(x.ids)}</span></a>`;
PAGES.collections = {
  bg:'coll', nav:'collections', scroll:true, camera(r,o) { Sky.go('away',o); },
  html() {
    const S = Store.s;
    return `<div class="body"><h1 data-title tabindex="-1" style="font-size:min(168px,15vw);margin-left:-.05em">Collections</h1><div class="lists">
<section style="flex:3 1 560px;min-width:0"><div class="hd" data-up><h2>Found for you</h2><span style="display:flex;gap:0 24px"><button class="m" data-hidden aria-expanded="false" aria-controls="put-away" hidden></button><button data-again hidden>Refresh</button></span></div><div id="put-away" data-away hidden></div><div data-found-list></div>
<p class="m tr" data-up>Put together from what you keep and write. One appears when at least five stars share something.</p></section>
<section style="flex:2 1 340px;min-width:0"><div class="hd" data-up><h2>Later</h2><span class="m">Set aside while exploring</span></div>${S.later.map(l => `<div class="tr" data-up style="flex-wrap:nowrap"><a href="#add-${esc(l.id)}" style="flex:1;min-width:0"><b style="display:block;font-size:20px;line-height:26px;font-weight:500;letter-spacing:-.03em">${esc(T(l.id))}</b><span class="m" style="display:block">${esc([Names.kind(Store.work(l.id).kind),Store.by(l.id)].filter(Boolean).join(', '))}</span><span class="m" style="display:block">${esc(l.from === 'dj' ? 'From Personal DJ' : l.from ? Find.trail(l.id,l.from) : 'Set aside by me')}</span></a>${Store.cover(l.id) ? coverImg(l.id,'width:64px;height:64px;flex:none') : ''}<button class="m" data-rm="${esc(l.id)}">Remove</button></div>`).join('') || '<p class="m tr">Nothing is waiting.</p>'}</section></div></div>`;
  },
  mount(p) {
    const el = p.el, again = $('[data-again]',el), noted = () => Store.ids().filter(id => Store.s.stars[id].note.trim()), list = $('[data-found-list]',el), door = $('[data-hidden]',el), away = $('[data-away]',el); let ctl, open = false;
    /* both lists are drawn where they stand. One that is hidden is in the second and never in both */
    const paint = p.paint = () => {
      const t = Clues.ready(), h = Clues.hidden(); list.innerHTML = t.map(FIND).join('') || `<p class="tr" data-up style="font-size:20px;letter-spacing:-.02em">${h.length ? 'Your hidden collections are still here.' : 'Nothing has gathered yet.'}${h.length && !open ? ' <button class="u" data-show>Show them</button>' : ''}</p>`;
      if (!h.length) open = false; door.hidden = !h.length; door.innerHTML = sign('hidden') + 'Hidden collections (' + h.length + ')'; door.setAttribute('aria-expanded',String(open)); away.hidden = !open;
      away.innerHTML = open ? `<h3 class="m">Hidden collections</h3>${h.map(x => `<div class="tr put"><span style="flex:1 1 200px;min-width:0"><b>${esc(x.title)}</b><span class="m">${x.ids.length ? plural(x.ids.length,'star') : 'No stars from this collection remain.'}</span></span>${x.ids.length ? `<button class="u l44" data-restore="${esc(x.id)}" aria-label="Restore ${esc(x.title)}">Restore</button>` : ''}</div>`).join('')}` : '';
      const s = $('[data-show]',list); if (s) s.onclick = () => { open = true; paint(); $('button',away).focus(); };
      $$('[data-restore]',away).forEach(b => b.onclick = () => { const id = b.dataset.restore, done = Clues.restore(id); if (!done.ok) return Toast('This collection could not be restored. Try again'); paint(); Toast('Collection restored.'); const next = Clues.hidden().length ? door : $(`[data-c-id="${CSS.escape(id)}"]`,list) || $('[data-title]',el); next.focus({preventScroll:next !== door}); });
    };
    door.onclick = () => { open = !open; paint(); }; paint();
    Mind.ready.then(ok => { if (ok && Store.ids().length >= Clues.LEAST && noted().length) again.hidden = false; }); p.leave = () => ctl && ctl.abort();
    again.onclick = async () => { again.disabled = true; again.textContent = 'Reading my notes'; ctl = new AbortController(); const n = Clues.ready().length; let ok = true; await Mind.curate(ctl.signal).catch(() => ok = false); if (!p.el.isConnected || p.el.classList.contains('gone')) return; again.disabled = false; again.textContent = 'Refresh'; if (Clues.ready().length !== n) remake(); else Toast(ok ? 'Nothing new has gathered yet' : 'Could not read the notes just now'); };
    Move.title($('[data-title]',p.el),80); Move.rules($$('.tr',p.el),260,70); $$('[data-rm]',p.el).forEach(b => b.onclick = () => { const undo = Store.snapshot(), id = b.dataset.rm, row = b.closest('.tr'); Store.s.later = Store.s.later.filter(x => x.id !== id); Store.save(); Move.leave(row,{to:'translateX(16px)'}); Toast(T(id) + ' is off the list',() => { undo(); remake(); }); }); },
  slot:(p,id) => $('.tr [data-cover="' + id + '"]',p.el)
};
PAGES.thread = {
  bg:'home', nav:'collections', back:'collections', ok:r => !!threadOf(r.id), camera(r,o) { /* the line goes to the nearest star each time */ const left = threadOf(r.id).ids.filter(id => Store.has(id)), path = [left.shift()], far = (a,b) => Math.hypot(...Store.s.stars[a].p.map((v,i) => v-Store.s.stars[b].p[i])); while (left.length) { const at = path[path.length-1]; left.sort((a,b) => far(at,a)-far(at,b)); path.push(left.shift()); } Sky.go('thread',{...o,threads:path}); },
  html(r) { const t = threadOf(r.id); return `<section class="found on">${H1(t.title,96)}<p data-up>${esc(t.line)}</p><div data-up class="l44" style="display:flex;gap:28px"><a class="u" href="#open-${t.id}">Look inside</a><a href="#collections">All collections</a><button class="m" data-go aria-describedby="go-hint">Hide collection</button></div><p id="go-hint" class="m" data-up style="font-size:14px;line-height:20px;margin-top:-18px">Hide this collection. Your stars will stay in your universe.</p></section>`; },
  mount(p,r) { $('[data-go]',p.el).onclick = () => letGo(r.id); }, tap(id) { if (id) go('star-' + id); }, slot:() => null, delay:640
};
/* out of sight, not gone. Undo puts back this one, whatever was hidden after it. Changes that were not confirmed yet wait for it */
const unsaved = new Map();
const letGo = (id,draft) => { const done = Clues.hide(id); if (!done.ok) { Toast('This collection could not be hidden. Nothing has changed',() => letGo(id,draft),'Try again'); return false; } if (draft) unsaved.set(id,draft); go('collections'); Toast('Collection hidden.',() => { if (!done.undo()) return Toast('This could not be saved. The collection is in Hidden collections'); if (cur.view === 'collections' && page.paint) page.paint(); }); return true; };
PAGES.open = {
  bg:'coll', nav:'collections', back:'collections', scroll:true, ok:r => !!threadOf(r.id), camera(r,o) { Sky.go('away',{...o,dur:1000}); },
  html(r) { const t = threadOf(r.id); return `<div class="body" style="gap:56px"><div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:24px 64px">${H1(t.title,120)}<p data-up style="flex:0 1 480px;font-size:20px;line-height:1.45" data-line></p></div><div class="cards"></div>
<div class="acts" data-up><div class="row"><button class="pill" data-keep disabled>Confirm changes</button><button class="l44" data-back hidden>Undo changes</button><button class="l44" data-name>Rename</button><button class="l44" data-more aria-expanded="false">Add a star of mine</button><button class="m l44" data-go aria-describedby="go-hint">Hide collection</button><span id="go-hint" class="m" style="font-size:14px">Hide this collection. Your stars will stay in your universe.</span></div><div class="kinds" data-pick hidden></div></div></div>`; },
  mount(p,r) {
    /* changes are only tried out here. Confirm keeps them; leaving without it does not */
    const el = p.el, h = $('h1',el), box = $('.cards',el), pick = $('[data-pick]',el), more = $('[data-more]',el), keep = $('[data-keep]',el), back = $('[data-back]',el), found = threadOf(r.id).found;
    const copy = e => ({title:(e && e.title) || '',drop:[...((e && e.drop) || [])],add:[...((e && e.add) || [])]}), key = e => JSON.stringify([e.title,[...e.drop].sort(),[...e.add].sort()]);
    let kept = copy(Clues.edited(r.id)), draft = copy(unsaved.get(r.id) || kept), gone = false; unsaved.delete(r.id); const now = () => Clues.apply(found,draft), changed = () => key(draft) !== key(kept);
    const state = () => { const t = now(), few = t.ids.length < 2; $('[data-line]',el).textContent = few ? 'A collection needs at least two stars. Add one, or hide the collection.' : t.line; keep.disabled = few || !changed(); back.hidden = !changed(); $('.acts',el).classList.toggle('dirty',changed()); };
    const card = (id,t) => { const a = document.createElement('article'), e = t.why[id]; a.dataset.id = id; a.innerHTML = `<a href="#star-${id}">${Store.cover(id) ? coverImg(id) : `<span class="bare">${esc(T(id))}</span>`}</a><div data-up><h2>${esc(T(id))}</h2><span class="m">${esc(Store.by(id))}</span></div><p data-up class="${e.quote ? 'soft' : ''}">${esc(Clues.because(e))}</p><button class="m" data-up data-x aria-label="Remove ${esc(T(id))} from this collection" style="align-self:flex-start;line-height:32px;margin-top:-8px">Remove</button>`;
      $('[data-x]',a).onclick = () => { draft.drop = [...new Set([...draft.drop,id])]; draft.add = draft.add.filter(x => x !== id); if (!found.why[id]) draft.drop = draft.drop.filter(x => x !== id); paint(); }; return a; };
    const paint = first => { const t = now(), had = new Map([...box.children].map(e => [e.dataset.id,e])), put = () => box.replaceChildren(...t.ids.map(id => had.get(id) || card(id,t))); first ? put() : Move.flip(box,put); if (h.contentEditable !== 'true') h.textContent = t.title; state();
      const rest = Store.ids().filter(id => !t.ids.includes(id)); pick.innerHTML = rest.map(id => `<button data-a="${id}">${esc(T(id))}</button>`).join(''); $$('[data-a]',pick).forEach(b => b.onclick = () => { const id = b.dataset.a; draft.drop = draft.drop.filter(x => x !== id); if (!found.why[id]) draft.add = [...new Set([...draft.add,id])]; paint(); }); more.hidden = !rest.length; };
    paint(true); more.onclick = () => { pick.hidden = !pick.hidden; more.setAttribute('aria-expanded',String(!pick.hidden)); if (!pick.hidden) { Move.rise($$('button',pick),0,20); pick.scrollIntoView({block:'nearest',behavior:Sky.still.matches ? 'auto' : 'smooth'}); } }; $('[data-go]',el).onclick = () => { gone = true; gone = letGo(r.id,changed() ? copy(draft) : null); };
    $('[data-name]',el).onclick = () => { h.contentEditable = 'true'; h.focus(); getSelection().selectAllChildren(h); }; h.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); h.blur(); } }; h.onblur = () => { h.contentEditable = 'false'; h.oninput(); paint(); };
    h.oninput = () => { const t = h.textContent.trim().slice(0,60); draft.title = !t || t === found.title ? '' : t; state(); };
    const save = () => { Clues.edit(r.id,draft); kept = copy(draft); };
    keep.onclick = () => { const undo = Store.snapshot(), was = copy(kept); save(); paint(); Toast('Changes saved',() => { undo(); kept = copy(was); draft = copy(was); if (el.isConnected) paint(); }); };
    back.onclick = () => { draft = copy(kept); paint(); };
    p.leave = () => { if (gone || !changed()) return; if (now().ids.length < 2) return Toast('Your changes to ' + found.title + ' were not saved. A collection needs at least two stars'); Toast('Your changes to ' + now().title + ' were not saved',() => { save(); if (['collections','thread','open'].includes(cur.view)) remake(); },'Save them'); };
  },
  slot:(p,id) => $('.cards [data-cover="' + id + '"]',p.el), delay:380
};

/* ------------------------------------------------------------------ archive */
const A = {cat:'All',q:'',sort:'recent',top:0};
const shelf = () => { const t = A.q.trim().toLowerCase(), S = Store.s, l = Store.ids().filter(id => { const w = Store.work(id), n = S.stars[id].note; return (A.cat === 'All' || (A.cat === 'No note yet' ? !n : w.cat === A.cat)) && (!t || (w.title + ' ' + w.by + ' ' + n).toLowerCase().includes(t)); }); return A.sort === 'name' ? l.sort((a,b) => T(a).localeCompare(T(b))) : l; };
PAGES.archive = {
  bg:'arch', nav:'archive', scroll:true, camera(r,o) { Sky.go('away',o); },
  html:() => `<div class="body" style="gap:44px"><div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:24px 48px"><h1 data-title style="font-size:min(168px,20vw);margin-left:-.05em">Archive</h1><label data-up style="flex:0 1 400px;display:flex;border-bottom:1px solid #7D8987;margin-bottom:18px"><input type="search" value="${esc(A.q)}" placeholder="Search titles, people, my notes" aria-label="Search the archive" style="width:100%;height:44px;padding:0;border:0;background:none;font-size:18px;outline-offset:2px"></label></div><div><div class="tabs" data-up></div><div class="grid"></div><p class="m" data-none style="font-size:20px" hidden>Nothing here matches. Try a word from one of your notes.</p></div><div class="m" data-up style="display:flex;justify-content:flex-end"><button data-reset>Start the demo over</button></div></div>`,
  mount(p) {
    const el = p.el, grid = $('.grid',el), S = Store.s;
    const tabs = () => { const n = c => Store.ids().filter(id => c === 'All' || (c === 'No note yet' ? !S.stars[id].note : Store.work(id).cat === c)).length; $('.tabs',el).innerHTML = ['All',...CATS,'No note yet'].map(c => `<button data-c="${c}" aria-pressed="${A.cat === c}" ${c === 'No note yet' ? 'style="margin-left:auto"' : ''}>${esc(Names.cat(c))}<small>${n(c)}</small></button>`).join('') + `<button data-sort style="color:var(--t)">${A.sort === 'recent' ? 'Newest first' : 'A to Z'}</button>`; $$('[data-c]',el).forEach(b => b.onclick = () => { A.cat = b.dataset.c; $$('[data-c]',el).forEach(x => x.setAttribute('aria-pressed',String(x === b))); fill(); }); $('[data-sort]',el).onclick = e => { A.sort = A.sort === 'recent' ? 'name' : 'recent'; e.currentTarget.textContent = A.sort === 'recent' ? 'Newest first' : 'A to Z'; fill(); }; };
    const tile = id => { const a = document.createElement('a'); a.className = 'tile'; a.dataset.id = id; a.href = '#view-' + id; a.innerHTML = `${Store.cover(id) ? coverImg(id) : `<span class="bare" style="white-space:normal;display:flex">${esc(T(id))}</span>`}<span style="padding-top:12px">${esc(T(id))}</span><span class="m">${esc(Store.by(id))}</span><span class="soft" style="min-height:22px">${S.stars[id].note ? '' : 'No note yet'}</span>`; a.onpointerenter = () => { for (const n of [a.previousElementSibling,a.nextElementSibling]) n && n.classList.add('near'); }; a.onpointerleave = () => $$('.near',grid).forEach(n => n.classList.remove('near')); return a; };
    const fill = first => { const l = shelf(), put = () => { const had = new Map([...grid.children].map(e => [e.dataset.id,e])); grid.replaceChildren(...l.map(id => had.get(id) || tile(id))); }; first ? put() : Move.flip(grid,put); $('[data-none]',el).hidden = !!l.length; };
    tabs(); fill(true); $('input',el).oninput = e => { A.q = e.target.value; fill(); }; el.scrollTop = A.top; el.onscroll = () => A.top = el.scrollTop; p.leave = Move.velocity(el,grid); if (!A.top) Move.title($('[data-title]',el),80);
    const seen = [...grid.children].filter(t => Move.inView(Move.box(t))); Move.reveal(seen.map(t => t.firstElementChild).filter(c => c.dataset.cover !== cur.id),160); Move.rise(seen.flatMap(t => [...t.children].slice(1)),380,9);
    const rs = $('[data-reset]',el); rs.onclick = () => { if (rs.dataset.sure) { Store.reset(); A.cat = 'All'; A.q = ''; Sky.sync(); refreshTotal(); go('home'); Toast('Back to the first stars'); } else { rs.dataset.sure = 1; rs.textContent = 'This clears everything I added. Press again to do it'; setTimeout(() => { delete rs.dataset.sure; rs.textContent = 'Start the demo over'; },5000); } };
  },
  slot:(p,id) => $('.grid [data-cover="' + id + '"]',p.el)
};
PAGES.view = {
  bg:'arch', nav:'archive', back:'archive', ok:r => Store.has(r.id), camera(r,o) { Sky.go('away',o); },
  html:() => '<div class="viewer on"><div class="mid"><div class="pic"></div><article></article></div><div class="l44" data-up style="display:flex;flex-wrap:wrap;justify-content:space-between"><a href="#archive">Back to all</a><span style="display:flex;gap:28px"><button data-p>Previous</button><span class="m" data-at></span><button data-nx>Next</button></span></div></div>',
  mount(p,r) { const el = p.el, step = d => { let l = shelf(); if (!l.includes(cur.id)) l = Store.ids(); p.dir = d; history.replaceState(null,'','#view-' + l[(l.indexOf(cur.id)+d+l.length)%l.length]); route(); }; $('[data-p]',el).onclick = () => step(-1); $('[data-nx]',el).onclick = () => step(1); p.key = e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }; this.update(p,r,true); },
  update(p,r,first) {
    const id = r.id, w = Store.work(id), n = Store.s.stars[id].note, pic = $('.pic',p.el), d = p.dir || 1, html = Store.cover(id) ? coverImg(id,'','cover',w.title) : `<p class="m" style="font-size:20px">No photo yet.${w.cat === 'Personal Stars' ? ' Add one on its star page.' : ''}</p>`;
    let l = shelf(); if (!l.includes(id)) l = Store.ids(); $('[data-at]',p.el).textContent = (l.indexOf(id)+1) + ' of ' + l.length;
    const text = `<div style="margin-bottom:16px">${H1(w.title,84)}</div><span class="m">${esc(Store.by(id))}</span><p style="margin-top:34px;max-width:560px;font-size:${n.length > 420 ? 20 : 26}px;line-height:1.4;letter-spacing:-.02em;max-height:44vh;overflow:auto;white-space:pre-wrap" class="${n ? '' : 'm'}">${n ? esc(n) : 'You have not written about this one yet.'}</p><a class="u l44" style="display:inline-block;margin-top:14px" href="#star-${id}">Open this star</a>`;
    if (first || Sky.still.matches) { pic.innerHTML = html; $('article',p.el).innerHTML = text; Move.title($('h1',p.el),first ? 220 : 0); Move.rise($$('article>:not(:first-child)',p.el),320); return; }
    const old = pic.firstElementChild, b = old.getBoundingClientRect(); Object.assign(old.style,{position:'fixed',left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'}); pic.insertAdjacentHTML('beforeend',html); const now = pic.lastElementChild; $$('.out',pic).forEach(x => x !== now && x.remove()); old.classList.add('out');
    old.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-70*d}px) scale(.96)`}],{duration:380,easing:'cubic-bezier(.4,0,.7,.3)',fill:'forwards'}).onfinish = () => old.remove(); now.animate([{opacity:0,transform:`translateX(${90*d}px) scale(.96)`},{opacity:1,transform:'none'}],{duration:680,delay:90,easing:'cubic-bezier(.18,.72,.26,1)',fill:'backwards'}); $('article',p.el).innerHTML = text; Move.title($('h1',p.el),100); Move.rise($$('article>:not(:first-child)',p.el),180);
  },
  slot:(p,id) => $('.pic [data-cover="' + id + '"]:not(.out)',p.el)
};

/* ------------------------------------------------------------------ personal dj */
const HEAR = {rain:/rain|storm|雨/i,night:/night|evening|late|midnight|夜|晚/i,city:/city|street|downtown|城市|街/i,calm:/calm|quiet|slow|tired|sleep|安静|累/i,lonely:/lonely|alone|miss|孤独|想念/i,walking:/walk|wander|走|散步/i,happy:/happ|good|sun|开心|快乐/i,energetic:/\brun|danc|energy|跑|跳舞/i,dreamy:/dream|float|梦/i,focus:/study|work|focus|read|学习|工作/i,nostalgic:/remember|memory|\bold\b|怀旧|回忆/i,romantic:/love|romantic|爱/i};
const LINES = ['Lyrics run here, line by line','The one being sung is bright','The ones before it fade away','The ones after it wait their turn','Tap any line to go back to it','Pause when a line stays with you','Then write down where it took you','And let the song go on'];
const DJ = {said:'',skip:[],less:{},song:null,on:true,line:0,playing:false};
DJ.heard = t => Object.keys(HEAR).filter(k => HEAR[k].test(t));
/* one word is too little to be recognised by: take the words around it, up to the nearest stop */
DJ.around = (note,at) => { const a = Math.max(...['.','!','?',';',':','\n','—'].map(c => note.lastIndexOf(c,at-1)))+1, b = a+(note.slice(a).search(/[.!?;:\n—]/)+1 || note.length-a+1)-1, l = [...note.slice(a,b).matchAll(/\S+/g)], i = l.findIndex(x => a+x.index+x[0].length > at); let k = l.slice(Math.max(0,i-3),i+2).map(x => x[0]); while (k.length > 1 && /^(and|or|of|the|a|an|to|in|with)$/i.test(k[k.length-1])) k.pop(); while (k.length > 2 && /^(and|or|,)$/i.test(k[0])) k.shift(); return k.join(' '); };
/* does a note sound like what she just said? gives back the piece of it that does */
DJ.echo = id => { const note = Store.s.stars[id].note; if (!note.trim() || DJ.said === 'Surprise me') return null; const said = Mind.local(DJ.said).map(k => Mind.norm(k.label)), ks = Mind.words(id); let best = null;
  for (const k of DJ.heard(DJ.said)) { const m = [...note.matchAll(new RegExp(HEAR[k].source,'gi'))].find(x => Signals.stanceAt(note,x.index) !== 'dislike'); if (m) { const w = ks.find(x => m.index >= x.at && m.index < x.at+x.len); let q = w && /\s|[㐀-鿿]/.test(w.label) ? note.substr(w.at,w.len) : DJ.around(note,m.index); q = q.replace(/[\s,;:]+$/,'').replace(/^[“"(]+|[”")]+$/g,''); if (!Mind.muted(q)) best = {quote:q,n:(best ? best.n : 0)+1,...(best && best.quote.length > q.length ? {quote:best.quote} : {})}; } }
  for (const k of ks) if (Signals.stanceAt(note,k.at) !== 'dislike' && said.some(x => x.length > 3 && (Mind.norm(k.label).includes(x) || x.includes(Mind.norm(k.label))))) { const q = note.substr(k.at,k.len); if (!Mind.muted(q)) best = {quote:q,n:(best ? best.n : 0)+1.5}; } return best; };
/* a song is only offered if something leads to it that can be said: a fact about what she kept, her notes, or what she just said.
   How well it answers is R. Then it is weighed like everything in Explore, with the same knowledge of her taste. */
DJ.rows = ({now} = {}) => {
  const far = (Store.s.mix-50)/50, own = Store.s.mix < 50, echo = new Map(Store.ids().map(id => [id,DJ.echo(id)])), l = [], passed = new Set([...DJ.skip,...Store.s.passed]);
  const mood = DJ.said === 'Surprise me' ? [] : [...new Map(Signals.read(DJ.said).filter(i => i.stance !== 'dislike').map(i => [i.normalizedConcept,{...i,weight:1,confidence:1,negated:false}])).values()], p = Signals.profile({now});
  for (const w of Object.values({...WORKS,...Store.s.custom})) { if (w.kind !== 'Song' || passed.has(w.id)) continue;
    if (Store.has(w.id)) { const e = echo.get(w.id); if (own && Store.s.stars[w.id].note.trim()) l.push({w,n:(e ? e.n*4 : 0)+1-far,star:w.id,back:true,quote:e ? e.quote : (Mind.words(w.id)[0] ? Store.s.stars[w.id].note.substr(Mind.words(w.id)[0].at,Mind.words(w.id)[0].len) : ''),say:'You already keep this one. It may be time to hear it again.'}); continue; }
    const sung = Signals.match(mood,Signals.about(w.id)), hears = sung.score >= .2 ? sung.score*6*(.5+.5*sung.shared.length/mood.length) : 0, fit = Signals.fits(w.id,{now}); let led = false;
    for (const id of Store.ids()) { const t = Mind.tie(id,w); if (!t) continue; led = true; const e = echo.get(id); l.push({w,star:id,quote:e ? e.quote : t.quote || '',say:e && t.quote && !t.quote.includes(e.quote) ? 'You also wrote “' + t.quote + '”. ' + t.say : t.say,n:(e ? e.n*4 : 0)+t.n+(t.n < 1 ? -far*1.2 : far*.4)-(DJ.less[id] || 0)-(e || t.quote ? 0 : .6)+hears,heard:!!e}); }
    /* nothing she keeps is tied to it by a fact, but it is about what she said, or what she keeps writing about */
    if (led || (fit.score !== null && fit.score < .5)) continue; const top = fit.shared[0], c = top && p.of(top.concept), note = c && c.notes.find(x => x.stance !== 'dislike' && x.quote);
    if (hears) l.push({w,star:note ? note.star : null,quote:note ? note.quote : '',say:Signals.holds(w,sung.shared),n:hears+(note ? 1.5 : 0)+far*.4,heard:!!note,theme:true});
    else if (note && fit.score >= .6) l.push({w,star:note.star,quote:note.quote,say:Signals.holds(w,fit.shared,', too'),n:1.2+far*.6,heard:true,theme:true}); }
  const at = Discovery.context(), heardOf = new Set(at.existing.map(w => Mind.norm(w.by)));
  /* the slider says how much being new counts */
  return Ranking.rate(l.map(o => { const fit = Signals.fits(o.w.id,{now}); return {...o,id:o.w.id,title:o.w.title,by:o.w.by,kind:o.w.kind,cat:o.w.cat,year:o.w.year,genre:o.w.genre,relationshipType:o.theme ? 'shared_theme' : 'dj',graph:Math.max(0,o.n)/(Math.max(0,o.n)+3),notes:fit.score,discovery:o.back ? 0 : heardOf.has(Mind.norm(o.w.by)) ? .3 : 1}; }),{...at,weights:{discovery:Ranking.weights.discovery*Store.s.mix/50}})
    /* a song that answers what was just said comes before one that does not */
    .sort((a,b) => Number(!!b.heard)-Number(!!a.heard) || b.score-a.score || b.n-a.n || a.id.localeCompare(b.id));
};
DJ.pick = opts => { const l = DJ.rows(opts); if (!l.length) { if (!DJ.skip.length) return null; DJ.skip = []; return DJ.pick(opts); } return l[0]; };
PAGES.dj = {
  bg:'dj', nav:'dj', scrollNarrow:true, camera(r,o) { Sky.go('away',o); }, html:() => `<div data-stage></div><div class="mix on" data-up><label for="mix">Close to my universe</label><input id="mix" type="range" min="0" max="100" value="${Store.s.mix}" aria-label="From close to my universe to new to me"><span>New to me</span></div>`,
  mount(p) {
    const el = p.el, stage = $('[data-stage]',el); let stop = () => {}, rec = null, singer, ctl;
    $('#mix',el).oninput = e => { Store.s.mix = +e.target.value; DJ.skip = []; Store.save(); };
    const ask = first => {
      DJ.more = [];
      DJ.playing = false; el.classList.remove('playing'); Cat.at('big'); Cat.mood('idle'); clearInterval(singer);
      stage.innerHTML = `<form class="mood on"><label for="say">What’s your mood?</label><div class="line"><div class="say"><div class="ghost" aria-hidden="true"><span></span><i class="caret"></i></div><textarea id="say" rows="1">${esc(DJ.said === 'Surprise me' ? '' : DJ.said)}</textarea></div><button type="button" class="round" aria-label="Say it with my voice" aria-pressed="false"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button></div><button class="pill" style="align-self:flex-start">Find one song</button></form>`;
      const f = $('form',stage), ta = $('textarea',f), g = $('.ghost',f), gt = $('span',g), mic = $('.round',f); stop = typist(gt,['A rainy night in the city','Tired, but not ready to sleep','Walking home, oddly happy'],() => !ta.value && !rec);
      const ghost = () => { if (ta.value) gt.textContent = ta.value + '​'; g.style.visibility = ta.value ? 'hidden' : ''; $('.caret',g).hidden = !!ta.value || document.activeElement === ta; }; ghost(); ta.oninput = ghost; ta.onfocus = ghost; ta.onblur = ghost; ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } };
      f.onsubmit = e => { e.preventDefault(); DJ.said = ta.value.trim() || 'Surprise me'; DJ.skip = DJ.song ? [DJ.song.id] : []; DJ.more = [];
        const noted = Store.ids().filter(id => Store.s.stars[id].note.trim()); if (!Mind.on || !noted.length || Store.s.mix < 50) return play();
        const b = $('.pill',f), n = DJ.turn = (DJ.turn || 0)+1; b.disabled = true; b.textContent = 'Looking through your notes'; $('.line',f).classList.add('live'); Cat.mood('listening'); ctl = new AbortController();
        Mind.meet(noted,DJ.said === 'Surprise me' ? 'anything' : DJ.said,true,ctl.signal).catch(() => []).then(l => { if (DJ.turn !== n || !el.isConnected) return; const got = l.map(m => ({w:Store.work(m.id),star:m.star,quote:m.quote,say:m.say,heard:true})); DJ.more = got.slice(1); play(got[0]); }); };
      mic.onclick = () => { if (rec) return rec.stop(); const R = window.SpeechRecognition || window.webkitSpeechRecognition, no = () => { Toast('The microphone does not work on this page. Type it instead'); ta.focus(); }; if (!R) return no(); rec = new R(); rec.interimResults = true; rec.lang = navigator.language || 'en-US'; const on = v => { mic.setAttribute('aria-pressed',String(v)); $('.line',f).classList.toggle('live',v); Cat.mood(v ? 'listening' : 'idle'); }; on(true); rec.onresult = e => { ta.value = [...e.results].map(r => r[0].transcript).join(''); ghost(); }; let heard = 0; rec.onaudiostart = () => heard = 1; setTimeout(() => { if (!heard && rec) { rec.abort(); no(); } },6000); rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') no(); }; rec.onend = () => { rec = null; on(false); if (ta.value.trim()) f.requestSubmit(); }; try { rec.start(); } catch { rec = null; on(false); no(); } };
      Move.title($('label',f),first ? 260 : 120); Move.rise([$('.line',f),$('.pill',f)],first ? 420 : 240,110);
    };
    const play = chosen => {
      stop(); rec && rec.abort(); DJ.playing = true; DJ.on = true; DJ.line = 0; const why = DJ.why = chosen || DJ.pick(); if (!why) { Toast('Nothing new leads out from your stars yet. Add a song first'); return ask(); } const w = DJ.song = why.w, old = $('.now .cover',stage), q = encodeURIComponent(w.title + ' ' + w.by), table = Cat.table(), mine = () => Store.has(w.id), later = () => Store.s.later.some(x => x.id === w.id);
      if (old) { const b = old.getBoundingClientRect(), g = old.cloneNode(); Object.assign(g.style,{position:'fixed',zIndex:3,left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'}); document.body.append(g); if (Sky.still.matches) g.remove(); else g.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-90px) rotate(-5deg)'}],{duration:420,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'}).onfinish = () => g.remove(); }
      el.classList.add('playing'); Cat.at('small'); Cat.mood('mixing'); Pics.find(w).then(ok => { const i = $('.now .cover',stage); if (ok && i && DJ.song === w) i.src = Store.cover(w.id); }); const about = why.star && Store.has(why.star) ? why.star : null;
      stage.innerHTML = `<section class="now on" aria-live="polite" aria-label="Playing">${coverImg(w.id,'','cover',w.title)}<div>${H1(w.title,104)}<div class="row" data-a style="gap:4px 28px;margin-top:24px"><span>${esc(Store.by(w.id))}</span>${Music.links(w).map(l => ext(...l)).join('')}</div></div><div data-a style="display:flex;align-items:center;gap:18px"><button class="round" data-tg></button><div class="bar" aria-hidden="true"><i style="transform:scaleX(0)"></i></div></div><div class="row" data-a style="gap:12px 30px"><button class="pill" data-keep></button><button class="l44" data-later></button><button class="l44" data-next>Next one</button></div><div data-why2 class="m l44" style="margin-top:-12px;min-height:44px"></div></section>
<div class="right on"><section aria-label="Lyrics" data-a><div class="lyr"><div>${LINES.map((t,i) => `<button data-i="${i}">${t}</button>`).join('')}</div></div><p class="m" style="margin-top:10px;font-size:13px">Sample text. The song’s own lyrics go here.</p></section><section class="why" aria-label="Why this song"><h2 class="m" data-a>Why this song</h2><div data-a class="row" style="gap:2px 20px"><span>You said “${esc(DJ.said)}”</span><button class="m" data-ch>Change</button></div>${why.quote && about ? `<span data-a class="soft">You once wrote “${esc(why.quote)}” ${why.back ? 'about it' : 'about ' + esc(T(about))}.</span>` : DJ.said === 'Surprise me' ? '' : '<span data-a class="m">Nothing you have written sounds like that yet, so this one starts from a fact.</span>'}<span data-a>${esc(why.say)}</span>${about && !why.back ? `<a data-a href="#star-${about}" style="display:flex;align-items:center;gap:16px;line-height:22px">${Store.cover(about) ? coverImg(about,'width:56px;height:56px;flex:none') : ''}<span>It starts from ${esc(T(about))}<br><span class="m">${esc(Store.by(about))}</span></span></a>` : ''}${why.quote ? '<button class="m" data-mute style="align-self:flex-start">Don’t quote this</button>' : ''}</section></div>`;
      const cover = $('.now .cover',stage); Move.title($('h1',stage),300); Move.rise($$('[data-a]',stage),340,55); Move.fly('dj-' + w.id,{src:Store.cover(w.id),el:cover,from:table,dur:950,fade:'in'});
      const sing = () => { const K = Math.round($('.lyr button',stage).offsetHeight); $('.lyr>div',stage).style.transform = `translateY(${K*2-DJ.line*K}px)`; $$('.lyr button',stage).forEach((b,i) => { b.style.opacity = i === DJ.line ? 1 : i < DJ.line ? .22 : i-DJ.line === 1 ? .5 : .32; b.setAttribute('aria-current',String(i === DJ.line)); }); $('.bar i',stage).style.transform = `scaleX(${(DJ.line+1)/LINES.length})`; };
      const face = () => { const b = $('[data-tg]',stage); b.setAttribute('aria-label',DJ.on ? 'Pause' : 'Play'); b.innerHTML = `<svg aria-hidden="true" width="18" height="18" fill="currentColor">${DJ.on ? '<rect x="4" y="3" width="3.4" height="12" rx="1"/><rect x="10.6" y="3" width="3.4" height="12" rx="1"/>' : '<path d="M5 3l10 6-10 6z"/>'}</svg>`; $('[data-keep]',stage).textContent = mine() ? 'Open this star' : 'Add to my universe'; $('[data-later]',stage).textContent = later() ? 'In Later' : 'Later'; $('[data-later]',stage).hidden = mine(); };
      clearInterval(singer); singer = setInterval(() => { if (DJ.on && !document.hidden) { DJ.line = (DJ.line+1)%LINES.length; sing(); } },3400); $('.lyr>div',stage).style.transition = 'none'; sing(); requestAnimationFrame(() => requestAnimationFrame(() => { const l = $('.lyr>div',stage); if (l) l.style.transition = ''; })); face();
      $$('.lyr button',stage).forEach(b => b.onclick = () => { DJ.line = +b.dataset.i; sing(); }); $('[data-tg]',stage).onclick = () => { DJ.on = !DJ.on; Cat.mood(DJ.on ? 'mixing' : 'idle'); face(); }; $('[data-ch]',stage).onclick = () => ask();
      $('[data-keep]',stage).onclick = () => { if (mine()) return go('star-' + w.id); const undo = Store.snapshot(), l = Find.links(w); if (about && !l.some(x => x[0] === about)) l.push([about,why.quote ? 'I wrote “' + why.quote + '”' : why.say,why.quote ? 'mine' : 'fact']); Store.add(w,l); const token = Discovery.record('accept',w.id,about || '',why); Sky.sync(); refreshTotal(); Move.toNav('home',w.id,Move.box(cover)); face(); if (!reveal(w.id)) Toast(w.title + ' is in my universe',() => { undo(); Patterns.undo(token); Sky.sync(); refreshTotal(); if ($('[data-keep]',stage)) face(); }); };
      const mu = $('[data-mute]',stage); if (mu) mu.onclick = () => { (Store.s.muted = Store.s.muted || []).push(why.quote); Store.save(); Move.leave(mu); Toast('That line will not be brought up again'); };
      $('[data-later]',stage).onclick = () => { if (later()) Store.s.later = Store.s.later.filter(x => x.id !== w.id); else { Store.hold(w.id); Store.s.later.unshift({id:w.id,from:'dj'}); Discovery.record('later',w.id,about || '',why); Move.toNav('collections',w.id,Move.box(cover)); } Store.save(); face(); };
      $('[data-next]',stage).onclick = () => { DJ.skip.push(w.id); let token = mine() ? null : Discovery.record('skip',w.id,about || '',why); play((DJ.more || []).shift()); const y = $('[data-why2]',stage); y.innerHTML = `<span style="display:inline-flex;flex-wrap:wrap;gap:0 24px"><span>Passed on ${esc(w.title)}. Why?</span><button data-r="mood">Wrong mood</button><button data-r="taste">Not my taste</button><button data-r="known">Know it too well</button></span>`; Move.rise([y.firstChild],500); $$('button',y).forEach(b => { b.style.color = 'var(--t)'; b.onclick = () => { if (b.dataset.r !== 'known' && about) DJ.less[about] = (DJ.less[about] || 0)+(b.dataset.r === 'taste' ? 3 : 1.5); /* the reason replaces the skip, so one press is counted once. A mood or an old favourite says nothing against the song */
        if (token) { Patterns.undo(token); token = null; if (b.dataset.r === 'taste') Discovery.record('dismiss',w.id,about || '',why); } if (b.dataset.r === 'known') { Store.s.mix = Math.min(100,Store.s.mix+15); $('#mix',el).value = Store.s.mix; Store.save(); } Move.swap(y,b.dataset.r === 'known' ? 'Going a little further out next time.' : b.dataset.r === 'taste' ? 'Less like that one, then.' : 'Listening more closely to your words.'); }; }); };
    };
    /* while a song plays, the cat is the way back: an empty line, ready for another moment */
    Cat.el.onclick = () => { if (DJ.playing) { DJ.said = ''; DJ.skip = []; ask(); if (!Sky.narrow()) $('#say',stage).focus({preventScroll:true}); } else $('form',stage).requestSubmit(); };
    p.leave = () => { stop(); rec && rec.abort(); ctl && ctl.abort(); DJ.turn = (DJ.turn || 0)+1; clearInterval(singer); Cat.at('off'); }; p.esc = () => DJ.playing && ask(); DJ.playing && DJ.why ? play(DJ.why) : ask(true);
  },
  slot:(p,id) => $('.right [data-cover="' + id + '"]',p.el) || $('.now [data-cover="' + id + '"]',p.el)
};

/* ------------------------------------------------------------------ add a star */
const MAKER = {Song:'Artist',Album:'Artist',Film:'Director',Series:'Made by',Book:'Author',Person:'What they do',Game:'Made by','Personal star':'In a few words'};
/* examples of a name. A personal star has no types: what it is, is up to the visitor */
const PERSONAL = ['Beijing in late autumn','Sunday evening light','My first summer in New York','My grandmother'];
const ADD = {q:'',cat:'All'};
PAGES.add = {
  bg:'detail', nav:'', scrollNarrow:true, ok:r => !r.id || r.id === 'personal' || !!Store.work(r.id), camera(r,o) { Sky.go(Sky.narrow() && (!r.id || r.id === 'personal') ? 'away' : 'star',o); }, html:() => '<div data-pic></div><div class="side on"></div>',
  mount(p,r) {
    const el = p.el, side = $('.side',el), pic = $('[data-pic]',el); let q = r.id ? '' : ADD.q, shelf = [], found = [], asked = [], net = 'idle', claude = 'idle', full = false, timer, ctl, heard = false, pick = null, on = {}, note = '', stop = () => {}, undo, idea = null, pics = '', edit = false;
    const lift = () => { pick = null; pics = ''; edit = false; pic.innerHTML = ''; Sky.draft(null); Sky.S.focus = null; Sky.S.lock = false; Sky.S.placed = false; Sky.S.zoom = 1; };
    let mine = r.id === 'personal';
    const own = (name,kind) => { const theme = kind === 'Personal star'; return {id:'c' + Date.now().toString(36),title:cap(name),by:'',year:'',kind,cat:KINDS[kind],genre:[],tags:[],more:{},out:null,line:theme ? 'Only my own words here. Nothing is looked up.' : 'Added by hand.',img:'',at:'hand',own:true}; };
    const line = w => [Names.kind(w.kind),w.by,w.year].filter(Boolean).join(', '), same = (a,b) => a.kind === b.kind && Mind.norm(a.title) === Mind.norm(b.title) && (!a.year || !b.year || Math.abs(a.year-b.year) < 2 || a.cat === 'Music') && (a.cat !== 'Music' || Mind.norm(a.by).slice(0,6) === Mind.norm(b.by).slice(0,6));
    /* one list: what came with the page, what the open catalogues found, what Claude found. The same thing is shown once. */
    const merged = () => { const out = []; for (const w of [...asked,...shelf,...found]) { const had = out.find(o => same(o,w)); if (had) { if (!had.img && w.img) had.img = w.img; if (w.at === 'Apple Music' && w.out) had.listen = {'Apple Music':w.out[1],...had.listen}; if (!had.out) had.out = w.out; if (!had.by) had.by = w.by; } else if (!Store.ids().some(id => same(Store.work(id),w))) out.push(w); } const t = Mind.norm(q.split(',')[0]); return out.map((w,i) => [w,asked.includes(w) ? -2 : Mind.norm(w.title) === t || (w.aka || '').split(' ').some(x => Mind.norm(x) === t) ? -1 : 0,i]).sort((a,b) => a[1]-b[1] || a[2]-b[2]).map(x => x[0]); };
    const paint = anim => {
      const box = $('[data-found]',side); if (!box) return; const t = q.trim(), url = /^https?:\/\//i.test(t); if (!t) { box.innerHTML = ''; return; }
      const k = Mind.norm(t), mine = url ? [] : Store.ids().filter(id => { const w = Store.work(id); return Mind.norm(w.title + (w.aka || '') + w.by).includes(k); }).slice(0,3), all = merged(), counts = Object.fromEntries(CATS.map(c => [c,all.filter(w => w.cat === c).length])), kinds = CATS.filter(c => counts[c]), cat = counts[ADD.cat] ? ADD.cat : 'All', list = cat === 'All' ? all : all.filter(w => w.cat === cat), few = full ? 40 : 6, row = (w,i,tail) => (Covers.known.set(w.id,w),'') + `<button class="hit" data-${tail === 'Open' ? 'm' : 'i'}="${esc(tail === 'Open' ? w.id : i)}"><img class="cover" data-cover="${esc(w.id)}" src="${esc(tail === 'Open' ? Store.cover(w.id) : w.img && !Covers.bad.has(w.img) ? w.img : Covers.draw(w))}" alt="" style="object-position:${w.pos || ''}"><span><b>${esc(w.title)}</b><span class="m">${esc(line(w))}</span></span><em>${esc(tail || '')}</em></button>`;
      box.innerHTML = `${mine.length ? `<h2 class="m" style="margin:18px 0 4px">In my universe</h2>${mine.map(id => row(Store.work(id),0,'Open')).join('')}` : ''}
${kinds.length > 1 ? `<div class="tabs" style="margin-top:8px">${['All',...kinds].map(c => `<button data-c="${c}" aria-pressed="${c === cat}">${esc(Names.cat(c))}<small>${c === 'All' ? all.length : counts[c]}</small></button>`).join('')}</div>` : list.length ? `<h2 class="m" style="margin:18px 0 4px">${list.length === 1 ? 'One match' : list.length + ' matches'}</h2>` : ''}
${list.slice(0,few).map((w,i) => row(w,i,'')).join('')}${list.length > few && !full ? `<button class="l44" data-full>Show ${Math.min(34,list.length-few)} more</button>` : ''}
${net === 'looking' ? '<p role="status" style="margin-top:14px;color:var(--glow)">Looking online</p>' : claude === 'looking' ? '<p role="status" style="margin-top:14px;color:var(--glow)">Claude is looking it up. This can take half a minute</p>' : claude === 'failed' ? '<p class="m" role="status" style="margin-top:14px">Claude could not find it this time.</p>' : Mind.on && claude === 'idle' && !url ? `<button class="u l44" data-ask style="margin-top:6px">${all.length ? 'Not here? Look it up with Claude' : 'Look it up with Claude'}</button>` : !all.length && net === 'done' && !url ? `<p class="m" style="margin-top:18px">Nothing here matches “${esc(t)}”.${Net.shut ? ' This preview cannot search the web.' : ''}</p>` : ''}
<section style="margin-top:26px" aria-label="Add it myself"><h2 class="m">${url ? 'Keep this link as' : 'Add “' + esc(t.length > 30 ? t.slice(0,30) + '…' : t) + '” myself, as a'}</h2><div class="kinds">${Object.keys(KINDS).map(x => `<button data-k="${x}">${esc(Names.kind(x))}</button>`).join('')}</div></section>`;
      $$('[data-i]',box).forEach(b => b.onclick = () => choose(list[b.dataset.i],$('img',b))); $$('[data-m]',box).forEach(b => b.onclick = () => go('star-' + b.dataset.m)); $$('[data-c]',box).forEach(b => b.onclick = () => { ADD.cat = b.dataset.c; full = false; paint(true); }); const f = $('[data-full]',box); if (f) f.onclick = () => { full = true; paint(); };
      const a = $('[data-ask]',box); if (a) a.onclick = askClaude; $$('[data-k]',box).forEach(b => b.onclick = () => { const w = own(url ? 'New star' : t,b.dataset.k); if (url) w.out = ['Link',t]; choose(w); });
      if (anim) Move.rise($$('.hit,h2,.tabs,.kinds',box),0,24);
      /* what is shown without a picture gets one: music as soon as Apple Music has answered, the rest once the search has settled */
      if (net !== 'idle') list.slice(0,few).filter(w => (net === 'done' || (heard && w.cat === 'Music')) && Pics.wants(w) && w.cat !== 'Personal Stars').forEach(w => Pics.find(w).then(ok => { const i = ok && box.isConnected && $(`.hit [data-cover="${CSS.escape(w.id)}"]`,box); if (i) i.src = w.img; }));
    };
    const askClaude = async () => { const t = q.trim(), c = new AbortController(); ctl && ctl.abort(); ctl = c; claude = 'looking'; net = 'done'; paint(); try { const l = await Mind.find(t,c.signal); if (c !== ctl) return; asked = l; claude = l.length ? 'done' : 'failed'; ADD.cat = 'All'; } catch (e) { if (c !== ctl) return; claude = 'failed'; } paint(true); };
    const look = () => {
      clearTimeout(timer); ctl && ctl.abort(); ctl = null; ADD.q = q; found = []; asked = []; heard = false; claude = 'idle'; full = false; const t = q.trim(), url = /^https?:\/\//i.test(t); $('[data-idle]',side).hidden = !!t; $('[data-clear]',side).hidden = !q; shelf = t && !url ? Search.shelf(t) : []; net = !t || Net.shut ? 'done' : 'looking'; paint(); if (!t || Net.shut) return;
      timer = setTimeout(async () => { const c = ctl = new AbortController(), late = setTimeout(() => c.abort(),9000); try { found = url ? [await Search.link(t,c.signal)] : await Search.online(t,c.signal,l => { if (c !== ctl) return; found = l; heard = true; paint(); }); } catch {} clearTimeout(late); if (c !== ctl) return; net = 'done'; paint(); },480);
    };
    const ask = first => {
      lift(); if (!first && Sky.narrow()) Sky.go('away'); el.classList.add('asking'); note = ''; clearTimeout(timer); ctl && ctl.abort(); ctl = null;
      const ways = `<div class="tabs" data-ways role="group" aria-label="What to add" style="flex:none;margin:40px 0 -18px"><button data-way="" aria-pressed="${!mine}">Find New Star</button><button data-way="1" aria-pressed="${mine}">Make a personal star</button></div>`, way = () => $$('[data-way]',side).forEach(b => b.onclick = () => { if (mine !== !!b.dataset.way) { mine = !mine; side.scrollTop = 0; ask(); } });
      if (mine) { make(ways,way,first); return; }
      const wait = Store.s.later.slice(0,3); Films.load().then(() => { if (!pick && el.isConnected && q.trim() && $('[data-found]',side)) { shelf = Search.shelf(q); paint(); } });
      side.innerHTML = `${ways}<label for="q" data-h style="margin:40px 0 0 -.05em;font-size:min(88px,18vw);line-height:.94;font-weight:500;letter-spacing:-.075em">What stayed<br>with you?</label><div class="line" style="margin-top:34px;flex:none"><div class="say"><div class="ghost" aria-hidden="true" style="white-space:nowrap;overflow:hidden"><span></span><i class="caret"></i></div><input id="q" autocomplete="off" value="${esc(q)}"></div><button class="m" data-clear hidden>Clear</button></div><div data-idle style="flex:none"><p class="m" style="margin-top:18px">A song, a film, a TV series, a book, a person or a game. A word works too, such as jazz or Korean.</p>${wait.length ? `<section style="margin-top:60px"><h2 class="m" style="margin-bottom:8px">Waiting in Later</h2>${wait.map(l => `<button class="hit" data-l="${esc(l.id)}">${Store.cover(l.id) ? coverImg(l.id) : '<i class="dot"></i>'}<span><b>${esc(T(l.id))}</b><span class="m">${esc(line(Store.work(l.id)))}</span></span></button>`).join('')}</section>` : ''}</div><div data-found style="flex:none;margin-top:14px"></div>`;
      way(); const i = $('#q',side), g = $('.ghost',side), ghost = () => { g.style.visibility = i.value ? 'hidden' : ''; $('.caret',g).hidden = document.activeElement === i; }; stop(); stop = typist($('span',g),['La La Land','Sunset Glow, BIGBANG','Faye Wong','Kafka on the Shore'],() => !i.value); i.oninput = () => { q = i.value; ghost(); look(); }; i.onfocus = i.onblur = ghost; ghost(); i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { const b = $('[data-i]',side) || $('[data-ask]',side); b && b.click(); } };
      $('[data-clear]',side).onclick = () => { q = i.value = ''; ghost(); look(); i.focus(); }; $$('[data-l]',side).forEach(b => b.onclick = () => choose(Store.work(b.dataset.l),$('img',b))); if (q) look(); Move.title($('[data-h]',side),first ? 380 : 60); Move.rise([$('.line',side),...$$('[data-idle]>p,[data-idle] h2,[data-idle] .hit',side)],first ? 480 : 160,50); if (!first) i.focus();
    };
    /* nothing to look up: only the visitor's own name for it */
    const make = (ways,way,first) => {
      side.innerHTML = `${ways}<h1 data-h style="margin:40px 0 0 -.05em;font-size:min(88px,18vw);line-height:.94;font-weight:500;letter-spacing:-.075em">Make a star<br>of your own</h1><form class="line" data-up style="margin-top:34px;flex:none"><div class="say"><div class="ghost" aria-hidden="true" style="white-space:nowrap;overflow:hidden"><span></span><i class="caret"></i></div><input id="own" aria-label="Its name" autocomplete="off" maxlength="60"></div><button class="pill" disabled style="margin-bottom:12px">Next</button></form>`;
      way(); const i = $('#own',side), g = $('.ghost',side), go = $('form .pill',side), ghost = () => { g.style.visibility = i.value ? 'hidden' : ''; $('.caret',g).hidden = document.activeElement === i; go.disabled = !i.value.trim(); }, eg = () => { stop(); stop = typist($('span',g),PERSONAL,() => !i.value); }; eg(); ghost(); i.oninput = i.onfocus = i.onblur = ghost;
      $('form',side).onsubmit = e => { e.preventDefault(); const t = i.value.trim(); if (!t) return; const w = own(t,'Personal star'); choose(w); edit = false; facts(); };
      Move.title($('[data-h]',side),first ? 380 : 60); Move.rise($$('[data-up]',side),first ? 480 : 160,60); if (!first) i.focus({preventScroll:true});
    };
    const tie = () => { const l = Find.links(pick.w), was = new Set(pick.links.map(x => x[0])); pick.links = l; l.forEach(x => { if (!was.has(x[0])) on[x[0]] = true; }); if (!pick.set) { pick.p = Store.spot(l.filter(x => on[x[0]])); } draft(); ties(); };
    const draft = () => { const l = pick.links.filter(x => on[x[0]]); Sky.draft({id:pick.w.id,work:pick.w,links:l,p:pick.p}); };
    const choose = (w,img) => {
      note = Store.s.drafts?.[w.id]?.note || '';
      Discovery.rememberPublic(w);
      stop(); clearTimeout(timer); ctl && ctl.abort(); ctl = null; const from = Move.box(img), links = Find.links(w); pick = {w,links,p:Store.spot(links)}; on = Object.fromEntries(links.map(l => [l[0],true])); edit = !!w.own; el.classList.remove('asking'); side.scrollTop = 0; el.scrollTop = 0; draft(); if (Sky.narrow()) Sky.go('star'); Object.assign(Sky.S,{focus:w.id,lock:true,placed:false,cover:[232,232,8],zoom:1,lit:.1,scroll:0}); Sky.turn(w.id); drawPic(); review();
      const c = $('[data-pic] .cover',el); if (c) { if (from) Move.fly('new',{src:c.src,el:c,from,dur:1000}); else Move.reveal([c],260); } else Move.rise($$('.spot',el),300);
      Pics.find(w).then(ok => { if (ok && pick && pick.w === w) drawPic(); });
      meet(w); if (w.cat !== 'Personal Stars' && !w.own && !(WORKS[w.id] && w.src) && !Net.shut) { const s = $('[data-look]',side); s.hidden = false; s.textContent = 'Looking up details'; Facts.fill(w).then(f => { const bare = !w.img; Facts.learn(w,f); if (pick && pick.w === w && f) { if (bare && w.img) drawPic(); meet(w,f.names); } }).catch(() => {}).finally(() => { if (pick && pick.w === w && $('[data-look]',side)) { $('[data-look]',side).hidden = true; facts(); tie(); } }); }
    };
    /* one person is one star, whatever the spelling. When it is not certain, the visitor decides */
    const meet = (w,names) => { const box = $('[data-twin]',side), t = box && !box.dataset.no && Facts.twin(w,names); if (!t) return; box.hidden = false; box.innerHTML = `<span style="color:var(--t)">${t.sure ? esc(T(t.id)) + ' is already in my universe.' : 'Is this the same person as ' + esc(T(t.id)) + '?'}</span> <a class="u l44" href="#star-${t.id}">${t.sure ? 'Open that star' : 'Yes, open that star'}</a>${t.sure ? '' : '<button class="l44" data-two>No, keep both</button>'}`; const b = $('[data-two]',box); if (b) b.onclick = () => { box.hidden = true; box.dataset.no = 1; }; };
    const drawPic = () => { const w = pick.w, th = w.cat === 'Personal Stars', src = pics || (th ? '' : w.img && !Covers.bad.has(w.img) ? w.img : Covers.draw(w)), [a,b] = th ? [232,232] : shape(w); pic.innerHTML = `<figure class="spot" style="width:${a}px;height:${b}px">${src ? `<img class="cover" data-cover="${esc(w.id)}" src="${esc(src)}" alt="${esc(w.title)}" style="width:100%;height:100%;object-position:${w.pos || ''}">` : '<label class="blank" style="width:100%;height:100%"><span class="lone">' + sign('camera') + 'Add photo</span><input class="sr" type="file" accept="image/*"></label>'}${src && (w.own || th) ? '<label class="under u">Use my own photo<input class="sr" type="file" accept="image/*"></label>' : ''}</figure>`; const i = $('input',pic); if (i) i.onchange = () => photo(i.files[0],u => { pics = u; drawPic(); }); if (Sky.S.focus === w.id) Sky.S.cover = [a,b,w.own ? 46 : 8]; };
    /* what is known about it. Everything can be changed, by hand, before it is placed. */
    const facts = () => {
      const w = pick.w, b = $('[data-meta2]',side), theme = w.cat === 'Personal Stars', known = Object.entries(w.more || {}).filter(([,v]) => w.own ? String(v || '').trim() : !blank(v)), open = b.dataset.open || edit, film = w.kind === 'Film' || w.kind === 'Series', keys = Names.once([...new Set([...(FIELDS[w.cat] || []),...Object.keys(w.more || {})])].filter(k => !(film && (k === 'Director, writer' || k === 'Director'))).map(k => [k,(w.more || {})[k] || ''])).map(([k]) => k);
      b.innerHTML = `${edit ? '' : `<div style="display:flex;flex-wrap:wrap;gap:4px 28px">${[w.by,w.year].some(Boolean) ? `<span>${esc([w.by,w.year].filter(Boolean).join(', '))}</span>` : ''}${!theme && (w.genre || []).length ? `<span class="m">${esc(Names.genres(w.genre).join(', '))}</span>` : ''}${Music.links(w).map(l => ext(...l)).join('')}<span style="margin-left:auto;display:flex;gap:24px">${known.length ? `<button class="m" data-mo>${open ? 'Show less' : 'Show more'}</button>` : ''}${w.kind === 'Book' && !w.own ? '<button data-eds>Choose my edition</button>' : ''}<button data-ed>${sign('pencil')}Edit Details</button></span></div><div data-edbox hidden style="margin-top:14px"></div>`}${edit ? `<div class="opt" role="group" aria-label="What is it" style="margin-top:0">${Object.keys(KINDS).map(k => `<button data-kd="${k}" aria-pressed="${k === w.kind}">${esc(Names.kind(k))}</button>`).join('')}</div><div class="facts" style="padding-top:14px"><label class="m">Name<input class="ed" data-f="title" value="${esc(w.title)}"></label>${theme ? '' : `<label class="m">${MAKER[w.kind]}<input class="ed" data-f="by" value="${esc(w.by)}"></label>${w.kind === 'Person' ? '' : `<label class="m">First released<input class="ed" data-f="year" inputmode="numeric" maxlength="4" value="${esc(w.year)}"></label>`}<label class="m">Genre<input class="ed" data-f="genre" value="${esc((w.genre || []).join(', '))}"></label>${keys.map(k => `<label class="m">${esc(Names.field(k))}<input class="ed" data-fk="${esc(k)}" value="${esc((w.more || {})[k] || '')}"></label>`).join('')}`}</div><div class="m" style="display:flex;gap:24px;margin-top:14px"><span>The name is enough. The rest can wait.</span><button data-ed style="margin-left:auto;color:var(--t)">Done</button></div>` : open && known.length ? `<div class="facts">${known.map(([k,v]) => `<div><span class="m">${esc(Names.field(k))}</span><span>${esc(v)}</span></div>`).join('')}</div><p class="m" style="margin-top:14px">${Facts.from(w)}</p>` : ''}`;
      const eds = $('[data-eds]',b); if (eds) eds.onclick = () => Facts.choose($('[data-edbox]',b),w,e => { pics = e.img; w.more['My edition'] = e.label; if (e.publisher) w.more.Publisher = e.publisher; b.dataset.open = 1; drawPic(); facts(); });
      const m = $('[data-mo]',b); if (m) m.onclick = () => { open ? delete b.dataset.open : b.dataset.open = 1; facts(); }; $('[data-ed]',b).onclick = () => { edit = !edit; if (!edit) { drawPic(); tie(); } facts(); title(); };
      $$('[data-f],[data-fk]',b).forEach(i => { i.oninput = () => { const v = i.value; if (i.dataset.fk) v.trim() ? w.more[i.dataset.fk] = v.trim() : delete w.more[i.dataset.fk]; else w[i.dataset.f] = i.dataset.f === 'genre' ? Mind.split(v) : i.dataset.f === 'title' ? v : v.trim(); if (film && i.dataset.f === 'by') { const k = w.more['Director, writer'] ? 'Director, writer' : 'Director'; v.trim() ? w.more[k] = v.trim() : delete w.more[k]; } if (i.dataset.f === 'title') title(); }; i.onchange = () => { if (!w.title.trim()) w.title = 'Untitled'; if (i.dataset.f === 'title' || i.dataset.f === 'by') drawPic(); tie(); }; });
      $$('[data-kd]',b).forEach(x => x.onclick = () => { w.kind = x.dataset.kd; w.cat = KINDS[w.kind]; if (w.cat === 'Personal Stars') { w.by = ''; w.year = ''; w.genre = []; } $('[data-kind]',side).textContent = Names.kind(w.kind); asks(); drawPic(); facts(); tie(); });
    };
    const title = () => { const h = $('h1',side), t = pick.w.title || 'Untitled'; h.textContent = t; h.className = isZh(t) ? 'zh' : ''; h.style.fontSize = `min(${size(t,80)}px,${t.length > 17 ? 12 : 17}vw)`; };
    const asks = () => { const a = ASK[pick.w.cat] || ASK['Personal Stars']; if (idea && idea.side === $('.muse',side)) idea.to(a); else { idea = muse(side,a,idea ? idea.at : 0); idea.side = $('.muse',side); } };
    const ties = () => { const box = $('[data-ties]',side); if (!box) return; box.innerHTML = pick.links.length ? `<h2 class="m" style="margin-bottom:6px">Connect it to</h2>${pick.links.map(([id,why,k]) => `<button class="tie" data-t="${id}" aria-pressed="${!!on[id]}"><i><svg aria-hidden="true" width="12" height="12" fill="none" stroke="#07100F" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.4l2.4 2.4 4.6-5.4"/></svg></i><b>${esc(T(id))}</b><span class="m">${esc(why)}</span><em class="m" style="font-style:normal">${RELATION[k] || RELATION.guess}</em></button>`).join('')}` : '<p class="m">Nothing I keep is connected to it yet. It can shine alone.</p>'; $$('[data-t]',box).forEach(b => b.onclick = () => { on[b.dataset.t] = !on[b.dataset.t]; b.setAttribute('aria-pressed',String(on[b.dataset.t])); draft(); }); };
    const review = () => {
      const w = pick.w;
      side.innerHTML = `<section><div class="m" data-up style="display:flex;justify-content:space-between;gap:24px"><span data-kind>${esc(Names.kind(w.kind))}</span><button data-back>Choose another</button></div>${H1(w.title,80)}<div data-meta2 data-up></div><p role="status" data-look hidden style="color:var(--glow);margin-top:4px"></p><div role="status" data-twin hidden class="m" style="display:flex;flex-wrap:wrap;align-items:baseline;gap:0 24px;margin-top:8px"></div></section>
<section class="note" data-up style="margin-top:44px" aria-label="My Notes"><div class="mod"><label class="h2" for="n">${sign('pen')}My Notes</label></div><div class="paper"><div aria-hidden="true" style="min-height:45px">​</div><textarea id="n" placeholder="Write something about this memory…">${esc(note)}</textarea></div>${MUSE}</section>
<section data-up data-ties style="margin-top:36px" aria-label="Connections"></section>
<div class="row" data-up style="flex:none;margin-top:auto;padding-top:32px"><button class="pill" data-place>Add to my universe</button><button class="l44" data-later>Later</button></div>`;
      facts(); asks(); ties(); const ta = $('#n',side), ink = $('.paper>div',side); ink.textContent = note + '​'; ta.oninput = () => { note = ta.value; ink.textContent = note + '​'; Sky.S.lit = .1+Math.min(.9,note.length/170); };
      $('[data-back]',side).onclick = () => ask();
      $('[data-place]',side).onclick = place; $('[data-later]',side).onclick = () => { finish(); if (!WORKS[w.id] || w.made) Store.s.custom[w.id] = w; Store.s.later = [{id:w.id,from:(pick.links[0] || [])[0] || ''},...Store.s.later.filter(x => x.id !== w.id)]; Store.save(); const b = Move.box($('[data-pic] .cover',el)); if (b) Move.toNav('collections',w.id,b); const t = w.title; lift(); done(t,'is waiting in Later.',`<button class="pill" data-more>Add another</button><a class="u l44" href="#collections">See Later</a>`); };
      Move.title($('h1',side),140); Move.rise($$('[data-up]',side),220,70);
    };
    const finish = () => { const w = pick.w; w.title = w.title.trim() || 'Untitled'; delete w.own; if (WORKS[w.id] && WORKS[w.id] !== w) { const {img,...rest} = w; Object.assign(WORKS[w.id],rest); if (img) WORKS[w.id].img = img; (Store.s.more = Store.s.more || {})[w.id] = w.more; } ADD.q = ''; };
    const done = (t,say,buttons,counts = '') => { side.innerHTML = `<section aria-live="polite" style="margin:auto 0;display:flex;flex-direction:column;gap:26px"><div>${H1(t,120)}<p class="m" data-up style="font-size:33px;line-height:1.36;letter-spacing:-.025em">${say}</p></div>${counts}<div class="row" data-up style="margin-top:18px">${buttons}</div></section>`; Move.title($('h1',side),120); Move.rise($$('[data-up]',side),300,110); $('[data-more]',side).onclick = () => { q = ''; shelf = found = asked = []; net = 'idle'; ask(); }; };
    const place = () => {
      finish(); const w = pick.w, keep = pick, n0 = Object.keys(Store.s.stars).length, l0 = Store.s.links.length, b = $('[data-pic] .cover',el), from = Move.box(b), src = b && b.src, links = pick.links.filter(l => on[l[0]]); undo = Store.snapshot(); Store.add(w,links,{p:pick.p,note,photo:pics}); Sky.draft(null); Object.assign(Sky.S,{placed:true,zoom:.9,cover:null}); refreshTotal();
      pic.innerHTML = ''; if (from) Move.fly('new',{src,pos:w.pos,from,to:() => { const s = Sky.pos(w.id); return s ? {x:s.x,y:s.y,w:8,h:8} : null; },dur:1500,fade:'out'});
      done(w.title,'is in my universe now.',`<button class="pill" data-more>${w.cat === 'Personal Stars' ? 'Make another' : 'Add another'}</button><a class="u l44" href="#star-${w.id}">Open this star</a><a class="u l44" href="#home">See my universe</a><button class="m l44" data-undo>Undo</button>`,`<p class="counts" data-up style="flex:none"><span><b data-n>${n0}</b>stars</span><span><b data-l>${l0}</b>connections</span></p>`);
      setTimeout(() => { if ($('[data-n]',side)) { Move.tick($('[data-n]',side),n0+1); Move.tick($('[data-l]',side),l0+links.length); } },900); if (!reveal(w.id) && w.at === 'Looked up by Claude' && Mind.on && Mind.web) enrich(w.id).then(() => reveal(w.id)).catch(() => {}); $('[data-undo]',side).onclick = () => { undo(); refreshTotal(); pick = keep; draft(); Object.assign(Sky.S,{focus:w.id,lock:true,placed:false,zoom:1,cover:[232,232,8]}); Sky.turn(w.id); drawPic(); review(); };
    };
    p.leave = () => { stop(); clearTimeout(timer); ctl && ctl.abort(); if (pick && !Store.has(pick.w.id)) Sky.draft(null); }; p.tap = id => { if (id && Store.has(id) && (!pick || id !== pick.w.id || Sky.S.placed)) go('star-' + id); };
    Mind.ready.then(ok => { if (ok && !pick && el.isConnected) paint(); });
    if (r.id && Store.has(r.id)) return go('star-' + r.id); if (r.id && r.id !== 'personal') choose({...Store.work(r.id),more:{...Store.work(r.id).more}}); else ask(true);
  },
  tap(id) { page.tap && page.tap(id); }, slot:(p,id) => $('[data-pic] [data-cover="' + id + '"]',p.el), delay:420
};

/* ------------------------------------------------------------------ going from one page to the next */
const viewOf = v => v === 'near' || v === 'cat' ? 'home' : v;
const parse = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {} const i = h.indexOf('-'), r = i < 0 ? {view:h,id:''} : {view:h.slice(0,i),id:h.slice(i+1)}, P = PAGES[viewOf(r.view)]; if (!P || (r.view === 'near' && !Store.has(r.id) && !CaseStudy.key(r.id)) || (r.view === 'cat' && !CATS.some(c => slug(c) === r.id)) || (P.ok && !P.ok(r))) return {view:'home',id:''}; return r; };
function build(r) {
  const P = PAGES[viewOf(r.view)], el = document.createElement('div'), html = P.html(r); el.className = 'page' + (P.scroll || (P.scrollNarrow && Sky.narrow()) ? ' scroll' : ''); el.innerHTML = P === PAGES.home ? html.replace('</footer>',COPYRIGHT(true) + '</footer>') : html;
  if (P !== PAGES.home) ($('.side',el) || el).insertAdjacentHTML('beforeend',COPYRIGHT());
  $('#pages').append(el); const p = {el,P}; P.mount(p,r);
  if (P.scrollNarrow && Sky.narrow()) { el.addEventListener('scroll',() => Sky.S.scroll = el.scrollTop,{passive:true}); el.addEventListener('click',e => { if (e.target === el || e.target.closest('.spot,[data-pic]') === e.target) Sky.tap(e.clientX,e.clientY); }); } return p;
}
function route() {
  const next = parse(), prev = cur; if (prev && prev.view === next.view && prev.id === next.id) return; const P = PAGES[viewOf(next.view)], old = page, same = old && old.P === P && P.update; cur = next;
  Journey.enter(next,prev,old);
  // Keep the category camera and selection on the existing navigation trail.
  if (prev?.view === 'cat' && !same) {
    prev.camera = {yaw:Sky.cam.yaw, pitch:Sky.cam.pitch, zoom:Sky.S.zoom, selected:Sky.S.peek};
  }
  if (next.view === 'cat' && !same) {
    const origin = trail.find(item => item.view === 'cat' && item.id === next.id);
    next.camera = origin?.camera;
  }
  document.title = next.id && Store.work(next.id) ? T(next.id) + ' · Cosmelody' : 'Cosmelody';
  $$('[data-bg]').forEach(i => i.classList.toggle('on',i.dataset.bg === P.bg)); $$('[data-nav]').forEach(a => a.dataset.nav === P.nav ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  const main = ['home','collections','archive','dj'].includes(viewOf(next.view)), act = $('#act'), last = trail[trail.length-1]; if (main) trail = [next]; else if (prev && ['view','open','thread'].includes(next.view)) trail = [...trail.filter(t => t.view !== next.view),next];
  const from = [...trail].reverse().find(t => t !== next) || {view:'home',id:''}; act.write(main ? 'Add New Star' : 'Close'); act.href = '#' + (main ? 'add' : next.view === 'star' && ['home','near'].includes(from.view) || next.view === 'explore' && ['home','near'].includes(from.view) ? 'near-' + next.id : next.view === 'add' ? (['home','near'].includes(from.view) ? 'home' : from.view + (from.id ? '-' + from.id : '')) : from.view + (from.id ? '-' + from.id : ''));
  if (['star','explore'].includes(next.view) && Journey.back !== next.view+'-'+next.id) act.href = '#'+Journey.back;
  /* where covers are now, before anything moves */
  const ids = [...new Set([prev && prev.id,next.id,...(next.view === 'open' ? threadOf(next.id).ids : []),...(prev && prev.view === 'open' && old.el ? $$('.cards [data-cover]',old.el).map(i => i.dataset.cover) : [])].filter(id => id && Store.work(id) && Store.cover(id)))], was = {};
  if (old) for (const id of ids) { const s = old.P.slot && old.P.slot(old,id), b = s && Move.box(s); if (Move.inView(b)) { was[id] = {...b,pos:getComputedStyle(s).objectPosition}; s.style.visibility = 'hidden'; } else { const q = Sky.pos(id); if (q && Sky.cam.a > .3) was[id] = {x:q.x,y:q.y,w:Math.max(10,q.half*2),h:Math.max(10,q.half*2),star:true}; } }
  P.camera(next,{dive:next.view === 'star' && prev ? .3 : 0,dur:next.view === 'star' || (prev && prev.view === 'star') ? (next.view === 'star' ? 1200 : 1000) : 1100,cut:!prev && false});
  if (same && !(next.view === 'view' && !old)) { P.update(old,next); }
  else { if (old) { old.leave && old.leave(); Move.leave(old.el); } page = null; page = build(next); if (viewOf(next.view) !== 'home') { const d = prev ? P.delay || 180 : 300; if (next.view !== 'view') Move.title($('.side h1,.found h1,.body>div>h1:not([data-title])',page.el),d-60); Move.rise($$('[data-up]',page.el),d,70); } if (next.view === 'open') Move.reveal($$('.cards .bare,.cards .cover',page.el).filter(c => !ids.includes(c.dataset.cover)),520); }
  Journey.restore(page,next);
  if (viewOf(next.view) === 'dj') {} else if (old && old.P === PAGES.dj) Cat.at('off');
  for (const id of ids) { const a = was[id], to = P.slot && page && P.slot(page,id), b = to && Move.box(to), src = Store.cover(id), pos = Store.work(id).pos, near = next.view === 'star' || (prev && prev.view === 'star');
    if (b && Move.inView(b)) { const q = a || (Sky.pos(id) && Sky.cam.a > .3 ? {...Sky.pos(id),w:10,h:10,star:true} : null); if (q && prev) Move.fly(id,{src,pos,el:to,from:q,follow:next.view === 'star' || next.view === 'near' ? id : null,dur:next.view === 'star' ? 1200 : next.view === 'near' ? 1050 : 850,soft:!near && !q.star,fade:q.star ? 'in' : null}); else if (next.view !== 'home') Move.reveal([to],320); }
    else if (a && !a.star) Move.fly(id,{src,pos:a.pos,from:a,to:() => { const s = Sky.pos(id); return s ? {x:s.x,y:s.y,w:6,h:6} : null; },dur:Sky.PLACE === 'away' ? 400 : 900,fade:'out'}); }
  if (next.view === 'star' && prev && prev.view === 'cat') Sky.S.hide = next.id;
}
Sky.ontap = id => { const P = PAGES[viewOf(cur.view)]; P.tap && P.tap(id); };
Sky.onhold = id => { if (Store.work(id)) go('explore-' + id); };
addEventListener('hashchange',route);
addEventListener('keydown',e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) { if (e.key === 'Escape') e.target.blur(); return; } if (e.defaultPrevented) return; if (e.key === 'Escape') { if ($('[data-relation].on')) Sky.hushLine(); else if (page && page.esc && DJ.playing && cur.view === 'dj') page.esc(); else if ($('#act').dataset.says === 'Close') $('#act').click(); else if (cur.view === 'cat' && Sky.S.peek) page.peek(null); else if (cur.view !== 'home' && viewOf(cur.view) === 'home') go('home'); } page && page.key && page.key(e); });
let wideWas = Sky.narrow(); addEventListener('resize',() => { if (Sky.narrow() !== wideWas) { wideWas = Sky.narrow(); if (page) { page.leave && page.leave(); remake(); } } });
refreshTotal(); introDelay = 1500; Sky.sync(true); route(); Sky.start(); introDelay = 120; setTimeout(() => Pics.warm(),2500);
