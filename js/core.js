/* =====================================================================
   مغامرات آدم وأسينات وتيم — المحرّك المشترك لكل العوالم
   الملفات:
     js/dialogs.js   جمل الحوار
     js/core.js      هذا الملف: الرسوم، الفيزياء، الشخصيات، الواجهة، الصوت، الحفظ
     js/w_island.js  جزيرة المغامرات
     js/w_desert.js  صحراء الأهرامات
     js/w_snow.js    جبال الثلج
     js/w_build.js   عالم البناء
     js/main.js      خريطة العوالم وتشغيل اللعبة
   ===================================================================== */
'use strict';
function nz(a, b) { return a !== undefined && a !== null ? a : b; }   // بديل ?? للأجهزة القديمة
const GAME_VERSION = '2.3';   // غيّر هذا الرقم عند كل تحديث لتعرف أن النسخة الجديدة وصلت

/* ---------------------------------------------------------------- utils */
const $ = id => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function hash2(x, z) { let h = x * 374761393 + z * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}
function fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vnoise(x * f, z * f); a *= 0.5; f *= 2; } return s / 0.9375; }
let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const setSeed = s => { seed = s; };
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};

/* ---------------------------------------------------------------- blocks */
const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, LOG: 5, LEAF: 6, WATER: 7, PLANK: 8, BRICK: 9, ROOF: 10, GLASS: 11, CAVE: 12, SNOW: 13,
  PATH: 14, TORCH: 15, PAD: 16, VINE: 17, MR: 18, MB: 19, MY: 20, MG: 21, MARBLE: 22, BANNER: 23, DLEAF: 24, WOOL: 25, SSTONE: 26,
  CARVED: 27, CACTUS: 28, ICE: 29, SNOWB: 30, MUD: 31, WRED: 32, WBLUE: 33, WYEL: 34, WGREEN: 35, WPINK: 36, WBLACK: 37, WORANGE: 38,
  GOLD: 39, LAMP: 40, MPURPLE: 41, MWHITE: 42,
  DIAMOND: 43, EMERALD: 44, RAINBOW: 45, MAGIC: 46, OBSID: 47, CANDY: 48
};
const BNAME = { 1: 'عشب', 2: 'تراب', 3: 'حجر', 4: 'رمل', 5: 'جذع', 6: 'أوراق', 8: 'خشب', 9: 'طوب', 10: 'قرميد', 11: 'زجاج', 13: 'ثلج', 14: 'ممر', 22: 'رخام', 24: 'أوراق داكنة', 25: 'صوف أبيض', 26: 'حجر رملي', 27: 'حجر منقوش', 28: 'صبّار', 29: 'جليد', 30: 'طوب ثلجي', 31: 'طين', 32: 'أحمر', 33: 'أزرق', 34: 'أصفر', 35: 'أخضر', 36: 'وردي', 37: 'أسود', 38: 'برتقالي', 39: 'ذهب', 40: 'مصباح', 12: 'حجر داكن', 23: 'راية', 7: 'ماء', 43: 'ألماس', 44: 'زمرّد', 45: 'قوس قزح', 46: 'حجر سحري', 47: 'حجر بركاني', 48: 'حلوى' };
// minimap / fallback colours
const MM = {
  1: 0x6cc04a, 2: 0x8a6a3e, 3: 0x9aa0a6, 4: 0xead9a0, 5: 0x8a5d33, 6: 0x4fae3f, 7: 0x3d8fd0, 8: 0xc69257, 9: 0xc9c3b6, 10: 0xd9573f, 11: 0xbfe9f7,
  12: 0x5d5a63, 13: 0xf4f8fb, 14: 0xd8c08a, 15: 0xffcf5a, 16: 0x9f7bff, 17: 0x3e9b3a, 18: 0xe5484d, 19: 0x3d7ae0, 20: 0xffd23f, 21: 0x3fbf5a,
  22: 0xf2efe8, 23: 0xc8323c, 24: 0x3c8f34, 25: 0xf4f4f4, 26: 0xe3c98d, 27: 0xd9bd7e, 28: 0x4f9a3a, 29: 0xa9e4f5, 30: 0xeaf4fa, 31: 0xb98454,
  32: 0xd9353a, 33: 0x3567d6, 34: 0xf6c935, 35: 0x46b04a, 36: 0xf48fb8, 37: 0x2a2a30, 38: 0xf28a2e, 39: 0xffcf3a, 40: 0xffe08a, 41: 0x9a5ae0, 42: 0xffffff,
  43: 0x7ff0f0, 44: 0x2fd07a, 45: 0xff7ad0, 46: 0xc77dff, 47: 0x2a1f3a, 48: 0xffb3d9
};

/* ------------------------------------------------ procedural texture atlas */
const TS = 16, AT = 8;     // 16px tiles, 8x8 atlas
const atlasCanvas = document.createElement('canvas'); atlasCanvas.width = atlasCanvas.height = TS * AT;
const actx = atlasCanvas.getContext('2d');
const TILE = {}; let tileN = 0;
function hexRGB(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
function rgbStr(c, k = 1) { return `rgb(${clamp(c[0] * k | 0, 0, 255)},${clamp(c[1] * k | 0, 0, 255)},${clamp(c[2] * k | 0, 0, 255)})`; }
function tile(name, paint) {
  const i = tileN++, x0 = (i % AT) * TS, y0 = Math.floor(i / AT) * TS;
  let s = i * 977 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const P = (x, y, c, k = 1) => { actx.fillStyle = rgbStr(c, k); actx.fillRect(x0 + x, y0 + y, 1, 1); };
  paint(P, r);
  TILE[name] = i;
}
const noiseFill = (P, r, base, v = 0.12) => { const c = hexRGB(base); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) P(x, y, c, 1 - v + r() * v * 2); };
function makeAtlas() {
  const solid = (n, h, v = 0.1) => tile(n, (P, r) => noiseFill(P, r, h, v));
  tile('grassTop', (P, r) => { noiseFill(P, r, 0x6cc04a, 0.14); for (let i = 0; i < 14; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(0x58a83a)); });
  tile('grassSide', (P, r) => { noiseFill(P, r, 0x8a6a3e, 0.14); for (let x = 0; x < 16; x++) { const d = 3 + (r() * 2.2 | 0); for (let y = 0; y < d; y++) P(x, y, hexRGB(0x6cc04a), 0.9 + r() * 0.2); } });
  solid('dirt', 0x8a6a3e, 0.15);
  tile('stone', (P, r) => { noiseFill(P, r, 0x9aa0a6, 0.1); for (let i = 0; i < 10; i++) { const x = r() * 15 | 0, y = r() * 15 | 0; P(x, y, hexRGB(0x7d838a)); P(x + 1, y, hexRGB(0x80868d)); } });
  solid('sand', 0xead9a0, 0.07);
  tile('logSide', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(x, y, hexRGB(x % 4 === 0 ? 0x6a4423 : 0x8a5d33), 0.9 + r() * 0.2); });
  tile('logTop', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); P(x, y, hexRGB(d > 7 ? 0x6a4423 : (d | 0) % 3 === 0 ? 0xa8794a : 0xc69a62), 0.92 + r() * 0.15); } });
  tile('leaf', (P, r) => { noiseFill(P, r, 0x4fae3f, 0.2); for (let i = 0; i < 20; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(r() < 0.5 ? 0x2f7a28 : 0x7ccf5c)); });
  tile('dleaf', (P, r) => { noiseFill(P, r, 0x3c8f34, 0.2); for (let i = 0; i < 20; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(r() < 0.5 ? 0x245f20 : 0x5aa84a)); });
  tile('plank', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const line = y % 4 === 3 || (x === ((y >> 2) * 5 + 3) % 16 && y % 4 !== 3); P(x, y, hexRGB(line ? 0x8a5a2b : 0xc69257), 0.93 + r() * 0.12); } });
  tile('brick', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const row = y >> 2, off = row % 2 ? 4 : 0; const m = y % 4 === 3 || (x + off) % 8 === 7; P(x, y, hexRGB(m ? 0x8f8a80 : 0xc9c3b6), 0.93 + r() * 0.12); } });
  tile('roof', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const m = y % 4 === 3 || ((x + (y >> 2) * 2) % 6 === 5); P(x, y, hexRGB(m ? 0x9c3326 : 0xd9573f), 0.92 + r() * 0.14); } });
  tile('glass', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const f = x === 0 || y === 0 || x === 15 || y === 15; const hl = (x + y === 10 || x + y === 11) && x > 2 && x < 9; P(x, y, hexRGB(f ? 0xe8f6fb : hl ? 0xffffff : 0xa8dcef)); } });
  tile('cave', (P, r) => { noiseFill(P, r, 0x5d5a63, 0.14); });
  tile('snowTop', (P, r) => { noiseFill(P, r, 0xf4f8fb, 0.04); for (let i = 0; i < 8; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(0xd6e6f2)); });
  tile('snowSide', (P, r) => { noiseFill(P, r, 0x8a6a3e, 0.14); for (let x = 0; x < 16; x++) { const d = 4 + (r() * 2.5 | 0); for (let y = 0; y < d; y++) P(x, y, hexRGB(0xf4f8fb), 0.97 + r() * 0.05); } });
  tile('path', (P, r) => { noiseFill(P, r, 0xd8c08a, 0.1); for (let i = 0; i < 9; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(0xa88f5e)); });
  tile('pad', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); P(x, y, hexRGB(d < 4 ? 0xfff2a8 : d < 6 ? 0xd9b8ff : 0x9f7bff)); } });
  const frame = (n, h) => tile(n, (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const f = x < 1 || y < 1 || x > 14 || y > 14; P(x, y, hexRGB(f ? 0x3b3740 : h), f ? 1 : 0.95 + r() * 0.1); } });
  frame('mr', 0xe5484d); frame('mb', 0x3d7ae0); frame('my', 0xffd23f); frame('mg', 0x3fbf5a); frame('mpurple', 0x9a5ae0); frame('mwhite', 0xf8fbff);
  tile('marble', (P, r) => { noiseFill(P, r, 0xf2efe8, 0.03); for (let i = 0; i < 16; i++) P(i, (8 + Math.sin(i * 0.7) * 4) | 0, hexRGB(0xc9c4ba)); });
  tile('banner', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(x, y, hexRGB(y > 5 && y < 9 ? 0xffd23f : 0xc8323c), 0.95 + r() * 0.1); });
  const wool = (n, h) => tile(n, (P, r) => { const c = hexRGB(h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(x, y, c, ((x + y) % 2 ? 0.94 : 1.02) * (0.96 + r() * 0.08)); });
  wool('wool', 0xf4f4f4); wool('wred', 0xd9353a); wool('wblue', 0x3567d6); wool('wyel', 0xf6c935); wool('wgreen', 0x46b04a); wool('wpink', 0xf48fb8); wool('wblack', 0x2a2a30); wool('worange', 0xf28a2e);
  tile('sstoneTop', (P, r) => noiseFill(P, r, 0xe8cf95, 0.05));
  tile('sstoneSide', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(x, y, hexRGB(y % 8 === 7 ? 0xc9ad6c : y < 3 ? 0xeed7a0 : 0xe3c98d), 0.95 + r() * 0.08); });
  tile('carved', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const g = (x === 7 || x === 8) && y > 3 && y < 12 || (y === 5 && x > 4 && x < 11) || (Math.hypot(x - 7.5, y - 3) < 2 && Math.hypot(x - 7.5, y - 3) > 1); P(x, y, hexRGB(g ? 0x9c7d43 : 0xd9bd7e), 0.95 + r() * 0.08); } });
  tile('cactusSide', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { P(x, y, hexRGB(x % 5 === 0 ? 0x3d7f2c : 0x4f9a3a), 0.92 + r() * 0.15); } for (let i = 0; i < 8; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(0xf0f0d0)); });
  tile('cactusTop', (P, r) => { noiseFill(P, r, 0x5aa846, 0.1); for (let i = 0; i < 16; i++) { P(i, 0, hexRGB(0x3d7f2c)); P(0, i, hexRGB(0x3d7f2c)); P(15, i, hexRGB(0x3d7f2c)); P(i, 15, hexRGB(0x3d7f2c)); } });
  tile('ice', (P, r) => { noiseFill(P, r, 0xa9e4f5, 0.05); for (let i = 0; i < 3; i++) { const y0 = r() * 16 | 0; for (let x = 0; x < 16; x++) P(x, (y0 + x * 0.6 | 0) % 16, hexRGB(0xeafaff)); } });
  tile('snowb', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const off = (y >> 3) % 2 ? 8 : 0; const m = y % 8 === 7 || (x + off) % 16 === 15; P(x, y, hexRGB(m ? 0xc4d8e6 : 0xeaf4fa), 0.98 + r() * 0.04); } });
  tile('mud', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const off = (y >> 2) % 2 ? 4 : 0; const m = y % 4 === 3 || (x + off) % 8 === 7; P(x, y, hexRGB(m ? 0x8f6238 : 0xb98454), 0.93 + r() * 0.12); } });
  tile('gold', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x < 1 || y < 1 || x > 14 || y > 14; P(x, y, hexRGB(e ? 0xd9a514 : (x + y) % 7 === 0 ? 0xfff3a6 : 0xffcf3a)); } });
  tile('lamp', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x < 2 || y < 2 || x > 13 || y > 13; P(x, y, hexRGB(e ? 0x8a5a2b : 0xffe08a), e ? 1 : 0.95 + r() * 0.1); } });
  const gem = (n, base, hi, dark) => tile(n, (P, r) => { noiseFill(P, r, 0x9aa0a6, 0.08); for (let i = 0; i < 7; i++) { const x = 1 + r() * 12 | 0, y = 1 + r() * 12 | 0; P(x, y, hexRGB(dark)); P(x + 1, y, hexRGB(base)); P(x, y + 1, hexRGB(base)); P(x + 1, y + 1, hexRGB(hi)); } });
  gem('diamond', 0x7ff0f0, 0xe8ffff, 0x2aa8b8); gem('emerald', 0x2fd07a, 0xb8ffd8, 0x16804a);
  tile('rainbow', (P, r) => { const C = [0xff4a4a, 0xff9a3a, 0xffe14a, 0x5ad35a, 0x4a9aff, 0x9a5aff]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(x, y, hexRGB(C[((x + y) / 3 | 0) % 6]), 0.95 + r() * 0.08); });
  tile('magic', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); P(x, y, hexRGB(d < 3 ? 0xffffff : d < 6 ? 0xe2b8ff : 0x9a4ae0), 0.9 + r() * 0.15); } });
  tile('obsid', (P, r) => { noiseFill(P, r, 0x2a1f3a, 0.12); for (let i = 0; i < 6; i++) P(r() * 16 | 0, r() * 16 | 0, hexRGB(0x6a4aa0)); });
  tile('candy', (P, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) P(x, y, hexRGB(((x + y) >> 2) % 2 ? 0xffffff : 0xff6aa8)); });
  tile('torch', (P, r) => noiseFill(P, r, 0xffcf5a, 0.1));
  tile('water', (P, r) => noiseFill(P, r, 0x3d8fd0, 0.05));
}
makeAtlas();
const T = TILE;
// block -> [top, side, bottom] tiles + flags
const BL = [];
const defB = (id, top, side = top, bot = side, o = {}) => { BL[id] = Object.assign({ t: [T[top], T[side], T[bot]], solid: true, opaque: true }, o); };
defB(B.GRASS, 'grassTop', 'grassSide', 'dirt'); defB(B.DIRT, 'dirt'); defB(B.STONE, 'stone'); defB(B.SAND, 'sand');
defB(B.LOG, 'logTop', 'logSide', 'logTop'); defB(B.LEAF, 'leaf'); defB(B.DLEAF, 'dleaf'); defB(B.PLANK, 'plank'); defB(B.BRICK, 'brick');
defB(B.ROOF, 'roof'); defB(B.GLASS, 'glass', 'glass', 'glass', { opaque: false }); defB(B.CAVE, 'cave'); defB(B.SNOW, 'snowTop', 'snowSide', 'dirt');
defB(B.PATH, 'path', 'dirt', 'dirt'); defB(B.PAD, 'pad', 'mb', 'mb'); defB(B.MR, 'mr'); defB(B.MB, 'mb'); defB(B.MY, 'my'); defB(B.MG, 'mg');
defB(B.MPURPLE, 'mpurple'); defB(B.MWHITE, 'mwhite'); defB(B.MARBLE, 'marble'); defB(B.BANNER, 'banner'); defB(B.WOOL, 'wool');
defB(B.WRED, 'wred'); defB(B.WBLUE, 'wblue'); defB(B.WYEL, 'wyel'); defB(B.WGREEN, 'wgreen'); defB(B.WPINK, 'wpink'); defB(B.WBLACK, 'wblack'); defB(B.WORANGE, 'worange');
defB(B.SSTONE, 'sstoneTop', 'sstoneSide', 'sstoneTop'); defB(B.CARVED, 'sstoneTop', 'carved', 'sstoneTop'); defB(B.CACTUS, 'cactusTop', 'cactusSide', 'cactusTop');
defB(B.ICE, 'ice'); defB(B.SNOWB, 'snowb'); defB(B.MUD, 'mud'); defB(B.GOLD, 'gold'); defB(B.LAMP, 'lamp');
defB(B.DIAMOND, 'diamond'); defB(B.EMERALD, 'emerald'); defB(B.RAINBOW, 'rainbow'); defB(B.MAGIC, 'magic'); defB(B.OBSID, 'obsid'); defB(B.CANDY, 'candy');
defB(B.TORCH, 'torch', 'torch', 'torch', { solid: false, opaque: false }); defB(B.VINE, 'leaf', 'leaf', 'leaf', { solid: false, opaque: false });
defB(B.WATER, 'water', 'water', 'water', { solid: false, opaque: false });
function tileIcon(id, size = 40) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const t = nz(BL[id].t[1], BL[id].t[0]);
  x.drawImage(atlasCanvas, (t % AT) * TS, Math.floor(t / AT) * TS, TS, TS, 0, 0, size, size);
  return c.toDataURL();
}

