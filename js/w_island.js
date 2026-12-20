/* =====================================================================
   العالم 1: جزيرة المغامرات (7 مهام)
   ===================================================================== */
(() => {
const xr = z => 60 + 4 * Math.sin(z * 0.08);
const RIVER_W = 3.5;
const FLATS = [[40, 70, 8, 10, 6], [30, 88, 11, 10, 5], [20, 40, 7, 10, 5], [46, 58, 4, 10, 4], [50, 70, 3, 10, 4], [65, 70, 3, 10, 4], [84, 32, 4, 10, 4], [71, 32, 4, 10, 3], [76, 51, 6, 10, 4], [90, 74, 11, 13, 7], [44, 79, 4, 10, 3]];
const CASTLE = { x0: 82, x1: 98, z0: 66, z1: 82, y: 13 };
const LAKE = { x: 62, z: 21, r: 5 };
let greatCrystal, pedCrystals = [], bridgeMesh;
const inCave = () => { const p = kids[S.cur].b.p; return p.x > 77 && p.x < 95 && p.z > 14 && p.z < 30 && p.y < 16; };

function gen() {
  allocWorld(112, 112, 6); setSeed(12345);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    let h = 8.6 + fbm(x * 0.045, z * 0.045) * 5;
    if (z < 30) h = 21 + fbm(x * 0.07 + 7, z * 0.07 + 3) * 6 + (30 - z) * 0.12;
    const r = Math.hypot(x - 56, z - 56) / 58;
    if (z >= 30) h = flattenList(FLATS, x, z, h);
    if (r > 0.84) h = lerp(h, 2, smooth((r - 0.84) / 0.16));
    if (x >= 74 && x <= 97 && z >= 13 && z <= 29) h = Math.max(h, 24);
    if (x >= 67 && x <= 75 && z >= 22 && z <= 29) h = Math.max(h, 21);
    hm[x + z * W] = Math.round(h);
  }
  const water = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const k = x + z * W;
    if (z >= 30 && Math.abs(x - xr(z)) <= RIVER_W) { hm[k] = 3; water[k] = WL; }
    if (z < 30 && Math.hypot(x - LAKE.x, z - LAKE.z) <= LAKE.r) { hm[k] = 15; water[k] = 18; }
    if (z >= 26 && z <= 29 && x >= 60 && x <= 64) { hm[k] = z === 26 ? 15 : 3; water[k] = 18; }
    if (hm[k] < WL && !water[k]) water[k] = WL;
  }
  fillColumns((x, z, h, w) => {
    if (w || h <= WL + 1) return [B.SAND, B.SAND, B.STONE];
    if (z < 30 && h >= 27) return [B.SNOW, B.STONE, B.STONE];
    if (z < 30 && h >= 20) return [hash2(x, z) > 0.55 ? B.GRASS : B.STONE, B.STONE, B.STONE];
    return [B.GRASS, B.DIRT, B.STONE];
  }, water);
  paths(); structures(); trees();
}
function paths() {
  const lines = [[[40, 71], [47, 71], [52, 70]], [[40, 70], [36, 60], [30, 48], [27, 41]], [[38, 72], [33, 79], [31, 86]], [[63, 70], [70, 70], [77, 73], [81, 74]], [[64, 69], [70, 60], [75, 47], [80, 38], [84, 31]], [[75, 47], [72, 38], [71, 31]], [[40, 66], [45, 60]]];
  for (const L of lines) for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i], [bx2, bz] = L[i + 1], n = Math.ceil(Math.hypot(bx2 - ax, bz - az) * 2);
    for (let s = 0; s <= n; s++) { const px = lerp(ax, bx2, s / n), pz = lerp(az, bz, s / n);
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = Math.round(px + dx), z = Math.round(pz + dz), h = hm[x + z * W]; if (get(x, h - 1, z) === B.GRASS) set(x, h - 1, z, B.PATH); } }
  }
}
function structures() {
  const house = (x0, z0, w, d) => {
    const g = hm[x0 + z0 * W];
    fill(x0, g, z0, x0 + w - 1, g + 3, z0 + d - 1, B.PLANK); fill(x0 + 1, g, z0 + 1, x0 + w - 2, g + 3, z0 + d - 2, B.AIR); fill(x0, g - 1, z0, x0 + w - 1, g - 1, z0 + d - 1, B.PLANK);
    for (const [x, z] of [[x0, z0], [x0 + w - 1, z0], [x0, z0 + d - 1], [x0 + w - 1, z0 + d - 1]]) fill(x, g, z, x, g + 3, z, B.LOG);
    const dx = x0 + (w >> 1); fill(dx, g, z0 + d - 1, dx, g + 1, z0 + d - 1, B.AIR);
    set(x0, g + 2, z0 + 2, B.GLASS); set(x0 + w - 1, g + 2, z0 + 2, B.GLASS); set(dx, g + 2, z0, B.GLASS);
    for (let k = 0; k < 3; k++) fill(x0 - 1 + k, g + 4 + k, z0 - 1 + k, x0 + w - k, g + 4 + k, z0 + d - k, B.ROOF);
  };
  house(31, 82, 5, 5); house(22, 88, 5, 5); house(33, 91, 5, 5);
  SP.houseStar = [33.5, hm[33 + 84 * W], 84.5];
  const kg = hm[20 + 40 * W];
  for (let z = 33; z <= 47; z++) for (let x = 13; x <= 27; x++) { const d = Math.hypot(x - 20, z - 40); if (d >= 4.2 && d <= 5.4) fill(x, kg, z, x, kg + 2, z, B.STONE); if (d < 4.2) { fill(x, kg, z, x, kg + 6, z, B.AIR); set(x, kg - 1, z, B.GRASS); } }
  fill(24, kg, 40, 25, kg + 2, 40, B.AIR);
  SP.boulderKey = { cells: [[25, kg, 40], [25, kg + 1, 40]], to: [26.5, kg, 42.5] }; SP.chest = [18, kg, 40];
  const tg = hm[24 + 78 * W];
  fill(20, tg, 76, 28, tg + 2, 80, B.STONE); fill(21, tg + 3, 77, 27, tg + 3, 79, B.GRASS); fill(20, tg, 78, 27, tg, 78, B.AIR);
  SP.tunnel = [19.5, tg, 78.5]; SP.plank3 = [26.5, tg, 78.5]; SP.tunStar = [23.5, tg, 78.5];
  const vg = hm[44 + 78 * W]; fill(43, vg, 77, 45, vg + 4, 79, B.STONE); for (let y = vg; y <= vg + 4; y++) set(44, y, 80, B.VINE);
  SP.vineStar = [44.5, vg + 5, 78.5];
  const bg = hm[46 + 58 * W]; fill(45, bg, 57, 47, bg + 1, 59, B.GRASS); set(46, bg, 59, B.AIR); set(46, bg + 2, 58, B.GRASS);
  SP.mom = [44.5, bg, 60.5]; SP.bunny = [11.5, hm[11 + 50 * W], 50.5];
  SP.bridge = { x0: 54, x1: 61, z0: 69, z1: 71, y: 9 };
  fill(53, 9, 69, 54, 9, 71, B.PLANK); fill(61, 9, 69, 62, 9, 71, B.PLANK);
  for (const x of [53, 62]) for (const z of [68, 72]) fill(x, 4, z, x, 11, z, B.LOG);
  for (let x = 54; x <= 61; x++) for (const z of [69, 71]) set(x, 3, z, B.STONE);
  SP.bridgeFix = [52.5, 10, 70.5];
  fill(83, 10, 26, 85, 12, 31, B.AIR); fill(78, 10, 16, 89, 14, 25, B.AIR); fill(78, 9, 16, 89, 9, 25, B.CAVE);
  fill(77, 9, 15, 90, 15, 15, B.CAVE); fill(77, 9, 26, 90, 15, 26, B.CAVE); fill(83, 10, 26, 85, 12, 26, B.AIR);
  fill(77, 9, 15, 77, 15, 26, B.CAVE); fill(90, 9, 15, 90, 15, 26, B.CAVE); fill(78, 15, 16, 89, 15, 25, B.CAVE);
  fill(91, 10, 19, 94, 12, 22, B.AIR); fill(91, 9, 19, 94, 9, 22, B.CAVE);
  [B.MR, B.MB, B.MY, B.MG].forEach((t, i) => set(77, 12, 19 + i, t));
  set(77, 11, 18, B.TORCH); set(77, 11, 23, B.TORCH); set(90, 12, 17, B.TORCH); set(84, 13, 15, B.TORCH);
  fill(71, 10, 29, 71, 11, 29, B.AIR); fill(70, 10, 25, 72, 12, 28, B.AIR); fill(70, 9, 25, 72, 9, 28, B.CAVE);
  const pg = hm[76 + 51 * W];
  fill(75, pg, 51, 78, pg + 8, 54, B.STONE); fill(75, pg + 8, 51, 78, pg + 8, 54, B.GRASS); set(76, pg - 1, 48, B.PAD); set(77, pg - 1, 48, B.PAD);
  SP.pad = [77, pg, 49]; SP.crystal2 = [76.5, pg + 9, 52.5];
  const C = CASTLE, cy = C.y;
  for (let z = C.z0; z <= C.z1; z++) for (let x = C.x0; x <= C.x1; x++) {
    const edge = x === C.x0 || x === C.x1 || z === C.z0 || z === C.z1;
    if (edge) { fill(x, cy, z, x, cy + 5, z, B.BRICK); if ((x + z) % 2 === 0) set(x, cy + 6, z, B.BRICK); } else set(x, cy - 1, z, B.PATH);
  }
  for (const [tx, tz] of [[C.x0, C.z0], [C.x1, C.z0], [C.x0, C.z1], [C.x1, C.z1]]) {
    fill(tx - 1, cy, tz - 1, tx + 1, cy + 9, tz + 1, B.BRICK);
    for (let k = 0; k < 3; k++) fill(tx - 1 + k, cy + 10 + k, tz - 1 + k, tx + 1 - k, cy + 10 + k, tz + 1 - k, B.ROOF);
    fill(tx, cy + 13, tz, tx, cy + 15, tz, B.LOG); set(tx + 1, cy + 15, tz, B.BANNER);
  }
  fill(93, cy, 71, 97, cy + 11, 77, B.BRICK); for (let k = 0; k < 3; k++) fill(93 + k, cy + 12 + k, 71 + k, 97 - k, cy + 12 + k, 77 - k, B.ROOF);
  for (const z of [72, 76]) fill(C.x0, cy + 3, z, C.x0, cy + 4, z, B.BANNER);
  fill(C.x0, cy, 73, C.x0, cy + 3, 75, B.AIR);
  SP.gateCells = []; for (let y = cy; y <= cy + 3; y++) for (let z = 73; z <= 75; z++) SP.gateCells.push([C.x0, y, z]);
  SP.gate = [C.x0 + 0.5, cy, 74.5];
  fill(88, cy, 72, 90, cy, 76, B.MARBLE);
  SP.great = [89.5, cy + 2.6, 74.5];
  SP.peds = [[79.5, cy, 71.5], [79.5, cy, 74.5], [79.5, cy, 77.5]];
  for (const p of SP.peds) set(Math.floor(p[0]), cy, Math.floor(p[2]), B.MARBLE);
}
function trees() {
  const avoid = (x, z) => {
    if (get(x, hm[x + z * W] - 1, z) !== B.GRASS) return true;
    if (Math.hypot(x - 20, z - 40) < 7) return true;
    if (x > 17 && x < 48 && z > 64 && z < 100) return true; if (x > 48 && x < 70 && z > 64 && z < 76) return true;
    if (x > 70 && x < 100 && z > 60) return true; if (Math.abs(x - xr(z)) < 6) return true; if (x > 72 && x < 81 && z > 45 && z < 57) return true; if (z < 34) return true;
    return false;
  };
  const placed = [];
  const tryTree = (x, z) => { if (avoid(x, z)) return; for (const [px, pz] of placed) if (Math.hypot(px - x, pz - z) < 4) return; placed.push([x, z]); tree(x, z); };
  for (let i = 0; i < 900; i++) tryTree(6 + Math.floor(rnd() * 42), 34 + Math.floor(rnd() * 32));
  for (let i = 0; i < 300; i++) { const x = 66 + Math.floor(rnd() * 34), z = 36 + Math.floor(rnd() * 24); if (rnd() < 0.5) tryTree(x, z); }
  for (let i = 0; i < 200; i++) { const x = 8 + Math.floor(rnd() * 40), z = 70 + Math.floor(rnd() * 34); if (rnd() < 0.4) tryTree(x, z); }
}

