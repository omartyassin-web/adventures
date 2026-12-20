/* =====================================================================
   الإضافات: قائمة القوى الخارقة + المتجر + الملابس + الحيوانات الأليفة + المركبات
   ===================================================================== */
'use strict';
const MOD_PASS = '1234';   // ← كلمة سر قائمة القوى الخارقة (غيّرها هنا)

/* ---------------------------------------------------------------- واجهات (تُضاف للصفحة) */
document.body.insertAdjacentHTML('beforeend', `
<style>
.xcard h2{font-size:28px;color:#2b7a34;margin-bottom:10px;text-align:center}
.kp{direction:ltr;display:grid;grid-template-columns:repeat(3,72px);gap:10px;justify-content:center;margin:12px 0}
.kp button{min-height:60px;font-size:24px}
.kpd{font:800 34px Cairo;letter-spacing:14px;text-align:center;direction:ltr;min-height:50px}
.mrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 4px;border-bottom:1px solid #eef2f4;font:700 15px Cairo}
.mrow .opts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.mrow .opts button{min-height:36px;padding:4px 12px;font-size:14px}
.tg{min-height:36px;padding:4px 14px;font-size:14px;background:#cfd8dd;box-shadow:0 4px 0 #9aa6ad;color:#33424d}
.tg.on,.opts button.on{background:var(--grass);color:#fff;box-shadow:0 4px 0 #237a31}
.mh{font:800 16px Cairo;color:#c4442a;margin:14px 0 4px}
.tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.tools button{min-height:42px;font-size:14px;padding:6px 8px}
.wallet{display:flex;justify-content:center;gap:8px;font:800 18px Cairo;margin-bottom:8px}
.tabs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-bottom:10px}
.tabs button{min-height:36px;padding:4px 12px;font-size:14px}
.tabs button.on{outline:3px solid var(--gold)}
.kidsel{display:flex;gap:8px;justify-content:center;margin-bottom:10px}
.kidsel button{min-height:38px;padding:4px 14px;font-size:15px}
.shg{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.si{background:#f3f8fa;border-radius:14px;padding:10px;text-align:center;font:700 14px Cairo;display:flex;flex-direction:column;gap:6px;align-items:center}
.si .sw{width:46px;height:46px;border-radius:12px;image-rendering:pixelated;box-shadow:inset 0 0 0 3px rgba(0,0,0,.12)}
.si .pr{font:800 13px Cairo;color:#8a5a00}
.si button{min-height:34px;padding:2px 10px;font-size:13px;width:100%}
#tFly{grid-column:1;grid-row:3}
#mini.tp{outline:4px solid #ff6b4a}
</style>
<div id="kpS" class="scr hide" style="background:rgba(10,40,60,.6)"><div class="card xcard" style="max-width:360px">
  <h2>كلمة السر</h2><div class="kpd" id="kpD"></div>
  <div class="kp" id="kpG"></div>
  <div class="row2"><button class="ghost" id="kpX">إلغاء</button></div>
</div></div>
<div id="modS" class="scr hide" style="background:rgba(10,40,60,.55)"><div class="card xcard">
  <h2>قائمة القوى الخارقة</h2>
  <div id="modB"></div>
  <div class="row2"><button class="gold" id="modX">إغلاق</button></div>
</div></div>
<div id="shopS" class="scr hide" style="background:rgba(10,40,60,.55)"><div class="card xcard">
  <h2>المتجر</h2>
  <div class="wallet"><i class="ico coin"></i><span id="shW"></span></div>
  <div class="tabs" id="shT"></div>
  <div class="kidsel" id="shK"></div>
  <div class="shg" id="shG"></div>
  <p style="text-align:center;font:600 13px Cairo;color:#5a6870;margin:10px 0 0">اجمعوا العملات والنجوم في المغامرات (كل نجمة = 5 عملات) واشتروا بها ما تحبّون.</p>
  <div class="row2"><button class="gold" id="shX">إغلاق</button></div>
</div></div>`);
document.querySelector('#hubBtns').insertAdjacentHTML('beforeend', '<button class="ghost" id="bShopH">المتجر</button><button class="ghost" id="bModH">القوى الخارقة</button>');
document.querySelector('#pause .row2').insertAdjacentHTML('afterbegin', '<button class="gold" id="bShopP">المتجر</button><button class="coral" id="bModP">القوى الخارقة</button>');
document.querySelector('#tbtn').insertAdjacentHTML('beforeend', '<button class="ghost hide" id="tFly">طيران</button>');
document.querySelector('#mapwrap .tbtns').insertAdjacentHTML('beforeend', '<button class="ghost hide" id="bRide" aria-label="المركبة" style="font-size:12px">ركوب</button>');