/* ---------------------------------------------------------------- world data */
let W = 112, D = 112, WL = 6;
const HG = 48;
let vox = new Uint8Array(1), hm = new Int16Array(1);
function allocWorld(w, d, wl) { W = w; D = d; WL = wl; vox = new Uint8Array(W * HG * D); hm = new Int16Array(W * D); }
const I = (x, y, z) => (y * D + z) * W + x;
const inb = (x, y, z) => x >= 0 && x < W && z >= 0 && z < D && y >= 0 && y < HG;
const get = (x, y, z) => inb(x, y, z) ? vox[I(x, y, z)] : 0;
const set = (x, y, z, t) => { if (inb(x, y, z)) vox[I(x, y, z)] = t; };
function fill(x0, y0, z0, x1, y1, z1, t) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, t); }
const dyn = new Map();
function solidAt(x, y, z) {
  if (x < 0 || z < 0 || x >= W || z >= D || y < 0) return true;
  if (y >= HG) return false;
  const i = I(x, y, z);
  if (dyn.has(i)) return true;
  const b = BL[vox[i]]; return b ? b.solid : false;
}
function topY(x, z) { x = Math.floor(x); z = Math.floor(z); for (let y = HG - 1; y >= 0; y--) { const t = get(x, y, z); if (t && t !== B.LEAF && t !== B.WATER && t !== B.DLEAF && t !== B.VINE && t !== B.TORCH) return y + 1; } return 0; }
const H = (x, z) => hm[Math.round(x) + Math.round(z) * W];
function flattenList(flats, x, z, h) {
  for (const [fx, fz, fr, fh, fb] of flats) { const d = Math.hypot(x - fx, z - fz); if (d < fr) h = fh; else if (d < fr + fb) h = lerp(fh, h, smooth((d - fr) / fb)); }
  return h;
}
function fillColumns(topFn, waterTop) {
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const k = x + z * W, h = hm[k], tp = topFn(x, z, h, waterTop ? waterTop[k] : 0);
    for (let y = 0; y < h; y++) vox[I(x, y, z)] = y === h - 1 ? tp[0] : y >= h - 4 ? tp[1] : tp[2];
    if (waterTop) for (let y = h; y < waterTop[k]; y++) vox[I(x, y, z)] = B.WATER;
  }
}
function tree(x, z, opt = {}) {
  const g = nz(opt.g, hm[x + z * W]), th = nz(opt.h, 4 + Math.floor(rnd() * 2)), leaf = nz(opt.leaf, rnd() < 0.4 ? B.DLEAF : B.LEAF);
  if (opt.pine) {
    for (let y = g; y < g + th + 3; y++) set(x, y, z, B.LOG);
    for (let k = 0; k < 4; k++) { const r = 3 - k * 0.7, y = g + 2 + k * 1.6 | 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz <= r * r && get(x + dx, y, z + dz) === B.AIR) { set(x + dx, y, z + dz, leaf); if (opt.snowy && get(x + dx, y + 1, z + dz) === B.AIR && rnd() < 0.6) set(x + dx, y + 1, z + dz, B.SNOW); } }
    set(x, g + th + 3, z, leaf); return;
  }
  if (opt.palm) {
    for (let y = g; y < g + 6; y++) set(x, y, z, B.LOG);
    const y = g + 6; set(x, y, z, B.LEAF);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= 3; k++) { set(x + dx * k, y - (k === 3 ? 1 : 0), z + dz * k, B.LEAF); }
    for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) set(x + dx, y, z + dz, B.LEAF);
    return;
  }
  for (let y = g + th - 2; y <= g + th + 2; y++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const dy = y - (g + th);
    if (dx * dx + dz * dz + dy * dy * 1.3 <= 6.5 && get(x + dx, y, z + dz) === B.AIR) set(x + dx, y, z + dz, leaf);
  }
  for (let y = g; y < g + th; y++) set(x, y, z, B.LOG);
}

/* ---------------------------------------------------------------- meshing */
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], s: 0.8 }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], s: 0.8 },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0], s: 1.0 }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], s: 0.55 },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], s: 0.7 }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0], s: 0.7 }
];
const AOL = [0.55, 0.72, 0.87, 1.0];
const isOpaque = t => { const b = BL[t]; return b ? b.opaque : false; };
const occ = (x, y, z) => { const b = BL[get(x, y, z)]; return b && b.solid && b.opaque ? 1 : 0; };
const EPS = 0.5 / (TS * AT);
function buildChunk(cx, cz, mode) {
  const pos = [], col = [], nor = [], uv = [], idx = [];
  const x0 = cx * 16, z0 = cz * 16;
  for (let y = 0; y < HG; y++) for (let z = z0; z < Math.min(z0 + 16, D); z++) for (let x = x0; x < Math.min(x0 + 16, W); x++) {
    const t = vox[I(x, y, z)];
    if (t === B.AIR) continue;
    if (mode === 'water' ? t !== B.WATER : (t === B.WATER || t === B.VINE || t === B.TORCH)) continue;
    const def = BL[t];
    for (let fi = 0; fi < 6; fi++) {
      const F = FACES[fi], nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
      const nt = get(nx, ny, nz);
      if (mode === 'water') { if (nt !== B.AIR) continue; }
      else {
        if (isOpaque(nt)) continue;
        if (nt === t && !def.opaque) continue;
        if ((t === B.LEAF || t === B.DLEAF) && (nt === B.LEAF || nt === B.DLEAF)) continue;
      }
      const tl = mode === 'water' ? 0 : def.t[fi === 2 ? 0 : fi === 3 ? 2 : 1];
      const tu = (tl % AT) / AT, tvTop = 1 - Math.floor(tl / AT) / AT, tw = 1 / AT;
      const cxF = x + 0.5 + F.n[0] * 0.5, cyF = y + 0.5 + F.n[1] * 0.5 - (mode === 'water' && fi === 2 ? 0.15 : 0), czF = z + 0.5 + F.n[2] * 0.5;
      const vi = pos.length / 3, aos = [];
      for (const [s, tt] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = cxF + 0.5 * (s * F.u[0] + tt * F.v[0]), py = cyF + 0.5 * (s * F.u[1] + tt * F.v[1]), pz = czF + 0.5 * (s * F.u[2] + tt * F.v[2]);
        pos.push(px, py, pz); nor.push(F.n[0], F.n[1], F.n[2]);
        const lx = Math.round(px - x), ly = Math.round(py - y), lz = Math.round(pz - z);
        let U, V;
        if (F.n[1] !== 0) { U = lx; V = lz; } else if (F.n[0] !== 0) { U = F.n[0] > 0 ? 1 - lz : lz; V = ly; } else { U = F.n[2] > 0 ? lx : 1 - lx; V = ly; }
        uv.push(tu + EPS + U * (tw - 2 * EPS), tvTop - tw + EPS + V * (tw - 2 * EPS));
        let ao = 3;
        if (mode !== 'water' && t !== B.PAD && t !== B.LAMP) {
          const s1 = occ(nx + s * F.u[0], ny + s * F.u[1], nz + s * F.u[2]);
          const s2 = occ(nx + tt * F.v[0], ny + tt * F.v[1], nz + tt * F.v[2]);
          const cc = occ(nx + s * F.u[0] + tt * F.v[0], ny + s * F.u[1] + tt * F.v[1], nz + s * F.u[2] + tt * F.v[2]);
          ao = (s1 && s2) ? 0 : 3 - (s1 + s2 + cc);
        }
        aos.push(ao);
        if (mode === 'water') col.push(0.25, 0.6, 0.85);
        else { const k = (t === B.LAMP ? 1.15 : F.s) * AOL[ao]; col.push(k, k, k); }
      }
      if (aos[0] + aos[2] < aos[1] + aos[3]) idx.push(vi + 1, vi + 2, vi + 3, vi + 1, vi + 3, vi);
      else idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}

/* ---------------------------------------------------------------- renderer */
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.25 : 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const SKY_TOP = new THREE.Color(0x4fa8e0), SKY_BOT = new THREE.Color(0xcfefff);
scene.fog = new THREE.Fog(0xbfe6f8, 55, 150);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: SKY_TOP }, bot: { value: SKY_BOT } },
  vertexShader: 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: 'uniform vec3 top,bot;varying vec3 vp;void main(){float t=clamp(vp.y*1.6+0.15,0.0,1.0);gl_FragColor=vec4(mix(bot,top,t),1.0);}'
}));
scene.add(sky);
const hemi = new THREE.HemisphereLight(0xdff2ff, 0x6a8a4a, 0.72); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 0.85);
sun.castShadow = true; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);
scene.add(new THREE.AmbientLight(0xffffff, 0.12));
function applyPalette(p) {
  SKY_TOP.setHex(p.top); SKY_BOT.setHex(p.bot); scene.fog.color.setHex(p.fog); scene.fog.near = p.near || 55; scene.fog.far = p.far || 150;
  hemi.color.setHex(p.hemi || 0xdff2ff); hemi.groundColor.setHex(p.ground || 0x6a8a4a); hemi.intensity = p.hemiI || 0.72;
  sun.color.setHex(p.sun || 0xfff0d8); sun.intensity = p.sunI || 0.85;
}
const atlasTex = new THREE.CanvasTexture(atlasCanvas);
atlasTex.magFilter = THREE.NearestFilter; atlasTex.minFilter = THREE.NearestFilter; atlasTex.generateMipmaps = false;
const terrainMat = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true });
const waterUni = { uTime: { value: 0 } };
const waterMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.78, depthWrite: false });
waterMat.onBeforeCompile = sh => {
  sh.uniforms.uTime = waterUni.uTime;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying vec3 vW;varying float vUp;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp=normal.y;if(normal.y>0.5){transformed.y+=sin(position.x*1.3+uTime*1.6)*0.05+cos(position.z*1.1+uTime*1.3)*0.05;}vW=position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying vec3 vW;varying float vUp;')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat st=vUp>0.5?(sin(vW.x*2.0+vW.z*1.5+uTime*2.0)*0.5+0.5)*0.12:(sin(vW.y*5.0+uTime*9.0)*0.5+0.5)*0.35;gl_FragColor.rgb+=vec3(st);');
};
const torchMat = new THREE.MeshBasicMaterial({ color: 0xffc94a });
const terrain = new THREE.Group(); scene.add(terrain);
const chunks = {};
function remeshChunk(cx, cz) {
  const key = cx + ',' + cz, old = chunks[key];
  if (old) for (const m of [old.s, old.w]) if (m) { terrain.remove(m); m.geometry.dispose(); }
  const c = {};
  const g = buildChunk(cx, cz, 'solid'); if (g) { c.s = new THREE.Mesh(g, terrainMat); c.s.castShadow = c.s.receiveShadow = true; terrain.add(c.s); }
  const wg = buildChunk(cx, cz, 'water'); if (wg) { c.w = new THREE.Mesh(wg, waterMat); c.w.renderOrder = 2; terrain.add(c.w); }
  chunks[key] = c;
}
function remeshAt(x, z) {
  const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
  remeshChunk(cx, cz);
  if (x % 16 === 0 && cx > 0) remeshChunk(cx - 1, cz); if (x % 16 === 15 && x < W - 1) remeshChunk(cx + 1, cz);
  if (z % 16 === 0 && cz > 0) remeshChunk(cx, cz - 1); if (z % 16 === 15 && z < D - 1) remeshChunk(cx, cz + 1);
}
function buildTerrain(opt = {}) {
  for (let cz = 0; cz < Math.ceil(D / 16); cz++) for (let cx = 0; cx < Math.ceil(W / 16); cx++) remeshChunk(cx, cz);
  if (opt.sea !== false) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: opt.seaColor || 0x3b8fc4 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, nz(opt.seaY, WL - 0.25), D / 2); sea.receiveShadow = true; scene.add(sea);
  }
  const vineMat = new THREE.MeshLambertMaterial({ color: 0x3e9b3a, side: THREE.DoubleSide });
  for (let y = 0; y < HG; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const t = vox[I(x, y, z)];
    if (t === B.VINE) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1), vineMat); m.position.set(x + 0.5, y + 0.5, z + 0.08); scene.add(m); }
    if (t === B.TORCH) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), torchMat); m.position.set(x + 0.5, y + 0.4, z + 0.5); scene.add(m); }
  }
  if (opt.flowers) {
    const N = isTouch ? 240 : 400, inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), new THREE.MeshLambertMaterial(), N);
    const mtx = new THREE.Matrix4(), cols = opt.flowerCols || [0xff8fb1, 0xffffff, 0xb48cff, 0xffd84a, 0xff6b4a];
    let n = 0;
    for (let i = 0; i < 5000 && n < N; i++) {
      const x = Math.floor(rnd() * W), z = Math.floor(rnd() * D), h = hm[x + z * W];
      if (get(x, h - 1, z) !== (opt.flowerOn || B.GRASS) || get(x, h, z) !== B.AIR) continue;
      mtx.makeTranslation(x + 0.2 + rnd() * 0.6, h + 0.11, z + 0.2 + rnd() * 0.6);
      inst.setMatrixAt(n, mtx); inst.setColorAt(n, new THREE.Color(cols[n % cols.length])); n++;
    }
    inst.count = n; scene.add(inst);
  }
}
const clouds = [];
function makeClouds(n = 12, col = 0xffffff) {
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(boxGeo, m); b.scale.set(4 + rnd() * 4, 1.6, 3 + rnd() * 3); b.position.set(k * 2.6 - 5, rnd() * 0.6, rnd() * 2 - 1); g.add(b); }
    g.position.set(rnd() * (W + 50) - 24, 42 + rnd() * 8, rnd() * (D + 50) - 24); scene.add(g); clouds.push(g);
  }
}

