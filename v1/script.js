'use strict';
(() => {
const $=s=>document.querySelector(s), D=window.UNIVERSE_DATA, KEY='my-universe-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults={version:1,nodes:[],custom:[],branches:[],links:[],history:[],likes:[],savedSongs:[],pending:[],dismissed:[],nextPlanetSlot:null,preferences:{discovery:true},camera:{rx:.12,ry:-.18,zoom:1}};
let state=structuredClone(defaults), storageWarning=false;
try {const parsed=JSON.parse(localStorage.getItem(KEY));if(parsed?.version===1&&['nodes','custom','branches','links','history','likes','savedSongs'].every(k=>Array.isArray(parsed[k])))state={...state,...parsed,camera:{...defaults.camera,...parsed.camera},preferences:{...defaults.preferences,...parsed.preferences}};} catch {storageWarning=true;}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let catalog=[...D.artworks,...state.custom], selected=null, view='universe', paused=reducedMotion.matches;
const scrambleCharacters = 'ABCDEFGHJKLMNPQRSTVWXYZ23456789';
const scrambleLabels = new Map();
function scrambleLabel(label) {
  if (reducedMotion.matches) return;
  const animation = scrambleLabels.get(label);
  const {characters,caption} = animation;
  cancelAnimationFrame(animation.frame);
  const start = performance.now();
  let lastUpdate = -Infinity;
  function update(time) {
    const elapsed = time-start;
    if (elapsed >= 460) {
      caption.textContent = characters.join('');
      return;
    }
    if (elapsed-lastUpdate >= 38) {
      const resolved = Math.floor(elapsed/460*characters.length);
      caption.textContent = characters.map((character,index) => index < resolved || !/\p{L}/u.test(character)
        ? character : scrambleCharacters[Math.floor(Math.random()*scrambleCharacters.length)]).join('');
      lastUpdate = elapsed;
    }
    animation.frame = requestAnimationFrame(update);
  }
  update(start);
}
document.querySelectorAll('[data-scramble]').forEach(label => {
  const text = label.textContent;
  label.innerHTML = '<span class="scramble-width"></span><span class="scramble-text"></span>';
  label.setAttribute('aria-hidden','true');
  label.firstElementChild.textContent = text;
  label.lastElementChild.textContent = text;
  scrambleLabels.set(label,{characters:Array.from(text),caption:label.lastElementChild,frame:0});
  const button = label.closest('button');
  if (!button) return;
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') scrambleLabel(label);
  });
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) scrambleLabel(label);
  });
  button.addEventListener('click', () => scrambleLabel(label));
});
let toastTimer;function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Browser storage unavailable. Changes last for this visit only.');}counts();}
const art=id=>catalog.find(a=>a.id===id), node=id=>state.nodes.find(n=>n.id===id), has=id=>!!node(id);
const categories = {
  Music: ['Song', 'Album'],
  'Screen & games': ['Film', 'Series', 'Game'],
  'Books & writing': ['Book', 'Article'],
  People: ['Artist'],
  'Cultural sources': ['Source'],
  Themes: ['Theme', 'City', 'Genre']
};
const demoSongIds = new Set(D.demoStars.filter(record => record[4]).map(record => record[0]));
const category = type => Object.keys(categories).find(key => categories[key].includes(type)) || 'Themes';
const palette = ['112,226,242', '249,190,120', '185,151,248', '242,144,186', '137,231,172', '139,169,248'];
const color = type => palette[Object.keys(categories).indexOf(category(type))];
const kindLabel = type => ({Artist:'Person', City:'Theme · Place', Genre:'Theme · Genre', Connection:'Theme · Thread', Source:'Cultural source'}[type] || type);
const details = $('#details');
const player = url => {
  const match = safeUrl(url).match(/^https:\/\/open\.spotify\.com\/(track|album)\/([A-Za-z0-9]+)(?:[?#]|$)/);
  return match ? {url: 'https://open.spotify.com/' + match[1] + '/' + match[2], embed: 'https://open.spotify.com/embed/' + match[1] + '/' + match[2]} : null;
};
function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}
function link(url, label) {
  return safeUrl(url) ? '<a href="' + esc(safeUrl(url)) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' ↗</a>' : '';
}

let round = null;
let preview = null;
let addCandidate = null;
let curationDrafts = [];
let detailTransition = null;
let target = {x:0,y:0,z:0};
const focus = {x:0,y:0,z:0};
const camera = {...state.camera};
const planetRadius = 278;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const planetTurnRate = Math.PI * 2 / 92;
const categoryLegend = $('#category-legend');
const categoryButtons = [...categoryLegend.querySelectorAll('button[data-category]')];
let planetCategory = null;
function setPlanetCategory(category) {
  planetCategory = category;
  categoryLegend.toggleAttribute('data-filtered', Boolean(category));
  for (const button of categoryButtons) button.setAttribute('aria-pressed', String(button.dataset.category === category));
  $('#category-status').textContent = category ? category + ' highlighted. Rotation paused.' : 'All categories shown.';
  delayPlanetRotation();
}
for (const button of categoryButtons) {
  const dot = document.createElement('span');
  dot.className = 'category-dot';
  dot.setAttribute('aria-hidden','true');
  const ping = document.createElement('span');
  ping.className = 'category-ping';
  dot.append(ping);
  button.prepend(dot);
  let pulse;
  function playPulse() {
    if (reducedMotion.matches) return;
    pulse?.cancel();
    pulse = ping.animate([
      {opacity:.95,scale:1},
      {opacity:.42,scale:2.6,offset:.36},
      {opacity:0,scale:4.5}
    ],{duration:540,easing:'cubic-bezier(.16,.65,.24,1)'});
  }
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') playPulse();
  });
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) playPulse();
  });
  button.addEventListener('click', () => {
    playPulse();
    if (round) closeDetails();
    setPlanetCategory(planetCategory === button.dataset.category ? null : button.dataset.category);
  });
}
let planetAngle = 0;
let resumePlanetAt = performance.now() + 750;
function delayPlanetRotation() {
  resumePlanetAt = performance.now() + 800;
}
const formed = new Map();
let lastDeleted = null;
function sphericalPoint(angle, height, radius) {
  const horizontal = Math.sqrt(1-height*height) * radius;
  return {x:Math.cos(angle)*horizontal, y:height*radius, z:Math.sin(angle)*horizontal};
}
function planetPosition(index) {
  // Reverse the binary digits to spread each newly occupied latitude across the sphere.
  let latitude = 0;
  for (let slot = index + 1, weight = .5; slot > 0; slot = Math.floor(slot/2), weight *= .5) {
    latitude += slot % 2 * weight;
  }
  const depth = ((index+1)*.61803398875) % 1;
  return sphericalPoint(index*goldenAngle, 1-2*latitude, planetRadius*(.46+.52*Math.cbrt(depth)));
}
function initializePlanetPositions() {
  if (Number.isSafeInteger(state.nextPlanetSlot) && state.nextPlanetSlot >= state.nodes.length) return;
  state.nodes.forEach((entry,index) => Object.assign(entry,planetPosition(index)));
  state.nextPlanetSlot = state.nodes.length;
}
function add(id) {
  if (has(id)) return node(id);
  const entry = {id, ...planetPosition(state.nextPlanetSlot++), note:'', encounter:'', status:'want', favorite:false, reflection:true};
  state.nodes.push(entry);
  formed.set(id, performance.now());
  return entry;
}
function counts() {
  $('#star-count').textContent = state.nodes.length;
  $('#nav-count').textContent = state.nodes.length;
  $('#connection-count').textContent = state.links.length;
  document.querySelector('[data-view=curation].nav').classList.toggle('has-threads', Boolean(findThreads().length));
  $('#empty-universe').classList.toggle('hidden', Boolean(state.nodes.length) || view !== 'universe');
}
function preserveNote() {
  const entry = node(selected);
  if (!entry || !details.open || !$('#note')) return;
  entry.note = $('#note').value;
  entry.encounter = $('#encounter').value;
  entry.reflection = $('#reflection').checked;
}
function setView(next) {
  preserveNote();
  closeDetails();
  if (next === 'universe') setPlanetCategory(null);
  view = next;
  document.body.dataset.view = next;
  document.querySelectorAll('.nav[data-view]').forEach(button => {
    const active = button.dataset.view === next;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  for (const page of ['archive','dj','curation']) $('#' + page).classList.toggle('hidden', page !== next);
  if (next === 'archive') renderArchive(true);
  if (next === 'curation') renderCollections();
  window.scrollTo(0,0);
  save();
}
function hidePanel() {
  releaseCamera();
  if (details.open) details.close();
  details.replaceChildren();
}
function closeDetails() {
  hidePanel();
  delayPlanetRotation();
  round = null;
  preview = null;
  selected = null;
  target = {x:0,y:0,z:0};
  renderExploration();
}
details.addEventListener('cancel', event => {
  event.preventDefault();
  if (preview) restorePreview();
  else { preserveNote(); exitWork(); }
});
document.querySelectorAll('.nav[data-view]').forEach(button => button.onclick = () => setView(button.dataset.view));
$('.brand').onclick = event => { event.preventDefault(); setView('universe'); reset(); };

function related(id) {
  return [...D.relationships, ...D.keywordLinks].flatMap(relation => {
    if (relation.from === id) return [{id:relation.to, relation}];
    if (relation.to === id) return [{id:relation.from, relation}];
    return [];
  });
}

function rememberLink(from, to, relation) {
  if (from === to || !has(from) || !has(to)) return;
  if (!state.links.some(edge => edge.includes(from) && edge.includes(to))) state.links.push([from,to]);
  state.branches = state.branches.filter(edge => !(edge.id === to && edge.parent === from && edge.kind === relation.kind));
  state.branches.push({...relation, parent:from, id:to});
}

function potential() { return preview ? [] : round?.visible || []; }
function explore(id) {
  const origin = node(id);
  if (!origin) return;
  preserveNote();
  closeDetails();
  selected = id;
  target = {x:origin.x,y:origin.y,z:origin.z};
  const direct = related(id);
  const bridges = [...direct, ...state.links.filter(edge => edge.includes(id)).map(edge => ({id:edge.find(key => key !== id)}))];
  const indirect = bridges.flatMap(bridge => related(bridge.id).filter(item => art(item.id)?.type === 'Song').map(item => ({
    id:item.id,
    relation:{kind:'interpretive', label:'Music through ' + art(bridge.id).title, description:'A music discovery path through ' + art(bridge.id).title + '.', source:item.relation.source}
  })));
  const music = item => categories.Music.includes(art(item.id)?.type);
  const pool = new Map();
  for (const item of [...direct, ...indirect]) {
    if (has(item.id) || !art(item.id) || pool.has(item.id)) continue;
    if (state.dismissed.some(entry => entry.parent === id && entry.id === item.id)) continue;
    if (state.pending.some(entry => entry.parent === id && entry.id === item.id)) continue;
    pool.set(item.id, item);
  }
  const favoriteTags = new Set([...state.likes, ...state.nodes.filter(entry => entry.favorite).map(entry => entry.id)]
    .flatMap(key => art(key)?.tags || []));
  const positions = [...pool.values()].sort((a,b) => {
    const priority = item => (music(item) ? 4 : 0) + (item.relation.kind === 'documented' ? 2 : 0)
      + Math.min(1,(art(item.id).tags || []).filter(tag => favoriteTags.has(tag)).length * .25);
    return priority(b) - priority(a);
  });
  round = {origin:id, remaining:positions, visible:[]};
  nextBatch();
  save();
}
function nextBatch() {
  if (!round) return;
  const origin = node(round.origin);
  const spread = innerWidth < 650 ? 158 : 122;
  round.visible = round.remaining.splice(0,3).map((candidate,index) => {
    const angle = index * Math.PI * 2 / 3 - Math.PI / 2;
    const x = origin.x*.76 + Math.cos(angle)*spread;
    const y = origin.y*.76 + Math.sin(angle)*spread*.83;
    const z = origin.z*.82 - 38;
    const fit = Math.min(1, planetRadius/Math.hypot(x,y,z));
    return {...candidate, parent:origin.id, faint:true, x:x*fit, y:y*fit, z:z*fit};
  });
  renderExploration();
}
function renderExploration() {
  const list = $('#explore-options');
  list.replaceChildren();
  if (!round || preview) return;
  for (const candidate of round.visible) {
    const button = document.createElement('button');
    button.className = 'pill';
    button.textContent = art(candidate.id).title;
    button.onclick = () => openCandidate(candidate);
    list.append(button);
  }
  const next = document.createElement(round.remaining.length ? 'button' : 'span');
  next.textContent = round.remaining.length ? 'Next three' : round.visible.length ? '' : 'No more connections for this star';
  if (next.tagName === 'BUTTON') { next.className = 'pill'; next.onclick = nextBatch; }
  list.append(next);
  const close = document.createElement('button');
  close.className = 'pill';
  close.textContent = 'Close exploration';
  close.onclick = closeDetails;
  list.append(close);
}
function openCandidate(candidate) {
  preview = candidate;
  renderExploration();
  renderDetails(art(candidate.id), null, candidate);
}
function restorePreview(remove = false) {
  if (remove && round) round.visible = round.visible.filter(item => item.id !== preview.id);
  preview = null;
  hidePanel();
  if (round && !round.visible.length) nextBatch();
  else renderExploration();
}
function confirmCandidate(candidate) {
  if (!has(candidate.id)) {
    const entry = add(candidate.id);
    if (Number.isFinite(candidate.x)) Object.assign(entry, {x:candidate.x,y:candidate.y,z:candidate.z});
  }
  rememberLink(candidate.parent, candidate.id, candidate.relation);
  state.pending = state.pending.filter(item => item.id !== candidate.id);
  save();
  if (view !== 'universe') setView('universe');
  show(candidate.id);
}
function saveCandidate(candidate, list) {
  if (!state[list].some(entry => entry.id === candidate.id && entry.parent === candidate.parent)) state[list].push(candidate);
  restorePreview(true);
  save();
  if (view === 'curation') renderPending();
  toast(list === 'pending' ? 'Saved to Look later' : 'Suggestion dismissed');
}

function removeNode(id) {
  preserveNote();
  lastDeleted = {entry:node(id), links:state.links.filter(edge => edge.includes(id)), branches:state.branches.filter(edge => edge.id === id || edge.parent === id)};
  state.nodes = state.nodes.filter(entry => entry.id !== id);
  state.links = state.links.filter(edge => !edge.includes(id));
  state.branches = state.branches.filter(edge => edge.id !== id && edge.parent !== id);
  if (preview) preview = null;
  closeDetails();
  save();
  if (view === 'archive') renderArchive();
  if (view === 'curation') renderCollections();
  toast('Star removed');
  const undo = document.createElement('button');
  undo.textContent = 'Undo';
  undo.onclick = () => {
    if (!lastDeleted || has(id)) return;
    state.nodes.push(lastDeleted.entry);
    state.links.push(...lastDeleted.links.filter(edge => edge.every(has)));
    state.branches.push(...lastDeleted.branches.filter(edge => has(edge.id) && has(edge.parent)));
    lastDeleted = null;
    save();
    if (view === 'archive') renderArchive();
    if (view === 'curation') renderCollections();
    toast('Star restored');
  };
  $('#toast').append(undo);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 8000);
}

const illustrationColors = {
  'happy-melancholy': [218, 111], 'tag:dreamy': [268, 198], 'tag:nostalgic': [31, 17],
  'tag:lonely': [226, 189], 'tag:romantic': [335, 16], 'tag:calm': [166, 192],
  'tag:walking': [178, 38], 'tag:happy': [36, 322], 'tag:energetic': [15, 349],
  'tag:focus': [211, 145], 'tag:alternative': [290, 120], dreampop: [267, 320],
  folk: [37, 153], jazz: [27, 314], 'tag:acoustic': [29, 49]
};
const illustrationCache = new Map();
function illustrate(work) {
  const key = [work.id, work.type, work.title].join('|');
  if (illustrationCache.has(key)) return illustrationCache.get(key);
  let seed = 2166136261;
  for (const letter of key) seed = Math.imul(seed ^ letter.codePointAt(0), 16777619) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const hue = Math.round(random() * 360);
  const [base, accent] = illustrationColors[work.id] || [hue, (hue + 52) % 360];
  const canvas = document.createElement('canvas');
  const size = 420;
  canvas.width = canvas.height = size;
  const ink = canvas.getContext('2d');
  if (!ink) return '';
  const x = 92 + 236 * random(), y = 80 + 116 * random();
  const sky = ink.createLinearGradient(0, 0, size * .42, size);
  sky.addColorStop(0, `hsl(${base} 48% 11%)`);
  sky.addColorStop(.64, `hsl(${base} 39% 29%)`);
  sky.addColorStop(1, `hsl(${accent} 41% 17%)`);
  ink.fillStyle = sky;
  ink.fillRect(0, 0, size, size);

  const glow = ink.createRadialGradient(x, y, 0, x, y, 200);
  glow.addColorStop(0, `hsl(${accent} 82% 74% / .84)`);
  glow.addColorStop(.35, `hsl(${accent} 69% 55% / .28)`);
  glow.addColorStop(1, `hsl(${accent} 64% 50% / 0)`);
  ink.fillStyle = glow;
  ink.fillRect(0, 0, size, size);

  ink.strokeStyle = `hsl(${accent} 65% 87% / .25)`;
  ink.lineWidth = .8;
  for (let line = 0; line < 14; line++) {
    const r = 19 + line * (4 + random() * 2);
    ink.beginPath();
    ink.ellipse(x, y, r * 1.5, r, (x - 210) / 170, .22 * line, Math.PI * 2);
    ink.stroke();
  }
  ink.beginPath();
  ink.arc(x, y, 20 + random() * 22, 0, Math.PI * 2);
  ink.fillStyle = `hsl(${accent} 57% 84% / .86)`;
  ink.fill();

  for (let ridge = 0; ridge < 7; ridge++) {
    const phase = random() * Math.PI * 2;
    ink.beginPath();
    for (let px = 0; px <= size; px += 4) {
      const py = 239 + ridge * 20 + Math.sin(phase + px / 105) * 25 + Math.cos(px / 41 + phase) * 9;
      ink.lineTo(px, py);
    }
    ink.lineTo(size, size);
    ink.lineTo(0, size);
    ink.closePath();
    ink.fillStyle = `hsl(${(base + ridge * 5) % 360} 33% ${34 - ridge * 4}% / .87)`;
    ink.fill();
    ink.strokeStyle = `hsl(${accent} 54% 65% / .16)`;
    ink.stroke();
  }

  for (let i = 0; i < 17000; i++) {
    const shade = random() < .5 ? 0 : 255;
    ink.fillStyle = `rgba(${shade},${shade},${shade},${random() * .18})`;
    ink.fillRect(random() * size, random() * size, 1.4, 1.4);
  }
  const image = canvas.toDataURL('image/jpeg', .86);
  illustrationCache.set(key, image);
  return image;
}
function artworkFor(work) {
  const personalImage = category(work.type) === 'Themes' && node(work.id)?.personalImage;
  if (personalImage) return {image:personalImage, description:'Personal image for ' + work.title};
  const artwork = window.UNIVERSE_ARTWORK || {};
  const local = artwork[work.id] ||
    (work.type === 'Film' && ['spirited away','千与千寻','千與千尋','千と千尋の神隠し'].includes(normalize(work.title)) ? artwork.spirited : null);
  const supplied = safeUrl(work.image);
  if (supplied && !D.artworks.some(entry => entry.id === work.id)) return {image:supplied, fallback:local?.image};
  return local || {image:supplied};
}
function cover(work, className = '', loading = 'eager') {
  const asset = artworkFor(work);
  const image = asset.image || illustrate(work);
  const cropped = !asset.image || ['Artist','City','Theme','Genre','Connection','Source'].includes(work.type);
  const alt = className ? (asset.description || (asset.image ? work.title + ' artwork' : 'Original illustration for ' + work.title)) : '';
  return `<div class="work-cover ${className}${cropped ? ' cover-fill' : ''}" style="--work-color:${color(work.type)}">
    <span class="cover-placeholder" aria-hidden="true">${esc(work.title)}</span>
    <img alt="${esc(alt)}" src="${esc(image)}" loading="${loading}" decoding="async">
  </div>`;
}
function workInfo(work) {
  const credits = Object.entries(work.credits || {});
  const artwork = artworkFor(work);
  if (work.creator && !work.credits?.Director) credits.unshift(['Creator',work.creator]);
  if (work.year) credits.unshift(['Year',work.year]);
  return `<p class="work-description">${esc(work.description || '')}</p>
    ${credits.length ? '<dl class="work-credits">'+credits.map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')+'</dl>' : ''}
    <div class="work-sources">${link(work.source || work.url, 'Source')}${link(artwork.source, artwork.credit || 'Artwork source')}</div>`;
}
function show(id) {
  preserveNote();
  round = null;
  preview = null;
  selected = id;
  renderExploration();
  const entry = node(id);
  const work = art(id);
  if (!entry || !work) return;
  const fly = view === 'universe' && !details.open && projected.some(p => p.n.id === id);
  renderDetails(work,entry,null,fly);
}

// Keep the original particle canvas alive, including its drawing context and clock.
function releaseCamera() {
  if (!detailTransition) return;
  document.body.prepend(canvas);
  canvas.style.removeProperty('transform');
  details.classList.remove('camera-active','flying');
  details.style.removeProperty('--shade');
  detailTransition = null;
}

function mountCamera(fly) {
  const slot = $('#detail-universe');
  const frame = document.createElement('span');
  frame.className = 'camera-frame';
  slot.append(frame);
  frame.append(canvas);
  const moving = fly && !reducedMotion.matches;
  const camera = detailTransition = {
    slot, frame, fly:moving, progress:moving ? 0 : 1, direction:moving ? 1 : 0,
    panels:[...details.querySelectorAll('.large-cover,.info-card,.note-card,.edit-image')],
    caption:slot.nextElementSibling
  };
  if (moving) {
    details.classList.add('camera-active','flying');
    camera.bounds = slot.getBoundingClientRect();
  }
  updateCamera(performance.now(),projected.find(p => p.n.id === selected));
}

function exitWork() {
  const c = detailTransition;
  if (!c?.fly || reducedMotion.matches) {
    closeDetails();
    save();
    return;
  }
  if (c.direction < 0) return;
  if (!c.direction) {
    details.classList.add('flying');
    c.bounds = c.slot.getBoundingClientRect();
  }
  c.direction = -1;
  c.last = performance.now();
  save();
}

const ramp = (t,start,end) => {
  const u = Math.max(0,Math.min(1,(t-start)/(end-start)));
  return u*u*(3-2*u);
};
function updateCamera(now,star) {
  const c = detailTransition;
  if (!c || !star) return;
  if (!c.direction) {
    canvas.style.transform = `translate(${-star.x*1.8}px,${-star.y*1.8}px) scale(1.8)`;
    return;
  }
  const elapsed = Math.max(0,now-(c.last ?? now));
  c.last = now;
  c.progress = Math.max(0,Math.min(1,c.progress + elapsed/(c.direction>0 ? 1200 : -950)));
  const t = c.progress;
  if (!t && c.direction<0) {
    closeDetails();
    return;
  }
  const b = c.bounds;
  const focus = ramp(t,0,.54);
  const dock = ramp(t,.26,1);
  const zoom = 1 + 1.06*focus - .26*dock;
  const x = (width/2-star.x)*focus + b.left*dock + (b.width-width)*dock/2;
  const y = (height/2-star.y)*focus + b.top*dock + (b.height-height)*dock/2;
  canvas.style.transform = `translate(${x+star.x*(1-zoom)}px,${y+star.y*(1-zoom)}px) scale(${zoom})`;
  c.frame.style.clipPath = `inset(${b.top*dock}px ${(width-b.right)*dock}px ${(height-b.bottom)*dock}px ${b.left*dock}px)`;
  details.style.setProperty('--shade',ramp(t,0,.52));
  c.panels.forEach(panel => {
    const start = panel.matches('.note-card') ? .60 : panel.matches('.info-card') ? .46 : .38;
    const reveal = ramp(t,start,start+.39);
    panel.style.opacity = reveal;
    panel.style.translate = '0 '+(1-reveal)*22+'px';
  });
  c.caption.style.opacity = ramp(t,.78,1);
  c.slot.parentElement.style.setProperty('--frame-alpha',c.caption.style.opacity);
  if (t===1 && c.direction>0) {
    c.direction = 0;
    c.frame.style.clipPath = '';
    details.classList.remove('flying');
    updateCamera(now,star);
  }
}
window.addEventListener('resize',() => {
  if (detailTransition?.direction) detailTransition.bounds = detailTransition.slot.getBoundingClientRect();
});

function renderDetails(work, entry, candidate, fly=false) {
  releaseCamera();
  if (!work) return;
  const stream = player(work.spotify || work.url);
  const listening = categories.Music.includes(work.type)
    ? link(stream?.url || 'https://open.spotify.com/search/' + encodeURIComponent(work.title + ' ' + work.creator), stream ? 'Open in Spotify' : 'Search on Spotify') : '';
  const reason = candidate?.relation;
  const tags = entry?.personalTags ?? work.tags ?? [];
  const appleUrl = safeUrl(work.appleMusic || work.apple || (/^https:\/\/music\.apple\.com\//.test(work.source || '') ? work.source : ''));
  details.innerHTML = `<div class="detail-spread">
    <div class="detail-left">
      ${entry && category(work.type)==='Themes' ? '<label class="edit-image">Edit Image<input id="theme-file" type="file" accept="image/*"></label>' : ''}
      ${cover(work,'large-cover')}
      ${entry && category(work.type)==='Themes' ? `<div id="theme-crop" class="theme-crop-panel" hidden><canvas id="theme-canvas" width="512" height="512" aria-label="Square image preview"></canvas><label>Zoom<input id="theme-zoom" type="range" min="1" max="3" step=".01" value="1"></label><label>Horizontal position<input id="theme-x" type="range" min="0" max="100" value="50"></label><label>Vertical position<input id="theme-y" type="range" min="0" max="100" value="50"></label><div class="row"><button type="button" id="theme-save" class="pill light">Save image</button><button type="button" id="theme-cancel" class="pill">Cancel</button></div></div><p id="theme-status" role="status"></p>` : ''}
      ${entry ? `<button id="view-universe" class="mini-universe" type="button" aria-label="View ${esc(work.title)} in My Universe"><span id="detail-universe" aria-hidden="true"></span><span>View in My Universe ↗</span></button>` : ''}
    </div>
    <div class="detail-right">
      <section class="detail-paper info-card">
        <button class="close" aria-label="${candidate?'Back to suggestions':'Close details'}">×</button>
        <div class="info-top"><p class="work-kicker">${candidate?'Suggestion · ':''}${esc(kindLabel(work.type))}</p>${entry ? '<div class="info-actions"><button id="delete-node" class="text-button">Delete</button><button id="explore-node" class="text-button">Explore</button></div>' : ''}</div>
        <h2 id="detail-title">${esc(work.title)}</h2>
        ${work.creator ? `<p class="info-creator">${esc(work.creator)}${work.year ? ' · '+esc(work.year) : ''}</p>` : work.year ? `<p class="info-creator">${esc(work.year)}</p>` : ''}
        ${reason ? `<section class="detail-section"><h3>Why this?</h3><p>${esc(reason.kind==='documented'?'Documented relationship':'Interpretive connection')} · ${esc(reason.description)}</p>${link(reason.source,'View evidence')}</section>` : ''}
        ${listening ? `<div class="listen-actions">${listening}${appleUrl ? link(appleUrl,'Apple Music') : ''}${stream?'<button class="pill" id="listen-embed">Load Spotify player</button>':''}</div><div id="listen-frame"></div>` : ''}
        <details class="more-info"><summary>Show more</summary>${workInfo(work)}</details>
        ${!entry ? '<div class="row candidate-actions"><button id="confirm-candidate" class="pill light">Add to My Universe</button><button id="pending-candidate" class="pill">Look later</button><button id="dismiss-candidate" class="pill">Not interested</button></div>' : ''}
      </section>
      ${entry ? `<section class="detail-paper note-card">
        <div class="note-heading"><h3>Personal note</h3><span id="note-status" role="status">Saved</span></div>
        <label class="sr-only" for="note">Personal notes</label><textarea id="note" rows="5" maxlength="10000" placeholder="Write your memory or note…">${esc(entry.note)}</textarea>
        <label>Where I found it<input id="encounter" maxlength="500" value="${esc(entry.encounter || '')}"></label>
        <label class="check"><input id="reflection" type="checkbox" ${entry.reflection===false?'':'checked'}> Use these notes to find themes</label>
        <div class="row record-actions"><button id="save-note" class="pill">Save notes</button><button id="favorite" aria-label="Favorite" aria-pressed="${entry.favorite}">${entry.favorite?'★':'☆'}</button><select id="experience" aria-label="Experience status"><option value="want">Want to experience</option><option value="experienced">Experienced</option></select></div>
        <section class="detail-section"><div class="keyword-heading"><h3>Keywords</h3><button id="edit-keywords" class="text-button" type="button">Edit</button></div><div id="keyword-list">${tags.map(tag => `<span class="keyword-chip">${esc(tag)}</span>`).join('') || '<span class="muted">No keywords yet.</span>'}</div><form id="keyword-form" hidden><label>Keywords, separated by commas<input id="keyword-input" maxlength="500" value="${esc(tags.join(', '))}"></label><button class="pill" type="submit">Save keywords</button></form></section>
        <section class="detail-section"><h3>Connections</h3><div id="connection-info"></div><button id="connect-node" class="pill">Make a connection</button><div id="connection-form"></div></section>
      </section>` : ''}
    </div></div>`;

  details.setAttribute('aria-labelledby','detail-title');
  if (!details.open) details.showModal();
  watchCover(details, work);
  details.scrollTop = 0;
  if (entry) mountCamera(fly);
  details.querySelector('.close').onclick = () => {
    if (candidate) restorePreview();
    else { preserveNote(); exitWork(); if (view==='archive') renderArchive(false, work.id); }
  };
  if (stream) $('#listen-embed').onclick = event => {
    const frame = document.createElement('iframe');
    frame.src = stream.embed;
    frame.title = work.title + ' on Spotify';
    frame.allow = 'encrypted-media';
    frame.height = '152';
    $('#listen-frame').append(frame);
    event.currentTarget.remove();
  };
  if (candidate) {
    $('#confirm-candidate').onclick = () => confirmCandidate(candidate);
    $('#pending-candidate').hidden = state.pending.some(item => item.id === candidate.id && item.parent === candidate.parent);
    $('#pending-candidate').onclick = () => saveCandidate(candidate,'pending');
    $('#dismiss-candidate').onclick = () => {
      state.pending = state.pending.filter(item => !(item.id===candidate.id && item.parent===candidate.parent));
      saveCandidate(candidate,'dismissed');
    };
    return;
  }
  if (category(work.type) === 'Themes') setupThemeCrop(work,entry);
  $('#view-universe').onclick = () => {
    preserveNote();
    if (detailTransition?.fly) return exitWork();
    setView('universe');
    const current = node(entry.id);
    if (current) {
      selected = current.id;
      target = {x:current.x,y:current.y,z:current.z};
      delayPlanetRotation();
    }
  };
  for (const field of [$('#note'),$('#encounter'),$('#reflection')]) {
    const persist = () => {
      preserveNote();
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        $('#note-status').textContent = 'Saved';
      } catch {
        $('#note-status').textContent = 'Could not save';
      }
    };
    field.addEventListener(field.type === 'checkbox' ? 'change' : 'input',persist);
  }
  $('#edit-keywords').onclick = () => { $('#keyword-form').hidden = !$('#keyword-form').hidden; };
  $('#keyword-form').onsubmit = event => {
    event.preventDefault();
    const previous = entry.personalTags;
    entry.personalTags = [...new Set($('#keyword-input').value.split(',').map(tag => tag.trim()).filter(Boolean))];
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      if (previous === undefined) delete entry.personalTags;
      else entry.personalTags = previous;
      toast('Could not save keywords.');
      return;
    }
    $('#keyword-list').innerHTML = entry.personalTags.map(tag => `<span class="keyword-chip">${esc(tag)}</span>`).join('') || '<span class="muted">No keywords yet.</span>';
    $('#keyword-form').hidden = true;
  };

  $('#save-note').onclick = event => { preserveNote(); save(); const button=event.currentTarget; button.textContent='Saved'; setTimeout(()=>{button.textContent='Save notes';},1700); };
  $('#experience').value = entry.status;
  $('#experience').onchange = event => { preserveNote(); entry.status = event.target.value; save(); };
  $('#favorite').onclick = event => {
    entry.favorite = !entry.favorite;
    event.currentTarget.textContent = entry.favorite ? '★' : '☆';
    event.currentTarget.setAttribute('aria-pressed', entry.favorite);
    save();
  };
  $('#explore-node').onclick = () => { if(view!=='universe'){preserveNote();setView('universe');} explore(entry.id); };
  $('#delete-node').onclick = () => removeNode(entry.id);
  $('#connect-node').onclick = () => renderConnectionForm(entry.id);
  renderConnections(entry.id);
}
function setupThemeCrop(work,entry) {
  const input = $('#theme-file'), crop = $('#theme-crop'), canvas = $('#theme-canvas');
  const zoom = $('#theme-zoom'), horizontal = $('#theme-x'), vertical = $('#theme-y');
  const status = $('#theme-status');
  let photo;
  function drawCrop() {
    if (!photo) return;
    const side = Math.min(photo.naturalWidth,photo.naturalHeight)/Number(zoom.value);
    const x = (photo.naturalWidth-side)*Number(horizontal.value)/100;
    const y = (photo.naturalHeight-side)*Number(vertical.value)/100;
    canvas.getContext('2d').drawImage(photo,x,y,side,side,0,0,512,512);
  }
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      photo = image;
      zoom.value = 1;
      horizontal.value = vertical.value = 50;
      crop.hidden = false;
      status.textContent = '';
      drawCrop();
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      status.textContent = 'This image could not be opened. Choose another photo.';
    };
    image.src = url;
  };
  for (const control of [zoom,horizontal,vertical]) control.oninput = drawCrop;
  $('#theme-cancel').onclick = () => { crop.hidden = true; input.value = ''; photo = null; };
  $('#theme-save').onclick = () => {
    if (!photo) return;
    preserveNote();
    const previous = entry.personalImage;
    entry.personalImage = canvas.toDataURL('image/jpeg',.8);
    try {
      localStorage.setItem(KEY,JSON.stringify(state));
    } catch {
      if (previous) entry.personalImage = previous;
      else delete entry.personalImage;
      status.textContent = 'Could not save the photo. Browser storage may be full.';
      return;
    }
    previewWorkId = null;
    pendingPreview = null;
    renderDetails(work,entry);
    $('#theme-status').textContent = 'Image saved.';
  };
}
function watchCover(root, work, finished) {
  const image = root.querySelector('.work-cover img');
  const panel = image.parentElement;
  let fallback = artworkFor(work).fallback;
  let timer;
  function reveal() {
    clearTimeout(timer);
    panel.classList.add('cover-ready');
    finished?.();
  }
  function recoverCover() {
    clearTimeout(timer);
    if (fallback) {
      image.src = fallback;
      fallback = null;
      return;
    }
    image.onerror = () => finished?.();
    panel.classList.add('cover-fill');
    if (image.alt) image.alt = 'Original illustration for ' + work.title;
    image.src = illustrate(work);
  }
  image.addEventListener('load',reveal,{once:true});
  image.onerror = recoverCover;
  if (!image.complete) {
    if (image.loading === 'eager' && safeUrl(image.getAttribute('src'))) timer = setTimeout(recoverCover,5000);
    return;
  }
  if (image.naturalWidth) reveal();
  else recoverCover();
}
function renderConnections(id) {
  const box = $('#connection-info');
  box.replaceChildren();
  for (const edge of state.links.filter(edge => edge.includes(id))) {
    const other = edge.find(key => key !== id);
    const work = art(other);
    if (!work || !has(other)) continue;
    const record = [...state.branches].reverse().find(rel => (rel.parent===id && rel.id===other)||(rel.parent===other && rel.id===id));
    const item = document.createElement('div');
    item.className = 'connection-row';
    item.innerHTML = `<button class="text-button open-connection">${esc(work.title)}</button><small>${esc(record?.kind === 'personal' ? 'Personal connection' : record?.kind === 'documented' ? 'Documented' : 'Interpretive')}${record?.description ? ' · '+esc([record.label,record.description].filter(Boolean).join(' — ')) : ''} ${link(record?.source,'Source')}</small><button class="text-button unlink">Remove link</button>`;
    item.querySelector('.open-connection').onclick = () => { preserveNote(); save(); show(other); };
    item.querySelector('.unlink').onclick = () => {
      state.links = state.links.filter(linked => linked !== edge);
      state.branches = state.branches.filter(rel => !([id,other].includes(rel.id) && [id,other].includes(rel.parent)));
      save();
      renderConnections(id);
    };
    box.append(item);
  }
}
function renderConnectionForm(id) {
  const box = $('#connection-form');
  const candidates = state.nodes.filter(entry => entry.id !== id && art(entry.id));
  if (!candidates.length) { box.textContent = 'Add another star to make a connection.'; return; }
  box.innerHTML = `<form class="inline-form"><label>Connect to<select name="to">${candidates.map(entry => `<option value="${esc(entry.id)}">${esc(art(entry.id).title)}</option>`).join('')}</select></label>
    <label>What connects these two?<input name="reason" required maxlength="300"></label><button class="pill light">Save connection</button></form>`;
  box.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const description = fields.get('reason').trim();
    if (!description) return;
    rememberLink(id, fields.get('to'), {kind:'personal',label:'Personal connection',description});
    preserveNote(); save();
    box.replaceChildren(); renderConnections(id);
  };
}
const typeOptions = '<option value="">All categories</option>' + Object.entries(categories).map(([label,types]) =>
  '<optgroup label="' + esc(label) + '">' + types.filter(type => type !== 'Connection').map(type =>
    '<option value="' + type + '">' + esc(kindLabel(type)) + '</option>').join('') + '</optgroup>').join('');
