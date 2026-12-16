import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, softTex, makeSkyDome, makeShockwave, RoundedBoxGeometry } from './lib.js';

// Dec 16 episode: "What if every burp got twice as loud?"  TYPE RACE (your burps vs real sounds; dB(n) = 50 + 10 n, +10 dB = heard twice as loud).
// Own counter: BURP n (big, top centre) + its dB. Place (new): your 3rd-floor balcony over a town street at golden hour, Christmas lights up.
// ★★ opening: frame 0 = the END STATE (burp 17+, > 194 dB = a shockwave): you mid-burp on the balcony, a shockwave shell blasting out,
// every window around blown out with glass raining on the street, car alarms flashing, Mittens flattened on the railing; ◀◀ REWIND to one soda.
// Steps: burp 1 60 dB -> 2 (twice as loud, Mittens runs) -> 4 90 dB lawnmower, the watch says LOUD ('You are the noise') -> 6 110 dB
// car alarms (street below) -> 7 120 dB world record (the proposal across the street: 'WHAT?!') -> 9 140 dB jet (the pilot looks around)
// -> 13 180 dB rocket: the windows give up -> MITTENS' STARE -> another soda -> 15: too loud for air, a shockwave over the town.
// Cast (new mix): BAD TIMING (proposal on the balcony opposite, under Christmas lights = season nod) + THE UNBOTHERED NEIGHBOUR (sandwich) + THE PILOT.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { b1: 2.55, B1: 3.41, b1b: 3.91, B2: 5.74, b2: 6.24, B4: 9.36, b3: 9.86, b4: 13.19, B6: 14.15, b5: 14.65, B7: 17.99, b6: 18.49,
  B9: 21.28, b7: 21.78, B13: 25.35, b8: 25.85, ST: 29.54, b9: 30.84, B15: 32.27, b10: 32.92, b11: 35.54 };
const TOT = 38.1; export { TOT };
const HOLD = 1.4, RW = 2.55;
// the burps we hear and see: [time, n]
const BURPS = [[T.B1, 1], [T.B2, 2], [T.B4, 4], [T.B6, 6], [T.B7, 7], [T.B9, 9], [T.B13, 13], [T.B15, 15]];
for (let k = 1; k <= 5; k++) BURPS.push([T.B15 + k * 1.0, 15 + k]);
export { BURPS };
// counter steps (fast roll through the burps in between)
const CNT = [[0, 0], [T.B1, 1], [T.B2, 2], [T.B4 - 0.3, 3], [T.B4, 4], [T.B6 - 0.3, 5], [T.B6, 6], [T.B7, 7], [T.B9 - 0.3, 8], [T.B9, 9],
  [T.B13 - 0.42, 10], [T.B13 - 0.28, 11], [T.B13 - 0.14, 12], [T.B13, 13], [T.B15 - 0.3, 14], ...BURPS.filter(b => b[1] >= 15)];
