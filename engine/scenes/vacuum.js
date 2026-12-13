import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, softTex, makeSkyDome, RoundedBoxGeometry } from './lib.js';

// Dec 13 episode: "What if Mittens and the robot vacuum both got bigger every round?"  TYPE DUEL (Mittens vs the robot vacuum).
// Own counter: ROUND n, with a two-tile scoreboard (Mittens length/weight vs vacuum width). Rule: both double in length every round:
// Mittens 0.71 m (incl. tail) * 2^n, 4 kg * 8^n; vacuum 0.34 m * 2^n (iRobot Roomba 694: 13.4 in wide).
// ★★ opening: frame 0 = the END STATE (round 8): a skyscraper-sized Mittens riding a stadium-sized robot vacuum down the street while it
// sucks up lamp posts, trees, cars and houses; title on screen + spoken; 1.4 s hold, ◀◀ REWIND to the living room, round 0.
// Steps: slippers -> bigger than a tiger -> the rug (you fall) -> 2 tonnes, ears hit the ceiling -> the couch -> TWIST: it goes for his
// tail, Mittens rides it (boom zoom) -> out through the wall: a parked car -> whisper 'it thinks cars are crumbs' -> your house ->
// two jumbo jets (road cracks) -> the whole street -> round 8.
// Cast (new mix): THE CAR OWNER (washing his car: 'I JUST WASHED IT!') + THE UNBOTHERED NEIGHBOUR (sandwich: 'NICE CAT.').
// Trend nod: the internet's favourite clip, a cat riding a robot vacuum.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { w1: 3.75, w2: 7.5, w3: 10.2, RUG: 10.9, w4: 12.8, EARS: 14.4, w5: 16.0, w6: 17.4, TAIL: 18.0, ST: 18.15, JUMP: 18.9, BURST: 19.9, w7: 20.6, CAR: 21.5, w8: 22.75, w9: 26.4, HOUSE: 27.0, w10: 28.5, w11: 31.6, w12: 35.6 };
const TOT = 38.0; export { TOT };
const HOLD = 1.4, RW = 2.6;
const ROUNDS = [5.0, T.w2, T.w4, T.w7, T.w9, T.w10, T.w11, 36.2];
const nAt = (t) => { let n = 0; for (const r of ROUNDS) if (t >= r) n++; return n; };
// smooth "doubling" exponent with a little overshoot pop
const kAt = (t) => { let k = 0; for (const r of ROUNDS) { k += smooth(r, r + 0.4, t) + 0.12 * Math.sin(clamp((t - r) / 0.6) * Math.PI); } return k; };
const CAT0 = 0.65, VAC0 = 0.34, VH = 0.265;

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; };
  await document.fonts.ready;

  // ---------------- scene + light: golden afternoon ----------------
  const S = new THREE.Scene();
  const sky = makeSkyDome(THREE, 0x4a8ae0, 0xffd9a8, [0.6, 0.35, 0.7]); sky.scale.setScalar(3500); S.add(sky);
  S.fog = new THREE.Fog(0xffdcb0, 200, 1400);
  const cam = new THREE.PerspectiveCamera(52, W / H, 0.05, 4000);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x6a8a5a, 0.85); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd6a0, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; S.add(sun); S.add(sun.target);
  const room = new THREE.PointLight(0xffd8a8, 6, 12, 1.3); room.position.set(0, 2.2, 0.5); S.add(room);
  const faceL = new THREE.PointLight(0xffe4c8, 1.5, 5, 1.4); S.add(faceL);

  // ---------------- ground: yard, sidewalks, road (street runs along x, centre z = 15) ----------------
  const grassT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6fb84e'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? '#63ab44' : '#7cc45a'; c.fillRect(r() * w, r() * h, 3, 3); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(300, 300);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; ground.name = 'ground'; S.add(ground);
  const roadT = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#4a4c55'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f0e0'; for (let x = 0; x < w; x += 64) c.fillRect(x, h / 2 - 3, 36, 6); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(60, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1600, 8), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(200, 0.0, 15); road.receiveShadow = true; S.add(road);
  for (const z of [10, 20]) { const sw = new THREE.Mesh(BX(1600, 0.16, 2), M(0xd8d0c4, 0.9)); sw.position.set(200, 0.05, z); sw.receiveShadow = true; S.add(sw); }
  const drive = new THREE.Mesh(BX(3, 0.04, 6), M(0xc8c0b4, 0.9)); drive.position.set(0, 0.0, 6); drive.receiveShadow = true; S.add(drive);

  // ---------------- facade texture for houses ----------------
  const facadeT = (wall, accent, seed, door = true) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = wall; c.fillRect(0, 0, w, h); const r = rng(seed);
    for (const [x, y] of [[40, 30], [150, 30], [40, 150], [150, 150]]) { if (door && x === 150 && y === 150) continue; c.fillStyle = '#ffffff'; c.fillRect(x - 6, y - 6, 72, 82); c.fillStyle = r() < 0.4 ? '#ffd890' : '#8fc4ee'; c.fillRect(x, y, 60, 70); c.fillStyle = accent; c.fillRect(x - 16, y - 6, 10, 82); c.fillRect(x + 66, y - 6, 10, 82); }
    if (door) { c.fillStyle = accent; c.fillRect(160, 160, 50, 96); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(200, 210, 4, 0, 7); c.fill(); } c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 122, w, 6); });
  function makeHouse(o) { const g = new THREE.Group(); const w = o.w, d = o.d, h = o.h; const side = M(o.wall, 0.85);
    const ft = facadeT(o.wallCss, o.accent, o.seed); const fm = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.85 });
    const b = mesh(BX(w, h, d), [side, side, side, side, fm, side], 0, h / 2, 0, g);
    const rg = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.4, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const roof = mesh(rg, M(o.roof, 0.7), 0, h + d * 0.31 * 0.7, 0, g); roof.scale.set(1, 0.7, 1);
    return g; }

  // ---------------- YOUR HOUSE: x -4..4, z -4..3; living room ground floor (cut-away front until the burst) ----------------
  const home = new THREE.Group(); S.add(home);
  const RH = 2.5;
  const woodT = canvasTex(256, 256, (c, w, h) => { const r = rng(9); for (let i = 0; i < 8; i++) { c.fillStyle = ['#c08850', '#b47c46', '#c89258'][i % 3]; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(0, i * 32, w, 2); c.fillRect(r() * w, i * 32, 2, 32); } });
  woodT.wrapS = woodT.wrapT = THREE.RepeatWrapping; woodT.repeat.set(3, 3);
  const floor = mesh(BX(8, 0.1, 7), new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.6 }), 0, 0.0, -0.5, home); floor.name = 'floor';
  const wallM = M(0xf6dcb4, 0.85), wallM2 = M(0xeacb9c, 0.85);
  mesh(BX(8, RH, 0.2), wallM, 0, RH / 2, -3.9, home); mesh(BX(0.2, RH, 7), wallM2, -3.9, RH / 2, -0.5, home); mesh(BX(0.2, RH, 7), wallM2, 3.9, RH / 2, -0.5, home);
  const slab = mesh(BX(8, 0.25, 7), M(0xfbf4ea, 0.9), 0, RH + 0.125, -0.5, home);
  const upT = facadeT('#e9a86a', '#2f7a8a', 21, false); const upM = new THREE.MeshStandardMaterial({ map: upT, roughness: 0.85 }); const upS = M(0xe9a86a, 0.85);
  mesh(BX(8.2, 2.6, 7.2), [upS, upS, upS, upS, upM, upS], 0, RH + 0.25 + 1.3, -0.5, home);
  { const rg = new THREE.CylinderGeometry(4.3, 4.3, 8.6, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const roof = mesh(rg, M(0xb5473a, 0.7), 0, RH + 2.85 + 4.3 * 0.5 * 0.6, -0.5, home); roof.scale.set(1, 0.6, 1); }
  // ground-floor front wall (hidden while we look in, shown for the burst)
  const frontM = new THREE.MeshStandardMaterial({ map: facadeT('#e9a86a', '#2f7a8a', 5, true), roughness: 0.85 });
  const front = mesh(BX(8.2, RH + 0.25, 0.2), [upS, upS, upS, upS, frontM, upS], 0, (RH + 0.25) / 2, 3.0, home);
  // back-wall window with a garden view, picture, lamp, plant, TV
  mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(320, 220, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7ab8f0'); g.addColorStop(1, '#ffe0b0'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#5aa848'; c.fillRect(0, h * 0.7, w, h); c.fillStyle = '#3f8a3a'; c.beginPath(); c.arc(80, 140, 50, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); }) }), -1.4, 1.55, -3.79, home);
  mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(160, 120, (c, w, h) => { c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe9c8'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#f0a040'; c.beginPath(); c.arc(80, 66, 30, 0, 7); c.fill(); c.beginPath(); c.moveTo(56, 48); c.lineTo(60, 22); c.lineTo(74, 40); c.moveTo(104, 48); c.lineTo(100, 22); c.lineTo(86, 40); c.fill(); }) }), 1.5, 1.7, -3.79, home);
  { const lamp = new THREE.Group(); mesh(CY(0.02, 0.02, 1.5, 8), M(0x333333, 0.4, 0.5), 0, 0.75, 0, lamp); mesh(CY(0.12, 0.25, 0.3, 20), EM(0xffe0a0, 0.6), 0, 1.55, 0, lamp); lamp.position.set(3.3, 0, -3.3); home.add(lamp); }
  { const pl = new THREE.Group(); mesh(CY(0.2, 0.15, 0.4, 16), M(0xd8603a, 0.6), 0, 0.2, 0, pl); for (let i = 0; i < 5; i++) mesh(SP(0.22), M(0x3f9a4a, 0.7), Math.cos(i * 1.3) * 0.18, 0.6 + i * 0.1, Math.sin(i * 1.3) * 0.18, pl); pl.position.set(-3.4, 0, -3.3); home.add(pl); }
  // couch (eaten at w5), against the back wall on the right
  const couch = new THREE.Group(); { const cm = M(0x3f7fc8, 0.8); mesh(RB(2.1, 0.45, 0.9, 0.12), cm, 0, 0.25, 0, couch); mesh(RB(2.1, 0.55, 0.25, 0.1), cm, 0, 0.7, -0.33, couch); mesh(RB(0.25, 0.6, 0.9, 0.1), cm, -1.0, 0.45, 0, couch); mesh(RB(0.25, 0.6, 0.9, 0.1), cm, 1.0, 0.45, 0, couch);
    for (const x of [-0.45, 0.45]) mesh(RB(0.85, 0.14, 0.7, 0.06), M(0x5a96d8, 0.8), x, 0.52, 0.05, couch); mesh(RB(0.4, 0.35, 0.12, 0.06), M(0xffd23f, 0.8), -0.6, 0.75, -0.15, couch); }
  couch.position.set(1.7, 0, -3.25); home.add(couch);
  // rug (eaten at w3, with you on it)
  const rugT = canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#d8463a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd890'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#ffd890'; c.beginPath(); c.arc(w / 2, h / 2, 34, 0, 7); c.fill(); c.fillStyle = '#d8463a'; c.beginPath(); c.arc(w / 2, h / 2, 18, 0, 7); c.fill(); });
  const rug = mesh(BX(2.2, 0.03, 1.6), new THREE.MeshStandardMaterial({ map: rugT, roughness: 0.95 }), 1.3, 0.06, -0.3, home);
  // slippers (eaten in round one)
  const slippers = new THREE.Group(); for (const s of [-1, 1]) { const sl = mesh(RB(0.11, 0.07, 0.27, 0.035), M(0xff8fc0, 0.9), s * 0.08, 0.04, 0, slippers); sl.rotation.y = s * 0.2; mesh(SP(0.035), M(0xffffff, 1), s * 0.08, 0.09, 0.08, slippers); }
  slippers.position.set(0.15, 0.03, -2.2); home.add(slippers);
  // ceiling plaster debris (round three)
  const NDB = 40; const debris = new THREE.InstancedMesh(BX(0.08, 0.05, 0.08), M(0xf4ece0, 0.9), NDB); debris.frustumCulled = false; S.add(debris);
  const dR = rng(19); const DEB = Array.from({ length: NDB }, () => ({ x: (dR() - 0.5) * 1.4, z: (dR() - 0.5) * 1.0, ph: dR() * 0.6, rx: dR() * 6 }));
  // front wall chunks (the burst)
  const NCH = 36; const chunks = new THREE.InstancedMesh(RB(0.7, 0.5, 0.2, 0.04), M(0xe9a86a, 0.85), NCH); chunks.frustumCulled = false; chunks.castShadow = true; S.add(chunks);
  const cR = rng(23); const CH = Array.from({ length: NCH }, () => ({ x: (cR() - 0.5) * 5, y: 0.3 + cR() * 2.4, vx: (cR() - 0.5) * 6, vy: 2 + cR() * 4, vz: 4 + cR() * 6, r: cR() * 9 }));

  // ---------------- the street: neighbour houses, lamps, trees, parked cars ----------------
  const eatables = []; // { o, base: Vector3, s: number, eatT }
  const addEat = (o, eatT = null) => { o.updateMatrixWorld(true); eatables.push({ o, base: o.position.clone(), s: o.scale.x, rot: o.rotation.y, eatT }); return o; };
  const HC = [[0xf3d2a0, '#f3d2a0', '#c0503a', 0x8a3a3a], [0xbfe0e8, '#bfe0e8', '#3a6aa8', 0x3a4a6a], [0xf2b8b0, '#f2b8b0', '#5a8a4a', 0x6a3a2a], [0xfff0c8, '#fff0c8', '#8a4ab0', 0x4a6a8a], [0xd8e8b8, '#d8e8b8', '#c0703a', 0x9a4a3a]];
  for (let i = 0; i < 26; i++) { const near = i % 2 === 0; const k = Math.floor(i / 2); const x = (near ? -14 : -9) + k * 14 + (near ? 0 : 7); if (near && Math.abs(x) < 7) continue; const c = HC[i % 5];
    const hs = makeHouse({ w: 8 + (i % 3), d: 7, h: 5 + (i % 2) * 1.5, wall: c[0], wallCss: c[1], accent: c[2], roof: c[3], seed: i + 3 });
    hs.position.set(x, 0, near ? -0.5 : 30); if (!near) hs.rotation.y = Math.PI; S.add(hs); addEat(hs); }
  function makeTree(s) { const g = new THREE.Group(); mesh(CY(0.15, 0.22, 2.2, 10), M(0x7a5236, 0.9), 0, 1.1, 0, g); const leaf = M(0x4a9a3e, 0.8); mesh(SP(1.2), leaf, 0, 2.8, 0, g); mesh(SP(0.9), M(0x5aaa48, 0.8), 0.5, 3.4, 0.2, g); mesh(SP(0.8), leaf, -0.5, 3.3, -0.2, g); g.scale.setScalar(s); return g; }
  function makeLamp() { const g = new THREE.Group(); mesh(CY(0.07, 0.1, 4.2, 10), M(0x2a3a4a, 0.5, 0.5), 0, 2.1, 0, g); mesh(BX(0.8, 0.08, 0.1), M(0x2a3a4a, 0.5, 0.5), 0.35, 4.15, 0, g); mesh(SP(0.16), EM(0xfff0c0, 0.8), 0.7, 4.0, 0, g); return g; }
  const CARC = [0xd8342c, 0x2d6fd6, 0xf2f2f2, 0x1d1f22, 0xf0c03a, 0x3c9a5a, 0xff8a3a];
  function makeCar(c) { const g = new THREE.Group(); const m = M(c, 0.3, 0.2); mesh(RB(4.3, 0.75, 1.8, 0.25), m, 0, 0.65, 0, g); mesh(RB(2.3, 0.65, 1.6, 0.25), m, -0.2, 1.3, 0, g);
    const gl = M(0x9cc8f0, 0.1, 0.3); mesh(BX(2.0, 0.45, 1.62), gl, -0.2, 1.32, 0, g); for (const x of [-1.35, 1.35]) for (const z of [-0.85, 0.85]) { const w = mesh(CY(0.36, 0.36, 0.26, 16), M(0x1a1a1a, 0.6), x, 0.36, z, g); w.rotation.x = Math.PI / 2; }
    mesh(BX(0.06, 0.16, 0.3), EM(0xfff2c4, 0.8), 2.15, 0.75, 0.55, g); mesh(BX(0.06, 0.16, 0.3), EM(0xfff2c4, 0.8), 2.15, 0.75, -0.55, g); return g; }
  for (let i = 0; i < 22; i++) { const x = -40 + i * 11; for (const z of [10.0, 20.0]) { if (Math.abs(x) < 6 && z === 10) continue; const o = (i + (z > 15 ? 1 : 0)) % 2 ? makeLamp() : makeTree(0.9 + (i % 3) * 0.15); o.position.set(x + (z > 15 ? 5 : 0), 0, z); S.add(o); addEat(o); } }
  // parked cars: the neighbour's car (round 4), the crumb car (whisper), then a row of cars down the street
  const ncar = makeCar(0xd8342c); ncar.position.set(8, 0, 12.2); S.add(ncar); addEat(ncar, T.CAR);
  const car2 = makeCar(0x2d6fd6); car2.position.set(-7.5, 0, 12.2); S.add(car2); addEat(car2, 24.3);
  for (let i = 0; i < 16; i++) { const c = makeCar(CARC[i % CARC.length]); const z = i % 2 ? 17.8 : 12.2; c.position.set(16 + i * 9.5, 0, z); c.rotation.y = i % 2 ? Math.PI : 0; S.add(c); addEat(c); }
  // a bus stop + bins for scale down the street
  for (let i = 0; i < 6; i++) { const b = new THREE.Group(); mesh(RB(0.6, 1.0, 0.6, 0.08), M([0x3a8a4a, 0x3a5aa8, 0x8a8a8a][i % 3], 0.6), 0, 0.5, 0, b); b.position.set(22 + i * 23, 0, 9.4); S.add(b); addEat(b); }
  // road cracks (round six)
  const crackT = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(25,20,18,0.95)'; const r = rng(77); for (let k = 0; k < 9; k++) { let x = w / 2, y = h / 2, a = k * 0.7 + r(); c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 9; s++) { x += Math.cos(a) * 15; y += Math.sin(a) * 15; a += (r() - 0.5) * 0.9; c.lineTo(x, y); c.lineWidth = Math.max(1, 7 - s); } c.stroke(); } });
  const cracks = []; for (let i = 0; i < 5; i++) { const cm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crackT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); cm.rotation.x = -Math.PI / 2; cm.position.set(-6 + i * 5, 0.03, 13 + (i % 2) * 4); cm.rotation.z = i; S.add(cm); cracks.push(cm); }

  // ---------------- the robot vacuum (unit diameter 1, height 0.265; front = +z) ----------------
  const vac = new THREE.Group(); S.add(vac);
  { mesh(CY(0.5, 0.49, 0.2, 48), M(0x2a2d33, 0.4, 0.3), 0, 0.12, 0, vac); mesh(CY(0.47, 0.47, 0.03, 48), M(0x6a7280, 0.25, 0.7), 0, 0.235, 0, vac);
    mesh(CY(0.36, 0.36, 0.035, 48), M(0x1c1e22, 0.2, 0.4), 0, 0.24, 0, vac);
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.505, 0.13, 48, 1, true, -Math.PI / 2 - 0.1, Math.PI + 0.2), M(0x111316, 0.5)); bump.position.y = 0.1; bump.rotation.y = Math.PI / 2; vac.add(bump);
    mesh(CY(0.07, 0.07, 0.04, 24), M(0xf2f2f2, 0.3), 0, 0.27, 0.05, vac);
    const led = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 32), EM(0x3aff8a, 2.0)); led.rotation.x = Math.PI / 2; led.position.set(0, 0.262, 0.05); vac.add(led);
    mesh(RB(0.16, 0.04, 0.06, 0.015), M(0x111111, 0.2), 0, 0.25, 0.4, vac); }
  const brush = new THREE.Group(); brush.position.set(0.32, 0.03, 0.32); vac.add(brush); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(BX(0.22, 0.01, 0.015), M(0x222222, 0.6)); b.position.x = 0.11; const p = new THREE.Group(); p.rotation.y = i * 2.09; p.add(b); brush.add(p); }
  // suction dust swirl under the front
  const sTex = softTex(THREE, 64);
  const NSW = 60; const swG = new THREE.BufferGeometry(); swG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSW * 3), 3));
  const swirl = new THREE.Points(swG, new THREE.PointsMaterial({ map: sTex, size: 1, color: 0xe8dcc8, transparent: true, opacity: 0.5, depthWrite: false })); swirl.frustumCulled = false; S.add(swirl);
  const swR = rng(61); const SW = Array.from({ length: NSW }, () => ({ a: swR() * 6.28, ph: swR(), r: 0.6 + swR() * 0.6 }));

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const phone = mesh(RB(0.08, 0.15, 0.012, 0.01), M(0x1a1a1a, 0.3, 0.3), 0, 0, 0); S.add(phone);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  const CO = makePerson(THREE, { shirt: 0x3aa0a8, pants: 0x3a3a48, hair: 0xb8b8b8, skin: 0xd8a47e, seed: 41, hairStyle: 'bald' }); CO.group.position.set(9.5, 0, 9.9); CO.group.rotation.y = -1.9; S.add(CO.group);
  const sponge = mesh(RB(0.18, 0.1, 0.12, 0.03), M(0xffd23f, 0.9)); S.add(sponge);
  const UN = makePerson(THREE, { shirt: 0x8e5bb5, pants: 0x2b2f3a, hair: 0x1a1a1a, skin: 0x8d5a3b, seed: 73, hairStyle: 'short' }); UN.group.position.set(-13, 0, 20.4); UN.group.rotation.y = 2.6; S.add(UN.group);
  const sand = new THREE.Group(); mesh(BX(0.2, 0.04, 0.12), M(0xf0d8a0, 0.8), 0, 0, 0, sand); mesh(BX(0.21, 0.02, 0.13), M(0x6ab84a, 0.8), 0, 0.03, 0, sand); mesh(BX(0.2, 0.04, 0.12), M(0xf0d8a0, 0.8), 0, 0.06, 0, sand); S.add(sand);
  const mc = makeCatCam(THREE, 0xf0a040, 0xcfe8ff);
  function stand(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }

  // ---------------- the vacuum's path (pure function of time) ----------------
  const V2 = (x, z) => new THREE.Vector2(x, z);
  const PATH = [[0, V2(1.6, -1.6)], [3.6, V2(1.0, -1.9)], [5.9, V2(0.15, -1.75)], [6.8, V2(0.15, -1.55)], [9.6, V2(1.2, -2.0)], [10.6, V2(2.7, -1.6)], [12.2, V2(2.6, -1.4)], [15.9, V2(2.0, -1.4)], [16.6, V2(1.7, -2.3)], [17.3, V2(1.0, -2.2)], [18.0, V2(-1.2, -2.25)], [19.7, V2(-1.2, -2.25)], [20.4, V2(-0.6, 5.0)], [21.0, V2(1.5, 7.5)], [21.8, V2(7.0, 11.2)], [22.6, V2(4.0, 12.6)], [24.0, V2(-4.0, 12.6)], [25.0, V2(-6.5, 12.4)], [26.3, V2(-5.5, 10.0)], [27.4, V2(-0.5, 1.0)], [28.4, V2(0.0, 2.0)], [29.4, V2(2.0, 14.0)], [31.5, V2(10.0, 15.0)], [36.2, V2(48.0, 15.0)], [38.2, V2(70.0, 15.0)]];
  const vacXZ = (t) => { if (t <= PATH[0][0]) return PATH[0][1].clone(); for (let i = 1; i < PATH.length; i++) if (t < PATH[i][0]) { const [a, A] = PATH[i - 1], [b, B] = PATH[i]; return A.clone().lerp(B, easeInOut((t - a) / (b - a))); } return PATH[PATH.length - 1][1].clone(); };
  const vacHead = (t) => { const a = vacXZ(t - 0.15), b = vacXZ(t + 0.15); const d = b.sub(a); return d.length() > 0.01 ? Math.atan2(d.x, d.y) : null; };
  const vacSize = (t) => VAC0 * Math.pow(2, kAt(t)), catSize = (t) => CAT0 * Math.pow(2, kAt(t));
  // street items: eaten when the vacuum covers them (rounds 7-8)
  for (const e of eatables) if (e.eatT === null) { e.eatT = 1e9; for (let t = T.w10; t < TOT + 0.5; t += 0.05) { const p = vacXZ(t); if (Math.hypot(p.x - e.base.x, p.y - e.base.z) < vacSize(t) * 0.5 + 1.0) { e.eatT = t; break; } } }

  const zoomM = (t) => smooth(T.ST - 0.05, T.ST + 0.08, t) * (1 - smooth(T.JUMP - 0.15, T.JUMP + 0.05, t));

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const BUB = [];
  let lastHead = 0;
  function updateS(tt) {
    const inside = tt < T.BURST;
    const out = { tt, env: 0.35, exposure: 1.0, sat: 1.3, contrast: 1.06, voff: 0, bloom: 0.12, bloomThreshold: 0.97, vignette: 0.28, dof: 0, interior: false };
    BUB.length = 0;
    const n = nAt(tt); out.n = n;
    const vs = vacSize(tt), cs = catSize(tt);
    // ---- vacuum ----
    const vp = vacXZ(tt); const hd = vacHead(tt); if (hd !== null) lastHead = hd; else { let tb = tt; while (tb > 0 && vacHead(tb) === null) tb -= 0.2; lastHead = vacHead(tb) ?? 0; }
    vac.position.set(vp.x, 0, vp.y); vac.rotation.y = lastHead; vac.scale.setScalar(vs);
    brush.rotation.y = tt * 22;
    // ---- eating ----
    for (const e of eatables) { const u = clamp((tt - e.eatT) / 0.6); if (u <= 0) { e.o.visible = true; e.o.position.copy(e.base); e.o.scale.setScalar(e.s); e.o.rotation.y = e.rot; continue; }
      if (u >= 1) { e.o.visible = false; continue; } e.o.visible = true; const k = u * u; const vq = vacXZ(e.eatT + 0.6);
      e.o.position.set(lerp(e.base.x, vq.x, k), lerp(0, vs * 0.1, k) + Math.sin(u * Math.PI) * 0.3 * vs * 0.3, lerp(e.base.z, vq.y, k)); e.o.scale.setScalar(e.s * (1 - k * 0.95)); e.o.rotation.y = e.rot + u * 5; }
    // the house: eaten in round 5
    { const u = clamp((tt - T.HOUSE) / 0.9); if (u <= 0) { home.visible = true; home.position.set(0, 0, 0); home.scale.setScalar(1); home.rotation.y = 0; } else if (u >= 1) home.visible = false; else { const k = u * u; const vq = vacXZ(T.HOUSE + 0.9); home.position.set(lerp(0, vq.x, k), 0, lerp(0, vq.y, k)); home.scale.setScalar(1 - 0.95 * k); home.rotation.y = u * 3; } }
    front.visible = !inside || tt > 99;
    // slippers (round one), rug (round two), couch (round three): eaten when the vacuum gets there
    const eatLocal = (o, at, dur, base, sbase = 1) => { const u = clamp((tt - at) / dur); o.visible = u < 1; if (u <= 0) { o.position.copy(base); o.scale.setScalar(sbase); o.rotation.y = 0; return; } const k = u * u; o.position.set(lerp(base.x, vp.x, k), base.y + Math.sin(u * Math.PI) * 0.15, lerp(base.z, vp.y, k)); o.scale.setScalar(sbase * (1 - 0.95 * k)); o.rotation.y = u * 6; };
    eatLocal(slippers, 6.35, 0.5, new THREE.Vector3(0.15, 0.03, -2.2));
    eatLocal(couch, 16.35, 0.7, new THREE.Vector3(1.7, 0, -3.25));
    { // rug: slides toward the vacuum, then disappears into it
      const sl = smooth(T.RUG, T.RUG + 0.5, tt); const u = clamp((tt - (T.RUG + 0.45)) / 0.5); rug.visible = u < 1;
      rug.position.set(1.3 + 1.2 * sl + 0.6 * u, 0.06, -0.3 - 0.8 * u); rug.scale.set(1 - 0.9 * u, 1, 1 - 0.9 * u); }
    // ---- you ----
    stand(P); let px = 1.35, pz = -0.15, pry = -0.5, fall = 0; let f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [-0.5, 0] };
    P.group.visible = true;
    if (tt < 5.0) f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [-0.6, -0.2] };
    else if (tt < T.w2) f = { brows: 'up', eyes: 1.45, mouth: 'o', look: [-0.6, -0.4] };
    else if (tt < T.RUG) { f = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.2, look: [-0.8, 0] }; pry = -0.9; }
    if (tt >= T.RUG && inside) { const sl = smooth(T.RUG, T.RUG + 0.5, tt); px = 1.35 + 1.2 * sl * 0.6; fall = smooth(T.RUG + 0.05, T.RUG + 0.45, tt); f = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.4, look: [0, 0.5] };
      if (tt > T.w4) f = { brows: 'worried', eyes: 1.3, mouth: 'o', look: [-0.6, 0.5] }; }
    if (inside) { P.group.position.set(px, 0.0 + fall * 0.22, pz + fall * 1.0); P.group.rotation.set(-fall * 1.45, pry, 0); if (fall > 0) { P.armL.rotation.set(-2.6 * fall, 0, -0.5); P.armR.rotation.set(-2.6 * fall, 0, 0.5); P.legL.rotation.x = -0.6 * fall; } }
    else { // outside: front yard, then across the street
      let hx = -2.5, hz = 8.0, hr = 0.2; if (tt > T.w9 - 0.2) { hx = -5; hz = 21.0; hr = 3.0; } if (tt > T.w10) { hx = -30; hz = 21; }
      P.group.position.set(hx, 0, hz); P.group.rotation.set(0, hr, 0); f = tt < T.w9 ? { brows: 'up', eyes: 1.45, mouth: 'o', look: [0.4, 0.4] } : { brows: 'worried', eyes: 1.4, mouth: 'open', open: 1.3, look: [0, 0.5] };
      P.armR.rotation.set(-1.4, 0, 0.3); }
    setFace(P, f); life(P, tt, 0.5); P.group.updateMatrixWorld(true);
    P.armR.userData.end.getWorldPosition(tv); phone.position.copy(tv).add(v.set(0, 0.08, 0.03)); phone.visible = !inside; P.group.getWorldQuaternion(q); phone.quaternion.copy(q);
    // ---- Mittens ----
    let mm = 'neutral'; MC.headPivot.rotation.set(0, 0, 0); let cpos = new THREE.Vector3(-1.5, 0, -1.0), cry = 0.55, crouch = 1, onVac = false;
    if (tt < T.JUMP) {
      mm = tt < 5.0 ? 'sleepy' : tt < 6.35 ? 'shock' : tt < T.w2 ? 'smug' : tt < T.w3 ? 'happy' : tt < T.RUG ? 'unimpressed' : tt < T.w4 ? 'smug' : tt < T.EARS ? 'shock' : tt < T.w5 ? 'annoyed' : tt < T.w6 ? 'unimpressed' : tt < T.TAIL ? 'annoyed' : 'scared';
      if (tt > T.w4 - 0.2) { crouch = lerp(1, 0.72, smooth(T.w4 + 0.2, T.EARS, tt)); }
      if (tt > T.w4 + 0.5 && tt < T.EARS + 0.4) MC.headPivot.rotation.set(-0.5, 0, 0);
      if (tt > T.w5 - 0.2 && tt < T.w6) MC.headPivot.rotation.set(0.15, 0.6, 0);
      if (tt > T.TAIL && tt < T.JUMP) { cpos.x += 0.25 * Math.sin((tt - T.TAIL) * 40) * (1 - smooth(T.TAIL, T.TAIL + 0.3, tt)); MC.headPivot.rotation.set(0, -0.5, 0); }
    } else {
      // jump onto the vacuum and ride it
      const u = smooth(T.JUMP, T.JUMP + 0.45, tt); const top = VH * vs; cpos = new THREE.Vector3(lerp(-1.5, vp.x, u), lerp(0, top, u) + Math.sin(u * Math.PI) * 0.9 * cs, lerp(-1.0, vp.y, u)); onVac = u > 0.99;
      cry = lerp(0.55, 0.45, u); crouch = inside ? 0.72 : 1;
      mm = tt < T.BURST ? 'shock' : tt < T.w7 ? 'happy' : tt < T.CAR + 0.8 ? 'smug' : tt < T.w9 ? 'unimpressed' : tt < T.w10 ? 'smug' : tt < T.w11 ? 'happy' : tt < T.w12 ? 'smug' : 'unimpressed';
      if (!inside) cry = 0.85 + 0.15 * Math.sin(tt * 0.6);
      if (tt > T.w8 && tt < T.w9) { MC.headPivot.rotation.set(0, -0.35, 0); }
    }
    mit.position.copy(cpos); mit.rotation.set(0, cry, 0); mit.scale.set(cs, cs * crouch, cs);
    out.mood = mm; setCatFace(mit, mm, 0.35); catLife(mit, tt, tt > T.w8 && tt < T.w9 ? 0.2 : 1.0); mit.updateMatrixWorld(true);
    // ceiling debris (round three)
    { let k = 0; for (const d of DEB) { const u = tt - (T.EARS - 0.1 + d.ph); const on = u > 0 && u < 1.2 && inside; MC.head.getWorldPosition(tv); m4.compose(v.set(tv.x + d.x, RH - 0.1 - 4.9 * u * u * 0.6, tv.z + d.z), q.setFromAxisAngle(tv2.set(1, 0, 0), d.rx + u * 4), sc.setScalar(on && RH - 4.9 * u * u * 0.6 > 0 ? 1.4 : 0.0001)); debris.setMatrixAt(k++, m4); } debris.instanceMatrix.needsUpdate = true; }
    // front wall burst
    { let k = 0; for (const c of CH) { const u = tt - T.BURST; const on = u > 0 && u < 2.5; let y = c.y + c.vy * u - 4.9 * u * u; if (y < 0.15) y = 0.15; m4.compose(v.set(c.x + c.vx * u * 0.6, y, 3.0 + c.vz * Math.min(u, 0.9) * 0.9), q.setFromAxisAngle(tv2.set(0.6, 0.8, 0).normalize(), c.r + (y > 0.15 ? u * 6 : 0)), sc.setScalar(on ? 1 : 0.0001)); chunks.setMatrixAt(k++, m4); } chunks.instanceMatrix.needsUpdate = true; }
    // suction swirl at the front of the vacuum while it eats
    { const eating = (tt > 6.0 && tt < 7.0) || (tt > T.RUG && tt < 12.0) || (tt > 16.2 && tt < 17.2) || (tt > T.CAR - 0.2 && tt < 22.4) || (tt > 24.0 && tt < 25.2) || (tt > T.HOUSE - 0.2 && tt < 28.2) || tt > T.w11; const a = swG.attributes.position;
      for (let i = 0; i < NSW; i++) { const d = SW[i]; const u = (tt * 1.4 + d.ph) % 1; const r = vs * d.r * (1 - u); const ang = d.a + u * 6 + lastHead; a.setXYZ(i, vp.x + Math.sin(lastHead) * vs * 0.4 + Math.cos(ang) * r, 0.1 * vs + u * 0.05 * vs, vp.y + Math.cos(lastHead) * vs * 0.4 + Math.sin(ang) * r); if (!eating) a.setXYZ(i, 0, -999, 0); }
      a.needsUpdate = true; swirl.material.size = 0.3 * vs; swirl.material.opacity = 0.55; }
    // road cracks
    cracks.forEach((c, i) => { const at = T.w10 + 0.6 + i * 0.4; const u = smooth(at, at + 0.3, tt); c.visible = u > 0 && tt < T.w11 + 1.5; c.scale.setScalar(6 + 10 * u); });
    // ---- car owner + unbothered neighbour ----
    stand(CO); const coOn = !inside && tt < T.w10; CO.group.visible = coOn; CO.armR.rotation.set(-1.2 + 0.3 * Math.sin(tt * 8) * (tt < T.CAR ? 1 : 0), 0, 0.3);
    let cf = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0.3, 0] }; if (tt > T.CAR) { cf = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.4, look: [-0.4, 0.3] }; CO.armL.rotation.set(-2.6, 0, -0.4); CO.armR.rotation.set(-2.6, 0, 0.4); }
    setFace(CO, cf); life(CO, tt + 3, 0.6); CO.group.updateMatrixWorld(true); CO.armR.userData.end.getWorldPosition(tv); sponge.position.copy(tv); sponge.visible = coOn;
    stand(UN); const unOn = tt > T.w9 - 0.3; UN.group.visible = unOn; UN.armR.rotation.set(-1.9 + 0.2 * Math.sin(tt * 3), 0, 0.25); UN.group.position.set(tt > T.w10 ? -36 : -13, 0, 20.4);
    setFace(UN, { brows: 'neutral', eyes: 1.0, mouth: Math.sin(tt * 6) > 0 ? 'flat' : 'o', look: [0.6, 0.4] }); life(UN, tt + 7, 0.5); UN.group.updateMatrixWorld(true); UN.armR.userData.end.getWorldPosition(tv); sand.position.copy(tv).add(v.set(0, 0.05, 0.05)); sand.visible = unOn;
    // ---- bubbles ----
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(P.head, 'MY SLIPPERS!', 6.7, 7.4, 40, 0.5);
    B2(P.head, 'HEY!', T.RUG + 0.2, T.w4 - 0.1, 44, 0.5);
    B2(CO.head, 'I JUST WASHED IT!', T.CAR + 0.3, T.w8 + 1.2, 38, 0.5);
    B2(P.head, 'MY HOUSE!', T.HOUSE + 0.2, T.w10 - 0.1, 40, 0.5);
    B2(UN.head, 'NICE CAT.', T.w10 - 1.4, T.w10 - 0.1, 40, 0.5);
    // ---- light + shadow follow the action ----
    const span = inside ? 7 : Math.max(14, vs * 1.6 + cs * 1.4);
    const fc = inside ? new THREE.Vector3(0, 0, -0.5) : new THREE.Vector3(vp.x, 0, vp.y);
    sun.position.copy(fc).add(v.set(0.6, 0.55, 0.6).normalize().multiplyScalar(span * 3)); sun.target.position.copy(fc); sun.target.updateMatrixWorld();
    const sc2 = sun.shadow.camera; sc2.left = -span; sc2.right = span; sc2.top = span; sc2.bottom = -span; sc2.near = 0.1; sc2.far = span * 7; sc2.updateProjectionMatrix();
    room.intensity = inside ? 6 : 0; hemi.intensity = inside ? 0.95 : 0.85;
    // ---- camera ----
    const C = camAt(tt, vp, vs, cs); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zm = zoomM(tt); if (zm > 0) { MC.head.getWorldPosition(tv); const fp = tv.clone().add(v.set(0.35 * cs, 0.05 * cs, 1.6 * cs)); cam.position.lerp(fp, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 40, zm); }
    cam.near = inside ? 0.05 : Math.max(0.1, cs * 0.05); cam.far = 5000; cam.updateProjectionMatrix();
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.75).add(v.set(0, 0.3, 0)); faceL.intensity = inside ? 1.4 : 0;
    out.scene = S; out.camera = cam; out.zoom = zm;
    const inset = (a, b, mood) => { if (tt > a && tt < b) { mc.update(tt, mood); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.79, y: 0.36, r: 0.14, show: smooth(a, a + 0.25, tt) * (1 - smooth(b - 0.25, b, tt)) }; } };
    inset(T.RUG + 0.3, T.w4 - 0.1, 'smug'); inset(T.w8 + 0.2, T.w9 - 0.2, 'unimpressed'); inset(T.w12 - 0.2, TOT + 1, 'smug');
    out.focus = zm > 0.5 ? mit : tt < 5.8 ? mit : tt < 7.0 ? vac : tt < T.RUG - 0.2 ? vac : tt < T.w4 ? rug : tt < T.w6 ? mit : tt < T.JUMP ? vac : mit;
    out.shake = 0.04 * pulse(tt, T.EARS, 0.4) + 0.05 * pulse(tt, T.BURST, 0.5) + 0.03 * pulse(tt, T.CAR, 0.3) + 0.04 * pulse(tt, T.HOUSE + 0.3, 0.5) + 0.05 * (tt > T.w10 + 0.5 && tt < T.w11 ? Math.abs(Math.sin(tt * 3)) * 0.6 : 0) + 0.03 * pulse(tt, T.w11, 0.5);
    for (const r of ROUNDS) out.shake += 0.025 * pulse(tt, r, 0.3);
    out.flash = 0.15 * pulse(tt, T.BURST, 0.25);
    return out;
  }
  // ---------------- camera ----------------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const ROOM = { pos: V3(0.2, 1.7, 5.6), look: V3(0.0, 0.7, -1.6), fov: 52 };
  const SLIP = { pos: V3(0.2, 1.45, 2.9), look: V3(-0.65, 0.35, -1.6), fov: 54 };
  const R2C = { pos: V3(0.1, 1.8, 5.4), look: V3(0.0, 0.8, -1.5), fov: 54 };
  const RUGC = { pos: V3(1.3, 1.6, 4.4), look: V3(1.7, 0.5, -1.0), fov: 56 };
  const R3C = { pos: V3(0.0, 1.9, 7.4), look: V3(0.1, 1.55, -1.4), fov: 56 };
  const TWC = { pos: V3(-0.4, 1.6, 5.0), look: V3(-0.9, 0.9, -1.8), fov: 56 };
  function camAt(tt, vp, vs, cs) {
    if (tt < 5.0) return mixC(ROOM, R2C, 0);
    if (tt < T.w2) return mixC(ROOM, SLIP, smooth(5.0, 5.8, tt));
    if (tt < T.w3) return mixC(SLIP, R2C, smooth(T.w2, T.w2 + 0.8, tt));
    if (tt < T.w4) return mixC(R2C, RUGC, smooth(T.w3, T.w3 + 0.7, tt));
    if (tt < T.w6) { const r = mixC(RUGC, R3C, smooth(T.w4, T.w4 + 0.8, tt)); r.pos.x += 0.3 * Math.sin(tt * 0.5); return r; }
    if (tt < T.BURST) return mixC(R3C, TWC, smooth(T.w6, T.w6 + 0.6, tt));
    // outside: frame the vacuum + Mittens, pulling back as they grow
    const total = VH * vs + cs * 0.8; const tgt = V3(vp.x, total * 0.42, vp.y);
    let dist = Math.max(9, total * 1.75 + vs * 0.35);
    let side = tt < T.w9 ? 0.55 : tt < T.w11 ? 0.5 : 0.45;
    if (tt < T.w7) { return { pos: V3(5.5, 2.6, 15.5), look: V3(0.0, 1.8, 2.5), fov: 58 }; }
    const pos = V3(tgt.x + Math.sin(side) * dist, total * 0.95 + 2.5, tgt.z + Math.cos(side) * dist);
    return { pos, look: tgt, fov: 56 };
  }
  // the outdoor camera is a smoothed follow: sample it a little in time to avoid jumps at round pops
  const camRaw = camAt;
  function camSmooth(tt, vp, vs, cs) { if (tt < T.w7 + 0.01) return camRaw(tt, vp, vs, cs); let acc = null, n = 0; for (let k = -6; k <= 6; k++) { const t2 = Math.max(T.w7, tt + k * 0.12); const c = camRaw(t2, vacXZ(t2), vacSize(t2), catSize(t2)); if (!acc) acc = c; else { acc.pos.add(c.pos); acc.look.add(c.look); acc.fov += c.fov; } n++; } acc.pos.divideScalar(n); acc.look.divideScalar(n); acc.fov /= n; return acc; }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const fmtL = (m) => m < 1 ? `${Math.round(m * 100)} cm` : m < 10 ? `${m.toFixed(1)} m` : `${Math.round(m)} m`;
  const fmtKg = (kg) => kg < 1000 ? `${Math.round(kg)} kg` : `${(kg / 1000) < 10 ? (kg / 1000).toFixed(1) : Math.round(kg / 1000).toLocaleString('en-US')} t`;
  const LAB = ['A NORMAL CAT VS A NORMAL VACUUM', 'SLIPPERS: EATEN', 'BIGGER THAN A TIGER (225 kg)', '2 TONNES: HEAVIER THAN A CAR', 'IT EATS A CAR (4.5 m)', 'IT EATS YOUR HOUSE', 'MITTENS = 2 JUMBO JETS', 'WIDER THAN THE STREET', 'STILL GROWING'];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF MITTENS AND THE', size: 80 }, { text: 'ROBOT VACUUM BOTH GOT', size: 80 }, { text: 'BIGGER EVERY ROUND?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 3.45, y: 0.07 });
    if (s.rw > 0) drawTeaser(ctx, 1080, 1920, 'rewind', s.rw);
    const titleOn = t < 3.5;
    if (s.zoom < 0.3 && !(s.rw > 0)) {
      const n = s.n; const y0 = titleOn ? 470 : 60; const bump = pulse(tt, ROUNDS[n - 1] ?? -9, 0.4);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      ctx.save(); ctx.translate(540, y0 + 120); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 150px ${FONT}`; strokeT(ctx, `ROUND ${n}`, 0, 0, '#ffd23f', 18); ctx.restore();
      // scoreboard tiles
      const tiles = [['MITTENS', fmtL(0.71 * Math.pow(2, n)), fmtKg(4 * Math.pow(8, n)), '#f0a040'], ['VACUUM', fmtL(0.34 * Math.pow(2, n)), 'wide', '#9aa6b8']];
      tiles.forEach(([name, a, b, col], i) => { const x = 540 + (i ? 1 : -1) * 225, y = y0 + 170; ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(20,24,40,0.8)'; ctx.beginPath(); ctx.roundRect(x - 205, y, 410, 190, 26); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(x - 205 + 20, y + 14, 370, 8);
        ctx.font = `900 40px ${FONT}`; ctx.fillStyle = col; ctx.fillText(name, x, y + 66); ctx.font = `900 ${a.length > 6 ? 66 : 72}px ${FONT}`; strokeT(ctx, a, x, y + 138, '#ffffff', 10); ctx.font = `800 34px ${FONT}`; ctx.fillStyle = '#ffe9b0'; ctx.fillText(b, x, y + 178); });
      ctx.font = `900 50px ${FONT}`; strokeT(ctx, 'VS', 540, y0 + 280, '#ffffff', 10);
      const lab = LAB[n]; if (lab && !titleOn) { ctx.font = `900 44px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.fillStyle = 'rgba(200,60,40,0.9)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 382, w, 66, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 416); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 640, 1350), txt, tt - a, { dur: b - a, size }); }
  }
  // use the smoothed camera
  const _camAt = camAt; camAt = camSmooth; // eslint-disable-line
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
