/* =====================================================================
   العالم 4: عالم البناء (مثل ألعاب المكعّبات) — 3 عوالم محفوظة منفصلة
   ===================================================================== */
(() => {
const PALETTE = [B.GRASS, B.DIRT, B.STONE, B.SAND, B.PLANK, B.LOG, B.LEAF, B.DLEAF, B.BRICK, B.ROOF, B.GLASS, B.MARBLE, B.SSTONE, B.CARVED, B.MUD,
  B.SNOWB, B.ICE, B.SNOW, B.CACTUS, B.WOOL, B.WRED, B.WORANGE, B.WYEL, B.WGREEN, B.WBLUE, B.WPINK, B.WBLACK, B.GOLD, B.LAMP, B.CAVE, B.PATH, B.BANNER, B.WATER];
let slot = 1, hot = [B.GRASS, B.PLANK, B.BRICK, B.GLASS, B.ROOF, B.LOG, B.LEAF, B.WRED, B.LAMP], sel = 0, mode = 'build';
let edits = new Map(), undo = [], dirty = false, hiMesh = null, mouse = null, BS = null;
const key = () => 'aat_build_' + slot;

function gen() {
  allocWorld(80, 80, 4); setSeed(99);
  slot = clamp(parseInt((location.hash.match(/build(\d)/) || [])[1] || '1'), 1, 3);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const de = Math.min(x, z, W - 1 - x, D - 1 - z);
    let h = 8; if (de < 7) h += Math.round((7 - de) * 1.3 + fbm(x * 0.2, z * 0.2) * 2);
    hm[x + z * W] = h;
  }
  const water = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (Math.hypot(x - 62, z - 18) < 4.5) { hm[x + z * W] = 6; water[x + z * W] = 8; }
  fillColumns((x, z, h, w) => w ? [B.SAND, B.SAND, B.STONE] : h > 11 ? [B.STONE, B.STONE, B.STONE] : [B.GRASS, B.DIRT, B.STONE], water);
  for (let i = 0; i < 40; i++) { const x = 3 + Math.floor(rnd() * 74), z = 3 + Math.floor(rnd() * 74), de = Math.min(x, z, W - 1 - x, D - 1 - z); if (de > 3 && de < 9) tree(x, z); }
  BS = store.get(key()) || { v: 1, e: [], intro: false };
  edits = new Map(BS.e);
  for (const [i, t] of edits) vox[i] = t;
}

function setBlock(x, y, z, t, batch) {
  if (!inb(x, y, z) || y < 1) return false;
  const i = I(x, y, z), prev = vox[i]; if (prev === t) return false;
  vox[i] = t; edits.set(i, t); dirty = true;
  if (batch) batch.push([i, prev, x, z]); else { undo.push([[i, prev, x, z]]); remeshAt(x, z); }
  return true;
}
function commit(batch) {
  if (!batch.length) return; undo.push(batch);
  const seen = new Set();
  for (const [, , x, z] of batch) { const k = (x >> 4) + ',' + (z >> 4) + ',' + (x % 16 === 0 || x % 16 === 15 || z % 16 === 0 || z % 16 === 15 ? x + ',' + z : ''); if (!seen.has(k)) { seen.add(k); remeshAt(x, z); } }
}
function doUndo() {
  const b = undo.pop(); if (!b) { toast('لا يوجد شيء للتراجع عنه.'); return; }
  for (let k = b.length - 1; k >= 0; k--) { const [i, prev] = b[k]; vox[i] = prev; edits.set(i, prev); }
  const seen = new Set(); for (const [, , x, z] of b) { const kk = x + ',' + z; if (!seen.has(kk)) { seen.add(kk); remeshAt(x, z); } }
  dirty = true; sfx('click');
}
function persist() { if (!dirty) return; dirty = false; BS.e = [...edits]; BS.cur = S.cur; BS.pos = kids[S.cur] ? kids[S.cur].b.p.toArray() : null; store.set(key(), BS); }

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
function act(cx, cy, btn) {
  const h = pick(cx, cy); if (!h) { toast('المكان بعيد جداً، اقترب قليلاً.', 1.4); return; }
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
function prefab(kind) {
  const [cx, cz] = front(kind === 'tree' ? 3 : 6), batch = [];
  const g = topY(cx, cz);
  const S2 = (x, y, z, t) => setBlock(x, y, z, t, batch);
  if (kind === 'house') {
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { S2(cx + x, g - 1, cz + z, B.PLANK); for (let y = 0; y < 4; y++) { const edge = Math.abs(x) === 3 || Math.abs(z) === 3; S2(cx + x, g + y, cz + z, edge ? (Math.abs(x) === 3 && Math.abs(z) === 3 ? B.LOG : B.PLANK) : B.AIR); } }
    S2(cx, g, cz + 3, B.AIR); S2(cx, g + 1, cz + 3, B.AIR);
    for (const [x, z] of [[-3, 0], [3, 0], [0, -3], [-2, 3], [2, 3]]) S2(cx + x, g + 2, cz + z, B.GLASS);
    for (let k = 0; k < 4; k++) for (let x = -4 + k; x <= 4 - k; x++) for (let z = -4 + k; z <= 4 - k; z++) S2(cx + x, g + 4 + k, cz + z, B.ROOF);
    S2(cx + 2, g + 3, cz - 2, B.LAMP);
  } else if (kind === 'tower') {
    for (let y = 0; y < 9; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const edge = Math.abs(x) === 2 || Math.abs(z) === 2; S2(cx + x, g + y, cz + z, edge ? B.BRICK : B.AIR); }
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { S2(cx + x, g + 9, cz + z, B.PLANK); if ((Math.abs(x) === 2 || Math.abs(z) === 2) && (x + z) % 2 === 0) S2(cx + x, g + 10, cz + z, B.BRICK); }
    S2(cx, g, cz + 2, B.AIR); S2(cx, g + 1, cz + 2, B.AIR); S2(cx, g + 10, cz, B.LAMP); S2(cx + 2, g + 6, cz, B.GLASS); S2(cx - 2, g + 6, cz, B.GLASS);
    for (let y = 0; y < 9; y++) S2(cx + (y % 2 ? 1 : -1), g + y, cz - 1, B.PLANK);
  } else if (kind === 'tree') {
    const th = 4; for (let y = 0; y < th; y++) S2(cx, g + y, cz, B.LOG);
    for (let y = g + th - 2; y <= g + th + 2; y++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const dy = y - (g + th); if (dx * dx + dz * dz + dy * dy * 1.3 <= 6.5 && get(cx + dx, y, cz + dz) === B.AIR) S2(cx + dx, y, cz + dz, B.LEAF); }
  }
  for (const k of ORDER) { const b = kids[k].b; while (boxHits(b.p.x, b.p.y, b.p.z, b.hw, b.h)) b.p.y += 1; }
  commit(batch); sfx('place'); toast(kind === 'house' ? 'بيت جاهز أمامكم! غيّروه كما تحبّون.' : kind === 'tower' ? 'برج جاهز! فيه سلّم للصعود.' : 'شجرة جديدة!', 2);
}

// ---------------- UI
function renderBar() {
  $('bar').innerHTML = `<button class="slot more" id="bMore" aria-label="كل المكعّبات">+</button>` + hot.map((t, i) => `<button class="slot ${i === sel ? 'on' : ''}" data-i="${i}" aria-label="${BNAME[t] || ''}"><img alt="" src="${ICONS[t]}"><span>${i + 1}</span></button>`).join('');
  $('bar').querySelectorAll('.slot[data-i]').forEach(b => b.onclick = () => { sel = +b.dataset.i; if (mode !== 'build') setMode('build'); renderBar(); });
  $('bMore').onclick = () => { renderPalette(); show('palette'); paused = true; };
}
function renderPalette() {
  $('palG').innerHTML = PALETTE.map(t => `<button class="pb" data-t="${t}"><img alt="" src="${ICONS[t]}"><span>${BNAME[t] || ''}</span></button>`).join('');
  $('palG').querySelectorAll('.pb').forEach(b => b.onclick = () => { hot[sel] = +b.dataset.t; BS.hot = hot; dirty = true; hide('palette'); paused = false; setMode('build'); renderBar(); });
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
  $('btHouse').onclick = () => prefab('house'); $('btTower').onclick = () => prefab('tower'); $('btTree').onclick = () => prefab('tree');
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
  get title2() { return 'عالمي ' + slot; },
  spawn: () => BS && BS.pos ? BS.pos : [40.5, topY(40, 44), 44.5],
  missions: [],
  tip: () => (mode === 'build' ? 'وضع البناء: ' + (BNAME[hot[sel]] || '') : 'وضع الهدم') + (isTouch ? ' — المس المكان الذي تريده.' : ' — انقر بالفأرة. الزر الأيمن للبناء دائماً، والأرقام 1 إلى 9 لاختيار المكعّب.'),
  onTap: act,
  onKey(e) {
    const n = parseInt(e.key); if (n >= 1 && n <= 9) { sel = n - 1; setMode('build'); renderBar(); }
    if (e.code === 'KeyF') setFly(!kids[S.cur].b.fly);
    if (e.code === 'KeyB') setMode(mode === 'build' ? 'break' : 'build');
    if (e.code === 'KeyZ') doUndo();
  },
  hud() { $('sExtra').innerHTML = `<i class="ico" style="background:#c69257;border-radius:3px"></i>${edits.size}`; $('mD').textContent = WORLDS.build.tip(); },
  tick(dt) {
    if (!hiMesh) return;
    if (mouse && started && !paused && !drag) { const h = pick(mouse[0], mouse[1]); if (h) { const pl = mode === 'build'; hiMesh.position.set((pl ? h.x + h.n[0] : h.x) + 0.5, (pl ? h.y + h.n[1] : h.y) + 0.5, (pl ? h.z + h.n[2] : h.z) + 0.5); hiMesh.visible = true; hiMesh.material.color.setHex(pl ? 0xffffff : 0xff5a3a); } else hiMesh.visible = false; }
    else if (hiMesh.userData.t > 0) { hiMesh.userData.t -= dt; if (hiMesh.userData.t <= 0) hiMesh.visible = false; }
  },
  autosave: persist,
  intro() { if (!BS.intro) { BS.intro = true; dirty = true; say(['b_intro1', 'b_intro2', 'b_intro3'], persist); } },
  clear() { store.del(key()); },
  slotInfo: n => { const s = store.get('aat_build_' + n); return s ? s.e.length : 0; },
  get slot() { return slot; }
};
})();
