import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawBubble, drawTeaser, makeSuburb, makeShockwave, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 7 episode: "What if a meteorite hit your street each hour, twice as big?"  TYPE RACE (plan_december 'meteor-street').
// Rule: the diameter doubles every hour: d(n) = 1 cm x 2^(n-1).
// ★★ opening: frame 0 = the END STATE (meteorite 22 coming in behind meteorite 21, a 10.5 km rock filling the sky over the valley,
// planes swerving round it; you on your street on the hilltop still holding the sponge by your car with a hole in the roof; Mittens on the roof;
// the neighbour's 'SPACE ROCKS €500' stand), title on screen + spoken, 1.3 s hold, then ◀◀ REWIND to the morning car wash.
// Steps: #1 pebble dents the hood (Mittens bats it) -> #4 orange-sized, into your bucket -> #7 64 cm through the car roof (SHOUT 'THE CAR!')
// -> #9 2.56 m, a hole in the road -> TWIST: the neighbour sells the pieces -> #12 20 m, every window shatters (Chelyabinsk) -> #14 82 m, downtown crater
// -> #17 655 m, the valley is a crater, prices go up (boom zoom on Mittens) -> #21 10.5 km, planes go around it -> #22 rolls in.
// Place: your street on top of a hill above a valley town, a morning car wash (new). Cast: THE SALESMAN (neighbour's stand) + THE FILMER (in the queue).
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 38.6; export { TOT };
const HOLD = 1.3, RW = 2.5;
const V = { w1: 3.1, w2: 4.45, w3: 6.95, w4: 10.2, w4s: 13.4, w5: 14.3, w6: 17.75, w7: 19.75, w8: 23.25, w9: 26.6, stare: 30.45, w10: 31.45, w11: 35.2, w12: 37.05 };
// impacts: [time, meteorite #]
const I = { 1: 5.35, 4: 9.0, 7: 13.2, 9: 16.3, 12: 21.5, 14: 24.95, 17: 28.3, 21: 32.0, 22: 37.6 };
const SIGNFLIP = 29.7;
const dOf = (n) => 0.01 * Math.pow(2, n - 1);
function meteorN(t) { let n = 0; for (const k of [1, 4, 7, 9, 12, 14, 17, 21, 22]) if (t >= I[k] - (k >= 12 ? 1.1 : 0.4)) n = k; return n; }
const VALLEY = -150;
// impact spots (world)
const P12 = [-140, VALLEY, -700], P14 = [-290, VALLEY, -1400], P17 = [-1100, VALLEY, -5200];

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const glowT = softTex(THREE, 128);
  await document.fonts.ready;

  // ---------------- scene, light ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(48, W / H, 0.05, 90000);
  const sky = makeSkyDome(THREE, 0x4a8ad8, 0xffcf9a, [-0.4, 0.3, -0.8]); S.add(sky);
  const zen0 = new THREE.Color(0x4a8ad8), hor0 = new THREE.Color(0xffcf9a), zen1 = new THREE.Color(0x6a5aa0), hor1 = new THREE.Color(0xffa060);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x8a7060, 1.0); S.add(hemi);
  const sunDir = new THREE.Vector3(-0.35, 0.5, 0.8).normalize();
  const sunL = new THREE.DirectionalLight(0xffd29a, 2.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 3.2, 7, 1.4); S.add(faceL);
  const flashL = new THREE.PointLight(0xffb070, 0, 0, 0); S.add(flashL);
  S.fog = new THREE.Fog(0xffcf9a, 300, 9000);
  const SW = 0.15;

  // ---------------- the hill (your street on top) + the valley floor ----------------
  const grassT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6a9a40'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 2600; i++) { c.fillStyle = r() > 0.5 ? '#80b050' : '#5a8a34'; c.globalAlpha = 0.5; c.fillRect(r() * w, r() * h, 2, 5); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(60, 60);
  const hill = new THREE.Mesh(CY(130, 270, -VALLEY, 64), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); hill.position.set(0, VALLEY / 2, 120); hill.receiveShadow = true; hill.name = 'hill'; S.add(hill);
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(120000, 120000), new THREE.MeshStandardMaterial({ color: 0x7a9a50, roughness: 1 })); valley.rotation.x = -Math.PI / 2; valley.position.y = VALLEY - 0.5; valley.name = 'valley'; S.add(valley);
  // distant hills on the horizon
  { const B = Builder(); const r = rng(9); for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2, d = 16000 + r() * 12000; const rr = 3000 + r() * 4000; B.add(SP(1, 20, 12), M(r() > 0.5 ? 0x8a9a78 : 0x7a8a72, 1), Math.cos(a) * d, VALLEY, Math.sin(a) * d, 0, 0, 0, [rr, 900 + r() * 1400, rr * 0.7]); } B.build(S, false); }
  // the valley town
  const town = makeSuburb(THREE, { seed: 71, lot: 22, nx: 34, nz0: -125, nz1: 10, ox: -300, oz: -60, skip: (x, z) => Math.hypot(x, z - 120) < 300, detail: (x, z) => Math.hypot(x + 300, z + 900) < 1300 });
  town.group.position.y = VALLEY; S.add(town.group);
  // a church + a few taller blocks downtown
  { const B = Builder(); const st = M(0xe8dcc4, 0.85), rf = M(0x5a6a7a, 0.6); const cx = -200, cz = -1100; B.add(BX(14, 40, 14), st, cx, VALLEY + 20, cz); B.add(new THREE.ConeGeometry(10, 26, 4), rf, cx, VALLEY + 53, cz, 0, Math.PI / 4);
    const r = rng(12); for (let i = 0; i < 18; i++) { const x = -330 + (r() - 0.5) * 600, z = -1450 + (r() - 0.5) * 500, h = 18 + r() * 30; B.add(BX(24 + r() * 14, h, 24 + r() * 14), M([0xe8d8c0, 0xd8c8b0, 0xc8d0d8, 0xf0e0c8][i % 4], 0.8), x, VALLEY + h / 2, z); } B.build(S); }

  // ---------------- your street (along the hill edge: runs along x; the valley opens beyond the railing at z = -5.5) ----------------
  const cobT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7d7064'; c.fillRect(0, 0, w, h); const r = rng(19); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const x = i * 32 + (j % 2) * 16 - 16, y = j * 32; const k = 140 + r() * 55; c.fillStyle = `rgb(${k},${k * 0.92},${k * 0.82})`; c.beginPath(); c.roundRect(x + 2, y + 2, 28, 28, 8); c.fill(); } });
  cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(80, 3.5);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 7), new THREE.MeshStandardMaterial({ map: cobT, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 0); road.receiveShadow = true; road.name = 'street'; S.add(road);
  const swT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8ccb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8aa94'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(100, 1);
  for (const zc of [-4.5, 4.75]) { const sw = new THREE.Mesh(BX(200, SW, zc < 0 ? 2 : 2.5), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.85 })); sw.position.set(0, SW / 2, zc); sw.receiveShadow = true; sw.name = 'sidewalk'; S.add(sw); }
  // the neighbours' houses on the far side, right of the viewpoint (fronts at z = -5.5, facing you) — window panes are instanced so they can shatter
  const panes = []; const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8];
  { const B = Builder(); const R = rng(5); const roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75)); const corn = M(0xfff4e0, 0.7), shut = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a, 0x5a8a8a].map(c => M(c, 0.7)), door = [0x6a3a2a, 0x2f5ab0, 0x3f7a5a].map(c => M(c, 0.6));
    let x = 8.5; let hi = 0; while (x < 90) { const w = 6 + R() * 4; const cx = x + w / 2; const fl = 2 + Math.floor(R() * 2); const fh = 3.0, h = fl * fh + 0.5; const fz = -5.5; const wm = M(walls[Math.floor(R() * walls.length)], 0.85);
      B.add(BX(w - 0.05, h, 9), wm, cx, h / 2, fz - 4.5); B.add(BX(w + 0.1, 0.35, 0.5), corn, cx, h - 0.1, fz + 0.1);
      B.add(BX(w, 1.6, 7.5), roofs[hi % 3], cx, h + 0.55, fz - 4.1, -0.32, 0, 0);
      const nw = Math.max(1, Math.floor(w / 2.2)); for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = x + (i + 0.5) * w / nw, wy = f * fh + 1.6; if (f === 0 && i === 0) { B.add(BX(1.1, 2.2, 0.08), door[hi % 3], wx, 1.1, fz + 0.02); continue; }
        panes.push([wx, wy, fz + 0.03]); const sm = shut[(f + i + hi) % 4]; B.add(BX(0.42, 1.4, 0.05), sm, wx - 0.66, wy, fz + 0.04); B.add(BX(0.42, 1.4, 0.05), sm, wx + 0.66, wy, fz + 0.04); B.add(BX(1.0, 0.1, 0.14), corn, wx, wy - 0.75, fz + 0.07);
        if ((f + i + hi) % 3 === 1 && f > 0) { B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.8, fz + 0.3); B.add(SP(0.16, 8, 6), M(0x4a8a3a, 0.8), wx - 0.4, wy - 0.6, fz + 0.35); B.add(SP(0.08, 8, 6), M(0xe04a6a, 0.7), wx - 0.35, wy - 0.48, fz + 0.42); } }
      x += w; hi++; }
    const G = new THREE.Group(); B.build(G); G.traverse(o => { if (o.isMesh) o.name = 'house'; }); S.add(G); }
  const paneM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.3 });
  const paneI = new THREE.InstancedMesh(BX(0.86, 1.4, 0.06), paneM, panes.length); const paneCol = new THREE.Color(0x4a6a8a), brokeCol = new THREE.Color(0x15171c);
  panes.forEach(([x, y, z], i) => { m4.compose(v.set(x, y, z), q.identity(), sc.set(1, 1, 1)); paneI.setMatrixAt(i, m4); paneI.setColorAt(i, paneCol); }); S.add(paneI);
  const paneT = panes.map(([x, y, z]) => 22.3 + clamp(x / 60) * 0.5 + (y > 4 ? 0.04 : 0));
  // the viewpoint: low wall + railing along the hill edge (left of the houses), lamps, trees
  { const B = Builder(); B.add(BX(80, 0.8, 0.45), M(0xd8ccb8, 0.9), -31.7, 0.4, -5.4); B.add(BX(80, 0.06, 0.06), M(0x2a2a30, 0.5, 0.4), -31.7, 1.25, -5.4); for (let x = -76; x <= 8.3; x += 0.6) B.add(BX(0.04, 0.45, 0.04), M(0x2a2a30, 0.5, 0.4), x, 1.0, -5.4);
    for (let x = -60; x < 80; x += 14) { B.add(CY(0.06, 0.08, 3.8, 8), M(0x2a2a30, 0.5, 0.4), x, 1.9, -3.8); B.add(SP(0.16, 10, 8), M(0xfff0c0, 0.4), x, 3.85, -3.8); }
    for (const [x, z] of [[-9, -3.9], [-23, -3.9], [19, -4.0], [30, -4.0], [-16, 5.2], [10, 5.4]]) { B.add(CY(0.1, 0.14, 2.2, 8), M(0x6a4a2e, 0.85), x, 1.1, z); B.add(SP(1.3, 14, 10), M(0x4f9a3a, 0.85), x, 2.9, z); B.add(SP(0.9, 12, 10), M(0x62aa44, 0.85), x + 0.5, 3.3, z + 0.3); }
    B.build(S); }

  // ---------------- your car (parked along the right kerb, nose toward the camera) ----------------
  const CARX = 2.45, CARZ = 0.6;
  const car = new THREE.Group(); const carBody = new THREE.MeshStandardMaterial({ color: 0xd8342c, roughness: 0.22, metalness: 0.25 });
  const carGlass = new THREE.MeshStandardMaterial({ color: 0x2a3a4a, roughness: 0.08, metalness: 0.5 });
  { const B = Builder(); const chrome = M(0xdadada, 0.25, 0.8);
    B.add(RB(1.75, 0.75, 4.0, 0.3), carBody, 0, 0.68, 0); B.add(RB(1.6, 0.7, 2.2, 0.3), carBody, 0, 1.3, -0.2);
    B.add(BX(0.4, 0.14, 0.08), M(0xfff2c4, 0.3), -0.55, 0.78, 2.0); B.add(BX(0.4, 0.14, 0.08), M(0xfff2c4, 0.3), 0.55, 0.78, 2.0); B.add(BX(1.2, 0.18, 0.06), chrome, 0, 0.55, 2.02);
    B.add(BX(0.35, 0.12, 0.08), M(0xd02a2a, 0.4), -0.6, 0.8, -2.0); B.add(BX(0.35, 0.12, 0.08), M(0xd02a2a, 0.4), 0.6, 0.8, -2.0); B.build(car); }
  const glassG = new THREE.Mesh(BX(1.62, 0.5, 2.0), carGlass); glassG.position.set(0, 1.33, -0.2); car.add(glassG);
  const wheels = []; for (const x of [-0.82, 0.82]) for (const z of [-1.3, 1.3]) { const w = new THREE.Group(); const ty = new THREE.Mesh(CY(0.34, 0.34, 0.24, 18), M(0x1a1a1a, 0.8)); ty.rotation.z = Math.PI / 2; const hb = new THREE.Mesh(CY(0.18, 0.18, 0.26, 12), M(0xdadada, 0.25, 0.8)); hb.rotation.z = Math.PI / 2; w.add(ty, hb); w.position.set(x, 0.34, z); car.add(w); wheels.push(w); }
  // dent on the hood (#1) + the hole in the roof (#7)
  const dent = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshStandardMaterial({ color: 0x6a1410, roughness: 0.4 })); dent.rotation.x = -Math.PI / 2 + 0.12; dent.position.set(-0.25, 1.065, 1.25); dent.visible = false; car.add(dent);
  const holeT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#0a0a0c'; c.beginPath(); const r = rng(3); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, rr = 40 + r() * 20; c.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } c.closePath(); c.fill(); c.strokeStyle = '#8a8a8a'; c.lineWidth = 5; c.stroke(); });
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: holeT, transparent: true, alphaTest: 0.3, roughness: 0.8 })); hole.rotation.x = -Math.PI / 2; hole.position.set(0.1, 1.66, -0.35); hole.visible = false; car.add(hole);
  car.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (!o.name) o.name = 'car'; } });
  car.position.set(CARX, 0, CARZ); S.add(car);
  // alarm lights
  const alarmM = new THREE.MeshStandardMaterial({ color: 0xffa030, emissive: 0xffa030, emissiveIntensity: 0 }); for (const s of [-0.78, 0.78]) { const l = new THREE.Mesh(BX(0.12, 0.1, 0.1), alarmM); l.position.set(s, 0.85, 2.0); car.add(l); }
  // bucket + sponge
  const bucket = new THREE.Group(); { const b = new THREE.Mesh(CY(0.16, 0.13, 0.3, 20, 1, true), M(0x2f8ad8, 0.5)); b.position.y = 0.15; b.material.side = THREE.DoubleSide; bucket.add(b); const bt = new THREE.Mesh(CY(0.13, 0.13, 0.02, 20), M(0x2f8ad8, 0.5)); bt.position.y = 0.01; bucket.add(bt);
    const wt = new THREE.Mesh(CY(0.15, 0.15, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.15, emissive: 0x204060, emissiveIntensity: 0.3 })); wt.position.y = 0.25; wt.name = 'water'; bucket.add(wt); bucket.userData.water = wt;
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(SP(0.05, 8, 6), M(0xffffff, 0.6)); f.position.set(Math.cos(i) * 0.08, 0.27, Math.sin(i) * 0.08); bucket.add(f); }
    bucket.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'bucket'; } }); }
  const BUCK = new THREE.Vector3(4.35, 0.0, 2.45); bucket.position.copy(BUCK); S.add(bucket);
  const sponge = new THREE.Mesh(RB(0.16, 0.08, 0.1, 0.03), M(0xf2d23a, 0.9)); sponge.castShadow = true; S.add(sponge);

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0x2fa0b8, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; S.add(P.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit); const MS = 0.85;
  // THE SALESMAN (neighbour) + his stand; THE FILMER + two more in the queue
  const SAL = makePerson(THREE, { shirt: 0xe8b830, pants: 0x3a3a3a, hair: 0x2a2a2a, skin: 0xd8a47e, shoe: 0x6a3a2a, seed: 11, hairStyle: 'side' }); SAL.group.rotation.order = 'YXZ'; S.add(SAL.group);
  const STAND = new THREE.Vector3(6.3, SW, -4.6);
  const stand = new THREE.Group(); { const B = Builder(); const wood = M(0xc89a62, 0.7); B.add(BX(0.8, 0.05, 1.6), M(0xf4f0e8, 0.8), 0, 0.78, 0); for (const z of [-0.7, 0.7]) for (const x of [-0.33, 0.33]) B.add(CY(0.03, 0.03, 0.78, 8), wood, x, 0.39, z);
    const r = rng(6); for (let i = 0; i < 7; i++) B.add(new THREE.IcosahedronGeometry(0.06 + r() * 0.05, 0), M(0x4a4038, 0.9), (r() - 0.5) * 0.5, 0.86, (r() - 0.5) * 1.3, r() * 3, r() * 3, 0);
    B.add(CY(0.025, 0.025, 1.4, 8), wood, -0.3, 1.2, 0.85); B.build(stand); }
  const signTex = (price) => canvasTex(320, 180, (c, w, h) => { c.fillStyle = '#fff8e8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8302a'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.font = `900 46px ${FONT}`; c.fillText('SPACE ROCKS', w / 2, 72); c.fillStyle = '#d0281e'; c.font = `900 72px ${FONT}`; c.fillText(price, w / 2, 150); });
  const sign5 = signTex('€5'), sign500 = signTex('€500');
  const signM = new THREE.MeshStandardMaterial({ map: sign5, roughness: 0.6, side: THREE.DoubleSide }); const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85), signM); sign.position.set(-0.3, 1.9, 0.85); sign.rotation.y = -Math.PI / 2 + 0.2; stand.add(sign);
  stand.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'stand'; } }); stand.position.copy(STAND); stand.rotation.y = Math.PI / 2; S.add(stand);
  const QUEUE = [[8.3, -3.9, 0x8e5bb5, 0xc04a2a, 'long'], [9.5, -4.0, 0x4caf7a, 0x2a2a2a, 'short'], [10.7, -3.95, 0xf28c38, 0xe8c070, 'curly']].map(([x, z, sh, hr, hs], i) => { const Q = makePerson(THREE, { shirt: sh, pants: 0x2b2f3a, hair: hr, skin: [0xf1c6a5, 0xb5835a, 0xe0b090][i], seed: 20 + i, hairStyle: hs }); Q.group.rotation.order = 'YXZ'; S.add(Q.group); Q.x = x; Q.z = z; return Q; });
  const filmPhone = new THREE.Mesh(RB(0.075, 0.15, 0.012, 0.012), M(0x1a1a1a, 0.3)); S.add(filmPhone);

  // ---------------- meteorites: rock + fiery trail ----------------
  const rockGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 3); const p = g.attributes.position; const r = rng(77); const n = []; for (let i = 0; i < 12; i++) n.push([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, r()]); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let d = 1; for (const [a, b, c, k] of n) { const dd = v.x * a + v.y * b + v.z * c; d += 0.07 * Math.sin(dd * 4 + k * 6); } v.multiplyScalar(d); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  const rockM = new THREE.MeshStandardMaterial({ color: 0x4a3e36, roughness: 0.95, emissive: 0xff5010, emissiveIntensity: 0, fog: false });
  const trailT = canvasTex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.15, 'rgba(255,180,80,0.9)'); g.addColorStop(0.5, 'rgba(255,90,30,0.45)'); g.addColorStop(1, 'rgba(120,60,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, w, h); });
  function mkMet() { const g = new THREE.Group(); const rk = new THREE.Mesh(rockGeo, rockM); rk.castShadow = true; rk.name = 'meteorite'; g.add(rk);
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ map: trailT, transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })); g.add(tr);
    const tr2 = tr.clone(); tr2.material = tr.material; g.add(tr2);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.add(gl);
    g.userData = { rk, tr, tr2, gl }; g.visible = false; S.add(g); return g; }
  const MET = mkMet();
  // place a meteorite of diameter d at position p moving along dir, with a trail of length L
  function showMet(p, d, dir, L, glow = 1, camPos = null) { const U = MET.userData; MET.visible = true; MET.position.copy(p); U.rk.scale.setScalar(d / 2); U.rk.rotation.set(p.x * 0.01, p.y * 0.013, 0.3);
    // trail: billboard along -dir
    for (const [k, tr] of [[0, U.tr], [1, U.tr2]]) { tr.visible = L > 0; tr.scale.set(d * (k ? 0.55 : 1.15), L * (k ? 0.6 : 1), 1); tr.position.set(0, 0, 0); const up = dir.clone().negate(); tr.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), up.clone().negate()); if (camPos) { /* roll toward camera */ const toC = camPos.clone().sub(p).normalize(); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(tr.quaternion); const proj = toC.clone().sub(up.clone().multiplyScalar(toC.dot(up))).normalize(); const ang = Math.atan2(n.clone().cross(proj).dot(up), n.dot(proj)); tr.rotateOnWorldAxis(up, ang); } tr.material.opacity = glow; }
    U.gl.scale.setScalar(d * 3.2 * glow + 0.001); U.gl.material.opacity = 0.9 * glow; rockM.emissiveIntensity = 0.9 * glow; }
  // small debris: cobbles, glass shards, splash drops (one Points system each)
  function mkParts(n, color, size, opa = 1, add = false) { const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTex(THREE), color, size, transparent: true, opacity: opa, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); p.frustumCulled = false; p.visible = false; S.add(p); const R = rng(n + 3); const seeds = Array.from({ length: n }, () => [R(), R(), R(), R()]); return { p, pos, seeds }; }
  const splash = mkParts(160, 0xe8f6ff, 0.07, 0.95);
  const cobbles = (() => { const n = 60; const im = new THREE.InstancedMesh(RB(0.22, 0.12, 0.22, 0.04), M(0x9a8a78, 0.9), n); im.castShadow = true; im.visible = false; S.add(im); const R = rng(41); return { im, n, s: Array.from({ length: n }, () => [R() * Math.PI * 2, 3 + R() * 8, 4 + R() * 9, R()]) }; })();
  const glassP = mkParts(1400, 0xdff4ff, 0.16, 1.0, true);
  const sparks = mkParts(80, 0xffc060, 0.05, 1, true);
  const dustPuff = mkParts(220, 0xb8a890, 1.6, 0.8);
  const manhole = new THREE.Mesh(CY(0.4, 0.4, 0.06, 20), M(0x3a3a3e, 0.5, 0.6)); manhole.castShadow = true; S.add(manhole);
  const HOLE9 = new THREE.Vector3(1.6, 0, -3.0);
  // road crater (#9)
  const craterT = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#1a1410'); g.addColorStop(0.55, '#3a2c22'); g.addColorStop(0.72, '#6a5a48'); g.addColorStop(0.86, '#8a7a64'); g.addColorStop(1, 'rgba(138,122,100,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const crater9 = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: craterT, transparent: true, roughness: 1, depthWrite: false })); crater9.rotation.x = -Math.PI / 2; crater9.position.set(HOLE9.x, 0.17, HOLE9.z); crater9.scale.setScalar(0.001); S.add(crater9);
  // valley craters (#12, #14, #17) — glowing at first, then dark; rims
  const vcT = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#2a1a12'); g.addColorStop(0.6, '#4a382a'); g.addColorStop(0.8, '#7a6450'); g.addColorStop(0.9, '#a08a70'); g.addColorStop(1, 'rgba(160,138,112,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  function mkCrater(p, y) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ map: vcT, transparent: true, roughness: 1, depthWrite: false, emissive: 0xff5a10, emissiveIntensity: 0 })); m.material.emissiveMap = null; m.rotation.x = -Math.PI / 2; m.position.set(p[0], y, p[2]); m.scale.setScalar(0.001); m.renderOrder = 2; m.name = 'crater'; S.add(m);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), new THREE.MeshBasicMaterial({ map: glowT, color: 0xff7a20, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(p[0], y + 0.5, p[2]); glow.renderOrder = 3; S.add(glow); return { m, glow }; }
  const C12 = mkCrater(P12, VALLEY + 0.8), C14 = mkCrater(P14, VALLEY + 25), C17 = mkCrater(P17, VALLEY + 30);
  // shockwaves in the valley
  const SW12 = makeShockwave(THREE, { seed: 3, n: 700, size: 40, sizeR: 300 }); SW12.position.set(P12[0], VALLEY, P12[2]); S.add(SW12);
  const SW14 = makeShockwave(THREE, { seed: 4, n: 900, size: 70, sizeR: 400 }); SW14.position.set(P14[0], VALLEY, P14[2]); S.add(SW14);
  const SW17 = makeShockwave(THREE, { seed: 5, n: 1100, size: 220, sizeR: 2000, dustColor: 0xc8b090 }); SW17.position.set(P17[0], VALLEY, P17[2]); S.add(SW17);
  // dust columns (mushrooms) rising from #14 and #17
  function mkColumn(p, n, seed, col) { const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTex(THREE), color: col, size: 100, transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; pts.visible = false; pts.position.set(p[0], VALLEY, p[2]); S.add(pts); const R = rng(seed); return { pts, pos, n, s: Array.from({ length: n }, () => [R(), R(), R() * Math.PI * 2, R()]) }; }
  const COL14 = mkColumn(P14, 500, 14, 0xc8b49a), COL17 = mkColumn(P17, 700, 17, 0xc0a888);
  function setColumn(Cn, age, H, Rr, sz) { Cn.pts.visible = age > 0; if (!Cn.pts.visible) return; const u = clamp(age / 2.2); for (let i = 0; i < Cn.n; i++) { const [a, b, th, c] = Cn.s[i]; const cap = a > 0.45; const y = cap ? H * u * (0.85 + 0.25 * b) : H * u * a / 0.45 * 0.85; const r = cap ? Rr * u * (0.3 + 0.9 * Math.sqrt(c)) : Rr * 0.18 * (0.5 + c) * (0.6 + 0.4 * u);
      Cn.pos[i * 3] = Math.cos(th) * r; Cn.pos[i * 3 + 1] = y; Cn.pos[i * 3 + 2] = Math.sin(th) * r; } Cn.pts.geometry.attributes.position.needsUpdate = true; Cn.pts.material.size = sz * (0.5 + u); Cn.pts.material.opacity = 0.9; }

  // ---------------- planes (cruising height) for the end ----------------
  function mkPlane() { const g = new THREE.Group(); const B = Builder(); const wh = M(0xe8ecf0, 0.4, 0.1), bl = M(0x2a5ab0, 0.4);
    B.add(CY(2.0, 2.0, 46, 16), wh, 0, 0, 0, Math.PI / 2, 0, 0); B.add(SP(2.0, 16, 10), wh, 0, 0, 23, 0, 0, 0, [1, 1, 2]); B.add(new THREE.ConeGeometry(2.0, 7, 16), wh, 0, 0.3, -26.5, -Math.PI / 2, 0, 0);
    B.add(BX(36, 0.5, 7), wh, 0, -0.6, 0); B.add(BX(0.5, 7, 5), bl, 0, 4, -24); B.add(BX(13, 0.4, 4), wh, 0, 0.6, -24); B.build(g);
    const ct = new THREE.Group(); for (const x of [-9, 9]) { const c = new THREE.Mesh(BX(1.6, 1.6, 260), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false })); c.position.set(x, -0.6, -150); ct.add(c); } g.add(ct); g.userData.ct = ct; g.scale.setScalar(5); g.visible = false; g.traverse(o => { if (o.isMesh) o.name = 'plane'; }); S.add(g); return g; }
  const planes = [mkPlane(), mkPlane()];

  // ---------------- poses ----------------
  function standPose(Q, x, z, ry = 0, y = 0) { Q.group.position.set(x, y, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  const zoomM = (t) => smooth(V.stare - 0.05, V.stare + 0.1, t) * (1 - smooth(V.w10 - 0.3, V.w10 - 0.1, t));   // boom zoom on Mittens (silent beat)
  const zoomH = (t) => smooth(V.w4s - 0.05, V.w4s + 0.08, t) * (1 - smooth(V.w4s + 0.65, V.w4s + 0.85, t));     // snap zoom on your SHOUT

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.25; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const HERO = new THREE.Vector3(3.85, 0, 1.45);
  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.22, contrast: 1.05, voff: 0, bloom: 0.3, bloomThreshold: 0.88, vignette: 0.3, dof: 0 };
    const n = meteorN(tt); out.n = n;
    // ---------- sky: golden, dusty orange after #17 ----------
    const dusk = smooth(28.6, 31.5, tt);
    sky.material.uniforms.zen.value.copy(zen0).lerp(zen1, dusk); sky.material.uniforms.hor.value.copy(hor0).lerp(hor1, dusk); S.fog.color.copy(hor0).lerp(hor1, dusk);
    S.fog.near = lerp(400, 1500, dusk); S.fog.far = lerp(9000, 30000, smooth(28, 32, tt));
    // ---------- flashes ----------
    const fl = 1.0 * pulse(tt, I[12], 0.5) + 1.3 * pulse(tt, I[14], 0.7) + 1.8 * pulse(tt, I[17], 1.0);
    flashL.intensity = 0; out.flash = 0.25 * pulse(tt, I[12], 0.35) + 0.35 * pulse(tt, I[14], 0.4) + 0.4 * pulse(tt, I[17], 0.5);
    out.exposure = 1.0 + 0.35 * fl;
    hemi.intensity = 1.0 + 0.4 * fl; sunL.intensity = 2.8 * (1 - 0.15 * dusk);
    // ---------- hero: washing the car, reacting ----------
    standPose(P, HERO.x, HERO.z, -0.62);
    const wash = (tt < I[7] + 0.1) || (tt > V.w5 - 0.4);   // keeps washing anyway
    const sp = Math.sin(tt * 7.5);
    if (wash) { P.armR.rotation.set(-1.25 + 0.12 * sp, 0, 0.25 + 0.25 * Math.sin(tt * 3.75)); P.armL.rotation.set(-0.3, 0, -0.2); P.torso.rotation.set(0.08, 0, 0); }
    // flinch on impacts, look back at the big ones
    const fli = Math.max(pulse(tt, I[1], 0.5), pulse(tt, I[4], 0.6), pulse(tt, I[7], 0.8), pulse(tt, I[9], 0.6) * 0.6, pulse(tt, 22.35, 0.8), pulse(tt, I[14] + 0.6, 0.8) * 0.6, pulse(tt, I[17] + 0.9, 1.0) * 0.6);
    P.group.position.y += 0.0; P.torso.rotation.x -= 0.25 * fli; P.armL.rotation.x -= 1.2 * fli;
    let lookBack = 0; if (tt > I[9] - 0.5 && tt < I[9] + 1.0) lookBack = 0.8; if (tt > 21.0 && tt < 23.0) lookBack = 1; if (tt > 24.5 && tt < 26.2) lookBack = 1; if (tt > 27.8 && tt < 29.4) lookBack = 1; if (tt > 31.6 && tt < 35.0) lookBack = 1.2;
    const lb = lookBack; P.headPivot.rotation.set(-0.15 * lb - (tt > 31.6 ? 0.35 : 0), Math.PI * 0.62 * Math.min(lb, 1), 0);
    let face;
    if (tt < I[1]) face = { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0.4, -0.4] };
    else if (tt < I[4]) face = { brows: 'worried', eyes: 1.2, mouth: 'o', look: [0.6, -0.5] };
    else if (tt < I[7]) face = { brows: 'worried', eyes: 1.3, mouth: tt < I[4] + 1.2 ? 'open' : 'flat', open: 1.2, look: [0.4, -0.3] };
    else if (tt < V.w5) face = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.6, look: [0.2, 0.0] };
    else if (tt < V.w6) face = { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [-0.6, 0.2] };
    else if (tt < V.w7) face = { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [-0.3, 0] };
    else if (tt < V.w11) face = { brows: 'up', eyes: 1.4, mouth: 'o', look: [0, 0.6] };
    else face = { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [-0.6, 0.1] };
    setFace(P, face); life(P, tt, 0.6);
    // soaked after the bucket splash: shirt darker
    P.mats.shirt.color.set(tt > I[4] + 0.1 ? 0x1f7a90 : 0x2fa0b8);
    P.group.updateMatrixWorld(true);
    // sponge in your right hand
    P.armR.userData.end.getWorldPosition(tv); sponge.position.copy(tv).add(v.set(0.04, -0.03, 0.05)); sponge.rotation.set(0.3, 0.5, 0.2 * sp);
    // ---------- car: dent, roof hole, bounce, alarm ----------
    dent.visible = tt > I[1]; hole.visible = tt > I[7];
    const bump = 0.12 * pulse(tt, I[7], 0.5) + 0.02 * pulse(tt, I[1], 0.2);
    car.position.y = -bump * Math.cos((tt - I[7]) * 30) * (tt > I[7] ? 1 : 0); car.rotation.z = 0.02 * Math.sin(tt * 20) * pulse(tt, I[7], 0.8);
    glassG.material = tt > I[7] ? M(0x15171c, 0.9) : carGlass;
    const alarm = tt > I[7] && tt < V.w6 ? (Math.sin(tt * 18) > 0 ? 1 : 0) : 0; alarmM.emissiveIntensity = 3 * alarm;
    // ---------- bucket: hit at #4, tips over ----------
    const bk = smooth(I[4], I[4] + 0.35, tt); bucket.rotation.set(0, 0, 0); bucket.rotation.x = -1.4 * bk; bucket.position.set(BUCK.x, 0.15 * Math.sin(bk * Math.PI) + 0.12 * bk, BUCK.z + 0.25 * bk); bucket.userData.water.visible = tt < I[4];
    // ---------- Mittens ----------
    let mp = new THREE.Vector3(), mry = 0.6, mm = 'sleepy';
    const HOOD = new THREE.Vector3(CARX - 0.15, 1.07, CARZ + 1.35), ROOF = new THREE.Vector3(CARX + 0.25, 1.66 - 0.0, CARZ + 0.35);
    if (tt < I[7] - 0.15) { mp.copy(HOOD); mry = 0.9; mm = tt < I[1] ? 'sleepy' : tt < I[1] + 0.5 ? 'shock' : tt < I[4] ? 'happy' : tt < I[4] + 1.2 ? 'shock' : 'annoyed'; }
    else if (tt < I[7] + 0.6) { const u = smooth(I[7] - 0.15, I[7] + 0.6, tt); const side = new THREE.Vector3(CARX - 0.1, 1.07, CARZ + 1.75); mp.copy(HOOD).lerp(side, u); mp.y += Math.sin(u * Math.PI) * 0.9; mm = 'scared'; mry = 0.4; }
    else if (tt < V.w5 + 0.6) { mp.set(CARX - 0.1, 1.07, CARZ + 1.75); mm = 'scared'; mry = 0.5; }
    else { const u = smooth(V.w5 + 0.6, V.w5 + 1.1, tt); const side = new THREE.Vector3(CARX - 0.1, 1.07, CARZ + 1.75); mp.copy(side).lerp(ROOF, u); mp.y += Math.sin(u * Math.PI) * 0.7; mry = lerp(0.5, 0.75, u);
      mm = tt < V.w6 ? 'annoyed' : tt < I[12] ? 'unimpressed' : tt < I[12] + 1.5 ? 'shock' : tt < I[14] + 1.5 ? 'scared' : tt < I[17] ? 'annoyed' : tt < V.w10 ? 'unimpressed' : tt < V.w11 ? 'shock' : 'smug'; }
    const zm = zoomM(tt), zh = zoomH(tt);
    mit.position.copy(mp); mit.rotation.set(0, mry, 0); mit.scale.setScalar(MS);
    setCatFace(mit, zm > 0 ? 'unimpressed' : mm, 0.3); catLife(mit, tt, zm > 0 ? 0.1 : 1.1);
    // Mittens bats the pebble (paw swipe)
    const bat = (tt > I[1] + 0.6 && tt < I[4] - 0.3) ? Math.max(0, Math.sin((tt - I[1] - 0.6) * 9)) : 0;
    MC.legs.forEach((l, i) => l.rotation.x = i === 1 ? -1.4 * bat : 0);
    MC.headPivot.rotation.set(tt > V.w7 && tt < V.w11 && zm === 0 ? -0.25 : 0, zm > 0 ? 0.0 : (tt > I[9] - 0.5 ? -0.9 * (tt > 31.5 ? 0.6 : 1) : 0.2 * Math.sin(tt * 0.8)), 0);
    mit.updateMatrixWorld(true);
    // ---------- the Salesman + queue (from the twist) ----------
    const salOn = tt > V.w6 - 0.1; SAL.group.visible = stand.visible = salOn; QUEUE.forEach(Q => Q.group.visible = salOn); filmPhone.visible = salOn;
    signM.map = tt > SIGNFLIP ? sign500 : sign5; signM.needsUpdate = true;
    standPose(SAL, STAND.x - 0.05, STAND.z - 0.75, 0.15, SW); SAL.armR.rotation.set(-1.5 + 0.3 * Math.sin(tt * 4), 0, 0.3); if (tt > SIGNFLIP && tt < SIGNFLIP + 1.0) SAL.armL.rotation.set(-2.6, 0, -0.2);
    setFace(SAL, { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.3, 0] }); life(SAL, tt, 0.8);
    QUEUE.forEach((Q, i) => { standPose(Q, Q.x, Q.z, -Math.PI / 2 + 0.25, SW); const duck = pulse(tt, 22.3 + i * 0.05, 0.9) + pulse(tt, I[14] + 0.6, 0.8) * 0.5; Q.torso.rotation.x = 0.4 * duck; Q.armL.rotation.set(-2.4 * duck, 0, -0.2); Q.armR.rotation.set(-2.4 * duck, 0, 0.2);
      if (i === 1) { Q.armR.rotation.set(-1.6, 0, 0.1); Q.headPivot.rotation.y = 0.5; } // the Filmer holds his phone up
      setFace(Q, { brows: duck > 0.2 ? 'worried' : 'neutral', eyes: duck > 0.2 ? 1.3 : 1, mouth: duck > 0.2 ? 'o' : 'flat' }); life(Q, tt + i, 0.7); Q.group.updateMatrixWorld(true); });
    QUEUE[1].armR.userData.end.getWorldPosition(tv); filmPhone.position.copy(tv).add(v.set(0, 0.1, 0.0)); filmPhone.rotation.set(0, Math.PI + 0.4, 0);
    // ---------- close meteorites (#1, #4, #7): near-vertical, slowed by the air ----------
    MET.visible = false; const camGuess = new THREE.Vector3(0, 2, 7);
    const near = [[1, new THREE.Vector3(CARX - 0.4, 1.08, CARZ + 1.3)], [4, BUCK.clone().add(v.set(0, 0.25, 0))], [7, new THREE.Vector3(CARX + 0.1, 1.66, CARZ - 0.35)]];
    for (const [k, tgt] of near) { const t0 = I[k] - 0.35; if (tt >= t0 && tt < I[k]) { const u = (tt - t0) / 0.35; const dir = new THREE.Vector3(0.12, -1, -0.08).normalize(); const p = tgt.clone().addScaledVector(dir, -(1 - u) * 14); showMet(p, dOf(k), dir, 1.2 + dOf(k) * 2, 0.35, camGuess); } }
    // pebble resting on the hood then batted off
    if (tt >= I[1] && tt < I[4] + 0.2) { const u = smooth(I[1] + 0.8, I[1] + 1.4, tt); const p = new THREE.Vector3(CARX - 0.4 - 0.5 * u, 1.08 + 0.05 * pulse(tt, I[1], 0.3) - 1.0 * smooth(I[1] + 1.2, I[1] + 1.5, tt), CARZ + 1.3 + 0.2 * u); MET.visible = true; MET.position.copy(p); MET.userData.rk.scale.setScalar(0.012); MET.userData.tr.visible = MET.userData.tr2.visible = false; MET.userData.gl.scale.setScalar(0.0001); rockM.emissiveIntensity = 0; }
    // splash from the bucket
    { const age = tt - I[4]; splash.p.visible = age > 0 && age < 1.2; if (splash.p.visible) { for (let i = 0; i < 160; i++) { const [a, b, c, d] = splash.seeds[i]; const th = a * Math.PI * 2, vh = 0.8 + b * 2.2, vu = 2 + c * 3.5; const x = BUCK.x + Math.cos(th) * vh * age - (d > 0.5 ? 0.6 * age : 0), z = BUCK.z + Math.sin(th) * vh * age, y = 0.3 + vu * age - 4.9 * age * age; splash.pos.set([x, Math.max(0.02, y), z], i * 3); } splash.p.geometry.attributes.position.needsUpdate = true; splash.p.material.opacity = 0.95 * (1 - age / 1.2); } }
    // sparks on the hood + roof
    { const ages = [tt - I[1], tt - I[7]]; const at = ages[1] > 0 && ages[1] < 0.8 ? 1 : ages[0] > 0 && ages[0] < 0.5 ? 0 : -1; sparks.p.visible = at >= 0; if (at >= 0) { const age = ages[at], o = at ? new THREE.Vector3(CARX + 0.1, 1.66, CARZ - 0.35) : new THREE.Vector3(CARX - 0.4, 1.08, CARZ + 1.3); for (let i = 0; i < 80; i++) { const [a, b, c] = sparks.seeds[i]; const th = a * 6.28; const sp2 = (at ? 3 : 1.2) * (0.5 + b); sparks.pos.set([o.x + Math.cos(th) * sp2 * age, o.y + (1 + c * 2) * age - 4.9 * age * age, o.z + Math.sin(th) * sp2 * age], i * 3); } sparks.p.geometry.attributes.position.needsUpdate = true; sparks.p.material.size = at ? 0.07 : 0.04; } }
    // ---------- #9: road hole down the street ----------
    { const t0 = I[9] - 0.55; if (tt >= t0 && tt < I[9]) { const u = (tt - t0) / 0.55; const dir = new THREE.Vector3(0.35, -0.9, 0.25).normalize(); const p = HOLE9.clone().add(v.set(0, 1.3, 0)).addScaledVector(dir, -(1 - u) * 90); showMet(p, dOf(9), dir, 30, 1, camGuess); } }
    crater9.scale.setScalar(tt > I[9] ? 2.6 * easeOut(clamp((tt - I[9]) / 0.3)) : 0.001);
    { const age = tt - I[9]; cobbles.im.visible = age > 0 && age < 2.5; if (cobbles.im.visible) { for (let i = 0; i < cobbles.n; i++) { const [th, vh, vu, r] = cobbles.s[i]; const y = Math.max(0.06, 0.2 + vu * age - 4.9 * age * age); const land = y <= 0.06 && age > 0.3; const tA = land ? (vu + Math.sqrt(vu * vu + 4 * 4.9 * 0.14)) / 9.8 : age; m4.compose(v.set(HOLE9.x + Math.cos(th) * vh * tA, y, HOLE9.z + Math.sin(th) * vh * tA), q.setFromEuler(e.set(tA * 7 * r, tA * 5, 0)), sc.set(1, 1, 1)); cobbles.im.setMatrixAt(i, m4); } cobbles.im.instanceMatrix.needsUpdate = true; } }
    { const age = tt - I[9]; const mh = age > 0 ? age : 0; const y = age > 0 ? Math.max(0.05, 0.04 + 11 * mh - 4.9 * mh * mh) : 0.035; manhole.position.set(HOLE9.x + 2.8 + (age > 0 ? 1.6 * Math.min(mh, 2.3) : 0), y, HOLE9.z + 3 + (age > 0 ? 2.2 * Math.min(mh, 2.3) : 0)); manhole.rotation.set(age > 0 && y > 0.06 ? mh * 9 : 0, 0, age > 0 && y > 0.06 ? mh * 4 : 0); }
    { const age = tt - I[9]; dustPuff.p.visible = age > 0 && age < 3; if (dustPuff.p.visible) { for (let i = 0; i < 220; i++) { const [a, b, c] = dustPuff.seeds[i]; const th = a * 6.28, r = (1 + 5 * b) * Math.min(1, age * 1.5), y = 0.4 + c * 6 * Math.min(1, age * 1.2); dustPuff.pos.set([HOLE9.x + Math.cos(th) * r, y, HOLE9.z + Math.sin(th) * r], i * 3); } dustPuff.p.geometry.attributes.position.needsUpdate = true; dustPuff.p.material.opacity = 0.75 * (1 - age / 3); dustPuff.p.material.size = 1.4 + age; } }
    // ---------- valley impacts: #12, #14, #17 ----------
    const camPos = cam.position.clone();
    for (const [k, Pp, len] of [[12, P12, 400], [14, P14, 1500], [17, P17, 9000]]) { const dur = k === 17 ? 1.3 : 1.0; const t0 = I[k] - dur; if (tt >= t0 && tt < I[k]) { const u = (tt - t0) / dur; const dir = new THREE.Vector3(0.55, -0.6, -0.35).normalize(); const p = new THREE.Vector3(...Pp).addScaledVector(dir, -(1 - u) * len * 2.2); showMet(p, dOf(k) * (k === 17 ? 1.6 : 2.5), dir, len * 0.9, 1, camPos); } }
    // craters grow; glow then cool
    const cr = (Cc, k, R) => { const age = tt - I[k]; Cc.m.scale.setScalar(age > 0 ? R * easeOut(clamp(age / 0.8)) : 0.001); Cc.glow.scale.setScalar(age > 0 ? R * 1.1 * easeOut(clamp(age / 0.5)) : 0.001); Cc.glow.material.opacity = age > 0 ? 1.0 * (0.35 + 0.65 * Math.exp(-age * 0.7)) : 0; };
    cr(C12, 12, 260); cr(C14, 14, 900); cr(C17, 17, 5000);
    SW12.userData.set(tt > I[12] ? 900 * easeOut(clamp((tt - I[12]) / 1.5)) + 1 : 0, tt > I[12] ? clamp((tt - I[12]) / 2.4) : 0, 1.2);
    SW14.userData.set(tt > I[14] ? 1250 * easeOut(clamp((tt - I[14]) / 1.8)) + 1 : 0, tt > I[14] ? clamp((tt - I[14]) / 3.0) : 0, 1.4);
    SW17.userData.set(tt > I[17] ? 4600 * easeOut(clamp((tt - I[17]) / 2.6)) + 1 : 0, tt > I[17] ? clamp((tt - I[17]) / 4.5) : 0, 1.6);
    setColumn(COL14, tt - I[14], 3200, 1600, 260); setColumn(COL17, tt - I[17], 14000, 7000, 900);
    if (tt > I[17] + 0.4) { COL14.pts.material.opacity = 0.9 * (1 - smooth(I[17] + 0.4, I[17] + 2.0, tt)); } COL17.pts.material.opacity *= 1 - 0.8 * smooth(V.w10 - 0.6, V.w10 + 0.6, tt); COL17.pts.visible = COL17.pts.visible && tt < TOT;
    // the town: roofs fly as the shock passes; gone into the big crater after #17
    { let r = 0, ox = 0, oz = 0, pw = 1; if (tt > I[17]) { ox = P17[0]; oz = P17[2]; r = 9000 * easeOut(clamp((tt - I[17]) / 2.6)); pw = 2; } else if (tt > I[14]) { ox = P14[0]; oz = P14[2]; r = 2600 * easeOut(clamp((tt - I[14]) / 1.8)); } else if (tt > I[12]) { ox = P12[0]; oz = P12[2]; r = 900 * easeOut(clamp((tt - I[12]) / 1.5)); pw = 0.5; }
      town.wave(ox, oz, r, 120, pw); }
    // ---------- windows shatter (#12 shock reaches the hill) ----------
    { let ch = false; for (let i = 0; i < panes.length; i++) { const broke = tt > paneT[i]; const was = paneI.userData.b ? paneI.userData.b[i] : false; if (broke !== was) { paneI.setColorAt(i, broke ? brokeCol : paneCol); ch = true; } (paneI.userData.b || (paneI.userData.b = []))[i] = broke; } if (ch) paneI.instanceColor.needsUpdate = true; }
    { let k = 0; const N = 1400; glassP.p.visible = tt > 22.3 && tt < 25.5; if (glassP.p.visible) { for (let i = 0; i < N; i++) { const pi = Math.floor(glassP.seeds[i][0] * panes.length); const [x, y, z, side] = panes[pi]; const age = tt - paneT[pi]; const [, b, c, d] = glassP.seeds[i];
        if (age < 0 || age > 2.2) { glassP.pos.set([0, -999, 0], i * 3); continue; } const vx = -side * (1.5 + 3 * b), vz = 2 + 4 * c, vy = 1 + 2 * d; glassP.pos.set([x + vx * age, Math.max(0.03, y + (d - 0.5) * 1.2 + vy * age - 4.9 * age * age), z + (b - 0.5) * 0.8 + vz * age], i * 3); }
      glassP.p.geometry.attributes.position.needsUpdate = true; } }
    // ---------- #21 + #22: the giant rock over the valley; planes swerve ----------
    const GIANT = new THREE.Vector3(-6000, 10500, -33000);
    if (tt > V.w10 - 0.2) { const u = clamp((tt - (V.w10 - 0.2)) / (TOT - V.w10 + 0.2)); const dir = new THREE.Vector3(0.62, -0.72, 0.12).normalize(); const p = GIANT.clone().addScaledVector(dir, -(1 - easeOut(clamp((tt - (V.w10 - 0.2)) / 1.2))) * 30000 + u * 3500);
      showMet(p, 10500, dir, 70000, 1, cam.position.clone()); MET.userData.gl.scale.setScalar(10500 * 1.25); MET.userData.gl.material.opacity = 0.22; rockM.emissiveIntensity = 0.3; MET.userData.tr2.visible = true; MET.userData.tr.material.opacity = 0.9; }
    planes.forEach((pl, i) => { const t0 = 32.3 + i * 0.9; pl.visible = tt > t0 - 0.5; if (!pl.visible) return; const k = tt - t0; const base = i ? new THREE.Vector3(-3400, 2900, -9500) : new THREE.Vector3(-900, 2100, -7400); const bank = smooth(0, 1.6, k);
      pl.position.set(base.x + (i ? 1 : -1) * 420 * k - (i ? 1 : -1) * 300 * bank * bank, base.y + 60 * bank, base.z + 380 * k * (i ? 0.4 : -0.3)); pl.rotation.set(0, (i ? -1.2 : 1.9) + (i ? 1 : -1) * 1.0 * bank, (i ? -1 : 1) * 0.9 * bank); pl.userData.ct.scale.set(1, 1, clamp(0.3 + k * 0.5, 0.3, 1.5)); });
    // ---------- camera ----------
    const C = camAt(tt);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (zh > 0) { P.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(-1.0, 0.12, 1.6)); cam.position.lerp(fpos, zh); cam.lookAt(C.look.clone().lerp(tv.clone().add(v.set(0, -0.15, 0)), zh)); cam.fov = lerp(C.fov, 40, zh); }
    if (zm > 0) { MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(Math.sin(mry) * 1.25, 0.12, Math.cos(mry) * 1.25)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 30, zm); }
    cam.near = 0.05; cam.far = 90000; cam.updateProjectionMatrix();
    sky.scale.setScalar(80000); sky.position.copy(cam.position);
    const look = C.look; const shy = 14; sunL.position.copy(HERO).addScaledVector(sunDir, 40); sunL.target.position.copy(HERO).add(v.set(0, 0, -4)); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = 1; c.far = 120; c.updateProjectionMatrix(); }
    faceL.position.copy(cam.position).lerp(P.head.getWorldPosition(tv), 0.55).add(v.set(0, 0.4, 0)); faceL.intensity = 2.6;
    out.scene = S; out.camera = cam; out.zoom = Math.max(zm, zh); out.focus = zm > 0.5 ? mit : P.group;
    out.shake = 0.05 * pulse(tt, I[1], 0.25) + 0.06 * pulse(tt, I[4], 0.35) + 0.14 * pulse(tt, I[7], 0.6) + 0.1 * pulse(tt, I[9], 0.6) + 0.12 * pulse(tt, 22.3, 0.8) + 0.16 * pulse(tt, I[14] + 0.5, 1.0) + 0.22 * pulse(tt, I[17] + 0.6, 1.4) + 0.04 * smooth(33, 38, tt);
    return out;
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  function camAt(tt) {
    const a = { pos: V3(6.0, 1.95, 6.9), look: V3(2.75, 1.2, 0.7), fov: 44 };           // car + you + Mittens on the hood
    const b = { pos: V3(6.4, 1.85, 7.5), look: V3(3.0, 1.0, 1.0), fov: 46 };            // + the bucket
    const c = { pos: V3(6.6, 2.3, 8.2), look: V3(2.6, 1.3, -0.4), fov: 48 };            // + the roof
    const d = { pos: V3(6.6, 2.6, 9.4), look: V3(3.6, 1.2, -5), fov: 50 };              // + the road behind the car, the stand
    const e = { pos: V3(6.8, 3.0, 10.4), look: V3(6.2, 2.6, -14), fov: 50 };             // houses on the right, the valley on the left (#12)
    const f = { pos: V3(6.2, 3.6, 11.2), look: V3(-3.0, 0.6, -20), fov: 50 };            // the valley (#14-#17)
    const g = { pos: V3(6.3, 2.1, 9.2), look: V3(-2.5, 4.6, -30), fov: 56 };            // end: looking up at the giant rock
    let r;
    if (tt < 6.8) r = a;
    else if (tt < 10.0) r = mix(a, b, smooth(6.8, 7.4, tt));
    else if (tt < V.w5) r = mix(b, c, smooth(10.0, 10.6, tt));
    else if (tt < V.w7 - 0.6) r = mix(c, d, smooth(V.w5, V.w5 + 0.8, tt));
    else if (tt < I[12] + 1.6) r = mix(d, e, smooth(V.w7 - 0.6, V.w7 + 0.4, tt));
    else if (tt < V.w10 - 0.4) { r = mix(e, f, smooth(I[12] + 1.6, I[12] + 2.4, tt)); r.pos.x -= 0.04 * Math.max(0, tt - 24); }
    else { r = mix(f, g, smooth(V.w10 - 0.4, V.w10 + 0.8, tt)); const k = Math.max(0, tt - V.w10); r.pos.x += 0.05 * k; r.pos.z += 0.05 * k; r.look.y += 0.08 * k; }
    return { pos: r.pos.clone(), look: r.look.clone(), fov: r.fov };
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 640) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0], clamp(p[1], minY, 1650), txt, t - a, { dur: b - a, size }); };
  const fmtD = (d) => d < 1 ? `${Math.round(d * 100)} cm` : d < 20 ? `${(Math.round(d * 10) / 10)} m` : d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1)} km`;
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function drawTopCounter(ctx, n, y0, bump) { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.font = `900 54px ${FONT}`; strokeT(ctx, `METEORITE #${n}`, 540, y0, '#ffd23f', 10);
    ctx.translate(540, y0 + 128); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 132px ${FONT}`; strokeT(ctx, fmtD(dOf(n)), 0, 0, '#ffffff', 14); ctx.restore(); }
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF A METEORITE HIT YOUR', size: 70 }, { text: 'STREET EACH HOUR,', size: 84 }, { text: 'TWICE AS BIG?', size: 96, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.55, y: 0.085 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    if (st.flash > 0) { ctx.save(); ctx.fillStyle = `rgba(255,236,200,${st.flash})`; ctx.fillRect(0, 0, W, 1920); ctx.restore(); }
    const titleOn = t < 2.6;
    if (st.n > 0 && st.zoom < 0.3 && st.rw === 0) { const bump = Math.max(...[1, 4, 7, 9, 12, 14, 17, 21, 22].map(k => pulse(tt, I[k] - (k >= 12 ? 1.1 : 0.4), 0.35))); drawTopCounter(ctx, st.n, titleOn ? 560 : 170, bump); }
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera;
    bubAt(ctx, car, camO, 'TINK.', tt, I[1] + 0.05, I[1] + 0.8, 40, 1.6, 700);
    bubAt(ctx, bucket, camO, 'SPLOSH!', tt, I[4] + 0.05, I[4] + 0.9, 44, 0.8, 700);
    bubAt(ctx, car, camO, 'WEE-OO WEE-OO', tt, V.w5 + 0.2, V.w6 - 0.2, 34, 2.1, 700);
    bubAt(ctx, SAL.head, camO, 'FRESH FROM SPACE!', tt, V.w6 + 0.3, V.w7 - 0.1, 34, 0.45, 700);
    bubAt(ctx, QUEUE[1].head, camO, 'POV: MY STREET', tt, 24.0, 25.9, 30, 0.45, 700);
    bubAt(ctx, SAL.head, camO, 'PRICES JUST WENT UP', tt, SIGNFLIP + 0.1, V.stare - 0.1, 32, 0.45, 700);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