/* ---------------------------------------------------------------- voxel models */
const matCache = {};
const M = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function bx(parent, w, h, d, c, x, y, z, shadow = true) {
  const m = new THREE.Mesh(boxGeo, M(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = shadow; parent.add(m); return m;
}
const KIDS = {
  adam: { name: 'آدم', age: 8, color: '#5a7a2c', h: 1.6, speed: 4.3, ability: 'يدفع الصخور الثقيلة', desc: 'مستكشف شجاع يرتدي جاكيتاً زيتونياً.' },
  asinat: { name: 'أسينات', age: 8, color: '#e0559a', h: 1.6, speed: 4.3, ability: 'تحل الألغاز والأبواب السرية', desc: 'ذكية جداً وتحب الألغاز، ملابسها وردية.' },
  taim: { name: 'تيم', age: 6, color: '#d32f2f', h: 0.88, speed: 5.0, ability: 'يدخل الأنفاق ويقفز عالياً', desc: 'صغير وسريع، يرتدي الأحمر والأسود.' }
};
const ORDER = ['adam', 'asinat', 'taim'];
function makeKid(who, outfit) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = who === 'asinat' ? 0xf0c09a : who === 'taim' ? 0xe3aa82 : 0xe2a67c;
  const P = {}, limb = (x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); body.add(g); return g; };
  const cold = outfit === 'snow';
  const pant = who === 'asinat' ? 0xf6b3cc : 0x1d1d22, shoe = cold ? 0x6a4325 : who === 'asinat' ? 0xffffff : who === 'taim' ? 0x2b2b30 : 0x6b6f75;
  P.legL = limb(-0.12, 0.62); P.legR = limb(0.12, 0.62);
  for (const L of [P.legL, P.legR]) { bx(L, 0.21, 0.5, 0.24, pant, 0, -0.25, 0); bx(L, cold ? 0.25 : 0.23, cold ? 0.2 : 0.12, 0.32, shoe, 0, cold ? -0.52 : -0.56, 0.04); }
  if (who === 'adam') {
    bx(body, 0.5, 0.56, 0.3, 0x556b2f, 0, 0.9, 0);
    for (const x of [-0.18, -0.06, 0.06, 0.18]) bx(body, 0.04, 0.56, 0.31, 0x3f5222, x, 0.9, 0, false);
    bx(body, 0.12, 0.5, 0.02, 0x15151a, 0, 0.92, 0.16, false); bx(body, 0.3, 0.06, 0.32, 0xe8dcc0, 0, 1.17, -0.02, false);
  } else if (who === 'asinat') {
    bx(body, 0.5, 0.56, 0.3, 0xf06ba5, 0, 0.9, 0); bx(body, 0.2, 0.22, 0.02, 0xffffff, 0, 0.92, 0.16, false);
    bx(body, 0.06, 0.06, 0.02, 0xffffff, -0.09, 1.05, 0.16, false); bx(body, 0.06, 0.06, 0.02, 0xffffff, 0.09, 1.05, 0.16, false);
    bx(body, 0.03, 0.03, 0.02, 0x222222, -0.04, 0.95, 0.172, false); bx(body, 0.03, 0.03, 0.02, 0x222222, 0.04, 0.95, 0.172, false);
    bx(body, 0.54, 0.1, 0.32, 0xd94e8f, 0, 0.65, 0);
  } else {
    bx(body, 0.5, 0.32, 0.3, 0x1b1b20, 0, 1.02, 0); bx(body, 0.5, 0.26, 0.3, 0xd32f2f, 0, 0.74, 0);
    bx(body, 0.4, 0.12, 0.12, 0x1b1b20, 0, 1.12, -0.18); bx(body, 0.14, 0.14, 0.02, 0xffffff, 0.1, 1.02, 0.16, false);
  }
  if (cold) bx(body, 0.56, 0.1, 0.36, who === 'adam' ? 0xe23d3d : who === 'asinat' ? 0xffffff : 0x3d7ae0, 0, 1.14, 0);   // scarf
  const sleeve = who === 'adam' ? 0x556b2f : who === 'asinat' ? 0xf06ba5 : 0xd32f2f;
  P.armL = limb(-0.33, 1.14); P.armR = limb(0.33, 1.14);
  for (const A of [P.armL, P.armR]) { bx(A, 0.16, 0.36, 0.18, sleeve, 0, -0.18, 0); bx(A, 0.14, 0.18, 0.16, cold ? 0x3d7ae0 : skin, 0, -0.44, 0); }
  const head = new THREE.Group(); head.position.set(0, 1.18, 0); body.add(head); P.head = head;
  bx(head, 0.5, 0.48, 0.46, skin, 0, 0.24, 0);
  P.eyes = [];
  for (const x of [-0.11, 0.11]) { P.eyes.push(bx(head, 0.1, 0.12, 0.02, 0x1a120d, x, 0.22, 0.235, false)); bx(head, 0.04, 0.04, 0.02, 0xffffff, x - 0.02, 0.25, 0.245, false); }
  bx(head, 0.08, 0.06, 0.02, 0xf2a19a, -0.18, 0.12, 0.235, false); bx(head, 0.08, 0.06, 0.02, 0xf2a19a, 0.18, 0.12, 0.235, false);
  bx(head, 0.12, 0.03, 0.02, 0x8a3a30, 0, 0.08, 0.235, false); bx(head, 0.05, 0.08, 0.05, skin, 0, 0.16, 0.25, false);
  if (who === 'adam') {
    const h = 0x16120f;
    bx(head, 0.54, 0.13, 0.5, h, 0, 0.52, 0); bx(head, 0.54, 0.34, 0.1, h, 0, 0.36, -0.22);
    bx(head, 0.06, 0.24, 0.4, h, -0.26, 0.38, -0.02); bx(head, 0.06, 0.24, 0.4, h, 0.26, 0.38, -0.02); bx(head, 0.52, 0.1, 0.06, h, 0, 0.42, 0.23);
  } else if (who === 'asinat') {
    const h = 0x110d0d;
    bx(head, 0.56, 0.14, 0.52, h, 0, 0.52, 0); bx(head, 0.56, 0.95, 0.12, h, 0, 0.02, -0.25);
    bx(head, 0.08, 0.7, 0.3, h, -0.28, 0.1, -0.05); bx(head, 0.08, 0.7, 0.3, h, 0.28, 0.1, -0.05);
    bx(head, 0.34, 0.12, 0.06, h, 0.08, 0.43, 0.23); bx(head, 0.16, 0.08, 0.06, h, -0.16, 0.44, 0.23);
    bx(head, 0.56, 0.06, 0.08, 0xffffff, 0, 0.5, 0.12, false);
    bx(head, 0.06, 0.06, 0.06, 0xe23d5a, -0.18, 0.53, 0.16, false); bx(head, 0.06, 0.06, 0.06, 0xe23d5a, 0.18, 0.53, 0.16, false);
  } else {
    const h = 0x3b2618;
    bx(head, 0.54, 0.14, 0.5, h, 0, 0.52, 0); bx(head, 0.54, 0.26, 0.1, h, 0, 0.38, -0.22);
    bx(head, 0.06, 0.18, 0.36, h, -0.26, 0.42, -0.02); bx(head, 0.06, 0.18, 0.36, h, 0.26, 0.42, -0.02);
    for (const [x, z] of [[-0.16, 0.12], [0.02, 0.16], [0.18, 0.08], [-0.06, -0.06], [0.14, -0.12]]) bx(head, 0.14, 0.1, 0.14, 0x4a3020, x, 0.62, z);
    bx(head, 0.3, 0.08, 0.06, h, -0.05, 0.44, 0.23);
  }
  if (outfit === 'desert') { bx(head, 0.6, 0.08, 0.56, 0xf4e6c8, 0, 0.6, 0); bx(head, 0.4, 0.12, 0.4, 0xf4e6c8, 0, 0.68, 0); }   // sun hat
  if (cold) { bx(head, 0.58, 0.16, 0.54, who === 'adam' ? 0xe23d3d : who === 'asinat' ? 0xf06ba5 : 0x3d7ae0, 0, 0.6, 0); bx(head, 0.14, 0.14, 0.14, 0xffffff, 0, 0.74, 0); }
  if (who === 'taim') { body.scale.setScalar(0.55); head.scale.setScalar(1.12); head.position.y = 1.16; }
  return { root, body, P };
}