function setup() {
  buildTerrain({ flowers: true }); makeClouds();
  addPushable({ name: 'boulderKey', cells: SP.boulderKey.cells, to: SP.boulderKey.to, flag: 'boulderKey', okMsg: 'آدم دفع الصخرة! هيا ادخلوا.' });
  addPushable({ name: 'boulderAlc', cells: [[71, 10, 29], [71, 11, 29]], to: [73.5, 10, 31.5], flag: 'boulderAlc', okMsg: 'انفتح الطريق إلى مخبأ سري!' });
  addChest({ name: 'chest', cell: SP.chest, flag: 'chest', rot: Math.PI / 2, onOpen: () => { S.inv.key = 1; S.coins += 5; S.score += 50; toast('وجدتم المفتاح الذهبي و5 عملات!'); } });
  const sd = new THREE.Group(); bx(sd, 0.98, 2, 2, 0x55525b, 0, 1, 0); bx(sd, 1.0, 0.08, 2.02, 0x6a6772, 0, 1.4, 0, false); sd.position.set(90.5, 10, 21);
  addWallDoor({ name: 'secret', cells: [[90, 10, 20], [90, 10, 21], [90, 11, 20], [90, 11, 21]], mesh: sd, flag: 'cave' });
  const gt = new THREE.Group(); for (let k = 0; k < 6; k++) bx(gt, 0.3, 4, 0.42, 0x6b4325, 0, 2, -1.25 + k * 0.5); bx(gt, 0.34, 0.2, 3, 0x2b2b30, 0, 3.2, 0); bx(gt, 0.34, 0.2, 3, 0x2b2b30, 0, 1.0, 0);
  gt.position.set(...SP.gate); addWallDoor({ name: 'gate', cells: SP.gateCells, mesh: gt, flag: 'gate', lift: 4.3 });
  bridgeMesh = new THREE.Group(); const BR = SP.bridge;
  for (let x = BR.x0 + 1; x <= BR.x1 - 1; x++) bx(bridgeMesh, 0.96, 0.3, 3, 0xc69257, x + 0.5, BR.y + 0.85, (BR.z0 + BR.z1) / 2 + 0.5);
  for (const z of [BR.z0 - 0.4, BR.z1 + 1.4]) bx(bridgeMesh, BR.x1 - BR.x0 + 2, 0.15, 0.15, 0x8a5a2b, (BR.x0 + BR.x1) / 2 + 0.5, BR.y + 2, z);
  bridgeMesh.visible = false; scene.add(bridgeMesh);
  addPuzzle({ switches: [[80, 10, 17, 0xe5484d], [83, 10, 17, 0x3d7ae0], [86, 10, 17, 0xffd23f], [88, 10, 20, 0x3fbf5a]], order: [0, 1, 2, 3], flag: 'cave', solvedMsg: 'انفتح الباب السري! هناك بلورة تلمع خلفه.', wrongMsg: 'ليس هذا الترتيب... انظروا إلى الرسومات على الجدار!' });
  addTorchLight([78.5, 11.5, 20.5]); addTorchLight([89, 12, 18]);
  SP.peds.forEach(p => { const c = makeItem('crystal'); c.position.set(p[0], p[1] + 1.6, p[2]); c.visible = false; scene.add(c); pedCrystals.push(c); });
  greatCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x9a86b8, emissive: 0x1a1030 }));
  greatCrystal.scale.set(0.9, 1.5, 0.9); greatCrystal.position.set(...SP.great); greatCrystal.castShadow = true; scene.add(greatCrystal);
  addItem('plank1', 'plank', 12.5, H(12, 62), 62.5); addItem('plank2', 'plank', 39.5, H(39, 97), 97.5); addItem('plank3', 'plank', ...SP.plank3);
  addItem('crys1', 'crystal', 92.5, 10, 20.5); addItem('crys2', 'crystal', ...SP.crystal2); addItem('crys3', 'crystal', 71.5, 10, 26.5);
  [SP.houseStar, SP.tunStar, SP.vineStar, [79.5, 10, 24.5], [94.5, 13, 68.5], [67.5, 10, 36.5]].forEach((p, i) => addItem('star' + i, 'star', ...p));
  [[16, 46], [30, 52], [38, 60], [68, 44]].forEach(([x, z], i) => addItem('apple' + i, 'apple', x + 0.5, H(x, z), z + 0.5));
  const cp = [[42, 71], [45, 71], [48, 71], [36, 62], [33, 55], [30, 48], [28, 43], [35, 78], [32, 83], [29, 87], [24, 86], [38, 89], [26, 95], [66, 70], [70, 70], [73, 72], [77, 73], [68, 62], [71, 55], [74, 46], [78, 40], [82, 35], [72, 37], [70, 33],
    [12, 56], [18, 60], [26, 64], [10, 44], [22, 34], [42, 46], [44, 52], [48, 64], [52, 76], [46, 84], [16, 72], [12, 80], [86, 58], [92, 56], [96, 64], [70, 80], [74, 86], [88, 88]].filter(([x, z]) => topY(x, z) <= 20);
  cp.push([80, 22, 10], [86, 22, 10], [82, 19, 10], [92, 21, 10], [76, 53, SP.crystal2[1] - 0.6], [18, 38], [21, 42], [19, 43]);
  addCoins(cp);
  addNPC('grandpa', 'grandpa', 'الجدّ حكيم', [37.5, H(37, 74), 74.5], Math.PI * 0.9);
  addNPC('carpenter', 'carpenter', 'العمّ نجّار', [50.5, H(50, 73), 73.5], Math.PI / 2);
  addNPC('mom', 'mom', 'أمّ الأرانب', SP.mom, Math.PI);
  addNPC('owl', 'owl', 'البومة الحارسة', [79.5, 13, 80], -Math.PI / 2);
  addPet({ id: 'bunny', kind: 'bunny', start: SP.bunny, home: SP.mom, flagF: 'bunnyFollow', flagH: 'bunnyHome', label: 'ساعد الأرنب الصغير', startLines: ['i_bunny1', 'i_bunny2'], homeLines: ['i_back1', 'i_back2', 'i_back3'] });
  [[32, 50], [40, 56], [14, 66], [26, 58], [48, 80]].forEach(([x, z]) => addAnimal('rabbit', x, z, 5));
  [[20, 56], [82, 50], [90, 60]].forEach(([x, z]) => addAnimal('deer', x, z, 7));
  addBirds(7, 56, 60, 70, 22);
  // interactions
  I2(() => NPC.grandpa.p, 2.4, 'تحدّث مع الجدّ', () => true, () => say(['i_hint' + Math.min(S.m, 7)]));
  I2(() => NPC.carpenter.p, 2.4, 'تحدّث مع العمّ نجّار', () => true, () => say([S.f.bridge ? 'i_carp_ok' : ['carpenter', `أحتاج ثلاثة ألواح خشبية لإصلاح الجسر. معكم ${S.inv.planks} من 3.`]]));
  I2(() => SP.bridgeFix, 2.6, 'أصلح الجسر', () => !S.f.bridge, () => {
    if (S.inv.planks < 3) { toast(`تحتاجون ثلاثة ألواح خشبية (معكم ${S.inv.planks}).`); sfx('wrong'); return; }
    S.inv.planks -= 3; S.f.bridge = true; applyFlags(); sfx('door'); toast('تم إصلاح الجسر!'); save();
  });
  I2(() => NPC.mom.p, 2.6, 'تحدّث مع أمّ الأرانب', () => true, () => say([S.f.bunnyHome ? 'i_mom_ok' : 'i_mom_ask']));
  I2(() => [78.2, 11, 20.5], 2.4, 'انظر إلى الرسومات', () => !S.f.cave, () => say(['i_mural']));
  I2(() => NPC.owl.p, 2.6, 'تحدّث مع البومة', () => true, () => say([S.f.gate ? 'i_owl_ok' : 'i_owl_ask']));
  I2(() => SP.gate, 3.2, 'افتح البوابة', () => !S.f.gate, () => {
    const miss = []; if (!S.inv.key) miss.push('المفتاح الذهبي'); if (S.inv.crystals < 3) miss.push(`بلورات سحرية (${S.inv.crystals}/3)`);
    if (miss.length) { say([['owl', 'هوو هوو! ما زلتم تحتاجون: ' + miss.join(' و') + '.']]); sfx('wrong'); return; }
    S.f.gate = true; S.f.peds = true; applyFlags(); sfx('magic'); setTimeout(() => sfx('door'), 600); say(['i_gate']); save();
  });
  I2(() => [SP.great[0], SP.great[1] - 2.6, SP.great[2]], 3.4, 'استعد البلورة الكبرى', () => S.f.gate && !S.f.final, () => { S.f.final = true; applyFlags(); sfx('magic'); say(['i_fin1', 'i_fin2', 'i_fin3']); save(); });
  makeBeacon();
}

