/* =====================================================================
   اللعب الجماعي في عالم البناء: جهاز يفتح غرفة برقم من 4 أرقام،
   والأجهزة الأخرى تدخلها بنفس الرقم (اتصال مباشر بين الأجهزة عبر PeerJS)
   ===================================================================== */
'use strict';
(() => {
const PREFIX = 'aat-omar-adventures-';
const MP = window.MP = { role: null, code: null, peer: null, conns: [], host: null, id: Math.random().toString(36).slice(2, 9), av: {}, count: 1 };
const peerOpts = () => (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? { host: location.hostname, port: 9000, path: '/aat', debug: 0 } : { debug: 0 };

document.body.insertAdjacentHTML('beforeend', `
<style>
#mpChip{position:fixed;top:calc(118px + var(--st));right:calc(10px + var(--sr));background:#ff6b4a;color:#fff;border-radius:12px;padding:3px 12px;font:800 14px Cairo;z-index:3;box-shadow:0 3px 0 rgba(0,0,0,.2);pointer-events:none}
@media(max-width:700px){#mpChip{top:calc(70px + var(--st))}}
.mpcode{font:800 52px Cairo;letter-spacing:10px;text-align:center;direction:ltr;color:#c4442a}
.mpst{text-align:center;font:700 15px Cairo;color:#2b5a7a;min-height:24px;margin:6px 0}
.mpsec{background:#f3f8fa;border-radius:16px;padding:12px;margin-top:10px;text-align:center}
.mpsec h3{font-size:20px;margin-bottom:8px;color:#2b7a34}
</style>
<div id="mpChip" class="hide"></div>
<div id="mpS" class="scr hide" style="background:rgba(10,40,60,.55)"><div class="card xcard" style="max-width:520px">
  <h2>اللعب الجماعي</h2>
  <div id="mpB"></div>
  <div class="mpst" id="mpSt"></div>
  <p style="text-align:center;font:600 13px Cairo;color:#5a6870;margin:6px 0 0">كل الأجهزة يجب أن تكون متصلة بالإنترنت، والأفضل أن تكون على نفس شبكة الواي فاي في البيت. حتى 5 لاعبين في العالم نفسه.</p>
  <div class="row2"><button class="gold" id="mpX">إغلاق</button></div>
</div></div>`);
document.querySelector('#hubBtns').insertAdjacentHTML('afterbegin', '<button class="coral" id="bMpH">لعب جماعي</button>');

let back = null, codeIn = '';
const st = t => { $('mpSt').textContent = t || ''; };
function open(b) { back = b; if (b) hide(b); codeIn = ''; render(); st(''); show('mpS'); paused = true; }
function close() { hide('mpS'); if (back) { show(back); if (back === 'title') renderHub(); } else paused = false; back = null; }
$('mpX').onclick = close;
$('bMpH').onclick = () => open('title');

function render() {
  const inBuild = started && WORLD && WORLD.build, slot = inBuild ? BUILD_API.slot() : -1;
  let h = '';
  if (MP.role) {
    h = `<div class="mpsec"><h3>${MP.role === 'host' ? 'غرفتكم مفتوحة' : 'أنتم في غرفة صديق'}</h3><div class="mpcode">${MP.code}</div>
      <p style="font:700 15px Cairo;margin:4px 0">عدد اللاعبين الآن: ${MP.count}</p>
      ${MP.role === 'host' ? '<p style="font:600 14px Cairo;margin:0">على الأجهزة الأخرى: لعب جماعي ← ادخل غرفة ← اكتبوا هذا الرقم.</p>' : ''}
      <div class="row2"><button class="coral" id="mpLeave">${MP.role === 'host' ? 'إغلاق الغرفة' : 'الخروج من الغرفة'}</button></div></div>`;
  } else {
    h = `<div class="mpsec"><h3>افتح غرفة جديدة</h3>
      <p style="font:600 14px Cairo;margin:0 0 8px">يلعب أصدقاؤك في عالمك ويبنون معك، ويُحفظ البناء عندك.</p>
      <div class="row2" style="margin-top:4px">${inBuild && slot > 0 ? `<button class="gold" data-host="${slot}">افتح غرفة لهذا العالم</button>` : [1, 2, 3].map(n => `<button class="gold" data-host="${n}">من عالمي ${n}</button>`).join('')}</div></div>
      <div class="mpsec"><h3>ادخل غرفة صديق</h3><div class="kpd" id="mpCode"></div>
      <div class="kp" id="mpKp">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, 'ok'].map(k => `<button class="${k === 'ok' ? 'gold' : k === 'x' ? 'coral' : 'ghost'}" data-k="${k}">${k === 'ok' ? 'دخول' : k === 'x' ? 'مسح' : k}</button>`).join('')}</div></div>`;
  }
  $('mpB').innerHTML = h;
  $('mpB').querySelectorAll('[data-host]').forEach(b => b.onclick = () => {
    const n = +b.dataset.host;
    if (inBuild && slot === n) { startHost(); return; }
    intent({ role: 'host' }); ensureAudio(); pickHero(() => go('build' + n));
  });
  $('mpB').querySelectorAll('#mpKp button').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (k === 'x') codeIn = codeIn.slice(0, -1);
    else if (k === 'ok') { if (codeIn.length !== 4) { st('رقم الغرفة 4 أرقام.'); sfx('wrong'); return; } intent({ role: 'guest', code: codeIn }); ensureAudio(); pickHero(() => go('buildmp')); return; }
    else if (codeIn.length < 4) codeIn += k;
    $('mpCode').textContent = codeIn; sfx('click');
  });
  const lv = $('mpLeave'); if (lv) lv.onclick = leave;
}
function intent(o) { try { sessionStorage.setItem('aat_mp', JSON.stringify(o)); } catch (e) { } }
function takeIntent() { try { const o = JSON.parse(sessionStorage.getItem('aat_mp') || 'null'); sessionStorage.removeItem('aat_mp'); return o; } catch (e) { return null; } }

/* ---------------------------------------------------------------- الاتصال */
function fail(msg) { st(msg); toast(msg, 3.2); sfx('wrong'); }
function chip() {
  const c = $('mpChip'); if (!MP.role) { c.classList.add('hide'); return; }
  c.textContent = `غرفة ${MP.code} · ${MP.count} لاعبين`; c.classList.remove('hide');
  if (!$('mpS').classList.contains('hide')) render();
}
function startHost() {
  if (typeof Peer === 'undefined') { fail('تعذّر تحميل أداة اللعب الجماعي.'); return; }
  const code = String(1000 + Math.floor(Math.random() * 9000));
  st('جاري فتح الغرفة...');
  const peer = new Peer(PREFIX + code, peerOpts());
  peer.on('open', () => { MP.peer = peer; MP.role = 'host'; MP.code = code; MP.count = 1; chip(); render(); st(''); sfx('win'); toast('غرفتكم رقم ' + code + '. اكتبوه في الأجهزة الأخرى!', 4); });
  peer.on('error', e => { if (e.type === 'unavailable-id') { peer.destroy(); startHost(); } else if (!MP.role) { peer.destroy(); fail('تعذّر فتح الغرفة. تأكدوا من الإنترنت وحاولوا مرة أخرى.'); } });
  peer.on('connection', c => {
    c.on('open', () => {
      if (MP.conns.length >= 4) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      MP.conns.push(c);
      const all = BUILD_API.allEdits();
      for (let i = 0; i < all.length || i === 0; i += 4000) c.send({ t: 'world', e: all.slice(i, i + 4000), last: i + 4000 >= all.length });
      count();
    });
    c.on('data', d => hostData(c, d));
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
}
function count() { MP.count = MP.conns.length + 1; for (const c of MP.conns) c.send({ t: 'n', c: MP.count }); chip(); }
function drop(c) {
  const i = MP.conns.indexOf(c); if (i < 0) return; MP.conns.splice(i, 1);
  if (c.pid) { removeAv(c.pid); for (const o of MP.conns) o.send({ t: 'bye', id: c.pid }); toast(c.pname ? c.pname + ' خرج من الغرفة.' : 'خرج لاعب من الغرفة.', 2); }
  count();
}
function relay(from, d) { for (const o of MP.conns) if (o !== from && o.open) o.send(d); }
function hostData(c, d) {
  if (!d || !d.t) return;
  if (d.t === 'ed') { BUILD_API.applyRemote(d.l); relay(c, d); }
  else if (d.t === 'p') { if (!c.pid) { c.pid = d.id; c.pname = KIDS[d.w] ? KIDS[d.w].name : ''; toast((c.pname || 'لاعب') + ' دخل الغرفة!', 2.2); sfx('star'); } avatar(d); relay(c, d); }
}
function startGuest(code) {
  if (typeof Peer === 'undefined') { fail('تعذّر تحميل أداة اللعب الجماعي.'); return; }
  toast('جاري الدخول إلى الغرفة ' + code + '...', 3);
  const peer = new Peer(peerOpts()); MP.peer = peer; let got = false;
  peer.on('open', () => {
    const c = peer.connect(PREFIX + code, { reliable: true });
    c.on('open', () => { MP.host = c; MP.role = 'guest'; MP.code = code; chip(); });
    c.on('data', d => {
      if (!d || !d.t) return;
      if (d.t === 'world') { BUILD_API.applyRemote(d.e); if (d.last && !got) { got = true; sfx('win'); toast('دخلتم الغرفة ' + code + '! ابنوا معاً.', 3); buildMiniBase(); } }
      else if (d.t === 'ed') BUILD_API.applyRemote(d.l);
      else if (d.t === 'p') avatar(d);
      else if (d.t === 'bye') removeAv(d.id);
      else if (d.t === 'n') { MP.count = d.c; chip(); }
      else if (d.t === 'full') fail('الغرفة ممتلئة (5 لاعبين).');
    });
    c.on('close', () => { if (MP.role) { toast('انتهت الغرفة. عودوا إلى الخريطة أو ادخلوا غرفة أخرى.', 4); cleanup(); } });
    setTimeout(() => { if (!MP.host) { fail('لم نجد الغرفة رقم ' + code + '. تأكدوا من الرقم وأن الغرفة مفتوحة.'); try { peer.destroy(); } catch (e) { } } }, 15000);
  });
  peer.on('error', e => { if (e.type === 'peer-unavailable') { fail('لا توجد غرفة بالرقم ' + code + '.'); MP.host = null; } else if (!MP.role) fail('تعذّر الاتصال. تأكدوا من الإنترنت.'); });
}
function cleanup() { MP.role = null; MP.host = null; MP.conns = []; MP.count = 1; for (const id in MP.av) removeAv(id); chip(); }
function leave() {
  const wasGuest = MP.role === 'guest';
  try { MP.peer && MP.peer.destroy(); } catch (e) { } MP.peer = null; cleanup(); close();
  if (wasGuest) go(''); else toast('أُغلقت الغرفة.', 2);
}
BUILD_API.onLocal = list => {
  if (!MP.role) return;
  const d = { t: 'ed', l: list };
  if (MP.role === 'host') relay(null, d); else if (MP.host && MP.host.open) MP.host.send(d);
};

/* ---------------------------------------------------------------- شخصيات اللاعبين الآخرين */
function label(text, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.moveTo(20, 6); x.arcTo(250, 6, 250, 58, 18); x.arcTo(250, 58, 6, 58, 18); x.arcTo(6, 58, 6, 6, 18); x.arcTo(6, 6, 250, 6, 18); x.fill();
  x.fillStyle = col; x.font = '800 36px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(1.6, 0.4, 1); return s;
}
function avatar(d) {
  let a = MP.av[d.id];
  if (!a || a.w !== d.w) {
    if (a) removeAv(d.id);
    const m = makeKid(d.w); m.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(m.root);
    const lb = label(KIDS[d.w].name, KIDS[d.w].color); lb.position.y = (d.w === 'taim' ? 1.25 : 2.0); m.root.add(lb);
    a = MP.av[d.id] = { m, w: d.w, p: new THREE.Vector3(d.x, d.y, d.z), tp: new THREE.Vector3(), f: d.f, walk: 0, eq: '' };
  }
  a.tp.set(d.x, d.y, d.z); a.f = d.f; a.fly = d.fl; a.last = performance.now();
  const eqs = JSON.stringify(d.eq || {});
  if (eqs !== a.eq) { a.eq = eqs; const keep = GL.eq[d.w]; GL.eq[d.w] = d.eq || {}; dressKid(a.m, d.w); GL.eq[d.w] = keep; }
}
function removeAv(id) { const a = MP.av[id]; if (!a) return; scene.remove(a.m.root); delete MP.av[id]; }
let sendT = 0;
TICKS.push((dt) => {
  if (!MP.ready) { MP.ready = 1; const it = takeIntent(); if (it && WORLD.build) { if (it.role === 'host' && BUILD_API.slot() > 0) startHost(); else if (it.role === 'guest' && BUILD_API.slot() === 0) startGuest(it.code); } else if (WORLD.build && BUILD_API.slot() === 0) toast('للعب مع إخوتك: اضغط «لعب جماعي» وادخل رقم الغرفة.', 4); }
  const now = performance.now();
  for (const id in MP.av) {
    const a = MP.av[id], r = a.m.root;
    if (now - a.last > 8000) { removeAv(id); continue; }
    const mv = a.p.distanceTo(a.tp); a.p.lerp(a.tp, Math.min(1, dt * 10)); if (mv > 8) a.p.copy(a.tp);
    r.position.copy(a.p);
    let df = a.f - r.rotation.y; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI; r.rotation.y += df * Math.min(1, dt * 10);
    a.walk += dt * (mv > 0.05 ? 10 : 0); const sw = mv > 0.05 ? Math.sin(a.walk) * 0.7 : 0, P = a.m.P;
    P.legL.rotation.x = sw; P.legR.rotation.x = -sw; P.armL.rotation.x = a.fly ? -1.2 : -sw * 0.8; P.armR.rotation.x = a.fly ? -1.2 : sw * 0.8;
  }
  if (!MP.role || !started) return;
  sendT += dt; if (sendT < 0.1) return; sendT = 0;
  const K = kids[S.cur], b = K.b;
  const d = { t: 'p', id: MP.id, w: S.cur, x: +b.p.x.toFixed(2), y: +b.p.y.toFixed(2), z: +b.p.z.toFixed(2), f: +K.face.toFixed(2), fl: !!b.fly, eq: GL.eq[S.cur] || {} };
  if (MP.role === 'host') relay(null, d); else if (MP.host && MP.host.open) MP.host.send(d);
});
// زر «لعب جماعي» داخل عالم البناء
setTimeout(() => { const b = $('btMp'); if (b) b.onclick = () => open(null); }, 0);
// على الخريطة الصغيرة: نقاط اللاعبين الآخرين
const _drawMini = drawMini;
drawMini = function () { _drawMini(); for (const id in MP.av) { const a = MP.av[id]; mctx.fillStyle = KIDS[a.w].color; mctx.fillRect(a.p.x - 1.5, a.p.z - 1.5, 3, 3); } };
})();