/* ---------------------------------------------------------------- المتجر: الكتالوج والمحفظة */
const SHOP = [
  { id: 'crown', cat: 'hat', n: 'تاج ذهبي', p: 30, c: '#ffcf3a' }, { id: 'cowboy', cat: 'hat', n: 'قبعة رعاة', p: 20, c: '#9a6a3a' },
  { id: 'wizard', cat: 'hat', n: 'قبعة ساحر', p: 35, c: '#7a4fd0' }, { id: 'cap', cat: 'hat', n: 'قبعة رياضية', p: 15, c: '#3567d6' },
  { id: 'ears', cat: 'hat', n: 'آذان أرنب', p: 25, c: '#ffffff' }, { id: 'pirate', cat: 'hat', n: 'قبعة قرصان', p: 30, c: '#2a2a30' },
  { id: 'sun', cat: 'glasses', n: 'نظارة شمسية', p: 15, c: '#1a1a1a' }, { id: 'stars', cat: 'glasses', n: 'نظارة نجوم', p: 20, c: '#ff6aa8' },
  { id: 'cred', cat: 'cape', n: 'عباءة حمراء', p: 25, c: '#d9353a' }, { id: 'cblue', cat: 'cape', n: 'عباءة زرقاء', p: 25, c: '#3567d6' },
  { id: 'cgold', cat: 'cape', n: 'عباءة ذهبية', p: 40, c: '#ffc93c' }, { id: 'cgreen', cat: 'cape', n: 'عباءة خضراء', p: 25, c: '#46b04a' },
  { id: 'rabbit', cat: 'pet', n: 'أرنب', p: 40, c: '#f4f1ec' }, { id: 'fox', cat: 'pet', n: 'ثعلب ثلجي', p: 50, c: '#e8eef6' },
  { id: 'penguin', cat: 'pet', n: 'بطريق', p: 50, c: '#1d2228' }, { id: 'chick', cat: 'pet', n: 'بطريق صغير', p: 30, c: '#9aa4ad' },
  { id: 'calf', cat: 'pet', n: 'جمل صغير', p: 45, c: '#d9b27a' }, { id: 'deer', cat: 'pet', n: 'غزال', p: 60, c: '#b8763f' },
  { id: 'b43', cat: 'block', n: 'ألماس', p: 25, b: 43 }, { id: 'b44', cat: 'block', n: 'زمرّد', p: 25, b: 44 }, { id: 'b45', cat: 'block', n: 'قوس قزح', p: 30, b: 45 },
  { id: 'b46', cat: 'block', n: 'حجر سحري', p: 30, b: 46 }, { id: 'b47', cat: 'block', n: 'حجر بركاني', p: 20, b: 47 }, { id: 'b48', cat: 'block', n: 'حلوى', p: 20, b: 48 },
  { id: 'car', cat: 'ride', n: 'سيارة سريعة', p: 70, c: '#e23d3d' }, { id: 'board', cat: 'ride', n: 'لوح طائر', p: 60, c: '#3fc4e8' }
];
const CATS = [['hat', 'قبعات'], ['glasses', 'نظارات'], ['cape', 'عباءات'], ['pet', 'حيوانات'], ['block', 'مكعّبات'], ['ride', 'مركبات']];
const WEAR = { hat: 1, glasses: 1, cape: 1 };
GL.own = GL.own || {}; GL.eq = GL.eq || { adam: {}, asinat: {}, taim: {} }; GL.spent = GL.spent || 0;
function earned() {
  let n = 0;
  for (const id of ['island', 'desert', 'snow']) {
    const s = id === WID && started ? S : store.get(saveKey(id));
    if (s) n += (s.coins || 0) + ((s.inv && s.inv.stars) || 0) * 5;
  }
  return n;
}
const balance = () => MOD.coins ? Infinity : Math.max(0, earned() - GL.spent);
const owns = id => !!GL.own[id] || MOD.coins;
window.blockOwned = t => { const it = SHOP.find(x => x.b === t); return !it || owns(it.id); };
const SHOP_BLOCKS = SHOP.filter(x => x.b).map(x => x.b);

