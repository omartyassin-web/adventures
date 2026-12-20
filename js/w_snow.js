/* =====================================================================
   العالم 3: جبال الثلج (5 مهام)
   ===================================================================== */
(() => {
const FL = [[26, 86, 11, 10, 5], [56, 62, 15, 9, 4], [60, 28, 5, 10, 3], [36, 31, 6, 10, 3], [14, 46, 5, 10, 3], [84, 62, 5, 10, 3]];
const LAKE = { x: 56, z: 62, r: 14 };
let snowPts = null, aurora = null;

function gen() {
  allocWorld(112, 112, 6); setSeed(4242);
  const lake = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    let h = 10 + fbm(x * 0.05, z * 0.05) * 4 + 1.5 * Math.sin(x * 0.08) * Math.cos(z * 0.07);
    h = flattenList(FL, x, z, h);
    if (x >= 40 && x <= 80 && z <= 24) h = Math.max(h, 26 + fbm(x * 0.1, z * 0.1) * 4);
    const de = Math.min(x, z, W - 1 - x, D - 1 - z);
    if (de < 10) h = Math.max(h, 11 + (10 - de) * 2.4);
    const k = x + z * W; hm[k] = Math.round(h);
    if (Math.hypot(x - LAKE.x, z - LAKE.z) <= LAKE.r) { hm[k] = 9; lake[k] = 1; }
  }
  fillColumns((x, z, h) => lake[x + z * W] ? [B.ICE, B.STONE, B.STONE] : h >= 20 ? [B.SNOW, B.STONE, B.STONE] : [B.SNOW, B.DIRT, B.STONE]);
  // igloos
  const igloo = (cx, cz, door) => {
    const g = H(cx, cz);
    for (let y = 0; y <= 3; y++) for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y * 1.1, z); if (d <= 3.4 && d > 2.4) set(cx + x, g + y, cz + z, B.SNOWB); else if (d <= 2.4) set(cx + x, g + y, cz + z, B.AIR); }
    fill(cx, g, cz + 2, cx, g + 1, cz + 4, B.AIR); fill(cx - 1, g, cz + 4, cx + 1, g + 2, cz + 4, B.SNOWB); fill(cx, g, cz + 4, cx, g + 1, cz + 4, B.AIR);
  };
  igloo(20, 80); igloo(31, 92); igloo(18, 93);
  // pine forests
  const placed = [];
  for (let i = 0; i < 700; i++) {
    const x = 11 + Math.floor(rnd() * 90), z = 26 + Math.floor(rnd() * 75);
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 3) continue;
    if (FL.some(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) < fr + 2)) continue;
    if (placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.5)) continue;
    if (rnd() < 0.45) continue;
    placed.push([x, z]); tree(x, z, { pine: true, leaf: B.DLEAF, snowy: true, h: 3 + Math.floor(rnd() * 3) });
  }
  // ice pillar with jump pad (snowflake on top)
  const pg = H(36, 31);
  fill(35, pg, 31, 38, pg + 6, 34, B.SNOWB); fill(35, pg + 6, 31, 38, pg + 6, 34, B.SNOW);
  set(36, pg - 1, 28, B.PAD); set(37, pg - 1, 28, B.PAD);
  SP.pillarTop = [36.5, pg + 7, 32.5];
  // ice cave in the northern mountain
  fill(60, 10, 24, 60, 11, 24, B.AIR);
  fill(59, 10, 20, 61, 12, 23, B.AIR);
  fill(52, 10, 8, 68, 14, 19, B.AIR); fill(52, 9, 8, 68, 9, 19, B.SNOWB);
  fill(58, 10, 3, 62, 13, 6, B.AIR); fill(58, 9, 3, 62, 9, 6, B.ICE);
  [B.MB, B.MG, B.MPURPLE, B.MWHITE].forEach((t, i) => set(51, 12, 12 + i, t));
  set(51, 11, 10, B.LAMP); set(69, 11, 14, B.LAMP); set(58, 11, 7, B.LAMP); set(62, 11, 7, B.LAMP);
  // rocks around lost chick
  for (const [x, z] of [[11, 43], [12, 49], [17, 50], [10, 47]]) { const g = H(x, z); fill(x, g, z, x, g + 1, z, B.STONE); }
}

function makeSnow() {
  const N = isTouch ? 700 : 1400, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { p[i * 3] = (rnd() - 0.5) * 60; p[i * 3 + 1] = rnd() * 30; p[i * 3 + 2] = (rnd() - 0.5) * 60; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  snowPts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.9, depthWrite: false }));
  snowPts.frustumCulled = false; scene.add(snowPts);
}
function makeAurora() {
  aurora = new THREE.Group();
  const cols = [0x5dff9a, 0x6ad8ff, 0xc77dff];
  cols.forEach((c, i) => {
    const geo = new THREE.PlaneGeometry(220, 26, 60, 1);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(c) }, uK: { value: i * 1.7 } },
      vertexShader: 'uniform float uT,uK;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.z+=sin(p.x*0.04+uT*0.6+uK)*14.0;p.y+=sin(p.x*0.07+uT*0.4+uK)*3.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
      fragmentShader: 'uniform vec3 uC;uniform float uT,uK;varying vec2 vU;void main(){float a=smoothstep(0.0,0.6,vU.y)*(1.0-vU.y)*(0.6+0.4*sin(vU.x*30.0+uT*2.0+uK));gl_FragColor=vec4(uC,a*0.55);}'
    });
    const m = new THREE.Mesh(geo, mat); m.position.set(56, 52 + i * 5, 20 + i * 12); m.rotation.x = -0.25; aurora.add(m);
  });
  aurora.visible = false; scene.add(aurora);
}

