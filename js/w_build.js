/* =====================================================================
   العالم 4: عالم البناء (مثل ألعاب المكعّبات) — 3 عوالم محفوظة منفصلة
   ===================================================================== */
(() => {
const PALETTE = [B.GRASS, B.DIRT, B.STONE, B.SAND, B.PLANK, B.LOG, B.LEAF, B.DLEAF, B.BRICK, B.ROOF, B.GLASS, B.MARBLE, B.SSTONE, B.CARVED, B.MUD,
  B.SNOWB, B.ICE, B.SNOW, B.CACTUS, B.WOOL, B.WRED, B.WORANGE, B.WYEL, B.WGREEN, B.WBLUE, B.WPINK, B.WBLACK, B.GOLD, B.LAMP, B.CAVE, B.PATH, B.BANNER, B.WATER, B.MPURPLE, B.MWHITE, B.DIAMOND, B.EMERALD, B.RAINBOW, B.MAGIC, B.OBSID, B.CANDY];
let slot = 1, hot = [B.GRASS, B.PLANK, B.BRICK, B.GLASS, B.ROOF, B.LOG, B.LEAF, B.WRED, B.LAMP], sel = 0, mode = 'build';
let edits = new Map(), undo = [], dirty = false, hiMesh = null, mouse = null, BS = null;
const key = () => 'aat_build_' + slot;   // slot 0 = عالم ضيف في اللعب الجماعي (لا يُحفظ)
const API = window.BUILD_API = { onLocal: null };
const send = list => { if (API.onLocal && list.length) API.onLocal(list); };

function gen() {
  allocWorld(80, 80, 4); setSeed(99);
  slot = location.hash === '#buildmp' ? 0 : clamp(parseInt((location.hash.match(/build(\d)/) || [])[1] || '1'), 1, 3);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const de = Math.min(x, z, W - 1 - x, D - 1 - z);
    let h = 8; if (de < 7) h += Math.round((7 - de) * 1.3 + fbm(x * 0.2, z * 0.2) * 2);
    hm[x + z * W] = h;
  }
  const water = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (Math.hypot(x - 62, z - 18) < 4.5) { hm[x + z * W] = 6; water[x + z * W] = 8; }
  fillColumns((x, z, h, w) => w ? [B.SAND, B.SAND, B.STONE] : h > 11 ? [B.STONE, B.STONE, B.STONE] : [B.GRASS, B.DIRT, B.STONE], water);
  for (let i = 0; i < 40; i++) { const x = 3 + Math.floor(rnd() * 74), z = 3 + Math.floor(rnd() * 74), de = Math.min(x, z, W - 1 - x, D - 1 - z); if (de > 3 && de < 9) tree(x, z); }
  BS = (slot && store.get(key())) || { v: 1, e: [], intro: slot === 0 };
  edits = new Map(BS.e);
  for (const [i, t] of edits) vox[i] = t;
}

function setBlock(x, y, z, t, batch) {
  if (!inb(x, y, z) || y < 1) return false;
  const i = I(x, y, z), prev = vox[i]; if (prev === t) return false;
  vox[i] = t; edits.set(i, t); dirty = true;
  if (batch) batch.push([i, prev, x, z]); else { undo.push([[i, prev, x, z]]); remeshAt(x, z); send([[i, t]]); }
  return true;
}
function commit(batch) {
  if (!batch.length) return; undo.push(batch); send(batch.map(e => [e[0], vox[e[0]]]));
  const seen = new Set();
  for (const [, , x, z] of batch) { const k = (x >> 4) + ',' + (z >> 4) + ',' + (x % 16 === 0 || x % 16 === 15 || z % 16 === 0 || z % 16 === 15 ? x + ',' + z : ''); if (!seen.has(k)) { seen.add(k); remeshAt(x, z); } }
}
function doUndo() {
  const b = undo.pop(); if (!b) { toast('لا يوجد شيء للتراجع عنه.'); return; }
  for (let k = b.length - 1; k >= 0; k--) { const [i, prev] = b[k]; vox[i] = prev; edits.set(i, prev); }
  send(b.map(e => [e[0], vox[e[0]]]));
  const seen = new Set(); for (const [, , x, z] of b) { const kk = x + ',' + z; if (!seen.has(kk)) { seen.add(kk); remeshAt(x, z); } }
  dirty = true; sfx('click');
}
function persist() { if (!dirty || !slot) return; dirty = false; BS.e = [...edits]; BS.cur = S.cur; BS.pos = kids[S.cur] ? kids[S.cur].b.p.toArray() : null; store.set(key(), BS); }

// تعديلات قادمة من لاعب آخر (اللعب الجماعي)
API.applyRemote = list => {
  const cols = new Set();
  for (const [i, t] of list) { if (i < 0 || i >= vox.length) continue; vox[i] = t; edits.set(i, t); const x = i % W, z = Math.floor(i / W) % D; cols.add(x + ',' + z); }
  dirty = true; for (const c of cols) { const [x, z] = c.split(',').map(Number); remeshAt(x, z); }
  for (const k of ORDER) { const b = kids[k].b; let n = 0; while (boxHits(b.p.x, b.p.y, b.p.z, b.hw, b.h) && n++ < HG) b.p.y += 1; }
};
API.allEdits = () => [...edits];
API.slot = () => slot;
// voxel ray cast (Amanatides & Woo)
function raycast(o, d, maxT = 40) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
  let tmx = (sx > 0 ? x + 1 - o.x : o.x - x) * tdx, tmy = (sy > 0 ? y + 1 - o.y : o.y - y) * tdy, tmz = (sz > 0 ? z + 1 - o.z : o.z - z) * tdz;
  let n = [0, 0, 0], t = 0;
  for (let i = 0; i < 200 && t < maxT; i++) {
    if (inb(x, y, z)) { const b = vox[I(x, y, z)]; if (b !== B.AIR && b !== B.WATER) return { x, y, z, n }; }
    if (tmx < tmy && tmx < tmz) { x += sx; t = tmx; tmx += tdx; n = [-sx, 0, 0]; }
    else if (tmy < tmz) { y += sy; t = tmy; tmy += tdy; n = [0, -sy, 0]; }
    else { z += sz; t = tmz; tmz += tdz; n = [0, 0, -sz]; }
  }
  return null;
}
const ray = new THREE.Raycaster();
function pick(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
  const h = raycast(ray.ray.origin, ray.ray.direction);
  if (!h) return null;
  const p = kids[S.cur].b.p;
  if (Math.hypot(h.x + 0.5 - p.x, h.y + 0.5 - (p.y + 1), h.z + 0.5 - p.z) > 11) return null;
  return h;
}
function overlapsPlayer(x, y, z) {
  for (const k of ORDER) { if (k !== S.cur) continue; const b = kids[k].b; if (x + 1 > b.p.x - b.hw && x < b.p.x + b.hw && z + 1 > b.p.z - b.hw && z < b.p.z + b.hw && y + 1 > b.p.y && y < b.p.y + b.h) return true; }
  return false;
}
let selA = null, selMode = false;
function act(cx, cy, btn) {
  const h = pick(cx, cy); if (!h) { toast('المكان بعيد جداً، اقترب قليلاً.', 1.4); return; }
  if (selMode) { selectTap(h); return; }
  const place = btn === 2 ? true : btn === 1 ? false : mode === 'build';
  if (place) {
    const x = h.x + h.n[0], y = h.y + h.n[1], z = h.z + h.n[2];
    if (!inb(x, y, z) || y >= HG - 1) return;
    if (overlapsPlayer(x, y, z)) { toast('لا يمكن البناء مكانك! ابتعد خطوة.', 1.6); return; }
    if (setBlock(x, y, z, hot[sel])) sfx('place');
  } else {
    if (h.y < 1) { toast('هذه الأرض الصلبة لا تُهدم.', 1.4); return; }
    if (setBlock(h.x, h.y, h.z, B.AIR)) sfx('break');
  }
  flashHi(h, place);
}
function flashHi(h, place) {
  if (!hiMesh) return;
  const x = place ? h.x + h.n[0] : h.x, y = place ? h.y + h.n[1] : h.y, z = place ? h.z + h.n[2] : h.z;
  hiMesh.position.set(x + 0.5, y + 0.5, z + 0.5); hiMesh.visible = true; hiMesh.userData.t = 0.4;
}
function front(dist) { const b = kids[S.cur].b, f = kids[S.cur].face; return [Math.round(b.p.x + Math.sin(f) * dist), Math.round(b.p.z + Math.cos(f) * dist)]; }
// يضع قالباً أمام اللاعب ويدوّره ليكون بابه نحو اللاعب
function placeTemplate(tp) {
  const [x0, x1, z0, z1, hh] = tp.ext;
  const f0 = kids[S.cur].face, q = ((Math.round(f0 / (Math.PI / 2)) % 4) + 4) % 4;
  const F = [[0, 1], [1, 0], [0, -1], [-1, 0]][q], Rr = [F[1], -F[0]];
  const dist = tp.d || (-z0 + 3);
  const bp = kids[S.cur].b.p, cx = Math.round(bp.x + F[0] * dist), cz = Math.round(bp.z + F[1] * dist);
  const g = tp.user ? topY(cx, cz) : Math.max(2, topY(cx, cz));
  const wx = (lx, lz) => cx + lx * Rr[0] + lz * F[0], wz = (lx, lz) => cz + lx * Rr[1] + lz * F[1];
  const batch = [];
  if (tp.flat !== false && !tp.user) for (let lz = z0; lz <= z1; lz++) for (let lx = x0; lx <= x1; lx++) {
    const x = wx(lx, lz), z = wz(lx, lz); if (!inb(x, 1, z)) continue;
    for (let y = g - 4; y < g; y++) { const t = get(x, y, z); if (y >= 1 && (t === B.AIR || t === B.WATER || t === B.LEAF || t === B.DLEAF)) setBlock(x, y, z, y === g - 1 ? B.GRASS : B.DIRT, batch); }
    for (let y = g; y <= Math.min(HG - 2, g + hh); y++) if (get(x, y, z) !== B.AIR) setBlock(x, y, z, B.AIR, batch);
  }
  const P = (lx, ly, lz, t, onlyAir) => { if (t < 0) return; const x = wx(lx, lz), z = wz(lx, lz), y = g + ly; if (onlyAir && get(x, y, z) !== B.AIR) return; if (y < HG - 1) setBlock(x, y, z, t, batch); };
  P.keep = -1;
  tp.build(P);
  for (const k of ORDER) { const b = kids[k].b; let n = 0; while (boxHits(b.p.x, b.p.y, b.p.z, b.hw, b.h) && n++ < HG) b.p.y += 1; }
  commit(batch); sfx('place'); toast(tp.n + ' أمامكم! غيّروه كما تحبّون.', 2);
}
// ---- حفظ قالب من بناء اللاعب: نقطتان تحدّدان صندوقاً
const TPL_KEY = 'aat_tpl';
const userTpls = () => store.get(TPL_KEY) || [];
let selMesh = null;
function selectTap(h) {
  if (!selA) { selA = [h.x, h.y, h.z]; flashHi(h, false); sfx('click'); toast('ممتاز! الآن المس الزاوية المقابلة.', 2.4); return; }
  const a = selA, b2 = [h.x, h.y, h.z]; selA = null; setSel(false);
  const lo = [0, 1, 2].map(i => Math.min(a[i], b2[i])), hi = [0, 1, 2].map(i => Math.max(a[i], b2[i]));
  const sz = [0, 1, 2].map(i => hi[i] - lo[i] + 1);
  if (sz[0] > 24 || sz[1] > 24 || sz[2] > 24) { sfx('wrong'); toast('المنطقة كبيرة جداً (الحد 24 مكعّباً في كل اتجاه).', 2.6); return; }
  const blocks = [], cx = Math.floor((lo[0] + hi[0]) / 2), cz = lo[2];
  for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) { const t = get(x, y, z); if (t !== B.AIR) blocks.push([x - cx, y - lo[1], z - cz, t]); }
  if (!blocks.length) { toast('لا توجد مكعّبات داخل هذه المنطقة.', 2); return; }
  const list = userTpls(); const n = 'قالبي ' + (list.length + 1);
  list.push({ n, ext: [lo[0] - cx, hi[0] - cx, 0, hi[2] - cz, sz[1]], b: blocks }); store.set(TPL_KEY, list);
  sfx('star'); toast('حُفظ «' + n + '» (' + blocks.length + ' مكعّب). تجده في القوالب.', 3);
}
function setSel(on) { selMode = on; selA = null; $('btSel').classList.toggle('on', on); if (on) toast('حفظ قالب: المس زاوية البناء الأولى.', 2.6); }
function userTemplate(u) { return { n: u.n, ext: u.ext, user: true, d: 3 + (u.ext[1] - u.ext[0]) / 2, build: P => { for (const [x, y, z, t] of u.b) P(x, y, z, t); } }; }
function renderTpl() {
  const mine = userTpls();
  $('tplG').innerHTML = TEMPLATES.map((t, i) => `<button class="pb" data-i="${i}"><i style="width:44px;height:44px;border-radius:10px;background:${t.col};box-shadow:inset 0 -8px 0 rgba(0,0,0,.18)"></i><span>${t.n}</span></button>`).join('')
    + (mine.length ? `<div style="grid-column:1/-1;font:800 15px Cairo;color:#2b7a34;margin-top:6px">قوالبي المحفوظة</div>` + mine.map((u, i) => `<button class="pb" data-u="${i}"><i style="width:44px;height:44px;border-radius:10px;background:#9a5ae0"></i><span>${u.n}</span><span data-del="${i}" style="color:#c4442a;font-size:12px">حذف</span></button>`).join('') : '');
  $('tplG').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeTpl(); placeTemplate(TEMPLATES[+b.dataset.i]); });
  $('tplG').querySelectorAll('[data-u]').forEach(b => b.onclick = e => {
    const i = +b.dataset.u;
    if (e.target.dataset.del !== undefined) { const l = userTpls(); l.splice(i, 1); store.set(TPL_KEY, l); renderTpl(); return; }
    closeTpl(); placeTemplate(userTemplate(userTpls()[i]));
  });
}
function closeTpl() { hide('tplS'); paused = false; }

