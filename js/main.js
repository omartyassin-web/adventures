/* =====================================================================
   خريطة العوالم + تشغيل اللعبة
   ===================================================================== */
'use strict';
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
const HUB_ORDER = ['island', 'desert', 'snow', 'build'];
const BAND = { island: '#3faa4a', desert: '#e0a44a', snow: '#7fc4ec', build: '#c69257' };
const reqHash = location.hash.slice(1);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); }, true);

function go(id) {           // move to another world (fresh page build of that world)
  save(); WORLD.autosave && WORLD.autosave();
  location.hash = id; location.reload();
}
function renderHub() {
  const cards = HUB_ORDER.map(id => {
    const w = WORLDS[id], un = worldUnlocked(id);
    let pr = '', btn = '';
    if (w.build) {
      btn = `<div class="slots">${[1, 2, 3].map(n => `<button data-go="build${n}">عالمي ${n}${w.slotInfo(n) ? ' (' + w.slotInfo(n) + ')' : ''}</button>`).join('')}</div>`;
      pr = 'عالم حرّ: ابنِ واهدم كما تحب';
    } else {
      const s = store.get(saveKey(id)), m = s ? Math.min(s.m, w.missions.length) : 0;
      pr = s ? `المهام ${m} من ${w.missions.length} · نجوم ${s.inv ? s.inv.stars : 0}` + (m >= w.missions.length ? ' · مكتمل' : '') : `${w.missions.length} مهام`;
      btn = un ? `<button class="gold" data-go="${id}">${s ? 'متابعة' : 'ابدأ'}</button>` : `<button disabled>يُفتح بعد ${WORLDS[w.needs].title}</button>`;
    }
    return `<div class="wc ${un ? '' : 'lock'}"><div class="band" style="background:${BAND[id]}"></div><h3>${w.title}</h3><p>${w.desc}</p><div class="pr">${pr}</div>${btn}</div>`;
  }).join('');
  const village = `<div class="wc"><div class="band" style="background:linear-gradient(90deg,#42c653,#f7bd49,#ab63e8)"></div><h3>قرية الأبطال</h3><p>عالم مغامرات ثلاثي الأبعاد بألوان زاهية، نافورة وبحيرة وبلورات وقدرات خاصة للأبطال.</p><div class="pr">عالم جديد · مهمة البلورات الخمس</div><button class="gold" id="bVillage">استكشف القرية</button></div>`;
  const magicIsland = `<div class="wc"><div class="band" style="background:linear-gradient(90deg,#16b894,#e9b64f,#8f63d5)"></div><h3>الجزيرة السحرية</h3><p>مغامرة جديدة برسوميات محسّنة وثلاثة أبطال، من وادي البلورات إلى القلعة السحرية.</p><div class="pr">٧ مراحل · تطوير رسوميات الوادي</div><button class="gold" id="bMagicIsland">ابدأ المراحل السبع</button></div>`;
  $('worlds').innerHTML = magicIsland + village + cards;
  $('bMagicIsland').onclick = () => {
    if (location.protocol === 'file:') { alert('اتصل بالإنترنت وافتح اللعبة من جديد لتشغيل الجزيرة السحرية.'); return; }
    if (started) { save(); WORLD.autosave && WORLD.autosave(); }
    location.href = './js/magic-island/index.html';
  };
  $('bVillage').onclick = () => { if (started) { save(); WORLD.autosave && WORLD.autosave(); } location.href = './js/village.html'; };
  $('worlds').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { ensureAudio(); pickHero(() => { const id = b.dataset.go; if (id === 'island' && WID === 'island') enterWorld(); else go(id); }); });
  $('heroName').textContent = GL.cur ? KIDS[GL.cur].name : 'اختر';
  $('bUnlock').classList.toggle('hide', !!GL.unlockAll || HUB_ORDER.every(worldUnlocked));
}
let picked = 'adam', afterPick = null;
function pickHero(cb, force) {
  if (GL.cur && !force) return cb();
  afterPick = cb; picked = GL.cur || 'adam'; renderSelect(); hide('title'); show('sel');
}
function renderSelect() {
  $('kids').innerHTML = ORDER.map(k => `<div class="kid ${k === picked ? 'on' : ''}" data-k="${k}" role="button" tabindex="0"><img alt="${KIDS[k].name}" src="${portraits[k]}"><h3 style="color:${KIDS[k].color}">${KIDS[k].name}</h3><p>${KIDS[k].age} سنوات. ${KIDS[k].desc}</p><span class="ab">${KIDS[k].ability}</span></div>`).join('');
  $('kids').querySelectorAll('.kid').forEach(el => { el.onclick = () => { picked = el.dataset.k; renderSelect(); }; el.onkeydown = e => { if (e.key === 'Enter') { picked = el.dataset.k; renderSelect(); } }; });
}
$('bGo').onclick = () => { GL.cur = picked; saveGlobal(); hide('sel'); const cb = afterPick; afterPick = null; if (cb) cb(); else { show('title'); renderHub(); } };
$('bBack1').onclick = () => { hide('sel'); show('title'); afterPick = null; };
$('bHero').onclick = () => pickHero(null, true);
$('bCine').onclick = () => show('cine');
$('bCineClose').onclick = () => hide('cine');
document.querySelectorAll('.film').forEach(b => b.onclick = () => { ensureAudio(); hide('cine'); playVideo(b.dataset.v, () => show('cine'), b.querySelector('span').textContent); });
$('bSndH').onclick = () => { ensureAudio(); setSound(!sound); $('bSndH').style.opacity = sound ? 1 : 0.5; };
$('bUnlock').onclick = () => { if ($('bUnlock').dataset.sure) { GL.unlockAll = true; saveGlobal(); renderHub(); } else { $('bUnlock').dataset.sure = 1; $('bUnlock').textContent = 'اضغط مرة أخرى للتأكيد'; } };
let helpBack = 'title';
$('bHelp1').onclick = () => { hide('title'); show('help'); helpBack = 'title'; };
$('bHelpOk').onclick = () => { hide('help'); show(helpBack); };
$('bHelp2').onclick = () => { hide('pause'); show('help'); helpBack = 'pause'; };
$('bPause').onclick = pause; $('bResume').onclick = resume; $('bInv').onclick = () => { if (!WORLD.build) toggleInv(); }; $('bInvClose').onclick = toggleInv;
$('bSnd').onclick = () => { ensureAudio(); setSound(!sound); }; $('bSnd2').onclick = () => { ensureAudio(); setSound(!sound); };
$('bMap').onclick = () => go('');
$('bRestart').onclick = () => { $('rText').textContent = WORLD.build ? 'هل تريد مسح كل ما بنيته في هذا العالم؟' : 'هل تريد حذف تقدّم هذا العالم والبدء من جديد؟'; show('rConfirm'); };
$('bNo').onclick = () => hide('rConfirm');
$('bYes').onclick = () => { if (WORLD.build) WORLD.clear(); else store.del(saveKey(WID)); started = false; location.reload(); };