function setup() {
  buildTerrain({ seaColor: 0xdfeaf2, seaY: 9, flowers: false }); makeClouds(8, 0xf4f8ff); makeSnow(); makeAurora();
  addTorchLight([56, 12, 13], 0x9fd8ff, 1.2, 16); addTorchLight([60, 11.5, 5], 0xc8a8ff, 1.0, 9);
  addNPC('elder', 'elder', 'الجدّ قطبي', [27.5, H(27, 85), 85.5], Math.PI * 0.8);
  addNPC('pmom', 'pmom', 'أمّ البطاريق', [84.5, H(84, 62), 62.5], -Math.PI / 2);
  addPet({ id: 'chick', kind: 'chick', start: [14.5, H(14, 46), 46.5], home: [84.5, H(84, 62), 62.5], flagF: 'chickFollow', flagH: 'chickHome', label: 'ساعد البطريق الصغير', startLines: ['s_chick1', 's_chick2'], homeLines: ['s_chick3', 's_flakes'], homeOffset: [-1.2, 1] });
  addPushable({ name: 'iceBlock', kind: 'ice', cells: [[60, 10, 24], [60, 11, 24]], to: [62.5, 10, 26.5], flag: 'iceBlock', msg: 'مكعّب الجليد ضخم وثقيل! آدم وحده يستطيع دفعه.', okMsg: 'آدم دفع مكعّب الجليد! انفتح باب الكهف.' });
  addPuzzle({ kind: 'pillar', base: 0xbfe6f5, switches: [[55, 10, 10, 0xffffff], [59, 10, 10, 0x3d7ae0], [63, 10, 10, 0x9a5ae0], [66, 10, 13, 0x3fbf5a]], order: [1, 3, 2, 0], flag: 'icePuzzle', wrongMsg: 'ليس هذا الترتيب... انظروا إلى رسومات الجدار!', solvedMsg: 'انفتح الجدار الجليدي السري!', onSolve: () => setTimeout(() => say(['s_solved']), 700) });
  const iw = new THREE.Group(), im = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0xa9e4f5, transparent: true, opacity: 0.8, emissive: 0x16404f })); im.scale.set(3, 3, 1); im.position.y = 1.5; iw.add(im);
  iw.position.set(60.5, 10, 7.5);
  const cells = []; for (let y = 10; y <= 12; y++) for (let x = 59; x <= 61; x++) cells.push([x, y, 7]);
  addWallDoor({ name: 'iceWall', cells, mesh: iw, flag: 'icePuzzle' });
  addItem('polar', 'crystal', 60.5, 10, 4.5, 0xfff07a);
  const flakes = [[56.5, 9, 62.5], [20.5, H(20, 80), 80.5], SP.pillarTop, [84.5, H(84, 88), 88.5], [40.5, H(40, 76), 76.5]];
  flakes.forEach((p, i) => addItem('flake' + i, 'flake', ...p));
  [[50.5, 9, 56.5], [31.5, H(31, 92), 92.5], [66.5, 10, 17.5], [96.5, H(96, 60), 60.5]].forEach((p, i) => addItem('star' + i, 'star', ...p));
  [[30, 80], [70, 40], [44, 96]].forEach(([x, z], i) => addItem('apple' + i, 'apple', x + 0.5, H(x, z), z + 0.5));
  const cp = [[34, 84], [38, 80], [42, 75], [46, 70], [50, 66], [56, 66], [62, 62], [66, 58], [70, 64], [76, 62], [48, 58], [60, 54], [18, 50], [22, 56], [26, 62], [30, 68], [32, 40], [40, 36], [48, 32], [56, 30], [64, 32], [72, 40], [80, 48], [88, 70], [80, 80], [90, 92], [60, 90], [50, 96], [24, 70],
    [54, 12, 10], [58, 15, 10], [62, 15, 10], [66, 11, 10]];
  addCoins(cp, true);
  [[78, 58], [86, 66]].forEach(([x, z]) => addAnimal('penguin', x, z, 3));
  [[30, 50], [70, 86], [90, 40]].forEach(([x, z]) => addAnimal('fox', x, z, 6));
  addBirds(3, 56, 60, 60, 30);
  I2(() => NPC.elder.p, 2.6, 'تحدّث مع الجدّ قطبي', () => true, () => say(['s_hint' + Math.min(S.m, 5)]));
  I2(() => [51.8, 11, 13.5], 2.6, 'انظر إلى الرسومات', () => !S.f.icePuzzle, () => say(['s_mural']));
  makeBeacon();
}
const inCave = () => { const p = kids[S.cur].b.p; return p.z < 25 && p.x > 50 && p.x < 70 && p.y < 16; };