$('#work-kind').innerHTML = typeOptions;
$('#filter').innerHTML = '<option value="">All categories</option>' + Object.keys(categories).map(label => '<option>'+esc(label)+'</option>').join('') + '<option value="demo-songs">Demo songs</option><option value="favorite">Favorites</option><option value="want">Want to experience</option><option value="experienced">Experienced</option>';
const normalize = text => String(text || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const archiveViewport = $('#archive-viewport');
const archiveViewer = $('#archive-viewer');
const archiveList = $('#archive-list');
const archiveMeta = work => [work.creator,work.year,kindLabel(work.type)].filter(Boolean).join(' · ');
let archiveEntries = [];
let viewedArtwork = 0;
let archiveScrollTop = 0;
let archiveScrollTime = 0;
let archiveScrollTimer;
function settleArchiveCovers() {
  clearTimeout(archiveScrollTimer);
  archiveScrollTop = archiveViewport.scrollTop;
  archiveViewport.classList.remove('is-scrolling');
  archiveViewport.style.removeProperty('--archive-scroll-scale');
}
archiveViewport.addEventListener('scroll', () => {
  if (reducedMotion.matches) return;
  const {scrollTop} = archiveViewport;
  const distance = Math.abs(scrollTop - archiveScrollTop);
  if (!distance) return;
  const now = performance.now();
  const elapsed = Math.max(16, Math.min(64, now - archiveScrollTime));
  const scale = 1 - Math.min(.15, .025 + .05 * distance / elapsed);
  archiveScrollTop = scrollTop;
  archiveScrollTime = now;
  archiveViewport.classList.add('is-scrolling');
  archiveViewport.style.setProperty('--archive-scroll-scale', scale.toFixed(3));
  clearTimeout(archiveScrollTimer);
  archiveScrollTimer = setTimeout(settleArchiveCovers, 110);
}, {passive:true});
function renderArchive(resetPosition = false, focusedId) {
  const query = normalize($('#search').value);
  const filter = $('#filter').value;
  const {scrollTop} = archiveViewport;
  archiveEntries = state.nodes.filter(entry => {
    const work = art(entry.id);
    if (!work) return false;
    const match = normalize([work.title,work.creator,...(work.aliases||[]),entry.note,entry.encounter].join(' ')).includes(query);
    return match && (!filter || filter === 'demo-songs' && demoSongIds.has(entry.id) || filter === category(work.type) || filter === entry.status || (filter==='favorite' && entry.favorite));
  });
  const count = archiveEntries.length;
  archiveList.style.setProperty('--wall-columns', Math.max(1,Math.min(count,4)));
  archiveList.style.setProperty('--wall-columns-small', Math.max(1,Math.min(count,2)));
  archiveList.classList.toggle('empty-archive', !count);
  archiveList.replaceChildren();
  let focusedTile;
  for (const [index,entry] of archiveEntries.entries()) {
    const work = art(entry.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'archive-tile';
    button.innerHTML = cover(work,'',index < 12 ? 'eager' : 'lazy') + `<span class="archive-caption"><strong>${esc(work.title)}</strong><small>${esc(archiveMeta(work))}</small></span>`;
    watchCover(button, work);
    button.onclick = () => openArchiveViewer(index);
    if (entry.id === focusedId) focusedTile = button;
    archiveList.append(button);
  }
  if (!count) {
    const message = document.createElement('p');
    message.className = 'archive-empty';
    message.textContent = state.nodes.length ? 'No matching stars.' : 'Your archive is empty.';
    archiveList.append(message);
  }
  $('#archive-status').textContent = `${count} ${count === 1 ? 'artwork' : 'artworks'}`;
  $('#archive-hint').hidden = archiveViewport.scrollHeight - archiveViewport.clientHeight <= 1;
  archiveViewport.scrollTop = resetPosition ? 0 : scrollTop;
  settleArchiveCovers();
  if (focusedId) (focusedTile || $('#search')).focus({preventScroll:true});
}
$('#search').oninput = () => renderArchive(true);
$('#filter').onchange = () => renderArchive(true);

function openArchiveViewer(index) {
  const work = art(archiveEntries[index].id);
  viewedArtwork = index;
  const frame = $('#archive-viewer-image');
  frame.innerHTML = cover(work, 'gallery-cover');
  watchCover(frame, work);
  $('#archive-viewer-title').textContent = work.title;
  $('#archive-viewer-meta').textContent = archiveMeta(work);
  $('#archive-viewer-count').textContent = `${index + 1} / ${archiveEntries.length}`;
  $('#archive-prev').disabled = $('#archive-next').disabled = archiveEntries.length < 2;
  if (!archiveViewer.open) archiveViewer.showModal();
}
function stepArtwork(direction) {
  const count = archiveEntries.length;
  if (count > 1) openArchiveViewer((viewedArtwork + direction + count) % count);
}
$('#archive-prev').onclick = () => stepArtwork(-1);
$('#archive-next').onclick = () => stepArtwork(1);
$('#archive-viewer-close').onclick = () => archiveViewer.close();
$('#archive-view-record').onclick = () => {
  archiveViewer.close();
  show(archiveEntries[viewedArtwork].id);
};
archiveViewer.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepArtwork(event.key === 'ArrowLeft' ? -1 : 1);
});
archiveViewer.addEventListener('click', event => {
  if (event.target === archiveViewer) {
    const bounds = archiveViewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) archiveViewer.close();
  }
});

