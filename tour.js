/* A tour observes the current route. Only an explicit action navigates or saves. */
(() => {
  const key = 'my-universe-introduction-1';
  const make = (tag,id,html='') => {
    const el = document.createElement(tag);
    el.id = id; el.className = 'tour'; el.innerHTML = html;
    document.body.append(el);
    return el;
  };
  const welcome = make('dialog','intro-welcome',`
    <svg width="120" height="48" viewBox="0 0 120 48" aria-hidden="true">
      <path d="M8 34L40 17L60 24L87 7L112 27" stroke="currentColor" opacity=".38" fill="none"/>
      <g fill="currentColor"><circle cx="8" cy="34" r="2"/><circle cx="40" cy="17" r="3"/><circle cx="87" cy="7" r="2"/><circle cx="112" cy="27" r="1.7"/>
      <path d="M60 9Q61 23 74 24Q61 25 60 39Q59 25 46 24Q59 23 60 9"/></g>
    </svg>
    <h2 id="intro-title">A universe of things that stay with you.</h2>
    <p>Songs, films, people, and the connections between them.</p>
    <div class="tour-actions"><button class="primary" autofocus>Let’s explore</button><button>Skip for now</button></div>`);
  welcome.setAttribute('aria-labelledby','intro-title');
  const help = document.getElementById('help'), showCat = help.onclick;
  const menu = make('div','intro-help','<button>Replay introduction</button><button>Show cat guide</button><a hidden>Return to starting page</a>');
  menu.popover = 'auto';
  addEventListener('keydown',e => {
    if (e.key==='Escape' && menu.matches(':popover-open')) {
      e.stopImmediatePropagation(); menu.hidePopover(); help.focus();
    }
  },true);
  help.setAttribute('aria-label','Help'); help.popoverTargetElement = menu; help.onclick = null;
  const [replay,restore,back] = menu.children;
  restore.onclick = e => { menu.hidePopover(); showCat(e); };
  replay.onclick = () => { menu.hidePopover(); start(); };
  const ring = make('div','intro-ring'); ring.className = ''; ring.hidden = true;
  const map = document.getElementById('map');
  let tip, step, selected, frame, resultTime, target, controller, edit, ending;
  const song = () => CaseStudy.id('song');
  function refreshHome() {
    PAGES.home.update(page,cur);
    const nav = page.el.querySelector('.sr');
    nav.querySelector('[data-example]')?.remove();
    if (CaseStudy.sky().length && !nav.querySelector('a[href="#near-'+song()+'"]')) {
      const link = document.createElement('a');
      link.dataset.example = ''; link.href = '#near-'+song(); link.textContent = 'Love Story';
      nav.append(link);
    }
  }
  function start() {
    if (controller || ending) return;
    controller = new AbortController();
    Guide.pause(); document.body.classList.add('introducing');
    help.disabled = true;
    const options = {signal:controller.signal};
    welcome.addEventListener('keydown',e => e.stopPropagation(), options);
    map.addEventListener('skyrotated',() => { if (step===1 && cur.view==='home') choose(); }, options);
    window.addEventListener('beforeunload',e => {
      if (edit && edit.value !== edit.original) { e.preventDefault(); e.returnValue = true; }
    },options);
    step = 0; selected = ''; resultTime = 0;
    frame = requestAnimationFrame(check);
  }
  welcome.oncancel = e => { e.preventDefault(); finish('skip'); };
  welcome.querySelector('.primary').onclick = () => {
    if (cur.view !== 'home') {
      back.href = location.hash; back.hidden = false;
      go('home');
    }
    CaseStudy.preview(true); Sky.sync();
    if (cur.view==='home') refreshHome();
    welcome.close(); step = 1;
  };
  welcome.querySelector('button:last-child').onclick = () => finish('skip');
  const skip = () => finish('skip');
  function clear() {
    target?.classList.remove('intro-target','find-note-target'); target = null;
    tip?.remove(); tip = null; ring.hidden = true;
  }
  function panel(name,title,detail,action,run,note=false) {
    if (tip?.dataset.name === name && tip.isConnected) return;
    clear();
    tip = make('section','intro-tip',`
      <div class="tour-progress">Step ${step} of 4<i style="--fill:${step*25}%"></i></div>
      <h2>${title}</h2><p>${detail}</p>
      <div class="tour-actions"><button class="primary">${action}</button>
      ${step===4 ? '<button data-later>Skip for now</button>' : ''}
      <button data-skip>Skip tutorial</button></div>`);
    tip.dataset.name = name;
    tip.setAttribute('aria-live','polite');
    tip.querySelector('h2').id = 'intro-instruction';
    tip.querySelector('.primary').setAttribute('aria-describedby','intro-instruction');
    tip.querySelector('.primary').onclick = run;
    tip.querySelector('[data-skip]').onclick = skip;
    if (step===4) tip.querySelector('[data-later]').onclick = () => finish('later');
    if (!note && !document.activeElement.matches('input,textarea')) tip.querySelector('button').focus({preventScroll:true});
  }
  function choose() {
    step = 2;
    if (Sky.pos(song())) Sky.turn(song());
  }
  function recover(route) {
    panel('retry'+route,'Let’s pick up where we left off.','Return to this step when you’re ready.','Retry',() => {
      if (location.hash === '#'+route) { Sky.sync(); remake(); }
      else go(route);
    });
  }
  function check(now) {
    frame = requestAnimationFrame(check);
    if (!step) {
      if (Sky.ready() && page?.el.isConnected && !welcome.open) welcome.showModal();
      return;
    }
    if (document.body.dataset.step !== String(step)) document.body.dataset.step = step;
    if (step===1) {
      if (cur.view!=='home') return recover('home');
      panel('drag','Drag the sky to look around.','A small drag is all it takes.','Next',() => { Sky.nudge(); choose(); });
      return;
    }
    if (step===2 && cur.view==='near' && Sky.S.focus===cur.id) {
      selected = cur.id; step = 3; clear();
    }
    if (step===2) {
      if (cur.view!=='home') return recover('home');
      const pos = Sky.pos(song());
      if (!pos) return recover('home');
      panel('choose','Choose a star to bring it closer.','Try Love Story, or choose another star.','Next',() => PAGES.home.tap(song()));
      ring.hidden = false; ring.style.left = pos.x+'px'; ring.style.top = pos.y+'px';
      tip.classList.toggle('low',pos.y < Math.min(innerHeight/2,Math.max(76,innerHeight*.11)+tip.offsetHeight+36));
      return;
    }
    if (step===3) {
      if (cur.view==='near') {
        selected = cur.id;
        const link = page.el.querySelector('.tag a[href^="#explore-"]');
        if (!link) return recover('near-'+selected);
        panel('explore','Choose Explore to discover what connects to this star.','A song can lead to a film, a play, or a person.','Next',() => target.click());
        if (target!==link) { target?.classList.remove('intro-target'); target = link; link.classList.add('intro-target'); }
        const box = link.getBoundingClientRect();
        tip.classList.toggle('low',box.top < Math.min(innerHeight/2,Math.max(76,innerHeight*.11)+tip.offsetHeight+18));
        return;
      }
      if (cur.view!=='explore' || cur.id!==selected) return recover('near-'+selected);
      if (!page.el.querySelector('.ways')) return recover('explore-'+selected);
      clear();
      if (Sky.moving()) return;
      const results = page.el.querySelector('.ways');
      if (!results.querySelector('.way') && !results.innerText.trim()) return recover('explore-'+selected);
      step = 4; resultTime = now;
      if (Sky.narrow()) page.el.querySelector('.ways').scrollIntoView({block:'center'});
    }
    if (!edit) {
      if (now-resultTime < 1800) return;
      if (cur.view!=='explore' || cur.id!==selected) return recover('explore-'+selected);
      panel('invite','Now add something only you can bring.',
        'Choose a song here in Explore, then write what it means to you.','Add my note',() => {
          edit = {source:selected,stage:'choose'};
          clear(); guideToNote();
        });
      return;
    }
    guideToNote();
  }
  function showSongs() {
    const ways = page.el.querySelector('.ways');
    if (!ways) return recover('explore-'+edit.source);
    if (edit.picker?.isConnected && page.el.contains(edit.picker)) return;
    const visible = [...ways.querySelectorAll('.three .way h2 a')].map(a=>a.hash.slice(6));
    const songs = NoteSongs.choices(edit.source,visible);
    if (!songs.length) {
      return panel('empty','No new songs here yet.',
        'You can still write about the star you started with.','Open original star',()=>{
          edit.id=edit.source; edit.stage='open'; go('star-'+edit.source);
        });
    }
    edit.ids = songs.map(s=>s.id);
    const picker = document.createElement('section');
    picker.className='ways on note-songs';
    picker.innerHTML = Journey.html(edit.source)+'<div class="three">'+songs.map(({id,why},i)=>{
      const w=Store.work(id);
      return `<article class="way"><span class="place m"><b>0${i+1}</b> Song</span>
        <h2><a href="#star-${esc(id)}">${esc(w.title)}</a></h2>
        <span class="m">${esc(Store.by(id))}</span><p>${esc(why)}</p>
        <a class="u" href="#star-${esc(id)}" aria-label="Open ${esc(w.title)}">Open</a></article>`;
    }).join('')+'</div>';
    ways.hidden=true; ways.after(picker); edit.picker=picker;
    Sky.offer(songs,{compact:true});
    panel('pick-song','Which song would you like to write about?',
      'Choose Open under a song to find My Notes. You can write without adding it to your universe.',
      'Choose a song',()=>picker.querySelector('a.u').focus());
    tip.querySelector('.primary').remove();
    const first=picker.querySelector('a.u');
    first.setAttribute('aria-describedby','intro-instruction');
    first.focus({preventScroll:true});
    if (Sky.narrow()) page.el.scrollTop=Math.max(0,picker.offsetTop-tip.offsetHeight-100);
  }
  function guideToNote() {
    if (edit.input && (cur.view!=='star' || cur.id!==edit.id)) return recover('star-'+edit.id);
    if (cur.view==='explore' && cur.id===edit.source && !edit.input) {
      edit.stage='choose'; return showSongs();
    }
    if (edit.stage==='choose' && cur.view==='star' && edit.ids?.includes(cur.id)) {
      edit.id=cur.id; edit.stage='open'; clear();
    }
    if (cur.view!=='star' || cur.id!==edit.id) {
      return panel('return-songs','Return to your song choices.',
        'Open a song in Explore to find its notes.','Back to Explore',()=>go('explore-'+edit.source));
    }
    const input = page.el.querySelector('.note #note');
    if (!input) return recover('home');
    if (edit.stage==='open') {
      const note = input.closest('.note');
      panel('find-note','Find My Notes for '+esc(T(edit.id))+'.',
        'Scroll down past the details. Select the writing area under My Notes to add a thought.',
        'Show me',() => beginWriting(input));
      if (target!==note) {
        target?.classList.remove('intro-target');
        target=note; note.classList.add('find-note-target');
        const begin = () => beginWriting(input);
        input.addEventListener('focus',begin,{once:true,signal:controller.signal});
        if (document.activeElement===input) begin();
      }
      return;
    }
    if (edit.input!==input || !tip?.isConnected || tip.dataset.name!=='write') attachNote(input);
  }
  function beginWriting(input) {
    if (edit?.stage!=='open' || !page.el.contains(input)) return;
    edit.stage='write';
    attachNote(input);
  }
  function attachNote(input) {
    clear();
    edit.actions?.remove();
    edit.original ??= input.value;
    edit.value ??= input.value;
    edit.input = input; input.value = edit.value;
    const note = input.closest('.note');
    panel('write','Make it yours. Add a thought or a memory.',
      'Your notes give us clues for recommending songs and works that connect to your experiences.',
      'Save &amp; finish',save,true);
    target = note; note.classList.add('intro-target');
    tip.classList.add('inline');
    tip.querySelector('p').insertAdjacentHTML('beforebegin','<small>Details like credits tell us how works are connected.</small>');
    tip.querySelector('p').insertAdjacentHTML('afterend','<small>A place, a feeling, or a small memory is enough.</small>');
    const actions = tip.querySelector('.tour-actions');
    actions.classList.add('tour','inline');
    actions.insertAdjacentHTML('beforeend','<span role="alert"></span>');
    note.prepend(tip); note.append(actions);
    tip.id = 'intro-note-copy';
    input.setAttribute('aria-describedby',tip.id);
    edit.actions = actions;
    const status = note.querySelector('[data-saved],[data-draft-status]');
    edit.status = status;
    // Defer the normal input autosave until the explicit finish button.
    input.addEventListener('input',e => {
      e.stopImmediatePropagation(); edit.value = input.value;
      status.textContent = 'Not saved yet';
      actions.querySelector('[role=alert]').textContent = '';
    },{capture:true,signal:controller.signal});
    note.scrollIntoView({block:'center',behavior:Sky.still.matches?'instant':'smooth'});
    input.focus({preventScroll:true});
  }
  function save() {
    const text = edit.input.value;
    if (!text.trim()) return finish('later');
    const error = edit.actions.querySelector('[role=alert]');
    error.textContent = IntroNote.commit(edit.id,edit.original,text);
    if (error.textContent) return;
    finish('saved');
  }
  function finish(mode) {
    ending = true;
    cancelAnimationFrame(frame); controller.abort(); controller = null;
    if (welcome.open) welcome.close();
    clear(); delete document.body.dataset.step;
    if (edit?.input) {
      edit.actions.remove();
      edit.input.removeAttribute('aria-describedby');
      edit.input.value = mode==='saved' ? edit.input.value : edit.original;
      edit.status.textContent = edit.input.value ? 'Saved' : '';
      if (mode==='saved' && Store.has(edit.id) && edit.value!==edit.original) edit.input.oninput();
    }
    if (edit?.picker && page.el.contains(edit.picker)) {
      edit.picker.remove();
      page.el.querySelector('.ways').hidden=false;
      if (CaseStudy.key(edit.source)) Sky.offer(CaseStudy.around(edit.source).slice(0,3).map(row=>({...row,via:[]})),{compact:true});
      else Sky.offer([...page.el.querySelectorAll('.three h2 a')].map(a=>({id:a.hash.slice(6),via:[]})));
    }
    edit = null;
    if (step) {
      CaseStudy.preview(false); Sky.sync();
      if (cur.view==='home') refreshHome();
    }
    try { localStorage.setItem(key,mode==='skip'?'skipped':'completed'); } catch {}
    const end = make('div','intro-end');
    end.setAttribute('role','status');
    end.innerHTML = mode==='skip' ? '<h2>Start exploring.</h2>' :
      '<h2>'+(mode==='saved'?'Your thoughts are part of your universe now.':'You can add your thoughts anytime.')+'</h2><p>Start exploring.</p>';
    setTimeout(() => {
      end.style.opacity = 0;
      setTimeout(() => {
        end.remove(); ending = false; help.disabled = false;
        document.body.classList.remove('introducing'); Guide.resume(mode==='skip');
      },Sky.still.matches ? 0 : 360);
    },mode==='skip' ? 650 : 2000);
  }
  let visited = false;
  try { visited = !!localStorage.getItem(key); } catch {}
  if (!visited) start();
})();