/* ---------------------------------------------------------------- الملابس على الشخصيات */
const HATS = {
  crown(h, y) { bx(h, 0.56, 0.12, 0.52, 0xffcf3a, 0, y + 0.04, 0, false); for (const [x, z] of [[-0.22, 0.2], [0.22, 0.2], [-0.22, -0.2], [0.22, -0.2], [0, 0.22], [0, -0.22]]) bx(h, 0.1, 0.14, 0.1, 0xffcf3a, x, y + 0.17, z, false); bx(h, 0.08, 0.08, 0.04, 0xe23d5a, 0, y + 0.05, 0.27, false); },
  cowboy(h, y) { bx(h, 0.86, 0.05, 0.8, 0x9a6a3a, 0, y, 0); bx(h, 0.5, 0.22, 0.46, 0x9a6a3a, 0, y + 0.13, 0); bx(h, 0.52, 0.05, 0.48, 0x3a2410, 0, y + 0.05, 0, false); },
  wizard(h, y) { [[0.58, 0.12], [0.44, 0.14], [0.32, 0.14], [0.2, 0.14], [0.1, 0.12]].forEach(([w, hh], i) => bx(h, w, hh, w, 0x7a4fd0, 0, y + 0.02 + i * 0.13, 0, i === 0)); bx(h, 0.1, 0.1, 0.04, 0xffe14a, 0, y + 0.2, 0.22, false); },
  cap(h, y) { bx(h, 0.56, 0.14, 0.52, 0x3567d6, 0, y + 0.02, 0); bx(h, 0.5, 0.04, 0.26, 0x3567d6, 0, y - 0.03, 0.34); bx(h, 0.08, 0.06, 0.08, 0xffffff, 0, y + 0.11, 0, false); },
  ears(h, y) { for (const x of [-0.13, 0.13]) { bx(h, 0.11, 0.38, 0.07, 0xffffff, x, y + 0.18, 0); bx(h, 0.06, 0.28, 0.02, 0xf48fb8, x, y + 0.18, 0.04, false); } },
  pirate(h, y) { bx(h, 0.7, 0.16, 0.36, 0x2a2a30, 0, y + 0.05, 0); bx(h, 0.4, 0.12, 0.3, 0x2a2a30, 0, y + 0.17, 0); bx(h, 0.1, 0.1, 0.03, 0xffffff, 0, y + 0.08, 0.19, false); }
};
const GLASSES = {
  sun(h) { for (const x of [-0.11, 0.11]) bx(h, 0.17, 0.11, 0.03, 0x111111, x, 0.23, 0.25, false); bx(h, 0.08, 0.03, 0.03, 0x111111, 0, 0.25, 0.25, false); },
  stars(h) { for (const x of [-0.12, 0.12]) { bx(h, 0.19, 0.15, 0.03, 0xff6aa8, x, 0.23, 0.25, false); bx(h, 0.09, 0.07, 0.035, 0xffe14a, x, 0.23, 0.255, false); } bx(h, 0.06, 0.03, 0.03, 0xff6aa8, 0, 0.25, 0.25, false); }
};
const CAPES = { cred: 0xd9353a, cblue: 0x3567d6, cgold: 0xffc93c, cgreen: 0x46b04a };
window.dressKid = function (m, who, outfit) {
  if (m.acc) for (const o of m.acc) o.parent && o.parent.remove(o);
  m.acc = []; if (outfit !== undefined) m.outfit = outfit;
  const eq = GL.eq[who] || {}, head = m.P.head, body = m.body;
  const track = (parent, fn) => { const before = parent.children.length; fn(); for (let i = before; i < parent.children.length; i++) m.acc.push(parent.children[i]); };
  const hy = (who === 'taim' ? 0.66 : 0.6) + (m.outfit === 'desert' || m.outfit === 'snow' ? 0.14 : 0);
  if (eq.hat && HATS[eq.hat]) track(head, () => HATS[eq.hat](head, hy));
  if (eq.glasses && GLASSES[eq.glasses]) track(head, () => GLASSES[eq.glasses](head));
  if (eq.cape && CAPES[eq.cape]) track(body, () => { bx(body, 0.52, 0.74, 0.05, CAPES[eq.cape], 0, 0.76, -0.19); bx(body, 0.56, 0.06, 0.1, CAPES[eq.cape], 0, 1.13, -0.15, false); });
};
function redress() { for (const k of ORDER) if (kids[k]) dressKid(kids[k].m, k); }