let archivePan;
archiveViewport.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || archiveViewport.scrollHeight <= archiveViewport.clientHeight) return;
  archivePan = {
    id:event.pointerId, x:event.clientX, y:event.clientY, top:archiveViewport.scrollTop, moved:false
  };
});
archiveViewport.addEventListener('pointermove', event => {
  if (!archivePan || event.pointerId !== archivePan.id) return;
  const dy = event.clientY - archivePan.y;
  if (!archivePan.moved && Math.hypot(event.clientX-archivePan.x,dy) < 7) return;
  if (!archivePan.moved) {
    archiveViewport.setPointerCapture(event.pointerId);
    archiveViewport.classList.add('is-panning');
    archivePan.moved = true;
  }
  archiveViewport.scrollTop = archivePan.top - dy;
});
function stopArchivePan(event) {
  if (!archivePan || event.pointerId !== archivePan.id) return;
  archivePan = null;
  archiveViewport.classList.remove('is-panning');
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) archiveViewport.addEventListener(type,stopArchivePan);
archiveViewport.addEventListener('pointerleave', event => {
  if (!archivePan?.moved) stopArchivePan(event);
});

const addDialog = $('#add-dialog');
const addForm = $('#add-form');
let searchRequest;
function openAdd() {
  $('#search-form').reset();
  resetAddResults();
  addDialog.showModal();
}
function resetAddResults() {
  searchRequest?.abort();
  addCandidate = null;
  addForm.reset();
  addForm.classList.add('hidden');
  $('#search-results').replaceChildren();
}
$('#add-open').onclick = openAdd;
$('#first-star').onclick = openAdd;
$('#add-dialog .close').onclick = () => addDialog.close();
addDialog.addEventListener('close', () => {
  searchRequest?.abort();
  delayPlanetRotation();
});
$('#work-query').oninput = resetAddResults;
$('#work-kind').onchange = resetAddResults;
$('#catalog-creator').oninput = resetAddResults;
function chooseAdd(work) {
  addCandidate = work;
  addForm.classList.remove('hidden');
  $('#manual-fields').classList.toggle('hidden', Boolean(work));
  addForm.elements.title.required = !work;
  if (!work) addForm.elements.title.value = safeUrl($('#work-query').value) ? '' : $('#work-query').value.trim();
  if (!work) addForm.elements.creator.value = $('#catalog-creator').value.trim();
  if (!work) addForm.elements.url.value = safeUrl($('#work-query').value);
  $('#add-preview').innerHTML = work
    ? `<div class="add-match">${cover(work)}<div><p class="work-kicker">${esc(kindLabel(work.type))}</p><h3>${esc(work.title)}</h3>${workInfo(work)}</div></div>`
    : '<h3>New record</h3>';
  if (work) watchCover(addForm, work);
  (work ? addForm.elements.encounter : addForm.elements.title).focus();
}
$('#manual').onclick = () => chooseAdd(null);
function resultButtons(works, container) {
  for (const work of works) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-result';
    button.innerHTML = `<strong>${esc(work.title)}</strong><small>${esc([kindLabel(work.type),work.creator,work.year,work.edition].filter(Boolean).join(' · '))}</small>`;
    button.onclick = () => chooseAdd(work);
    container.append(button);
  }
}
$('#search-form').onsubmit = event => {
  event.preventDefault();
  resetAddResults();
  const text = $('#work-query').value.trim();
  const kind = $('#work-kind').value;
  const creator = $('#catalog-creator').value.trim();
  const query = normalize(text);
  if (!query) return;
  const matches = catalog.filter(work => (!creator || normalize(work.creator).includes(normalize(creator))) && (!kind || work.type===kind || kind==='Theme' && category(work.type)==='Themes') &&
    (safeUrl(text) && (work.source===safeUrl(text) || work.spotify===safeUrl(text) || work.url===safeUrl(text)) ||
    !safeUrl(text) && normalize([work.title,work.creator,...(work.aliases||[])].join(' ')).includes(query)));
  const results = $('#search-results');
  resultButtons(matches.slice(0,8), results);
  if (!matches.length) results.textContent = 'No match in the local catalog.';
  if (['Song','Album'].includes(kind) && !safeUrl(text)) {
    const online = document.createElement('button');
    online.className = 'pill';
    online.textContent = 'Search MusicBrainz';
    online.onclick = () => searchMusicBrainz(text,kind,creator,online);
    results.append(online);
  }
};
async function searchMusicBrainz(query, kind, creator, button) {
  searchRequest?.abort();
  const request = new AbortController();
  searchRequest = request;
  button.disabled = true;
  const type = kind === 'Song' ? 'recording' : 'release-group';
  const status = document.createElement('p');
  status.textContent = 'Searching MusicBrainz…';
  if (button.nextElementSibling?.classList.contains('music-search-status')) button.nextElementSibling.remove();
  status.className = 'music-search-status';
  button.after(status);
  const timer = setTimeout(() => request.abort('timeout'), 9000);
  try {
    const quoted = value => '"' + value.replace(/["\\]/g, character => '\\' + character) + '"';
    const titleField = kind === 'Song' ? 'recording' : 'releasegroup';
    const terms = titleField + ':' + quoted(query) + (creator ? ' AND artist:' + quoted(creator) : '');
    const params = new URLSearchParams({query:terms, fmt:'json', limit:'6'});
    const response = await fetch('https://musicbrainz.org/ws/2/' + type + '/?' + params,{signal:request.signal});
    if (!response.ok) throw Error('Catalog unavailable');
    const payload = await response.json();
    const works = (payload[type+'s'] || []).map(result => ({
      id:'mb:' + result.id, title:result.title, type:kind, tags:[],
      creator:(result['artist-credit'] || []).map(credit => credit.name + (credit.joinphrase || '')).join(''),
      year:(result['first-release-date'] || '').slice(0,4),
      edition:result.disambiguation || result.releases?.[0]?.title || '',
      source:'https://musicbrainz.org/' + type + '/' + result.id
    }));
    status.textContent = works.length ? 'MusicBrainz results' : 'No MusicBrainz matches.';
    resultButtons(works,$('#search-results'));
  } catch {
    if (button.isConnected) {
      const fallback = new URL('https://musicbrainz.org/search');
      fallback.search = new URLSearchParams({query:[query,creator].filter(Boolean).join(' '),type,method:'indexed'});
      status.innerHTML = 'MusicBrainz is unavailable. ' + link(fallback.href, 'Search on MusicBrainz') + ' or enter the work manually.';
      button.disabled = false;
    }
  } finally {
    clearTimeout(timer);
    if (button.disabled) button.remove();
  }
}
addForm.onsubmit = event => {
  event.preventDefault();
  const fields = new FormData(addForm);
  const title = fields.get('title').trim();
  const type = $('#work-kind').value || 'Song';
  if (!addCandidate && !title) return addForm.elements.title.focus();
  if (!addCandidate && !$('#work-kind').value) {
    toast('Choose a category for this star');
    return $('#work-kind').focus();
  }
  const picked = addCandidate || {id:'custom:'+crypto.randomUUID(),title,type,creator:fields.get('creator').trim(),year:fields.get('year').trim(),tags:[],image:safeUrl(fields.get('image')),url:safeUrl(fields.get('url'))};
  if (has(picked.id)) {
    addDialog.close();
    setView('universe');
    return show(picked.id);
  }
  if (!art(picked.id)) { state.custom.push(picked); catalog.push(picked); }
  const entry = add(picked.id);
  entry.note = fields.get('note');
  entry.encounter = fields.get('encounter');
  entry.reflection = fields.has('reflection');
  entry.status = fields.has('experienced') ? 'experienced' : 'want';
  save();
  addDialog.close();
  setView('universe');
  show(picked.id);
};

const themePatterns = [
  ['Beijing', /\bbeijing\b|北京/i], ['Hong Kong', /hong kong|香港/i],
  ['The 1990s', /\b199\d\b|\b90s\b|90年代|九十年代/i], ['After dark', /\b(night|midnight|evening)\b|深夜|夜晚/i],
  ['On the road', /\b(driving|road trip|drive)\b|开车|開車|公路/i],
  ['Rain', /\b(rain|rainy)\b|雨/i], ['Dream pop', /dream pop|梦幻流行|夢幻流行/i],
  ['Solitude', /\b(alone|solitude|lonely)\b|孤独|孤獨|独处/i]
];
function findThreads() {
  const drafts = [];
  for (const [theme, pattern] of themePatterns) {
    const evidence = state.nodes.flatMap(entry => {
      const work = art(entry.id);
      if (!work || work.themeKey) return [];
      const facts = [work.title,work.year,work.description,...(work.tags || [])];
      const personal = entry.reflection === false ? [] : [entry.note,entry.encounter];
      const matches = [];
      if (facts.some(value => pattern.test(String(value || '')))) matches.push('Work information');
      if (personal.some(value => pattern.test(String(value || '')))) matches.push('Your record');
      return matches.length ? [{id:entry.id, basis:matches.join(' + ')}] : [];
    });
    if (evidence.length >= 2 && !state.nodes.some(entry => art(entry.id)?.themeKey === theme)) drafts.push({theme,evidence});
  }
  return drafts.sort((a,b) => b.evidence.length-a.evidence.length);
}
function renderCollections() {
  const list = $('#collection-list');
  list.replaceChildren();
  $('#collection-draft').replaceChildren();
  const collections = state.nodes.filter(entry => art(entry.id)?.themeKey);
  for (const entry of collections) {
    const button = document.createElement('button');
    button.className = 'catalog-result';
    button.textContent = art(entry.id).title;
    button.onclick = () => show(entry.id);
    list.append(button);
  }
  if (!collections.length) list.textContent = 'No saved collections yet.';
}
function renderDraft(index) {
  const draft = curationDrafts[index];
  const box = $('#collection-draft');
  if (!draft) { box.textContent = 'No shared thread yet. A theme needs evidence across at least two saved stars.'; return; }
  box.innerHTML = `<form class="collection-editor">
    <label>Collection title<input name="title" value="${esc(draft.theme)}" required maxlength="160"></label>
    <p>These records share a reference to ${esc(draft.theme)}.</p>
    <div>${draft.evidence.map(item => `<label class="check"><input name="member" type="checkbox" value="${esc(item.id)}" checked> ${esc(art(item.id).title)}<small>${esc(item.basis)}</small></label>`).join('')}</div>
    <div class="row"><button class="pill light">Save collection</button>${curationDrafts.length>1?'<button type="button" class="pill" id="next-draft">Another thread</button>':''}<button type="button" class="pill" id="close-draft">Close</button></div>
    <p role="status" id="draft-status"></p>
  </form>`;
  $('#close-draft').onclick = () => box.replaceChildren();
  if ($('#next-draft')) $('#next-draft').onclick = () => renderDraft((index+1)%curationDrafts.length);
  box.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const members = fields.getAll('member').filter(has);
    const title = fields.get('title').trim();
    if (members.length < 2 || !title) {
      $('#draft-status').textContent = 'Give this collection a title and choose at least two works.';
      return;
    }
    const work = {id:'collection:'+crypto.randomUUID(),title,type:'Theme',creator:'',tags:[],themeKey:draft.theme,description:'A collection you confirmed from a shared reference to ' + draft.theme + '.'};
    state.custom.push(work); catalog.push(work); add(work.id);
    for (const id of members) rememberLink(work.id,id,{
      kind:'interpretive', label:'Collection member', description:'Shared reference to ' + draft.theme + ' · ' + draft.evidence.find(item => item.id===id).basis
    });
    save(); renderCollections(); show(work.id);
  };
}
function renderPending() {
  const box = $('#collection-draft');
  box.replaceChildren();
  for (const item of state.pending.filter(item => art(item.id) && !has(item.id) && has(item.parent))) {
    const button = document.createElement('button');
    button.className = 'catalog-result';
    button.textContent = art(item.id).title + ' · From ' + art(item.parent).title;
    button.onclick = () => openCandidate(item);
    box.append(button);
  }
  if (!box.children.length) box.textContent = 'Nothing saved for later.';
}
$('#make-collection').onclick = () => { curationDrafts = findThreads(); renderDraft(0); };
$('#show-pending').onclick = renderPending;
function migrateRelationStars() {
  const isRelation = id => art(id)?.type === 'Connection' || id.startsWith('branch:');
  const retired = state.nodes.filter(entry => isRelation(entry.id));
  if (!retired.length) return;
  const links = [...state.links];
  const branches = [...state.branches];
  for (const entry of retired) {
    const descriptor = branches.find(relation => relation.id === entry.id);
    const neighbors = links.filter(edge => edge.includes(entry.id))
      .map(edge => edge.find(id => id !== entry.id))
      .filter(id => has(id) && !isRelation(id));
    const parent = descriptor?.parent || neighbors[0];
    if (!parent || !has(parent) || isRelation(parent)) continue;
    const title = descriptor?.label || art(entry.id).title;
    const known = related(parent).filter(item => item.relation.label === title && has(item.id) && !isRelation(item.id));
    const targets = neighbors.filter(id => id !== parent);
    for (const id of new Set([...targets, ...known.map(item => item.id)])) {
      const relation = known.find(item => item.id === id)?.relation;
      rememberLink(parent,id,{
        label:title, kind:relation?.kind || 'interpretive',
        description:relation?.description || descriptor?.description || 'Recovered from your earlier universe.',
        source:relation?.source || descriptor?.source || ''
      });
    }
    if (entry.note) {
      const record = node(parent);
      const note = title + ' (earlier connection note)\n' + entry.note;
      record.note = [record.note,note].filter(Boolean).join('\n\n');
    }
  }
  state.retiredRelations = [...(state.retiredRelations || []), ...retired.map(entry => ({
    ...entry, work:art(entry.id), relationship:branches.find(relation => relation.id === entry.id)
  }))];
  state.nodes = state.nodes.filter(entry => !isRelation(entry.id));
  state.links = state.links.filter(edge => edge.every(id => !isRelation(id)));
  state.branches = state.branches.filter(relation => !isRelation(relation.id) && !isRelation(relation.parent));
  state.pending = state.pending.filter(entry => !isRelation(entry.id) && !isRelation(entry.parent));
  state.custom = state.custom.filter(work => !isRelation(work.id));
  catalog = catalog.filter(work => !isRelation(work.id));
}
function installDemo() {
  migrateRelationStars();
  initializePlanetPositions();
  if (!state.demoInstalled) {
    const existing = new Set(state.nodes.map(entry => entry.id));
    for (const record of D.demoStars) {
      const [id,,,,note] = record;
      const entry = add(id);
      if (!existing.has(id)) entry.status = 'experienced';
      if (note && !entry.note.includes(note)) entry.note = [entry.note,note].filter(Boolean).join('\n\n');
    }
    for (const {from,to,...relation} of D.demoLinks) {
      if (!state.branches.some(edge => (edge.parent === from && edge.id === to) || (edge.id === from && edge.parent === to))) {
        rememberLink(from,to,relation);
      }
    }
    state.demoInstalled = true;
  }
  save();
}
installDemo();
counts();
document.body.dataset.view = view;
/* Curated contextual matching, with history, liked tags and saved-universe signals. */
let queue=[], currentContext=[], showingSaved=false;
const aliases={rain:['rain','rainy','raining','雨'],night:['night','evening','dark','夜'],calm:['calm','quiet','slow','relax','peaceful','安静'],nostalgic:['nostalgic','nostalgia','memory','remember','怀旧'],lonely:['lonely','alone','sad','孤独'],walking:['walk','walking','wandering','走'],city:['city','urban','城市'],happy:['happy','joy','sunny','开心'],energetic:['energy','energetic','run','running','workout'],dreamy:['dream','dreamy','float','梦'],focus:['focus','study','work','专注'],reading:['read','reading','book'],instrumental:['instrumental','piano','无歌词'],romantic:['romantic','love','爱'],cinematic:['cinematic','film','movie']};

function recommend(){showingSaved=false;const text=$('#context').value.toLowerCase();currentContext=Object.keys(aliases).filter(k=>aliases[k].some(v=>text.includes(v)));const likedTags=state.likes.flatMap(id=>art(id)?.tags||[]),universeTags=state.nodes.flatMap(n=>art(n.id)?.tags||[]);const recent=state.history.slice(-12).map(h=>h.id);queue=catalog.filter(a=>a.type==='Song').map(a=>{const matches=a.tags.filter(t=>currentContext.includes(t));const affinity=a.tags.filter(t=>likedTags.includes(t)).length*.6+a.tags.filter(t=>universeTags.includes(t)).length*.12;return{a,matches,score:matches.length*3+affinity+(state.preferences.discovery&&!has(a.id)?2:0)-(recent.includes(a.id)?4:0)+Math.random()*.5};}).sort((a,b)=>b.score-a.score);renderTracks();}
function renderTracks(){const box=$('#tracks');box.replaceChildren();queue.slice(0,showingSaved?queue.length:1).forEach(({a,matches},i)=>{const div=document.createElement('article');div.className='track';div.innerHTML=`<h3>${esc(a.title)}</h3><p>${esc(a.creator)}</p><div class="row"><a href="https://open.spotify.com/search/${encodeURIComponent(a.creator+' '+a.title)}" target="_blank" rel="noopener noreferrer">Spotify ↗</a></div>`;const actions=div.querySelector('.row');[['like',state.likes.includes(a.id)?'♥ Liked':'♡ Like'],['skip','Skip'],['save',state.savedSongs.includes(a.id)?'Saved':'Save song'],['add',has(a.id)?'In your universe':'＋ Add to universe']].forEach(([action,label])=>{const b=document.createElement('button');b.className='pill';b.textContent=label;b.onclick=()=>{if(action==='like'){state.likes=state.likes.includes(a.id)?state.likes.filter(id=>id!==a.id):[...state.likes,a.id];}if(action==='skip'){state.history.push({id:a.id,action:'skip',at:Date.now()});queue=queue.filter(q=>q.a.id!==a.id);}if(action==='save'&&!state.savedSongs.includes(a.id)){state.savedSongs.push(a.id);toast('Saved for another moment.');}if(action==='add'){add(a.id);toast('Song added to your universe.');}save();renderTracks();};actions.append(b);});box.append(div);});}
$('#saved-tracks').onclick=()=>{showingSaved=true;queue=state.savedSongs.map(id=>({a:art(id),matches:[]})).filter(q=>q.a);renderTracks();if(!queue.length)$('#tracks').textContent='No saved songs yet. Find a soundtrack and save something for later.';};
$('#dj-form').onsubmit=e=>{e.preventDefault();recommend();queue.slice(0,1).forEach(q=>state.history.push({id:q.a.id,action:'recommended',at:Date.now()}));state.history=state.history.slice(-150);save();};document.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>{$('#context').value=b.dataset.mood;$('#dj-form').requestSubmit();});
$('#mix-button').onclick=()=>$('#dj-form').requestSubmit();
$('#crossfader').value=state.preferences.discovery?65:25;$('#crossfader').oninput=e=>{state.preferences.discovery=Number(e.target.value)>50;save();};
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;let recognition=null;
$('#voice').onclick=()=>{if(!Speech){$('#voice-status').textContent='Voice input isn’t supported in this browser. Type your moment above.';return;}if(recognition){recognition.stop();return;}recognition=new Speech();recognition.lang=navigator.language||'en-US';recognition.interimResults=true;recognition.onresult=e=>{$('#context').value=Array.from(e.results).map(r=>r[0].transcript).join(' ');};recognition.onstart=()=>{$('#voice').textContent='●';$('#voice-status').textContent='Listening. Speak about your moment.';};recognition.onerror=e=>{$('#voice-status').textContent='Voice input unavailable ('+e.error+'). You can still type your moment.';};recognition.onend=()=>{recognition=null;$('#voice').textContent='◉';};try{recognition.start();}catch{recognition=null;$('#voice-status').textContent='Voice could not start. Please use text input.';}};
/* Native Canvas 3D: world coordinates → yaw/pitch → perspective; far-to-near rendering. */
const canvas=$('#universe'),ctx=canvas.getContext('2d');let width=0,height=0,projected=[],hover=null,clock=0,last=0;
const starFontFamily = getComputedStyle(canvas).fontFamily;
const starControls = [...document.querySelectorAll('header,#category-legend,#universe-meta,#orbit-controls,#explore-options,#universe-preview')];
let controlBounds = [];
let measureControls = true;
const controlObserver = new ResizeObserver(() => { measureControls = true; });
for (const control of starControls) controlObserver.observe(control);
window.addEventListener('resize', () => { measureControls = true; });
const coverPreview = $('#universe-preview');
let previewWorkId = null;
let pendingPreview = null;
coverPreview.onclick = () => { if (node(previewWorkId)) show(previewWorkId); };
let labelSlots = new Map();
const labelOffsets = [[0,1],[0,-1],[.38,1],[-.38,1],[.38,-1],[-.38,-1],[1,0],[-1,0],[.78,.68],[-.78,.68],[.78,-.68],[-.78,-.68]];
const starParticles = Array.from({length:214},(_,index) => {
  const variation = ((index+1)*.754877666) % 1;
  return {
    angle:index*goldenAngle,
    radius:index%3 ? .48+.46*variation : .12+.72*Math.sqrt(variation),
    phase:index*1.31,
    size:.52+.76*variation,
    facet:index%7===0
  };
});
const interiorCount = 180;
const planetInterior = Array.from({length:interiorCount},(_,index) => ({
  ...sphericalPoint(index*goldenAngle, 1-2*((index*.754877666)%1), planetRadius*.89*Math.cbrt((index+.5)/interiorCount)),
  size:.64
}));
const planetPointer = {x:0,y:0,toX:0,toY:0,present:false,amount:0};