// ---------------- UI
function renderBar() {
  $('bar').innerHTML = `<button class="slot more" id="bMore" aria-label="كل المكعّبات">+</button>` + hot.map((t, i) => `<button class="slot ${i === sel ? 'on' : ''}" data-i="${i}" aria-label="${BNAME[t] || ''}"><img alt="" src="${ICONS[t]}"><span>${i + 1}</span></button>`).join('');
  $('bar').querySelectorAll('.slot[data-i]').forEach(b => b.onclick = () => { sel = +b.dataset.i; if (mode !== 'build') setMode('build'); renderBar(); });
  $('bMore').onclick = () => { renderPalette(); show('palette'); paused = true; };
}
function renderPalette() {
  $('palG').innerHTML = PALETTE.map(t => { const ok = !window.blockOwned || blockOwned(t); return `<button class="pb" data-t="${t}" style="${ok ? '' : 'opacity:.45'}"><img alt="" src="${ICONS[t]}"><span>${ok ? (BNAME[t] || '') : 'في المتجر'}</span></button>`; }).join('');
  $('palG').querySelectorAll('.pb').forEach(b => b.onclick = () => { if (window.blockOwned && !blockOwned(+b.dataset.t)) { sfx('wrong'); toast('هذا المكعّب النادر في المتجر. اشتروه بالعملات!', 2.2); return; } hot[sel] = +b.dataset.t; BS.hot = hot; dirty = true; hide('palette'); paused = false; setMode('build'); renderBar(); });
}
function setMode(m) { mode = m; $('btMode').textContent = m === 'build' ? 'بناء' : 'هدم'; $('btMode').className = m === 'build' ? 'gold' : 'coral'; }
function setFly(on) {
  const b = kids[S.cur].b; b.fly = on; b.v.y = 0; $('btFly').classList.toggle('on', on);
  $('tDown') && $('tDown').classList.toggle('hide', !on); $('tJump').textContent = on ? 'صعود' : 'قفز';
  toast(on ? 'الطيران: اضغط صعود/Space للأعلى ونزول/Shift للأسفل.' : 'عدتم إلى المشي.', 2);
}
let ICONS = {};

