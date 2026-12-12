import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, softTex, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 12 episode: "What if your fridge got 10 degrees colder each time you opened it?"  TYPE RACE (vs the coldest places: Antarctica's
// record, liquid air, Pluto, absolute zero). Own counter: OPEN n + the fridge temperature T(n) = 4 - 10 n degC, capped at -273.15.
// ★★ opening: frame 0 = the END STATE (open 32, absolute zero): the kitchen frozen solid, liquid-air fog pouring out of the open fridge,
// snow falling, icicles, you in a ski jacket with a frozen banana, Mittens next to his fish frozen into an ice brick; title on screen +
// spoken; 1.4 s hold, ◀◀ REWIND to midnight, 4 degC. Steps: milk freezes -> soda cans pop -> frost takes the kitchen -> colder than
// Antarctica's record (snow inside, ski jacket) -> TWIST: Mittens learns to open it -> the air turns liquid -> the fish is a brick
// (awkward stare + boom zoom) -> the banana hammers a nail -> colder than Pluto -> absolute zero.
// Cast (new mix): THE FILMER (roommate in the doorway, 'THIS IS CONTENT') + THE PIGEON (on the frozen window sill, 'COO?!').
// Trend nod: 'checking the fridge again in case new food appeared' ('MAYBE NEW FOOD?').
const FONT = '"Inter Display", Inter, sans-serif';
const T = { w2: 3.6, w3: 7.1, POP: 9.35, w4: 10.4, w5: 13.8, JACK: 15.3, w6: 17.9, w7: 19.65, LIQ: 21.6, w8: 23.2, BRICK: 23.35, ST: 24.6, w9: 25.85, w10: 28.5, w11: 30.9, ZERO: 32.0, w12: 35.2 };
const TOT = 37.9; export { TOT };
const HOLD = 1.4, RW = 2.6;
// every door opening (time, how long it stays open)
const OPENS = [[4.6, 2.6], [7.35, 0.45], [7.95, 2.2], [10.95, 0.35], [11.35, 0.35], [11.75, 1.8], [14.25, 0.25], [14.55, 0.25], [14.85, 0.25], [15.15, 1.6]];
for (let i = 0; i < 9; i++) OPENS.push([18.2 + i * 0.2, i === 8 ? 3.0 : 0.13]); // Mittens opens 11..19
OPENS.push([26.0, 0.3], [26.4, 0.9], [28.65, 0.3], [28.95, 0.3], [29.25, 1.4], [31.0, 0.25], [31.3, 0.25], [31.6, 0.25], [31.95, 1.3], [33.5, 0.9], [34.9, 0.9], [36.3, 0.5], [37.0, 9]);
const nAt = (t) => { let n = 0; for (const [a] of OPENS) if (t >= a) n++; return n; };
const tempOf = (n) => Math.max(-273.15, 4 - 10 * n);
function doorAt(t) { let d = 0; for (const [a, len] of OPENS) { const up = smooth(a - 0.02, a + Math.min(0.25, len * 0.6), t), dn = 1 - smooth(a + len, a + len + Math.min(0.3, 0.2 + len * 0.1), t); d = Math.max(d, Math.min(up, dn)); } return d; }

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const kMats = []; const ICE = new THREE.Color(0xdcefff);
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0, ice = true) => { const k = c + '_' + r + '_' + mt + ice; if (!matCache.has(k)) { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt }); if (ice) kMats.push([m, new THREE.Color(c), r]); matCache.set(k, m); } return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true, cast = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = shadow && cast; mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  await document.fonts.ready;

  // ---------------- scene + light: a warm night kitchen ----------------
  const S = new THREE.Scene(); S.background = new THREE.Color(0x1a2450);
  const cam = new THREE.PerspectiveCamera(58, W / H, 0.05, 200);
  const hemi = new THREE.HemisphereLight(0xfff0e0, 0x6a5a6a, 0.7); S.add(hemi);
  const ceil = new THREE.PointLight(0xffd8a8, 5, 10, 1.4); ceil.position.set(0.1, 2.5, 0.2); ceil.castShadow = true; ceil.shadow.mapSize.set(1024, 1024); ceil.shadow.bias = -0.002; S.add(ceil);
  const key = new THREE.DirectionalLight(0xffe2c0, 0.8); key.position.set(-2, 4, 5); S.add(key);
  const inner = new THREE.PointLight(0xdff2ff, 0, 3.0, 1.3); inner.position.set(0.6, 1.3, -1.6); S.add(inner);
  const faceL = new THREE.PointLight(0xffe4c8, 2.6, 4, 1.4); S.add(faceL);
  const coldL = new THREE.PointLight(0x8ac8ff, 0, 6, 1.2); coldL.position.set(0.6, 0.4, -0.6); S.add(coldL);

  // ---------------- room: x -2.2..2.2, z -2.5..4, h 2.7 ----------------
  const RH = 2.7;
  const floorT = canvasTex(256, 256, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e8e0d0' : '#c9604a'; c.fillRect(i * 64, j * 64, 64, 64); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(4, 6);
  const floorM = new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.55 }); kMats.push([floorM, new THREE.Color(0xffffff), 0.55]);
  const floor = new THREE.Mesh(BX(4.4, 0.1, 6.6), floorM); floor.position.set(0, -0.05, 0.75); floor.receiveShadow = true; floor.name = 'floor'; S.add(floor);
  const tileT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9fd0c8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 4; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } });
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(3, 2);
  const tileM = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.4 }); kMats.push([tileM, new THREE.Color(0xffffff), 0.4]);
  { const B = Builder(); const wallC = M(0xf3d9b0, 0.85), wallS = M(0xe8c89a, 0.85), white = M(0xffffff, 0.6);
    // back wall with a window hole (x -1.55..-0.65, y 1.2..2.05)
    B.add(BX(4.4, 1.2, 0.1), tileM, 0, 0.6, -2.55); B.add(BX(4.4, RH - 2.05, 0.1), wallC, 0, (RH + 2.05) / 2, -2.55);
    B.add(BX(0.65, 0.85, 0.1), wallC, -1.875, 1.625, -2.55); B.add(BX(2.85, 0.85, 0.1), wallC, 0.775, 1.625, -2.55);
    B.add(BX(4.4, 0.1, 6.6), M(0xfbf4ea, 0.9), 0, RH + 0.05, 0.75);
    B.add(BX(0.1, RH, 6.6), wallS, -2.25, RH / 2, 0.75); B.add(BX(0.1, RH, 6.6), wallS, 2.25, RH / 2, 0.75);
    B.add(BX(1.0, 0.06, 0.16), white, -1.1, 1.18, -2.47); B.add(BX(0.04, 0.85, 0.06), white, -1.1, 1.625, -2.52); B.add(BX(0.9, 0.04, 0.06), white, -1.1, 1.62, -2.52);
    // counter on the left (x -2.2..-0.25) with a sink, cabinets
    B.add(RB(1.95, 0.86, 0.62, 0.03), M(0x6aa0c8, 0.6), -1.225, 0.43, -2.18); B.add(RB(2.0, 0.05, 0.68, 0.02), M(0xf2efe8, 0.35), -1.225, 0.885, -2.17);
    for (const x of [-1.9, -1.4, -0.9, -0.5]) B.add(CY(0.012, 0.012, 0.12, 8), M(0xd8d8d8, 0.3, 0.8), x, 0.75, -1.86, 0, 0, Math.PI / 2);
    B.add(RB(1.95, 0.55, 0.36, 0.03), M(0x6aa0c8, 0.6), -1.225, 2.35, -2.32);
    // right side: cupboard tower + the doorway frame for the filmer
    B.add(RB(0.55, 2.2, 0.62, 0.03), M(0x6aa0c8, 0.6), 1.78, 1.1, -2.18);
    // ceiling lamp
    B.add(CY(0.01, 0.01, 0.4, 6), M(0x333333, 0.5), 0.1, RH - 0.2, 0.2); B.add(CY(0.08, 0.28, 0.2, 20), M(0xd8463a, 0.5), 0.1, RH - 0.45, 0.2);
    // a little rug + a cat bowl
    B.add(CY(0.1, 0.08, 0.05, 20), M(0xe84a7a, 0.5), -0.15, 0.025, -0.2);
    B.build(S); }
  const bulb = new THREE.Mesh(SP(0.07), EM(0xfff0c0, 2.5)); bulb.position.set(0.1, RH - 0.52, 0.2); S.add(bulb);
  // outside the window: night street backdrop
  { const bd = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: canvasTex(900, 500, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1c52'); g.addColorStop(1, '#4a62b8'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(5); c.fillStyle = '#fff'; for (let i = 0; i < 80; i++) c.fillRect(r() * w, r() * h * 0.5, 2, 2); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(560, 90, 30, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { const x = i * 78, hh = 150 + r() * 150; c.fillStyle = ['#2a3466', '#33406e', '#283060'][i % 3]; c.fillRect(x, h - hh, 74, hh); c.fillStyle = '#ffc870'; for (let k = 0; k < 4; k++) if (r() < 0.6) c.fillRect(x + 12 + (k % 2) * 34, h - hh + 24 + Math.floor(k / 2) * 50, 16, 22); } }) })); bd.position.set(-1.0, 1.6, -5.5); S.add(bd); }
  // window frost overlay
  const frostT = canvasTex(256, 256, (c, w, h) => { const r = rng(12); c.clearRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, w * 0.75); g.addColorStop(0, 'rgba(235,248,255,0.25)'); g.addColorStop(1, 'rgba(235,248,255,0.95)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5; for (let i = 0; i < 70; i++) { let x = r() * w, y = r() * h, a = r() * 7; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += Math.cos(a) * 12; y += Math.sin(a) * 12; a += (r() - 0.5) * 1.2; c.lineTo(x, y); } c.stroke(); } });
  const winFrost = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), new THREE.MeshBasicMaterial({ map: frostT, transparent: true, opacity: 0, depthWrite: false })); winFrost.position.set(-1.1, 1.625, -2.49); S.add(winFrost);
  // floor frost: a growing icy disc from the fridge
  const floorFrostT = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(240,250,255,0.95)'); g.addColorStop(0.7, 'rgba(225,242,255,0.8)'); g.addColorStop(1, 'rgba(225,242,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(3); c.strokeStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 120; i++) { const a = r() * 7, d = r() * w * 0.45; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); c.lineTo(w / 2 + Math.cos(a) * (d + 14), h / 2 + Math.sin(a) * (d + 14)); c.stroke(); } });
  const floorFrost = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: floorFrostT, transparent: true, depthWrite: false, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 })); floorFrost.rotation.x = -Math.PI / 2; floorFrost.position.set(0.6, 0.004, -1.6); S.add(floorFrost);

  // ---------------- the fridge: x 0.2..1.0, z -2.45..-1.75, h 1.85; door hinged at x = 1.0 ----------------
  const FX = 0.6, FZ0 = -2.45, FZ1 = -1.75, FH = 1.85;
  const fr = new THREE.Group(); S.add(fr);
  { const B = Builder(); const shell = M(0xf4f6f8, 0.35, 0.1), inside = M(0xf8fbff, 0.6, 0, false), glass = new THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.45, roughness: 0.1 });
    B.add(BX(0.8, 0.05, 0.7), shell, FX, FH - 0.025, (FZ0 + FZ1) / 2); B.add(BX(0.8, 0.08, 0.7), shell, FX, 0.04, (FZ0 + FZ1) / 2);
    B.add(BX(0.05, FH, 0.7), shell, FX - 0.375, FH / 2, (FZ0 + FZ1) / 2); B.add(BX(0.05, FH, 0.7), shell, FX + 0.375, FH / 2, (FZ0 + FZ1) / 2);
    B.add(BX(0.8, FH, 0.04), inside, FX, FH / 2, FZ0 + 0.02);
    B.add(BX(0.7, 0.4, 0.66), inside, FX, 0.32, (FZ0 + FZ1) / 2 + 0.01);
    B.build(fr);
    const sh = Builder(); for (const y of [0.55, 0.95, 1.35]) sh.add(BX(0.7, 0.02, 0.6), glass, FX, y, (FZ0 + FZ1) / 2 + 0.02); sh.build(fr, false); }
  const backGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.3), new THREE.MeshBasicMaterial({ color: 0xffffff })); backGlow.position.set(FX, 1.05, FZ0 + 0.045); fr.add(backGlow);
  const doorP = new THREE.Group(); doorP.position.set(FX + 0.4, 0, FZ1); S.add(doorP);
  { const B = Builder(); const shell = M(0xf4f6f8, 0.35, 0.1); B.add(RB(0.8, FH - 0.02, 0.07, 0.03), shell, -0.4, FH / 2, 0.035); B.add(RB(0.03, 0.5, 0.05, 0.015), M(0xb8c0c8, 0.25, 0.8), -0.72, 1.15, 0.1);
    B.add(BX(0.64, 0.02, 0.1), M(0xf8fbff, 0.6, 0, false), -0.4, 0.6, -0.04); B.add(BX(0.64, 0.02, 0.1), M(0xf8fbff, 0.6, 0, false), -0.4, 1.1, -0.04); B.build(doorP); }
  // magnets + a drawing on the door
  { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(130, 150, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f08020'; c.lineWidth = 5; c.beginPath(); c.arc(65, 70, 32, 0, 7); c.stroke(); c.beginPath(); c.moveTo(40, 50); c.lineTo(45, 25); c.lineTo(58, 42); c.moveTo(90, 50); c.lineTo(85, 25); c.lineTo(72, 42); c.stroke(); c.fillStyle = '#222'; c.font = '700 20px sans-serif'; c.fillText('MITTENS', 20, 135); }) })); n.position.set(-0.4, 1.45, 0.075); doorP.add(n); }
  // food: milk carton, 3 soda cans, ham, fish (in its own ice brick), banana
  const milk = new THREE.Group(); { const c = new THREE.Mesh(RB(0.13, 0.26, 0.13, 0.02), M(0xffffff, 0.5)); c.position.y = 0.13; const lb = new THREE.Mesh(BX(0.135, 0.09, 0.135), M(0x2f7de1, 0.5)); lb.position.y = 0.12; const top = new THREE.Mesh(BX(0.13, 0.06, 0.02), M(0xffffff, 0.5)); top.position.y = 0.29; milk.add(c, lb, top); milk.traverse(o => o.castShadow = true); }
  milk.position.set(FX - 0.2, 1.36, -1.95); S.add(milk);
  const iceOnMilk = new THREE.Mesh(RB(0.15, 0.3, 0.15, 0.02), new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0, roughness: 0.2 })); iceOnMilk.position.y = 0.14; milk.add(iceOnMilk);
  const cans = [0, 1, 2].map(i => { const g = new THREE.Group(); const b = new THREE.Mesh(CY(0.04, 0.04, 0.13, 18), M([0xd8263a, 0x2fa05a, 0xf0a020][i], 0.35, 0.5)); b.position.y = 0.065; const lid = new THREE.Mesh(CY(0.038, 0.038, 0.01, 16), M(0xc8ccd0, 0.3, 0.9)); lid.position.y = 0.135; g.add(b, lid); g.userData = { b, lid }; g.position.set(FX - 0.22 + i * 0.11, 0.96, -1.95 + (i % 2) * 0.05); g.traverse(o => o.castShadow = true); S.add(g); return g; });
  const ham = new THREE.Mesh(SP(0.1, 16, 12), M(0xe88a8a, 0.6)); ham.scale.set(1.3, 0.8, 1); ham.position.set(FX + 0.18, 1.04, -2.05); S.add(ham);
  const banana = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20, 1.9), M(0xf6d23a, 0.5)); banana.castShadow = true; S.add(banana);
  const brick = new THREE.Group(); { const fish = new THREE.Group(); const bd = new THREE.Mesh(SP(0.1, 16, 12), M(0x8aa0b8, 0.4, 0.3, false)); bd.scale.set(1.6, 0.6, 0.45); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4), M(0x8aa0b8, 0.4, 0.3, false)); tl.rotation.z = Math.PI / 2; tl.position.x = -0.2; const ey = new THREE.Mesh(SP(0.014), M(0x111111, 0.3, 0, false)); ey.position.set(0.1, 0.02, 0.04); fish.add(bd, tl, ey); brick.add(fish);
    const ice = new THREE.Mesh(RB(0.42, 0.16, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1 })); brick.add(ice); brick.userData.ice = ice; brick.traverse(o => o.castShadow = true); }
  S.add(brick);
  const plate = new THREE.Mesh(CY(0.15, 0.12, 0.02, 20), M(0xffffff, 0.4)); plate.position.set(FX, 0.56, -1.98); S.add(plate);
  // icicles: under the fridge top edge, the counter edge, the window sill, the lamp
  const iciM = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.1, transparent: true, opacity: 0.85, emissive: 0x4a7aa0, emissiveIntensity: 0.25 });
  const icicles = []; { const r = rng(8); const spots = []; for (let i = 0; i < 9; i++) spots.push([FX - 0.38 + i * 0.095, FH - 0.02, FZ1 + 0.02]); for (let i = 0; i < 16; i++) spots.push([-2.15 + i * 0.12, 0.86, -1.84]); for (let i = 0; i < 7; i++) spots.push([-1.5 + i * 0.13, 1.17, -2.42]); for (let i = 0; i < 6; i++) spots.push([0.1 + Math.cos(i) * 0.24, RH - 0.55, 0.2 + Math.sin(i) * 0.24]);
    for (const [x, y, z] of spots) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.018 + r() * 0.012, 1, 6), iciM); m.rotation.x = Math.PI; m.userData = { x, y, z, l: 0.06 + r() * 0.16 }; S.add(m); icicles.push(m); } }
  // cutting board + nail on the counter (the banana hammer)
  const board = new THREE.Mesh(RB(0.4, 0.04, 0.28, 0.02), M(0xc89a60, 0.7)); board.position.set(-0.55, 0.74, -0.78); S.add(board);
  const nail = new THREE.Group(); { const s = new THREE.Mesh(CY(0.012, 0.012, 0.1, 8), M(0x9aa0a8, 0.3, 0.9, false)); s.position.y = 0.05; const h = new THREE.Mesh(CY(0.03, 0.03, 0.012, 12), M(0x9aa0a8, 0.3, 0.9, false)); h.position.y = 0.1; nail.add(s, h); } S.add(nail);
  const stool = new THREE.Group(); { const B = Builder(); B.add(CY(0.22, 0.22, 0.04, 24), M(0xd8463a, 0.5), 0, 0.7, 0); for (let i = 0; i < 3; i++) { const a = i * 2.09; B.add(CY(0.015, 0.02, 0.7, 8), M(0x888888, 0.4, 0.6), Math.cos(a) * 0.15, 0.35, Math.sin(a) * 0.15); } B.build(stool); } stool.position.set(-0.55, 0, -0.78); S.add(stool);
  // the pigeon on the outside sill
  const pig = new THREE.Group(); { const g = M(0x8a90a0, 0.7, 0, false); const b = new THREE.Mesh(SP(0.09, 16, 12), g); b.scale.set(0.9, 0.9, 1.3); b.position.y = 0.09; const h = new THREE.Mesh(SP(0.055, 14, 10), M(0x6a7088, 0.7, 0, false)); h.position.set(0, 0.2, 0.08); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 8), M(0xe0a040, 0.5, 0, false)); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.195, 0.14);
    const nk = new THREE.Mesh(SP(0.05, 12, 10), M(0x5a9a8a, 0.5, 0.3, false)); nk.position.set(0, 0.15, 0.06); pig.add(b, h, bk, nk); for (const sx of [-1, 1]) { const ey = new THREE.Mesh(SP(0.014), M(0xff7020, 0.4, 0, false)); ey.position.set(sx * 0.035, 0.215, 0.11); pig.add(ey); } pig.userData.h = h; }
  pig.position.set(-0.85, 1.2, -2.75); pig.rotation.y = -0.3; S.add(pig);
  // snow, fog, drips, breath, can spray
  const sTex = softTex(THREE, 64);
  const NS = 420; const snow = new THREE.InstancedMesh(SP(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), NS); snow.frustumCulled = false; S.add(snow);
  const snowR = rng(77); const SNOW = Array.from({ length: NS }, () => ({ x: -2.1 + snowR() * 4.2, z: -2.4 + snowR() * 5.5, ph: snowR(), sp: 0.25 + snowR() * 0.2, w: snowR() * 6 }));
  const NF = 140; const fogG = new THREE.BufferGeometry(); fogG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
  const fog = new THREE.Points(fogG, new THREE.PointsMaterial({ map: sTex, size: 0.55, color: 0xdff2ff, transparent: true, opacity: 0.0, depthWrite: false, sizeAttenuation: true })); fog.frustumCulled = false; S.add(fog);
  const fogR = rng(31); const FOG = Array.from({ length: NF }, () => ({ ph: fogR(), a: (fogR() - 0.5) * 2.6, sp: 0.5 + fogR() * 0.5 }));
  const NDR = 40; const drips = new THREE.InstancedMesh(SP(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8ad0ff, emissive: 0x4aa0ff, emissiveIntensity: 0.8, roughness: 0.05 }), NDR); drips.frustumCulled = false; S.add(drips);
  const drR = rng(41); const DRIP = Array.from({ length: NDR }, () => ({ x: FX - 0.3 + drR() * 0.6, z: -2.25 + drR() * 0.45, y0: [1.35, 0.95, 0.55][Math.floor(drR() * 3)], ph: drR() }));
  const puddle = new THREE.Mesh(CY(0.22, 0.22, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: 0x3a90e0, emissiveIntensity: 0.6, roughness: 0.05, transparent: true, opacity: 0.85 })); puddle.position.set(FX, 0.535, -2.0); puddle.scale.set(1.3, 1, 1); S.add(puddle);
  const NB = 24; const brG = new THREE.BufferGeometry(); brG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * 3), 3));
  const breath = new THREE.Points(brG, new THREE.PointsMaterial({ map: sTex, size: 0.16, color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); breath.frustumCulled = false; S.add(breath);
  const NSP = 60; const spray = new THREE.InstancedMesh(SP(0.012, 6, 5), new THREE.MeshStandardMaterial({ color: 0xf8e8c8, roughness: 0.3 }), NSP); spray.frustumCulled = false; S.add(spray);
  const spR = rng(55); const SPRAY = Array.from({ length: NSP }, () => ({ c: Math.floor(spR() * 3), vx: (spR() - 0.5) * 1.6, vy: 1.2 + spR() * 1.8, vz: 0.4 + spR() * 1.4 }));

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const beanie = new THREE.Group(); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x2f9ad8, roughness: 0.9 })); b.scale.set(1.08, 1.15, 1.08); const pom = new THREE.Mesh(SP(0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })); pom.position.y = 0.2; const gog = new THREE.Mesh(RB(0.3, 0.07, 0.06, 0.03), new THREE.MeshStandardMaterial({ color: 0xffa020, roughness: 0.2, metalness: 0.4 })); gog.position.set(0, 0.11, 0.15); gog.rotation.x = -0.35; beanie.add(b, pom, gog); beanie.position.set(0, 0.16, 0); beanie.rotation.x = -0.35; }
  P.headPivot.add(beanie);
  const shirtBase = new THREE.Color(0xe8a33a), jacket = new THREE.Color(0xe8323a);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  const FI = makePerson(THREE, { shirt: 0x8a5ad8, pants: 0x3a3a48, hair: 0x1a1a1a, skin: 0xc89070, seed: 63, hairStyle: 'long' }); FI.group.position.set(-1.05, 0, -0.45); FI.group.rotation.y = 2.3; S.add(FI.group);
  const phone = new THREE.Mesh(RB(0.08, 0.15, 0.012, 0.01), M(0x1a1a1a, 0.3, 0.3, false)); S.add(phone);
  const recDot = new THREE.Mesh(SP(0.012), EM(0xff2a2a, 2)); S.add(recDot);
  const mc = makeCatCam(THREE, 0xf0a040, 0xcfe8ff);

  function stand(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  const zoomM = (t) => smooth(T.ST - 0.05, T.ST + 0.08, t) * (1 - smooth(T.w9 - 0.3, T.w9 - 0.05, t));

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const BUB = [];
  function updateS(tt) {
    const out = { tt, env: 0.25, exposure: 0.92, sat: 1.3, contrast: 1.08, voff: 0, bloom: 0.15, bloomThreshold: 0.97, vignette: 0.32, dof: 0, interior: true };
    BUB.length = 0;
    const n = nAt(tt), Tc = tempOf(n); out.n = n; out.T = Tc;
    const cold = clamp(-Tc / 273.15); // 0..1
    const kf = clamp((-Tc - 30) / 160); // kitchen frost amount
    const door = doorAt(tt); out.door = door;
    // ---- frost tint on the whole kitchen ----
    for (const [m, base, r] of kMats) { m.color.copy(base).lerp(ICE, kf * 0.55); m.roughness = lerp(r, 0.25, kf); }
    winFrost.material.opacity = clamp((-Tc - 20) / 60) * 0.95;
    const ffr = 0.2 + 5.5 * clamp((-Tc - 40) / 120); floorFrost.scale.set(ffr, ffr, 1); floorFrost.material.opacity = clamp((-Tc - 30) / 30); floorFrost.visible = Tc < -30;
    icicles.forEach((m, i) => { const g = clamp((-Tc - 60 - (i % 7) * 6) / 90); m.visible = g > 0.02; const L = m.userData.l * g; m.scale.set(1, Math.max(0.001, L), 1); m.position.set(m.userData.x, m.userData.y - L / 2, m.userData.z); });
    // ---- fridge door, inner light ----
    doorP.rotation.y = 1.95 * easeInOut(door);
    inner.intensity = 1.2 * door; backGlow.material.color.setRGB(lerp(0.85, 0.5, cold), lerp(0.9, 0.85, cold), 1).multiplyScalar(0.45 + 0.4 * door);
    coldL.intensity = (cold * 1.5 + door * 1) * (Tc < -20 ? 1 : 0.3);
    // ---- food ----
    { const fz = smooth(4.9, 6.6, tt); milk.scale.set(1 + 0.12 * fz, 1 + 0.06 * fz, 1 + 0.12 * fz); iceOnMilk.material.opacity = 0.75 * fz; milk.rotation.z = 0.05 * fz; }
    cans.forEach((c, i) => { const at = T.POP + i * 0.22; const bul = smooth(8.2, at, tt); c.userData.b.scale.set(1 + 0.18 * bul, 1 + 0.1 * bul, 1 + 0.18 * bul); const u = tt - at; if (u > 0) { const k = Math.min(u, 1.2); c.userData.lid.position.set(0.15 * k * (i - 1), 0.135 + 1.6 * k - 2.4 * k * k, 0.6 * k); c.userData.lid.rotation.set(k * 9, 0, k * 6); if (c.userData.lid.position.y < -0.9) c.userData.lid.visible = false; } else { c.userData.lid.position.set(0, 0.135, 0); c.userData.lid.rotation.set(0, 0, 0); c.userData.lid.visible = true; } });
    { let k = 0; for (const d of SPRAY) { const c = cans[d.c]; const u = tt - (T.POP + d.c * 0.22); let vis = u > 0 && u < 0.9; const px = c.position.x + d.vx * u * 0.4, py = c.position.y + 0.14 + d.vy * u - 4.9 * u * u, pz = c.position.z + d.vz * u * 0.5; m4.compose(v.set(px, py, pz), q.identity(), sc.setScalar(vis && py > 0.02 ? 1 : 0.0001)); spray.setMatrixAt(k++, m4); } spray.instanceMatrix.needsUpdate = true; }
    // the fish brick: on its plate in the fridge, slides out onto the floor at BRICK
    { const u = smooth(T.BRICK - 0.45, T.BRICK, tt); brick.userData.ice.material.opacity = 0.55 * smooth(4.8, 15, tt) + 0.0; brick.userData.ice.visible = tt > 4.8;
      const A = v.set(FX, 0.65, -1.98), Bp = tv2.set(0.15, 0.08, -0.85); brick.position.lerpVectors(A, Bp, u); brick.position.y += Math.sin(u * Math.PI) * 0.25 - (u > 0.98 ? 0 : 0); brick.rotation.set(0, 0.4 * u, 0.0); plate.visible = true; }
    // ---- you ----
    stand(P);
    let px = -0.35, pz = -1.05, pry = 0.75; let f = { brows: 'up', eyes: 1.25, mouth: 'smile', look: [0.6, 0] };
    if (tt < 4.4) { const u = smooth(RW, 4.4, tt); px = lerp(-1.0, -0.35, u); pz = lerp(0.2, -1.05, u); pry = lerp(2.4, 0.75, u); const ws = Math.sin(tt * 9) * (1 - u) * 0.5; P.legL.rotation.x = ws; P.legR.rotation.x = -ws; P.armL.rotation.x = -ws * 0.6; P.armR.rotation.x = ws * 0.6; f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, 0] }; }
    // hand to the handle at each open
    const reach = door > 0.05 && (tt < T.w6 || tt > T.w9) ? 1 : 0; if (reach) { P.armR.rotation.set(-1.3, 0, 0.35 + 0.4 * door); }
    if (tt > 5.9 && tt < T.w3) f = { brows: 'up', eyes: 1.45, mouth: 'o', look: [0.6, -0.2] };
    if (tt > T.w3 && tt < T.POP) f = { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0.6, -0.3] };
    if (tt > T.POP && tt < T.w4) { f = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.4, look: [0.6, 0.2] }; P.armL.rotation.set(-2.4, 0, -0.4); P.armR.rotation.set(-2.4, 0, 0.4); px -= 0.15 * smooth(T.POP, T.POP + 0.3, tt); }
    if (tt > T.w4 && tt < T.w5) f = { brows: 'worried', eyes: 1.15, mouth: 'grit', look: [-0.6, -0.4] };
    if (tt > T.w5) f = { brows: 'neutral', eyes: 1.15, mouth: 'flat', look: [0.4, 0] };
    if (tt > T.w6 && tt < T.w8) { pry = 0.35; f = { brows: 'up', eyes: 1.35, mouth: 'o', look: [0.3, -0.6] }; }
    if (tt > T.w7 + 1.4 && tt < T.w8) f = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.2, look: [0.5, -0.3] };
    if (tt > T.w8 && tt < T.w9) { pry = 0.2; f = { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0.2, -0.8] }; }
    // banana hammer: take the banana at 26.4, hammer on the board 26.9..28.4
    const hamT = tt > 26.85 && tt < 28.45; let hit = 0; stool.visible = board.visible = nail.visible = tt > 26.3 && tt < 28.6;
    if (hamT) { px = -0.55; pz = -1.3; pry = 0.0; const s = ((tt - 26.85) % 0.5) / 0.5; hit = s; P.armR.rotation.set(-1.0 - 1.3 * Math.sin(s * Math.PI), 0, 0.2); P.headPivot.rotation.x = 0.35; f = { brows: 'angry', eyes: 1.1, mouth: 'grit', look: [0, -0.5] }; }
    else if (tt > 28.45 && tt < 29.2) { pry = lerp(0.0, 0.75, smooth(28.45, 29.1, tt)); px = lerp(-0.55, -0.35, smooth(28.45, 29.1, tt)); pz = lerp(-1.3, -1.05, smooth(28.45, 29.1, tt)); }
    if (tt > T.w10 && tt < T.w11) { f = { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.5, 0] }; }
    if (tt > T.w11) { pry = 0.45; f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, 0] }; P.armR.rotation.set(-2.3, 0, 0.3); P.armL.rotation.set(-0.5, 0, -0.3); }
    if (tt > T.w11 + 1.0 && tt < T.w12) f = { brows: 'up', eyes: 1.5, mouth: 'o', look: [0.3, 0] };
    P.group.position.set(px, 0, pz); P.group.rotation.set(0, pry, 0);
    // shiver when it's cold and no jacket yet
    if (Tc < -20 && tt < T.JACK) P.group.position.x += 0.012 * Math.sin(tt * 70);
    const jk = smooth(T.JACK - 0.2, T.JACK + 0.2, tt); P.mats.shirt.color.copy(shirtBase).lerp(jacket, jk); P.torso.scale.set(1 + 0.18 * jk, 1, 1 + 0.25 * jk); P.armL.scale.set(1 + 0.25 * jk, 1, 1 + 0.25 * jk); P.armR.scale.set(1 + 0.25 * jk, 1, 1 + 0.25 * jk); beanie.visible = jk > 0.5;
    setFace(P, f); life(P, tt, 0.6); P.group.updateMatrixWorld(true);
    // banana: on the top shelf, then in your hand
    if (tt < 26.4) { banana.position.set(FX + 0.2, 1.4, -2.0); banana.rotation.set(Math.PI / 2, 0, 0.5); }
    else { P.armR.userData.end.getWorldPosition(tv); banana.position.copy(tv); P.group.getWorldQuaternion(q); banana.quaternion.copy(q); banana.rotateX(-1.2); banana.rotateZ(-0.6); banana.translateY(0.08); }
    banana.material.color.set(0xf6d23a).lerp(new THREE.Color(0xf4f0d8), 0.5 * clamp((-Tc - 100) / 100));
    { const hits = hamT ? Math.floor((tt - 26.85) / 0.5) + (hit > 0.5 ? 1 : 0) : (tt >= 28.45 ? 4 : 0); nail.position.set(-0.55, 0.76 - 0.02 * Math.min(4, hits), -2.05); }
    // breath puffs
    { const a = brG.attributes.position; P.head.getWorldPosition(tv); P.group.getWorldDirection(tv2); for (let i = 0; i < NB; i++) { const ph = ((tt * 0.8 + i / NB) % 1); const show = Tc < -25 && ph < 0.6; a.setXYZ(i, tv.x + tv2.x * (0.18 + ph * 0.5) + Math.sin(i) * 0.05 * ph, tv.y - 0.03 + ph * 0.18, tv.z + tv2.z * (0.18 + ph * 0.5)); if (!show) a.setXYZ(i, 0, -9, 0); } a.needsUpdate = true; breath.material.opacity = 0.5; }
    // ---- Mittens ----
    let mm = 'sleepy'; MC.headPivot.rotation.set(0, 0, 0); mit.scale.setScalar(1.0);
    if (tt < T.w6) { mit.position.set(FX - 0.1, FH, -2.05); mit.rotation.set(0, 0.35, 0);
      mm = tt < 4.6 ? 'sleepy' : tt < 5.9 ? 'happy' : tt < T.w3 ? 'shock' : tt < T.POP ? 'unimpressed' : tt < T.w4 ? 'scared' : tt < T.w5 ? 'annoyed' : 'unimpressed';
      if (tt > T.POP && tt < T.POP + 0.5) mit.position.y += 0.25 * Math.sin((tt - T.POP) / 0.5 * Math.PI);
      if (tt > T.w5 + 1.2) MC.headPivot.rotation.set(-0.5, 0, 0); }
    else if (tt < 18.25) { const u = smooth(T.w6, 18.25, tt); mit.position.set(lerp(FX - 0.1, 0.12, u), lerp(FH, 0, u) + Math.sin(u * Math.PI) * 0.35, lerp(-2.05, -1.25, u)); mit.rotation.set(0, 0.35, 0); mm = 'smug'; }
    else if (tt < 20.0) { mit.position.set(0.12, 0.05, -1.3); mit.rotation.set(-0.95, -0.4, 0); mm = 'smug'; MC.headPivot.rotation.set(0.6, 0.0, 0); }
    else if (tt < T.w8) { mit.position.set(0.12, 0, -1.25); mit.rotation.set(0, -0.2, 0); mm = tt < T.LIQ ? 'happy' : 'shock'; }
    else { mit.position.set(-0.12, 0, -0.95); mit.rotation.set(0, 0.9, 0); mm = 'annoyed'; MC.headPivot.rotation.set(0.25, 0.4, 0);
      if (tt > T.ST - 0.1 && tt < T.w9) { mm = 'unimpressed'; MC.headPivot.rotation.set(0, -0.3 * smooth(T.ST - 0.1, T.ST + 0.2, tt), 0); }
      if (tt > T.w9) { mm = tt < T.w10 ? 'annoyed' : tt < T.w11 ? 'scared' : 'unimpressed'; MC.headPivot.rotation.set(0, tt > T.w11 ? -0.25 : 0.5, 0); } }
    out.mood = mm; setCatFace(mit, mm, 0.35); catLife(mit, tt, tt > T.ST && tt < T.w9 ? 0.15 : 1.0); mit.updateMatrixWorld(true);
    // ---- filmer + pigeon ----
    const fiOn = tt > 11.0 && tt < 14.2; FI.group.visible = phone.visible = fiOn; stand(FI); FI.armR.rotation.set(-1.75, 0, 0.45); FI.armL.rotation.set(-1.6, 0, -0.3); FI.headPivot.rotation.x = 0.08;
    let ff = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [-0.5, 0] }; if (tt > T.POP && tt < T.POP + 1.2) ff = { brows: 'up', eyes: 1.45, mouth: 'o' }; if (tt > T.w11) ff = { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.2 };
    setFace(FI, ff); life(FI, tt + 4, 0.6); FI.group.updateMatrixWorld(true);
    FI.armR.userData.end.getWorldPosition(tv); FI.group.getWorldQuaternion(q); phone.position.copy(tv).add(v.set(-0.04, 0.09, 0.03)); phone.quaternion.copy(q); recDot.position.copy(phone.position).add(v.set(0.02, 0.06, 0.01)); recDot.visible = fiOn && Math.sin(tt * 6) > 0;
    pig.userData.h.rotation.y = 0.5 * Math.sin(Math.floor(tt * 1.4) * 2.1); pig.position.y = 1.2 + (tt > T.w4 + 1.6 && tt < T.w4 + 1.9 ? 0.08 : 0);
    // ---- snow, fog, drips ----
    { const on = Tc <= -90; let k = 0; for (const s of SNOW) { const y = RH - ((tt * s.sp + s.ph * RH) % RH); m4.compose(v.set(s.x + 0.05 * Math.sin(tt + s.w), y, s.z), q.identity(), sc.setScalar(on ? 1 : 0.0001)); snow.setMatrixAt(k++, m4); } snow.instanceMatrix.needsUpdate = true; }
    { const a = fogG.attributes.position; const fo = clamp((-Tc - 150) / 50); const amt = fo * (0.45 + 0.55 * door); fog.material.opacity = 0.32 * amt; fog.visible = amt > 0.01;
      for (let i = 0; i < NF; i++) { const d = FOG[i]; const u = (tt * 0.22 * d.sp + d.ph) % 1; const r = u * 3.2; a.setXYZ(i, FX + d.a * r * 0.7, 0.06 + 0.2 * (1 - u) * (i % 3 === 0 ? 2.0 : 1) + (u < 0.15 ? (0.15 - u) * 6 : 0), FZ1 + 0.1 + r * (0.6 + 0.4 * Math.abs(d.a))); } a.needsUpdate = true; }
    { const on = Tc <= -183 && tt < T.w10; let k = 0; for (const d of DRIP) { const u = (tt * 0.9 + d.ph) % 1; const y = d.y0 - u * 0.4; m4.compose(v.set(d.x, y, d.z), q.identity(), sc.set(1, 1.6, 1).multiplyScalar(on && y > 0.56 ? 1 : 0.0001)); drips.setMatrixAt(k++, m4); } drips.instanceMatrix.needsUpdate = true; puddle.visible = Tc <= -183; puddle.material.opacity = 0.85; }
    // ---- bubbles ----
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(P.head, 'MAYBE NEW FOOD?', 3.65, 4.75, 38, 0.5);
    B2(FI.head, 'THIS IS CONTENT!', 11.9, 13.5, 36, 0.5);
    B2(pig, 'COO?!', T.w4 + 1.6, T.w5 - 0.2, 40, 0.42);
    B2(P.head, 'BETTER.', T.JACK + 0.4, T.w6 - 0.2, 40, 0.55);
    B2(P.head, 'MITTENS?!', 18.4, T.w7 - 0.1, 40, 0.5);
    // ---- camera ----
    const C = camAt(tt); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zm = zoomM(tt); if (zm > 0) { MC.head.getWorldPosition(tv); const fp = tv.clone().add(v.set(0.2, 0.06, 0.9)); cam.position.lerp(fp, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 40, zm); }
    cam.near = 0.03; cam.updateProjectionMatrix();
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.7).add(v.set(0, 0.25, 0)); faceL.intensity = 1.2;
    out.scene = S; out.camera = cam; out.zoom = zm;
    if ((tt > T.POP + 0.15 && tt < T.w4 + 0.6) || (tt > T.ZERO + 0.4 && tt < T.w12 + 0.2)) { const a = tt < 15 ? T.POP + 0.15 : T.ZERO + 0.4, b = tt < 15 ? T.w4 + 0.6 : T.w12 + 0.2; mc.update(tt, tt < 15 ? 'shock' : 'smug'); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.79, y: 0.38, r: 0.14, show: smooth(a, a + 0.25, tt) * (1 - smooth(b - 0.25, b, tt)) }; }
    out.focus = zm > 0.5 ? mit : tt < 4.4 ? P.group : tt < T.w3 ? milk : tt < T.w4 ? cans[1] : tt < T.w6 ? P.group : tt < T.w8 ? mit : tt < T.w9 ? brick : tt < T.w10 ? board : fr;
    out.shake = 0.05 * pulse(tt, T.POP, 0.35) + 0.03 * pulse(tt, T.BRICK, 0.3) + 0.02 * (hamT && hit < 0.1 ? 1 : 0) + 0.04 * pulse(tt, T.ZERO, 0.5);
    out.flash = 0.25 * pulse(tt, T.ZERO, 0.4);
    return out;
  }
  // ---------------- camera ----------------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const WIDE = { pos: V3(0.2, 1.55, 2.6), look: V3(0.2, 0.9, -1.4), fov: 60 };
  const ENDC = { pos: V3(0.55, 1.45, 2.0), look: V3(0.3, 0.9, -1.4), fov: 60 };
  const MED = { pos: V3(0.0, 1.45, 1.6), look: V3(0.2, 1.05, -1.6), fov: 56 };
  const SHELF = (y) => ({ pos: V3(0.25, y + 0.25, -0.35), look: V3(0.62, y - 0.05, -2.05), fov: 52 });
  function camAt(tt) {
    if (tt < 4.6) return mixC(WIDE, MED, smooth(RW, 4.6, tt));
    if (tt < T.w3) return mixC(MED, SHELF(1.45), smooth(4.9, 5.9, tt));
    if (tt < T.w4) return mixC(SHELF(1.45), { pos: V3(0.2, 1.3, -0.05), look: V3(0.55, 0.95, -2.0), fov: 56 }, smooth(T.w3, 8.3, tt));
    if (tt < T.w5) return mixC({ pos: V3(0.1, 1.5, 1.8), look: V3(0.0, 0.9, -1.6), fov: 58 }, { pos: V3(0.2, 1.75, 3.2), look: V3(-0.2, 0.9, -1.6), fov: 60 }, smooth(T.w4, T.w5, tt));
    if (tt < T.w6) return mixC({ pos: V3(-0.1, 1.6, 0.9), look: V3(-0.25, 1.45, -1.2), fov: 54 }, { pos: V3(0.1, 1.7, 1.6), look: V3(0.0, 1.35, -1.2), fov: 56 }, smooth(T.w5, T.w6, tt));
    if (tt < T.w7) return mixC({ pos: V3(0.1, 1.4, 1.4), look: V3(0.3, 0.9, -1.5), fov: 56 }, { pos: V3(0.45, 0.75, 0.6), look: V3(0.3, 0.5, -1.4), fov: 54 }, smooth(T.w6, 18.4, tt));
    if (tt < T.w8) return mixC({ pos: V3(0.35, 1.25, 0.1), look: V3(0.6, 0.95, -1.9), fov: 54 }, { pos: V3(0.3, 1.2, -0.25), look: V3(0.62, 0.9, -2.0), fov: 52 }, smooth(T.w7, T.w8, tt));
    if (tt < T.w9) return mixC({ pos: V3(0.55, 0.65, 0.5), look: V3(0.05, 0.25, -0.9), fov: 54 }, { pos: V3(0.5, 0.6, 0.3), look: V3(0.0, 0.25, -0.95), fov: 52 }, smooth(T.w8, T.ST, tt));
    if (tt < T.w10) return mixC({ pos: V3(-0.05, 1.5, 1.75), look: V3(-0.5, 1.5, -1.0), fov: 56 }, { pos: V3(-0.1, 1.45, 1.55), look: V3(-0.5, 1.45, -1.0), fov: 54 }, smooth(T.w9, T.w10, tt));
    if (tt < T.w11) return mixC({ pos: V3(0.1, 1.5, 1.6), look: V3(0.2, 0.9, -1.5), fov: 58 }, WIDE, smooth(T.w10, T.w11, tt));
    const u = tt - T.w11; const r = mixC(WIDE, ENDC, smooth(T.w11, T.w11 + 2.5, tt)); r.pos.x += 0.25 * Math.sin(u * 0.9); r.pos.y += 0.06 * Math.sin(u * 1.4); return r;
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const LAB = [[-0.6, 'MILK FREEZES  −0.5 °C'], [-18, 'COLDER THAN A FREEZER  −18 °C'], [-89.2, 'ANTARCTICA RECORD  −89 °C'], [-183, 'OXYGEN TURNS LIQUID  −183 °C'], [-196, 'NITROGEN TURNS LIQUID  −196 °C'], [-232, 'PLUTO  −232 °C'], [-273.15, 'ABSOLUTE ZERO']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOUR FRIDGE GOT', size: 80 }, { text: '10 DEGREES COLDER EACH', size: 80 }, { text: 'TIME YOU OPENED IT?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 3.45, y: 0.07 });
    if (s.rw > 0) drawTeaser(ctx, 1080, 1920, 'rewind', s.rw);
    const titleOn = t < 3.5;
    if (s.zoom < 0.3 && !(s.rw > 0)) {
      const y0 = titleOn ? 470 : 70; const bump = pulse(tt, OPENS.find(o => o[0] <= tt && tt < o[0] + 0.35)?.[0] ?? -9, 0.35);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      ctx.font = `900 64px ${FONT}`; strokeT(ctx, `OPEN ${s.n}`, 540, y0 + 60, '#ffd23f', 12);
      const tc = s.T <= -273 ? '−273.15' : (s.T < 0 ? '−' : '') + Math.abs(Math.round(s.T)); const col = s.T > -1 ? '#ffffff' : s.T > -100 ? '#bfe6ff' : '#8ad0ff';
      ctx.save(); ctx.translate(540, y0 + 205); ctx.scale(1 + 0.15 * bump, 1 + 0.15 * bump); ctx.font = `900 ${s.T <= -273 ? 140 : 160}px ${FONT}`; strokeT(ctx, `${tc} °C`, 0, 0, col, 18); ctx.restore();
      let lab = null; for (const [th, l] of LAB) if (s.T <= th) lab = l; if (s.T > -0.6) lab = 'NORMAL FRIDGE  4 °C';
      if (lab) { ctx.font = `900 44px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(20,40,90,0.78)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 248, w, 64, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 282); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1350), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