function makeNPC(kind) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const person = (robe, legs, skin, extra) => {
    bx(body, 0.22, 0.6, 0.24, legs, -0.13, 0.3, 0); bx(body, 0.22, 0.6, 0.24, legs, 0.13, 0.3, 0);
    bx(body, 0.56, 0.62, 0.34, robe, 0, 0.92, 0);
    bx(body, 0.16, 0.56, 0.18, robe, -0.37, 0.95, 0); bx(body, 0.16, 0.56, 0.18, robe, 0.37, 0.95, 0);
    bx(body, 0.5, 0.48, 0.46, skin, 0, 1.47, 0);
    bx(body, 0.1, 0.1, 0.02, 0x1a120d, -0.11, 1.5, 0.235, false); bx(body, 0.1, 0.1, 0.02, 0x1a120d, 0.11, 1.5, 0.235, false);
    bx(body, 0.12, 0.03, 0.02, 0x8a3a30, 0, 1.36, 0.235, false);
    extra && extra();
  };
  if (kind === 'grandpa') person(0x3d6fb8, 0x2c4f86, 0xd9a07a, () => { bx(body, 0.52, 0.26, 0.06, 0xf2f2f2, 0, 1.3, 0.24); bx(body, 0.54, 0.12, 0.5, 0xeaeaea, 0, 1.75, 0); bx(body, 0.06, 1.4, 0.06, 0x8a5a2b, 0.5, 0.7, 0.1); });
  else if (kind === 'carpenter') person(0x4f8fd6, 0x3a3f4a, 0xd9a07a, () => { bx(body, 0.44, 0.5, 0.02, 0x8a5a2b, 0, 0.86, 0.18, false); bx(body, 0.56, 0.1, 0.56, 0xc9a04a, 0, 1.74, 0); bx(body, 0.4, 0.14, 0.4, 0xc9a04a, 0, 1.84, 0); bx(body, 0.5, 0.06, 0.06, 0x5a3a20, 0, 1.36, 0.24); });
  else if (kind === 'herder') person(0x9a6a3a, 0xe8dcc0, 0xc98c5e, () => { bx(body, 0.6, 0.18, 0.56, 0xffffff, 0, 1.74, 0); bx(body, 0.62, 0.06, 0.58, 0x222222, 0, 1.67, 0); bx(body, 0.56, 0.3, 0.12, 0xffffff, 0, 1.45, -0.22); bx(body, 0.4, 0.1, 0.04, 0x2a1d14, 0, 1.33, 0.24); bx(body, 0.06, 1.5, 0.06, 0x6a4423, 0.48, 0.75, 0.1); });
  else if (kind === 'granny') person(0x7a4fb0, 0x4a2f7a, 0xd9a07a, () => { bx(body, 0.58, 0.5, 0.52, 0xfaf3e0, 0, 1.55, -0.02); bx(body, 0.6, 0.4, 0.4, 0x7a4fb0, 0, 0.45, 0); });
  else if (kind === 'elder') person(0x2f6fb8, 0x2a2f3a, 0xe8b08a, () => { bx(body, 0.52, 0.34, 0.06, 0xffffff, 0, 1.28, 0.24); bx(body, 0.58, 0.22, 0.54, 0xf4f4f4, 0, 1.78, 0); bx(body, 0.6, 0.1, 0.4, 0xffffff, 0, 0.62, 0); });
  else if (kind === 'rabbit' || kind === 'bunny' || kind === 'mom' || kind === 'fox') {
    const c = kind === 'mom' ? 0xc9a27a : kind === 'bunny' ? 0xd8d8d8 : kind === 'fox' ? 0xf4f4f8 : 0xf4f1ec, s = kind === 'mom' ? 1.3 : kind === 'bunny' ? 0.8 : 1;
    bx(body, 0.4, 0.34, 0.5, c, 0, 0.2, 0); bx(body, 0.32, 0.3, 0.3, c, 0, 0.44, 0.24);
    if (kind === 'fox') { bx(body, 0.1, 0.14, 0.06, c, -0.1, 0.64, 0.22); bx(body, 0.1, 0.14, 0.06, c, 0.1, 0.64, 0.22); bx(body, 0.14, 0.12, 0.14, c, 0, 0.4, 0.42); bx(body, 0.16, 0.16, 0.4, c, 0, 0.32, -0.42); }
    else { bx(body, 0.08, 0.3, 0.06, c, -0.08, 0.72, 0.2); bx(body, 0.08, 0.3, 0.06, c, 0.08, 0.72, 0.2); bx(body, 0.04, 0.22, 0.02, 0xf5a8b8, -0.08, 0.72, 0.235, false); bx(body, 0.04, 0.22, 0.02, 0xf5a8b8, 0.08, 0.72, 0.235, false); bx(body, 0.14, 0.14, 0.12, 0xffffff, 0, 0.26, -0.28); }
    bx(body, 0.06, 0.06, 0.02, 0x1a1a1a, -0.09, 0.48, 0.39, false); bx(body, 0.06, 0.06, 0.02, 0x1a1a1a, 0.09, 0.48, 0.39, false);
    bx(body, 0.05, 0.04, 0.02, kind === 'fox' ? 0x222222 : 0xf08aa0, 0, 0.42, kind === 'fox' ? 0.495 : 0.395, false);
    if (kind === 'bunny') bx(body, 0.2, 0.08, 0.08, 0xff5a8a, 0, 0.6, 0.2, false);
    if (kind === 'mom') bx(body, 0.36, 0.1, 0.36, 0x7a4fd0, 0, 0.62, 0.24);
    body.scale.setScalar(s);
  } else if (kind === 'deer' || kind === 'camel' || kind === 'calf') {
    const c = kind === 'deer' ? 0xb8763f : 0xd9b27a, s = kind === 'calf' ? 0.65 : 1;
    bx(body, 0.5, 0.45, 1.0, c, 0, 0.95, 0);
    for (const [x, z] of [[-0.18, 0.36], [0.18, 0.36], [-0.18, -0.36], [0.18, -0.36]]) bx(body, 0.12, 0.72, 0.12, kind === 'deer' ? 0x8a5a2b : 0xc49a62, x, 0.36, z);
    if (kind === 'deer') {
      bx(body, 0.2, 0.5, 0.2, c, 0, 1.35, 0.46); bx(body, 0.3, 0.3, 0.4, c, 0, 1.6, 0.6);
      for (const sx of [-1, 1]) { bx(body, 0.05, 0.3, 0.05, 0x6a4a2a, sx * 0.1, 1.9, 0.52); bx(body, 0.2, 0.05, 0.05, 0x6a4a2a, sx * 0.18, 2.0, 0.52); }
      bx(body, 0.06, 0.06, 0.02, 0x111111, -0.1, 1.64, 0.81, false); bx(body, 0.06, 0.06, 0.02, 0x111111, 0.1, 1.64, 0.81, false);
    } else {
      bx(body, 0.4, 0.35, 0.45, c, 0, 1.3, -0.05);                       // hump
      bx(body, 0.2, 0.7, 0.22, c, 0, 1.4, 0.55); bx(body, 0.28, 0.26, 0.46, c, 0, 1.8, 0.7);
      bx(body, 0.06, 0.06, 0.02, 0x111111, -0.1, 1.86, 0.94, false); bx(body, 0.06, 0.06, 0.02, 0x111111, 0.1, 1.86, 0.94, false);
      if (kind === 'calf') { bx(body, 0.5, 0.06, 0.5, 0xe23d5a, 0, 1.17, 0); }
      else { bx(body, 0.52, 0.06, 0.9, 0xc8323c, 0, 1.2, 0); bx(body, 0.54, 0.06, 0.3, 0xffd23f, 0, 1.22, 0); }
    }
    body.scale.setScalar(s);
  } else if (kind === 'penguin' || kind === 'chick' || kind === 'pmom') {
    const s = kind === 'chick' ? 0.55 : kind === 'pmom' ? 1.2 : 1;
    const back = kind === 'chick' ? 0x9aa4ad : 0x1d2228;
    bx(body, 0.5, 0.7, 0.44, back, 0, 0.4, 0); bx(body, 0.36, 0.56, 0.06, kind === 'chick' ? 0xe8eef2 : 0xffffff, 0, 0.38, 0.22, false);
    bx(body, 0.42, 0.36, 0.4, back, 0, 0.92, 0); bx(body, 0.3, 0.22, 0.04, 0xffffff, 0, 0.92, 0.2, false);
    bx(body, 0.06, 0.06, 0.02, 0x111111, -0.08, 0.96, 0.225, false); bx(body, 0.06, 0.06, 0.02, 0x111111, 0.08, 0.96, 0.225, false);
    bx(body, 0.12, 0.06, 0.14, 0xf2a93b, 0, 0.88, 0.26, false);
    bx(body, 0.08, 0.4, 0.2, back, -0.29, 0.5, 0); bx(body, 0.08, 0.4, 0.2, back, 0.29, 0.5, 0);
    bx(body, 0.14, 0.05, 0.2, 0xf2a93b, -0.1, 0.03, 0.06); bx(body, 0.14, 0.05, 0.2, 0xf2a93b, 0.1, 0.03, 0.06);
    if (kind === 'pmom') bx(body, 0.44, 0.08, 0.42, 0xe23d5a, 0, 0.74, 0);
    if (kind === 'chick') bx(body, 0.5, 0.08, 0.46, 0x3d7ae0, 0, 0.74, 0);
    body.scale.setScalar(s);
  } else if (kind === 'owl') {
    bx(body, 0.6, 0.7, 0.5, 0x8a5a33, 0, 0.35, 0); bx(body, 0.4, 0.4, 0.02, 0xe9cf9e, 0, 0.3, 0.26, false);
    bx(body, 0.6, 0.45, 0.5, 0x8a5a33, 0, 0.92, 0);
    for (const x of [-0.13, 0.13]) { bx(body, 0.2, 0.2, 0.02, 0xffffff, x, 0.95, 0.26, false); bx(body, 0.1, 0.1, 0.02, 0x111111, x, 0.95, 0.27, false); }
    bx(body, 0.08, 0.1, 0.06, 0xf2a93b, 0, 0.82, 0.28, false); bx(body, 0.1, 0.18, 0.1, 0x6a4020, -0.22, 1.2, 0); bx(body, 0.1, 0.18, 0.1, 0x6a4020, 0.22, 1.2, 0);
    body.scale.setScalar(1.1);
  } else if (kind === 'bird') {
    const c = [0xff6b4a, 0x3d9bff, 0xffd23f][Math.floor(rnd() * 3)];
    bx(body, 0.24, 0.2, 0.4, c, 0, 0, 0, false); bx(body, 0.16, 0.16, 0.16, c, 0, 0.1, 0.22, false); bx(body, 0.06, 0.04, 0.08, 0xf2a93b, 0, 0.08, 0.33, false);
    const wl = new THREE.Group(), wr = new THREE.Group(); body.add(wl, wr);
    bx(wl, 0.36, 0.04, 0.24, c, -0.2, 0, 0, false); bx(wr, 0.36, 0.04, 0.24, c, 0.2, 0, 0, false);
    root.userData.wings = [wl, wr];
  }
  return { root, body };
}

/* ---------------------------------------------------------------- items */
const coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16);
const coinMat = new THREE.MeshLambertMaterial({ color: 0xffc93c, emissive: 0x6a4a00 });
const STARG = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.4, a = i * Math.PI / 5 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.center(); return g;
})();
const starMat = new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x7a5a00 });
const crysGeo = new THREE.OctahedronGeometry(0.38, 0);
function makeItem(type, color) {
  const g = new THREE.Group();
  if (type === 'coin') { const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); }
  else if (type === 'star') { const m = new THREE.Mesh(STARG, starMat); m.castShadow = true; g.add(m); }
  else if (type === 'crystal') { const c = color || 0x5fe1ff; const m = new THREE.Mesh(crysGeo, new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.35), transparent: true, opacity: 0.93 })); m.scale.y = 1.5; m.castShadow = true; g.add(m); }
  else if (type === 'plank') { bx(g, 0.95, 0.12, 0.32, 0xc69257, 0, 0, 0); bx(g, 0.95, 0.02, 0.04, 0x8a5a2b, 0, 0.07, 0, false); }
  else if (type === 'apple') { bx(g, 0.34, 0.32, 0.34, 0xe5383b, 0, 0, 0); bx(g, 0.05, 0.12, 0.05, 0x6a4a2a, 0, 0.21, 0); bx(g, 0.12, 0.04, 0.08, 0x4fae3f, 0.07, 0.24, 0); }
  else if (type === 'dates') { bx(g, 0.5, 0.3, 0.4, 0xc69257, 0, 0, 0); for (let i = 0; i < 6; i++) bx(g, 0.1, 0.12, 0.1, 0x6a2e14, -0.15 + (i % 3) * 0.15, 0.18, -0.08 + (i > 2 ? 0.16 : 0)); }
  else if (type === 'flake') { const c = 0xe8f8ff; for (let k = 0; k < 3; k++) { const b = bx(g, 0.7, 0.08, 0.08, c, 0, 0, 0); b.rotation.z = k * Math.PI / 3; b.material = new THREE.MeshLambertMaterial({ color: c, emissive: 0x4a8aaa }); } }
  return g;
}

/* ---------------------------------------------------------------- state */
let WID = 'island', WORLD = null;
const saveKey = id => id === 'island' ? 'aat_adventure_v1' : 'aat_w_' + id;
const GLOBAL_KEY = 'aat_global';
const GL = Object.assign({ cur: null, unlockAll: false }, store.get(GLOBAL_KEY) || {});
const saveGlobal = () => store.set(GLOBAL_KEY, GL);
// قائمة القوى الخارقة (تُعدَّل من js/extras.js)
const MOD = Object.assign({ energy: false, coins: false, fly: false, ghost: false, allAb: false, speed: 1, jump: 1, size: 'normal', time: 'day' }, store.get('aat_mods') || {});
const saveMods = () => store.set('aat_mods', MOD);
const TICKS = [];          // دوال إضافية تُنفَّذ كل إطار
let RIDE_MUL = 1;          // مضاعف سرعة المركبة
const fresh = () => ({ v: 1, m: 0, cur: GL.cur || 'adam', coins: 0, score: 0, energy: 100, inv: { key: 0, planks: 0, crystals: 0, stars: 0, apples: 0, dates: 0, flakes: 0 }, taken: {}, f: {}, pos: null, seenIntro: false, sw: [] });
let S = fresh();
let started = false, paused = false;
function save() {
  if (!started || !WORLD || WORLD.build) return;
  const b = kids[S.cur].b; S.pos = [b.p.x, b.p.y, b.p.z];
  store.set(saveKey(WID), S);
}
function loadWorldSave(id) { const s = store.get(saveKey(id)); return s && s.v === 1 ? Object.assign(fresh(), s, { inv: Object.assign(fresh().inv, s.inv || {}) }) : null; }
function worldDone(id) { const s = store.get(saveKey(id)); return !!(s && WORLDS[id] && s.m >= WORLDS[id].missions.length); }
function worldUnlocked(id) { const w = WORLDS[id]; return GL.unlockAll || !w.needs || worldDone(w.needs); }

