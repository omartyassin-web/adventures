/* =====================================================================
   العالم 2: صحراء الأهرامات (5 مهام)
   ===================================================================== */
(() => {
const FL = [[22, 90, 9, 9, 5], [50, 58, 11, 9, 5], [82, 52, 11, 9, 5], [56, 22, 17, 9, 5], [56, 40, 5, 9, 3], [92, 90, 6, 9, 4]];
const PYR = { x: 56, z: 22, half: 12, y: 9 };
const PALMS = [[43, 52], [57, 52], [42, 63], [58, 66], [50, 49], [46, 68]];
let sunLight = null;

function gen() {
  allocWorld(112, 112, 4); setSeed(777);
  const cliff = new Uint8Array(W * D), water = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const dune = 3.5 * Math.abs(Math.sin(x * 0.11 + z * 0.04 + fbm(x * 0.03, z * 0.03) * 5));
    let h = 7.5 + dune + fbm(x * 0.08, z * 0.08) * 2;
    h = flattenList(FL, x, z, h);
    const de = Math.min(x, z, W - 1 - x, D - 1 - z);
    if (de < 9) { h = Math.max(h, 9 + (9 - de) * 2.6); cliff[x + z * W] = 1; }
    const k = x + z * W; hm[k] = Math.round(h);
    if (Math.hypot(x - 50, z - 58) <= 5) { hm[k] = 6; water[k] = 9; }
  }
  fillColumns((x, z, h, w) => cliff[x + z * W] || h >= 16 ? [B.SSTONE, B.SSTONE, B.SSTONE] : [B.SAND, B.SAND, B.SSTONE], water);
  // camp tents + campfire
  const tent = (x0, z0, a, b) => { const g = H(x0, z0); for (let k = 0; k < 3; k++) for (let z = z0 - 2 + k; z <= z0 + 2 - k; z++) for (let x = x0 - 2 + k; x <= x0 + 2 - k; x++) set(x, g + k, z, (x + z) % 2 ? a : b); set(x0, g + 3, z0, B.LOG); };
  tent(15, 86, B.WRED, B.WOOL); tent(22, 96, B.WBLUE, B.WOOL); tent(29, 85, B.WORANGE, B.WOOL);
  const cg = H(22, 89); set(21, cg, 89, B.LOG); set(23, cg, 89, B.LOG); set(22, cg, 89, B.LAMP);
  // palms + cacti
  for (const [x, z] of PALMS) tree(x, z, { palm: true });
  for (let i = 0; i < 160; i++) {
    const x = 10 + Math.floor(rnd() * 92), z = 10 + Math.floor(rnd() * 92);
    if (FL.some(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) < fr + 3)) continue;
    const g = H(x, z); if (get(x, g - 1, z) !== B.SAND || get(x, g, z) !== B.AIR) continue;
    const hh = 2 + Math.floor(rnd() * 2); for (let y = g; y < g + hh; y++) set(x, y, z, B.CACTUS);
  }
  // well
  for (let z = 63; z <= 65; z++) for (let x = 57; x <= 59; x++) if (!(x === 58 && z === 64)) set(x, 9, z, B.SSTONE);
  fill(58, 5, 64, 58, 8, 64, B.WATER); set(58, 4, 64, B.SSTONE);
  // village
  const hut = (x0, z0) => { const g = 9; fill(x0, g, z0, x0 + 4, g + 2, z0 + 4, B.MUD); fill(x0 + 1, g, z0 + 1, x0 + 3, g + 2, z0 + 3, B.AIR); fill(x0, g + 3, z0, x0 + 4, g + 3, z0 + 4, B.MUD); fill(x0 + 2, g, z0 + 4, x0 + 2, g + 1, z0 + 4, B.AIR); set(x0, g + 1, z0 + 2, B.AIR); set(x0 + 4, g + 1, z0 + 2, B.AIR); for (const [dx, dz] of [[0, 0], [4, 0], [0, 4], [4, 4]]) set(x0 + dx, g + 4, z0 + dz, B.MUD); };
  hut(75, 44); hut(85, 44); hut(75, 55); hut(85, 55);
  // pyramid
  for (let k = 0; k <= 11; k++) { const hf = PYR.half - k, y = PYR.y + k; for (let z = PYR.z - hf; z <= PYR.z + hf; z++) for (let x = PYR.x - hf; x <= PYR.x + hf; x++) { const edge = Math.max(Math.abs(x - PYR.x), Math.abs(z - PYR.z)) === hf; set(x, y, z, edge && k % 3 === 1 ? B.CARVED : B.SSTONE); } }
  set(PYR.x, 21, PYR.z, B.GOLD);
  fill(55, 9, 31, 57, 11, 34, B.AIR);            // entrance notch
  fill(55, 9, 26, 57, 11, 29, B.AIR);            // corridor
  fill(49, 9, 18, 63, 13, 25, B.AIR);            // great hall
  fill(49, 8, 18, 63, 8, 25, B.CARVED);
  fill(56, 9, 15, 56, 9, 17, B.AIR);             // narrow vent (Taim only)
  fill(53, 9, 13, 59, 11, 14, B.AIR);            // treasure room
  for (const z of [19, 22, 24]) { set(48, 11, z, B.CARVED); set(64, 11, z, B.CARVED); }
  set(48, 11, 21, B.TORCH); set(64, 11, 21, B.TORCH); set(52, 12, 17, B.TORCH); set(60, 12, 17, B.TORCH);
  // obelisk with colour order (top to bottom: yellow, red, blue, green)
  fill(56, 9, 40, 56, 15, 40, B.SSTONE); set(56, 14, 40, B.MY); set(56, 13, 40, B.MR); set(56, 12, 40, B.MB); set(56, 11, 40, B.MG); set(56, 16, 40, B.GOLD);
  // rocks near the lost calf
  for (const [x, z] of [[96, 86], [97, 87], [88, 95], [95, 95], [86, 86]]) { const g = H(x, z); fill(x, g, z, x, g + 1, z, B.STONE); }
}

