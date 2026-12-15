/* The DJ: one still photo moved in thin strips, so the paws stay on the records while the head keeps time */
const Cat = (() => {
  const el = document.getElementById('cat'), cv = el.firstElementChild, x = cv.getContext('2d'), W = 1240, H = 1290, L = 118, TP = 250, TABLE = 790, im = new Image(); cv.width = W; cv.height = H; im.src = 'artwork/dj-cat.webp';
  const moods = {idle:{beat:.55,nod:5,sway:.006,dust:.45},listening:{beat:.4,nod:3,sway:.03,dust:.7},mixing:{beat:1.55,nod:17,sway:.016,dust:1}}, now = {...moods.idle}, r = Math.random; let phase = .2, mood = 'idle', wait = 0, shown = 0;
  const spawn = (d,age) => { const t = Math.PI*(1.02+.96*r()), side = r() < .35; d.x = side ? (r() < .5 ? 270+r()*40 : 720+r()*40) : 500+235*Math.cos(t); d.y = side ? 240+r()*470 : 215+205*Math.sin(t); d.age = age; d.life = 2.4+r()*3.6; d.drift = (r()-.5)*56; d.rise = 26+r()*74; d.size = 1.4+r()*2.6; d.seed = r()*9; d.tone = r(); return d; };
  const dust = Array.from({length:560},() => spawn({},r()*4));
  const bend = y => { const t = Math.max(0,Math.min(1,(TABLE-60-y)/520)), w = t*t*(3-2*t), hit = Math.pow(Math.max(0,Math.sin(phase*6.2832)),1.6); return [Math.sin(phase*3.1416)*now.sway*(TABLE-y)*w,hit*now.nod*w]; };
  function draw() {
    if (!im.complete || !im.naturalWidth) return false; x.clearRect(0,0,W,H); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    for (let y = 0; y < im.naturalHeight; y += 3) { const [dx,dy] = bend(y), n = y+3+bend(y+3)[1]; x.drawImage(im,0,y,im.naturalWidth,3,L+dx,TP+y+dy,im.naturalWidth,Math.max(3,n-(y+dy))+.8); }
    x.globalCompositeOperation = 'lighter'; for (const d of dust) { const t = d.age/d.life; if (t < 0 || t > 1) continue; const [dx,dy] = bend(d.y); x.globalAlpha = Math.sin(Math.PI*Math.min(1,t*1.05))*(.25+.6*now.dust)*(1-t*.5); x.fillStyle = d.tone < .45 ? '#8fe3d3' : d.tone < .8 ? '#bcd3df' : '#f3fbf8'; x.fillRect(L+d.x+dx+d.drift*t+Math.sin(d.seed+t*5)*14*t,TP+d.y+dy-d.rise*d.life*t*.62,d.size,d.size); } return true;
  }
  Sky.hooks.push(dt => { if (el.dataset.at === 'off' && (shown -= dt) < 0) return; if ((wait += dt) < .03) return; const s = wait; wait = 0; const m = moods[mood], k = 1-Math.exp(-s*3); for (const q in now) now[q] += (m[q]-now[q])*k; if (!Sky.still.matches) { phase += s*now.beat; for (const d of dust) { d.age += s; if (d.age > d.life) spawn(d,0); } } draw(); });
  return {at(p) { if (p !== 'off') shown = .7; el.dataset.at = p; el.tabIndex = p === 'off' ? -1 : 0; el.setAttribute('aria-label',p === 'small' ? 'Back to a new mood' : 'Ask the cat for a song'); },mood(m) { mood = m; },el,
    /* where the records are, for covers that come off the table */
    table() { const b = el.getBoundingClientRect(); return {x:b.left+b.width*.5,y:b.top+b.height*.82,w:b.width*.07,h:b.width*.07}; }};
})();