function enterWorld() {
  hide('title'); hide('sel'); show('hud'); if (isTouch) show('touch');
  const saved = WORLD.build ? null : loadWorldSave(WID);
  S = saved || fresh(); S.cur = GL.cur || S.cur || 'adam';
  const sp = (S.pos && saved) ? S.pos : WORLD.spawn();
  for (const k of ORDER) {
    const K = kids[k], i = ORDER.indexOf(k);
    K.b.p.set(sp[0] + (k === S.cur ? 0 : (i - 1) * 1.1), sp[1] + 0.3, sp[2] + (k === S.cur ? 0 : -0.9));
    if (boxHits(K.b.p.x, K.b.p.y, K.b.p.z, K.b.hw, K.b.h)) K.b.p.set(sp[0], sp[1] + 0.3, sp[2]);
    K.b.v.set(0, 0, 0); K.safe.copy(K.b.p); K.face = Math.PI;
    K.m.root.visible = !WORLD.build || k === S.cur;
  }
  document.body.classList.toggle('building', !!WORLD.build);
  applyFlags(); renderParty(); updateMissionUI(); setSound(sound);
  camS.tYaw = camS.yaw = 0.2; camS.tPitch = 0.42; camS.dist = WORLD.build ? 6 : 7.5;
  camPos.set(sp[0], sp[1] + 6, sp[2] + 8);
  started = true; paused = false;
  if (WORLD.build) WORLD.intro();
  else if (!S.seenIntro) { S.seenIntro = true; save(); WORLD.intro(); }
  save();
}

function boot() {
  resize();
  let id = reqHash.startsWith('build') ? 'build' : WORLDS[reqHash] ? reqHash : null;
  if (id && !worldUnlocked(id)) id = null;
  WID = id || 'island'; WORLD = WORLDS[WID];
  applyPalette(WORLD.palette);
  WORLD.gen(); WORLD.setup();
  spawnKids(WORLD.spawn(), WORLD.outfit);
  buildMiniBase(); makePortraits();
  $('ver').textContent = 'الإصدار ' + GAME_VERSION;
  $('load').classList.add('hide');
  requestAnimationFrame(loop);
  if (id) { if (GL.cur) enterWorld(); else pickHero(enterWorld); }
  else { $('worlds').classList.remove('hide'); $('hubBtns').classList.remove('hide'); renderHub(); }
  window.__game = { get S() { return S; }, kids, SP, items, INTER, WORLDS, get WID() { return WID; }, tp: (x, y, z) => kids[S.cur].b.p.set(x, y, z), switchTo, collect, nextDialog, get dialogOpen() { return dialogOpen; }, solidAt, get, H, applyFlags, pets, NPC, enterWorld, go, camera, camS, dyn };
}
setTimeout(() => {
  if (!window.THREE) { $('load').textContent = 'تعذّر تحميل محرك الرسوم. تحقق من الاتصال وأعد المحاولة.'; return; }
  try { boot(); } catch (e) { console.error(e); $('load').textContent = 'حدث خطأ أثناء بناء العالم: ' + e.message; }
}, 30);