/* ---------------------------------------------------------------- الحيوان الأليف المرافق */
let petM = null, petKind = null, petHop = 0;
TICKS.push((dt, t) => {
  const want = GL.pet && owns(GL.pet) ? GL.pet : null;
  if (want !== petKind) {
    if (petM) scene.remove(petM); petM = null; petKind = want;
    if (want) { const n = makeNPC(want); petM = n.root; petM.scale.setScalar(want === 'deer' || want === 'calf' ? 0.7 : 0.85); petM.traverse(o => o.castShadow = o.isMesh); scene.add(petM); const p = kids[S.cur].b.p; petM.position.set(p.x + 1, p.y, p.z + 1); }
  }
  if (!petM) return;
  const K = kids[S.cur], p = K.b.p, f = K.face;
  const tx = p.x - Math.sin(f) * 1.3 + Math.cos(f) * 0.9, tz = p.z - Math.cos(f) * 1.3 - Math.sin(f) * 0.9;
  const dx = tx - petM.position.x, dz = tz - petM.position.z, d = Math.hypot(dx, dz);
  if (d > 0.25) { const s = Math.min(9 * MOD.speed * RIDE_MUL, d * 3) * dt; petM.position.x += dx / d * s; petM.position.z += dz / d * s; petM.rotation.y = Math.atan2(dx, dz); petHop += dt * 10; }
  if (d > 16) { petM.position.x = tx; petM.position.z = tz; }
  const gy = K.b.fly ? p.y + 0.6 : topY(petM.position.x, petM.position.z);
  petM.position.y = lerp(petM.position.y, gy, Math.min(1, dt * 10)) + Math.abs(Math.sin(petHop)) * 0.05;
});

/* ---------------------------------------------------------------- المركبات */
let riding = false, rideMesh = null, rideOn = null;
function makeRide(id) {
  const g = new THREE.Group();
  if (id === 'car') {
    bx(g, 0.95, 0.32, 1.45, 0xe23d3d, 0, 0.32, 0); bx(g, 0.95, 0.22, 0.4, 0xe23d3d, 0, 0.55, -0.5); bx(g, 0.8, 0.06, 0.25, 0xbfe9f7, 0, 0.62, 0.55, false);
    for (const [x, z] of [[-0.5, 0.48], [0.5, 0.48], [-0.5, -0.48], [0.5, -0.48]]) bx(g, 0.16, 0.34, 0.34, 0x1b1b20, x, 0.17, z);
    bx(g, 0.2, 0.1, 0.04, 0xffe14a, -0.3, 0.38, 0.74, false); bx(g, 0.2, 0.1, 0.04, 0xffe14a, 0.3, 0.38, 0.74, false);
  } else {
    bx(g, 0.62, 0.08, 1.2, 0x3fc4e8, 0, 0.04, 0); bx(g, 0.5, 0.04, 1.0, 0xffffff, 0, 0.1, 0, false);
    const glow = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.5 })); glow.scale.set(0.5, 0.03, 1.0); glow.position.y = -0.04; g.add(glow);
  }
  return g;
}
function setRide(on) {
  const id = GL.ride && owns(GL.ride) ? GL.ride : null;
  riding = on && !!id;
  if (rideMesh) { rideMesh.parent && rideMesh.parent.remove(rideMesh); rideMesh = null; }
  RIDE_MUL = riding ? (id === 'car' ? 2.0 : 1.7) : 1;
  if (riding) { rideMesh = makeRide(id); rideOn = S.cur; kids[S.cur].m.root.add(rideMesh); if (id === 'board') rideMesh.position.y = -0.02; }
  $('bRide').classList.toggle('on', riding); $('bRide').style.background = riding ? '#ffc93c' : '';
}
$('bRide').onclick = () => { ensureAudio(); setRide(!riding); sfx('click'); toast(riding ? (GL.ride === 'car' ? 'انطلقوا بالسيارة!' : 'على اللوح الطائر!') : 'نزلتم من المركبة.', 1.6); };
TICKS.push(dt => {
  if (riding && rideOn !== S.cur) setRide(true);
  if (rideMesh && GL.ride === 'board') rideMesh.position.y = 0.02 + Math.sin(performance.now() / 250) * 0.04;
});