function setup() {
  buildTerrain({ flowers: true, seaY: 3.75 }); makeClouds(10);
  ICONS = {}; for (const t of PALETTE) ICONS[t] = tileIcon(t);
  if (BS.hot) hot = BS.hot;
  hiMesh = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: 0xffffff }));
  hiMesh.visible = false; scene.add(hiMesh);
  show('buildUI'); renderBar(); setMode('build');
  $('btMode').onclick = () => setMode(mode === 'build' ? 'break' : 'build');
  $('btFly').onclick = () => setFly(!kids[S.cur].b.fly);
  $('btUndo').onclick = doUndo;
  if (!$('tplS')) document.body.insertAdjacentHTML('beforeend', `<div id="tplS" class="scr hide" style="background:rgba(10,40,60,.45)"><div class="card"><h2 style="font-size:30px;color:#2b7a34;margin-bottom:8px;text-align:center">القوالب الجاهزة</h2><p style="text-align:center;font:600 14px Cairo;margin:0 0 10px">اختر قالباً ليُبنى أمامك مباشرة. يمكنك تعديله بعد ذلك.</p><div class="palg" id="tplG"></div><div class="row2"><button class="gold" id="bTplClose">إغلاق</button></div></div></div>`);
  $('btTpl').onclick = () => { renderTpl(); show('tplS'); paused = true; };
  $('bTplClose').onclick = closeTpl;
  $('btSel').onclick = () => setSel(!selMode);
  $('bPalClose').onclick = () => { hide('palette'); paused = false; };
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  addEventListener('pagehide', persist); document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