/* ---------------------------------------------------------------- entities */
const items = [], npcs = [], animals = [], pets = [], INTER = [], anims = [], dynObjs = {}, NPC = {}, SP = {};
let beacon = null, TOTAL_COINS = 0, TOTAL_STARS = 0;
function addItem(id, type, x, y, z, color) {
  const mesh = makeItem(type, color); mesh.position.set(x, y + 0.6, z); scene.add(mesh);
  const it = { id, type, p: new THREE.Vector3(x, y + 0.6, z), mesh, base: y + 0.6, hidden: false }; items.push(it);
  if (type === 'coin') TOTAL_COINS++; if (type === 'star') TOTAL_STARS++;
  return it;
}
function addCoins(list, ground) { let i = 0; for (const [x, z, y] of list) { const yy = nz(y, ground ? H(x, z) : topY(x, z)); if (get(x, yy - 1, z) === B.WATER) continue; if (y === undefined && ground && get(x, yy, z) !== B.AIR) continue; addItem('c' + (i++), 'coin', x + 0.5, yy, z + 0.5); } }
function addDyn(name, cells, mesh) { for (const c of cells) dyn.set(I(c[0], c[1], c[2]), name); dynObjs[name] = { mesh, cells }; if (mesh) scene.add(mesh); return dynObjs[name]; }
function removeDyn(name, keepMesh) { const o = dynObjs[name]; if (!o) return; for (const c of o.cells) dyn.delete(I(c[0], c[1], c[2])); o.cells = []; if (!keepMesh && o.mesh) scene.remove(o.mesh); }
function rockMesh(col = 0x8d8a85) {
  const g = new THREE.Group(), c2 = new THREE.Color(col).multiplyScalar(1.1).getHex(), c3 = new THREE.Color(col).multiplyScalar(0.88).getHex();
  bx(g, 1.0, 1.9, 1.0, col, 0, 0.95, 0); bx(g, 1.08, 1.2, 0.9, c2, 0, 1.0, 0); bx(g, 0.8, 0.5, 1.06, c3, 0.05, 1.55, 0);
  return g;
}
function iceMesh() {
  const g = new THREE.Group(), m = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0xbfefff, transparent: true, opacity: 0.85, emissive: 0x1a4a5a }));
  m.scale.set(1, 2, 1); m.position.y = 1; m.castShadow = true; g.add(m); bx(g, 0.6, 0.06, 1.02, 0xffffff, -0.1, 1.5, 0, false); return g;
}
const I2 = (p, r, label, active, act) => INTER.push({ p, r, label, active, act });
const P3 = c => [c[0] + 0.5, c[1], c[2] + 0.5];
const need = (who, msg) => { if (S.cur === who || MOD.allAb) return true; toast(msg); sfx('wrong'); return false; };

// ---- generic mechanics
function addPushable(o) {   // {name, cells, to, flag, kind, msg, okMsg, onPush}
  const m = o.kind === 'ice' ? iceMesh() : rockMesh(o.color);
  m.position.set(o.cells[0][0] + 0.5, o.cells[0][1], o.cells[0][2] + 0.5);
  addDyn(o.name, o.cells, m); dynObjs[o.name].push = o;
  I2(() => P3(o.cells[0]), 2.2, o.kind === 'ice' ? 'ادفع مكعّب الجليد' : 'ادفع الصخرة', () => !S.f[o.flag], () => {
    if (!need('adam', o.msg || 'الصخرة ثقيلة جداً! آدم وحده يستطيع دفعها. بدّل إلى آدم.')) return;
    S.f[o.flag] = true; slide(o.name, o.to); sfx('push'); toast(o.okMsg || 'آدم دفعها بقوّة! انفتح الطريق.'); o.onPush && o.onPush(); save();
  });
}
function slide(name, to) {
  const o = dynObjs[name]; removeDyn(name, true);
  const from = o.mesh.position.clone(), t0 = performance.now();
  anims.push(t => { const u = smooth((t - t0) / 900); o.mesh.position.lerpVectors(from, new THREE.Vector3(...to), u); o.mesh.rotation.z = u * (o.push.kind === 'ice' ? 0 : 1.2); return u >= 1; });
}
function addChest(o) {    // {name, cell, flag, onOpen, rot}
  const ch = new THREE.Group(); bx(ch, 0.9, 0.55, 0.65, 0x9a5f2b, 0, 0.28, 0); bx(ch, 0.92, 0.06, 0.67, 0xffc93c, 0, 0.4, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.56, -0.32); ch.add(lid); bx(lid, 0.92, 0.22, 0.67, 0xb06e33, 0, 0.11, 0.32); bx(lid, 0.14, 0.14, 0.04, 0xffc93c, 0, 0.02, 0.66);
  ch.position.set(o.cell[0] + 0.5, o.cell[1], o.cell[2] + 0.5); ch.rotation.y = o.rot || 0; ch.userData.lid = lid;
  addDyn(o.name, [o.cell], ch); dynObjs[o.name].chest = o;
  I2(() => P3(o.cell), 2.0, 'افتح الصندوق', () => !S.f[o.flag], () => { S.f[o.flag] = true; sfx('item'); applyFlags(); o.onOpen && o.onOpen(); save(); });
}
function addWallDoor(o) { // secret door / gate: {name, cells, mesh, flag, lift}
  addDyn(o.name, o.cells, o.mesh); dynObjs[o.name].door = o;
}
function addPuzzle(o) {   // {switches:[[x,y,z,col]], order, flag, who, needMsg, wrongMsg, solvedMsg, onSolve, kind}
  SP.puzzle = o;
  o.switches.forEach(([x, y, z, col], i) => {
    const g = new THREE.Group(); bx(g, 0.9, 0.9, 0.9, o.base || 0x5d5a63, 0, 0.45, 0);
    const top = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: col, emissive: 0 })); top.scale.set(0.7, o.kind === 'pillar' ? 0.9 : 0.12, 0.7); top.position.y = o.kind === 'pillar' ? 1.35 : 0.96; top.castShadow = true; g.add(top);
    g.position.set(x + 0.5, y, z + 0.5); g.userData.top = top;
    const cells = o.kind === 'pillar' ? [[x, y, z], [x, y + 1, z]] : [[x, y, z]];
    addDyn('sw' + i, cells, g);
    I2(() => [x + 0.5, y, z + 0.5], 1.9, 'اضغط المكعّب الملوّن', () => !S.f[o.flag], () => {
      if (!need(o.who || 'asinat', o.needMsg || 'هذا لغز صعب... أسينات بارعة في الألغاز! بدّل إلى أسينات.')) return;
      pressSwitch(i);
    });
  });
}
function pressSwitch(i) {
  const o = SP.puzzle; if (S.sw.includes(i)) return;
  const top = dynObjs['sw' + i].mesh.userData.top;
  if (i !== o.order[S.sw.length]) {
    S.sw = []; sfx('wrong'); toast(o.wrongMsg || 'ليس هذا الترتيب... انظروا إلى الرسومات!');
    o.switches.forEach((s, k) => dynObjs['sw' + k].mesh.userData.top.material.emissive.setHex(0)); return;
  }
  S.sw.push(i); sfx('click'); top.material.emissive.setHex(0x666666);
  if (S.sw.length === o.order.length) { S.f[o.flag] = true; applyFlags(); sfx('door'); toast(o.solvedMsg || 'انفتح الباب السري!'); o.onSolve && o.onSolve(); save(); }
}
function addPet(o) {      // follow-me animal {id, kind, start, home, flagF, flagH, startLines, homeLines, label, onHome, homeOffset}
  const m = makeNPC(o.kind); m.root.traverse(c => c.castShadow = c.isMesh); scene.add(m.root);
  const pet = Object.assign({ mesh: m.root, p: new THREE.Vector3(...o.start), hop: 0, wander: new THREE.Vector3(...o.start), wt: 0 }, o);
  pets.push(pet);
  I2(() => [pet.p.x, pet.p.y, pet.p.z], 2.3, o.label, () => !S.f[o.flagF] && !S.f[o.flagH], () => say(o.startLines, () => { S.f[o.flagF] = true; save(); }));
  return pet;
}
function updatePets(dt) {
  for (const pet of pets) {
    const bm = pet.mesh, big = pet.kind === 'calf';
    if (S.f[pet.flagF] && !S.f[pet.flagH]) {
      const L = kids[S.cur].b.p, dx = L.x - pet.p.x, dz = L.z - pet.p.z, d = Math.hypot(dx, dz);
      if (d > (big ? 2.2 : 1.6)) { const s = Math.min(6.5, d * 2.5) * dt; pet.p.x += dx / d * s; pet.p.z += dz / d * s; pet.hop += dt * 10; bm.rotation.y = Math.atan2(dx, dz); }
      if (d > 12) pet.p.set(L.x - 1, L.y, L.z - 1);
      pet.p.y = topY(pet.p.x, pet.p.z);
      if (Math.hypot(pet.p.x - pet.home[0], pet.p.z - pet.home[2]) < 4.2) {
        S.f[pet.flagH] = true; S.f[pet.flagF] = false; sfx('item');
        say(pet.homeLines, () => { S.score += 30; save(); });
        pet.p.set(pet.home[0] + (pet.homeOffset ? pet.homeOffset[0] : 1.2), pet.home[1], pet.home[2] + (pet.homeOffset ? pet.homeOffset[1] : -0.6)); pet.p.y = topY(pet.p.x, pet.p.z);
        pet.onHome && pet.onHome();
      }
    } else {
      pet.hop += dt * 2;
      if (!S.f[pet.flagH] && !S.f[pet.flagF]) { // idle wander near start
        pet.wt -= dt; if (pet.wt <= 0) { pet.wt = 2 + rnd() * 3; pet.wander.set(pet.start[0] + (rnd() * 2 - 1) * 2, 0, pet.start[2] + (rnd() * 2 - 1) * 2); }
        const dx = pet.wander.x - pet.p.x, dz = pet.wander.z - pet.p.z, d = Math.hypot(dx, dz);
        if (d > 0.2) { const ny = topY(pet.p.x + dx / d * dt, pet.p.z + dz / d * dt); if (Math.abs(ny - pet.p.y) < 1.1) { pet.p.x += dx / d * dt; pet.p.z += dz / d * dt; pet.p.y = ny; bm.rotation.y = Math.atan2(dx, dz); } }
      }
    }
    const hopH = pet.kind === 'calf' ? 0.06 : pet.kind === 'chick' ? 0.12 : 0.25;
    bm.position.set(pet.p.x, pet.p.y + Math.abs(Math.sin(pet.hop)) * hopH, pet.p.z);
  }
}
function addNPC(id, kind, name, p, face) {
  const n = makeNPC(kind); n.root.position.set(...p); n.root.rotation.y = face || 0; n.root.traverse(o => o.castShadow = o.isMesh); scene.add(n.root);
  const o = { kind, name, p: new THREE.Vector3(...p), mesh: n.root }; npcs.push(o); NPC[id] = o; return o;
}
function addAnimal(kind, x, z, rad) {
  const a = makeNPC(kind); a.root.traverse(o => o.castShadow = o.isMesh); scene.add(a.root);
  const y = topY(x, z); animals.push({ kind, mesh: a.root, home: new THREE.Vector3(x, y, z), p: new THREE.Vector3(x + 0.5, y, z + 0.5), t: new THREE.Vector3(x, y, z), wait: rnd() * 3, rad, hop: 0 });
}
function addBirds(n, cx, cz, spread, y0) {
  for (let i = 0; i < n; i++) { const b = makeNPC('bird'); scene.add(b.root); animals.push({ kind: 'bird', mesh: b.root, c: new THREE.Vector3(cx + (rnd() - 0.5) * spread, y0 + rnd() * 8, cz + (rnd() - 0.5) * spread), r: 6 + rnd() * 8, phase: rnd() * 6, sp: 0.3 + rnd() * 0.3 }); }
}
function addTorchLight(p, col = 0xffb85a, i = 1.1, d = 12) { const l = new THREE.PointLight(col, i, d, 1.5); l.position.set(...p); scene.add(l); return l; }
function makeBeacon() {
  beacon = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 15; beacon.add(beam);
  const arr = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0xff6b4a })); arr.rotation.x = Math.PI; arr.position.y = 2.6; beacon.add(arr); beacon.userData.arr = arr;
  scene.add(beacon);
}
function applyFlags() {
  for (const [name, o] of Object.entries(dynObjs)) {
    if (o.push && S.f[o.push.flag] && o.cells.length) { removeDyn(name, true); o.mesh.position.set(...o.push.to); o.mesh.rotation.z = o.push.kind === 'ice' ? 0 : 1.2; }
    if (o.chest && S.f[o.chest.flag]) o.mesh.userData.lid.rotation.x = -1.6;
    if (o.door && S.f[o.door.flag] && o.cells.length) {
      if (o.door.lift) { removeDyn(name, true); const g = o.mesh, t0 = performance.now(), y0 = g.position.y; anims.push(t => { const u = smooth((t - t0) / 1600); g.position.y = y0 + u * o.door.lift; return u >= 1; }); }
      else removeDyn(name);
    }
  }
  if (SP.puzzle && S.f[SP.puzzle.flag]) SP.puzzle.switches.forEach((s, k) => dynObjs['sw' + k] && dynObjs['sw' + k].mesh.userData.top.material.emissive.setHex(0x666666));
  for (const pet of pets) if (S.f[pet.flagH]) { pet.p.set(pet.home[0] + (pet.homeOffset ? pet.homeOffset[0] : 1.2), pet.home[1], pet.home[2] + (pet.homeOffset ? pet.homeOffset[1] : -0.6)); pet.p.y = topY(pet.p.x, pet.p.z); }
  for (const it of items) it.mesh.visible = !S.taken[it.id] && !it.hidden;
  WORLD.applyFlags && WORLD.applyFlags();
}