function pointerInfluence(x,y,radius) {
  if (planetPointer.amount < .005) return 0;
  const proximity = Math.max(0,1-Math.hypot(x-planetPointer.x,y-planetPointer.y)/radius);
  return planetPointer.amount*proximity*proximity*(3-2*proximity);
}

function updatePlanetPointer(dt) {
  const follow = reducedMotion.matches ? 1 : 1-Math.exp(-dt/70);
  const engaged = planetPointer.present && !drag && !details.open && !addDialog.open;
  planetPointer.x += (planetPointer.toX-planetPointer.x)*follow;
  planetPointer.y += (planetPointer.toY-planetPointer.y)*follow;
  planetPointer.amount += ((engaged?1:0)-planetPointer.amount)*follow;
}

function projection() {
  const yaw = camera.ry + planetAngle;
  const sinYaw = Math.sin(yaw), cosYaw = Math.cos(yaw);
  const sinPitch = Math.sin(camera.rx), cosPitch = Math.cos(camera.rx);
  const sinRoll = Math.sin(-.12), cosRoll = Math.cos(-.12);
  const centerY = height*.52;
  const availableHeight = Math.max(110,height - (width < 750 ? 280 : 202));
  const fit = Math.min(width*.87,availableHeight)/(planetRadius*2.12);
  const distance = 880;
  return point => {
    const x = point.x-focus.x, y = point.y-focus.y, z = point.z-focus.z;
    const turnedX = x*cosYaw + z*sinYaw;
    const turnedZ = z*cosYaw - x*sinYaw;
    const turnedY = y*cosPitch - turnedZ*sinPitch;
    const depth = y*sinPitch + turnedZ*cosPitch;
    const scale = distance/Math.max(160,distance+depth)*camera.zoom*fit;
    const nearness = Math.max(0,Math.min(1,(1-depth/planetRadius)*.5));
    return {
      x:width*.5+(turnedX*cosRoll-turnedY*sinRoll)*scale,
      y:centerY+(turnedX*sinRoll+turnedY*cosRoll)*scale,
      z:depth,scale,nearness
    };
  };
}