WORLDS.build = {
  id: 'build', title: 'عالم البناء', music: 'build', needs: null, build: true, outfit: null,
  desc: 'ابنوا بيوتاً وأبراجاً وحدائق بالمكعّبات، واهدموا وعدّلوا كما تحبّون. ثلاثة عوالم محفوظة.',
  palette: { top: 0x4fa8e0, bot: 0xd6f1ff, fog: 0xc8ebfa, near: 60, far: 170 },
  gen, setup,
  get title2() { return slot ? 'عالمي ' + slot : 'عالم صديق'; },
  spawn: () => BS && BS.pos ? BS.pos : [40.5, topY(40, 44), 44.5],
  missions: [],
  tip: () => (mode === 'build' ? 'وضع البناء: ' + (BNAME[hot[sel]] || '') : 'وضع الهدم') + (isTouch ? ' — المس المكان الذي تريده.' : ' — انقر بالفأرة. الزر الأيمن للبناء دائماً، والأرقام 1 إلى 9 لاختيار المكعّب.'),
  onTap: act,
  onKey(e) {
    const n = parseInt(e.key); if (n >= 1 && n <= 9) { sel = n - 1; setMode('build'); renderBar(); }
    if (e.code === 'KeyF') setFly(!kids[S.cur].b.fly);
    if (e.code === 'KeyB') setMode(mode === 'build' ? 'break' : 'build');
    if (e.code === 'KeyZ') doUndo();
    if (e.code === 'KeyT') { renderTpl(); show('tplS'); paused = true; }
  },
  hud() { $('sExtra').innerHTML = `<i class="ico" style="background:#c69257;border-radius:3px"></i>${edits.size}`; $('mD').textContent = WORLDS.build.tip(); },
  tick(dt) {
    if (!hiMesh) return;
    if (mouse && started && !paused && !drag) { const h = pick(mouse[0], mouse[1]); if (h) { const pl = mode === 'build'; hiMesh.position.set((pl ? h.x + h.n[0] : h.x) + 0.5, (pl ? h.y + h.n[1] : h.y) + 0.5, (pl ? h.z + h.n[2] : h.z) + 0.5); hiMesh.visible = true; hiMesh.material.color.setHex(pl ? 0xffffff : 0xff5a3a); } else hiMesh.visible = false; }
    else if (hiMesh.userData.t > 0) { hiMesh.userData.t -= dt; if (hiMesh.userData.t <= 0) hiMesh.visible = false; }
  },
  autosave: persist,
  placeTemplate, get mode() { return mode; },
  intro() { if (!BS.intro) { BS.intro = true; dirty = true; say(['b_intro1', 'b_intro2', 'b_intro3'], persist); } },
  clear() { store.del(key()); },
  slotInfo: n => { const s = store.get('aat_build_' + n); return s ? s.e.length : 0; },
  get slot() { return slot; }
};
})();