WORLDS.island = {
  id: 'island', title: 'جزيرة المغامرات', music: 'island', needs: null, outfit: null,
  desc: 'غابة ونهر وكهف وقلعة كبيرة. سبع مهام مع آدم وأسينات وتيم.',
  palette: { top: 0x4fa8e0, bot: 0xcfefff, fog: 0xbfe6f8 },
  gen, setup,
  spawn: () => [40.5, H(40, 71), 71.5],
  tunnels: [[19.5, 10, 78.5]],
  unsafe: b => b.p.z < 30 && b.p.y > 16.5 && !inCave(),
  unsafeMsg: 'الجبل شديد الانحدار! لنعد إلى الطريق.',
  missions: [
    { t: 'المفتاح الذهبي', d: 'ابحث عن المفتاح الذهبي داخل صندوق في الغابة. صخرة كبيرة تسد الطريق!', reward: 100, cheer: 'رائع! وجدتم المفتاح الذهبي. قوة آدم فتحت الطريق!', tgt: () => S.f.boulderKey ? SP.chest : SP.boulderKey.cells[0], done: () => S.f.chest },
    { t: 'الأرنب الضائع', d: 'الأرنب الصغير ضاع في الغابة. ساعده ليعود إلى أمّه قرب المرج.', reward: 100, cheer: 'ما ألطفكم! عاد الأرنب الصغير إلى أمّه سعيداً.', tgt: () => S.f.bunnyFollow ? SP.mom : [pets[0].p.x, pets[0].p.y, pets[0].p.z], done: () => S.f.bunnyHome },
    { t: 'إصلاح الجسر', d: () => `اجمع ثلاثة ألواح خشبية (${S.f.bridge ? 3 : S.inv.planks}/3) ثم أصلح الجسر لعبور النهر. أحد الألواح داخل نفق ضيق!`, reward: 150, cheer: 'أحسنتم! أصبح الجسر قوياً ويمكنكم عبور النهر.', tgt: () => S.inv.planks >= 3 || S.f.bridge ? SP.bridgeFix : nearestItem('plank'), done: () => S.f.bridge },
    { t: 'لغز الكهف', d: 'ادخل الكهف شمال النهر، واضغط المكعبات الملونة بالترتيب الصحيح. انظر إلى الرسومات على الجدار!', reward: 150, cheer: 'عبقرية! أسينات حلّت اللغز وانفتح الباب السري.', tgt: () => distTo([84.5, 10, 28]) < 6 || inCave() ? [83.5, 10, 17.5] : [84.5, 10, 28], done: () => S.f.cave },
    { t: 'البلورات السحرية', d: () => `اجمعوا ثلاث بلورات سحرية (${S.inv.crystals}/3): خلف الباب السري، وفوق العمود العالي، وخلف صخرة قرب الشلال.`, reward: 200, cheer: 'مذهل! جمعتم البلورات الثلاث!', tgt: () => nearestItem('crystal') || [83.5, 10, 17.5], done: () => S.inv.crystals >= 3 },
    { t: 'بوابة القلعة', d: 'اذهبوا إلى القلعة الكبيرة، وضعوا البلورات على القواعد، وافتحوا البوابة بالمفتاح الذهبي.', reward: 200, cheer: 'انفتحت بوابة القلعة! بقيت خطوة أخيرة.', tgt: () => SP.gate, done: () => S.f.gate },
    { t: 'البلورة الكبرى', d: 'ادخلوا ساحة القلعة واستعيدوا البلورة الكبرى لتعود الألوان إلى الجزيرة.', reward: 300, cheer: 'أنقذتم جزيرة المغامرات! أنتم أبطال حقيقيون.', tgt: () => [SP.great[0], SP.great[1] - 2.6, SP.great[2]], done: () => S.f.final }
  ],
  onCollect(it) {
    if (it.type === 'plank') { S.inv.planks++; sfx('item'); toast(`لوح خشبي! (${S.inv.planks}/3)`); }
    if (it.type === 'crystal') { S.inv.crystals++; S.score += 200; sfx('magic'); toast(`بلورة سحرية! (${S.inv.crystals}/3)`); }
  },
  invRows: () => [['crys', 'البلورات', S.inv.crystals + ' / 3'], ['keyi', 'المفتاح الذهبي', S.inv.key ? 'معكم' : 'لا يوجد'], ['plank', 'ألواح خشبية', S.inv.planks]],
  hud() { $('sExtra').innerHTML = `<i class="ico crys"></i>${S.inv.crystals}/3`; },
  applyFlags() {
    if (S.f.bridge && !bridgeMesh.visible) { bridgeMesh.visible = true; const BR = SP.bridge; for (let x = BR.x0 + 1; x <= BR.x1 - 1; x++) for (let z = BR.z0; z <= BR.z1; z++) dyn.set(I(x, BR.y, z), 'bridge'); }
    if (S.f.peds) pedCrystals.forEach(c => c.visible = true);
    if (S.f.final) { greatCrystal.material.color.setHex(0xc77dff); greatCrystal.material.emissive.setHex(0x6a2a9a); }
    const c1 = items.find(i => i.id === 'crys1'); c1.hidden = !S.f.cave; c1.mesh.visible = !c1.hidden && !S.taken.crys1;
  },
  drawMini(c) { if (S.f.bridge) { c.fillStyle = '#c69257'; c.fillRect(SP.bridge.x0, SP.bridge.z0, 8, 3); } },
  tick(dt, t) {
    greatCrystal.rotation.y += dt * (S.f.final ? 1.5 : 0.3); greatCrystal.position.y = SP.great[1] + Math.sin(t * 1.5) * 0.15;
    pedCrystals.forEach(c => c.rotation.y += dt);
  },
  intro() {
    const go = () => say(['i_intro1', 'i_intro2', 'i_intro3', 'i_intro4', 'i_intro5'], save);
    playVideo('video/intro.mp4', go, 'تيم والفراشة الذهبية');
  },
  afterMission(m) { if (m === 2) say(['i_carp1', 'i_carp2']); else if (m === 3) say(['i_cave']); },
  onComplete() {
    playVideo('video/ending.mp4', () => say(['i_end1', 'i_end2', ['nar', `جمعتم ${S.coins} عملة من ${TOTAL_COINS}، و${S.inv.stars} نجوم من ${TOTAL_STARS}. نقاطكم ${S.score}.`], 'i_unlock'], () => { confetti(); sfx('win'); save(); }), 'نهاية الجزيرة');
  }
};
})();