WORLDS.snow = {
  id: 'snow', title: 'جبال الثلج', music: 'snow', needs: 'desert', outfit: 'snow',
  desc: 'ثلج وإغلو وبحيرة متجمّدة زلقة وكهف جليدي وأضواء الشمال. خمس مهام.',
  palette: { top: 0x6fa8de, bot: 0xeef6ff, fog: 0xe2eef9, near: 45, far: 140, hemi: 0xeef6ff, ground: 0xcfdbe8, hemiI: 0.85, sun: 0xffffff, sunI: 0.8 },
  gen, setup,
  spawn: () => [32.5, H(32, 86), 86.5],
  missions: [
    { t: 'البطريق الصغير', d: 'صغير البطاريق ضائع قرب الصخور غرباً. خذوه إلى عائلته على الجهة الأخرى من البحيرة المتجمّدة.', reward: 100, cheer: 'رائع! عاد البطريق الصغير إلى أمّه.', tgt: () => S.f.chickFollow ? NPC.pmom.p.toArray() : pets[0].p.toArray(), done: () => S.f.chickHome },
    { t: 'ندفات الثلج السحرية', d: () => `اجمعوا خمس ندفات ثلج سحرية (${S.inv.flakes}/5). واحدة فوق العمود الجليدي: منصّة القفز تعمل مع تيم!`, reward: 150, cheer: 'أحسنتم! الندفات السحرية تلمع في حقيبتكم.', tgt: () => nearestItem('flake'), done: () => S.inv.flakes >= 5 },
    { t: 'كهف الجليد', d: 'مكعّب جليدي ضخم يسدّ باب الكهف في الجبل الشمالي. آدم يستطيع دفعه.', reward: 120, cheer: 'قوّة آدم فتحت باب الكهف!', tgt: () => [60.5, 10, 26], done: () => S.f.iceBlock },
    { t: 'أضواء الشمال', d: 'داخل الكهف أعمدة ملوّنة. انظروا إلى الرسومات على الجدار، ثم تضغطها أسينات بالترتيب.', reward: 150, cheer: 'عبقرية! انفتح الجدار الجليدي السري.', tgt: () => inCave() ? [60.5, 10, 11.5] : [60.5, 10, 26], done: () => S.f.icePuzzle },
    { t: 'نجمة القطب', d: 'خلف الجدار الجليدي تنتظركم نجمة القطب. استعيدوها لتعود أضواء الشمال!', reward: 300, cheer: 'عادت أضواء الشمال! أنتم أبطال الثلج.', tgt: () => S.taken.polar ? null : [60.5, 10, 4.5], done: () => S.taken.polar }
  ],
  onCollect(it) {
    if (it.type === 'flake') { S.inv.flakes++; S.score += 20; sfx('magic'); toast(`ندفة ثلج سحرية! (${S.inv.flakes}/5)`); }
    if (it.id === 'polar') { S.score += 200; sfx('magic'); S.f.final = true; applyFlags(); say(['s_fin1', 's_fin2', 's_fin3']); }
  },
  invRows: () => [['crys', 'ندفات الثلج', S.inv.flakes + ' / 5'], ['star', 'نجمة القطب', S.taken.polar ? 'معكم' : 'لم تُجمع بعد']],
  hud() { $('sExtra').innerHTML = `<i class="ico crys"></i>${S.inv.flakes}/5`; },
  applyFlags() { if (aurora) aurora.visible = !!S.f.final; },
  tick(dt, t) {
    if (snowPts) {
      const a = snowPts.geometry.attributes.position, c = camera.position;
            for (let i = 0; i < a.count; i++) {
        let x = a.getX(i), y = a.getY(i) - dt * 2.2, z = a.getZ(i);
        x += Math.sin(t + i) * dt * 0.3;
        if (y < c.y - 12) y += 30; if (y > c.y + 18) y -= 30;
        if (x < c.x - 30) x += 60; if (x > c.x + 30) x -= 60; if (z < c.z - 30) z += 60; if (z > c.z + 30) z -= 60;
        a.setXYZ(i, x, y, z);
      }
      a.needsUpdate = true;
    }
    if (aurora && aurora.visible) aurora.children.forEach(m => m.material.uniforms.uT.value = t);
  },
  intro() { say(['s_intro1', 's_intro2', 's_intro3'], save); },
  afterMission(m) { if (m === 2) say(['s_cave']); },
  onComplete() { say(['s_end', ['nar', `جمعتم ${S.coins} عملة من ${TOTAL_COINS}، و${S.inv.stars} نجوم من ${TOTAL_STARS}. نقاطكم ${S.score}.`]], () => { confetti(); sfx('win'); save(); }); }
};
})();