/* ---------------------------------------------------------------- الوقت والحجم والطيران */
const TIMES = {
  sunset: { top: 0xe9783f, bot: 0xffd29a, fog: 0xf4b98a, hemi: 0xffd8b0, ground: 0x6a5a3a, hemiI: 0.55, sun: 0xffa060, sunI: 0.7 },
  night: { top: 0x070d2e, bot: 0x22346a, fog: 0x18234a, hemi: 0x8aa0e0, ground: 0x202a3a, hemiI: 0.32, sun: 0x9ab8ff, sunI: 0.22 }
};
const _applyPalette = applyPalette; let basePal = null;
applyPalette = function (p) { basePal = p; const o = TIMES[MOD.time]; _applyPalette(o ? Object.assign({}, p, o, { near: (p.near || 55) * 0.8 }) : p); };
const refreshTime = () => { if (basePal) applyPalette(basePal); };
const SIZES = { small: 0.5, normal: 1, giant: 1.8 };
let sizeNow = 1;
TICKS.push(() => {
  const s = SIZES[MOD.size] || 1;
  if (s !== sizeNow) {
    sizeNow = s;
    for (const k of ORDER) { const K = kids[k]; K.m.root.scale.setScalar(s); K.b.h = KIDS[k].h * s; K.b.hw = (k === 'taim' ? 0.26 : 0.3) * Math.min(s, 1.3); while (boxHits(K.b.p.x, K.b.p.y, K.b.p.z, K.b.hw, K.b.h) && K.b.p.y < HG) K.b.p.y += 1; }
    camS.dist = clamp((WORLD.build ? 6 : 7.5) * Math.max(0.7, s), 3, 14);
  }
  const fb = $('tFly'); if (fb) fb.classList.toggle('hide', !(MOD.fly && !WORLD.build && isTouch));
});
function setFlyAny(on) {
  const b = kids[S.cur].b; b.fly = on; b.v.y = 0;
  $('tDown').classList.toggle('hide', !on); $('tJump').textContent = on ? 'صعود' : 'قفز'; $('tFly').classList.toggle('on', on);
  if (WORLD.build && $('btFly')) $('btFly').classList.toggle('on', on);
}
$('tFly').addEventListener('pointerdown', e => { e.preventDefault(); if (started) { setFlyAny(!kids[S.cur].b.fly); toast(kids[S.cur].b.fly ? 'طيران! صعود ونزول بالأزرار.' : 'عدتم إلى المشي.', 1.6); } });
let tpMode = false;
window.onExtraKey = e => {
  if (!WORLD.build && e.code === 'KeyF' && MOD.fly) setFlyAny(!kids[S.cur].b.fly);
  if (e.code === 'KeyR' && GL.ride && owns(GL.ride)) $('bRide').onclick();
};
$('mini').addEventListener('pointerdown', e => {
  if (!tpMode || !started) return; e.stopPropagation();
  const r = $('mini').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, z = (e.clientY - r.top) / r.height * D;
  const b = kids[S.cur].b; b.p.set(x, topY(x, z) + 0.2, z); b.v.set(0, 0, 0); kids[S.cur].safe.copy(b.p);
  tpMode = false; $('mini').classList.remove('tp'); sfx('boing'); toast('انتقال فوري!', 1.4);
});

