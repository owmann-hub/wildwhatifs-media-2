import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, softTex, makeSkyDome, RoundedBoxGeometry } from './lib.js';

// Dec 14 episode: "What if everything you touched turned to chocolate for one day?"  TYPE RULE CHANGE (one day, clock under the counter).
// Own counter: TOUCH n (big, top centre) + the clock. Rule: whatever your bare hands touch becomes the same mass of chocolate.
// ★★ opening: frame 0 = the END STATE (4 PM): your whole house is chocolate and melting, a chocolate river runs down the street, the car is a
// puddle, your chocoholic friend kneels with a spoon, Mittens sits safe on the fence post; title on screen + spoken; ◀◀ REWIND to 8 AM.
// Steps: phone (touch 1) -> coffee mug melts through (2) -> door handle snaps (4) -> bike folds (9) -> the car, 1.4 t (15) -> noon sun,
// dashboard ~69 °C, the car melts -> TWIST: Mittens wants a cuddle, 'NOT THE CAT!' (shout + awkward Mittens stare, boom zoom) ->
// you jump back into your house, 150 t (30) -> 4 PM chocolate river -> 'you're not going to work today'.
// Cast (new mix): THE CHOCOHOLIC FRIEND (new: spoon + bowl, 'IS IT DUBAI STYLE?' = trend nod) + THE SALESMAN ('SPOONS €1' stand).
// Place (new): your front door, front garden and driveway on a hot summer day; white house with a blue door, pastel houses across the street.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { c1: 3.2, PHONE: 4.9, c2: 6.0, MUG: 7.7, c3: 9.1, HANDLE: 10.4, c4: 11.6, SIT: 12.75, BIKE: 13.1, c5: 14.2, CAR: 15.3, c6: 18.1, MELT: 19.0,
  c7: 21.5, JUMPC: 22.3, c8: 23.15, STARE: 23.95, STEND: 25.0, c9: 25.25, HOUSE: 26.3, c10: 28.4, c11: 31.4, c12: 33.75 };