/* ---------------------------------------------------------------- physics */
const GRAV = 24;
function boxHits(x, y, z, hw, h) {
  const x0 = Math.floor(x - hw), x1 = Math.floor(x + hw - 1e-4), y0 = Math.floor(y), y1 = Math.floor(y + h - 1e-4), z0 = Math.floor(z - hw), z1 = Math.floor(z + hw - 1e-4);
  for (let yy = y0; yy <= y1; yy++) for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) if (solidAt(xx, yy, zz)) return true;
  return false;
}
function touches(b, type) {
  const x0 = Math.floor(b.p.x - b.hw - 0.1), x1 = Math.floor(b.p.x + b.hw + 0.1), z0 = Math.floor(b.p.z - b.hw - 0.1), z1 = Math.floor(b.p.z + b.hw + 0.1);
  for (let y = Math.floor(b.p.y); y <= Math.floor(b.p.y + b.h); y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (get(x, y, z) === type) return true;
  return false;
}
function stepBody(b, mx, mz, jump, dt) {
  b.blocked = false;
  if (b.ghost) { b.p.x = clamp(b.p.x + mx, 0.5, W - 0.5); b.p.z = clamp(b.p.z + mz, 0.5, D - 0.5); b.p.y = clamp(b.p.y + (b.flyV || 0) * dt, 0.5, HG + 6); b.v.y = 0; b.grounded = false; return; }
  if (b.fly) { b.v.y = b.flyV || 0; b.grounded = false; }
  else {
    if (jump && b.grounded) { b.v.y = (b.jumpV || 8.2) * (b.jm || 1); b.grounded = false; b.jumped = true; }
    if (b.climb) b.v.y = 3.2; else b.v.y -= GRAV * dt;
  }
  if (b.v.y < -30) b.v.y = -30;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(mx), Math.abs(mz), Math.abs(b.v.y * dt)) / 0.3));
  const sx = mx / n, sz = mz / n, sy = b.v.y * dt / n;
  for (let i = 0; i < n; i++) {
    for (const [ax, d] of [['x', sx], ['z', sz]]) {
      if (!d) continue;
      const nx = ax === 'x' ? b.p.x + d : b.p.x, nz = ax === 'z' ? b.p.z + d : b.p.z;
      if (!boxHits(nx, b.p.y, nz, b.hw, b.h)) { b.p.x = nx; b.p.z = nz; }
      else if ((b.grounded || b.fly) && !boxHits(nx, Math.floor(b.p.y) + 1.001, nz, b.hw, b.h) && !boxHits(b.p.x, Math.floor(b.p.y) + 1.001, b.p.z, b.hw, b.h)) {
        const ny = Math.floor(b.p.y) + 1.001; b.vis += b.p.y - ny; b.p.y = ny; b.p.x = nx; b.p.z = nz;
      } else { b.blocked = true; if (b.hv) { if (ax === 'x') b.hv.x = 0; else b.hv.z = 0; } }
    }
    const ny = b.p.y + sy;
    if (!boxHits(b.p.x, ny, b.p.z, b.hw, b.h)) { b.p.y = ny; b.grounded = false; }
    else { if (sy < 0) { b.p.y = Math.floor(ny) + 1 + 1e-4; b.grounded = !b.fly; } else b.p.y = Math.floor(ny + b.h) - b.h - 1e-3; b.v.y = 0; }
  }
  if (!b.grounded && !b.fly) b.grounded = boxHits(b.p.x, b.p.y - 0.06, b.p.z, b.hw, 0.05);
  if (b.p.y > HG + 6) b.p.y = HG + 6;
  b.vis *= Math.pow(0.0005, dt);
}
const blockUnder = b => get(Math.floor(b.p.x), Math.floor(b.p.y - 0.1), Math.floor(b.p.z));
const inWater = b => get(Math.floor(b.p.x), Math.floor(b.p.y + 0.15), Math.floor(b.p.z)) === B.WATER;

/* ---------------------------------------------------------------- kids */
const kids = {};
function spawnKids(pos, outfit) {
  ORDER.forEach((k, i) => {
    const m = makeKid(k, outfit); if (window.dressKid) dressKid(m, k, outfit); m.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(m.root);
    const p = new THREE.Vector3(pos[0] + (i - 1) * 1.2, pos[1] + 0.5, pos[2]);
    kids[k] = { m, b: { p, v: new THREE.Vector3(), hv: new THREE.Vector3(), hw: k === 'taim' ? 0.26 : 0.3, h: KIDS[k].h, grounded: false, vis: 0, jumpV: 8.2 }, walk: 0, face: Math.PI, safe: p.clone(), stuck: 0 };
  });
}
function animKid(k, moving, dt, running) {
  const K = kids[k], P = K.m.P;
  K.walk += dt * (moving ? (running ? 13 : 9) : 0);
  const a = moving ? Math.sin(K.walk) * 0.7 : 0, ease = 1 - Math.pow(0.001, dt);
  P.legL.rotation.x = lerp(P.legL.rotation.x, a, ease); P.legR.rotation.x = lerp(P.legR.rotation.x, -a, ease);
  P.armL.rotation.x = lerp(P.armL.rotation.x, -a * 0.8, ease); P.armR.rotation.x = lerp(P.armR.rotation.x, a * 0.8, ease);
  if (!K.b.grounded) { const up = K.b.fly ? -1.2 : -2.4; P.armL.rotation.x = lerp(P.armL.rotation.x, up, ease); P.armR.rotation.x = lerp(P.armR.rotation.x, up, ease); }
  const blink = (performance.now() / 1000 + k.length) % 3.4 < 0.12;
  for (const e of P.eyes) e.scale.y = blink ? 0.02 : 0.12;
  const r = K.m.root; r.position.set(K.b.p.x, K.b.p.y + K.b.vis, K.b.p.z);
  let df = K.face - r.rotation.y; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
  r.rotation.y += df * Math.min(1, dt * 12);
  K.m.body.position.y = moving && K.b.grounded ? Math.abs(Math.sin(K.walk)) * 0.05 : 0;
}

/* ---------------------------------------------------------------- input */
const keys = {}, inp = { jump: false, act: false };
const touchV = { x: 0, y: 0, run: false };
let runHeld = false, upHeld = false, downHeld = false;
const camS = { yaw: 0.6, pitch: 0.42, dist: 7.5, tYaw: 0.6, tPitch: 0.42 };
let drag = null;
addEventListener('keydown', e => {
  if (e.code === 'Tab') { e.preventDefault(); if (started && WORLD && !WORLD.build) toggleInv(); return; }
  keys[e.code] = true;
  if (!started || paused) { if ((e.code === 'Escape' || e.code === 'KeyP') && !$('pause').classList.contains('hide')) resume(); return; }
  if (dialogOpen && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); nextDialog(); return; }
  if (e.code === 'Space') { e.preventDefault(); inp.jump = true; }
  if (e.code === 'KeyE') inp.act = true;
  if (e.code === 'KeyQ') switchNext();
  if (WORLD && WORLD.build) { WORLD.onKey && WORLD.onKey(e); }
  else { if (e.code === 'Digit1') switchTo('adam'); if (e.code === 'Digit2') switchTo('asinat'); if (e.code === 'Digit3') switchTo('taim'); }
  if (window.onExtraKey) onExtraKey(e);
  if (e.code === 'KeyP' || e.code === 'Escape') pause();
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space' && started) e.preventDefault(); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), btn: e.button }; try { canvas.setPointerCapture(e.pointerId); } catch (er) { } ensureAudio(); });
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return;
  camS.tYaw -= (e.clientX - drag.x) * 0.006; camS.tPitch = clamp(camS.tPitch + (e.clientY - drag.y) * 0.005, 0.05, 1.3);
  drag.x = e.clientX; drag.y = e.clientY;
});
canvas.addEventListener('pointerup', e => {
  if (drag && drag.id === e.pointerId) {
    const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), dur = performance.now() - drag.t;
    if (moved < 9 && dur < 450 && started && !paused && !dialogOpen && WORLD && WORLD.onTap) WORLD.onTap(e.clientX, e.clientY, drag.btn);
  }
  drag = null;
});
canvas.addEventListener('pointercancel', () => drag = null);
canvas.addEventListener('wheel', e => { camS.dist = clamp(camS.dist + Math.sign(e.deltaY) * 0.8, 3, 14); }, { passive: true });
const joy = $('joy'), knob = $('knob'); let joyId = null;
const joyMove = e => {
  const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy; const L = Math.hypot(dx, dy), max = r.width / 2 - 10;
  if (L > max) { dx *= max / L; dy *= max / L; }
  knob.style.transform = `translate(${dx}px,${dy}px)`; touchV.x = dx / max; touchV.y = -dy / max; touchV.run = L > max * 0.95;
};
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (er) { } joyMove(e); ensureAudio(); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = () => { joyId = null; knob.style.transform = ''; touchV.x = touchV.y = 0; touchV.run = false; };
joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
const hold = (id, on, off) => { const el = $(id); if (!el) return; el.addEventListener('pointerdown', e => { e.preventDefault(); ensureAudio(); on(); }); if (off) for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, off); };
hold('tJump', () => { if (dialogOpen) nextDialog(); else inp.jump = true; upHeld = true; }, () => upHeld = false);
hold('tAct', () => { if (dialogOpen) nextDialog(); else inp.act = true; });
hold('tRun', () => runHeld = true, () => runHeld = false);
hold('tSw', () => switchNext());
hold('tDown', () => downHeld = true, () => downHeld = false);

/* ---------------------------------------------------------------- audio */
let AC = null, master = null, musicGain = null, sound = true;
try { sound = localStorage.getItem('aat_sound') !== '0'; } catch (e) { }
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = sound ? 0.8 : 0; master.connect(AC.destination);
    musicGain = AC.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
    startMusic();
  } catch (e) { AC = null; }
}
function tone(f, t0, dur, type = 'sine', vol = 0.2, dest, f2) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(t0, dur, vol = 0.2, freq = 800, dest) {
  if (!AC) return;
  const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(dest || master); s.start(t0);
}
const SFX = {
  jump: () => tone(300, AC.currentTime, 0.18, 'square', 0.06, 0, 620),
  coin: () => { const t = AC.currentTime; tone(988, t, 0.1, 'square', 0.06); tone(1319, t + 0.08, 0.22, 'square', 0.06); },
  star: () => { const t = AC.currentTime; [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.07, 0.25, 'triangle', 0.12)); },
  item: () => { const t = AC.currentTime; tone(523, t, 0.12, 'triangle', 0.15); tone(784, t + 0.1, 0.3, 'triangle', 0.15); },
  door: () => { const t = AC.currentTime; noise(t, 0.6, 0.35, 300); tone(110, t, 0.6, 'sawtooth', 0.06, 0, 70); },
  push: () => noise(AC.currentTime, 0.8, 0.4, 200),
  splash: () => noise(AC.currentTime, 0.5, 0.4, 1500),
  click: () => tone(660, AC.currentTime, 0.08, 'square', 0.08),
  wrong: () => { const t = AC.currentTime; tone(330, t, 0.15, 'triangle', 0.12); tone(262, t + 0.13, 0.25, 'triangle', 0.12); },
  win: () => { const t = AC.currentTime; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.35, 'triangle', 0.14)); },
  magic: () => { const t = AC.currentTime; for (let i = 0; i < 10; i++) tone(1200 + Math.random() * 1400, t + i * 0.05, 0.3, 'sine', 0.05); },
  boing: () => tone(180, AC.currentTime, 0.5, 'sine', 0.2, 0, 900),
  talk: () => tone(500 + Math.random() * 200, AC.currentTime, 0.05, 'square', 0.03),
  place: () => { const t = AC.currentTime; noise(t, 0.08, 0.3, 900); tone(220, t, 0.08, 'square', 0.05); },
  break: () => { const t = AC.currentTime; noise(t, 0.18, 0.35, 1800); }
};
function sfx(n) { if (AC && sound && SFX[n]) try { SFX[n](); } catch (e) { } }
// music presets per world
const MUSIC = {
  island: { scale: [0, 2, 4, 7, 9, 12, 14, 16], prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], root: 130.81, beat: 0.42, lead: 'triangle', perc: false },
  desert: { scale: [0, 1, 4, 5, 7, 8, 10, 12], prog: [[0, 4, 7], [0, 4, 7], [5, 8, 12], [1, 5, 8]], root: 146.83, beat: 0.36, lead: 'sawtooth', perc: true, leadVol: 0.025 },
  snow: { scale: [0, 2, 4, 7, 9, 11, 12, 14], prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], root: 174.61, beat: 0.55, lead: 'sine', perc: false, high: 2 },
  build: { scale: [0, 2, 4, 5, 7, 9, 12], prog: [[0, 4, 7], [9, 12, 16], [2, 5, 9], [7, 11, 14]], root: 130.81, beat: 0.5, lead: 'triangle', perc: false }
};
let musicTimer = null;
function startMusic() {
  let step = 0, next = AC.currentTime + 0.2;
  musicTimer = setInterval(() => {
    if (!AC) return;
    const P = MUSIC[(WORLD && WORLD.music) || 'island'];
    while (next < AC.currentTime + 0.6) {
      const bar = Math.floor(step / 8) % 4, ch = P.prog[bar];
      if (step % 8 === 0) ch.forEach(n => tone(P.root * Math.pow(2, n / 12), next, P.beat * 7.5, 'sine', 0.045, musicGain));
      if (step % 4 === 0) tone(P.root / 2 * Math.pow(2, ch[0] / 12), next, P.beat * 3, 'triangle', 0.09, musicGain);
      if (P.perc) { if (step % 4 === 0) noise(next, 0.12, 0.25, 260, musicGain); else if (step % 2 === 0) noise(next, 0.05, 0.12, 3500, musicGain); }
      const r = hash2(step, 7);
      if (r > 0.3) { const n = P.scale[Math.floor(hash2(step, 3) * P.scale.length)]; tone(P.root * 4 * (P.high || 1) * Math.pow(2, n / 12), next, P.beat * 1.4, P.lead, P.leadVol || 0.045, musicGain); }
      next += P.beat; step++;
    }
  }, 120);
}
function setSound(on) { sound = on; try { localStorage.setItem('aat_sound', on ? '1' : '0'); } catch (e) { } if (master) master.gain.value = on ? 0.8 : 0; const b = $('bSnd'); if (b) b.style.opacity = on ? 1 : 0.45; }