function drawPlanetAtmosphere(project) {
  ctx.save();
  ctx.fillStyle = '#b0e8dc';
  for (const grain of planetInterior) {
    const p = project(grain);
    if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
    const size = Math.max(.42,Math.min(1.3,grain.size*p.scale));
    ctx.globalAlpha = .10+.19*p.nearness;
    ctx.fillRect(p.x-size/2,p.y-size/2,size,size);
  }
  ctx.restore();
}

function edge(a,b,faint,project) {
  const energy = Math.min(a.energy,b.energy);
  const gradient = ctx.createLinearGradient(a.x,a.y,b.x,b.y);
  const bend = project({x:(a.n.x+b.n.x)*.43,y:(a.n.y+b.n.y)*.43,z:(a.n.z+b.n.z)*.43});
  const dx = b.x-a.x, dy = b.y-a.y;
  const length = Math.max(1,Math.hypot(dx,dy));
  const along = Math.max(0,Math.min(1,((planetPointer.x-a.x)*dx+(planetPointer.y-a.y)*dy)/(length*length)));
  const mid = 1-along;
  const lineX = mid*mid*a.x + 2*mid*along*bend.x + along*along*b.x;
  const lineY = mid*mid*a.y + 2*mid*along*bend.y + along*along*b.y;
  const response = pointerInfluence(lineX,lineY,132);
  const attached = hover && (a.n.id===hover || b.n.id===hover) ? .16 : 0;
  const emphasis = a.dimmed && b.dimmed ? .16 : a.dimmed || b.dimmed ? .39 : 1;
  const alpha = ((faint ? .29 : .16+energy*.20) + response*.38 + attached)*emphasis;
  const side = ((planetPointer.x-lineX)*(-dy)+(planetPointer.y-lineY)*dx)/length;
  const offset = reducedMotion.matches ? 0 : -response*Math.min(36,length*.4)*Math.tanh(side/22);
  gradient.addColorStop(0,`rgba(${a.rgb},${alpha*(.36+.64*a.nearness)})`);
  gradient.addColorStop(.5,`rgba(176,227,220,${alpha*(.36+response*.38)})`);
  gradient.addColorStop(1,`rgba(${b.rgb},${alpha*(.36+.64*b.nearness)})`);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = (faint ? .65 : .72+energy*.36)+response*.68;
  ctx.setLineDash(faint ? [2,6] : []);
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);
  ctx.quadraticCurveTo(bend.x-dy/length*offset,bend.y+dx/length*offset,b.x,b.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function glow(x,y,radius,rgb,alpha) {
  const field = ctx.createRadialGradient(x,y,0,x,y,radius);
  field.addColorStop(0,`rgba(${rgb},${alpha})`);
  field.addColorStop(.28,`rgba(${rgb},${alpha*.5})`);
  field.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle = field;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function drawStar(p) {
  const {n,energy,rgb,appear,perspective,spread} = p;
  if (p.x < -90 || p.x > width+90 || p.y < -90 || p.y > height+90) return;
  const highlighted = n.id === hover || n.id === selected;
  const rest = .35;
  const pulse = n.id === selected && detailTransition ? Math.sin(Math.PI*detailTransition.progress) : 0;
  const flare = .12+energy*.64+(highlighted ? .24 : 0)+pulse*.36;
  const bloom = .06+energy*.30+(highlighted ? .07 : 0);
  const speed = (1-rest)*(.19+energy*.27);
  const light = .14+.86*p.nearness**1.62;
  const depthOpacity = n.faint ? Math.max(.5,light)*.74 : Math.max(highlighted ? .48 : 0,light);
  const emphasis = p.dimmed ? .23 : planetCategory ? 1.30 : 1;
  const opacity = Math.min(1,depthOpacity*emphasis)*(.35+.65*appear);
  const count = n.faint ? 49 : Math.round(48+energy*166);
  const rotation = clock*speed + n.x*.022;
  const tilt = -.32+Math.sin(n.z*.018)*.43;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.rotate(tilt);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = opacity;
  glow(0,0,spread*1.5,rgb,bloom);

  const particleColor = `rgb(${rgb})`;
  ctx.fillStyle = particleColor;
  for (let index = 0; index < count; index++) {
    const grain = starParticles[index];
    const angle = grain.angle + rotation*(.64+.56*grain.radius);
    const shimmer = .73+.27*Math.sin(grain.phase+clock*(.5+speed));
    const ribbon = .6+.29*Math.sin(grain.phase);
    const radius = spread*grain.radius*(1+.12*Math.sin(angle*2+grain.phase));
    const x = Math.cos(angle)*radius;
    const y = Math.sin(angle)*radius*ribbon;
    const size = Math.max(.50,Math.min(2.35,grain.size*perspective*(.92+energy*.53)));
    ctx.globalAlpha = opacity*shimmer*(.63+energy*.37);
    ctx.fillRect(x-size/2,y-size/2,size,size);
    if (grain.facet) {
      // Tiny separated cool and warm reflections keep the brightest grains translucent.
      ctx.globalAlpha = opacity*shimmer*flare;
      ctx.fillStyle = p.dimmed ? '#8f9695' : '#a5c4ff';
      ctx.fillRect(x-size*.9,y+.42,size*.74,size*.55);
      ctx.fillStyle = p.dimmed ? '#b9bfbe' : '#ffe5c3';
      ctx.fillRect(x+size*.18,y-.58,size*.62,size*.56);
      ctx.fillStyle = '#e8fff9';
      ctx.fillRect(x,y,size*.78,size*.56);
      ctx.fillStyle = particleColor;
    }
  }
  ctx.restore();
}

function draw(ms) {
  requestAnimationFrame(draw);
  const dt = Math.min(50,ms-last || 16);
  last = ms;
  if ((view !== 'universe' && !(details.open && node(selected))) || document.hidden) return;
  if (!paused) clock += dt/1000;
  if (!paused && !planetCategory && !drag && !round && !details.open && !detailTransition && !addDialog.open && ms > resumePlanetAt) {
    const ease = Math.min(1,(ms-resumePlanetAt)/1000);
    planetAngle = (planetAngle + planetTurnRate*ease*dt/1000) % (Math.PI*2);
  }
  const dpr = Math.min(devicePixelRatio||1,2);
  width = innerWidth;
  height = innerHeight;
  if (canvas.width!==Math.round(width*dpr) || canvas.height!==Math.round(height*dpr)) {
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,width,height);
  for (const key of ['x','y','z']) focus[key] += (target[key]-focus[key])*.035;
  updatePlanetPointer(dt);
  const project = projection();
  if (state.nodes.length) drawPlanetAtmosphere(project);

  const degrees = new Map();
  const seen = new Set();
  const stored = state.links.filter(([from,to]) => {
    const key = [from,to].sort().join('|');
    if (from===to || seen.has(key) || !has(from) || !has(to)) return false;
    seen.add(key);
    for (const id of [from,to]) degrees.set(id,(degrees.get(id) || 0)+1);
    return true;
  });
  projected = [...state.nodes,...potential()].map(n => {
    const p = project(n);
    const type = art(n.id)?.type;
    const dimmed = Boolean(planetCategory && category(type) !== planetCategory);
    const energy = n.faint ? 0 : 1-Math.exp(-(degrees.get(n.id)||0)/2.7);
    const birth = formed.get(n.id) ?? -10000;
    const appear = paused ? 1 : Math.min(1,(ms-birth)/850);
    const perspective = Math.max(.52,Math.min(2.3,p.scale));
    const spread = (24-energy*8+(n.faint ? 1 : 0))*perspective*(1.13-.13*appear);
    return {...p,n,hit:Math.max(11,Math.min(26,11*p.scale+5)),
      dimmed,energy,appear,perspective,spread,clearance:spread*1.10+4,
      rgb:dimmed ? '143,154,152' : n.faint ? '194,226,229' : color(type)};
  });
  const hoveredNode = planetPointer.present && !drag ? hit(planetPointer.toX,planetPointer.toY)?.n.id : null;
  if (hover !== hoveredNode) {
    hover = hoveredNode;
    canvas.style.cursor = drag ? 'grabbing' : hover ? 'pointer' : 'grab';
  }
  const map = new Map(projected.map(p => [p.n.id,p]));
  for (const [from,to] of stored) edge(map.get(from),map.get(to),false,project);
  for (const candidate of potential()) {
    if (map.has(candidate.parent)) edge(map.get(candidate.parent),map.get(candidate.id),true,project);
  }
  projected.sort((a,b)=>b.z-a.z).forEach(drawStar);
  updateCoverPreview(map.get(hover));
  if (measureControls) {
    controlBounds = starControls.map(control => control.getBoundingClientRect()).filter(box => box.width && box.height);
    measureControls = false;
  }
  const labelOpacity = detailTransition ? 1-ramp(detailTransition.progress,.24,.66) : 1;
  if (labelOpacity) drawLabels(controlBounds,labelOpacity);
  if (detailTransition) updateCamera(ms,map.get(selected));
}

function overlapsBox(a,b,gap) {
  return a.left < b.right+gap && a.right > b.left-gap && a.top < b.bottom+gap && a.bottom > b.top-gap;
}

function overlapsStar(rect,star) {
  const x = Math.max(rect.left,Math.min(star.x,rect.right));
  const y = Math.max(rect.top,Math.min(star.y,rect.bottom));
  return (x-star.x)**2+(y-star.y)**2 < star.clearance**2;
}

function placeStarOverlay(star,boxWidth,boxHeight,offsets,reserved,preferredSlot = 0) {
  const halfWidth = boxWidth/2, halfHeight = boxHeight/2;
  const slots = [preferredSlot,...Array.from({length:offsets.length*2},(_,i) => i).filter(i => i !== preferredSlot)];
  for (const slot of slots) {
    const [dx,dy] = offsets[slot%offsets.length];
    const gap = star.clearance + (slot < offsets.length ? 7 : 24);
    const x = star.x + dx*(gap+halfWidth);
    const y = star.y + dy*(gap+halfHeight);
    const bounds = {left:x-halfWidth,right:x+halfWidth,top:y-halfHeight,bottom:y+halfHeight};
    if (bounds.left < 8 || bounds.right > width-8 || bounds.top < 8 || bounds.bottom > height-8) continue;
    if (reserved.some(box => overlapsBox(bounds,box,7)) || projected.some(other => overlapsStar(bounds,other))) continue;
    return {x,y,slot,...bounds};
  }
  return null;
}

function updateCoverPreview(star) {
  const hoveredId = star && !star.dimmed && !drag && !details.open && !addDialog.open && !star.n.faint ? star.n.id : null;
  const previous = node(previewWorkId) && art(previewWorkId);
  const previousMatches = previous && (!planetCategory || category(previous.type) === planetCategory);
  if (hoveredId === previewWorkId && previous) {
    pendingPreview = null;
    return;
  }
  if (!hoveredId && previousMatches) return;
  const match = state.nodes.find(entry => !planetCategory || category(art(entry.id)?.type) === planetCategory);
  const work = hoveredId ? art(hoveredId) : art(match?.id) || previous || art(state.nodes[0]?.id);
  if (!work) {
    coverPreview.hidden = true;
    previewWorkId = null;
    pendingPreview = null;
    return;
  }
  if (previewWorkId === work.id || pendingPreview?.id === work.id) return;
  const request = {id:work.id};
  pendingPreview = request;
  const frame = document.createElement('div');
  frame.innerHTML = cover(work,'star-preview-cover');
  watchCover(frame,work,() => {
    if (pendingPreview !== request) return;
    pendingPreview = null;
    if (!node(work.id)) return;
    coverPreview.replaceChildren(frame.firstElementChild);
    coverPreview.setAttribute('aria-label','Open '+work.title);
    coverPreview.title = work.title;
    coverPreview.hidden = false;
    previewWorkId = work.id;
    measureControls = true;
  });
}

function drawLabels(reserved,labelOpacity) {
  const placed = [...reserved];
  const nextSlots = new Map();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 7;
  ctx.font = `${width < 750 ? 11 : 12}px ${starFontFamily}`;
  const ordered = [...projected].sort((a,b) => {
    const priority = p => (p.n.id===hover || p.n.id===selected ? 4 : 0) + (p.n.faint ? 2 : 0) + p.energy + .65*p.nearness - (p.dimmed ? 3 : 0);
    return priority(b)-priority(a);
  });
  for (const p of ordered) {
    if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
    const title = art(p.n.id)?.title;
    if (!title) continue;
    const text = title.length > 29 ? title.slice(0,27)+'…' : title;
    const position = placeStarOverlay(p,ctx.measureText(text).width+4,16,labelOffsets,placed,labelSlots.get(p.n.id));
    if (!position) continue;
    placed.push(position);
    nextSlots.set(p.n.id,position.slot);
    ctx.fillStyle = p.n.faint ? '#b1c4c6' : p.energy > .5 ? '#edf9f2' : '#c5d3d1';
    ctx.globalAlpha = p.dimmed ? .29 : p.n.faint || p.n.id === hover || p.n.id === selected ? 1 : .53+.47*p.nearness;
    ctx.globalAlpha *= labelOpacity;
    ctx.fillText(text,position.x,position.y);
  }
  labelSlots = nextSlots;
  ctx.textBaseline = 'alphabetic';
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

const pointers=new Map();let drag=null,pinch=0,longPressTimer;
function cancelHold(){clearTimeout(longPressTimer);}
canvas.oncontextmenu=e=>e.preventDefault();
function hit(x,y){return projected.filter(p=>Math.hypot(p.x-x,p.y-y)<p.hit+10).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];}
function trackPlanetPointer(event) {
  if (event.pointerType === 'touch') return;
  if (!planetPointer.present && planetPointer.amount < .02) {
    planetPointer.x = event.clientX;
    planetPointer.y = event.clientY;
  }
  planetPointer.toX = event.clientX;
  planetPointer.toY = event.clientY;
  planetPointer.present = true;
}
canvas.onpointerdown = event => {
  if (event.button !== 0 || pointers.size >= 2) return;
  cancelHold();
  trackPlanetPointer(event);
  delayPlanetRotation();
  const {clientX:x,clientY:y,pointerId} = event;
  pointers.set(pointerId,{x,y});
  canvas.setPointerCapture(pointerId);
  drag = {x,y,startX:x,startY:y,moved:pointers.size > 1};
  canvas.style.cursor = 'grabbing';
  if (pointers.size === 2) {
    const [a,b] = pointers.values();
    pinch = Math.hypot(a.x-b.x,a.y-b.y);
    return;
  }
  const found = hit(x,y);
  if (found && !found.n.faint) longPressTimer = setTimeout(() => {
    if (drag && !drag.moved) {
      drag.held = true;
      explore(found.n.id);
    }
  },550);
};
canvas.onpointermove = event => {
  trackPlanetPointer(event);
  const {clientX:x,clientY:y,pointerId} = event;
  if (!pointers.has(pointerId)) return;
  pointers.set(pointerId,{x,y});
  if (pointers.size === 2) {
    const [a,b] = pointers.values();
    const distance = Math.hypot(a.x-b.x,a.y-b.y);
    if (pinch) setZoom(camera.zoom*distance/pinch);
    pinch = distance;
    return;
  }
  if (!drag.moved && Math.hypot(x-drag.startX,y-drag.startY) <= 7) return;
  drag.moved = true;
  hover = null;
  cancelHold();
  camera.ry += (x-drag.x)*.005;
  camera.rx = Math.max(-1.4,Math.min(1.4,camera.rx+(y-drag.y)*.005));
  drag.x = x;
  drag.y = y;
};
function endPlanetGesture(event) {
  if (!pointers.has(event.pointerId)) return;
  cancelHold();
  delayPlanetRotation();
  const clicked = event.type === 'pointerup' && !drag.held && !drag.moved;
  pointers.delete(event.pointerId);
  pinch = 0;
  if (pointers.size) {
    const {x,y} = pointers.values().next().value;
    drag = {x,y,startX:x,startY:y,moved:true};
    return;
  }
  drag = null;
  canvas.style.cursor = 'grab';
  const found = clicked ? hit(event.clientX,event.clientY) : null;
  if (found?.n.faint) openCandidate(found.n);
  else if (found) show(found.n.id);
  saveCamera();
}
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = endPlanetGesture;
canvas.onpointerleave = () => { planetPointer.present = false; };
window.addEventListener('blur', () => { planetPointer.present = false; });
const zoomSlider = $('#zoom-slider');
const zoomValue = $('#zoom-value');

function setZoom(value) {
  delayPlanetRotation();
  const min = Number(zoomSlider.min) / 100;
  const max = Number(zoomSlider.max) / 100;
  camera.zoom = Math.max(min, Math.min(max, value));
  const percent = Math.round(camera.zoom * 100);
  zoomSlider.value = percent;
  zoomSlider.setAttribute('aria-valuetext', percent + '%');
  zoomValue.value = percent + '%';
}

function saveCamera() {
  state.camera = {...camera};
  save();
}

setZoom(camera.zoom);
zoomSlider.oninput = () => setZoom(zoomSlider.valueAsNumber / 100);
zoomSlider.onchange = saveCamera;

let wheelTimer;
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  setZoom(camera.zoom * Math.exp(-event.deltaY * .001));
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(saveCamera, 250);
}, {passive:false});

function reset() {
  planetAngle = 0;
  Object.assign(camera, defaults.camera);
  Object.assign(target, {x:0,y:0,z:0});
  setZoom(camera.zoom);
  saveCamera();
}

$('#reset').onclick = () => { closeDetails(); reset(); };
function motionButton(){$('#motion').textContent=paused?'▷':'Ⅱ';$('#motion').setAttribute('aria-label',paused?'Resume ambient motion':'Pause ambient motion');$('#motion').setAttribute('aria-pressed',String(paused));}motionButton();$('#motion').onclick=()=>{paused=!paused;delayPlanetRotation();motionButton();};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!details.open&&!addDialog.open&&round){closeDetails();}});if(storageWarning)toast('Saved data could not be read; starting a fresh session.');
requestAnimationFrame(draw);
})();
