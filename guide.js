/* The guide: a small cat that waits at the edge of the screen and explains one thing at a time.
   It only looks at the page. It never clicks, adds, searches or changes anything, and it keeps three facts:
   whether the welcome was seen, whether it is turned off, and where it is docked. */
const Guide = (() => {
  const DWELL = 500, REST = 3000, BYE = 2800, KEY = 'my-universe-guide-1', GAP = 12;
  const TOUCH = matchMedia('(hover: none)');

  const WELCOME = 'Hi! Hover a button or my ears for help. Drag me to any screen edge. You can turn me off anytime.';
  const WELCOME_TOUCH = 'Hi! Tap me for help. Drag me to any screen edge. You can turn me off anytime.';
  const GOODBYE = "Okay, I'll curl up at the Personal DJ booth. See you there!";
  const SKY = 'Drag to turn your universe and see more stars.';
  const STAR = 'Choose a star to bring it closer.';

  /* ---------------------------------------------------------------- what each control does. The first match wins */
  const on = (...views) => views.includes(cur && cur.view);
  const says = el => (el.dataset.says || el.textContent).trim();
  const CATEGORY = {
    Music:'Focus on the music in your universe.', Screen:'Focus on the films and TV series in your universe.',
    Books:'Focus on the books in your universe.', People:'Focus on the people in your universe.',
    Games:'Focus on the games in your universe.', 'Personal Stars':'Focus on the stars you made for memories, places and feelings.'
  };
  const TIPS = [
    ['[data-nav=home]', 'Go back to your map of stars.'],
    ['[data-nav=collections]', 'Discover themes connecting the things you have kept.'],
    ['[data-nav=archive]', 'Browse everything you have added to your universe.'],
    ['[data-nav=dj]', 'Share a mood and find a song to match.'],
    ['#act', el => says(el) === 'Close' ? 'Close this page and go back.' : 'Find something to add to your universe, or create your own star.'],
    ['[data-cat]', el => CATEGORY[el.dataset.cat]],
    ['[data-re]', 'Bring the whole map back to the middle.'],
    ['[data-pause]', el => says(el) === 'Play' ? 'Let your universe turn again.' : 'Stop your universe from turning.'],
    ['.one button', STAR],
    ['[data-mo]', el => says(el) === 'Show less' ? 'Hide the extra details. You can bring them back anytime.' : 'See more details about this work.'],
    ['[data-del]', 'Take this star out of your universe. You can undo it right after.'],
    ['[data-connect]', 'Connect this star to another one, and say why if you like.'],
    ['[data-list]', 'See which stars this one is connected to.'],
    ['.side [data-q]', 'Get another prompt to write about.'],
    ['[data-fr]', 'Read your note again for new keywords.'],
    ['[data-ew]', 'Add or remove keywords yourself.'],
    ['[data-look]', 'Look up the details of this work again.'],
    ['[data-eds]', 'Choose the edition you read. Its cover comes with it.'],
    ['[data-ed]', el => says(el) === 'Edit Details' ? 'Correct or add details yourself.' : null],
    ['[data-aw]', 'Add a keyword of your own.'],
    ['[data-way]', el => el.dataset.way ? 'Make a star for something from your own life.' : 'Search for a song, a film, a TV series, a book, a person or a game.'],
    ['a[target=_blank]', el => 'Look for this on ' + says(el).replace('↗','').trim() + ', in a new tab.'],
    ['[data-place]', 'Add this star to your universe.'],
    ['.way [data-add]', 'Add this to your universe, connected to the star you came from.'],
    ['[data-case-save]', 'Add this to your universe. A note you wrote comes along.'],
    ['.way [data-later], .side [data-later], .now [data-later]', el => says(el) === 'In Later' ? 'Take this out of Later.' : 'Keep it for another day. It waits on the Collections page.'],
    ['.way [data-no]', 'Skip this one and see fewer like it.'],
    ['.ways [data-next]', 'See three other ways to go from here.'],
    ['[data-keep]', el => on('open') ? 'Save your changes to this collection.' : says(el) === 'Open this star' ? 'See this song’s details and your own notes.' : 'Add this song as a star. You’ll find it on the My Universe map.'],
    ['[data-back]', el => on('open') ? 'Go back to the last saved version.' : null],
    ['[data-name]', 'Give this collection a name of your own.'],
    ['.acts [data-more]', 'Put another of your stars in this collection.'],
    ['[data-go]', 'Hide this collection. You can bring it back anytime.'],
    ['[data-hidden], [data-show]', 'See the collections you have hidden.'],
    ['[data-restore]', 'Bring this collection back to Collections.'],
    ['.cards [data-x]', 'Take this star out of the collection. It stays in your universe.'],
    ['a[href^="#thread-"]', 'See what these stars have in common.'],
    ['a[href^="#open-"]', 'See every star in this collection, and why it belongs.'],
    ['a[href="#add-personal"]', 'Make a star for something from your own life.'],
    ['a[href^="#add-"], [data-l]', 'Take this out of Later and add it to your universe.'],
    ['[data-rm]', 'Take this out of Later. You can undo it right after.'],
    ['.kind a[href="#home"]', 'Show every category again.'],
    ['[data-reset]', 'Restore the demo stars. This clears the stars, notes, connections and edits you added.'],
    ['[data-sort]', 'Sort stars by when you added them (newest first) or by title (A to Z).'],
    ['.tabs [data-c]', el => on('archive') ? 'Show only this part of your archive.' : null],
    ['.mood .round', 'Say your mood out loud instead of typing it.'],
    ['.mood .pill', 'Find one song for the mood you wrote.'],
    ['[data-ch]', 'Start again with a different mood.'],
    ['.now [data-next], .right [data-next]', 'Hear about a different song.'],
    ['#cat', el => el.dataset.at === 'small' ? 'Clear your last answer and tell me how you feel now.' : null],
    ['a[href^="#explore-"]', 'Discover works and people connected to this star.'],
    ['a[href^="#star-"]', 'Open this star to see its details and your notes.'],
    ['.tile', 'Take a closer look at this star.']
  ];
  function tipFor(el) {
    for (const [where,text] of TIPS) if (el.matches(where)) return typeof text === 'function' ? text(el) : text;
    return null;
  }
  /* the DJ is the same cat, so the guide is never on that page */
  const booth = () => on('dj');
  const control = node => node instanceof Element ? node.closest('a, button') : null;

  /* ---------------------------------------------------------------- what is remembered */
  const keep = {seen:false, off:false, edge:'bottom', at:.02};
  try {
    const was = JSON.parse(localStorage.getItem(KEY)) || {};
    keep.seen = was.seen === true; keep.off = was.off === true;
    if (['top','right','bottom','left'].includes(was.edge)) keep.edge = was.edge;
    if (was.at >= 0 && was.at <= 1) keep.at = was.at;
  } catch { /* without storage the guide still works, it only forgets */ }
  const save = () => { try { localStorage.setItem(KEY,JSON.stringify(keep)); } catch { /* as above */ } };

  /* ---------------------------------------------------------------- the elements */
  const root = document.createElement('aside');
  root.id = 'guide'; root.setAttribute('aria-label','Guide');
  root.innerHTML = `<button class="gcat" aria-label="Guide cat, show help" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowRight Alt+ArrowDown Alt+ArrowLeft"><span class="kitten" aria-hidden="true">
  <span class="chest"><img src="artwork/guide-tabby.png" alt="" draggable="false"></span>
  <span class="neck"><span class="head"><img src="artwork/guide-tabby.png" alt="" draggable="false">
    <svg class="lids" viewBox="0 0 1254 1254" focusable="false">
      <defs>
        <linearGradient id="lid-fur" x2="0" y2="1"><stop stop-color="#50553c"/><stop offset=".56" stop-color="#848967"/><stop offset="1" stop-color="#a6ac87"/></linearGradient>
        <filter id="lid-soft"><feGaussianBlur stdDeviation="6"/></filter>
      </defs>
      <g filter="url(#lid-soft)" fill="url(#lid-fur)">
        <path d="M490 442 Q527 402 594 434 L613 508 Q533 541 490 479Z"/>
        <path d="M691 435 Q753 402 800 441 L796 486 Q733 539 686 505Z"/>
        <path d="M496 463 Q545 504 602 474 M692 475 Q747 504 797 461" stroke="#222617" stroke-width="13" fill="none"/>
      </g>
    </svg>
  </span></span>
</span></button>
<div class="gsay"><p></p><button class="gx" aria-label="Close this tip">×</button><button class="goff">Turn off guide</button></div>
<div class="sr" role="status" aria-live="polite"></div>`;
  document.body.append(root);
  const cat = root.querySelector('.gcat'), bubble = root.querySelector('.gsay'), words = bubble.querySelector('p'), live = root.querySelector('.sr');
  const help = document.createElement('button');
  help.id = 'help'; help.textContent = 'Help'; help.setAttribute('aria-label','Help, show the guide');
  document.getElementById('act').before(help);

  /* ---------------------------------------------------------------- where the cat stands
     x and y are the middle of the cat. Its base always faces the edge, so the ears point into the screen */
  // The side pose pivots at the shoulder. The ears lead on the way out.
  function pose() {
    const {w,h} = size();
    if (flat()) return {span:w,depth:h,reach:h/2,angle:keep.edge==='top'?180:0};
    const tilt = out ? 17 : 39, radians = tilt*Math.PI/180;
    const span = w*Math.sin(radians)+h*Math.cos(radians);
    return {span, depth:h*.64, reach:h*.42, angle:keep.edge==='left'?tilt:-tilt};
  }
  let out = false, open = false, leaving = false, spot = 0, target = null;
  const flat = () => keep.edge === 'top' || keep.edge === 'bottom';
  const size = () => { const h = Math.round(Math.min(innerWidth < 600 ? 132 : 170,innerHeight*.34)); return {h, w:Math.round(h*.74), peek:Math.round(h*.285)}; };
  const length = () => flat() ? innerWidth : innerHeight;
  const clamp = (v,a,b) => Math.max(a,Math.min(Math.max(a,b),v));
  function box(c,depth) {
    const {span:w} = pose(), W = innerWidth, H = innerHeight, a = c-w/2, b = c+w/2;
    return {bottom:{left:a,right:b,top:H-depth,bottom:H}, top:{left:a,right:b,top:0,bottom:depth},
      left:{left:0,right:depth,top:a,bottom:b}, right:{left:W-depth,right:W,top:a,bottom:b}}[keep.edge];
  }
  const meet = (a,b,m = 0) => a.left < b.right+m && a.right > b.left-m && a.top < b.bottom+m && a.bottom > b.top-m;
  /* the nearest place along the edge that covers none of these boxes */
  function free(want,depth,boxes) {
    const {span:w} = pose(), lo = w/2+4, hi = length()-w/2-4, c = clamp(want,lo,hi), near = {top:b => b.top < depth, bottom:b => b.bottom > innerHeight-depth, left:b => b.left < depth, right:b => b.right > innerWidth-depth}[keep.edge], hits = boxes.filter(near);
    const ok = v => v >= lo && v <= hi && !hits.some(b => meet(box(v,depth),b));
    if (ok(c)) return c;
    const tries = hits.flatMap(b => flat() ? [b.left-w/2-6,b.right+w/2+6] : [b.top-w/2-6,b.bottom+w/2+6]).filter(ok).sort((a,b) => Math.abs(a-c)-Math.abs(b-c));
    return tries.length ? tries[0] : null;
  }
  /* some links are wider than their words, so the words are measured */
  const inked = el => { if (!el.textContent.trim()) return el.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
  /* small controls and the star count. Large cards may have a pair of ears over one corner */
  const controls = () => [...document.querySelectorAll('a, button, input, textarea, .counts span, .mix span, .mix label')]
    .filter(el => !root.contains(el) && !el.closest('.gone, .sr') && el.checkVisibility({visibilityProperty:true,opacityProperty:false}))
    .map(inked).filter(b => b.width > 4 && b.height > 4 && b.width < 460 && b.height < 80);
  function stand(quick) {
    const {span:w,depth:h,reach,angle} = pose(), {peek} = size(), want = keep.at*length(), inside = v => clamp(v,w/2+4,length()-w/2-4);
    let depth = h, at = null;
    if (out) at = target ? free(spot || want,h,[target.getBoundingClientRect()]) : null;
    else { const boxes = controls(); for (const part of [1,.7,.45,.25]) { depth = Math.round(peek*part*(flat()?1:.51)); at = free(want,depth,boxes); if (at !== null) break; } /* a full row: show less of the ears */ }
    spot = at ?? inside(out ? spot || want : want);
    const inward = depth-reach, W = innerWidth, H = innerHeight;
    const [x,y] = {bottom:[spot,H-inward], top:[spot,inward], left:[inward,spot], right:[W-inward,spot]}[keep.edge];
    root.classList.toggle('side-peek',!flat());
    root.style.setProperty('--inward',keep.edge==='right' ? '-1' : '1');
    place(x,y,angle,quick);
    root.classList.toggle('out',out);
    if (open) talk(quick);
  }
  function place(x,y,angle,quick) {
    const {w,h} = size();
    if (quick) { cat.style.transition = 'none'; }
    cat.style.width = w + 'px'; cat.style.height = h + 'px';
    cat.style.transform = `translate(${x-w/2}px,${y-h/2}px) rotate(${angle}deg)`;
    if (quick) { cat.offsetWidth; cat.style.transition = ''; }
  }
  /* the bubble opens into the screen, and moves to another side when it would leave the screen or cover the control */
  function talk() {
    const me = box(spot,pose().depth), b = {w:bubble.offsetWidth,h:bubble.offsetHeight}, W = innerWidth, H = innerHeight, t = target && target.getBoundingClientRect();
    const midX = (me.left+me.right)/2-b.w/2, midY = (me.top+me.bottom)/2-b.h/2;
    const sides = {up:[midX,me.top-b.h-10], down:[midX,me.bottom+10], right:[me.right+10,midY], left:[me.left-b.w-10,midY]};
    const order = {bottom:['up','right','left'], top:['down','right','left'], left:['right','up','down'], right:['left','up','down']}[keep.edge];
    let best = null;
    for (const side of order) {
      const x = clamp(sides[side][0],GAP,W-b.w-GAP), y = clamp(sides[side][1],GAP,H-b.h-GAP), r = {left:x,top:y,right:x+b.w,bottom:y+b.h};
      const bad = (meet(r,me) ? 2 : 0)+(t && meet(r,t) ? 1 : 0);
      if (!best || bad < best.bad) best = {x,y,bad};
    }
    bubble.style.left = best.x + 'px'; bubble.style.top = best.y + 'px';
  }

  /* ---------------------------------------------------------------- coming out and going back */
  let rest = 0, wait = 0, holding = new Set(), said = '', by = '';
  const hush = () => { clearTimeout(rest); rest = 0; };
  /* a moment (REST) after the last thing that kept the cat here */
  function settle() { hush(); if (!leaving && !holding.size && !drag) rest = setTimeout(tuck,REST); }
  const hold = why => { holding.add(why); hush(); };
  const let_go = why => { if (holding.delete(why) && out) settle(); };
  function tuck() {
    if (leaving || drag) return;
    hush(); holding.delete('target'); out = open = false; target = null; by = ''; live.textContent = '';
    root.classList.remove('open'); stand();
  }
  // Small one-shot gestures, timed independently from the guide's rest timer.
  const head = cat.querySelector('.head'), lids = cat.querySelector('.lids');
  let gesture, blink;
  function react(kind) {
    gesture?.cancel(); blink?.cancel();
    if (Sky.still.matches || !head.animate) return;
    const sign = keep.edge==='right' ? -1 : 1;
    const poses = {
      peek:[[0,0,0],[.23,-2,3],[.7,-1,-2],[1,0,0]],
      listen:[[0,0,0],[.32,1,-6],[.76,0,-5],[1,0,0]],
      nod:[[0,0,0],[.4,3,2],[1,0,0]],
      bye:[[0,0,0],[.32,3,-4],[.7,2,-4],[1,0,0]]
    };
    const time = {peek:850,listen:1450,nod:500,bye:1750}[kind];
    gesture = head.animate(poses[kind].map(([offset,y,angle]) => ({
      offset,transform:'translateY('+y+'%) rotate('+angle*sign+'deg)',easing:'ease-in-out'
    })),{duration:time});
    const slow = kind==='bye';
    blink = lids.animate([{opacity:0},{opacity:1,offset:.36},{opacity:1,offset:.55},{opacity:0}],
      {duration:slow ? 570 : 186,delay:slow ? 460 : kind==='peek' ? 1080 : 190});
  }
  function tell(text,from,how) {
    if (root.hidden || leaving || keep.off || drag || booth()) return;
    const fresh = words.textContent !== text, sliding = !out;
    if (how !== 'keys') holding.delete('target');
    if (how === 'keys' && root.contains(document.activeElement)) hold('focus');
    target = from || null; by = how; out = true;
    words.textContent = text;
    if (fresh && open && words.animate && !Sky.still.matches) words.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});
    if (how !== 'mouse' && said !== text) { said = text; live.textContent = text; }
    open = true; stand(); root.classList.add('open');
    if (sliding || fresh) react(sliding ? 'peek' : 'listen');
    /* reading time starts once the bubble is fully there */
    hush(); if (!holding.size) rest = setTimeout(tuck,REST+(sliding && !Sky.still.matches ? 500 : 0));
  }
  const hello = how => { said = ''; tell(TOUCH.matches ? WELCOME_TOUCH : WELCOME,null,how); };

  /* ---------------------------------------------------------------- what starts a tip */
  let typed = 0, dead = null, tabbed = false, moved = {x:-99,y:-99}, shownSky = '';
  const busy = () => root.hidden || document.activeElement?.matches('textarea,input:not([type=range])') || performance.now()-typed < 2500 || !!document.querySelector('dialog[open], [role=dialog]:not([hidden]), [aria-modal=true]')
    || !!document.querySelector('.page:not(.gone) [data-editor]:not([hidden]) input') || !!(document.activeElement && document.activeElement.isContentEditable);
  const cancel = () => { clearTimeout(wait); wait = 0; };
  function soon(text,el,how) { cancel(); wait = setTimeout(() => { if (!busy() && (!el || el.isConnected)) { if (el && how === 'keys') holding.add('target'); tell(text(),el,how); } },DWELL); }

  addEventListener('pointerover',e => {
    if (root.hidden || e.pointerType === 'touch' || keep.off || root.contains(e.target) || holding.has('focus')) return;
    const el = control(e.target), was = control(e.relatedTarget);
    if (el && el === was) return;
    cancel(); if (by === 'mouse') let_go('target');
    if (el && el !== help && el !== dead && tipFor(el)) soon(() => tipFor(el) || '',el,'mouse');
  },true);
  /* the sky is one canvas, so the pointer has to come to rest on it. Each of its two tips comes once per page, or the cat would never sit still */
  addEventListener('pointermove',e => {
    if (root.hidden || e.pointerType === 'touch' || holding.has('focus')) return;
    if (Math.hypot(e.clientX-moved.x,e.clientY-moved.y) < 3) return;
    moved = {x:e.clientX,y:e.clientY}; dead = null;
    if (e.target.id !== 'map' || keep.off) return;
    cancel(); if (e.buttons || !on('home','near','cat')) return;
    wait = setTimeout(() => {
      const star = Sky.S.hover, text = star ? STAR : SKY;
      if (busy() || Sky.S.place === 'star' || shownSky.includes(star ? 's' : 'b')) return;
      shownSky += star ? 's' : 'b'; holding.delete('target'); tell(text,null,'mouse');
    },DWELL);
  },true);
  /* pressing a control always does what it did before. The guide just stops explaining it */
  addEventListener('pointerdown',e => { tabbed = false; if (!root.contains(e.target)) { cancel(); dead = control(e.target); let_go('target'); } },true);
  addEventListener('pointerout',e => {
    const el = control(e.target);
    if (el && el !== control(e.relatedTarget) || e.target.id === 'map') cancel();
  },true);
  addEventListener('wheel',cancel,{capture:true,passive:true});
  addEventListener('input',() => { typed = performance.now(); cancel(); },true);
  addEventListener('keydown',e => { tabbed = e.key === 'Tab'; },true);
  addEventListener('focusin',e => {
    if (root.hidden || root.contains(e.target) || keep.off) return;
    if (e.target.matches('input,textarea,[contenteditable=true]')) { cancel(); tuck(); return; }
    if (by === 'keys') let_go('target'); if (!tabbed) return;
    const el = control(e.target); cancel();
    if (el && el !== help && tipFor(el)) soon(() => tipFor(el) || '',el,'keys');
  });
  addEventListener('hashchange',() => { cancel(); shownSky = ''; let_go('target'); target = null; visit(); });
  let scrolled = 0; addEventListener('scroll',() => { clearTimeout(scrolled); scrolled = setTimeout(() => { if (!out && !drag) stand(); },260); },{capture:true,passive:true});
  addEventListener('resize',() => { if (drag) return; spot = 0; stand(true); });

  /* Leave dialogs and active editors in charge of Escape. */
  addEventListener('keydown',e => {
    if (e.key !== 'Escape' || !open || leaving || busy() || document.querySelector(':popover-open')) return;
    const inside = root.contains(document.activeElement), mine = inside || by === 'keys';
    if (!mine && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (inside) focusCat(); holding.clear();
    tuck();
  },true);

  /* ---------------------------------------------------------------- the cat and its bubble */
  let ears = 0, quiet = false;
  const focusCat = () => { quiet = true; cat.focus({preventScroll:true}); quiet = false; };
  for (const part of [cat,bubble]) {
    part.addEventListener('pointerenter',e => { if (e.pointerType === 'touch') return; cancel(); hold('over'); if (part === cat && !open && !leaving) ears = setTimeout(() => { if (!open && !drag) hello('mouse'); },DWELL); });
    part.addEventListener('pointerleave',e => { clearTimeout(ears); if (e.pointerType !== 'touch') let_go('over'); });
  }
  root.addEventListener('focusin',() => {
    if (quiet || !document.activeElement.matches(':focus-visible')) return;
    cancel(); hold('focus'); if (document.activeElement === cat) tell('Press Enter for help, or Alt and an arrow key to move me to another edge.',null,'keys');
  });
  root.addEventListener('focusout',e => { if (!root.contains(e.relatedTarget)) let_go('focus'); });

  /* a tap goes through the controls on this page one by one, since there is nothing to hover */
  let turn = 0, page0 = '';
  function next() {
    if (page0 !== location.hash) { page0 = location.hash; turn = 0; }
    const tips = [...new Set([...document.querySelectorAll('#pages a, #pages button, #top a')].filter(el => !el.closest('.gone, .sr') && el.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(tipFor).filter(Boolean))];
    if (on('home','near','cat')) tips.unshift(SKY,STAR);
    const all = [WELCOME_TOUCH,...new Set(tips)]; said = ''; tell(all[turn++%all.length],null,'touch');
  }
  cat.addEventListener('click',e => {
    if (dragged) { dragged = false; return; }
    if (leaving) return;
    const already = open;
    e.detail && TOUCH.matches ? next() : hello(e.detail ? 'mouse' : 'keys');
    if (already) react('listen');
  });
  bubble.querySelector('.gx').onclick = e => { const keys = !e.detail; holding.clear(); tuck(); if (keys) focusCat(); else e.currentTarget.blur(); };
  bubble.querySelector('.goff').onclick = e => {
    const keys = !e.detail; cancel(); keep.off = true; save();
    target = null; holding.clear(); words.textContent = GOODBYE; live.textContent = GOODBYE; leaving = true; hush();
    root.classList.add('bye'); stand(); react('bye');
    if (keys) help.focus(); else e.currentTarget.blur();
    setTimeout(() => { root.classList.remove('open'); root.classList.add('off'); setTimeout(() => { leaving = out = open = false; root.classList.remove('bye'); live.textContent = ''; stand(true); },520); },BYE);
  };
  help.onclick = e => {
    if (leaving) return;
    keep.off = false; save(); root.classList.remove('off');
    const keys = !e.detail; hello(keys ? 'keys' : 'touch');
    if (keys) { focusCat(); hold('focus'); }
  };

  /* ---------------------------------------------------------------- dragging, and docking at the nearest edge */
  let drag = null, dragged = false;
  cat.addEventListener('pointerdown',e => {
    if (e.button || leaving) return;
    holding.delete('focus');
    const b = cat.getBoundingClientRect();
    dragged = false; drag = {id:e.pointerId,x:e.clientX,y:e.clientY,dx:(b.left+b.right)/2-e.clientX,dy:(b.top+b.bottom)/2-e.clientY,on:false};
    hush(); try { cat.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  });
  cat.addEventListener('pointermove',e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y) < 6) return;
      /* taken by the ears, the cat is held where the hand is */
      const {h} = size(); clearTimeout(ears); cancel(); drag.on = true; out = true; open = false; target = null;
      drag.dx = clamp(drag.dx,-h*.3,h*.3); drag.dy = clamp(drag.dy,-h*.3,h*.3);
      gesture?.cancel(); blink?.cancel(); root.classList.remove('open'); root.classList.add('out','held');
    }
    drag.px = e.clientX+drag.dx; drag.py = e.clientY+drag.dy; place(drag.px,drag.py,0);
  });
  function drop() {
    if (!drag) return; const d = drag; drag = null; root.classList.remove('held');
    if (!d.on) { settle(); return; }
    dragged = true; setTimeout(() => dragged = false,60);
    const x = clamp(d.px,0,innerWidth), y = clamp(d.py,0,innerHeight);
    const [edge] = Object.entries({left:x,right:innerWidth-x,top:y,bottom:innerHeight-y}).sort((a,b) => a[1]-b[1])[0];
    dock(edge,edge === 'left' || edge === 'right' ? y/innerHeight : x/innerWidth);
    react('nod');
  }
  function dock(edge,at) { keep.edge = edge; keep.at = at; spot = 0; out = true; save(); stand(); settle(); }
  cat.addEventListener('pointerup',drop); cat.addEventListener('pointercancel',drop); cat.addEventListener('lostpointercapture',drop);
  cat.addEventListener('keydown',e => {
    const edge = {ArrowUp:'top',ArrowRight:'right',ArrowDown:'bottom',ArrowLeft:'left'}[e.key];
    if (!edge || !e.altKey || leaving) return;
    hold('focus');
    e.preventDefault(); e.stopPropagation();
    dock(edge,(edge === 'left' || edge === 'right') === !flat() ? keep.at : .5); live.textContent = 'Docked at the ' + edge + ' edge.';
  });

  /* ---------------------------------------------------------------- the first visit */
  function visit() {
    const at = booth(), was = root.classList.contains('booth');
    root.classList.toggle('booth',at); help.hidden = false;
    if (at) { drag = null; holding.clear(); root.classList.remove('held'); tuck(); }
    else if (was) { stand(true);  }
  }

  root.classList.toggle('off',keep.off); visit(); stand(true);
  /* pages fill in as they load, so the waiting cat looks now and then whether it is in the way */
  setInterval(() => { if (!root.hidden && !out && !drag && !keep.off && !document.hidden) stand(); },1200);
  return {tipFor,
    pause() {
      cancel(); clearTimeout(ears); holding.clear(); tuck(); root.hidden = true;
    },
    resume(skipped) {
      cancel(); holding.clear(); keep.seen = true; save(); root.hidden = false; stand(true);
      if (!keep.off) {
        cat.getBoundingClientRect();
        tell(skipped ? WELCOME : 'Start with a song. See where it takes you.',null,'intro');
      }
    }
  };
})();