/* ---------------------------------------------------------------- voices (optional recorded files) */
let VOICES = new Set(), voiceAudio = null;
fetch('voices/index.json').then(r => r.ok ? r.json() : []).then(a => { VOICES = new Set(a); }).catch(() => { });
function playVoice(id) {
  if (voiceAudio) { voiceAudio.pause(); voiceAudio = null; }
  if (!sound || !VOICES.has(id + '.mp3')) return false;
  try { voiceAudio = new Audio('voices/' + id + '.mp3'); voiceAudio.play().catch(() => { }); if (musicGain) musicGain.gain.value = 0.08; voiceAudio.onended = () => { if (musicGain) musicGain.gain.value = 0.22; }; return true; } catch (e) { return false; }
}

/* ---------------------------------------------------------------- UI helpers */
let toastT = 0;
function toast(msg, sec = 2.8) { const t = $('toast'); t.textContent = msg; t.classList.remove('hide'); t.style.opacity = 1; toastT = sec; }
let dialogOpen = false, dQueue = [], dDone = null;
const SPEAK = {
  grandpa: ['الجدّ حكيم', '#2c4f86'], carpenter: ['العمّ نجّار', '#8a5a2b'], mom: ['أمّ الأرانب', '#7a4fd0'], bunny: ['الأرنب الصغير', '#c4442a'], owl: ['البومة الحارسة', '#8a5a33'],
  adam: ['آدم', '#4a6a22'], asinat: ['أسينات', '#c2407e'], taim: ['تيم', '#c62828'], nar: ['الراوي', '#1f6a8a'], herder: ['العمّ سالم', '#8a5a2b'], granny: ['الجدّة نور', '#7a4fb0'],
  camel: ['الجمل قمر', '#b07a3a'], elder: ['الجدّ قطبي', '#2f6fb8'], chick: ['البطريق الصغير', '#4a6a8a'], pmom: ['أمّ البطاريق', '#c2407e']
};
function say(lines, done) { dQueue = lines.slice(); dDone = done || null; dialogOpen = true; $('dialog').classList.remove('hide'); nextDialog(); }
function nextDialog() {
  if (!dQueue.length) { dialogOpen = false; $('dialog').classList.add('hide'); if (voiceAudio) { voiceAudio.pause(); voiceAudio = null; if (musicGain) musicGain.gain.value = 0.22; } const f = dDone; dDone = null; f && f(); return; }
  const ln = dQueue.shift(); let who, txt, id = null;
  if (typeof ln === 'string') { id = ln; [who, txt] = DLG[ln] || ['nar', ln]; } else [who, txt] = ln;
  const sp = SPEAK[who] || [who, '#333'];
  $('dgN').textContent = sp[0]; $('dgN').style.color = sp[1]; $('dgT').textContent = txt; $('dgB').textContent = dQueue.length ? 'التالي' : 'حسناً';
  if (!(id && playVoice(id))) sfx('talk');
}
$('dgB').onclick = () => nextDialog();
function show(id) { $(id).classList.remove('hide'); }
function hide(id) { $(id).classList.add('hide'); }
function confetti() {
  const c = $('confetti'), cols = ['#ffc93c', '#ff6b4a', '#3faa4a', '#3d9bff', '#f06ba5'];
  for (let i = 0; i < 60; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + 'vw'; e.style.background = cols[i % 5]; e.style.animationDelay = Math.random() * 0.8 + 's'; c.appendChild(e); setTimeout(() => e.remove(), 3500); }
}
function playVideo(src, done, title) {
  const v = $('vidEl'); let finished = false;
  const end = () => { if (finished) return; finished = true; v.pause(); v.removeAttribute('src'); v.load(); hide('vid'); paused = wasPaused; if (musicGain) musicGain.gain.value = 0.22; done && done(); };
  const wasPaused = paused; paused = true;
  $('vidT').textContent = title || '';
  v.src = src; v.onended = end; v.onerror = () => { toast('تعذّر تشغيل الفيلم الآن.'); end(); };
  $('vidSkip').onclick = end; show('vid');
  if (musicGain) musicGain.gain.value = 0;
  v.play().catch(() => { });
}

/* ---------------------------------------------------------------- missions */
const distTo = p => { const b = kids[S.cur].b; return Math.hypot(b.p.x - p[0], b.p.z - p[2]); };
function nearestItem(type, filter) {
  let best = null, bd = 1e9; const p = kids[S.cur].b.p;
  for (const it of items) if (it.type === type && !S.taken[it.id] && !it.hidden && (!filter || filter(it))) {
    const d = Math.hypot(it.p.x - p.x, it.p.z - p.z); if (d < bd) { bd = d; best = [it.p.x, it.p.y - 0.6, it.p.z]; }
  }
  return best;
}
function updateMissionUI() {
  if (WORLD.build) { $('mT').textContent = WORLD.title; $('mD').textContent = WORLD.tip(); $('mDist').textContent = ''; return; }
  const m = WORLD.missions[S.m];
  if (!m) { $('mT').textContent = WORLD.title + ': اكتملت المغامرة!'; $('mD').textContent = 'اجمعوا ما تبقى من العملات والنجوم، أو عودوا إلى خريطة العوالم.'; return; }
  $('mT').textContent = `المهمة ${S.m + 1} من ${WORLD.missions.length}: ${m.t}`;
  $('mD').textContent = typeof m.d === 'function' ? m.d() : m.d;
}
let missionPopup = false;
function checkMission() {
  const ms = WORLD.missions, m = ms[S.m]; if (!m || missionPopup || dialogOpen) return;
  if (m.done()) {
    missionPopup = true; S.score += m.reward; S.m++;
    sfx('win'); confetti();
    const last = S.m >= ms.length;
    $('dT').textContent = last ? 'انتصار عظيم!' : 'أحسنتم!';
    $('dM').textContent = m.cheer;
    $('dR').innerHTML = `<span class="chip"><i class="ico coin"></i>+${m.reward} نقطة</span>`;
    $('dN').textContent = !last ? 'المهمة التالية: ' + ms[S.m].t : 'أكملتم ' + WORLD.title + '!';
    $('bDone').textContent = last ? 'إنهاء المغامرة' : 'تابع المغامرة';
    show('done'); paused = true; save();
  }
}
$('bDone').onclick = () => {
  hide('done'); paused = false; missionPopup = false; updateMissionUI();
  if (S.m >= WORLD.missions.length) WORLD.onComplete && WORLD.onComplete();
  else WORLD.afterMission && WORLD.afterMission(S.m);
};

/* ---------------------------------------------------------------- switching / party */
function switchTo(k) {
  if (k === S.cur || dialogOpen || !started) return;
  const prev = kids[S.cur];
  S.cur = k; GL.cur = k; saveGlobal(); sfx('click'); renderParty();
  if (WORLD.build) { kids[k].b.p.copy(prev.b.p); kids[k].b.fly = prev.b.fly; prev.b.fly = false; kids[k].face = prev.face; for (const o of ORDER) kids[o].m.root.visible = o === k; }
  toast(`${KIDS[k].name}: ${KIDS[k].ability}`, 2);
}
function switchNext() { switchTo(ORDER[(ORDER.indexOf(S.cur) + 1) % 3]); }
let portraits = {};
function renderParty() {
  $('party').innerHTML = ORDER.map(k => `<button class="pc ${k === S.cur ? 'on' : ''}" data-k="${k}" aria-label="${KIDS[k].name}"><img alt="" src="${portraits[k] || ''}">${KIDS[k].name}</button>`).join('');
  $('party').querySelectorAll('button').forEach(b => b.onclick = () => switchTo(b.dataset.k));
}

/* ---------------------------------------------------------------- minimap */
const mini = $('mini'), mctx = mini.getContext('2d');
let miniBase = null;
function buildMiniBase() {
  mini.width = W; mini.height = D;
  const img = mctx.createImageData(W, D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    let y = HG - 1; while (y > 0 && (get(x, y, z) === B.AIR || get(x, y, z) === B.TORCH)) y--;
    const t = get(x, y, z), c = new THREE.Color(MM[t] || 0x888888);
    const k = t === B.WATER ? 1 : 0.7 + y / HG * 0.6, o = (z * W + x) * 4;
    img.data[o] = Math.min(255, c.r * 255 * k); img.data[o + 1] = Math.min(255, c.g * 255 * k); img.data[o + 2] = Math.min(255, c.b * 255 * k); img.data[o + 3] = 255;
  }
  miniBase = document.createElement('canvas'); miniBase.width = W; miniBase.height = D; miniBase.getContext('2d').putImageData(img, 0, 0);
}
function drawMini() {
  mctx.drawImage(miniBase, 0, 0);
  WORLD.drawMini && WORLD.drawMini(mctx);
  for (const n of npcs) { mctx.fillStyle = '#ffffff'; mctx.fillRect(n.p.x - 1, n.p.z - 1, 2, 2); }
  const m = WORLD.missions && WORLD.missions[S.m];
  if (m) { const t = m.tgt(); if (t) { mctx.fillStyle = '#ff3b1f'; mctx.beginPath(); mctx.arc(t[0], t[2], 2.6 + Math.sin(performance.now() / 200) * 0.6, 0, 7); mctx.fill(); } }
  if (!WORLD.build) for (const k of ORDER) if (k !== S.cur) { const p = kids[k].b.p; mctx.fillStyle = KIDS[k].color; mctx.fillRect(p.x - 1, p.z - 1, 2, 2); }
  const p = kids[S.cur].b.p, a = kids[S.cur].face;
  mctx.save(); mctx.translate(p.x, p.z); mctx.rotate(-a + Math.PI); mctx.fillStyle = '#ffde3a'; mctx.strokeStyle = '#000'; mctx.lineWidth = 0.6;
  mctx.beginPath(); mctx.moveTo(0, -4); mctx.lineTo(3, 3); mctx.lineTo(0, 1.5); mctx.lineTo(-3, 3); mctx.closePath(); mctx.fill(); mctx.stroke(); mctx.restore();
}

/* ---------------------------------------------------------------- panels */
function toggleInv() {
  if ($('inv').classList.contains('hide')) {
    const rows = [['coin', 'العملات', S.coins + ' / ' + TOTAL_COINS], ['star', 'النجوم', S.inv.stars + ' / ' + TOTAL_STARS]].concat(WORLD.invRows ? WORLD.invRows() : []).concat([['coin', 'النقاط', S.score]]);
    $('invG').innerHTML = rows.map(r => `<div class="it"><i class="ico ${r[0]}"></i>${r[1]}<b>${r[2]}</b></div>`).join('');
    show('inv'); paused = true;
  } else { hide('inv'); paused = false; }
}
function pause() {
  $('mList').innerHTML = WORLD.build ? '<li>عالم البناء: كل شيء يُحفظ تلقائياً.</li>' : WORLD.missions.map((m, i) => `<li class="${i < S.m ? 'ok' : i === S.m ? 'cur' : ''}">${i < S.m ? '&#10003; ' : ''}${i + 1}. ${m.t}</li>`).join('');
  $('pT').textContent = WORLD.title;
  hide('rConfirm'); show('pause'); paused = true;
}
function resume() { hide('pause'); hide('help'); paused = false; }

/* ---------------------------------------------------------------- portraits */
function makePortraits() {
  const rt = new THREE.WebGLRenderTarget(200, 200), sc = new THREE.Scene(); sc.background = new THREE.Color(0xd8f0fb);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x88aa66, 1.0)); const dl = new THREE.DirectionalLight(0xffffff, 0.6); dl.position.set(2, 3, 4); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50), px = new Uint8Array(200 * 200 * 4), cv = document.createElement('canvas'); cv.width = cv.height = 200;
  const cx = cv.getContext('2d'), id = cx.createImageData(200, 200);
  for (const k of ORDER) {
    const m = makeKid(k); m.root.rotation.y = -0.35; sc.add(m.root);
    const h = k === 'taim' ? 0.95 : 1.65;
    cam.position.set(0.9, h * 0.68, 3.1 * (h / 1.65) + 0.5); cam.lookAt(0, h * 0.55, 0);
    renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, 200, 200, px); renderer.setRenderTarget(null);
    for (let y = 0; y < 200; y++) id.data.set(px.subarray((199 - y) * 800, (200 - y) * 800), y * 800);
    cx.putImageData(id, 0, 0); portraits[k] = cv.toDataURL('image/png'); sc.remove(m.root);
  }
  rt.dispose();
}

/* ---------------------------------------------------------------- main update */
let waterCD = 0, padCD = 0, tunnelCD = 0, saveT = 0;
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 72 : 60; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

