/* The sky: one sphere, drawn once and never reloaded. Every page is a place the camera can stand. */
const Sky = (() => {
  const cv = document.getElementById('map'), c = cv.getContext('2d'), spark = new Image(); spark.src = 'artwork/sky/star.png';
  const still = matchMedia('(prefers-reduced-motion: reduce)'), ramp = (t,a,b) => { const u = Math.max(0,Math.min(1,(t-a)/(b-a))); return u*u*(3-2*u); };
  const FONT = "'Helvetica Neue', Helvetica, Arial, 'PingFang TC', 'PingFang SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif";
  let W = innerWidth, H = innerHeight, D = 1;
  const narrow = () => W < 900;
  /* where the camera stands: centre, radius, how visible the sky is */
  const PLACES = {
    home:() => narrow() ? {cx:.5,cy:.43,r:Math.min(W*.5,H*.34),a:1} : {cx:.5,cy:.49,r:Math.min(W*.46,H*.455),a:1},
    cat:() => narrow() ? {cx:.5,cy:.47,r:Math.min(W*.42,H*.28),a:1} : {cx:.67,cy:.48,r:Math.min(W*.33,H*.44),a:1},
    star:() => narrow() ? {cx:.5,cy:350/H,r:Math.min(W*.5,240),a:1} : {cx:.23,cy:.535,r:Math.min(W*.2116,H*.40)*1.2,a:1},
    explore:() => narrow() ? {cx:.5,cy:290/H,r:W*.24,a:1} : {cx:.5,cy:.345,r:Math.min(W*.26,H*.235),a:1},
    thread:() => narrow() ? {cx:.5,cy:.36,r:Math.min(W*.42,H*.26),a:1} : {cx:.585,cy:.43,r:Math.min(W*.4,H*.42),a:1},
    away:() => ({cx:.5,cy:.5,r:Math.min(W*.46,H*.335)*.55,a:0})
  };
  const cam = {yaw:2.72,pitch:.2,cx:.5,cy:.5,r:200,a:0,zoom:1,hold:0}, S = {place:'home',focus:null,lock:false,cat:null,peek:null,hover:null,hot:null,threads:null,paused:false,zoom:1,cover:null,hide:null,lit:.2,scroll:0};
  let from = null, t = 1, dur = 1200, dive = 0, goal = null, spin = 0, calm = 0, wake = 0, time = 0, intro = 0, introDone = false, drag = null, thin = 1, cost = 6, lab = 0, mix = 0, catMix = 0, glow = .2, draw1 = 0;
  let owners = [], nearStar = null, nearLine = null; let beat = .016;
  const mouse = {x:-999,y:-999,tx:-999,ty:-999,on:false,n:0};
  let nodes = new Map(), links = [], ghosts = [], draft = null, seen = [], paths = [], hooks = [], tag = null, tagFor = null, tagSpot = 0, tagSet = false, tagBox = null;
  const labels = new Map(), grow = {}, pics = {};
  const zh = s => /[㐀-鿿]/.test(s);

  /* ---- every star is its own small nebula: its shape comes from its name, its colour from its cover, its size from what is written and linked */
  const seedOf = str => { let a = 7; for (const ch of str) a = (a*31+ch.codePointAt(0))%2147483647; return () => (a = (a*16807)%2147483647)/2147483647; };
  const deep = id => { const r = seedOf(id + '*'); r(); return .62+.46*r(); }, PALE = ['#dcb98a','#93aee6','#dc95b3','#8fcfc4','#ae9be6','#e0a58c'];
  function cloud(id) { const r = seedOf(id), g = () => (r()+r()+r()-1.5)/1.5, arms = 1+Math.floor(r()*3), wind = 1.5+r()*2.6, flat = .42+.5*r(), ring = r() < .3, p = []; for (let i = 0; i < 190; i++) { const q = ring ? .62+.3*g()*(r() < .3 ? 2 : .7) : Math.pow(r(),.72), arm = Math.floor(r()*arms)/arms*6.2832, a = r() < .24 ? r()*6.2832 : arm+q*wind+g()*(.34+.5*(1-q)); p.push(a,q*(1+.22*g()),.4+r()*r()*1.5,r()*6.28,r()); } return {p,flat,tilt:r()*3.14,spin:(.05+.07*r())*(r() < .5 ? -1 : 1)}; }
  const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)).join(','), tints = new Map();
  /* pictures found online are asked for their colour too, where their site allows it */
  const tint = id => { if (tints.has(id)) return tints.get(id); const r = seedOf(id); r(); let t = rgb((ARTWORK[id] || [])[2] || PALE[Math.floor(r()*PALE.length)]); tints.set(id,t); const w = (draft && draft.id === id ? draft.work : Store.work(id)) || {}; if (!ARTWORK[id] && /^https/.test(w.img || '')) { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { try { const v = document.createElement('canvas'), x = v.getContext('2d'); v.width = v.height = 24; x.drawImage(i,0,0,24,24); const d = x.getImageData(0,0,24,24).data; let R = 0, G = 0, B = 0, n = 0; for (let j = 0; j < d.length; j += 4) { const hi = Math.max(d[j],d[j+1],d[j+2]), lo = Math.min(d[j],d[j+1],d[j+2]), k = Math.pow((hi-lo)/(hi+1),2)*hi+.01; R += d[j]*k; G += d[j+1]*k; B += d[j+2]*k; n += k; } const top = Math.max(R,G,B)/n || 1, up = v => Math.round(Math.min(255,(v/n)*(225/top)*.72+62)); tints.set(id,[up(R),up(G),up(B)].join(',')); } catch {} }; i.src = w.img; } return t; };

  /* ---- dust: some of it is far sky, the rest gathers round the stars and drifts along what connects them. More of it follows a memory than a fact. */
  const N = narrow() ? 2800 : 5400, F = () => new Float32Array(N), dx = F(), dy = F(), dz = F(), gx = F(), gy = F(), gz = F(), da = F(), db = F(), dr = F(), far = [F(),F(),F()], dc = new Uint16Array(N), wander = Array.from({length:6},F); let order = new Uint16Array(N), inks = ['#bcd3df','#f6e7d2'], settled = false, FAR = Math.floor(N*.3);
  (() => {
    const r = seedOf('my universe'), g = () => Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.2832*r());
    for (let i = 0; i < N; i++) { const a = r()*6.2832, R = .5+1.25*Math.pow(r(),.8), lat = g()*.16, x = Math.cos(a)*R, y0 = Math.sin(lat)*R+.05*Math.sin(a*3), z0 = Math.sin(a)*R, y = y0*Math.cos(.52)-z0*Math.sin(.52), z = y0*Math.sin(.52)+z0*Math.cos(.52);
      far[0][i] = x*Math.cos(.35)-y*Math.sin(.35); far[1][i] = x*Math.sin(.35)+y*Math.cos(.35); far[2][i] = z; db[i] = .3+r()*r()*1.5; dr[i] = r(); wander.forEach((w,k) => w[i] = k < 3 ? g() : r()); }
  })();
  /* where each grain belongs, whenever the sky changes */
  function gather() {
    const ns = [...nodes.values()].filter(n => !n.gone), ls = links.filter(l => !l.gone), deg = degree(), bag = [];
    ns.forEach(n => bag.push([1+.5*Math.min(4,deg[n.id] || 0)+2.4*n.lit,n])); ls.forEach(l => { const a = nodes.get(l.a), b = nodes.get(l.b), far = Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2]); bag.push([(l.k === 'mine' ? 5.2 : l.k === 'guess' ? 1.6 : 2.6)*(.35+far),a,b,l.k]); });
    const sum = bag.reduce((t,b) => t+b[0],0), ids = owners = ns.map(n => n.id); inks = ['#bcd3df','#f6e7d2',...ids.map(id => `rgb(${tint(id)})`)]; let k = 0, acc = bag.length ? bag[0][0]/sum : 1; const M = N-FAR;
    for (let i = 0; i < N; i++) {
      const m = i-FAR; if (m < 0 || !bag.length) { gx[i] = far[0][i]; gy[i] = far[1][i]; gz[i] = far[2][i]; dc[i] = dr[i] < .2 ? 1 : 0; da[i] = db[i]*.55; continue; }
      while ((m+.5)/M > acc && k < bag.length-1) acc += bag[++k][0]/sum;
      const [,A,B,kind] = bag[k], w = wander; let q = A.p, s, u = w[3][i], c = A.id;
      if (B) { const L = Math.hypot(A.p[0]-B.p[0],A.p[1]-B.p[1],A.p[2]-B.p[2]), f = 1.16-.2*L, v = 1-u; q = [0,1,2].map(j => v*v*A.p[j]+2*v*u*((A.p[j]+B.p[j])*(f-.5))+u*u*B.p[j]); s = (kind === 'mine' ? .03 : .021)+.034*w[4][i]*w[4][i]; c = u < .5 ? A.id : B.id; } else s = (.045+.075*A.lit)*(w[4][i] < .22 ? 2.6 : 1);
      gx[i] = q[0]+w[0][i]*s; gy[i] = q[1]+w[1][i]*s; gz[i] = q[2]+w[2][i]*s; dc[i] = w[5][i] < .22 ? 0 : 2+ids.indexOf(c); da[i] = db[i]*(B ? (kind === 'guess' ? .6 : .95) : .95);
    }
    order = order.map((_,i) => i).sort((a,b) => dc[a]-dc[b]); if (!settled) { settled = true; dx.set(gx); dy.set(gy); dz.set(gz); }
  }

  const pic = src => { if (!src) return null; if (!pics[src]) { const i = new Image(); i.onerror = () => Covers.miss(src); i.src = src; pics[src] = i; } const i = pics[src]; return i.complete && i.naturalWidth ? i : null; };
  const facing = p => [Math.atan2(p[0],-p[2]),Math.atan2(-p[1],Math.hypot(p[0],p[2]))];
  function turn(p) { const g = facing(p); while (g[0]-cam.yaw > Math.PI) g[0] -= 2*Math.PI; while (g[0]-cam.yaw < -Math.PI) g[0] += 2*Math.PI; goal = g; if (still.matches) { cam.yaw = g[0]; cam.pitch = g[1]; } }

  /* ---- what is in the sky follows the store: newcomers light up, what is gone fades */
  function sync(stagger) {
    const s = Store.s, want = new Map(Object.keys(s.stars).map(id => [id,s.stars[id].p])); if (draft) want.set(draft.id,draft.p);
    for (const n of CaseStudy.sky()) if (!want.has(n.id)) want.set(n.id,n.p);
    if (S.focus && Store.work(S.focus) && !want.has(S.focus)) want.set(S.focus,[.32,.32,-.83]);
    let i = 0; for (const [id,p] of want) {
      const w = draft && draft.id === id ? draft.work : Store.work(id); let n = nodes.get(id);
      if (!n) { const g = ghosts.find(x => x.id === id); n = {id,x:g ? g.w[0] : p[0]*deep(id),y:g ? g.w[1] : p[1]*deep(id),z:g ? g.w[2] : p[2]*deep(id),app:0,wait:stagger ? .5+.07*i : 0}; nodes.set(id,n); }
      n.deep = n.deep || deep(id); n.p = p.map(v => v*n.deep); n.cloud = n.cloud || cloud(id); n.gone = false; n.name = w.title; n.cat = w.cat; n.lit = Math.min(1,((s.stars[id] || {}).note || '').length/170); i++;
    }
    for (const n of nodes.values()) if (!want.has(n.id)) n.gone = true;
    const all = [...s.links,...(draft ? draft.links.map(([id,why,k]) => [draft.id,id,k,why]) : [])], key = l => l[0] + '|' + l[1], old = new Map(links.map(l => [l.key,l]));
    const now = all.filter(l => want.has(l[0]) && want.has(l[1])).map((l,j) => { const o = old.get(key(l)); old.delete(key(l)); return Object.assign(o || {g:0,wait:stagger ? 1.1+.09*j : .25},{key:key(l),a:l[0],b:l[1],k:l[2],why:l[3],gone:false}); });
    links = [...now,...[...old.values()].map(l => Object.assign(l,{gone:true}))];
    gather();
    if (stagger && still.matches) { nodes.forEach(n => { n.app = 1; n.wait = 0; }); links.forEach(l => { l.g = 1; l.wait = 0; }); }
  }
  const degree = () => { const g = {}; for (const l of links) if (!l.gone) { g[l.a] = (g[l.a] || 0)+1; g[l.b] = (g[l.b] || 0)+1; } return g; };

  /* ---- moving the camera */
  function go(place,o = {}) {
    if (place === 'cat' && S.place === 'cat') {
      hushLine();
      S.cat = o.cat;
      S.peek = S.hover = null;
      spin = 0;
      goal = null;
      return;
    }
    hushLine();
    const previewed = S.focus && !Store.has(S.focus);
    const now = PLACES[place]();
    from = {cx:cam.cx,cy:cam.cy,r:cam.r,a:cam.a}; S.place = place; t = still.matches || o.cut ? 1 : 0; dur = o.dur || 1200; dive = o.dive || 0; if (t) Object.assign(cam,now);
    S.focus = o.focus || null; S.lock = !!o.lock; S.cat = o.cat || null; S.peek = null; S.hover = null; S.cover = o.cover || null; S.hot = null; S.threads = o.threads || null; S.scroll = 0; S.placed = false; draw1 = 0; S.hide = null; S.zoom = 1;
    if (previewed || S.focus && !Store.has(S.focus)) sync();
    if (place === 'cat') {
      spin = 0;
      goal = o.saved ? [o.saved.yaw, o.saved.pitch] : null;
      if (o.saved?.selected && Store.has(o.saved.selected)) S.peek = o.saved.selected;
    }
    if (o.focus !== tagFor) { tagSet = false; }
    if (o.focus && at(o.focus)) turn(at(o.focus)); else if (o.threads) { const p = [0,0,0]; o.threads.forEach(id => at(id).forEach((v,i) => p[i] += v)); turn(p); } else if (place === 'home') goal = null;
    if (!o.keepGhosts) ghosts.forEach(g => g.gone = true);
    wake = time + 1.2;
  }
  const at = id => { const n = nodes.get(id); return n ? n.p : null; };

  /* suggestions sit outside the sphere: not hers yet */
  function offer(list,{compact = false} = {}) {
    const p = at(S.focus); if (!p) return; const [yw,pt] = facing(p), co = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
    const spots = narrow() ? [[-1.25,-.55],[0,1.05],[1.2,-.35]] : compact ? [[-1.4,-.25],[0,.25],[1.4,-.25]] : [[-1.62,.18],[0,H < 820 ? .76 : .98],[1.62,.18]]; /* on a low window the third one stays above the cards */
    ghosts = ghosts.filter(g => !nodes.has(g.id)); ghosts.forEach(g => g.gone = !list.some(l => l.id === g.id));
    list.slice(0,spots.length).forEach((l,i) => { if (ghosts.some(g => g.id === l.id)) return; const [X,Y] = spots[i], Dp = -.5, Z = Dp*cp-Y*sp, y = Y*cp+Dp*sp; ghosts.push({id:l.id,name:Store.work(l.id).title,via:l.via.map(v => ({id:v,t:Store.work(v).title})),side:X,w:[X*co-Z*sy,y,X*sy+Z*co],app:0,wait:.45+.16*i,g:0}); });
  }

  /* ---- pointer */
  const hit = (x,y) => seen.filter(p => (S.cat ? p.ap > 0 : p.o > .2) && Math.hypot(p.X-x,p.Y-y) < Math.max(24,(p.half || 0))).sort((a,b) => Math.hypot(a.X-x,a.Y-y)-Math.hypot(b.X-x,b.Y-y))[0];
  let hold; const api = {};
  /* Why two stars are linked is never written on the map. The map only says which line is meant, once, when the pointer has
     come to rest on it or the line is tapped. The page shows the words in one fixed place, where they stay still. */
  let restAt = 0, told = null, pin = null;
  const lineAt = (x,y,reach) => { let best = null, low = reach; for (const l of links) if (!l.gone && l.pts) for (const p of l.pts) { const d = Math.hypot(p[0]-x,p[1]-y); if (d < low) { low = d; best = l; } } return best; };
  const open = () => (S.place === 'home' || S.place === 'cat') && !S.focus && cam.a > .9;
  function tell(l,x = 0,y = 0,fixed = false) { const next = l ? {id:l.key,a:l.a,b:l.b,k:l.k,why:l.why} : null; pin = next && {x,y,fixed}; if ((next && next.id) === (told && told.id)) return; told = next; api.online && api.online(next); }
  const hushLine = () => { clearTimeout(restAt); restAt = 0; if (told) tell(null); };
  cv.addEventListener('pointerdown',e => { if (cam.a < .5) return; clearTimeout(restAt); drag = {x:e.clientX,y:e.clientY,moved:false}; goal = null; try { cv.setPointerCapture(e.pointerId); } catch {} const s = hit(e.clientX,e.clientY); if (s && !S.lock && api.onhold) hold = setTimeout(() => { if (drag && !drag.moved) { drag.moved = true; api.onhold(s.id); } },560); });
  addEventListener('pointermove',e => { mouse.tx = e.clientX; mouse.ty = e.clientY; mouse.on = e.pointerType !== 'touch' && cam.a > .5; });
  document.addEventListener('pointerleave',() => mouse.on = false);
  cv.addEventListener('pointermove',e => {
    if (!drag) {
      const s = hit(e.clientX,e.clientY); S.hover = s ? s.id : null; cv.style.cursor = s ? 'pointer' : 'grab';
      if (e.pointerType === 'touch' || (pin && (pin.fixed || Math.hypot(e.clientX-pin.x,e.clientY-pin.y) < 14))) return;
      clearTimeout(restAt); const x = e.clientX, y = e.clientY;
      /* passing over lines says nothing. Words that are up stay until the pointer rests somewhere else */
      restAt = setTimeout(() => { if (!drag && open()) tell(s ? null : lineAt(x,y,22),x,y); },240); return;
    }
    const x = e.clientX-drag.x, y = e.clientY-drag.y; if (!drag.moved && Math.hypot(x,y) < 6) return;
    const before = [cam.yaw,cam.pitch]; if (!drag.moved) hushLine(); drag.moved = true; S.hover = null; clearTimeout(hold); cam.yaw += x*.005; cam.pitch = Math.max(-1.3,Math.min(1.3,cam.pitch+y*.005)); spin = x*.005; drag.x = e.clientX; drag.y = e.clientY; calm = 1.2; cv.style.cursor = 'grabbing';
    if (before[0] !== cam.yaw || before[1] !== cam.pitch) drag.rotated = true;
  });
  const up = e => { clearTimeout(hold); if (!drag) return; if (drag.rotated && e.type === 'pointerup') cv.dispatchEvent(new Event('skyrotated')); if (!drag.moved && e.type === 'pointerup') { const s = hit(drag.x,drag.y), l = !s && !S.peek && open() ? lineAt(drag.x,drag.y,e.pointerType === 'touch' ? 24 : 16) : null; if (l) tell(told && told.id === l.key && pin.fixed ? null : l,drag.x,drag.y,true); else hushLine(); if (!l) api.ontap && api.ontap(s ? s.id : null); } else if (S.focus && S.lock && !S.placed) { spin = 0; turn(at(S.focus)); } drag = null; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('pointerleave',() => { S.hover = null; if (!pin || !pin.fixed) hushLine(); });
  cv.addEventListener('wheel',e => { if (S.place !== 'home' && S.place !== 'cat') return; e.preventDefault(); hushLine(); api.zoom(S.zoom*Math.exp(-e.deltaY*.0012)); api.onzoom && api.onzoom(S.zoom); },{passive:false});

  /* ---- time */
  function step(dt) {
    const k = 1-Math.exp(-dt*3.4), q = 1-Math.exp(-dt*8); beat = Math.min(.033,dt); time += S.paused ? 0 : dt; calm = Math.max(0,calm-dt);
    if (!introDone) { intro = still.matches ? 1 : Math.min(1,intro+dt/2.4); introDone = intro === 1; }
    if (goal && !drag) { cam.yaw += (goal[0]-cam.yaw)*k; cam.pitch += (goal[1]-cam.pitch)*k; if (Math.abs(goal[0]-cam.yaw)+Math.abs(goal[1]-cam.pitch) < .002) goal = null; }
    else if (!drag) { if (spin) { cam.yaw += spin; spin *= Math.pow(.92,dt*60); if (Math.abs(spin) < .0004) spin = 0; } if (calm) wake = time; if (!S.paused && !S.cat && !S.focus && !S.peek && !S.threads && !still.matches && !calm && !S.hover && cam.a > .02) cam.yaw += dt*.068*Math.min(1,Math.max(0,time-wake)); }
    if (S.hover || S.focus) wake = time;
    const to = PLACES[S.place](); if (t < 1) t = Math.min(1,t+dt*1000/dur); const u = from ? ramp(t,.06,1) : 1, f = from || to;
    cam.cx = f.cx+(to.cx-f.cx)*u; cam.cy = f.cy+(to.cy-f.cy)*u; cam.r = f.r+(to.r-f.r)*u; cam.a = f.a+(to.a-f.a)*(to.a ? ramp(t,0,.5) : ramp(t,0,.6));
    cam.zoom += (S.zoom-cam.zoom)*k; cam.hold += ((S.lock && S.focus && !S.placed ? 1 : 0)-cam.hold)*(1-Math.exp(-dt*(S.placed ? 1.7 : 4)));
    mix += ((S.focus || S.threads ? 1 : 0)-mix)*k; catMix += ((S.cat ? 1 : 0)-catMix)*(still.matches ? 1 : k); glow += (S.lit-glow)*q*.5; lab += ((t < .62 && from ? 0 : 1)-lab)*q; if (t > .55) draw1 = Math.min(1,draw1+dt/1.5);
    for (const n of nodes.values()) { if (n.wait > 0) n.wait -= dt; else n.app = n.gone ? n.app-dt/.5 : Math.min(1,n.app+dt/.85); for (const i of [0,1,2]) { const a = 'xyz'[i]; n[a] += (n.p[i]-n[a])*(1-Math.exp(-dt*2.6)); } if (n.gone && n.app <= 0) nodes.delete(n.id); }
    links = links.filter(l => { if (l.wait > 0) l.wait -= dt; else l.g = l.gone ? l.g-dt/.35 : Math.min(1,l.g+dt/.9); return !(l.gone && l.g <= 0) && nodes.has(l.a) && nodes.has(l.b); });
    ghosts = ghosts.filter(g => { if (g.wait > 0 && !g.gone) g.wait -= dt; else g.app = g.gone ? g.app-dt/.4 : Math.min(1,g.app+dt/1.1); return g.app > 0 || !g.gone; });
    const fl = still.matches ? 1 : 1-Math.exp(-dt/.07); mouse.x += (mouse.tx-mouse.x)*fl; mouse.y += (mouse.ty-mouse.y)*fl; mouse.n += ((mouse.on && !drag && S.place !== 'star' ? 1 : 0)-mouse.n)*fl;
  }

  const focusStyle = {
    background:.36, label:.32, primary:.68, cross:.44, distant:.10, active:.98
  };
  function fade(item, property, target) {
    const previous = item[property] ?? target;
    const amount = still.matches ? 1 : 1 - Math.exp(-beat * 12);
    item[property] = previous + (target - previous) * amount;
    return item[property];
  }
  function draw() {
    cv.style.opacity = cam.a < .995 ? cam.a.toFixed(3) : ''; cv.style.visibility = cam.a < .01 ? 'hidden' : '';
    if (cam.a < .01) { seen = []; return; }
    if (cv.width !== Math.round(W*D) || cv.height !== Math.round(H*D)) { cv.width = Math.round(W*D); cv.height = Math.round(H*D); }
    c.setTransform(D,0,0,D,0,0); c.clearRect(0,0,W,H);
    const bump = 1+dive*Math.sin(Math.PI*ramp(t,0,1)), cx = W*cam.cx, cy = H*cam.cy-S.scroll, R = cam.r*cam.zoom*bump, sy = Math.sin(cam.yaw), co = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
    let ox = 0, oy = 0;
    const P = (x,y,z) => { const X = x*co+z*sy, Z = z*co-x*sy, Y = y*cp-Z*sp, d = y*sp+Z*cp, s = 3.1/(3.1+d); return [cx+X*R*s+ox,cy+Y*R*s+oy,d,s,Math.max(0,Math.min(1,(1-d)/2))]; };
    const f = S.focus, fn = f && nodes.get(f); if (fn && cam.hold > .001) { const p = P(fn.x,fn.y,fn.z); ox = (cx-p[0])*cam.hold; oy = (cy-p[1])*cam.hold; }
    /* dust */
    c.globalCompositeOperation = 'lighter'; const dim = (1-.45*mix)*ramp(intro,0,.6), inn = 1-ramp(intro,0,1), zs = .8, zk = .75*Math.min(1.6,cam.zoom), near2 = 130*130, mn = mouse.n > .01;
    const mine = nearStar ? 2+owners.indexOf(nearStar) : -1, ease = still.matches ? 1 : 1-Math.exp(-beat*1.5), keep = 1/thin; let was = -1;
    for (let j = 0; j < N; j++) { const i = order[j]; if (dr[i] > keep) continue; dx[i] += (gx[i]-dx[i])*ease; dy[i] += (gy[i]-dy[i])*ease; dz[i] += (gz[i]-dz[i])*ease;
        const e = inn ? 1+inn*(.25+1.1*dr[i]) : 1, x = dx[i]*e, y = dy[i]*e, z = dz[i]*e, X = x*co+z*sy, Z = z*co-x*sy, Y = y*cp-Z*sp, d = y*sp+Z*cp, s = 3.1/(3.1+d), n = d > 1 ? 0 : d < -1 ? 1 : (1-d)/2;
        let px = cx+X*R*s+ox, py = cy+Y*R*s+oy, o = da[i]*(.16+.84*n*n)*dim; if (px < 0 || py < 0 || px > W || py > H) continue;
        if (mn && dc[i] === mine) { const mx = px-mouse.x, my = py-mouse.y, m2 = mx*mx+my*my; if (m2 < near2) { const m = Math.sqrt(m2)+.01, q = 1-m/130, w = mouse.n*q*q*(3-2*q); px += mx/m*3*w; py += my/m*3*w; o += .16*w; } }
        if (dc[i] !== was) c.fillStyle = inks[was = dc[i]] || inks[0]; c.globalAlpha = o > 1 ? 1 : o; const w = zs+zk*n*(.6+.5*db[i]*.6); c.fillRect(px,py,w,w);
    }
    /* stars, before lines, so that lines know how near they are */
    const DEG = degree(), kin = f ? new Set(links.filter(l => !l.gone && (l.a === f || l.b === f)).map(l => l.a === f ? l.b : l.a)) : null, hot = S.threads && new Set(S.threads);
    /* on a star page, whatever is linked steps out from behind the cover */
    const put = n => { const p = P(n.x,n.y,n.z); if (!S.cover || !S.lock || S.placed || !kin || !kin.has(n.id) || cam.hold < .01) return p; const [w,h,u] = S.cover, X = p[0]-cx || .1, Y = p[1]-cy || .1, k = Math.min((w/2+(narrow() ? 30 : 52))/Math.abs(X),(h/2+(narrow() ? 28 : (Y > 0 ? Math.max(40,u) : 0)+40))/Math.abs(Y)); if (k > 1) { p[0] += X*(k-1)*cam.hold; p[1] += Y*(k-1)*cam.hold; } return p; };
    const browsing = S.place === 'home' || S.place === 'cat';
    const anchor = browsing ? S.hover || S.peek || f : null;
    const related = new Set();
    if (anchor) {
      related.add(anchor);
      for (const link of links) {
        if (link.gone) continue;
        if (link.a === anchor) related.add(link.b);
        if (link.b === anchor) related.add(link.a);
      }
    }
    seen = [...nodes.values()].map(n => {
      const p = put(n), ap = Math.max(0,n.app);
      const base = .22+.78*Math.pow(p[4],1.3);
      const primary = S.cat && n.cat === S.cat;
      const highlighted = related.has(n.id);
      let o = base;
      if (S.cat) o = primary ? .55+.45*p[4] : focusStyle.background*(.75+.45*p[4]);
      else if (f) o = n.id === f || kin.has(n.id) ? 1 : base*(1-.7*mix);
      if (hot) o = hot.has(n.id) ? 1 : base*(1-.72*mix);
      if (highlighted) o = 1;
      const opacity = fade(n,'opacity',o);
      const priority = n.id === anchor ? 3 : highlighted ? 2 : primary ? 1 : 0;
      return {id:n.id,name:n.name,cat:n.cat,lit:n.lit,cloud:n.cloud,tint:tint(n.id),ap,
        X:p[0],Y:p[1],D:p[2],s:p[3],n:p[4],priority,highlighted,o:opacity*Math.min(1,ap*1.6)};
    });
    nearStar = null; if (mouse.n > .01) { let d = 110; for (const s of seen) { const q = Math.hypot(s.X-mouse.x,s.Y-mouse.y); if (q < d && s.n > .3) { d = q; nearStar = s.id; } } }
    const M = new Map(seen.map(s => [s.id,s])); paths = [];
    /* a line is a curve through the inside of the sphere, not a route over its surface */
    const arc = (A,B) => { const len = Math.hypot(A.x-B.x,A.y-B.y,A.z-B.z), k = 1.16-.2*len, M3 = [(A.x+B.x)/2*k,(A.y+B.y)/2*k,(A.z+B.z)/2*k], a = put(A), b = put(B), m = P(...M3); return curve(a,[2*m[0]-(a[0]+b[0])/2,2*m[1]-(a[1]+b[1])/2,m[2]],b); };
    const curve = (a,m,b,o = 0) => { const X = b[0]-a[0], Y = b[1]-a[1], L = Math.hypot(X,Y) || 1, mx = m[0]-Y/L*o, my = m[1]+X/L*o, pts = []; for (let i = 0; i <= 26; i++) { const u = i/26, v = 1-u; pts.push([v*v*a[0]+2*v*u*mx+u*u*b[0],v*v*a[1]+2*v*u*my+u*u*b[1],v*a[2]+u*b[2]]); } pts.ends = [a,m,b,L]; return pts; };
    /* the pointer parts the lines like strings: they give way, light up, and swing back */
    const pluck = (l,pts) => { const [a,m,b,L] = pts.ends; let near = 1e9, q = pts[13], at = 13; if (mn) pts.forEach((p,i) => { const d = Math.hypot(p[0]-mouse.x,p[1]-mouse.y); if (d < near) { near = d; q = p; at = i; } }); l.far = near; const w = l === nearLine ? Math.max(0,1-near/90) : 0, force = mouse.n*w*w*(3-2*w), side = ((mouse.x-q[0])*(b[1]-a[1])*-1+(mouse.y-q[1])*(b[0]-a[0]))/L, want = still.matches ? 0 : -force*Math.min(14,L*.09)*Math.tanh(side/18);
      l.off = l.off || 0; l.vel = ((l.vel || 0)+(want-l.off)*190*beat)*Math.exp(-16*beat); l.off += l.vel*beat; l.near = (l.near || 0)+(force-(l.near || 0))*Math.min(1,beat*9); l.at = at; return Math.abs(l.off) > .2 ? curve(a,m,b,l.off) : pts; };
    const trace = (pts,g) => { const n = (pts.length-1)*g, e = Math.floor(n); c.beginPath(); for (let i = 0; i <= e; i++) i ? c.lineTo(pts[i][0],pts[i][1]) : c.moveTo(pts[i][0],pts[i][1]); if (e < pts.length-1) { const w = n-e, a = pts[e], b = pts[e+1]; c.lineTo(a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w); } c.stroke(); };
    c.lineCap = 'round'; const through = new Set(S.place === 'explore' ? ghosts.filter(g => !g.gone).flatMap(g => g.via.map(v => v.id)) : []); S.through = through;
    for (const l of links) {
      const flip = f === l.b, A = nodes.get(flip ? l.b : l.a), B = nodes.get(flip ? l.a : l.b), on = f && (l.a === f || l.b === f), pts = pluck(l,arc(A,B)), g = ramp(Math.max(0,l.g),0,1); l.pts = pts; paths.push(pts); if (g <= 0) continue;
      const n = (M.get(l.a).n+M.get(l.b).n)/2; let o = (.14+.62*n*n)*(f ? (on ? 1+.5*mix : 1-.75*mix) : 1);
      if (S.cat) {
        const count = Number(A.cat === S.cat) + Number(B.cat === S.cat);
        o = [focusStyle.distant,focusStyle.cross,focusStyle.primary][count];
      }
      if (hot) o *= hot.has(l.a) && hot.has(l.b) ? 1.2 : 1-.7*mix;
      if (anchor && (l.a === anchor || l.b === anchor)) o = focusStyle.active;
      o = fade(l,'opacity',o);
      const [a,m,b,L] = pts.ends, ta = M.get(flip ? l.b : l.a).tint, tb = M.get(flip ? l.a : l.b).tint, z = l.near || 0, ink = c.createLinearGradient(a[0],a[1],b[0],b[1]); ink.addColorStop(0,`rgba(${ta},.95)`); ink.addColorStop(.5,`rgba(${l.k === 'mine' ? '232,210,166' : l.k === 'guess' ? '196,184,232' : '222,234,238'},${.42+.5*z})`); ink.addColorStop(1,`rgba(${tb},.95)`); c.strokeStyle = ink;
      if (l.k === 'guess') { c.setLineDash([.1,7]); c.lineWidth = 1.5+z; c.globalAlpha = Math.min(1,o*.7+z*.5); trace(pts,g); c.setLineDash([]); }
      else { const own = l.k === 'mine'; c.lineWidth = (own ? 1.3 : .8)+.6*z + (anchor && (l.a === anchor || l.b === anchor) ? .65 : 0); c.globalAlpha = Math.min(1,o*(own ? .95 : .62)+z*.45); trace(pts,g); }
      if (l.k === 'mine' && g === 1 && !still.matches) { const u = (time*.07+(l.a.length*.37+l.b.length*.21))%1, p = pts[Math.floor(u*26)], p2 = pts[Math.min(26,Math.floor(u*26)+1)], e = u*26%1, x = p[0]+(p2[0]-p[0])*e, y = p[1]+(p2[1]-p[1])*e; c.globalAlpha = Math.min(1,o*1.3)*Math.sin(Math.PI*u); c.fillStyle = '#fff'; c.beginPath(); c.arc(x,y,1.25,0,7); c.fill(); }
    }
    nearLine = null; if (mn) for (const l of links) if (!l.gone && l.far < (nearLine ? nearLine.far : 90)) nearLine = l;
    /* a thread: one bright line through everything that shares it */
    if (S.threads) { const ns = S.threads.map(id => nodes.get(id)).filter(Boolean), n = ns.length-1; c.setLineDash([]); for (let i = 0; i < n; i++) { const g = ramp(draw1,i/n,(i+1)/n), pts = arc(ns[i],ns[i+1]); if (g <= 0) continue; c.strokeStyle = '#8fe3d3'; for (const [w,q] of [[18,.07],[7,.16],[1.6,1]]) { c.lineWidth = w; c.globalAlpha = q; trace(pts,g); } } }
    /* suggestions, outside the sphere */
    if (fn) for (const g of ghosts) { const a = P(fn.x,fn.y,fn.z), b = P(...g.w), lift = g.side ? -46 : 0, side = g.side ? 0 : 30, pts = [], ap = ramp(g.app,0,1), me = S.hot === g.id, o = ap*(S.hot && !me ? .35 : 1);  /* it leaves through the stars that are already here */
      const stops = [a]; for (const v of g.via) { const n = nodes.get(v.id); if (n && !n.gone) { const q = P(n.x,n.y,n.z); if (stops.length === 1 + g.via.indexOf(v)) stops.push(q); } } const real = stops.length-1, rest = g.via.length-real, e0 = stops[real], segs = [...stops.slice(1).map((s,i) => [stops[i],s,0]),[e0,b,1]], K = 22;
      for (const [p0,p1,bend] of segs) for (let i = pts.length ? 1 : 0; i <= K; i++) { const u = i/K, v = 4*u*(1-u)*bend; pts.push([p0[0]+(p1[0]-p0[0])*u+side*v,p0[1]+(p1[1]-p0[1])*u+lift*v,0]); }
      g.knots = g.via.slice(real).map((v,i) => ({t:v.t,at:real*K+Math.round(K*(i+1)/(rest+1))}));
      g.X = b[0]; g.Y = b[1]; g.pts = pts; g.o = o; c.strokeStyle = me ? '#8fe3d3' : '#e6f2ee'; c.lineWidth = me ? 2.2 : 1.7; c.setLineDash([.1,7]); c.globalAlpha = o*.85; trace(pts,ap); c.setLineDash([]);
      const u = Math.max(0,(ap-.7)/.3), w = (me ? 46 : 32)*u; if (u > 0) { const h = c.createRadialGradient(b[0],b[1],0,b[0],b[1],w+1); h.addColorStop(0,'rgba(170,230,222,.6)'); h.addColorStop(1,'rgba(120,200,190,0)'); c.globalAlpha = o; c.fillStyle = h; c.fillRect(b[0]-w,b[1]-w,w*2,w*2); c.fillStyle = '#fbfdfd'; c.beginPath(); c.arc(b[0],b[1],4.4*u,0,7); c.fill(); }
      g.knots.forEach(v => { const q = pts[v.at], k = Math.max(0,Math.min(1,(ap-v.at/(pts.length-1))*5)); c.globalAlpha = k*o; c.fillStyle = '#cfdedb'; c.beginPath(); c.arc(q[0],q[1],2.6,0,7); c.fill(); }); }
    for (const s of [...seen].sort((a,b) => b.D-a.D)) {
      const me = s.id === f, hov = s.id === S.hover, pop = s.ap < 1 ? 1+1.6*Math.sin(Math.PI*s.ap)*(1-s.ap*.4) : 1, r = (2.1+.55*Math.min(3,DEG[s.id] || 0)+.9*s.lit)*s.s*(hov ? 1.35 : 1)*pop*Math.min(1,s.ap*2), w = r*(me ? 9 : 6.2+1.6*s.lit); if (r <= .01) continue;
      const deg = Math.min(4,DEG[s.id] || 0), spread = s.spread = (15+2.4*deg+13*s.lit)*s.s*(hov || me ? 1.22 : 1)*pop*Math.min(1,s.ap*2)*(narrow() ? .8 : 1)*Math.min(1.5,Math.sqrt(R/330)), near = s.id === nearStar ? mouse.n*Math.max(0,1-Math.hypot(s.X-mouse.x,s.Y-mouse.y)/110) : 0;
      const h = c.createRadialGradient(s.X,s.Y,0,s.X,s.Y,spread*2.5); h.addColorStop(0,`rgba(${s.tint},${.28+.16*s.lit})`); h.addColorStop(.25,`rgba(${s.tint},.13)`); h.addColorStop(.55,`rgba(${s.tint},.035)`); h.addColorStop(1,`rgba(${s.tint},0)`); c.globalAlpha = s.o*(hov || s.highlighted ? 1 : .8); c.fillStyle = h; c.fillRect(s.X-spread*2.5,s.Y-spread*2.5,spread*5,spread*5);
      const q = s.cloud, G = q.p, many = Math.min(190,Math.round((44+15*deg+38*s.lit)*(thin > 2 ? .6 : 1))), ct = Math.cos(q.tilt), st = Math.sin(q.tilt), turnBy = time*q.spin*(1+.4*near), open = 1+.05*near, side = s.X < 0 || s.X > W || s.Y < 0 || s.Y > H; if (!side) { c.fillStyle = `rgb(${s.tint})`; let white = false;
        for (let i = 0; i < many; i++) { const a = G[i*5]+turnBy*(1.5-G[i*5+1]), d = G[i*5+1]*spread*open, x0 = Math.cos(a)*d, y0 = Math.sin(a)*d*q.flat, z = G[i*5+2]*Math.min(1.5,.62+.5*s.s*s.n), pale = G[i*5+4] > .8; if (pale !== white) { c.fillStyle = pale ? '#f4f7f4' : `rgb(${s.tint})`; white = pale; } c.globalAlpha = Math.min(1,s.o*(.72+.25*near+.3*s.lit)*(.62+.38*Math.sin(G[i*5+3]+time*.9))*(1.15-.55*G[i*5+1])); c.fillRect(s.X+x0*ct-y0*st,s.Y+x0*st+y0*ct,z,z); } }
      c.fillStyle = '#fbfdfd'; c.globalAlpha = s.o*.95; c.beginPath(); c.arc(s.X,s.Y,r*(me ? .8 : .5),0,7); c.fill();
      if (introDone && s.ap > 0 && s.ap < 1) { c.strokeStyle = '#8fe3d3'; c.lineWidth = 1.2; c.globalAlpha = .7*(1-s.ap)*(1-s.ap); c.beginPath(); c.arc(s.X,s.Y,8+74*(1-Math.pow(1-s.ap,3)),0,7); c.stroke(); }
      if (me && spark.complete && spark.naturalWidth) { const h1 = cam.hold, z = ((S.lock || h1 > .05 ? 240+(160+260*glow)*h1 : 310))*(.97+.03*Math.sin(time*1.4)), lk = Math.max(h1,S.lock ? .3 : 0);
        if (lk > .02) { const h = c.createRadialGradient(s.X,s.Y,60,s.X,s.Y,300); h.addColorStop(0,'rgba(150,214,208,'+(.05+.30*glow)*lk+')'); h.addColorStop(.5,'rgba(96,170,170,'+(.02+.09*glow)*lk+')'); h.addColorStop(1,'rgba(60,130,130,0)'); c.globalAlpha = 1; c.fillStyle = h; c.fillRect(s.X-300,s.Y-300,600,600); }
        c.globalAlpha = (S.lock ? .35+.65*glow : .95)*mix*Math.min(1,s.ap); c.drawImage(spark,s.X-z/2,s.Y-z/2,z,z); }
    }
    c.globalCompositeOperation = 'source-over';
    /* covers, while one category is open */
    if (catMix > .02) for (const s of [...seen].sort((a,b) => b.D-a.D)) {
      if (s.cat !== (S.cat || S.lastCat) || s.id === S.hide) continue;
      const image = pic(Store.cover(s.id));
      if (!image) continue;
      const chosen = s.id === anchor;
      const want = narrow() ? (chosen ? 56 : 36) : (chosen ? 86 : 64);
      // Leave the centre of each neighbouring star exposed, even on a small screen.
      let limit = want;
      for (const other of seen) {
        if (other === s) continue;
        const gap = Math.max(Math.abs(s.X-other.X), Math.abs(s.Y-other.Y));
        limit = Math.min(limit, other.cat === s.cat ? gap - 3 : 2 * (gap - 8));
      }
      const targetSize = Math.max(0,limit);
      const size = fade(grow,s.id,targetSize) * (.72+.28*s.s) * catMix;
      if (size < 16) continue;
      const side = Math.min(image.naturalWidth,image.naturalHeight);
      s.half = size/2;
      c.globalAlpha = catMix;
      c.fillStyle = '#040a0b';
      c.save();
      c.beginPath();
      c.roundRect(s.X-s.half,s.Y-s.half,size,size,3);
      c.fill();
      c.clip();
      c.globalAlpha = (s.highlighted ? 1 : .55+.45*s.n)*catMix;
      c.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,s.X-s.half,s.Y-s.half,size,size);
      c.restore();
    }
    if (S.cat) S.lastCat = S.cat;
    c.globalAlpha = 1; if (tag && f && !S.lock) placeTag(M.get(f)); names(f,kin,hot,DEG);
  }

  /* the big name takes whichever corner round the star has no lines in it */
  function placeTag(s) {
    if (!s || narrow()) { tagBox = null; return; }
    const w = tag.offsetWidth, h = tag.offsetHeight, spots = [[46,30],[46,-h-34],[-w-46,30],[-w-46,-h-34]];
    const price = ([x,y]) => { const a = s.X+x-10, b = s.Y+y-10, e = a+w+20, g = b+h+20; let n = a < 24 || e > W-24 || b < 84 || g > H-150 ? 40 : 0; for (const q of paths) for (const p of q) if (p[0] > a && p[0] < e && p[1] > b && p[1] < g) n++; for (const o of seen) if (o.id !== s.id && o.X > a && o.X < e && o.Y > b && o.Y < g) n += 3; return n; };
    const set = !goal || Math.abs(goal[0]-cam.yaw)+Math.abs(goal[1]-cam.pitch) < .35; if (tagFor !== s.id || (set && !tagSet)) { let low = 1e9; spots.forEach((q,i) => { const n = price(q); if (n < low) { low = n; tagSpot = i; } }); tagFor = s.id; tagSet = set; }
    const q = spots[tagSpot], X = Math.max(20,Math.min(W-w-20,Math.round(s.X+q[0]))), Y = Math.round(s.Y+q[1]); tagBox = [X-8,Y-8,X+w+8,Y+h+8]; tag.style.transform = 'translate(' + X + 'px,' + Y + 'px)'; tag.dataset.set = tagSet && cam.a > .5 ? '1' : '';
  }

  function names(f,kin,hot,DEG) {
    const boxes = [], soft = [];
    if (S.cat && narrow()) boxes.push([0,0,W,S.peek ? 230 : 196]);
    c.textBaseline = 'middle'; c.shadowColor = '#030607'; c.shadowBlur = 8; const alive = new Set();
    if (f && !S.lock && tagBox) boxes.push(tagBox);
    if (S.lock && f && !S.placed && S.cover) { const [w,h,u] = S.cover, x = W*cam.cx, y = H*cam.cy-S.scroll; boxes.push([x-w/2-6,y-h/2-6,x+w/2+6,y+h/2+u]); }
    for (const s of seen) { if (S.lock && kin && !kin.has(s.id) && s.id !== f) continue; const r = s.half || (S.lock ? 9 : Math.max(9,(s.spread || 0)*.6)); boxes.push([s.X-r,s.Y-r,s.X+r,s.Y+r]); }
    for (const q of paths) for (const p of q) if (p[2] < .25) soft.push([p[0]-2,p[1]-2,p[0]+2,p[1]+2]);
    const wide = S.place === 'star' && !narrow() ? W*.47 : W, text = (str,x,y,o,col) => { c.globalAlpha = o; c.fillStyle = col; c.fillText(str,x,y); };
    for (const s of [...seen].sort((a,b) => b.priority-a.priority||b.n*2+(DEG[b.id] || 0)*.2-a.n*2-(DEG[a.id] || 0)*.2)) {
      const hov = s.id === S.hover;
      if (s.id === f && !S.placed) continue; let o = hov ? 1 : f ? (s.id === f || kin.has(s.id) || S.through.has(s.id) ? (S.place === 'explore' && !S.through.has(s.id) ? .55 : 1) : 0) : hot ? (hot.has(s.id) ? 1 : 0) : S.cat ? (s.cat === S.cat ? .78+.22*s.n : focusStyle.label) : Math.max(0,Math.min(.72,(s.n-.5)*2.6)); if (s.highlighted) o = 1;
      o = fade(nodes.get(s.id),'labelOpacity',o) * Math.min(1,s.ap);
      if (o < .04) continue;
      const calm1 = !f && !hot && !S.cat && !hov && !s.highlighted, e = Math.max(16,(s.spread || 0)*.8+9), e2 = e+8; if ('letterSpacing' in c) c.letterSpacing = calm1 ? '.3px' : '0px'; c.font = (s.id === f ? '500 ' : '400 ')+(calm1 ? '12.5px ' : '15px ') + FONT; const w = c.measureText(s.name).width, h = 18, cl = x => S.lock ? Math.max(16,Math.min(wide-16-w,x)) : x;
      const spots = S.lock && S.place === 'star' ? [[cl(s.X-w/2),s.Y+24],[cl(s.X-w/2),s.Y-24],[s.X+16,s.Y],[s.X-16-w,s.Y]] : s.half ? [[s.X-w/2,s.Y+s.half+16],[s.X+s.half+12,s.Y],[s.X-s.half-12-w,s.Y],[s.X-w/2,s.Y-s.half-16]] : [[s.X-w/2,s.Y+e2],[s.X-w/2,s.Y-e2],[s.X+e,s.Y],[s.X-e-w,s.Y],[s.X+e*.7,s.Y+e2*.8],[s.X-e*.7-w,s.Y+e2*.8],[s.X+e*.7,s.Y-e2*.8],[s.X-e*.7-w,s.Y-e2*.8]];
      const L = labels.get(s.id) || {i:-1,o:0}, order = [...spots.keys()]; if (L.i >= 0 && L.i < spots.length && L.n === spots.length) order.unshift(L.i); let got = -1, box;
      for (const strict of [true,false]) { if (got >= 0 || (!strict && !s.highlighted && !(kin && kin.has(s.id)) && !s.half && !(hot && hot.has(s.id)))) break; for (const i of order) { const [x,y] = spots[i], b = [x-4,y-h/2,x+w+4,y+h/2]; if (b[0] < 12 || b[2] > wide-12 || b[1] < 70 || (strict ? boxes.concat(soft) : boxes).some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; got = i; box = b; break; } }
      if (got >= 0 && got !== L.i) { if (L.o > .3 && L.i >= 0 && L.n === spots.length) got = -1; else L.i = got; } L.n = spots.length; L.o += ((got >= 0 ? 1 : 0)-L.o)*(still.matches ? 1 : .16); labels.set(s.id,L); alive.add(s.id); if (L.i < 0 || L.i >= spots.length || L.o < .03) continue; if (box) boxes.push(box);
      const [x,y] = spots[L.i]; text(s.name,x,y,o*L.o*lab,'#eef4f2');
    }
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    for (const id of labels.keys()) if (!alive.has(id)) labels.delete(id);
    for (const g of ghosts) { if (!g.pts) continue; const k = Math.max(0,(g.app-.75)*4)*g.o; c.font = '500 15px ' + FONT; const w = c.measureText(g.name).width, x = Math.max(14,Math.min(W-14-w,g.X-w/2)); text(g.name,g.side ? x : g.X+16,g.side ? g.Y+26 : g.Y,k,'#eef4f2');
      c.font = '400 13px ' + FONT; g.knots.forEach((v,i) => { const q = g.pts[v.at], vw = c.measureText(v.t).width; if (!narrow()) text(v.t,g.side ? q[0]-vw/2 : q[0]+12,g.side ? q[1]-16-(i%2)*2 : q[1],k,'#A2ADAB'); }); }
    c.shadowBlur = 0; c.globalAlpha = 1;
  }

  const size = () => { W = innerWidth; H = innerHeight; D = Math.min(2,devicePixelRatio || 1); }; addEventListener('resize',size); size();
  let last = 0; function loop(ms) { requestAnimationFrame(loop); if (document.hidden) { last = ms; return; } const dt = Math.min(.05,(ms-last)/1000 || .016); last = ms; step(dt); const a = performance.now(); draw(); if (cam.a > .5) { cost = cost*.92+(performance.now()-a)*.08; thin = cost > 9 ? Math.min(4,thin+.04) : cost < 6 ? Math.max(1,thin-.01) : thin; } [...hooks].forEach(h => h(dt)); }
  return Object.assign(api,{
    ready:() => introDone, moving:() => t < 1, nudge(){ goal = null; spin = 0; cam.yaw += .24; },
    S,cam,sync,go,offer,hushLine,lineAt,turn:id => turn(at(id)),still,ramp,narrow,hooks,
    start() { Object.assign(cam,PLACES[S.place]()); t = 1; if (goal) { cam.yaw = goal[0]; cam.pitch = goal[1]; } requestAnimationFrame(loop); },
    zoom(z) { S.zoom = Math.max(.6,Math.min(2.2,z)); },
    home() { goal = [2.72+Math.round((cam.yaw-2.72)/6.28318)*6.28318,.2]; S.zoom = 1; },
    /* has someone dragged or zoomed it away from where it opens? */
    moved:() => Math.abs(S.zoom-1) > .03 || Math.abs(cam.pitch-.2) > .12 && !S.focus,
    setTag(el) { tag = el; tagSet = false; }, pos(id) { const s = seen.find(x => x.id === id); return s ? {x:s.X,y:s.Y,half:s.half || 0} : null; }, ghost(id) { const g = ghosts.find(x => x.id === id); return g ? {x:g.X,y:g.Y} : null; },
    draft(d) { draft = d; sync(); }, get flying() { return t < 1; }, tap:(x,y) => { const s = hit(x,y); api.ontap && api.ontap(s ? s.id : null); }
  });
})();