/* ---------------------------------------------------------------- لوحة كلمة السر */
let kpVal = '', kpThen = null;
function askPass(then) {
  if (sessionStorage.getItem('aat_modok') === '1') return then();
  kpVal = ''; kpThen = then; $('kpD').textContent = ''; show('kpS');
}
$('kpG').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, 'ok'].map(k => `<button class="${k === 'ok' ? 'gold' : k === 'x' ? 'coral' : 'ghost'}" data-k="${k}">${k === 'ok' ? 'دخول' : k === 'x' ? 'مسح' : k}</button>`).join('');
$('kpG').querySelectorAll('button').forEach(b => b.onclick = () => {
  const k = b.dataset.k;
  if (k === 'x') kpVal = kpVal.slice(0, -1);
  else if (k === 'ok') {
    if (kpVal === MOD_PASS) { try { sessionStorage.setItem('aat_modok', '1'); } catch (e) { } hide('kpS'); sfx('win'); const f = kpThen; kpThen = null; f && f(); return; }
    sfx('wrong'); kpVal = ''; $('kpD').textContent = 'خطأ'; return;
  } else if (kpVal.length < 8) kpVal += k;
  $('kpD').textContent = '•'.repeat(kpVal.length);
});
$('kpX').onclick = () => { hide('kpS'); kpThen = null; };

