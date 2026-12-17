/* Small answers to a pointer, a key or a press. Each kind of control has one, and it plays once.
   decode   Explore, Refresh and the name of the site on arrival: one or two letters at a time turn into signs and back
   sweep    menus and plain words: light passes over the letters, which stay where they are
   pull     Add New Star, Connect, Add: the sign beside the words leans towards the pointer. The words and the area to press do not move
   Nothing here runs while nothing is touched, changes the size of anything, or holds up what was pressed. */
const Fx = (() => {
  const still = Sky.still, fine = matchMedia('(hover: hover) and (pointer: fine)'), SIGNS = [...'01∴∵∞ΛØ◦∿'], OUT = 'cubic-bezier(.22,1,.36,1)';
  const layer = document.getElementById('fly'), busy = new WeakMap();
  /* the words of a control without its sign: [data-word] where there is one, otherwise the control itself */
  const wordOf = el => el.querySelector('[data-word]') || el;

  function decode(el) {
    const w = wordOf(el); if (still.matches || busy.has(w) || w.children.length) return; const text = w.textContent, ink = [...text].map((c,i) => c.trim() ? i : -1).filter(i => i >= 0); if (ink.length < 3) return;
    const box = w.getBoundingClientRect(), was = w.getAttribute('style'), name = el.getAttribute('aria-label'); if (!box.width) return; if (name === null) el.setAttribute('aria-label',el.textContent.trim());
    Object.assign(w.style,{display:'inline-block',width:box.width + 'px',whiteSpace:'nowrap',overflow:'visible'}); const from = performance.now(); let timer;
    const end = () => { clearInterval(timer); if (!busy.has(w)) return; busy.delete(w); w.textContent = text; was === null ? w.removeAttribute('style') : w.setAttribute('style',was); if (name === null) el.removeAttribute('aria-label'); };
    busy.set(w,end); timer = setInterval(() => { const t = (performance.now()-from)/240; if (t >= 1 || !w.isConnected) return end(); const out = [...text], n = t < .6 ? 2 : 1; for (let k = 0; k < n; k++) { const at = ink[Math.min(ink.length-1,Math.floor((1-Math.pow(1-t,2))*ink.length)+k)]; out[at] = SIGNS[Math.floor(Math.random()*SIGNS.length)]; } w.textContent = out.join(''); },42);
  }
  const settle = el => { const end = busy.get(wordOf(el)); if (end) end(); };

  function sweep(el) {
    const w = wordOf(el); if (still.matches || busy.has(w) || !w.animate) return; const dim = getComputedStyle(w).color; w.style.setProperty('--dim',dim); w.classList.add('sweep');
    const a = w.animate([{backgroundPosition:'100% 0'},{backgroundPosition:'0% 0'}],{duration:360,easing:OUT}), end = () => { if (!busy.has(w)) return; busy.delete(w); a.cancel(); w.classList.remove('sweep'); w.style.removeProperty('--dim'); }; busy.set(w,end); a.onfinish = end; a.oncancel = end;
  }

  let held = null;
  function pull(el) {
    const sign = el.querySelector('[data-sign]'); if (still.matches || !fine.matches || !sign || held) return; const b = el.getBoundingClientRect(); let raf = 0, x = 0, y = 0;
    const draw = () => { raf = 0; sign.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(1.03)`; }, move = e => { const dx = (e.clientX-b.left-b.width/2)/(b.width/2), dy = (e.clientY-b.top-b.height/2)/(b.height/2), l = Math.max(1,Math.hypot(dx,dy)); x = dx/l*3.4; y = dy/l*3.4; raf = raf || requestAnimationFrame(draw); };
    const leave = () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove',move); el.removeEventListener('pointerleave',leave); sign.style.transform = ''; held = null; }; held = {el,leave}; el.addEventListener('pointermove',move); el.addEventListener('pointerleave',leave);
  }

  /* a few grains gather into the button that was pressed, and are gone */
  function gather(el) {
    if (still.matches) return; const b = el.getBoundingClientRect(), cx = b.left+b.width/2, cy = b.top+b.height/2; for (let i = 0; i < 6; i++) { const a = i/6*6.283+Math.random(), r = 15+Math.random()*15, s = 1+Math.random(), g = document.createElement('i'); g.className = 'grain'; Object.assign(g.style,{left:cx + 'px',top:cy + 'px',width:s + 'px',height:s + 'px'}); layer.append(g);
      const an = g.animate([{transform:`translate(${Math.cos(a)*(b.width/2+r)}px,${Math.sin(a)*r}px)`,opacity:0},{opacity:.9,offset:.3},{transform:'translate(0,0)',opacity:0}],{duration:350+Math.random()*130,easing:'ease-in',fill:'both'}); an.onfinish = an.oncancel = () => g.remove(); }
  }
  const light = (el,frames,o) => { if (still.matches || !el || !el.animate) return; const was = el.getAnimations().find(a => a.id === 'fx-light'); if (was) was.cancel(); const a = el.animate(frames,o); a.id = 'fx-light'; };
  const glow = n => `0 0 ${n}px rgba(190,226,230,.85)`, pulse = el => light(wordOf(el),[{textShadow:glow(0)},{textShadow:glow(14),offset:.3},{textShadow:glow(0)}],{duration:420,easing:'ease-out'});
  const twice = el => light(wordOf(el),[{textShadow:glow(0)},{textShadow:glow(14),offset:.18},{textShadow:glow(0),offset:.4},{textShadow:glow(0),offset:.55},{textShadow:glow(16),offset:.78},{textShadow:glow(0)}],{duration:360});
  const turn = el => light(el.querySelector('[data-sign]'),[{transform:'rotate(0)'},{transform:'rotate(360deg)'}],{duration:520,easing:OUT});
  /* one thing takes the place of another where it stands. A later change always wins over an earlier one */
  const turns = new WeakMap();
  function replace(el,text) { const n = (turns.get(el) || 0)+1; turns.set(el,n); if (still.matches) { el.textContent = text; return; } el.getAnimations().forEach(a => a.cancel()); const a = el.animate([{opacity:1},{opacity:0}],{duration:170,fill:'forwards'}); a.onfinish = () => { if (turns.get(el) !== n) return; el.textContent = text; a.cancel(); el.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'}); }; }

  const DECODE = '[data-decode], a[href^="#explore-"]', SWEEP = '#top nav a, .brand, .cats button, .tools button, .tabs button, .acts [data-name], .acts [data-more], a[href="#collections"], .kind a', PULL = '#act, [data-connect], [data-add], .now [data-keep]';
  const enter = (el,e) => { if (el.matches(DECODE)) decode(el); else if (el.matches(PULL)) { if (e) pull(el); } else if (el.matches(SWEEP)) sweep(el); };
  const find = t => t && t.closest && t.closest(DECODE + ',' + PULL + ',' + SWEEP);
  /* one listener for the whole page, so nothing has to be added or taken away when pages change */
  document.addEventListener('pointerover',e => { if (e.pointerType === 'touch') return; const el = find(e.target); if (el && el !== find(e.relatedTarget)) enter(el,e); });
  document.addEventListener('pointerout',e => { const el = find(e.target); if (el && el !== find(e.relatedTarget)) settle(el); });
  document.addEventListener('focusin',e => { const el = find(e.target); if (el && el.matches(':focus-visible')) enter(el); });
  document.addEventListener('click',e => { const el = find(e.target); if (!el) return; settle(el); if (held) held.leave();
    const nav = el.dataset.nav; if (el.id === 'act' && el.dataset.says !== 'Close') gather(el); else if (nav === 'dj') twice(el); else if (nav || el.matches('.brand,[data-connect],.now [data-keep]')) pulse(el); },true);
  document.addEventListener('visibilitychange',() => held && held.leave());
  return {decode,sweep,settle,gather,pulse,turn,replace};
})();
