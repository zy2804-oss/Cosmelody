/* How things move between pages.
   One idea, taken from the first version of the site: nothing is cut. A cover belongs to its star and travels with it. */
const Move = (() => {
  const layer = document.getElementById('fly'), flights = new Map(), still = Sky.still, ramp = Sky.ramp;
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height} : null; };
  const inView = b => b && b.y > -b.h/2 && b.y < innerHeight+b.h/2;
  /* from, to: {x,y,w,h} round their centre. follow: the star this cover is tied to while the camera is moving */
  function fly(id,o) {
    if (still.matches) { o.el && (o.el.style.visibility = ''); o.done && o.done(); return; }
    const old = flights.get(id); let from = o.from; if (old) { from = box(old.img) || from; end(old,true); }
    const img = new Image(); img.src = o.src; img.style.objectPosition = o.pos || ''; layer.append(img); if (o.el) o.el.style.visibility = 'hidden';
    const f = {id,img,from,to:o.to || (() => box(o.el)),el:o.el,follow:o.follow,dur:o.dur || 900,t:0,done:o.done,fade:o.fade,soft:o.soft,start:o.start}; flights.set(id,f); place(f); return f;
  }
  function end(f,cut) { f.img.remove(); if (flights.get(f.id) === f) flights.delete(f.id); if (f.el) f.el.style.visibility = ''; if (!cut && f.done) f.done(); }
  function place(f) {
    const to = f.to() || f.last || f.from, u = f.soft ? 1-Math.pow(1-f.t,4) : ramp(f.t,0,1), p = f.follow && Sky.pos(f.follow); f.last = to; let x = f.from.x+(to.x-f.from.x)*u, y = f.from.y+(to.y-f.from.y)*u;
    if (p) { const a = ramp(f.t,0,.45), b = ramp(f.t,.55,1); x = f.from.x+(p.x-f.from.x)*a; y = f.from.y+(p.y-f.from.y)*a; x += (to.x-x)*b; y += (to.y-y)*b; }
    const s = f.follow ? ramp(f.t,.12,.96) : u, w = f.from.w+(to.w-f.from.w)*s, h = f.from.h+(to.h-f.from.h)*s;
    f.img.style.width = w.toFixed(2) + 'px'; f.img.style.height = h.toFixed(2) + 'px'; f.img.style.transform = 'translate(' + (x-w/2).toFixed(2) + 'px,' + (y-h/2).toFixed(2) + 'px)';
    f.img.style.opacity = f.fade === 'out' ? 1-ramp(f.t,.55,1) : f.fade === 'in' ? ramp(f.t,0,.3) : 1;
  }
  Sky.hooks.push(dt => { for (const f of [...flights.values()]) { f.t = Math.min(1,f.t+dt*1000/f.dur); if (f.t >= 1) end(f); else place(f); } });

  /* a wall that gives way to speed: the faster the scroll, the smaller the tiles. Each one springs back on its own,
     those in the middle of the screen first, so stopping sends a soft wave outwards */
  function velocity(scroller,grid) {
    if (still.matches) return () => {};
    let top = scroller.scrollTop, v = 0, quiet = 1; const run = dt => {
      const now = scroller.scrollTop, speed = Math.abs(now-top)/(dt*1000); top = now; v += (speed-v)*(1-Math.exp(-dt/(speed > v ? .05 : .13))); quiet = v > .03 ? 0 : quiet+dt; grid.classList.toggle('moving',quiet < .15); if (quiet > 1.6) return;
      const want = 1-.22*(1-Math.exp(-v*.5)), mid = innerHeight/2, rows = new Map(), n = Math.max(1,Math.ceil(dt/.012)), h = dt/n;
      for (const t of grid.children) { let far = rows.get(t.offsetTop); if (far === undefined) { const b = grid.getBoundingClientRect().top+t.offsetTop-grid.offsetTop+t.offsetHeight/2; far = Math.min(1.4,Math.abs(b-mid)/mid); rows.set(t.offsetTop,far); }
        const m = t.spring || (t.spring = {s:1,v:0}), k = 230-95*far, c = 2*.62*Math.sqrt(k); for (let i = 0; i < n; i++) { m.v += ((want-m.s)*k-m.v*c)*h; m.s += m.v*h; } if (v < .03 && Math.abs(m.s-1) < .0006 && Math.abs(m.v) < .004) { m.s = 1; m.v = 0; } m.to = m.s === 1 ? '' : m.s.toFixed(4); }
      for (const t of grid.children) if (t.style.scale !== t.spring.to) t.style.scale = t.spring.to;
    };
    Sky.hooks.push(run); return () => { const i = Sky.hooks.indexOf(run); if (i >= 0) Sky.hooks.splice(i,1); };
  }

  /* text: lines come up 22px, one after another; the big name is uncovered from the top */
  const rise = (els,base = 120,gap = 55) => { if (still.matches) return; [...els].forEach((el,i) => el.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:640,delay:base+i*gap,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards'})); };
  const title = (el,delay = 60) => { if (!el || still.matches) return; el.animate([{clipPath:'inset(-10% -5% 100% -5%)',transform:'translateY(.42em)'},{clipPath:'inset(-10% -5% -30% -5%)',transform:'none'}],{duration:820,delay,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards'}); };
  const reveal = (els,base = 100,gap = 38) => { if (still.matches) return; [...els].forEach((el,i) => el.animate([{clipPath:'inset(0 0 100% 0 round 3px)',transform:'scale(.97)'},{clipPath:'inset(0 0 0 0 round 3px)',transform:'none'}],{duration:620,delay:base+Math.min(i,16)*gap,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards'})); };
  const rules = (els,base = 100,gap = 70) => { if (still.matches) return; [...els].forEach((el,i) => el.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:800,delay:base+i*gap,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards',pseudoElement:'::before'})); };
  function leave(el,o = {}) { el.classList.add('gone'); el.inert = true; if (still.matches) return el.remove(); const a = el.animate([{opacity:getComputedStyle(el).opacity,transform:'none'},{opacity:0,transform:o.to || 'translateY(-10px)'}],{duration:o.dur || 260,easing:'ease-in',fill:'forwards'}); a.onfinish = () => el.remove(); setTimeout(() => el.remove(),(o.dur || 260)+400); }
  /* things that change place in a list glide there */
  function flip(box,change,key = 'id') { const was = new Map([...box.children].map(e => [e.dataset[key],e.getBoundingClientRect()])); change(); if (still.matches) return; [...box.children].forEach(e => { const a = was.get(e.dataset[key]), b = e.getBoundingClientRect(); if (!a) return e.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.22,.75,.25,1)'}); const x = a.left-b.left, y = a.top-b.top; if (x || y) e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:560,easing:'cubic-bezier(.18,.72,.26,1)'}); }); }
  function swap(el,html,o = {}) { if (still.matches) { el.innerHTML = html; return; } el.innerHTML = html; el.animate([{opacity:0,transform:`translate${o.axis || 'Y'}(${o.by || 10}px)`},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.22,.75,.25,1)'}); }
  function tick(el,to) { const a = +el.textContent || 0; if (a === to) return; if (still.matches || !el.textContent) { el.textContent = to; return; } const s = performance.now(), n = Math.min(900,180+90*Math.abs(to-a)); clearInterval(el.tick); el.tick = setInterval(() => { const u = Math.min(1,(performance.now()-s)/n); el.textContent = Math.round(a+(to-a)*u); if (u === 1) clearInterval(el.tick); },30); }

  /* the menu: letters settle into place, as on the first site */
  const letters = 'ABCDEFGHJKLMNPQRSTVWXYZ23456789';
  document.querySelectorAll('[data-scramble]').forEach(label => {
    let text = label.textContent, raf; const link = label.closest('a'), any = ch => { const c = letters[Math.floor(Math.random()*letters.length)]; return ch === ch.toLowerCase() ? c.toLowerCase() : c; }; label.innerHTML = '<i></i><b></b>'; label.setAttribute('aria-hidden','true');
    const set = t => { text = t; link.dataset.says = t; label.firstChild.textContent = label.lastChild.textContent = t; link.setAttribute('aria-label',t === t.toUpperCase() ? t.toLowerCase() : t); }; set(text);
    const run = link.scramble = () => { cancelAnimationFrame(raf); if (still.matches) return; const s = performance.now(), chars = [...text]; let was = -99; const go = now => { const e = now-s; if (e >= 460) { label.lastChild.textContent = text; return; } if (e-was >= 38) { const done = Math.floor(e/460*chars.length); label.lastChild.textContent = chars.map((ch,i) => i < done || ch === ' ' ? ch : any(ch)).join(''); was = e; } raf = requestAnimationFrame(go); }; go(s); };
    /* the same place can say something else: the new words settle in the same way */
    link.write = t => { if (t === text) return; cancelAnimationFrame(raf); set(t); run(); };
    link.addEventListener('pointerenter',e => e.pointerType !== 'touch' && run()); link.addEventListener('click',run); link.addEventListener('focus',() => link.matches(':focus-visible') && run());
  });
  /* something was kept: its cover goes up into the menu item that now holds it */
  function toNav(name,id,from) { const a = document.querySelector('[data-nav=' + name + ']'), b = box(a); if (!from || !b) return; fly('nav-' + id,{src:Store.cover(id) || 'artwork/sky/star.png',from,to:() => ({x:b.x,y:b.y,w:14,h:14}),dur:950,fade:'out',done:() => a.scramble()}); }
  return {velocity,fly,box,inView,rise,title,reveal,rules,leave,flip,swap,tick,toNav,flights};
})();