const TOT = 36.3; export { TOT };
const HOLD = 1.4, RW = 2.6;
const COUNTS = [[T.PHONE, 1], [T.MUG, 2], [T.HANDLE - 0.6, 3], [T.HANDLE, 4], [T.c4 + 0.3, 6], [T.SIT - 0.4, 8], [T.BIKE, 9], [T.c5 + 0.4, 11], [T.c5 + 0.8, 13], [T.CAR, 15], [T.c6 + 1.4, 17], [T.HOUSE, 30]];
const countAt = (t) => { let n = 0; for (const [a, c] of COUNTS) if (t >= a) n = c; if (t > T.c10) n = 30 + Math.floor((t - T.c10) / 0.75); return n; };
const CLOCK = [[0, 8 * 60], [T.c5, 8 * 60 + 20], [T.c6 - 0.3, 8 * 60 + 40], [T.c6, 12 * 60], [T.HOUSE, 12 * 60 + 50], [T.c10 - 0.3, 13 * 60], [T.c10, 16 * 60], [TOT, 16 * 60 + 40]];
const clockAt = (t) => { for (let i = 1; i < CLOCK.length; i++) if (t < CLOCK[i][0]) { const [a, A] = CLOCK[i - 1], [b, B] = CLOCK[i]; return A + (B - A) * clamp((t - a) / (b - a)); } return CLOCK[CLOCK.length - 1][1]; };
const fmtClock = (m) => { m = Math.floor(m); const h = Math.floor(m / 60), mm = m % 60; const h12 = ((h + 11) % 12) + 1; return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion();
  const matCache = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; };
  await document.fonts.ready;

  // ---------------- chocolate materials: a chocolate-bar grid on flat faces, glossy plain brown on round parts ----------------
  const barT = (nx, ny) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5b2f17'; c.fillRect(0, 0, w, h); const sx = w / nx, sy = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * sx, y = j * sy; c.fillStyle = '#4a2512'; c.fillRect(x, y, sx, sy); c.fillStyle = '#7a4222'; c.fillRect(x + 6, y + 6, sx - 12, sy - 12);
      c.fillStyle = '#8c4f2a'; c.fillRect(x + 6, y + 6, sx - 12, 6); c.fillRect(x + 6, y + 6, 6, sy - 12); c.fillStyle = '#3e1e0e'; c.fillRect(x + 6, y + sy - 12, sx - 12, 6); c.fillRect(x + sx - 12, y + 6, 6, sy - 12); c.fillStyle = '#6a381c'; c.fillRect(x + 14, y + 14, sx - 28, sy - 28); } });
  const chocBar = new THREE.MeshStandardMaterial({ map: barT(4, 3), roughness: 0.32, metalness: 0.0, color: 0xffffff });
  const chocBar2 = new THREE.MeshStandardMaterial({ map: barT(3, 2), roughness: 0.32, color: 0xffffff });
  const chocM = new THREE.MeshStandardMaterial({ color: 0x5e3019, roughness: 0.28 });
  const chocMelt = new THREE.MeshStandardMaterial({ color: 0x5a2c15, roughness: 0.18, metalness: 0.05 });
  // convertible object: remember the original materials, swap to chocolate at time `at`
  const convs = [];
  function convertible(group, at, bar = chocBar) { const ms = []; group.traverse(o => { if (o.isMesh) { const isBox = o.geometry.type === 'BoxGeometry' || o.geometry.type === 'RoundedBoxGeometry'; ms.push([o, o.material, isBox ? bar : chocM]); } }); const c = { group, at, ms }; convs.push(c); return c; }

  // ---------------- scene + light: hot summer day ----------------
  const S = new THREE.Scene();
  const sky = makeSkyDome(THREE, 0x3f86e6, 0xffe2b8, [0.5, 0.45, 0.7]); sky.scale.setScalar(3000); S.add(sky);
  S.fog = new THREE.Fog(0xffe4c0, 90, 700);
  const cam = new THREE.PerspectiveCamera(52, W / H, 0.05, 3000);
  const hemi = new THREE.HemisphereLight(0xfff2de, 0x7a9a5a, 0.9); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcae, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; S.add(sun); S.add(sun.target);
  const faceL = new THREE.PointLight(0xffe4c8, 1.6, 5, 1.4); S.add(faceL);

  // ---------------- ground: lawn, path, driveway, sidewalk, road along x at z 9..16 ----------------
  const grassT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#74bd52'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? '#67b047' : '#82c95e'; c.fillRect(r() * w, r() * h, 3, 3); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(250, 250);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; ground.name = 'ground'; S.add(ground);
  const roadT = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#50525c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f0e0'; for (let x = 0; x < w; x += 64) c.fillRect(x, h / 2 - 3, 36, 6); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(50, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1200, 7), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(100, 0.0, 12.5); road.receiveShadow = true; S.add(road);
  for (const z of [8.0, 17.0]) { const sw = new THREE.Mesh(BX(1200, 0.16, 2), M(0xdcd4c6, 0.9)); sw.position.set(100, 0.05, z); sw.receiveShadow = true; S.add(sw); }
  const drive = new THREE.Mesh(BX(3.6, 0.04, 7.2), M(0xcfc6b8, 0.9)); drive.position.set(5, 0.0, 3.4); drive.receiveShadow = true; S.add(drive);
  const path = new THREE.Mesh(BX(1.4, 0.04, 6), M(0xe2c9a6, 0.9)); path.position.set(-1.5, 0.0, 3.6); path.receiveShadow = true; S.add(path);

  // ---------------- YOUR HOUSE: white walls, blue door at x=-1.5, terracotta roof; front wall at z=0 ----------------
  const home = new THREE.Group(); S.add(home);
  const HW = 11, HD = 8, HH = 5.6;
  const wallT = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f7f1e6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, Math.random() * h, 30, 2); });
  const wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.85 });
  const body = mesh(BX(HW, HH, HD), wallM, 0, HH / 2, -HD / 2, home);
  { const rg = new THREE.CylinderGeometry(HD * 0.62, HD * 0.62, HW + 0.6, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const roof = mesh(rg, M(0xc8603a, 0.7), 0, HH + HD * 0.31 * 0.6, -HD / 2, home); roof.scale.set(1, 0.6, 1); }
  // windows with blue shutters
  const winT = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd0f5'); g.addColorStop(1, '#5a8fc0'); c.fillStyle = g; c.fillRect(10, 10, w - 20, h - 20); c.fillStyle = '#ffffff'; c.fillRect(w / 2 - 4, 10, 8, h - 20); c.fillRect(10, h / 2 - 4, w - 20, 8); });
  const winM = new THREE.MeshStandardMaterial({ map: winT, roughness: 0.3 });
  for (const [x, y] of [[1.6, 1.5], [4.0, 1.5], [-4.0, 1.5], [-4.0, 4.1], [-1.5, 4.1], [1.6, 4.1], [4.0, 4.1]]) { mesh(BX(1.1, 1.35, 0.08), winM, x, y, 0.03, home); for (const s of [-1, 1]) mesh(BX(0.45, 1.4, 0.06), M(0x2f6fb8, 0.6), x + s * 0.8, y, 0.05, home); mesh(BX(1.4, 0.1, 0.25), M(0xffffff, 0.7), x, y - 0.75, 0.1, home); }
  // door + brass knob (the knob is its own object: touch 4)
  const door = mesh(BX(1.15, 2.2, 0.1), M(0x2f6fb8, 0.55), -1.5, 1.1, 0.05, home);
  mesh(BX(1.45, 0.15, 0.2), M(0xffffff, 0.7), -1.5, 2.28, 0.08, home); mesh(BX(0.1, 2.3, 0.18), M(0xffffff, 0.7), -2.18, 1.15, 0.08, home); mesh(BX(0.1, 2.3, 0.18), M(0xffffff, 0.7), -0.82, 1.15, 0.08, home);
  const knob = new THREE.Group(); mesh(SP(0.06), M(0xe0b040, 0.25, 0.8), 0, 0, 0.06, knob); mesh(CY(0.025, 0.025, 0.06, 10), M(0xe0b040, 0.25, 0.8), 0, 0, 0.02, knob).rotation.x = Math.PI / 2; knob.position.set(-1.05, 1.05, 0.1); S.add(knob);
  const knobC = convertible(knob, T.HANDLE - 0.35);
  // porch step + potted plants
  mesh(BX(2.2, 0.2, 1.0), M(0xe8dccb, 0.9), -1.5, 0.1, 0.5, home);
  for (const x of [-2.9, -0.1]) { const pl = new THREE.Group(); mesh(CY(0.25, 0.18, 0.5, 16), M(0xd8603a, 0.6), 0, 0.25, 0, pl); for (let i = 0; i < 5; i++) mesh(SP(0.24), M(0x3f9a4a, 0.7), Math.cos(i * 1.3) * 0.18, 0.7 + i * 0.08, Math.sin(i * 1.3) * 0.18, pl); pl.position.set(x, 0, 0.55); home.add(pl); }
  const homeC = convertible(home, T.HOUSE, chocBar2);
  // drips hanging from the roof edge (grow while it melts)
  const drips = []; for (let i = 0; i < 16; i++) { const d = mesh(new THREE.CapsuleGeometry(0.12, 1, 4, 10), chocMelt, -HW / 2 + 0.4 + i * (HW - 0.8) / 15, HH, 0.12, home); d.visible = false; drips.push(d); }

  // ---------------- melt puddles + the chocolate river ----------------
  const puddleM = new THREE.MeshStandardMaterial({ color: 0x5a2c15, roughness: 0.15, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2 });
  const flat = (w, d, x, z, y = 0.06) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), puddleM); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(w, d, 1); m.receiveShadow = true; m.visible = false; S.add(m); return m; };
  const housePud = flat(1, 1, 0, 0.5, 0.07), carPud = flat(1, 1, 5, 3.4, 0.08), mugPud = flat(0.3, 0.3, -1.5, 1.6, 0.13);
  const riverM = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.14, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -3 });
  const river1 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), riverM); river1.rotation.x = -Math.PI / 2; river1.receiveShadow = true; S.add(river1);
  const river2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), riverM); river2.rotation.x = -Math.PI / 2; river2.receiveShadow = true; S.add(river2);
  const ripT = canvasTex(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(160,100,60,0.55)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); const y = 6 + i * 7; c.moveTo(0, y); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * 0.05 + i) * 3); c.stroke(); } });
  ripT.wrapS = ripT.wrapT = THREE.RepeatWrapping; ripT.repeat.set(12, 1);
  const ripple = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ripT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); ripple.rotation.x = -Math.PI / 2; S.add(ripple);

  // ---------------- garden fence, Mittens' post, the bike ----------------
  for (let i = 0; i < 13; i++) { const x = -10 + i * 1.0; if (x > -0.9 && x < -2.1) continue; if (x > -2.3 && x < -0.7) continue; mesh(BX(0.12, 0.9, 0.12), M(0xffffff, 0.7), x, 0.45, 6.5); }
  mesh(BX(7.6, 0.1, 0.08), M(0xffffff, 0.7), -6.3, 0.75, 6.5); mesh(BX(7.6, 0.1, 0.08), M(0xffffff, 0.7), -6.3, 0.35, 6.5);
  const post = mesh(BX(0.4, 1.0, 0.4), M(0xf2ece0, 0.8), -2.6, 0.5, 6.5); mesh(BX(0.46, 0.08, 0.46), M(0xffffff, 0.7), -2.6, 1.02, 6.5);
  const bike = new THREE.Group(); const bikeR = new THREE.Group(), bikeF = new THREE.Group(); bike.add(bikeR, bikeF);
  { const fm = M(0x2fb0a8, 0.4, 0.3); const tyre = M(0x1a1a1a, 0.7);
    const wR = mesh(new THREE.TorusGeometry(0.33, 0.035, 10, 32), tyre, -0.52, 0.36, 0, bikeR); const wF = mesh(new THREE.TorusGeometry(0.33, 0.035, 10, 32), tyre, 0.52, 0.36, 0, bikeF);
    const tube = (a, b, par) => { const d = b.clone().sub(a); const m = mesh(CY(0.03, 0.03, d.length(), 10), fm, 0, 0, 0, par); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    const V = (x, y) => new THREE.Vector3(x, y, 0);
    tube(V(-0.52, 0.36), V(-0.05, 0.4), bikeR); tube(V(-0.52, 0.36), V(-0.15, 0.86), bikeR); tube(V(-0.05, 0.4), V(-0.15, 0.86), bikeR); tube(V(-0.15, 0.86), V(0.0, 0.86), bikeR);
    mesh(RB(0.26, 0.06, 0.12, 0.03), M(0x222222, 0.6), -0.18, 0.95, 0, bikeR);
    tube(V(0.0, 0.86), V(0.38, 0.88), bikeF); tube(V(0.0, 0.4), V(0.38, 0.88), bikeF); tube(V(0.38, 0.88), V(0.52, 0.36), bikeF); tube(V(0.38, 0.88), V(0.4, 1.05), bikeF);
    const hb = mesh(CY(0.025, 0.025, 0.55, 8), M(0x222222, 0.6), 0.4, 1.06, 0, bikeF); hb.rotation.x = Math.PI / 2;
    mesh(RB(0.22, 0.14, 0.3, 0.04), M(0xf0c03a, 0.6), 0.62, 0.92, 0, bikeF); }
  bike.position.set(-4.4, 0, 5.9); S.add(bike);
  const bikeC = convertible(bike, T.BIKE - 0.25);

  // ---------------- the car (length along z, nose to the street) ----------------
  const car = new THREE.Group(); { const m = M(0x2d6fd6, 0.3, 0.2); mesh(RB(4.3, 0.75, 1.8, 0.25), m, 0, 0.65, 0, car); mesh(RB(2.3, 0.65, 1.6, 0.25), m, -0.2, 1.3, 0, car);
    mesh(BX(2.0, 0.45, 1.62), M(0x9cc8f0, 0.1, 0.3), -0.2, 1.32, 0, car); for (const x of [-1.35, 1.35]) for (const z of [-0.85, 0.85]) { const w = mesh(CY(0.36, 0.36, 0.26, 16), M(0x1a1a1a, 0.6), x, 0.36, z, car); w.rotation.x = Math.PI / 2; }
    mesh(BX(0.06, 0.16, 0.3), EM(0xfff2c4, 0.8), 2.15, 0.75, 0.55, car); mesh(BX(0.06, 0.16, 0.3), EM(0xfff2c4, 0.8), 2.15, 0.75, -0.55, car); }
  car.rotation.y = -Math.PI / 2; car.position.set(5, 0, 3.4); S.add(car);
  const carC = convertible(car, T.CAR);

  // ---------------- across the street: pastel houses, trees, lamps ----------------
  const HC = [[0xbfe0e8, '#bfe0e8', '#3a6aa8', 0x3a4a6a], [0xf2b8b0, '#f2b8b0', '#5a8a4a', 0xb5473a], [0xfff0c8, '#fff0c8', '#8a4ab0', 0x4a6a8a], [0xd8e8b8, '#d8e8b8', '#c0703a', 0x9a4a3a], [0xf6d0a0, '#f6d0a0', '#2f7a8a', 0x8a3a3a]];
  const facadeT = (wall, accent, seed) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = wall; c.fillRect(0, 0, w, h); const r = rng(seed);
    for (const [x, y] of [[40, 30], [150, 30], [40, 150]]) { c.fillStyle = '#ffffff'; c.fillRect(x - 6, y - 6, 72, 82); c.fillStyle = r() < 0.4 ? '#ffd890' : '#8fc4ee'; c.fillRect(x, y, 60, 70); c.fillStyle = accent; c.fillRect(x - 16, y - 6, 10, 82); c.fillRect(x + 66, y - 6, 10, 82); }
    c.fillStyle = accent; c.fillRect(160, 160, 50, 96); });
  for (let i = 0; i < 14; i++) { const x = -40 + i * 11; const c = HC[i % 5]; const g = new THREE.Group(); const w = 8 + (i % 3), h = 5 + (i % 2) * 1.5, d = 7;
    const side = M(c[0], 0.85); mesh(BX(w, h, d), [side, side, side, side, new THREE.MeshStandardMaterial({ map: facadeT(c[1], c[2], i + 3), roughness: 0.85 }), side], 0, h / 2, 0, g);
    const rg = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.4, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const roof = mesh(rg, M(c[3], 0.7), 0, h + d * 0.31 * 0.7, 0, g); roof.scale.set(1, 0.7, 1);
    g.position.set(x, 0, 23); g.rotation.y = Math.PI; S.add(g); }
  // neighbours left and right of your house
  for (const [x, ci] of [[-15, 1], [15, 3], [27, 0]]) { const c = HC[ci]; const g = new THREE.Group(); const side = M(c[0], 0.85); mesh(BX(9, 5.5, 8), [side, side, side, side, new THREE.MeshStandardMaterial({ map: facadeT(c[1], c[2], x + 50), roughness: 0.85 }), side], 0, 2.75, 0, g);
    const rg = new THREE.CylinderGeometry(5, 5, 9.4, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const roof = mesh(rg, M(c[3], 0.7), 0, 5.5 + 1.55, 0, g); roof.scale.set(1, 0.6, 1); g.position.set(x, 0, -4); S.add(g); }
  function makeTree(s) { const g = new THREE.Group(); mesh(CY(0.15, 0.22, 2.2, 10), M(0x7a5236, 0.9), 0, 1.1, 0, g); const leaf = M(0x4a9a3e, 0.8); mesh(SP(1.2), leaf, 0, 2.8, 0, g); mesh(SP(0.9), M(0x5aaa48, 0.8), 0.5, 3.4, 0.2, g); mesh(SP(0.8), leaf, -0.5, 3.3, -0.2, g); g.scale.setScalar(s); return g; }
  function makeLamp() { const g = new THREE.Group(); mesh(CY(0.07, 0.1, 4.2, 10), M(0x2a3a4a, 0.5, 0.5), 0, 2.1, 0, g); mesh(BX(0.8, 0.08, 0.1), M(0x2a3a4a, 0.5, 0.5), 0.35, 4.15, 0, g); mesh(SP(0.16), EM(0xfff0c0, 0.6), 0.7, 4.0, 0, g); return g; }
  for (let i = 0; i < 16; i++) { const x = -38 + i * 10; const o = i % 2 ? makeLamp() : makeTree(0.9 + (i % 3) * 0.15); o.position.set(x + 4, 0, 18.3); S.add(o); }
  for (const x of [-8, 11, 20]) { const t = makeTree(1.0); t.position.set(x, 0, 7.4); S.add(t); }

  // ---------------- salesman's stand ----------------
  const stand = new THREE.Group(); mesh(BX(1.6, 0.08, 0.7), M(0xffffff, 0.7), 0, 0.9, 0, stand); for (const x of [-0.7, 0.7]) mesh(BX(0.08, 0.9, 0.6), M(0xd8c0a0, 0.8), x, 0.45, 0, stand);
  for (let i = 0; i < 7; i++) { const sp = mesh(CY(0.012, 0.012, 0.22, 6), M(0xd0d4da, 0.2, 0.9), -0.55 + i * 0.18, 0.95, 0.1, stand); sp.rotation.z = Math.PI / 2; }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), new THREE.MeshBasicMaterial({ map: canvasTex(320, 140, (c, w, h) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c0392b'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#c0392b'; c.font = '900 62px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SPOONS €1', w / 2, h / 2 + 3); }) }));
  sign.position.set(0, 1.55, 0.05); stand.add(sign); mesh(BX(0.06, 0.7, 0.06), M(0x7a5236, 0.8), -0.75, 1.2, 0, stand); mesh(BX(0.06, 0.7, 0.06), M(0x7a5236, 0.8), 0.75, 1.2, 0, stand);
  stand.position.set(9.2, 0.13, 8.0); stand.rotation.y = -0.35; S.add(stand);

  // ---------------- props: phone, mug + coffee stream, spoons ----------------
  const phoneG = new THREE.Group(); mesh(RB(0.08, 0.16, 0.014, 0.012), M(0x1a1a1a, 0.3, 0.3), 0, 0, 0, phoneG); const scr = mesh(BX(0.068, 0.14, 0.002), EM(0x8fd0ff, 0.9), 0, 0, 0.008, phoneG); S.add(phoneG);
  const phoneC = convertible(phoneG, T.PHONE);
  const mug = new THREE.Group(); mesh(CY(0.05, 0.045, 0.11, 20), M(0xf2f2f2, 0.4), 0, 0, 0, mug); const handle = mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 16), M(0xf2f2f2, 0.4), 0.055, 0, 0, mug); mesh(CY(0.045, 0.045, 0.005, 20), M(0x3a2010, 0.3), 0, 0.05, 0, mug); S.add(mug);
  const mugC = convertible(mug, T.MUG - 0.45);
  const stream = mesh(CY(0.018, 0.026, 1, 10), new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.1, transparent: true, opacity: 0.92 })); stream.castShadow = false; S.add(stream);
  const dripsP = []; for (let i = 0; i < 5; i++) { const d = mesh(SP(0.012, 8, 6), chocMelt); d.scale.set(1, 1.6, 1); S.add(d); dripsP.push(d); }
  const spoonF = new THREE.Group(); mesh(CY(0.01, 0.01, 0.22, 6), M(0xd0d4da, 0.2, 0.9), 0, 0.11, 0, spoonF); mesh(SP(0.03), M(0xd0d4da, 0.2, 0.9), 0, 0.23, 0, spoonF).scale.set(1, 1.4, 0.4); S.add(spoonF);
  const bowl = new THREE.Group(); mesh(new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xff8fc0, 0.5), 0, 0.12, 0, bowl); mesh(CY(0.13, 0.13, 0.01, 16), chocMelt, 0, 0.1, 0, bowl); S.add(bowl);
  // conversion sparkle bursts
  const sTex = softTex(THREE, 64); const BURST = [[T.PHONE, phoneG, 0.25], [T.MUG - 0.45, mug, 0.25], [T.HANDLE - 0.35, knob, 0.25], [T.BIKE - 0.25, bike, 1.0], [T.CAR, car, 2.6], [T.HOUSE, null, 6.5]];
  const NB = 26; const bG = new THREE.BufferGeometry(); bG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BURST.length * NB * 3), 3));
  const burstP = new THREE.Points(bG, new THREE.PointsMaterial({ map: sTex, size: 0.12, color: 0xb8743a, transparent: true, opacity: 0.95, depthWrite: false })); burstP.frustumCulled = false; S.add(burstP);
  const bR = rng(33); const BD = Array.from({ length: BURST.length * NB }, () => { const a = bR() * 6.28, b = (bR() - 0.3) * 1.4; return new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b) + 0.3, Math.sin(a) * Math.cos(b)); });

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const F = makePerson(THREE, { shirt: 0xff6fa8, pants: 0x3a3a58, hair: 0x2a1a10, skin: 0xc68642, seed: 52, hairStyle: 'long', headScale: 1.18 }); S.add(F.group);
  const SM = makePerson(THREE, { shirt: 0x2f9a6a, pants: 0x3a3a48, hair: 0xb8b8b8, skin: 0xd8a47e, seed: 41, hairStyle: 'bald' }); S.add(SM.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  const mc = makeCatCam(THREE, 0xf0a040, 0xffe0c8);
  function standPose(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); }
  const walkPose = (Q, t, k = 1) => { const s = Math.sin(t * 9) * 0.6 * k; Q.legL.rotation.x = s; Q.legR.rotation.x = -s; Q.armL.rotation.x = -s * 0.8; Q.armR.rotation.x = s * 0.8; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // hero path: [t, x, z, rotY]
  const HP = [[0, -1.5, 1.25, 0.15], [T.c3 + 0.3, -1.5, 1.25, 0.15], [T.c3 + 0.6, -1.3, 0.62, Math.PI], [T.HANDLE + 0.1, -1.3, 0.62, Math.PI], [T.HANDLE + 0.55, -1.4, 1.0, 0.4], [T.c4 - 0.45, -1.4, 1.0, 0.5],
    [T.SIT - 0.35, -4.15, 5.3, 1.57], [T.SIT, -4.45, 5.9, 0.2], [T.c5 - 0.1, -4.45, 5.9, 0.2], [T.CAR - 0.3, 3.75, 3.6, Math.PI / 2], [T.c6 - 0.1, 3.75, 3.6, Math.PI / 2], [T.c6 + 0.1, 2.4, 5.4, 0.9],
    [T.c9, 2.4, 5.4, 0.9], [T.c9 + 0.9, 1.4, 0.42, 0.1], [T.HOUSE + 0.9, 1.4, 0.42, 0.1], [T.c10, 1.0, 3.0, 0.15], [TOT + 1, 1.0, 3.0, 0.15]];
  const heroAt = (t) => { for (let i = 1; i < HP.length; i++) if (t < HP[i][0]) { const a = HP[i - 1], b = HP[i]; const u = easeInOut((t - a[0]) / (b[0] - a[0])); return { x: lerp(a[1], b[1], u), z: lerp(a[2], b[2], u), r: lerp(a[3], b[3], u), mv: Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.3 && u > 0 && u < 1 }; } const L = HP[HP.length - 1]; return { x: L[1], z: L[2], r: L[3], mv: false }; };

  const zoomM = (t) => smooth(T.STARE - 0.05, T.STARE + 0.08, t) * (1 - smooth(T.STEND - 0.15, T.STEND + 0.05, t));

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
    const out = { tt, env: 0.38, exposure: 1.0, sat: 1.3, contrast: 1.06, voff: 0, bloom: 0.12, bloomThreshold: 0.97, vignette: 0.26, dof: 0, interior: false };
    BUB.length = 0;
    out.n = countAt(tt); out.clock = clockAt(tt);
    // ---- chocolate conversions ----
    for (const c of convs) { const on = tt >= c.at; for (const [o, orig, ch] of c.ms) o.material = on ? ch : orig; const p = pulse(tt, c.at, 0.35); c.group.userData.pop = 1 + 0.06 * p; }
    // ---- the house: melts from 4 PM (and a little from noon) ----
    const hm = smooth(T.HOUSE + 0.6, T.c10 + 0.2, tt) * 0.18 + smooth(T.c10, TOT, tt) * 0.5;
    home.scale.set(1 + hm * 0.12, (1 - hm) * homeC.group.userData.pop, 1 + hm * 0.06);
    drips.forEach((d, i) => { const L = tt > T.HOUSE + 0.5 ? (0.4 + 1.6 * smooth(T.HOUSE + 0.5, TOT, tt)) * (0.6 + 0.4 * Math.sin(i * 2.1) ** 2) : 0; d.visible = L > 0.05; d.scale.set(1, L, 1); d.position.y = HH - L * 0.55; });
    { const u = smooth(T.HOUSE + 0.8, TOT, tt); housePud.visible = u > 0.01; housePud.scale.set(1 + 6.5 * u, 0.6 + 3.4 * u, 1); housePud.position.set(0, 0.07, 0.2 + 1.6 * u); }
    // river: down the front path to the road, then along the road (+x), from 4 PM
    { const u = smooth(T.c10 - 0.4, T.c10 + 2.2, tt), u2 = smooth(T.c10 + 1.0, TOT + 3, tt); river1.visible = u > 0.01; river1.scale.set(2.6, 0.1 + 11 * u, 1); river1.position.set(-0.8, 0.075, 2 + (0.1 + 11 * u) / 2);
      river2.visible = u2 > 0.01; const L2 = 2 + 80 * u2; river2.scale.set(L2, 5.2, 1); river2.position.set(-2 + L2 / 2, 0.075, 12.6);
      ripple.visible = u2 > 0.01; ripple.scale.set(L2, 5.0, 1); ripple.position.set(-2 + L2 / 2, 0.09, 12.6); ripT.offset.x = -tt * 0.4; }
    // ---- the car melts at noon ----
    { const u = smooth(T.MELT, T.c7 + 1.2, tt) * 0.82 + smooth(T.c7 + 1.2, TOT, tt) * 0.1; car.scale.set(1 + u * 0.35, Math.max(0.08, 1 - u) * carC.group.userData.pop, 1 + u * 0.4); car.position.y = 0;
      carPud.visible = u > 0.01; carPud.scale.set(1.2 + 2.0 * u, 2.4 + 1.6 * u, 1); }
    // ---- bike: folds under you ----
    { const u = smooth(T.BIKE, T.BIKE + 0.35, tt); bikeR.rotation.z = -0.75 * u; bikeF.rotation.z = 0.75 * u; bikeR.position.set(-0.05 * u, -0.25 * u, 0); bikeF.position.set(0.05 * u, -0.25 * u, 0); bike.rotation.set(0, 0, 0); bike.scale.setScalar(bikeC.group.userData.pop); }
    // ---- you ----
    standPose(P); const h = heroAt(tt); P.group.position.set(h.x, 0, h.z); P.group.rotation.set(0, h.r, 0);
    let f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, -0.2] };
    if (h.mv) walkPose(P, tt);
    if (tt < T.PHONE) { P.armR.rotation.set(-1.25, 0, -0.25); P.headPivot.rotation.x = 0.35; f = { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0, -0.7] }; }
    else if (tt < T.c2) { P.armR.rotation.set(-1.25, 0, -0.25); P.headPivot.rotation.x = 0.25; f = { brows: 'up', eyes: 1.55, mouth: 'o', look: [0, -0.6] }; }
    else if (tt < T.c3 + 0.3) { P.armL.rotation.set(-1.15, 0, 0.3); P.armR.rotation.set(-0.9, 0, -0.2); f = tt < T.MUG ? { brows: 'neutral', eyes: 1.1, mouth: 'flat', look: [-0.4, -0.5] } : { brows: 'up', eyes: 1.55, mouth: 'open', open: 1.4, look: [-0.3, -0.8] }; P.headPivot.rotation.x = tt > T.MUG ? 0.35 : 0.15; }
    else if (tt < T.HANDLE + 0.4) { P.armL.rotation.set(-1.3, 0, 0.1); f = { brows: 'neutral', eyes: 1.1, mouth: 'flat', look: [0, 0] }; }
    else if (tt < T.SIT - 0.35) { P.armR.rotation.set(-1.4, 0, -0.2); f = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.3, look: [0.3, 0.1] }; }
    else if (tt < T.c5 + 0.2) { // sitting on the bike, then on the ground
      const u = smooth(T.BIKE, T.BIKE + 0.35, tt); P.group.position.y = lerp(0.12, -0.42, u); P.legL.rotation.x = -1.4; P.legR.rotation.x = -1.4; P.armL.rotation.set(-1.2, 0, 0.2); P.armR.rotation.set(-1.2, 0, -0.2);
      f = tt < T.BIKE ? { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0.4, 0] } : { brows: 'up', eyes: 1.5, mouth: 'o', look: [0, 0.4] }; P.group.rotation.x = -0.15 * u; }
    else if (tt < T.c6) { P.armL.rotation.set(-1.45, 0, 0.0); f = tt < T.CAR ? { brows: 'neutral', eyes: 1.15, mouth: 'flat', look: [0.5, 0] } : { brows: 'up', eyes: 1.55, mouth: 'open', open: 1.3, look: [0.6, -0.2] }; }
    else if (tt < T.c7) { P.armL.rotation.set(-2.7, 0, -0.5); P.armR.rotation.set(-2.7, 0, 0.5); f = { brows: 'worried', eyes: 1.3, mouth: 'open', open: 1.2, look: [0.7, -0.3] }; P.headPivot.rotation.y = 0.6; }
    else if (tt < T.c9) { // Mittens comes for a cuddle: hands up, lean back
      const k = smooth(T.c7 + 0.15, T.c7 + 0.6, tt); P.armL.rotation.set(-2.9 * k - 0.1, 0, -0.6 * k); P.armR.rotation.set(-2.9 * k - 0.1, 0, 0.6 * k); P.torso.rotation.x = -0.15 * k; P.headPivot.rotation.x = 0.3;
      f = tt < T.c8 ? { brows: 'worried', eyes: 1.4, mouth: 'o', look: [0, -0.8] } : { brows: 'up', eyes: 1.6, mouth: 'open', open: 1.6, look: [0, -0.8] }; }
    else if (tt < T.HOUSE + 0.9) { P.armL.rotation.set(-0.3, 0, -0.5); P.armR.rotation.set(-0.3, 0, 0.5); f = tt < T.HOUSE ? { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.3, look: [0, 0] } : { brows: 'worried', eyes: 1.5, mouth: 'o', look: [0, 0.3] }; }
    else { P.armL.rotation.set(-0.5, 0, -0.9); P.armR.rotation.set(-0.5, 0, 0.9); f = tt < T.c11 ? { brows: 'worried', eyes: 1.35, mouth: 'o', look: [0.3, 0.2] } : { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, 0] }; P.headPivot.rotation.y = tt < T.c11 ? 0.3 * Math.sin(tt * 1.5) : 0; }
    setFace(P, f); life(P, tt, 0.5); P.group.updateMatrixWorld(true);
    // props in hands
    P.armR.userData.end.getWorldPosition(tv); P.group.getWorldQuaternion(q);
    phoneG.visible = tt < T.c3 + 0.2; phoneG.position.copy(tv).add(v.set(0, 0.07, 0).applyQuaternion(q)); phoneG.quaternion.copy(q); phoneG.rotateX(-0.6); phoneG.scale.setScalar(phoneC.group.userData.pop);
    if (tt > T.PHONE + 0.3) phoneG.scale.y = phoneC.group.userData.pop * (1 - 0.25 * smooth(T.PHONE + 0.3, T.c3, tt));
    dripsP.forEach((d, i) => { const u = ((tt - T.PHONE - 0.3 - i * 0.22) % 1.1 + 1.1) % 1.1; const on = tt > T.PHONE + 0.3 + i * 0.22 && tt < T.c3; d.visible = on; d.position.copy(phoneG.position).add(v.set((i - 2) * 0.012, -0.08 - 4.9 * u * u * 0.6, 0.0)); if (d.position.y < 0.05) d.visible = false; });
    P.armL.userData.end.getWorldPosition(tv2);
    mug.visible = tt > T.c2 - 0.2 && tt < T.c3 + 0.3; mug.position.copy(tv2).add(v.set(0, 0.08, 0)); mug.rotation.set(0, 0, 0); mug.scale.set(mugC.group.userData.pop, mugC.group.userData.pop * (tt > T.MUG ? 1 - 0.3 * smooth(T.MUG, T.MUG + 1.0, tt) : 1), mugC.group.userData.pop);
    { const on = tt > T.MUG && tt < T.c3 + 0.3; stream.visible = on; const top = mug.position.y - 0.05; stream.scale.set(1, top - 0.05, 1); stream.position.set(mug.position.x, (top + 0.05) / 2, mug.position.z);
      const u = smooth(T.MUG, T.c3, tt); mugPud.visible = tt > T.MUG + 0.2; mugPud.scale.setScalar(0.1 + 0.4 * u); mugPud.position.set(mug.position.x, 0.13, mug.position.z); }
    // the door knob: on the door, then snapped off into your hand
    if (tt < T.HANDLE) { knob.position.set(-1.05, 1.05, 0.1); knob.rotation.set(0, 0, tt > T.HANDLE - 0.35 ? -(tt - (T.HANDLE - 0.35)) * 2 : 0); }
    else if (tt < T.c5) { knob.position.copy(tt < T.HANDLE + 0.4 ? tv2 : tv).add(v.set(0, 0.05, 0.06)); knob.rotation.set(0, 0, 0); }
    else knob.visible = false;
    if (tt < T.c5) knob.visible = true; knob.scale.setScalar(knobC.group.userData.pop);
    // ---- Mittens ----
    let mm = 'neutral'; MC.headPivot.rotation.set(0, 0, 0); let cp = V3(-0.8, 0.2, 0.85), cry = -0.3;
    if (tt < T.c3 + 0.3) { mm = tt < T.PHONE ? 'sleepy' : tt < T.c2 ? 'unimpressed' : tt < T.MUG ? 'neutral' : 'shock'; if (tt > T.MUG) MC.headPivot.rotation.set(0.35, 0, 0); }
    else if (tt < T.c4) { cp = V3(-2.4, 0.2, 0.8); mm = tt < T.HANDLE ? 'unimpressed' : 'smug'; cry = -0.6; }
    else if (tt < T.c5 + 0.2) { cp = V3(-5.7, 0, 5.0); cry = 0.9; mm = tt < T.BIKE ? 'neutral' : 'happy'; MC.headPivot.rotation.set(0, -0.4, 0); }
    else if (tt < T.c7) { cp = V3(3.4, 0, 6.6); cry = -2.4; mm = tt < T.CAR ? 'unimpressed' : tt < T.MELT ? 'shock' : 'smug'; }
    else if (tt < T.c9) { // walks to you, jumps up, lands, stares at the camera
      const w = smooth(T.c7, T.JUMPC, tt); const j = smooth(T.JUMPC, T.JUMPC + 0.35, tt) * (1 - smooth(T.c8 - 0.1, T.c8 + 0.3, tt));
      cp = V3(lerp(3.4, 3.0, w), j * 0.45, lerp(6.6, 6.2, w)); cry = tt < T.c8 + 0.2 ? lerp(-2.4, -2.6, w) : lerp(-2.6, 0.25, smooth(T.c8 + 0.2, T.c8 + 0.6, tt));
      mm = tt < T.c8 ? 'happy' : tt < T.STARE ? 'shock' : 'unimpressed'; }
    else { cp = tt < T.c10 ? V3(-2.6, 1.06, 6.5) : V3(2.5, 0, 4.4); cry = tt < T.c10 ? 0.35 : -0.25; mm = tt < T.HOUSE ? 'annoyed' : tt < T.c10 ? 'shock' : tt < T.c12 ? 'unimpressed' : 'smug'; }
    if (tt > T.c4 && tt < T.c4 + 1 && tt < T.c5) { /* hops onto the post */ }
    mit.position.copy(cp); mit.rotation.set(0, cry, 0); mit.scale.setScalar(1.15);
    out.mood = mm; setCatFace(mit, mm, 0.35); catLife(mit, tt, tt > T.STARE && tt < T.STEND ? 0.15 : 1.0); mit.updateMatrixWorld(true);
    // ---- friend + salesman ----
    standPose(F); { const on = tt > T.c6 + 0.6; F.group.visible = on; let fx = 6.6, fz = 6.4, fr = -2.6, kneel = 0;
      if (tt < T.MELT + 0.6) { const u = smooth(T.c6 + 0.6, T.MELT + 0.6, tt); fx = lerp(9.5, 6.6, u); fz = lerp(10.5, 6.4, u); fr = -2.4; walkPose(F, tt, u < 1 ? 1 : 0); }
      else if (tt < T.c9) kneel = smooth(T.MELT + 0.6, T.MELT + 1.0, tt);
      else { fx = -1.7; fz = 8.4; fr = 1.1; kneel = 1; }
      F.group.position.set(fx, -0.45 * kneel, fz); F.group.rotation.set(0, fr, 0); if (kneel) { F.legL.rotation.x = -1.5 * kneel; F.legR.rotation.x = -0.2; }
      F.armR.rotation.set(-1.3 + 0.4 * Math.sin(tt * 5) * kneel, 0, 0.2); F.armL.rotation.set(-1.0, 0, -0.2);
      setFace(F, { brows: 'up', eyes: 1.4, mouth: kneel && Math.sin(tt * 5) > 0.3 ? 'o' : 'smile', look: [0, -0.3] }); life(F, tt + 3, 0.6); F.group.updateMatrixWorld(true);
      F.armR.userData.end.getWorldPosition(tv); spoonF.position.copy(tv); spoonF.visible = on; spoonF.rotation.set(0.6, fr, 0); F.armL.userData.end.getWorldPosition(tv); bowl.position.copy(tv).add(v.set(0, -0.12, 0)); bowl.visible = on; }
    standPose(SM); { const on = tt > T.MELT; SM.group.visible = on; stand.visible = on; SM.group.position.set(9.4, 0, 7.2); SM.group.rotation.set(0, -2.6, 0); SM.armR.rotation.set(-2.3 + 0.5 * Math.sin(tt * 6), 0, 0.3);
      setFace(SM, { brows: 'up', eyes: 1.3, mouth: Math.sin(tt * 6) > 0 ? 'open' : 'smile', open: 1.1, look: [0.3, 0] }); life(SM, tt + 7, 0.6); }
    // ---- bursts ----
    { const a = bG.attributes.position; let k = 0; BURST.forEach(([at, o, r], bi) => { const u = tt - at; const on = u > 0 && u < 0.7; const c = o ? o.getWorldPosition(tv2) : tv2.set(0, 3, 0.5);
        for (let i = 0; i < NB; i++, k++) { const d = BD[k]; if (on) a.setXYZ(k, c.x + d.x * r * (0.3 + u * 1.6), c.y + d.y * r * (0.3 + u * 1.6) - u * u * r, c.z + d.z * r * (0.3 + u * 1.6)); else a.setXYZ(k, 0, -999, 0); } }); a.needsUpdate = true; burstP.material.size = tt > T.HOUSE - 0.1 && tt < T.HOUSE + 1 ? 0.6 : tt > T.CAR - 0.1 && tt < T.CAR + 1 ? 0.3 : 0.08; }
    // ---- bubbles ----
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(P.head, 'MY COFFEE!', T.MUG + 0.3, T.c3 - 0.05, 40, 0.5);
    B2(P.head, 'LOCKED OUT?!', T.HANDLE + 0.3, T.c4 - 0.05, 40, 0.5);
    B2(F.head, 'IS IT DUBAI STYLE?', T.MELT + 0.9, T.c7 - 0.1, 38, 0.5);
    B2(SM.head, 'SPOONS!', T.c6 + 1.2, T.MELT + 0.8, 40, 0.5);
    B2(F.head, 'BEST. DAY. EVER.', T.c10 + 0.6, T.c11 + 1.4, 40, 0.5);
    // ---- light ----
    const noon = smooth(T.c6 - 0.3, T.c6 + 0.3, tt) * (1 - smooth(T.c10 - 0.3, T.c10 + 0.3, tt));
    sun.color.setRGB(1, lerp(0.86, 0.97, noon), lerp(0.68, 0.92, noon)); sun.intensity = lerp(2.5, 2.9, noon);
    const wide = tt > T.c9 || tt < 0.01; const span = wide ? 26 : 10; const fc = wide ? V3(1, 0, 4) : V3(h.x, 0, h.z);
    sun.position.copy(fc).add(v.set(lerp(-0.5, 0.15, noon), lerp(0.55, 1.0, noon), 0.75).normalize().multiplyScalar(span * 3)); sun.target.position.copy(fc); sun.target.updateMatrixWorld();
    const sc2 = sun.shadow.camera; sc2.left = -span; sc2.right = span; sc2.top = span; sc2.bottom = -span; sc2.near = 0.1; sc2.far = span * 7; sc2.updateProjectionMatrix();
    // ---- camera ----
    const C = camAt(tt); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zm = zoomM(tt); if (zm > 0) { MC.head.getWorldPosition(tv); const fp = tv.clone().add(v.set(0.2, 0.08, 1.35)); cam.position.lerp(fp, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 40, zm); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.7).add(v.set(0, 0.3, 0)); faceL.intensity = wide ? 0.6 : 1.5;
    out.scene = S; out.camera = cam; out.zoom = zm;
    const inset = (a, b, mood) => { if (tt > a && tt < b) { mc.update(tt, mood); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.8, y: 0.38, r: 0.13, show: smooth(a, a + 0.25, tt) * (1 - smooth(b - 0.25, b, tt)) }; } };
    inset(T.MUG + 0.3, T.c3 - 0.1, 'shock'); inset(T.c12 - 0.2, TOT + 1, 'smug');
    out.focus = zm > 0.5 ? mit : tt < T.c3 + 0.3 ? P.group : tt < T.c4 ? knob : tt < T.c5 ? bike : tt < T.c7 ? car : tt < T.c9 ? mit : home;
    out.shake = 0.04 * pulse(tt, T.BIKE, 0.35) + 0.03 * pulse(tt, T.CAR, 0.3) + 0.05 * pulse(tt, T.HOUSE, 0.5) + 0.04 * pulse(tt, T.c8, 0.5) + 0.02 * pulse(tt, T.HANDLE, 0.25);
    out.flash = 0.18 * pulse(tt, T.HOUSE, 0.25) + 0.1 * pulse(tt, T.CAR, 0.2);
    return out;
  }
  // ---------------- camera ----------------
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const DOOR = { pos: V3(-0.4, 1.75, 4.9), look: V3(-1.4, 1.25, 0.6), fov: 50 };
  const PHN = { pos: V3(-0.9, 1.7, 3.4), look: V3(-1.45, 1.3, 1.1), fov: 50 };
  const KNB = { pos: V3(1.3, 1.55, 2.6), look: V3(-1.2, 1.1, 0.5), fov: 50 };
  const BIK = { pos: V3(-1.6, 1.6, 9.6), look: V3(-4.0, 0.7, 5.6), fov: 52 };
  const CARC = { pos: V3(0.3, 2.4, 10.8), look: V3(4.2, 0.9, 3.8), fov: 54 };
  const NOON = { pos: V3(1.0, 3.2, 14.2), look: V3(5.0, 0.8, 5.0), fov: 56 };
  const MITC = { pos: V3(3.6, 1.35, 9.4), look: V3(2.4, 0.85, 5.4), fov: 52 };
  const HSE = { pos: V3(2.0, 3.4, 14.5), look: V3(0.6, 2.4, 1.5), fov: 56 };
  const END = { pos: V3(5.5, 4.6, 16.8), look: V3(0.3, 2.0, 3.0), fov: 56 };
  function camAt(tt) {
    if (tt < T.PHONE - 0.6) return mixC(DOOR, PHN, smooth(T.c1, T.PHONE - 0.6, tt));
    if (tt < T.c2) return PHN;
    if (tt < T.c3) return mixC(PHN, DOOR, smooth(T.c2, T.c2 + 0.6, tt));
    if (tt < T.c4) return mixC(DOOR, KNB, smooth(T.c3, T.c3 + 0.6, tt));
    if (tt < T.c5) return mixC(KNB, BIK, smooth(T.c4 - 0.1, T.c4 + 0.6, tt));
    if (tt < T.c6) { const u = smooth(T.c5, T.c5 + 0.9, tt); const r = mixC(BIK, CARC, u); const h = heroAt(tt); r.look.lerp(V3(h.x, 1.0, h.z), Math.sin(Math.PI * u) * 0.8); return r; }
    if (tt < T.c7) return mixC(CARC, NOON, smooth(T.c6, T.c6 + 1.0, tt));
    if (tt < T.c9) return mixC(NOON, MITC, smooth(T.c7, T.c7 + 0.7, tt));
    if (tt < T.c10) return mixC(MITC, HSE, smooth(T.c9, T.c9 + 0.8, tt));
    const r = mixC(HSE, END, smooth(T.c10 - 0.2, T.c10 + 1.6, tt)); r.pos.x += 0.6 * Math.sin(tt * 0.4); return r;
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const LAB = [[0, 'A NORMAL MORNING'], [T.PHONE, 'PHONE → CHOCOLATE'], [T.MUG, 'COFFEE 65 °C · CHOCOLATE MELTS AT 32 °C'], [T.HANDLE, 'CHOCOLATE SNAPS'], [T.BIKE, 'BIKE: 12 kg OF CHOCOLATE'], [T.CAR, 'CAR: 1.4 TONNES OF CHOCOLATE'],
    [T.c6, 'SUN ON A CAR: 69 °C'], [T.c7, "DON'T TOUCH MITTENS"], [T.HOUSE, 'HOUSE: 150 TONNES OF CHOCOLATE'], [T.c10, 'CHOCOLATE RIVER'], [T.c11, 'STILL TOUCHING THINGS']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF EVERYTHING YOU', size: 84 }, { text: 'TOUCHED TURNED TO', size: 84 }, { text: 'CHOCOLATE FOR ONE DAY?', size: 88, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 3.1, y: 0.07 });
    if (s.rw > 0) drawTeaser(ctx, 1080, 1920, 'rewind', s.rw);
    const titleOn = t < 3.2;
    if (s.zoom < 0.3 && !(s.rw > 0)) {
      const n = s.n; const y0 = titleOn ? 440 : 50; let last = -9; for (const [a] of COUNTS) if (tt >= a) last = a; const bump = pulse(tt, last, 0.4) + (tt > T.c10 ? pulse(tt, T.c10 + Math.floor((tt - T.c10) / 0.75) * 0.75, 0.3) * 0.5 : 0);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      ctx.save(); ctx.translate(540, y0 + 125); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 150px ${FONT}`; strokeT(ctx, `TOUCH ${n}`, 0, 0, '#ffd23f', 18); ctx.restore();
      ctx.font = `900 62px ${FONT}`; strokeT(ctx, fmtClock(s.clock), 540, y0 + 210, '#ffffff', 12);
      let lab = null; for (const [a, l] of LAB) if (tt >= a) lab = l;
      if (lab && !titleOn) { ctx.shadowBlur = 0; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.fillStyle = 'rgba(110,52,22,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 250, w, 64, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 283); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1300), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
