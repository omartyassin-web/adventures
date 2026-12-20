/* =====================================================================
   قوالب جاهزة لعالم البناء. كل قالب يُبنى بإحداثيات محلية:
   x = يمين/يسار، y = الارتفاع (0 = أول طبقة فوق الأرض)، z = بعيداً عن اللاعب
   (الباب دائماً في الجهة القريبة من اللاعب z الصغيرة)
   ===================================================================== */
'use strict';
const TEMPLATES = (() => {
  const T = [];
  const add = (id, n, col, ext, build, opt = {}) => T.push(Object.assign({ id, n, col, ext, build }, opt));   // ext = [x0,x1,z0,z1,height]
  // أدوات مساعدة تعمل على دالة الوضع P(x,y,z,t)
  const H = P => ({
    box(x0, y0, z0, x1, y1, z1, t) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) P(x, y, z, t); },
    walls(x0, y0, z0, x1, y1, z1, t, corner) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const ex = x === x0 || x === x1, ez = z === z0 || z === z1; if (ex || ez) P(x, y, z, corner && ex && ez ? corner : t); else P(x, y, z, B.AIR); } },
    roof(x0, z0, x1, z1, y, t) { for (let k = 0; x0 + k <= x1 - k && z0 + k <= z1 - k; k++) for (let z = z0 + k; z <= z1 - k; z++) for (let x = x0 + k; x <= x1 - k; x++) P(x, y + k, z, t); },
    disc(cx, cz, y, r, t) { for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r + 0.3) P(x, y, z, t); },
    ring(cx, cz, y, r, t) { for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const d = Math.hypot(x - cx, z - cz); if (d <= r + 0.45 && d >= r - 0.55) P(x, y, z, t); } },
    ball(cx, cy, cz, r, t, onlyAir) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let z = Math.floor(cz - r); z <= cz + r; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 * 1.2 + (z - cz) ** 2 <= r * r) P(x, y, z, t, onlyAir); }
  });

  add('house', 'بيت صغير', '#c69257', [-4, 4, -4, 4, 8], P => {
    const h = H(P); h.box(-3, -1, -3, 3, -1, 3, B.PLANK); h.walls(-3, 0, -3, 3, 3, 3, B.PLANK, B.LOG);
    P(0, 0, -3, B.AIR); P(0, 1, -3, B.AIR);
    for (const [x, z] of [[-3, 0], [3, 0], [0, 3], [-2, -3], [2, -3]]) P(x, 2, z, B.GLASS);
    h.roof(-4, -4, 4, 4, 4, B.ROOF); P(2, 3, 2, B.LAMP); P(-2, 0, 2, B.WRED); P(-2, 0, 1, B.WRED);
  });
  add('bighouse', 'بيت كبير بطابقين', '#c9c3b6', [-6, 6, -5, 5, 13], P => {
    const h = H(P); h.box(-5, -1, -4, 5, -1, 4, B.PLANK); h.walls(-5, 0, -4, 5, 7, 4, B.BRICK, B.LOG);
    h.box(-4, 4, -3, 4, 4, 3, B.PLANK);
    for (let i = 0; i < 4; i++) { P(-4 + i, i, 2, B.PLANK); P(-4 + i, i, 3, B.PLANK); P(-4 + i, 4, 2, B.AIR); P(-4 + i, 4, 3, B.AIR); }
    P(0, 0, -4, B.AIR); P(0, 1, -4, B.AIR); P(1, 0, -4, B.AIR); P(1, 1, -4, B.AIR);
    for (const x of [-3, -2, 3, 4]) { P(x, 2, -4, B.GLASS); P(x, 6, -4, B.GLASS); P(x, 2, 4, B.GLASS); P(x, 6, 4, B.GLASS); }
    for (const z of [-1, 1]) { P(-5, 2, z, B.GLASS); P(5, 2, z, B.GLASS); P(-5, 6, z, B.GLASS); P(5, 6, z, B.GLASS); }
    h.roof(-6, -5, 6, 5, 8, B.ROOF); P(0, 3, 0, B.LAMP); P(0, 7, 0, B.LAMP);
    h.box(2, 5, 1, 4, 5, 3, B.WBLUE); h.box(-4, 0, -3, -3, 0, -2, B.WGREEN);
  });
  add('castle', 'قلعة', '#9aa0a6', [-9, 9, -9, 9, 12], P => {
    const h = H(P); h.box(-8, -1, -8, 8, -1, 8, B.PATH);
    h.walls(-8, 0, -8, 8, 5, 8, B.STONE);
    for (let x = -8; x <= 8; x += 2) { P(x, 6, -8, B.STONE); P(x, 6, 8, B.STONE); P(-8, 6, x, B.STONE); P(8, 6, x, B.STONE); }
    for (const [cx, cz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
      h.walls(cx - 1, 0, cz - 1, cx + 1, 8, cz + 1, B.CAVE); h.box(cx - 1, 9, cz - 1, cx + 1, 9, cz + 1, B.CAVE);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P(cx + dx, 10, cz + dz, B.CAVE); P(cx, 11, cz, B.BANNER); P(cx, 10, cz, B.LOG);
    }
    h.box(-1, 0, -8, 1, 2, -8, B.AIR); h.box(-2, 3, -8, 2, 3, -8, B.LOG);
    h.walls(-3, 0, -1, 3, 7, 5, B.BRICK); h.roof(-3, -1, 3, 5, 8, B.ROOF); P(0, 0, -1, B.AIR); P(0, 1, -1, B.AIR); P(0, 5, 2, B.LAMP);
    for (let z = -7; z <= -2; z++) P(0, -1, z, B.SSTONE);
  });
  add('palace', 'قصر', '#ffcf3a', [-9, 9, -8, 7, 14], P => {
    const h = H(P); h.box(-8, -1, -7, 8, -1, 6, B.MARBLE);
    h.walls(-7, 0, -4, 7, 6, 6, B.MARBLE); h.box(-7, 7, -4, 7, 7, 6, B.GOLD);
    for (let k = 0; k < 4; k++) h.disc(0, 1, 8 + k, 4 - k, B.GOLD); P(0, 12, 1, B.LAMP);
    for (const x of [-6, -3, 3, 6]) { h.box(x, 0, -6, x, 6, -6, B.MARBLE); P(x, 7, -6, B.GOLD); }
    h.box(-7, 7, -6, 7, 7, -5, B.GOLD);
    h.box(-1, 0, -4, 1, 3, -4, B.AIR); h.box(-2, 4, -4, 2, 4, -4, B.GOLD);
    for (const x of [-5, -4, 4, 5]) for (const y of [2, 3, 4]) P(x, y, -4, B.GLASS);
    for (let z = -3; z <= 5; z++) P(0, -1, z, B.WRED); P(0, 3, 1, B.LAMP); P(0, 0, 4, B.GOLD); P(0, 1, 4, B.GOLD);
  });
  add('treehouse', 'بيت الشجرة', '#4fae3f', [-5, 5, -5, 5, 15], P => {
    const h = H(P); h.box(0, 0, 0, 1, 10, 1, B.LOG);
    h.ball(0.5, 12, 0.5, 4.3, B.LEAF, true);
    h.box(-3, 6, -3, 4, 6, 4, B.PLANK);
    for (let x = -3; x <= 4; x++) for (let z = -3; z <= 4; z++) if (x === -3 || x === 4 || z === -3 || z === 4) P(x, 7, z, (x + z) % 2 ? B.PLANK : B.AIR);
    h.walls(1, 7, 1, 4, 9, 4, B.PLANK); P(1, 7, 2, B.AIR); P(1, 8, 2, B.AIR); P(4, 8, 3, B.GLASS); h.box(1, 10, 1, 4, 10, 4, B.ROOF); P(3, 9, 3, B.LAMP);
    for (let y = 0; y <= 6; y++) P(0, y, -1, B.VINE); P(0, 6, -1, B.AIR);
  });
  add('school', 'مدرسة', '#d9353a', [-11, 9, -7, 6, 10], P => {
    const h = H(P); h.box(-8, -1, -5, 8, -1, 5, B.PLANK); h.walls(-8, 0, -5, 8, 5, 5, B.BRICK); h.box(-8, 6, -5, 8, 6, 5, B.STONE);
    for (let x = -8; x <= 8; x++) P(x, 5, -5, B.WYEL);
    for (const x of [-6, -5, -3, -2, 2, 3, 5, 6]) { P(x, 2, -5, B.GLASS); P(x, 3, -5, B.GLASS); P(x, 2, 5, B.GLASS); P(x, 3, 5, B.GLASS); }
    h.box(-1, 0, -5, 0, 2, -5, B.AIR);
    for (const x of [-6, -4, -2, 2, 4, 6]) for (const z of [-2, 1]) { P(x, 0, z, B.PLANK); }
    h.box(-3, 1, 4, 3, 2, 4, B.WBLACK); P(0, 4, 0, B.LAMP); P(-4, 4, 0, B.LAMP); P(4, 4, 0, B.LAMP);
    for (let z = -6; z >= -7; z--) P(-1, -1, z, B.PATH), P(0, -1, z, B.PATH);
    h.box(-10, 0, -6, -10, 7, -6, B.LOG);
    for (let x = -9; x >= -11 + 0; x--) { } h.box(-9, 7, -6, -7, 7, -6, B.WRED); h.box(-9, 6, -6, -7, 6, -6, B.WOOL); h.box(-9, 5, -6, -7, 5, -6, B.WBLACK);
  });
  add('field', 'ملعب كرة قدم', '#46b04a', [-11, 11, -7, 7, 5], P => {
    const h = H(P); h.box(-10, -1, -6, 10, -1, 6, B.WGREEN);
    for (let x = -10; x <= 10; x++) { P(x, -1, -6, B.WOOL); P(x, -1, 6, B.WOOL); }
    for (let z = -6; z <= 6; z++) { P(-10, -1, z, B.WOOL); P(10, -1, z, B.WOOL); P(0, -1, z, B.WOOL); }
    h.ring(0, 0, -1, 2.5, B.WOOL);
    for (const s of [-1, 1]) { const x = 10 * s; h.box(x, 0, -2, x, 2, -2, B.WOOL); h.box(x, 0, 2, x, 2, 2, B.WOOL); h.box(x, 2, -2, x, 2, 2, B.WOOL); h.box(x + s, 0, -2, x + s, 0, 2, B.WOOL); for (let z = -6 + 2; z <= 6 - 2; z++) { P(x - 4 * s, -1, z, Math.abs(z) === 4 ? B.WOOL : P.keep); } P(x - 4 * s, -1, -4, B.WOOL); }
    P(0, 0, 0, B.WOOL);
  });
  add('pool', 'مسبح', '#3567d6', [-6, 6, -5, 5, 4], P => {
    const h = H(P); h.box(-6, -1, -5, 6, -1, 5, B.MWHITE); h.box(-4, -4, -3, 4, -4, 3, B.WBLUE);
    h.walls(-5, -4, -4, 5, -1, 4, B.MWHITE); h.box(-4, -3, -3, 4, -1, 3, B.WATER);
    for (const x of [-3, 0, 3]) { P(x, 0, -5, B.WRED); P(x, 0, 5, B.WYEL); } P(5, 0, 0, B.LAMP);
  });
  add('playground', 'حديقة ألعاب', '#f6c935', [-10, 10, -6, 6, 7], P => {
    const h = H(P); h.box(-10, -1, -6, 10, -1, 6, B.SAND);
    for (let i = 0; i < 4; i++) P(-8 + i, i, 0, B.PLANK); h.box(-4, 4, -1, -3, 4, 1, B.WYEL); h.box(-4, 0, -1, -4, 3, -1, B.LOG); h.box(-3, 0, 1, -3, 3, 1, B.LOG);
    for (let i = 0; i < 5; i++) P(-2 + i, 3 - i * 0.75 | 0, 0, B.WRED);
    h.box(4, 0, -3, 4, 4, -3, B.LOG); h.box(9, 0, -3, 9, 4, -3, B.LOG); h.box(4, 4, -3, 9, 4, -3, B.LOG); P(5, 1, -3, B.WBLUE); P(8, 1, -3, B.WPINK);
    h.box(3, 0, 3, 9, 0, 3, B.PLANK); P(6, -1, 3, B.LOG); P(3, 1, 3, B.WGREEN); P(9, 1, 3, B.WORANGE);
    for (let x = -10; x <= 10; x++) { P(x, 0, -6, x % 2 ? B.PLANK : B.LOG); P(x, 0, 6, x % 2 ? B.PLANK : B.LOG); }
    for (let z = -6; z <= 6; z++) { P(-10, 0, z, z % 2 ? B.PLANK : B.LOG); P(10, 0, z, z % 2 ? B.PLANK : B.LOG); }
    P(0, 0, -6, B.AIR); P(-6, 0, 4, B.LAMP);
  });
  add('car', 'سيارة', '#e23d3d', [-3, 3, -5, 5, 6], P => {
    const h = H(P); h.box(-2, 1, -4, 2, 2, 4, B.WRED); h.box(-2, 3, -2, 2, 4, 2, B.GLASS); h.box(-2, 5, -2, 2, 5, 2, B.WRED); h.box(-1, 3, -1, 1, 4, 1, B.AIR);
    for (const [x, z] of [[-2, -3], [2, -3], [-2, 3], [2, 3]]) { P(x, 0, z, B.WBLACK); P(x, 1, z, B.WBLACK); }
    P(-1, 2, -4, B.LAMP); P(1, 2, -4, B.LAMP); P(-1, 2, 4, B.WORANGE); P(1, 2, 4, B.WORANGE); h.box(-1, 2, -1, 1, 2, 1, B.WBLACK);
  });
  add('ship', 'سفينة', '#8a5d33', [-4, 4, -9, 9, 13], P => {
    const h = H(P);
    for (let z = -8; z <= 8; z++) { const w = Math.round(3 - Math.max(0, Math.abs(z) - 4) * 0.7); for (let y = 0; y <= 2; y++) { const ww = Math.max(0, w - (2 - y)); for (let x = -ww; x <= ww; x++) P(x, y, z, Math.abs(x) === ww || y === 0 ? B.LOG : B.AIR); } for (let x = -w; x <= w; x++) P(x, 3, z, Math.abs(x) === w ? B.LOG : B.PLANK); }
    h.box(0, 4, -1, 0, 12, -1, B.LOG); h.box(-3, 6, -1, 3, 11, -1, B.WOOL); P(0, 12, -1, B.WRED); P(1, 12, -1, B.WRED);
    h.walls(-2, 4, 4, 2, 6, 7, B.PLANK); h.box(-2, 7, 4, 2, 7, 7, B.ROOF); P(0, 4, 4, B.AIR); P(0, 5, 4, B.AIR); P(0, 5, 6, B.LAMP);
  });
  add('rocket', 'صاروخ', '#ffffff', [-4, 4, -4, 4, 22], P => {
    const h = H(P);
    for (let y = 0; y <= 14; y++) h.ring(0, 0, y, 2, B.WOOL);
    for (let y = 0; y <= 14; y++) h.disc(0, 0, y, 1.2, B.AIR);
    for (let k = 0; k < 4; k++) h.disc(0, 0, 15 + k, 2 - k * 0.55, B.WRED); P(0, 19, 0, B.WRED);
    for (const [x, z] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { h.box(x, 0, z, x, 3, z, B.WRED); }
    for (const y of [9, 12]) { P(0, y, -2, B.WBLUE); P(0, y, 2, B.WBLUE); }
    P(0, 0, -2, B.AIR); P(0, 1, -2, B.AIR); h.disc(0, 0, -1, 1.2, B.MAGIC); P(0, 6, 0, B.LAMP);
    for (let y = 1; y <= 13; y++) P(1, y, 1, B.VINE);
  });
  add('train', 'قطار مع سكّة', '#3567d6', [-13, 13, -2, 2, 7], P => {
    const h = H(P);
    for (let x = -13; x <= 13; x++) { P(x, -1, -1, B.WBLACK); P(x, -1, 1, B.WBLACK); P(x, -1, 0, x % 2 ? B.PLANK : B.PATH); }
    h.box(-11, 1, -1, -5, 3, 1, B.WRED); h.box(-11, 4, -1, -8, 5, 1, B.WRED); h.box(-10, 4, -1, -9, 4, 1, B.GLASS); h.box(-6, 4, 0, -6, 6, 0, B.WBLACK); P(-5, 2, 0, B.LAMP);
    h.box(-3, 1, -1, 2, 3, 1, B.WBLUE); h.box(-2, 2, -1, 1, 2, -1, B.GLASS); h.box(-2, 2, 1, 1, 2, 1, B.GLASS);
    h.box(4, 1, -1, 9, 3, 1, B.WYEL); h.box(5, 2, -1, 8, 2, -1, B.GLASS); h.box(5, 2, 1, 8, 2, 1, B.GLASS);
    for (const x of [-10, -6, -2, 1, 5, 8]) { P(x, 0, -1, B.WBLACK); P(x, 0, 1, B.WBLACK); }
  });
  add('pyramid', 'هرم', '#e3c98d', [-9, 9, -9, 9, 10], P => {
    const h = H(P); for (let k = 0; k <= 8; k++) h.box(-8 + k, k, -8 + k, 8 - k, k, 8 - k, B.SSTONE); P(0, 9, 0, B.GOLD);
    h.box(-1, 0, -8, 1, 2, -8, B.CARVED); P(0, 0, -8, B.AIR); P(0, 1, -8, B.AIR); h.box(-1, 0, -7, 1, 2, -3, B.AIR); h.box(-2, 0, -2, 2, 3, 2, B.AIR); P(0, 0, 0, B.GOLD); P(0, 3, 0, B.LAMP);
  });
  add('clock', 'برج الساعة', '#c9c3b6', [-4, 4, -4, 4, 22], P => {
    const h = H(P); h.walls(-2, 0, -2, 2, 15, 2, B.BRICK); P(0, 0, -2, B.AIR); P(0, 1, -2, B.AIR);
    for (let y = 0; y < 15; y++) P(y % 2 ? 1 : -1, y, 1, B.PLANK);
    for (const [ax, az, s] of [[0, -3, 'z'], [0, 3, 'z'], [-3, 0, 'x'], [3, 0, 'x']]) for (let a = -1; a <= 1; a++) for (let y = 11; y <= 13; y++) { const x = s === 'z' ? a : ax, z = s === 'z' ? az : a; P(x, y, z, (a === 0 && y >= 12) || (a === 1 && y === 12) ? B.WBLACK : B.MWHITE); }
    h.roof(-3, -3, 3, 3, 16, B.ROOF); P(0, 15, 0, B.LAMP);
  });
  add('bridge', 'جسر', '#8a5d33', [-3, 3, -11, 11, 7], P => {
    const h = H(P);
    for (let z = -10; z <= 10; z++) { const y = Math.max(0, 3 - Math.max(0, Math.abs(z) - 6)); h.box(-2, y - 1, z, 2, y - 1, z, B.PLANK); P(-2, y, z, B.LOG); P(2, y, z, B.LOG); h.box(-1, y, z, 1, y + 3, z, B.AIR); }
    for (const z of [-5, 0, 5]) { h.box(-2, -6, z, -2, 1, z, B.STONE); h.box(2, -6, z, 2, 1, z, B.STONE); P(-2, 4, z, B.LAMP); P(2, 4, z, B.LAMP); }
    for (let z = -10; z <= 10; z++) { P(-1, -1, z, P.keep); }
  }, { flat: false });
  add('grandpa', 'بيت جدّو', '#7a4fb0', [-8, 8, -8, 7, 9], P => {
    const h = H(P); h.box(-4, -1, -2, 4, -1, 5, B.PLANK); h.walls(-4, 0, -2, 4, 3, 5, B.MUD, B.LOG);
    P(0, 0, -2, B.AIR); P(0, 1, -2, B.AIR); P(-2, 2, -2, B.GLASS); P(2, 2, -2, B.GLASS); P(-4, 2, 2, B.GLASS); P(4, 2, 2, B.GLASS);
    h.roof(-5, -3, 5, 6, 4, B.ROOF); P(2, 3, 3, B.LAMP); h.box(-3, 0, 4, -2, 0, 4, B.WRED);
    for (let x = -8; x <= 8; x++) { P(x, 0, -8, x % 2 ? B.PLANK : B.LOG); P(x, 0, 7, x % 2 ? B.PLANK : B.LOG); }
    for (let z = -8; z <= 7; z++) { P(-8, 0, z, z % 2 ? B.PLANK : B.LOG); P(8, 0, z, z % 2 ? B.PLANK : B.LOG); }
    P(0, 0, -8, B.AIR); for (let z = -7; z <= -3; z++) P(0, -1, z, B.PATH);
    for (const [x, z, c] of [[-6, -6, B.WRED], [-5, -5, B.WYEL], [-6, -4, B.WPINK], [5, -6, B.WRED], [6, -5, B.WYEL], [5, -4, B.WPINK]]) P(x, 0, z, c);
    h.walls(5, 0, 2, 7, 1, 4, B.STONE); P(6, 0, 3, B.WATER); P(6, -1, 3, B.WATER); h.box(5, 3, 2, 7, 3, 4, B.ROOF); P(5, 2, 2, B.LOG); P(7, 2, 4, B.LOG);
    h.box(-7, 0, 1, -7, 0, 3, B.PLANK); tree0(P, -6, 5);
  });
  function tree0(P, x, z) { for (let y = 0; y < 4; y++) P(x, y, z, B.LOG); H(P).ball(x, 5, z, 2.4, B.LEAF, true); }
  add('tower', 'برج المراقبة', '#c9c3b6', [-3, 3, -3, 3, 12], P => {
    const h = H(P); h.walls(-2, 0, -2, 2, 8, 2, B.BRICK); h.box(-2, 9, -2, 2, 9, 2, B.PLANK);
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if ((Math.abs(x) === 2 || Math.abs(z) === 2) && (x + z) % 2 === 0) P(x, 10, z, B.BRICK);
    P(0, 0, -2, B.AIR); P(0, 1, -2, B.AIR); P(0, 10, 0, B.LAMP); P(2, 6, 0, B.GLASS); P(-2, 6, 0, B.GLASS);
    for (let y = 0; y < 9; y++) P(y % 2 ? 1 : -1, y, 1, B.PLANK);
  });
  add('tree', 'شجرة', '#4fae3f', [-3, 3, -3, 3, 8], P => tree0(P, 0, 0), { flat: false, d: 3 });
  add('igloo', 'كوخ ثلجي', '#eaf4fa', [-4, 4, -5, 4, 5], P => {
    const h = H(P); h.box(-3, -1, -3, 3, -1, 3, B.SNOW);
    for (let y = 0; y <= 3; y++) { const r = Math.sqrt(Math.max(0, 12.5 - y * y * 1.1)); h.ring(0, 0, y, r, B.SNOWB); h.disc(0, 0, y, r - 1, B.AIR); }
    h.disc(0, 0, 4, 1.5, B.SNOWB); h.box(0, 0, -4, 0, 1, -3, B.AIR); P(-1, 0, -4, B.SNOWB); P(1, 0, -4, B.SNOWB); P(0, 2, -4, B.SNOWB); P(1, 0, 1, B.LAMP);
  });
  return T;
})();