function setup() {
  buildTerrain({ seaColor: 0xd9c08a, seaY: 7 }); makeClouds(6);
  sunLight = addTorchLight([22.5, 10.5, 89.5], 0xff9a3c, 1.0, 10);
  addTorchLight([56, 11.5, 21.5], 0xffb85a, 1.3, 14); addTorchLight([56, 10.5, 13.5], 0xffd37a, 0.9, 8);
  addNPC('herder', 'herder', 'العمّ سالم', [24.5, H(24, 92), 92.5], Math.PI);
  addNPC('granny', 'granny', 'الجدّة نور', [82.5, 9, 52.5], -Math.PI / 2);
  addPet({ id: 'calf', kind: 'calf', start: [92.5, H(92, 90), 90.5], home: [24.5, H(24, 92), 92.5], flagF: 'camelFollow', flagH: 'camelHome', label: 'ساعد الجمل الصغير', startLines: ['d_camel1'], homeLines: ['d_camel2', 'd_well'], homeOffset: [2.5, 1] });
  addPushable({ name: 'wellRock', cells: [[58, 9, 64], [58, 10, 64]], to: [61.5, 9, 67.5], flag: 'well', color: 0xb59a6a, okMsg: 'أزاح آدم الصخرة عن البئر!', onPush: () => setTimeout(() => say(['d_well_ok']), 900) });
  const door = new THREE.Group(); bx(door, 3, 3, 0.9, 0xd9bd7e, 0, 1.5, 0); bx(door, 0.6, 0.6, 0.95, 0x9c7d43, 0, 2, 0, false); door.position.set(56.5, 9, 30.5);
  const cells = []; for (let y = 9; y <= 11; y++) for (let x = 55; x <= 57; x++) cells.push([x, y, 30]);
  addWallDoor({ name: 'pyrDoor', cells, mesh: door, flag: 'pyr', lift: 3.2 });
  addPuzzle({ switches: [[50, 9, 37, 0x3d7ae0], [53, 9, 37, 0xffd23f], [59, 9, 37, 0x3fbf5a], [62, 9, 37, 0xe5484d]], order: [1, 3, 0, 2], flag: 'pyr', base: 0xc9ad6c, wrongMsg: 'ليس هذا الترتيب... انظروا إلى المسلّة!', solvedMsg: 'انفتح باب الهرم الكبير!', onSolve: () => setTimeout(() => say(['d_pyr']), 700) });
  PALMS.slice(0, 4).forEach(([x, z], i) => addItem('dates' + i, 'dates', x + 1.5, H(x + 1, z), z + 0.5));
  addItem('sun', 'crystal', 56.5, 9, 13.5, 0xffa62b);
  [[56.5, 22, 22.5], [77.5, 9, 46.5], [14.5, H(14, 97), 97.5], [70.5, H(70, 80), 80.5]].forEach((p, i) => addItem('star' + i, 'star', ...p));
  [[24, 84], [40, 60], [66, 50]].forEach(([x, z], i) => addItem('apple' + i, 'apple', x + 0.5, H(x, z), z + 0.5));
  const cp = [[28, 88], [32, 84], [36, 80], [40, 76], [44, 72], [48, 70], [54, 72], [60, 70], [64, 62], [68, 58], [72, 54], [78, 52], [86, 52], [82, 46], [80, 60], [70, 44], [66, 40], [62, 37], [50, 37], [56, 34],
    [92, 84], [88, 80], [84, 74], [96, 70], [20, 70], [16, 60], [30, 60], [26, 46], [40, 44], [72, 30], [86, 30], [36, 20], [76, 18], [52, 20, 9], [60, 20, 9], [52, 24, 9], [60, 24, 9]];
  addCoins(cp, true);
  addAnimal('camel', 16, 92, 4); addAnimal('camel', 30, 93, 4); addAnimal('rabbit', 44, 76, 6); addAnimal('rabbit', 70, 70, 6);
  addBirds(4, 56, 56, 60, 26);
  I2(() => NPC.herder.p, 2.6, 'تحدّث مع العمّ سالم', () => true, () => say(['d_hint' + Math.min(S.m, 5)]));
  I2(() => NPC.granny.p, 2.6, 'تحدّث مع الجدّة نور', () => true, () => {
    if (S.f.datesGiven) return say(['d_gr_ok2']);
    if (S.inv.dates >= 4) { S.f.datesGiven = true; S.inv.dates -= 4; S.score += 40; sfx('item'); save(); return say(['d_gr_ok1', 'd_gr_ok2']); }
    say(['d_gr_ask', ['granny', `معكم ${S.inv.dates} سلال من 4.`]]);
  });
  I2(() => [56.5, 9, 41.2], 2.4, 'اقرأ نقوش المسلّة', () => !S.f.pyr, () => say(['d_obelisk']));
  makeBeacon();
}