function collect(it) {
  S.taken[it.id] = 1; it.mesh.visible = false;
  if (it.type === 'coin') { S.coins++; S.score += 10; sfx('coin'); }
  else if (it.type === 'star') { S.inv.stars++; S.score += 50; sfx('star'); toast(`نجمة لامعة! (${S.inv.stars}/${TOTAL_STARS})`); }
  else if (it.type === 'apple') { S.energy = Math.min(100, S.energy + 40); S.score += 5; sfx('item'); toast('طعام لذيذ! زادت الطاقة.'); }
  else WORLD.onCollect && WORLD.onCollect(it);
  save();
}
function updateAnimal(a, dt, t) {
  if (a.kind === 'bird') {
    a.phase += dt * a.sp; a.mesh.position.set(a.c.x + Math.cos(a.phase) * a.r, a.c.y + Math.sin(a.phase * 3) * 0.6, a.c.z + Math.sin(a.phase) * a.r); a.mesh.rotation.y = -a.phase;
    const w = Math.sin(t * 14 + a.r) * 0.7; a.mesh.userData.wings[0].rotation.z = w; a.mesh.userData.wings[1].rotation.z = -w; return;
  }
  a.wait -= dt;
  const dx = a.t.x - a.p.x, dz = a.t.z - a.p.z, d = Math.hypot(dx, dz);
  if (a.wait <= 0 && d < 0.3) { a.wait = 2 + rnd() * 4; a.t.set(a.home.x + (rnd() * 2 - 1) * a.rad, 0, a.home.z + (rnd() * 2 - 1) * a.rad); }
  if (a.wait <= 0 && d >= 0.3) {
    const slow = a.kind === 'deer' || a.kind === 'camel' || a.kind === 'penguin', s = (slow ? 1.3 : 2.4) * dt, nx = a.p.x + dx / d * s, nz = a.p.z + dz / d * s;
    const y = topY(nx, nz);
    if (Math.abs(y - a.p.y) <= 1.01 && get(Math.floor(nx), y - 1, Math.floor(nz)) !== B.WATER) { a.p.x = nx; a.p.z = nz; a.p.y = y; a.hop += dt * (slow ? 6 : 12); }
    else a.t.copy(a.p);
    a.mesh.rotation.y = Math.atan2(dx, dz);
  }
  const bounce = a.kind === 'rabbit' || a.kind === 'fox' ? Math.abs(Math.sin(a.hop)) * 0.3 : a.kind === 'penguin' ? 0 : 0;
  a.mesh.position.set(a.p.x, a.p.y + bounce, a.p.z);
  if (a.kind === 'penguin') a.mesh.rotation.z = Math.sin(a.hop) * 0.12;
}

function updateFollower(k, i, dt) {
  const F = kids[k], b = F.b, L = kids[S.cur];
  const back = new THREE.Vector3(-Math.sin(L.face), 0, -Math.cos(L.face)), side = new THREE.Vector3(Math.cos(L.face), 0, -Math.sin(L.face));
  const tx = L.b.p.x + back.x * 1.1 + side.x * (i ? 1.5 : -1.5), tz = L.b.p.z + back.z * 1.1 + side.z * (i ? 1.5 : -1.5);
  const dx = tx - b.p.x, dz = tz - b.p.z, d = Math.hypot(dx, dz), far = Math.hypot(L.b.p.x - b.p.x, L.b.p.z - b.p.z);
  let mx = 0, mz = 0, moving = false;
  if (d > 0.6) { const sp = Math.min(KIDS[S.cur].speed * 1.25, d * 3); mx = dx / d * sp * dt; mz = dz / d * sp * dt; F.face = Math.atan2(dx, dz); moving = true; }
  stepBody(b, mx, mz, false, dt);
  if (b.blocked && b.grounded && moving) { b.v.y = 8.2; b.grounded = false; F.stuck += dt; } else F.stuck = Math.max(0, F.stuck - dt);
  if (far > 14 || inWater(b) || b.p.y < 1 || F.stuck > 2.5 || (WORLD.unsafe && WORLD.unsafe(b))) {
    if (L.b.grounded) { b.p.set(L.b.p.x + back.x * 1.2, L.b.p.y + 0.5, L.b.p.z + back.z * 1.2); if (boxHits(b.p.x, b.p.y, b.p.z, b.hw, b.h)) b.p.copy(L.b.p).add(new THREE.Vector3(0, 0.3, 0)); b.v.set(0, 0, 0); F.stuck = 0; }
  }
  b.jumped = false;
  animKid(k, moving, dt, false);
}

function update(dt, t) {
  waterUni.uTime.value = t;
  for (let i = anims.length - 1; i >= 0; i--) if (anims[i](performance.now())) anims.splice(i, 1);
  for (const c of clouds) { c.position.x += dt * 0.8; if (c.position.x > W + 40) c.position.x = -40; }
  sky.position.copy(camera.position);
  for (const it of items) if (it.mesh.visible) { it.mesh.rotation.y += dt * 2; it.mesh.position.y = it.base + Math.sin(t * 2 + it.p.x) * 0.12; }
  animals.forEach(a => updateAnimal(a, dt, t));
  for (const n of npcs) n.mesh.position.y = n.p.y + Math.abs(Math.sin(t * 1.5 + n.p.x)) * 0.03;
  WORLD.tick && WORLD.tick(dt, t);
  if (!started) {
    const a = t * 0.05, cx = W / 2, cz = D / 2; camera.position.set(cx + Math.cos(a) * 70, 42, cz + Math.sin(a) * 70); camera.lookAt(cx + 6, 12, cz + 4);
    sun.position.set(cx + 30, 60, cz + 24); sun.target.position.set(cx, 0, cz); return;
  }
  if (paused) return;
  const P = kids[S.cur], b = P.b;
  let ix = 0, iy = 0;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  ix += touchV.x; iy += touchV.y;
  const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; }
  let running = (keys.ShiftLeft || keys.ShiftRight || runHeld || touchV.run) && L > 0.2 && S.energy > 1 && !b.fly;
  if (dialogOpen) { ix = iy = 0; inp.jump = false; running = false; }
  S.energy = clamp(S.energy + (running ? -14 : 9) * dt, 0, 100); if (MOD.energy) S.energy = 100;
  $('eBar').style.width = S.energy + '%';
  const fx = -Math.sin(camS.yaw), fz = -Math.cos(camS.yaw), rx = -fz, rz = fx;
  const mvx = fx * iy + rx * ix, mvz = fz * iy + rz * ix, ml = Math.hypot(mvx, mvz);
  const spd = KIDS[S.cur].speed * (running ? 1.55 : 1) * (b.fly ? 1.4 : 1) * MOD.speed * RIDE_MUL;
  b.jm = MOD.jump; if (MOD.ghost) b.fly = true; b.ghost = MOD.ghost;
  if (ml > 0.05) P.face = Math.atan2(mvx, mvz);
  b.climb = ml > 0.2 && touches(b, B.VINE);
  if (b.fly) b.flyV = ((keys.Space || upHeld) ? 6 : 0) - ((keys.ShiftLeft || keys.ShiftRight || keys.KeyC || downHeld) ? 6 : 0);
  // ice: keep momentum
  const onIce = b.grounded && blockUnder(b) === B.ICE;
  const accel = Math.hypot(mvx, mvz) * spd > Math.hypot(b.hv.x, b.hv.z);
  const k = onIce ? Math.min(1, dt * (accel ? 3.5 : 0.8)) : 1;
  b.hv.x = lerp(b.hv.x, mvx * spd, k); b.hv.z = lerp(b.hv.z, mvz * spd, k);
  stepBody(b, b.hv.x * dt, b.hv.z * dt, inp.jump && !b.fly, dt);
  if (b.jumped) { sfx('jump'); b.jumped = false; }
  inp.jump = false;
  animKid(S.cur, ml > 0.05 || (onIce && Math.hypot(b.hv.x, b.hv.z) > 0.5), dt, running);
  padCD -= dt;
  if (b.grounded && blockUnder(b) === B.PAD) {
    if (S.cur === 'taim' || MOD.allAb) { b.v.y = 22.5; b.grounded = false; sfx('boing'); }
    else if (padCD <= 0) { padCD = 3; toast('منصّة القفز السحرية تعمل مع تيم فقط!'); }
  }
  tunnelCD -= dt;
  if (S.cur !== 'taim' && !MOD.allAb && tunnelCD <= 0 && WORLD.tunnels) for (const tn of WORLD.tunnels) if (Math.hypot(b.p.x - tn[0], b.p.z - tn[2]) < 1.8 && Math.abs(b.p.y - tn[1]) < 2) { tunnelCD = 6; toast('الممرّ ضيّق جداً! تيم الصغير يستطيع الدخول.'); }
  waterCD -= dt;
  const unsafe = WORLD.unsafe && WORLD.unsafe(b);
  if (!b.fly && (inWater(b) || b.p.y < 1 || unsafe)) {
    b.p.copy(P.safe); b.v.set(0, 0, 0); b.hv.set(0, 0, 0);
    if (waterCD <= 0) { waterCD = 2; sfx('splash'); toast(unsafe ? (WORLD.unsafeMsg || 'لنعد إلى الطريق.') : 'الماء عميق هنا! عُدنا إلى اليابسة بأمان.'); }
  } else if (b.grounded) {
    const fx0 = Math.floor(b.p.x), fz0 = Math.floor(b.p.z), fy = Math.floor(b.p.y);
    let ok = true; for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if (get(fx0 + dx, fy - 1, fz0 + dz) === B.WATER || get(fx0 + dx, fy, fz0 + dz) === B.WATER) { ok = false; break; }
    if (ok && blockUnder(b) !== B.PAD) P.safe.copy(b.p);
  }
  if (!WORLD.build) { let fi = 0; for (const k2 of ORDER) if (k2 !== S.cur) updateFollower(k2, fi++, dt); }
  updatePets(dt);
  for (const f of TICKS) f(dt, t);
  for (const it of items) {
    if (S.taken[it.id] || !it.mesh.visible) continue;
    const dx = it.p.x - b.p.x, dz = it.p.z - b.p.z, dy = it.base - (b.p.y + b.h * 0.5);
    if (dx * dx + dz * dz < 0.9 && Math.abs(dy) < 1.3) collect(it);
  }
  let best = null, bd = 1e9;
  for (const it of INTER) {
    if (!it.active()) continue; const p = typeof it.p === 'function' ? it.p() : it.p;
    const px = nz(p.x, p[0]), py = nz(p.y, p[1]), pz = nz(p.z, p[2]), d = Math.hypot(px - b.p.x, pz - b.p.z);
    if (d < it.r && Math.abs(py - b.p.y) < 3 && d < bd) { bd = d; best = it; }
  }
  const pr = $('prompt');
  if (best && !dialogOpen) { pr.innerHTML = ''; pr.append(best.label); const kk = document.createElement('b'); kk.textContent = isTouch ? 'تفاعل' : 'E'; pr.append(kk); pr.classList.remove('hide'); }
  else pr.classList.add('hide');
  if (inp.act) { inp.act = false; if (best && !dialogOpen) best.act(); }
  if (!WORLD.build) checkMission();
  // camera
  camS.yaw = lerp(camS.yaw, camS.tYaw, 1 - Math.pow(0.0001, dt)); camS.pitch = lerp(camS.pitch, camS.tPitch, 1 - Math.pow(0.0001, dt));
  if (ml > 0.3 && !drag && !WORLD.build) { let want = P.face + Math.PI, df = want - camS.tYaw; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI; if (iy > 0.3) camS.tYaw += df * dt * 0.8; }
  const tgt = new THREE.Vector3(b.p.x, b.p.y + b.vis + b.h * 0.85 + (S.cur === 'taim' ? 0.35 : 0), b.p.z);
  const dist = camS.dist * (S.cur === 'taim' ? 0.8 : 1);
  const dir = new THREE.Vector3(Math.sin(camS.yaw) * Math.cos(camS.pitch), Math.sin(camS.pitch), Math.cos(camS.yaw) * Math.cos(camS.pitch));
  let dd = dist;
  for (let s = 0.4; s <= dist; s += 0.2) { const q = tgt.clone().addScaledVector(dir, s); if (solidAt(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))) { dd = Math.max(0.6, s - 0.35); break; } }
  const want = tgt.clone().addScaledVector(dir, dd);
  camPos.lerp(want, 1 - Math.pow(0.00002, dt)); camTgt.lerp(tgt, 1 - Math.pow(0.00002, dt));
  if (camPos.distanceTo(want) > 6) camPos.copy(want);
  camera.position.copy(camPos); camera.lookAt(camTgt);
  sun.position.set(b.p.x + 30, b.p.y + 50, b.p.z + 22); sun.target.position.set(b.p.x, b.p.y, b.p.z);
  const m = WORLD.missions && WORLD.missions[S.m], tp = m && m.tgt();
  if (tp && beacon) {
    beacon.visible = true; beacon.position.set(tp[0], tp[1], tp[2]);
    beacon.userData.arr.position.y = 2.6 + Math.sin(t * 3) * 0.3; beacon.userData.arr.rotation.y = t * 2;
    const ang = Math.atan2(tp[0] - b.p.x, tp[2] - b.p.z), rel = ang - (camS.yaw + Math.PI);
    $('arrow').style.transform = `rotate(${-rel}rad)`; $('arrow').style.visibility = 'visible';
    $('mDist').textContent = Math.round(Math.hypot(tp[0] - b.p.x, tp[2] - b.p.z)) + ' م';
    if (typeof m.d === 'function') $('mD').textContent = m.d();
  } else { if (beacon) beacon.visible = false; $('arrow').style.visibility = 'hidden'; if (!WORLD.build) $('mDist').textContent = ''; }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.add('hide'); else if (toastT < 0.3) $('toast').style.opacity = toastT / 0.3; }
  $('sCoins').textContent = S.coins; $('sStars').textContent = S.inv.stars; $('sScore').textContent = S.score;
  if (WORLD.hud) WORLD.hud();
  drawMini();
  saveT += dt; if (saveT > 4) { saveT = 0; save(); WORLD.autosave && WORLD.autosave(); }
}
let last = performance.now();
function loop() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  try { update(dt, now / 1000); } catch (e) { console.error(e); }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
const WORLDS = {};