/* ---------------------------------------------------------------- قائمة القوى الخارقة */
let modBack = null, sure = {};
function openMods(back) { modBack = back; askPass(() => { if (back) hide(back); renderMods(); show('modS'); paused = true; }); }
function renderMods() {
  const tg = (k, n) => `<div class="mrow">${n}<button class="tg ${MOD[k] ? 'on' : ''}" data-t="${k}">${MOD[k] ? 'مُفعّل' : 'متوقّف'}</button></div>`;
  const ch = (k, n, opts) => `<div class="mrow">${n}<div class="opts">${opts.map(([v, l]) => `<button class="ghost ${MOD[k] === v ? 'on' : ''}" data-c="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const inWorld = started && WORLD;
  const hasM = inWorld && WORLD.missions && WORLD.missions[S.m];
  $('modB').innerHTML =
    tg('energy', 'حياة لا تنتهي (الطاقة لا تنقص)') + tg('coins', 'عملات لا نهائية (المتجر مجاني)') + tg('fly', 'الطيران في كل العوالم') +
    tg('ghost', 'المرور من الجدران') + tg('allAb', 'كل القدرات لكل الأبطال') +
    `<div class="mrow">فتح كل العوالم<button class="tg ${GL.unlockAll ? 'on' : ''}" data-u="1">${GL.unlockAll ? 'مُفعّل' : 'متوقّف'}</button></div>` +
    ch('speed', 'السرعة', [[1, 'عادية'], [1.6, 'سريعة'], [2.4, 'خارقة']]) +
    ch('jump', 'القفز', [[1, 'عادي'], [1.5, 'عالٍ'], [2.1, 'خارق']]) +
    ch('size', 'حجم الأبطال', [['small', 'صغير'], ['normal', 'عادي'], ['giant', 'عملاق']]) +
    ch('time', 'الوقت', [['day', 'نهار'], ['sunset', 'غروب'], ['night', 'ليل']]) +
    (inWorld ? `<div class="mh">أدوات سريعة</div><div class="tools">
      ${hasM ? '<button data-a="goal">الذهاب إلى هدف المهمة</button><button data-a="skip" class="gold">إكمال المهمة الحالية</button>' : ''}
      <button data-a="tp" class="ghost">انتقال بالضغط على الخريطة</button>
      <button data-a="summon" class="ghost">استدعاء حيوان</button>
      <button data-a="resetW" class="coral">${sure.resetW ? 'اضغط للتأكيد' : 'إعادة ضبط هذا العالم'}</button>
      <button data-a="resetAll" class="coral">${sure.resetAll ? 'متأكد؟ اضغط مرة أخرى' : 'إعادة ضبط كل اللعبة'}</button>
    </div>` : '<p style="font:600 13px Cairo;color:#5a6870;text-align:center;margin-top:12px">الأدوات السريعة تظهر داخل العوالم.</p>');
  $('modB').querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const k = b.dataset.t; MOD[k] = !MOD[k]; saveMods(); sfx('click');
    if (started && k === 'fly' && !MOD.fly && !WORLD.build) setFlyAny(false);
    if (started && k === 'ghost' && !MOD.ghost) { const bb = kids[S.cur].b; if (!WORLD.build && !MOD.fly) setFlyAny(false); while (boxHits(bb.p.x, bb.p.y, bb.p.z, bb.hw, bb.h) && bb.p.y < HG) bb.p.y += 1; }
    if (started && k === 'ghost' && MOD.ghost) setFlyAny(true);
    if (k === 'coins') { if (started) redress(); }
    renderMods();
  });
  $('modB').querySelectorAll('[data-u]').forEach(b => b.onclick = () => { GL.unlockAll = !GL.unlockAll; saveGlobal(); sfx('click'); renderMods(); });
  $('modB').querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    const k = b.dataset.c, v = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; MOD[k] = v; saveMods(); sfx('click');
    if (k === 'time') refreshTime(); renderMods();
  });
  $('modB').querySelectorAll('[data-a]').forEach(b => b.onclick = () => tool(b.dataset.a));
}
const SUMMON = ['rabbit', 'fox', 'deer', 'penguin', 'chick', 'camel', 'calf', 'bunny']; let sumI = 0;
function tool(a) {
  const K = kids[S.cur], b = K.b;
  if (a === 'goal') { const t = WORLD.missions[S.m].tgt(); if (t) { b.p.set(t[0] + 1.2, Math.max(t[1], topY(t[0] + 1.2, t[2])) + 0.3, t[2]); b.v.set(0, 0, 0); closeMods(); toast('وصلتم إلى هدف المهمة!', 1.8); } }
  else if (a === 'skip') {
    const ms = WORLD.missions; if (!ms[S.m]) return;
    S.score += ms[S.m].reward || 0; S.m++; save(); closeMods(); updateMissionUI(); sfx('win'); confetti();
    toast(S.m >= ms.length ? 'اكتملت كل المهام!' : 'تم إكمال المهمة. المهمة التالية: ' + ms[S.m].t, 2.6);
    if (S.m >= ms.length) WORLD.onComplete && WORLD.onComplete(); else WORLD.afterMission && WORLD.afterMission(S.m);
  }
  else if (a === 'tp') { tpMode = true; $('mini').classList.add('tp'); closeMods(); toast('المس أي مكان في الخريطة الصغيرة.', 2.4); }
  else if (a === 'summon') { const k = SUMMON[sumI++ % SUMMON.length]; addAnimal(k, b.p.x + Math.sin(K.face) * 2.5, b.p.z + Math.cos(K.face) * 2.5, 3); sfx('item'); toast('ظهر حيوان جديد!', 1.4); }
  else if (a === 'resetW' || a === 'resetAll') {
    if (!sure[a]) { sure[a] = 1; renderMods(); return; }
    sure = {};
    if (a === 'resetW') { if (WORLD.build) WORLD.clear(); else store.del(saveKey(WID)); }
    else { try { Object.keys(localStorage).filter(k => k.startsWith('aat_')).forEach(k => localStorage.removeItem(k)); } catch (e) { } }
    started = false; location.hash = a === 'resetAll' ? '' : location.hash; location.reload();
  }
}
function closeMods() { hide('modS'); sure = {}; if (modBack) { show(modBack); if (modBack === 'title') renderHub(); } else paused = false; modBack = null; }
$('modX').onclick = () => { closeMods(); if (started && !$('pause').classList.contains('hide')) paused = true; };
$('bModH').onclick = () => openMods('title');
$('bModP').onclick = () => openMods('pause');