WORLDS.desert = {
  id: 'desert', title: 'صحراء الأهرامات', music: 'desert', needs: 'island', outfit: 'desert',
  desc: 'كثبان رملية وواحة ونخيل وهرم كبير فيه ممرّ سرّي. خمس مهام.',
  palette: { top: 0x5aa9e6, bot: 0xffe6b8, fog: 0xf1dcae, near: 60, far: 160, hemi: 0xfff4dc, ground: 0xd9b77a, hemiI: 0.8, sun: 0xfff1c8, sunI: 0.95 },
  gen, setup,
  spawn: () => [27.5, H(27, 89), 89.5],
  tunnels: [[56.5, 9, 18.3]],
  missions: [
    { t: 'الجمل الصغير قمر', d: 'جمل العمّ سالم الصغير هرب بين الكثبان. ابحثوا عنه وأعيدوه إلى المخيّم.', reward: 100, cheer: 'رائع! عاد قمر إلى المخيّم.', tgt: () => S.f.camelFollow ? NPC.herder.p.toArray() : pets[0].p.toArray(), done: () => S.f.camelHome },
    { t: 'البئر المغطّى', d: 'صخرة ضخمة تغطّي البئر قرب الواحة. آدم وحده يستطيع إزاحتها.', reward: 100, cheer: 'أحسنتم! شربت الجِمال من البئر.', tgt: () => [58.5, 9, 66], done: () => S.f.well },
    { t: 'سلال التمر', d: () => S.inv.dates >= 4 ? 'أعيدوا سلال التمر إلى الجدّة نور في القرية الطينية.' : `اجمعوا أربع سلال تمر من تحت النخيل (${S.inv.dates}/4) ثم أعيدوها للجدّة نور.`, reward: 120, cheer: 'ما أكرمكم! الجدّة نور أخبرتكم بسرّ الهرم.', tgt: () => S.inv.dates >= 4 ? NPC.granny.p.toArray() : nearestItem('dates'), done: () => S.f.datesGiven },
    { t: 'باب الهرم', d: 'اقرؤوا الألوان على المسلّة من الأعلى إلى الأسفل، ثم تضغط أسينات المكعّبات أمام الهرم بالترتيب نفسه.', reward: 150, cheer: 'عبقرية! انفتح باب الهرم الكبير.', tgt: () => distTo([56.5, 9, 41]) < 3 || S.f.readObelisk ? [56.5, 9, 37.5] : [56.5, 9, 41.5], done: () => S.f.pyr },
    { t: 'بلورة الشمس', d: 'ادخلوا الهرم. الممرّ إلى غرفة الكنز ضيّق جداً... تيم وحده يستطيع الزحف فيه!', reward: 300, cheer: 'وجدتم بلورة الشمس! أنتم أبطال الصحراء.', tgt: () => S.taken.sun ? null : [56.5, 9, 13.5], done: () => S.taken.sun }
  ],
  onCollect(it) {
    if (it.type === 'dates') { S.inv.dates++; sfx('item'); toast(`سلّة تمر! (${S.inv.dates}/4)`); }
    if (it.id === 'sun') { S.score += 200; sfx('magic'); say(['d_fin1', 'd_fin2', 'd_fin3']); }
  },
  invRows: () => [['plank', 'سلال التمر', S.inv.dates + ' / 4'], ['crys', 'بلورة الشمس', S.taken.sun ? 'معكم' : 'لم تُجمع بعد']],
  hud() { $('sExtra').innerHTML = `<i class="ico plank"></i>${S.inv.dates}/4`; },
  tick(dt, t) { if (sunLight) sunLight.intensity = 0.9 + Math.sin(t * 9) * 0.15 + Math.sin(t * 23) * 0.08; if (started && distTo([56.5, 9, 41]) < 3) S.f.readObelisk = true; },
  intro() { say(['d_intro1', 'd_intro2', 'd_intro3'], save); },
  afterMission(m) { if (m === 2) say(['d_gr_ask']); if (m === 4) say(['d_vent']); },
  onComplete() { say(['d_end', ['nar', `جمعتم ${S.coins} عملة من ${TOTAL_COINS}، و${S.inv.stars} نجوم من ${TOTAL_STARS}. نقاطكم ${S.score}.`]], () => { confetti(); sfx('win'); save(); }); }
};
})();