const burpN = (t) => { let n = 0; for (const [a, k] of CNT) if (t >= a) n = k; return n; };
const lastBurp = (t) => { let L = null; for (const b of BURPS) if (t >= b[0]) L = b; return L; };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion();
  const matCache = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  let S = null; const mesh = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (parent || S).add(o); return o; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  await document.fonts.ready;

  // ---------------- scene + light: golden afternoon ----------------
  S = new THREE.Scene();
  const sky = makeSkyDome(THREE, 0x3f86e6, 0xffdcae, [-0.5, 0.35, 0.8]); sky.scale.setScalar(2500); S.add(sky);
  S.fog = new THREE.Fog(0xffe0b8, 60, 420);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 4000);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x8a7a6a, 1.0); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd2a0, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; S.add(sun); S.add(sun.target);
  const faceL = new THREE.PointLight(0xffe2c4, 1.4, 5, 1.4); S.add(faceL);
  const sTex = softTex(THREE, 64); const R0 = rng(16);

  // ---------------- street: your facade at z=0 (faces +z), sidewalk z 0..3, road 3..11, far sidewalk 11..14, opposite facade z=14 ----------------
  const ground = mesh(new THREE.PlaneGeometry(3000, 3000), M(0x8a8478, 0.95), 0, -0.02, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; ground.name = 'ground';
  const swT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a948c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#857f77'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(60, 1);
  for (const z of [1.5, 12.5]) { const sw = mesh(BX(240, 0.12, 3), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.9 }), 0, 0.06, z); sw.castShadow = false; }
  const roadT = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#4e5058'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4ecd0'; for (let x = 0; x < w; x += 64) c.fillRect(x, h / 2 - 3, 36, 6); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(40, 1);
  const road = mesh(new THREE.PlaneGeometry(240, 8), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 }), 0, 0.0, 7); road.rotation.x = -Math.PI / 2; road.castShadow = false; road.name = 'road';

  // ---------------- buildings with real window meshes (they shatter) ----------------
  const windows = []; // {glass, p:Vector3, n:Vector3, tBreak}
  const glassM = new THREE.MeshStandardMaterial({ color: 0xa8d8f4, roughness: 0.08, metalness: 0.35, emissive: 0x203040, emissiveIntensity: 0.3 });
  const glassM2 = new THREE.MeshStandardMaterial({ color: 0xffd890, roughness: 0.1, metalness: 0.2, emissive: 0x7a5a20, emissiveIntensity: 0.5 });
  const holeM = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.95 });
  const lightsAll = []; const LC = [0xff3b3b, 0x3bff6a, 0xffd23b, 0x3bb0ff, 0xff7af0];
  const bulbG = SP(0.045, 8, 6);
  function lightString(x0, x1, y, z, parent, sag = 0.12) { const n = Math.round((x1 - x0) / 0.22); for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(x0, x1, u); const m = new THREE.Mesh(bulbG, EM(LC[i % 5], 1.6)); m.position.set(x, y - Math.sin(u * Math.PI * 3) ** 2 * sag, z); parent.add(m); lightsAll.push({ m, c: LC[i % 5], i }); } }
  function mkBuilding(x, zf, w, floors, wall, trim, seed, side, opts = {}) {
    // side = +1: facade faces +z (your side), -1: faces -z (opposite side)
    const g = new THREE.Group(); g.position.set(x, 0, zf); if (side < 0) g.rotation.y = Math.PI; S.add(g);
    const h = floors * 3 + 0.6; const D = 10; const r = rng(seed);
    const wm = M(new THREE.Color(wall).getHex(), 0.85);
    const body = mesh(BX(w, h, D), wm, 0, h / 2, -D / 2, g); body.name = 'building';
    // ground-floor shop band + cornices
    mesh(BX(w + 0.1, 0.25, 0.25), M(0xfff6ea, 0.7), 0, 3.0, 0.05, g); mesh(BX(w + 0.4, 0.4, 0.5), M(0xfff6ea, 0.7), 0, h, 0.1, g);
    const roofC = [0xb5503a, 0x8a3a3a, 0x6a4a3a][seed % 3]; const rg = new THREE.CylinderGeometry(D * 0.58, D * 0.58, w + 0.2, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const rf = mesh(rg, M(roofC, 0.7), 0, h + D * 0.29, -D / 2, g); rf.scale.set(1, 0.45, 1);
    if (opts.shop) { const sh = mesh(BX(w - 0.6, 2.2, 0.12), M(new THREE.Color(opts.shop[0]).getHex(), 0.6), 0, 1.3, 0.03, g); sh.castShadow = false;
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1, 4.2), 0.7), new THREE.MeshBasicMaterial({ map: canvasTex(512, 86, (c, W2, H2) => { c.fillStyle = opts.shop[0]; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.font = '900 56px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(opts.shop[1], W2 / 2, H2 / 2 + 2); }) })); sg.position.set(0, 2.55, 0.1); g.add(sg);
      const aw = mesh(BX(w - 0.8, 0.08, 1.0), M(new THREE.Color(opts.shop[2]).getHex(), 0.7), 0, 2.15, 0.5, g); aw.rotation.x = 0.25; }
    const nW = Math.max(2, Math.floor(w / 2.1)); const shutC = new THREE.Color(trim).getHex();
    for (let f = opts.shop ? 1 : 0; f < floors; f++) for (let i = 0; i < nW; i++) {
      const wx = -w / 2 + (i + 0.5) * w / nW; const wy = f * 3 + 1.7;
      if (opts.skip && opts.skip(f, i, wx)) continue;
      mesh(BX(1.12, 1.62, 0.1), M(0xfffaf0, 0.6), wx, wy, 0.03, g).castShadow = false;
      const hole = mesh(new THREE.PlaneGeometry(0.92, 1.42), holeM, wx, wy, 0.085, g); hole.castShadow = false;
      const gl = mesh(new THREE.PlaneGeometry(0.92, 1.42), r() < 0.35 ? glassM2 : glassM, wx, wy, 0.095, g); gl.castShadow = false;
      for (const sx of [-1, 1]) mesh(BX(0.42, 1.55, 0.06), M(shutC, 0.75), wx + sx * 0.8, wy, 0.06, g).castShadow = false;
      if (r() < 0.45) { mesh(BX(1.2, 0.08, 0.35), M(0x3a3a3a, 0.6), wx, wy - 0.82, 0.2, g); for (let k = 0; k < 4; k++) mesh(SP(0.1, 8, 6), M([0xd0503a, 0xe88ab0, 0xf0d040][k % 3], 0.7), wx - 0.42 + k * 0.28, wy - 0.7, 0.22, g).castShadow = false; }
      g.updateMatrixWorld(true); const p = new THREE.Vector3(); gl.getWorldPosition(p); const n = V3(0, 0, side);
      windows.push({ gl, hole, p, n, tBreak: 1e9 });
    }
    return g;
  }
  // your side (z=0): your building in the middle has the balcony at floor 2 (y=6)
  const yours = mkBuilding(0, 0, 8.4, 4, '#f3d9b0', '#2f7a5a', 11, 1, { shop: ['#d84a3a', 'PIZZERIA LUNA', '#e8e0d0'], skip: (f, i, wx) => f === 2 && Math.abs(wx) < 2.2 });
  mkBuilding(-8.9, 0, 9.0, 4, '#e8b4a8', '#3a5a9a', 12, 1, { shop: ['#3a7ac8', 'LAVANDERIA', '#c8e0f0'] });
  mkBuilding(8.7, 0, 8.6, 5, '#c8dcea', '#a85a3a', 13, 1);
  mkBuilding(-17.6, 0, 8.2, 5, '#fff0c8', '#7a4ab0', 14, 1);
  mkBuilding(17.2, 0, 8.2, 4, '#d8e8b8', '#c0703a', 15, 1, { shop: ['#2f9a5a', 'FIORI', '#f0e0a0'] });
  // opposite side (z=14, faces -z): proposal balcony (floor 2) and the unbothered neighbour's balcony (floor 1)
  const oppA = mkBuilding(-3.2, 14, 8.8, 4, '#f2b8b0', '#5a8a4a', 21, -1, { skip: (f, i, wx) => f === 2 && Math.abs(wx - 0.6) < 1.6 });
  const oppB = mkBuilding(5.6, 14, 8.6, 4, '#bfe0e8', '#3a6aa8', 22, -1, { skip: (f, i, wx) => f === 1 && Math.abs(wx + 0.3) < 1.6 });
  mkBuilding(-12.6, 14, 9.8, 5, '#fff0c8', '#8a4ab0', 23, -1, { shop: ['#ff8fc0', 'GELATERIA', '#fff4c0'] });
  mkBuilding(14.4, 14, 8.8, 5, '#f6d0a0', '#2f7a8a', 24, -1);
  mkBuilding(-22, 14, 9, 4, '#d8e8b8', '#a85a3a', 25, -1); mkBuilding(23.5, 14, 9.6, 4, '#e8c8e8', '#3a5a9a', 26, -1);
  // the rest of the town (seen from the air): low blocks with red roofs
  const town = new THREE.Group(); S.add(town); const townBlocks = [];
  { const tr = rng(77); const cols = [0xf3d9b0, 0xe8b4a8, 0xc8dcea, 0xfff0c8, 0xd8e8b8, 0xf2b8b0];
    for (let gx = -9; gx <= 9; gx++) for (let gz = -7; gz <= 9; gz++) { const x = gx * 13 + (tr() - 0.5) * 2, z = gz * 13 + (tr() - 0.5) * 2; if (z > -14 && z < 28 && Math.abs(x) < 30) continue; if (z > -14 && z < 28 && Math.abs(x) >= 30 && Math.abs(x) < 34) continue;
      const w = 7 + tr() * 4, d = 7 + tr() * 4, h = 6 + tr() * 9; const b = mesh(BX(w, h, d), M(cols[(gx * 7 + gz * 3 + 99) % 6], 0.85), x, h / 2, z, town); b.name = 'building';
      const rf = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.4, 4), M([0xb5503a, 0x8a3a3a, 0xc0603a][(gx + gz + 30) % 3], 0.7), x, h + 1.2, z, town); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      townBlocks.push({ b, rf, x, z, h }); } }
  // ---------------- your balcony (y=6, x -2..2, z 0..1.5) ----------------
  const BAL = new THREE.Group(); S.add(BAL);
  mesh(BX(4.2, 0.22, 1.6), M(0xe8e0d4, 0.8), 0, 5.89, 0.8, BAL).name = 'balcony';
  const railM = M(0x2a2a30, 0.4, 0.6);
  mesh(BX(4.2, 0.06, 0.06), railM, 0, 7.0, 1.56, BAL); mesh(BX(0.06, 0.06, 1.6), railM, -2.07, 7.0, 0.8, BAL); mesh(BX(0.06, 0.06, 1.6), railM, 2.07, 7.0, 0.8, BAL);
  for (let i = 0; i <= 20; i++) mesh(CY(0.018, 0.018, 1.0, 6), railM, -2.07 + i * 0.207, 6.5, 1.56, BAL).castShadow = false;
  for (let i = 1; i < 8; i++) { mesh(CY(0.018, 0.018, 1.0, 6), railM, -2.07, 6.5, i * 0.2, BAL).castShadow = false; mesh(CY(0.018, 0.018, 1.0, 6), railM, 2.07, 6.5, i * 0.2, BAL).castShadow = false; }
  // balcony door (open, dark inside) + frame
  mesh(BX(1.3, 2.3, 0.08), M(0xfffaf0, 0.6), -1.0, 7.15, 0.04, BAL); mesh(new THREE.PlaneGeometry(1.1, 2.15), M(0x2a2018, 0.95), -1.0, 7.1, 0.09, BAL);
  const door = mesh(BX(0.55, 2.1, 0.05), M(0x2f7a5a, 0.6), -0.45, 7.1, 0.35, BAL); door.rotation.y = -1.2;
  // window next to the door (glass shatters) on your balcony
  { mesh(BX(1.12, 1.62, 0.1), M(0xfffaf0, 0.6), 1.15, 7.7, 0.03, BAL); const hole = mesh(new THREE.PlaneGeometry(0.92, 1.42), holeM, 1.15, 7.7, 0.085, BAL); const gl = mesh(new THREE.PlaneGeometry(0.92, 1.42), glassM2, 1.15, 7.7, 0.095, BAL); windows.push({ gl, hole, p: V3(1.15, 7.7, 0.1), n: V3(0, 0, 1), tBreak: 1e9 }); }
  // plant, table, chair
  const plant = new THREE.Group(); mesh(CY(0.17, 0.13, 0.32, 14), M(0xc0603a, 0.8), 0, 0.16, 0, plant); const leafM = M(0x4aa048, 0.8); const leaves = [];
  for (let i = 0; i < 6; i++) { const l = mesh(new THREE.ConeGeometry(0.06, 0.55, 6), leafM, 0, 0.55, 0, plant); l.rotation.z = (i - 2.5) * 0.25; l.rotation.x = (i % 2 - 0.5) * 0.4; leaves.push(l); }
  plant.position.set(1.75, 6.0, 0.35); S.add(plant);
  const table = new THREE.Group(); mesh(CY(0.36, 0.36, 0.04, 24), M(0xf4f0e8, 0.5), 0, 0.72, 0, table); mesh(CY(0.03, 0.03, 0.7, 8), railM, 0, 0.36, 0, table); mesh(CY(0.2, 0.2, 0.03, 16), railM, 0, 0.02, 0, table);
  table.position.set(0.62, 6.0, 0.8); S.add(table);
  const canT = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#e8303a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FIZZ', w / 2, h / 2 + 1); });
  const mkCan = () => { const g = new THREE.Group(); mesh(CY(0.033, 0.033, 0.12, 16), [new THREE.MeshStandardMaterial({ map: canT, roughness: 0.3, metalness: 0.4 }), M(0xc8c8d0, 0.3, 0.8), M(0xc8c8d0, 0.3, 0.8)], 0, 0, 0, g); return g; };
  const can1 = mkCan(); S.add(can1); const can2 = mkCan(); S.add(can2); // can2 = the second soda on the table
  const glass2 = mesh(CY(0.04, 0.035, 0.11, 14), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.05, transparent: true, opacity: 0.55 }), 0.78, 6.795, 0.68);
  const chair = new THREE.Group(); { const cm = M(0x3a6aa8, 0.6); mesh(RB(0.48, 0.05, 0.46, 0.02), cm, 0, 0.46, 0, chair); mesh(RB(0.48, 0.5, 0.04, 0.02), cm, 0, 0.72, -0.22, chair); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(CY(0.018, 0.018, 0.46, 6), railM, sx * 0.21, 0.23, sz * 0.2, chair); }
  chair.position.set(-0.25, 6.0, 0.6); S.add(chair);
  lightString(-2.05, 2.05, 7.08, 1.6, S, 0.1);
  // ---------------- opposite balconies ----------------
  // proposal balcony: oppA local x=0.6 -> world x = -3.2 - 0.6 = -3.8 (rotated), floor y=6, z 12.5..14
  const mkBalc = (x, y, w) => { const g = new THREE.Group(); mesh(BX(w, 0.2, 1.4), M(0xe8e0d4, 0.8), 0, y - 0.1, 13.3, g);
    mesh(BX(w, 0.06, 0.06), railM, 0, y + 1.0, 12.62, g); for (let i = 0; i <= Math.round(w / 0.2); i++) mesh(CY(0.018, 0.018, 1.0, 6), railM, -w / 2 + i * 0.2, y + 0.5, 12.62, g).castShadow = false;
    mesh(BX(1.3, 2.3, 0.08), M(0xfffaf0, 0.6), 0.6, y + 1.15, 13.96, g); mesh(new THREE.PlaneGeometry(1.1, 2.15), M(0x2a2018, 0.95), 0.6, y + 1.1, 13.9, g).rotation.y = Math.PI;
    g.position.x = x; S.add(g); lightString(x - w / 2 + 0.05, x + w / 2 - 0.05, y + 1.08, 12.58, S, 0.1); return g; };
  mkBalc(-3.8, 6.0, 3.4); mkBalc(5.9, 3.0, 3.2);
  // ---------------- trees + lamps ----------------
  const trees = []; const tLeaf = M(0x5aaa48, 0.8), tLeaf2 = M(0x4a9a3e, 0.8);
  for (const [x, z] of [[-5.5, 2.4], [5.6, 2.4], [-11, 11.6], [1.5, 11.6], [11.5, 11.6], [-16, 2.4], [15, 2.4]]) { const g = new THREE.Group(); mesh(CY(0.12, 0.18, 2.8, 10), M(0x6a4a30, 0.9), 0, 1.4, 0, g); const crown = new THREE.Group(); crown.position.y = 2.6; g.add(crown);
    mesh(SP(1.15), tLeaf, 0, 0.7, 0, crown); mesh(SP(0.9), tLeaf2, 0.6, 1.2, 0.2, crown); mesh(SP(0.85), tLeaf, -0.55, 1.1, -0.2, crown); g.position.set(x, 0.1, z); S.add(g); trees.push({ g, crown, x, z }); }
  for (const [x, z] of [[2.6, 2.6], [-8, 11.4], [8.5, 11.4]]) { const g = new THREE.Group(); mesh(CY(0.06, 0.09, 3.8, 10), railM, 0, 1.9, 0, g); mesh(SP(0.16), EM(0xfff0c0, 0.5), 0, 3.85, 0, g); g.position.set(x, 0.1, z); S.add(g); }

  // ---------------- parked cars (alarms) ----------------
  const cars = [];
  const mkCar = (x, z, col, rot) => { const g = new THREE.Group(); const bm = M(col, 0.35, 0.2);
    mesh(RB(3.9, 0.75, 1.75, 0.3), bm, 0, 0.62, 0, g); mesh(RB(2.1, 0.62, 1.6, 0.25), bm, -0.15, 1.22, 0, g); mesh(BX(2.0, 0.42, 1.62), M(0x30485a, 0.1, 0.5), -0.15, 1.24, 0, g);
    for (const sx of [-1.25, 1.25]) for (const sz of [-0.8, 0.8]) { const w = mesh(CY(0.34, 0.34, 0.24, 16), M(0x1a1a1a, 0.7), sx, 0.36, sz, g); w.rotation.x = Math.PI / 2; }
    const ind = []; for (const sx of [-1.96, 1.96]) for (const sz of [-0.62, 0.62]) { const l = mesh(SP(0.15, 10, 8), EM(0xff9a1a, 0.15), sx, 0.75, sz, g); ind.push(l); }
    g.position.set(x, 0.0, z); g.rotation.y = rot; S.add(g); cars.push({ g, ind, x, z, ph: R0() * 6 }); return g; };
  mkCar(-6.8, 3.9, 0xd8343a, 0); mkCar(-1.6, 3.9, 0x2f9ad8, 0); mkCar(6.2, 3.9, 0xf2f2f2, 0); mkCar(11.6, 3.9, 0x3aa05a, 0);
  mkCar(-9.5, 10.1, 0xf2b21f, Math.PI); mkCar(-2.8, 10.1, 0x6a3ac8, Math.PI); mkCar(4.0, 10.1, 0x2a2a30, Math.PI); mkCar(13.5, 10.1, 0xe88ab0, Math.PI);

  // ---------------- the airliner (burp 9) ----------------
  const plane = new THREE.Group(); { const wm = M(0xf4f6fa, 0.35, 0.1), bm = M(0x2a6ad8, 0.5);
    const fus = mesh(new THREE.CapsuleGeometry(1.9, 30, 8, 20), wm, 0, 0, 0, plane); fus.rotation.z = Math.PI / 2;
    mesh(BX(30, 0.35, 0.12), bm, 0, -0.4, 1.9, plane); mesh(BX(30, 0.35, 0.12), bm, 0, -0.4, -1.9, plane);
    for (let i = 0; i < 22; i++) for (const sz of [-1, 1]) mesh(BX(0.4, 0.5, 0.05), M(0x1a2a3a, 0.2), -11 + i * 1.05, 0.5, sz * 1.88, plane).castShadow = false;
    const wing = mesh(BX(5, 0.4, 34), wm, 1, -0.8, 0, plane); wing.rotation.y = 0.0; for (const sz of [-1, 1]) { const e = mesh(CY(0.9, 0.9, 3.2, 16), M(0xb8bcc8, 0.4, 0.4), 2.6, -1.9, sz * 6, plane); e.rotation.z = Math.PI / 2; }
    mesh(BX(3.2, 6.5, 0.35), bm, -15.8, 3.6, 0, plane); mesh(BX(2.6, 0.3, 11), wm, -15.6, 0.6, 0, plane);
    mesh(BX(0.9, 0.55, 2.6), M(0x1a2a3a, 0.15, 0.3), 16.6, 0.85, 0, plane); }
  plane.visible = false; S.add(plane);

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xf0b020, pants: 0x34405e, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const watch = new THREE.Group(); mesh(RB(0.07, 0.06, 0.03, 0.01), M(0x1a1a1a, 0.3, 0.3), 0, 0, 0, watch); const wscr = new THREE.MeshBasicMaterial({ color: 0x222222 }); mesh(new THREE.PlaneGeometry(0.055, 0.045), wscr, 0, 0, 0.016, watch);
  P.armL.add(watch); watch.position.set(0, -0.5, 0.06);
  const HE = makePerson(THREE, { shirt: 0x2a3a6a, pants: 0x2a2a3a, hair: 0x1a1a1a, skin: 0xc68a64, seed: 31, hairStyle: 'short', headScale: 1.15 }); S.add(HE.group);
  const SHE = makePerson(THREE, { shirt: 0xd8343a, pants: 0x3a2a4a, hair: 0x8a3a1a, skin: 0xf0c8a8, seed: 37, hairStyle: 'long', headScale: 1.15 }); S.add(SHE.group);
  const UN = makePerson(THREE, { shirt: 0x3aa07a, pants: 0x4a3a2a, hair: 0x9a9a9a, skin: 0x8d5a3c, seed: 61, hairStyle: 'short', headScale: 1.15 }); S.add(UN.group);
  const ringBox = new THREE.Group(); mesh(RB(0.08, 0.06, 0.08, 0.01), M(0xc8203a, 0.5), 0, 0, 0, ringBox); mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), M(0xffd24a, 0.2, 0.9), 0, 0.05, 0, ringBox); S.add(ringBox);
  const sandwich = new THREE.Group(); mesh(RB(0.14, 0.03, 0.1, 0.012), M(0xe8c080, 0.8), 0, 0, 0, sandwich); mesh(BX(0.145, 0.012, 0.105), M(0x5aaa3a, 0.7), 0, 0.02, 0, sandwich); mesh(RB(0.14, 0.03, 0.1, 0.012), M(0xe8c080, 0.8), 0, 0.04, 0, sandwich); S.add(sandwich);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  const mc = makeCatCam(THREE, 0xf0a040, 0xffe0c8);
  // pilot cam
  const pc = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(26, 1, 0.05, 20) }; pc.scene.background = new THREE.Color(0x9cc8f0);
  pc.scene.add(new THREE.HemisphereLight(0xffffff, 0xa0a0c0, 1.3)); { const d = new THREE.DirectionalLight(0xfff0d8, 2.0); d.position.set(1.5, 2, 3); pc.scene.add(d); }
  const PIL = makePerson(THREE, { shirt: 0xf4f4f4, pants: 0x1a2a4a, hair: 0x3a2a1a, skin: 0xe8b890, seed: 81, hairStyle: 'short', headScale: 1.2 }); pc.scene.add(PIL.group);
  { const capM = M(0x1a2a4a, 0.6); const cap = new THREE.Mesh(CY(0.19, 0.17, 0.1, 20), capM); cap.position.set(0, 0.32, 0); PIL.headPivot.add(cap); const vis = new THREE.Mesh(BX(0.24, 0.02, 0.1), M(0x111111, 0.3)); vis.position.set(0, 0.28, 0.16); PIL.headPivot.add(vis); const badge = new THREE.Mesh(SP(0.025), M(0xffd24a, 0.3, 0.8)); badge.position.set(0, 0.33, 0.18); PIL.headPivot.add(badge); }
  { const fr = new THREE.Mesh(BX(1.4, 0.12, 0.1), M(0x3a3a44, 0.5)); fr.position.set(0, 2.0, 0.5); pc.scene.add(fr); const fr2 = fr.clone(); fr2.position.y = 1.18; pc.scene.add(fr2); }
  pc.camera.position.set(0.15, 1.72, 1.55); pc.camera.lookAt(0, 1.66, 0);

  // ---------------- burp rings (sound shells from your mouth) ----------------
  const shellMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { op: { value: 0 }, tint: { value: new THREE.Color(0xbfe8ff) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float op; uniform vec3 tint; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(vN,vV)), 2.5); gl_FragColor = vec4(tint*(0.25+1.8*f), op*(0.05+0.95*f)); }' });
  const shells = Array.from({ length: 9 }, () => { const sm = shellMat(); sm.opacity = 0.1; const m = new THREE.Mesh(SP(1, 48, 24), sm); m.visible = false; m.frustumCulled = false; S.add(m); return m; });
  const arcM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const arcM2 = new THREE.MeshBasicMaterial({ color: 0x2a7ad8, transparent: true, opacity: 0.6, depthWrite: false });
  const arcG = new THREE.TorusGeometry(1, 0.045, 8, 64), arcG2 = new THREE.TorusGeometry(1, 0.075, 8, 64);
  const arcs = Array.from({ length: 28 }, () => { const g = new THREE.Group(); const a = new THREE.Mesh(arcG, arcM.clone()); const b = new THREE.Mesh(arcG2, arcM2.clone()); b.position.z = -0.01; g.add(b); g.add(a); g.visible = false; g.traverse(o => o.frustumCulled = false); S.add(g); return g; });
  const sw = makeShockwave(THREE, { seed: 7, n: 1200, size: 7, sizeR: 60, dustColor: 0xe8dcc8, color: 0xdff1ff }); S.add(sw);
  // burst puff at the mouth
  const NPF = 80; const pfG = new THREE.BufferGeometry(); pfG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPF * 3), 3));
  const puff = new THREE.Points(pfG, new THREE.PointsMaterial({ map: sTex, size: 0.09, color: 0xe8f8ff, transparent: true, opacity: 0.8, depthWrite: false })); puff.frustumCulled = false; S.add(puff);
  const PFD = Array.from({ length: NPF }, () => [R0() * 2 - 1, R0() * 2 - 1, R0() * 0.7 + 0.3, R0()]);
  // ---------------- glass shards ----------------
  const SH_PER = 40; const NSH = windows.length * SH_PER; const shG = new THREE.BufferGeometry(); shG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSH * 3), 3));
  const shards = new THREE.Points(shG, new THREE.PointsMaterial({ map: sTex, size: 0.24, color: 0xeefaff, transparent: true, opacity: 0.95, depthWrite: false })); shards.frustumCulled = false; S.add(shards);
  const SHD = Array.from({ length: NSH }, () => [R0() - 0.5, R0() - 0.5, R0(), R0() - 0.5, R0()]);

  // window break times: burp 13 breaks the windows (front from your balcony outwards at the speed of sound, slowed x6 to see it)
  const ORG = V3(-0.25, 7.45, 0.75);
  windows.forEach(w => { w.tBreak = T.B13 + 0.1 + w.p.distanceTo(ORG) * 0.012; });

  // ---------------- poses ----------------
  function standPose(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.group.position.y = 0; }
  const stZ = (tt) => smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(T.b9 - 0.15, T.b9 + 0.05, tt));

  let VT = 0;
  function update(tv0) {
    VT = tv0; let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const BUB = [];
  function updateS(tt) {
    const out = { tt, env: 0.4, exposure: 1.02, sat: 1.28, contrast: 1.06, voff: 0, bloom: 0.14, bloomThreshold: 0.95, vignette: 0.22, dof: 0, interior: false };
    BUB.length = 0;
    const n = burpN(tt); out.n = n; out.db = n ? 50 + 10 * n : 0;
    const LB = lastBurp(tt); const age = LB ? tt - LB[0] : 9; const lv = LB ? LB[1] : 0; // level of the latest burp
    const burping = LB && age < 0.5; const hit = (k) => LB && lv >= k ? Math.exp(-age * 2.5) : 0;
    // ---- you: sitting on the chair, facing the street ----
    standPose(P); P.group.position.set(-0.25, 5.27, 0.62); P.legL.rotation.set(-1.45, 0, 0.06); P.legR.rotation.set(-1.45, 0, -0.06);
    P.armL.rotation.set(-0.35, 0, 0.12); P.armR.rotation.set(-0.75, 0, -0.35);
    let f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, 0] };
    // can in the right hand (the first soda), drink before burps
    const drink = tt > T.b1 - 0.6 && tt < T.b1 + 0.6 ? 0 : 0;
    if (tt < T.B1) { const u = smooth(T.b1 - 0.4, T.b1 + 0.2, tt); P.armR.rotation.set(lerp(-0.75, -1.35, u), 0, lerp(-0.35, -0.2, u)); f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0.2, -0.3] }; }
    if (tt > T.b3 && tt < T.B6 - 0.2) { const u = smooth(T.b3, T.b3 + 0.4, tt); P.armL.rotation.set(lerp(-0.35, -1.75, u), lerp(0, 0.4, u), lerp(0.12, 0.55, u)); P.headPivot.rotation.x = 0.25 * u; P.headPivot.rotation.y = 0.2 * u;
      f = tt < T.b4 ? { brows: 'up', eyes: 1.35, mouth: 'o', look: [0.4, -0.7] } : { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0, 0] }; }
    if (tt > T.b9 - 0.3 && tt < T.B15) { const u = smooth(T.b9 - 0.3, T.b9 + 0.3, tt); P.armL.rotation.set(lerp(-0.35, -1.1, u), 0, lerp(0.12, -0.25, u)); P.armR.rotation.set(-1.1, 0, -0.15); f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, -0.6] }; P.headPivot.rotation.x = 0.25; }
    if (tt > T.ST - 0.1 && tt < T.b9 - 0.3) f = { brows: 'worried', eyes: 1.0, mouth: 'grit', look: [-0.6, 0] };
    if (tt > T.B7 + 0.5 && tt < T.B9) { P.headPivot.rotation.y = 0.35; f = { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.6, 0] }; }
    if (tt > T.B9 + 0.5 && tt < T.B13) { P.headPivot.rotation.x = -0.35; f = { brows: 'up', eyes: 1.4, mouth: 'o', look: [0, 0.8] }; }
    if (LB && age < 0.55) { // the burp: head back, mouth wide open, chest out
      const k = Math.sin(clamp(age / 0.55) * Math.PI); P.headPivot.rotation.x = -0.32 * k; P.torso.rotation.x = -0.12 * k; f = { brows: 'up', eyes: 0.6, mouth: 'open', open: Math.min(1.75, 1.2 + 0.06 * lv), look: [0, 0.4] };
      P.armL.rotation.z += 0.3 * k; P.armR.rotation.z -= 0.2 * k; }
    else if (LB && age < 1.3 && tt < T.ST - 0.1) f = { brows: lv > 8 ? 'up' : 'worried', eyes: lv > 8 ? 1.5 : 1.15, mouth: lv > 6 ? 'o' : 'smile', look: [0, 0] };
    if (tt > T.B15 + 0.55) { const k = 0.5 + 0.5 * Math.sin(Math.min(1, age / 0.55) * Math.PI); f = age < 0.55 ? f : { brows: 'up', eyes: 1.5, mouth: 'o', look: [0, 0] }; }
    setFace(P, f); life(P, tt, 0.4); P.group.updateMatrixWorld(true);
    // soda cans
    P.armR.userData.end.getWorldPosition(tv); can1.position.copy(tv).add(v.set(0, 0.07, 0.02)); can1.rotation.set(0, 0, 0);
    can2.visible = tt > T.b9 - 0.5 || tt < 0; if (tt > T.b9 - 0.3) { P.armL.userData.end.getWorldPosition(tv); can2.position.copy(tv).add(v.set(0, 0.07, 0.02)); } else can2.position.set(0.5, 6.8, 0.9);
    can2.visible = tt > T.b9 - 0.3;
    // watch screen
    wscr.color.setHex(tt > T.b3 + 0.2 && tt < T.B6 ? (Math.floor(tt * 4) % 2 ? 0xffd23f : 0xff9a1a) : 0x223040);
    // ---- the burp shells + puff ----
    shells.forEach(s => s.visible = false); let si = 0;
    P.head.getWorldPosition(tv); const mouthP = tv.clone().add(v.set(0, -0.02, 0.2)); out.mouth = mouthP;
    for (const [bt, k] of BURPS) { const a = tt - bt; if (a < 0 || a > 1.6) continue; const speed = 0.7 + 0.45 * k + (k >= 13 ? 6 : 0); const life = a / (k >= 13 ? 1.6 : 0.9); if (life >= 1) continue;
      for (let j = 0; j < 3 && si < shells.length; j++) { const aa = a - j * 0.09; if (aa <= 0) continue; const s = shells[si++]; s.visible = true; s.position.copy(mouthP); s.scale.setScalar(0.05 + aa * speed); s.material.uniforms.op.value = (1 - life) ** 1.3 * (k >= 13 ? 0.9 : 0.75); } }
    arcs.forEach(a => a.visible = false); let ai = 0;
    for (const [bt, k] of BURPS) { const a = tt - bt; const dur = k >= 13 ? 1.6 : 1.0; if (a < 0 || a > dur) continue;
      for (let j = 0; j < 4 && ai < arcs.length; j++) { const aa = a - j * 0.11; if (aa <= 0) continue; const g = arcs[ai++]; g.visible = true; const r = k >= 13 ? 0.12 + aa * 3.2 : 0.12 + aa * (0.35 + 0.22 * k);
        g.position.copy(mouthP).add(v.set(0, 0, aa * (k >= 13 ? 2.4 : 0.9 + 0.25 * k))); g.scale.setScalar(r); const op = (1 - a / dur) ** 1.2; g.children[1].material.opacity = 0.9 * op; g.children[0].material.opacity = 0.55 * op; } }
    { const a = LB ? tt - LB[0] : 9; const on = a < 0.6; puff.visible = on; if (on) { const pa = pfG.attributes.position; for (let i = 0; i < NPF; i++) { const d = PFD[i]; const r = a * (0.6 + 0.08 * lv) * d[2]; pa.setXYZ(i, mouthP.x + d[0] * r * 0.6, mouthP.y + d[1] * r * 0.4 + a * 0.2, mouthP.z + r * 1.2); } pa.needsUpdate = true; puff.material.opacity = 0.8 * (1 - a / 0.6); } }
    // big shockwave (burp 15+): ground ring + dust over the town
    { let sb = null; for (const b of BURPS) if (b[1] >= 15 && tt >= b[0]) sb = b; if (sb) { const a = tt - sb[0]; sw.position.set(-0.25, 0.1, 0.75); sw.userData.set(4 + a * 52, a / 1.7, 0.7); } else sw.visible = false; }
    // ---- consequences ----
    const big = hit(15); const glassHit = hit(13);
    leaves.forEach((l, i) => { l.rotation.z = (i - 2.5) * 0.25 + Math.sin(tt * 30 + i) * 0.25 * Math.max(hit(2), 0) + 0.5 * (tt > T.B15 ? 1 : 0) * (0.5 + 0.5 * Math.sin(tt * 9 + i)); });
    glass2.position.y = 6.795 + 0.02 * Math.abs(Math.sin(tt * 40)) * hit(2); glass2.visible = tt < T.B13;
    door.rotation.y = -1.2 - 0.25 * hit(4) * Math.sin(tt * 20);
    cars.forEach((c, i) => { const alarm = tt > T.B6 + 0.08 + i * 0.03; const bl = alarm ? (Math.floor((tt + c.ph) * 3) % 2) : 0; c.ind.forEach(l => l.material.emissiveIntensity = bl ? 6.0 : 0.12);
      c.g.position.y = 0.04 * Math.abs(Math.sin(tt * 25 + i)) * (hit(6) + 2 * big); c.g.rotation.z = 0.05 * Math.sin(tt * 20 + i) * big; });
    trees.forEach((tr, i) => { const d = Math.hypot(tr.x, tr.z); const k = tt > T.B15 + d * 0.02 ? 1 : 0; tr.crown.rotation.x = (tr.z > 1 ? 1 : -1) * (0.35 * k + 0.06 * Math.sin(tt * 6 + i) * k); });
    townBlocks.forEach((b, i) => { if (tt > T.B15) { const d = Math.hypot(b.x, b.z); const a = tt - T.B15 - d / 52; const k = a > 0 && a < 0.4 ? Math.sin(a / 0.4 * Math.PI) : 0; b.rf.position.y = b.h + 1.2 + 0.8 * k; } else b.rf.position.y = b.h + 1.2; });
    // Christmas lights: twinkle, then pop at burp 13
    lightsAll.forEach(L => { const popped = tt > T.B13 + 0.15 + (L.i % 7) * 0.02; L.m.material.emissiveIntensity = popped ? 0.0 : 1.2 + 0.6 * Math.sin(tt * 3 + L.i); L.m.material.color.setHex(popped ? 0x555555 : L.c); });
    // windows + shards
    { const pa = shG.attributes.position; let any = false;
      let bigT = -1e9; for (const b of BURPS) if (b[1] >= 15 && tt >= b[0]) bigT = b[0];
      windows.forEach((w, wi) => { const tb2 = bigT + 0.05 + w.p.distanceTo(ORG) * 0.012; const a = tt - (tt >= tb2 ? tb2 : w.tBreak); const broken = tt > w.tBreak; w.gl.visible = !broken;
        for (let j = 0; j < SH_PER; j++) { const id = wi * SH_PER + j; const d = SHD[id];
          if (!broken || a > 3.5) { pa.setXYZ(id, 0, -50, 0); continue; } any = true;
          const sp = 3 + 7 * d[2]; const vx = d[0] * 3 + w.n.x * sp, vz = d[3] * 3 + w.n.z * sp, vy = 1.5 + d[4] * 2.5;
          let x = w.p.x + d[0] * 0.8 + vx * a, z = w.p.z + d[3] * 0.1 + vz * a, y = w.p.y + d[1] * 1.2 + vy * a - 4.9 * a * a; if (y < 0.08) { y = 0.08; }
          pa.setXYZ(id, x, y, z); } });
      pa.needsUpdate = true; shards.visible = any; }
    // ---- Mittens ----
    let mm = 'neutral', cp = V3(0.78, 6.74, 0.95), cry = -0.5, csc = V3(1.05, 1.05, 1.05); MC.headPivot.rotation.set(0, 0, 0);
    if (tt < T.B2) { mm = tt < T.B1 ? 'happy' : tt < T.B1 + 0.25 ? 'shock' : 'unimpressed'; }
    else if (tt < T.B2 + 0.75) { // bolts off the railing into the flat
      const u = clamp((tt - T.B2 - 0.08) / 0.62); mm = 'shock'; cp = V3(lerp(0.78, -1.0, u), 6.74 + Math.sin(u * Math.PI) * 0.45 - u * 0.74, lerp(0.95, 0.1, u)); cry = lerp(-0.5, -2.4, Math.min(1, u * 3)); }
    else if (tt < T.B6) { cp = V3(-0.82, 6.0, 0.22); cry = -0.25; mm = tt < T.b4 ? 'scared' : 'annoyed'; MC.headPivot.rotation.set(0, 0.5, 0); }
    else if (tt < T.B13) { cp = V3(-1.75, 7.03, 1.5); cry = 0.35; mm = tt < T.B7 ? 'annoyed' : tt < T.B9 ? 'unimpressed' : 'shock'; MC.headPivot.rotation.set(tt > T.B9 ? -0.4 : 0, tt < T.B9 ? -0.6 : 0, 0); }
    else if (tt < T.b9) { cp = V3(0.78, 6.74, 0.95); cry = -0.5; mm = tt < T.ST ? 'shock' : 'stare'; MC.headPivot.rotation.set(0, 0, 0); }
    else if (tt < T.B15) { cp = V3(0.78, 6.74, 0.95); cry = -0.7; mm = 'unimpressed'; MC.headPivot.rotation.set(0, -0.5, 0); }
    else { cp = V3(0.8, 6.74, 0.95); cry = -0.4; mm = 'scared'; csc = V3(1.25, 0.78, 1.05); }
    mit.position.copy(cp); mit.rotation.set(0, cry, 0); mit.scale.copy(csc);
    out.mood = mm; setCatFace(mit, mm, 0.35); catLife(mit, tt, 1.0); mit.updateMatrixWorld(true);
    // ---- the proposal across the street (burp 7) ----
    standPose(HE); standPose(SHE); { const on = tt > T.B6 - 0.5 && tt < T.B13 + 1; HE.group.visible = SHE.group.visible = ringBox.visible = on || tt > T.B13;
      HE.group.position.set(-4.4, 6.0, 13.2); HE.group.rotation.set(0, Math.PI / 2 - 0.3, 0);
      HE.armR.rotation.set(-1.4, 0, 0); HE.armL.rotation.set(-1.4, 0, 0);
      SHE.group.position.set(-3.0, 6.0, 13.0); SHE.group.rotation.set(0, -Math.PI / 2 - 0.25, 0);
      if (tt < T.B7) { setFace(HE, { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, 0.4] }); setFace(SHE, { brows: 'up', eyes: 1.4, mouth: 'o', look: [0, -0.3] }); SHE.armL.rotation.set(-1.2, 0, 0.5); SHE.armR.rotation.set(-1.2, 0, -0.5); }
      else { const u = smooth(T.B7, T.B7 + 0.4, tt); SHE.group.rotation.y = lerp(-Math.PI / 2 - 0.25, -Math.PI + 0.4, u); SHE.armL.rotation.set(-2.5 * u, 0, 0.6); SHE.armR.rotation.set(-2.5 * u, 0, -0.6); setFace(SHE, { brows: 'angry', eyes: 1.4, mouth: 'open', open: 1.3, look: [0, 0] });
        HE.headPivot.rotation.y = -0.7 * u; setFace(HE, { brows: 'worried', eyes: 1.3, mouth: 'o', look: [0.8, 0] }); }
      if (tt > T.B13) { setFace(SHE, { brows: 'up', eyes: 1.5, mouth: 'o' }); SHE.armL.rotation.set(-2.6, 0, 0.6); SHE.armR.rotation.set(-2.6, 0, -0.6); setFace(HE, { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.4 }); }
      life(HE, tt + 1, 0.4); life(SHE, tt + 3, 0.4); HE.group.updateMatrixWorld(true); HE.armR.userData.end.getWorldPosition(tv); ringBox.position.copy(tv).add(v.set(0.04, 0.06, 0)); }
    // ---- the unbothered neighbour (balcony below, sandwich all day) ----
    standPose(UN); { UN.group.position.set(5.9, 3.0, 13.1); UN.group.rotation.set(0, Math.PI + 0.15, 0); const bite = Math.max(0, Math.sin(tt * 2.2)); UN.armR.rotation.set(-1.9 - 0.4 * bite, 0, -0.35);
      setFace(UN, { brows: 'neutral', eyes: 0.8, mouth: bite > 0.6 ? 'o' : 'flat', look: [0, 0] }); life(UN, tt + 5, 0.4); UN.group.updateMatrixWorld(true); UN.armR.userData.end.getWorldPosition(tv); sandwich.position.copy(tv).add(v.set(0, 0.05, -0.05)); }
    // ---- the plane (burp 9) ----
    { const on = tt > T.b7 - 0.8 && tt < T.B13; plane.visible = on; if (on) { const u = (tt - (T.b7 - 0.8)) / (T.B13 - T.b7 + 0.8); plane.position.set(lerp(20, -62, u), 44, 38); plane.rotation.set(0, Math.PI, 0.12 * Math.sin(tt * 3) * hit(9) + 0.05); } }
    // ---- bubbles ----
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(HE.head, 'MARRY ME?', T.B7 + 0.25, T.B7 + 1.0, 40, 0.42);
    B2(SHE.head, 'WHAT?!', T.B7 + 1.05, T.B9 - 0.1, 50, 0.45);
    [cars[1], cars[5], cars[6]].forEach((c, i) => B2(c.g, i === 1 ? 'WEE-OO!' : 'BEEP BEEP!', T.B6 + 0.3 + i * 0.25, T.B7 - 0.2, 38, 1.9));
    B2(UN.head, 'NICE ONE.', T.B13 + 1.2, T.ST - 0.05, 40, 0.42);
    // ---- light ----
    const wide = tt > T.B15 - 0.01 || (tt > T.B6 && tt < T.b9 - 0.5); const span = wide ? 26 : 5; const fc = wide ? V3(0, 3, 7) : V3(0, 6.5, 1.0);
    sun.position.copy(fc).add(v.set(-0.45, 0.7, 0.75).normalize().multiplyScalar(span * 3)); sun.target.position.copy(fc); sun.target.updateMatrixWorld();
    const sc2 = sun.shadow.camera; sc2.left = -span; sc2.right = span; sc2.top = span; sc2.bottom = -span; sc2.near = 0.1; sc2.far = span * 7; sc2.updateProjectionMatrix();
    // ---- camera ----
    const C = camAt(tt); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zs = stZ(tt); if (zs > 0) { mit.getWorldPosition(tv); tv.y += 0.42; const u = smooth(T.ST, T.b9, tt); const dd = lerp(2.9, 2.2, u), cr = mit.rotation.y; const fp = tv.clone().add(v.set(Math.sin(cr) * dd, 0.12, Math.cos(cr) * dd)); cam.position.lerp(fp, zs); cam.lookAt(C.look.clone().lerp(tv, zs)); cam.fov = lerp(C.fov, 30, zs); }
    cam.near = 0.05; cam.updateProjectionMatrix();
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.7).add(v.set(0, 0.25, 0)); faceL.intensity = 1.5;
    out.scene = S; out.camera = cam; out.zoom = zs;
    const inset = (a, b, mood, x = 0.8, y = 0.36) => { if (tt > a && tt < b) { mc.update(VT, mood); out.inset = { scene: mc.scene, camera: mc.camera, x, y, r: 0.13, show: smooth(a, a + 0.25, tt) * (1 - smooth(b - 0.25, b, tt)) }; } };
    inset(T.b5 + 0.4, T.B7 - 0.1, 'scared');
    if (tt > T.b7 + 0.6 && tt < T.B13 - 0.1) { // pilot cam
      standPose(PIL); const lk = Math.sin((tt - T.b7) * 3.2); PIL.headPivot.rotation.y = 0.75 * lk; setFace(PIL, { brows: 'up', eyes: 1.4, mouth: 'o', look: [lk, 0] }); life(PIL, tt, 0.3);
      out.inset = { scene: pc.scene, camera: pc.camera, x: 0.76, y: 0.37, r: 0.14, show: smooth(T.b7 + 0.6, T.b7 + 0.85, tt) * (1 - smooth(T.B13 - 0.35, T.B13 - 0.1, tt)) }; }
    if (tt > T.b11 + 0.2) { mc.update(VT, 'scared'); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.2, y: 0.4, r: 0.12, show: smooth(T.b11 + 0.2, T.b11 + 0.45, tt) }; }
    out.focus = zs > 0.5 ? mit : (tt > T.b5 - 0.3 && tt < T.B7) ? cars[1].g : (tt > T.B7 && tt < T.B9) ? SHE.group : (tt > T.B9 + 0.6 && tt < T.B13) ? plane : (tt > T.B13 && tt < T.ST) ? oppA : P.head;
    let sh = 0; if (LB && age < 0.5) sh = (0.006 + 0.004 * lv) * (1 - age / 0.5); out.shake = Math.min(0.09, sh) + 0.02 * pulse(tt, T.ST - 0.05, 0.1);
    out.flash = 0.18 * pulse(tt, T.B13, 0.2) + 0.25 * pulse(tt, T.B15, 0.25);
    return out;
  }
  // ---------------- camera ----------------
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const BALC = { pos: V3(0.9, 8.2, 3.9), look: V3(0.1, 7.05, 0.6), fov: 42 };
  const BALW = { pos: V3(1.7, 8.5, 5.4), look: V3(0.0, 6.9, 0.5), fov: 46 };
  const WATCH = { pos: V3(0.45, 7.85, 2.9), look: V3(-0.3, 6.55, 0.7), fov: 46 };
  const STREET = { pos: V3(1.0, 9.6, 1.3), look: V3(-1.0, 0.6, 7.0), fov: 58 };
  const OPP = { pos: V3(1.3, 8.0, 0.9), look: V3(-3.6, 6.9, 13.0), fov: 30 };
  const SKY = { pos: V3(2.2, 7.6, 2.9), look: V3(-1.0, 22, 14), fov: 62 };
  const WIN = { pos: V3(8.0, 5.0, 7.0), look: V3(-1.5, 6.2, 9.5), fov: 60 };
  const CLOSE = { pos: V3(1.0, 8.2, 3.6), look: V3(0.1, 7.0, 0.7), fov: 44 };
  const AIR = { pos: V3(-22, 22, 9), look: V3(0, 5, 2.5), fov: 58 };
  const END = { pos: V3(3.2, 9.0, 7.6), look: V3(-0.1, 6.4, 0.8), fov: 56 };
  function camAt(tt) {
    if (tt < T.b1) return END;
    if (tt < T.B2) return mixC(BALW, BALC, smooth(T.b1, T.B2, tt));
    if (tt < T.b3) return mixC(BALC, BALW, smooth(T.B2, T.B2 + 0.5, tt));
    if (tt < T.B6) return mixC(BALW, WATCH, smooth(T.b3, T.b3 + 0.5, tt));
    if (tt < T.B7) return mixC(WATCH, STREET, smooth(T.B6 - 0.05, T.B6 + 0.45, tt));
    if (tt < T.B9) return mixC(STREET, OPP, smooth(T.B7 - 0.15, T.B7 + 0.35, tt));
    if (tt < T.B13) return mixC(OPP, SKY, smooth(T.B9 - 0.1, T.B9 + 0.45, tt));
    if (tt < T.b9) return mixC(SKY, WIN, smooth(T.B13 - 0.15, T.B13 + 0.3, tt));
    if (tt < T.B15) return mixC(WIN, CLOSE, smooth(T.b9 - 0.3, T.b9 + 0.05, tt));
    if (tt < T.b11) return mixC(CLOSE, AIR, easeInOut(smooth(T.B15, T.b10 + 1.8, tt)));
    return mixC(AIR, END, easeInOut(smooth(T.b11 - 0.1, TOT - 0.6, tt)));
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const LAB = [[0, '1 SODA'], [T.B1, '60 dB = TALKING'], [T.B2, '+10 dB = TWICE AS LOUD'], [T.B4, '90 dB = LAWNMOWER'], [T.B6, 'EVERY CAR ALARM'], [T.B7, 'BURP RECORD: 112.4 dB'],
    [T.B9, '140 dB = JET ENGINE'], [T.B13, '180 dB = ROCKET LAUNCH'], [T.b9, 'SODA #2'], [T.B15, 'MAX IN AIR: 194 dB'], [T.b10 + 1.2, 'NOW IT\'S A SHOCKWAVE']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF EVERY BURP', size: 92 }, { text: 'GOT TWICE AS LOUD?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.6, y: 0.07 });
    if (s.rw > 0) drawTeaser(ctx, 1080, 1920, 'rewind', s.rw);
    const titleOn = t < 2.7;
    if (s.zoom < 0.3 && !(s.rw > 0)) {
      const y0 = titleOn ? 330 : 50; let last = -9; for (const [a] of CNT) if (tt >= a) last = a; const bump = pulse(tt, last, 0.4);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      if (s.n > 0) {
        ctx.save(); ctx.translate(540, y0 + 125); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 150px ${FONT}`; strokeT(ctx, `BURP ${s.n}`, 0, 0, '#ffd23f', 18); ctx.restore();
        ctx.font = `900 76px ${FONT}`; strokeT(ctx, `${s.db} dB`, 540, y0 + 220, s.db > 194 ? '#ff6a5a' : '#ffffff', 12); }
      let lab = null; for (const [a, l] of LAB) if (tt >= a) lab = l;
      if (lab && !titleOn) { ctx.shadowBlur = 0; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.fillStyle = 'rgba(40,110,200,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 262, w, 64, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 295); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    // the watch screen, big (burp 4)
    if (tt > T.b3 + 0.2 && tt < T.B6 - 0.1) { const k = smooth(T.b3 + 0.2, T.b3 + 0.4, tt) * (1 - smooth(T.B6 - 0.3, T.B6 - 0.1, tt)); const x = 800, y = 1010;
      ctx.save(); ctx.globalAlpha = k; ctx.translate(x, y); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
      ctx.fillStyle = '#2a2a2e'; ctx.beginPath(); ctx.roundRect(-70, -200, 140, 400, 30); ctx.fill();
      ctx.fillStyle = '#0a0a0a'; ctx.strokeStyle = '#5a5a62'; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(-150, -170, 300, 340, 64); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const blink = Math.floor(tt * 4) % 2;
      ctx.fillStyle = blink ? '#ffd23f' : '#ff9a1a'; ctx.font = `900 64px ${FONT}`; ctx.fillText('⚠ LOUD', 0, -70); ctx.fillStyle = '#ffffff'; ctx.font = `900 92px ${FONT}`; ctx.fillText('90 dB', 0, 30);
      ctx.fillStyle = '#ffb0a0'; ctx.font = `800 30px ${FONT}`; ctx.fillText('NOISE ALERT', 0, 110); ctx.restore(); }
    if (window.DBGB) console.log('BUB', tt, BUB.length, JSON.stringify(BUB.map(b=>b[1])));
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1500), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