/* ---------------------------------------------------------------- المتجر */
let shCat = 'hat', shKid = 'adam', shBack = null;
function openShop(back) { shBack = back; if (back) hide(back); shKid = S.cur || GL.cur || 'adam'; renderShop(); show('shopS'); paused = true; }
function renderShop() {
  const bal = balance();
  $('shW').textContent = bal === Infinity ? 'لا نهائي' : bal;
  $('shT').innerHTML = CATS.map(([c, n]) => `<button class="ghost ${c === shCat ? 'on' : ''}" data-c="${c}">${n}</button>`).join('');
  $('shT').querySelectorAll('button').forEach(b => b.onclick = () => { shCat = b.dataset.c; renderShop(); });
  $('shK').classList.toggle('hide', !WEAR[shCat]);
  $('shK').innerHTML = ORDER.map(k => `<button class="${k === shKid ? 'gold' : 'ghost'}" data-k="${k}">${KIDS[k].name}</button>`).join('');
  $('shK').querySelectorAll('button').forEach(b => b.onclick = () => { shKid = b.dataset.k; renderShop(); });
  const eq = GL.eq[shKid] || (GL.eq[shKid] = {});
  $('shG').innerHTML = SHOP.filter(x => x.cat === shCat).map(x => {
    const own = owns(x.id);
    let btn, cls = 'gold';
    if (!own) { btn = `شراء (${x.p})`; cls = bal >= x.p ? 'gold' : 'ghost'; }
    else if (WEAR[x.cat]) { btn = eq[x.cat] === x.id ? 'نزع' : 'ارتداء'; cls = eq[x.cat] === x.id ? 'coral' : ''; }
    else if (x.cat === 'pet') { btn = GL.pet === x.id ? 'إبعاد' : 'مرافقة'; cls = GL.pet === x.id ? 'coral' : ''; }
    else if (x.cat === 'ride') { btn = GL.ride === x.id ? 'مختارة' : 'اختيار'; cls = GL.ride === x.id ? 'coral' : ''; }
    else btn = 'تملكه';
    const sw = x.b ? `<img class="sw" alt="" src="${tileIcon(x.b, 46)}">` : `<i class="sw" style="background:${x.c}"></i>`;
    return `<div class="si">${sw}<span>${x.n}</span>${own ? '<span class="pr" style="color:#2b7a34">لديك</span>' : `<span class="pr">${x.p} عملة</span>`}<button class="${cls}" data-i="${x.id}">${btn}</button></div>`;
  }).join('');
  $('shG').querySelectorAll('button').forEach(b => b.onclick = () => shopAct(SHOP.find(x => x.id === b.dataset.i)));
}
function shopAct(x) {
  const eq = GL.eq[shKid];
  if (!owns(x.id)) {
    if (balance() < x.p) { sfx('wrong'); toast('العملات لا تكفي. اجمعوا المزيد في المغامرات!', 2); return; }
    GL.own[x.id] = 1; if (!MOD.coins) GL.spent += x.p; sfx('star'); toast('اشتريتم: ' + x.n, 1.6);
    if (WEAR[x.cat]) eq[x.cat] = x.id; else if (x.cat === 'pet') GL.pet = x.id; else if (x.cat === 'ride') GL.ride = x.id;
  } else if (WEAR[x.cat]) eq[x.cat] = eq[x.cat] === x.id ? null : x.id;
  else if (x.cat === 'pet') GL.pet = GL.pet === x.id ? null : x.id;
  else if (x.cat === 'ride') GL.ride = x.id;
  if (MOD.coins) GL.own[x.id] = 1;
  saveGlobal(); sfx('click'); if (started) { redress(); updateRideBtn(); if (riding) setRide(true); }
  renderShop();
}
function updateRideBtn() { $('bRide').classList.toggle('hide', !(GL.ride && owns(GL.ride))); }
$('shX').onclick = () => { hide('shopS'); if (shBack) { show(shBack); if (shBack === 'title') renderHub(); } else paused = false; shBack = null; };
$('bShopH').onclick = () => openShop('title');
$('bShopP').onclick = () => openShop('pause');
TICKS.push(() => { if (!TICKS.ready) { TICKS.ready = 1; updateRideBtn(); if (MOD.ghost) setFlyAny(true); } });
