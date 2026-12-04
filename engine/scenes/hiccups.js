import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawBubble, drawSideCounter, drawTeaser, makeSuburb, makeEarth, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 4 episode: "What if every hiccup was twice as strong as the last?"  TYPE RACE (plan_december 'hiccups').
// Rule: each hiccup's jolt doubles, so the hop doubles: h(n) = 1 cm x 2^(n-1).
// ★★ opening: frame 0 = the END STATE (hiccup 27: you, still in your garden chair, above Earth, higher than the space station,
// Mittens beside you wearing the pizza slice), title on screen + spoken, 1.3 s hold, then ◀◀ REWIND to the garden dinner.
// Steps: hics 1-4 twitch -> 5: 16 cm, the pizza flips onto Mittens -> 8: 1.3 m over the table -> 11: 10 m, over your house (the Pigeon: COO?!)
// -> 14: 82 m, above the church bells -> TWIST: Mittens catches them too (tiny 'hic', silent awkward stare + boom zoom)
// -> 18: 1.3 km through the clouds -> 21: 10.5 km, a plane: one passenger films, the other closes the shade -> 25: 168 km, space
// -> 27: 671 km, past the space station -> payoff 'You won't eat that fast again.' -> 'What's your best hiccup cure?'
// Place: a back-garden pizza dinner behind your house in a small town at golden hour (new). Cast: THE PIGEON (roof ridge), THE FILMER + THE UNBOTHERED PERSON (plane window seats).
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 38.2; export { TOT };
const HOLD = 1.3, RW = 2.5;
// narration starts (from the cue)
const V = { w1: 2.7, w2: 5.55, w3: 8.7, w4: 11.85, w5: 14.45, w6: 17.95, hic: 19.55, stare: 19.62, w7: 21.0, w8: 24.05, w9: 27.95, w10: 31.6, w11: 34.35, w12: 36.3 };
const ISS_ALT = 420e3, RE = 6.371e6;
// early hops (t0, h in m) that land back in the chair
const HOPS = [[3.25, 0.01], [3.85, 0.02], [4.45, 0.04], [5.0, 0.08], [5.62, 0.16], [6.9, 0.32], [7.75, 0.64], [8.75, 1.28]];
const hopDur = (h) => Math.max(0.28, 2 * Math.sqrt(2 * h / 9.81)) * (h >= 0.16 ? 1.5 : 1);
// the climb (never comes back down): [t, alt]; launches are fast ease-out, holds are slow drifts (log-interpolated)
const K = [[11.9, 0.0], [12.75, 10.24], [14.48, 10.7], [15.3, 81.92], [21.03, 96], [21.85, 1310.7], [24.08, 1370], [24.9, 10486], [27.98, 10900], [28.9, 167772], [31.63, 175000], [32.1, 390000], [32.9, 450000], [33.4, 671089], [36.6, 760000], [37.35, 1342177], [TOT, 1450000]];
const LAUNCH = new Set([0, 2, 4, 6, 8, 10, 12, 14]);
function climbAlt(t) {
  if (t <= K[0][0]) return 0;
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, la] = K[i - 1], [b, lb] = K[i]; const u0 = (t - a) / (b - a); const u = LAUNCH.has(i - 1) ? easeOut(u0) : u0;
    if (la <= 0) return lb * u; return Math.exp(lerp(Math.log(la), Math.log(lb), u)); }
  return K[K.length - 1][1];
}
function altAt(t) {
  if (t >= K[0][0]) return climbAlt(t);
  let y = 0; for (const [t0, h] of HOPS) { const d = hopDur(h); if (t >= t0 && t < t0 + d) { const u = (t - t0) / d; y = Math.max(y, 4 * h * u * (1 - u)); } }
  return y;
}
function hicN(t) { // the counter: which hiccup we are on
  if (t < HOPS[0][0]) return 0;
  if (t < K[0][0]) { let n = 0; HOPS.forEach(([t0], i) => { if (t >= t0) n = i + 1; }); return n; }
  if (t >= 31.63 && t < 33.4) return 27;
  const a = Math.max(altAt(t), 0.01); return Math.min(28, Math.max(8, Math.floor(Math.log2(a / 0.01) + 1e-6) + 1));
}
function shownH(t) { // the height shown on the counter = this hiccup's hop height
  const n = hicN(t); if (n <= 0) return 0; if (t >= 33.4) return altAt(t); if (t >= 31.63) return 671089; return 0.01 * Math.pow(2, n - 1);
}

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  await document.fonts.ready;

  // ---------------- scene, light ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 4000);
  const sky = makeSkyDome(THREE, 0x4a8ad8, 0xffcf9a, [0.5, 0.3, -0.8]); S.add(sky);
  const zenDay = new THREE.Color(0x4a8ad8), horDay = new THREE.Color(0xffcf9a), zenHigh = new THREE.Color(0x1a4aa8), horHigh = new THREE.Color(0xbfdcff), zenSp = new THREE.Color(0x02030a), horSp = new THREE.Color(0x0a1430);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x8a7060, 1.0); S.add(hemi);
  const sunDir = new THREE.Vector3(0.5, 0.55, 0.67).normalize();
  const sunL = new THREE.DirectionalLight(0xffd29a, 2.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 4, 7, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0xffcf9a, 60, 700);

  // ---------------- WORLD (moves down by `base` so the hero stays near the origin) ----------------
  const WG = new THREE.Group(); S.add(WG);
  const grassT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5f9a3a'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 2600; i++) { c.fillStyle = r() > 0.5 ? '#78b048' : '#4e8430'; c.globalAlpha = 0.5; c.fillRect(r() * w, r() * h, 2, 5); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(30, 30);
  const garden = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); garden.rotation.x = -Math.PI / 2; garden.position.y = 0.08; garden.receiveShadow = true; garden.name = 'garden'; WG.add(garden);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: 0x6a8a48, roughness: 1 })); land.rotation.x = -Math.PI / 2; land.position.y = -0.05; land.receiveShadow = true; land.name = 'land'; WG.add(land);
  // the town around (instanced suburb), leaving room for the garden and the church
  const town = makeSuburb(THREE, { seed: 44, lot: 22, nx: 34, nz0: -46, nz1: 26, ox: 55, oz: 33, skip: (x, z) => (Math.abs(x) < 26 && Math.abs(z) < 28) || (Math.hypot(x + 46, z + 74) < 26), detail: (x, z) => Math.hypot(x, z) < 500 });
  town.group.position.y = 0; WG.add(town.group);
  // your house (behind you), two storeys, ridge at 8.6 m
  { const B = Builder(); const wall = M(0xf2d6a8, 0.85), roof = M(0xb5523a, 0.75), glass = M(0x3a4a5a, 0.15, 0.3), frame = M(0xf8f4ec, 0.6), shut = M(0x3f7a5a, 0.7), door = M(0x6a3a2a, 0.6);
    B.add(BX(10, 6, 8), wall, 0, 3, -10); // front wall at z = -6
    { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2); B.add(g, roof, 0, 6 + 1.3, -10, 0, 0, 0, [10.8, 5.2, 9.0]); }
    for (const x of [-3.2, 0, 3.2]) for (const y of [1.6, 4.4]) { if (x === 0 && y === 1.6) continue; B.add(BX(1.1, 1.4, 0.06), glass, x, y, -5.98); B.add(BX(1.3, 0.1, 0.16), frame, x, y - 0.75, -5.92); B.add(BX(0.5, 1.4, 0.05), shut, x - 0.82, y, -5.96); B.add(BX(0.5, 1.4, 0.05), shut, x + 0.82, y, -5.96); }
    B.add(BX(1.2, 2.3, 0.08), door, 0, 1.15, -5.97); B.add(BX(0.6, 1.6, 0.6), M(0x9a5a3a, 0.8), 3.4, 8.4, -11); // chimney
    // fence + garden trees + string lights posts
    const wood = M(0x9a6a40, 0.8); for (let i = 0; i < 40; i++) { const x = -10 + i * 0.5; B.add(BX(0.12, 1.4, 0.05), wood, x, 0.7, 9); }
    for (let i = 0; i < 30; i++) { const z = -6 + i * 0.5; B.add(BX(0.05, 1.4, 0.12), wood, -10, 0.7, z); B.add(BX(0.05, 1.4, 0.12), wood, 10, 0.7, z); }
    for (const [x, z, s] of [[-7, 4, 1.2], [7.5, -2, 1.5], [-6.5, -3.5, 1.0]]) { B.add(CY(0.12 * s, 0.16 * s, 2 * s, 8), M(0x6a4a2a, 0.8), x, s, z); B.add(SP(1.4 * s, 14, 10), M(0x4f9a3a, 0.85), x, 2.6 * s, z); B.add(SP(1.0 * s, 12, 10), M(0x62aa44, 0.85), x + 0.6 * s, 3.0 * s, z + 0.3); }
    B.build(WG); }
  // string lights over the table (warm bulbs)
  { const bulbs = new THREE.InstancedMesh(SP(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc060, emissiveIntensity: 1.5 }), 24); for (let i = 0; i < 24; i++) { const u = i / 23; m4.compose(v.set(-5 + 10 * u, 2.9 - Math.sin(u * Math.PI) * 0.5, -5.9 + 3 * u), q.identity(), sc.set(1, 1, 1)); bulbs.setMatrixAt(i, m4); } WG.add(bulbs); }
  // the church (tower 45 m + spire) in town
  const CH = new THREE.Vector3(-46, 0, -74);
  const bell = new THREE.Mesh(CY(0.6, 1.3, 1.6, 20), M(0xd8a840, 0.35, 0.7));
  { const B = Builder(); const st = M(0xe8dcc4, 0.85), dark = M(0x2a2420, 0.9), rf = M(0x5a6a7a, 0.6);
    B.add(BX(7, 38, 7), st, CH.x, 19, CH.z); B.add(BX(7.4, 0.6, 7.4), M(0xfff4e0, 0.7), CH.x, 38.3, CH.z);
    B.add(BX(7, 6, 7), st, CH.x, 41.6, CH.z); for (const [dx, dz] of [[0, 3.52], [0, -3.52]]) B.add(BX(3, 4, 0.1), dark, CH.x + dx, 41.6, CH.z + dz); for (const dx of [3.52, -3.52]) B.add(BX(0.1, 4, 3), dark, CH.x + dx, 41.6, CH.z);
    B.add(new THREE.ConeGeometry(5.2, 14, 4), rf, CH.x, 51.6, CH.z, 0, Math.PI / 4); B.add(BX(14, 16, 30), st, CH.x + 10, 8, CH.z - 8); { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2); B.add(g, M(0xa85a40, 0.75), CH.x + 10, 17.5, CH.z - 8, 0, Math.PI / 2, 0, [30, 4, 15]); }
    // clock face
    B.add(CY(1.6, 1.6, 0.1, 24), M(0xfff8e8, 0.5), CH.x, 30, CH.z + 3.52, Math.PI / 2); B.build(WG); }
  bell.position.set(CH.x, 41.6, CH.z); WG.add(bell);

  // ---------------- clouds (around 1-1.6 km) ----------------
  const puffT = canvasTex(256, 256, (c, w, h) => { const r = rng(3); for (let i = 0; i < 26; i++) { const x = 50 + r() * 156, y = 90 + r() * 90, rr = 30 + r() * 50; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.7, 'rgba(250,246,240,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } });
  const clouds = new THREE.Group(); WG.add(clouds);
  { const r = rng(17); for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 40 + r() * 900; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xfff4ea, transparent: true, depthWrite: false, opacity: 0.95 })); const sz = 90 + r() * 220; s.scale.set(sz, sz * 0.6, 1); s.position.set(Math.cos(a) * d, 880 + r() * 300, Math.sin(a) * d - 60); clouds.add(s); } }
  // high cloud deck seen from cruising height (local, below the hero)
  const deckT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#e8eef8'; c.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 500; i++) { const x = r() * w, y = r() * h, rr = 10 + r() * 40; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(200,215,235,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } });
  deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping; deckT.repeat.set(40, 40);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.MeshStandardMaterial({ map: deckT, roughness: 1 })); deck.rotation.x = -Math.PI / 2; deck.name = 'clouddeck'; S.add(deck);

  // ---------------- the airliner (cruising height) ----------------
  const plane = new THREE.Group(); const PL = { shade: null, filmer: null, unb: null };
  { const B = Builder(); const white = M(0xc4ccd6, 0.45, 0.1), blue = M(0x2a5ab0, 0.4), grey = M(0xb8c0c8, 0.4, 0.3), dark = M(0x2a3440, 0.2, 0.3);
    B.add(CY(2.0, 2.0, 46, 28), white, 0, 0, 0, 0, 0, Math.PI / 2); B.add(SP(2.0, 28, 16), white, 23, 0, 0, 0, 0, 0, [2.0, 1, 1]); B.add(new THREE.ConeGeometry(2.0, 7, 28), white, -26.5, 0.3, 0, 0, 0, Math.PI / 2);
    B.add(BX(46, 0.35, 0.05), blue, 0, -0.55, 2.0); // stripe on the near side
    for (let i = 0; i < 26; i++) { const x = -18 + i * 1.3; B.add(RB(0.36, 0.5, 0.1, 0.12), dark, x, 0.45, 1.93, 0.25, 0, 0); }
    B.add(BX(14, 0.5, 18), grey, -2, -1.2, -9, 0, 0.35, 0); B.add(BX(6, 7, 0.4), white, -24, 4.0, 0, 0, 0, -0.35); B.add(BX(0.4, 0.4, 0.4), blue, 22, 0.8, 1.9);
    B.build(plane); plane.traverse(o => { if (o.isMesh) o.name = 'plane'; }); }
  // two lit window seats near the hero: the Filmer (phone) and the Unbothered Person (closes the shade)
  const winX = [1.3, -1.3];
  winX.forEach((x, i) => { const wl = new THREE.Mesh(RB(0.5, 0.66, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffd8a0, emissiveIntensity: 0.6, roughness: 0.5 })); wl.position.set(x, 0.45, 1.95); wl.rotation.x = 0.25; plane.add(wl);
    const head = new THREE.Group(); const sk = new THREE.Mesh(SP(0.17, 16, 12), M(i ? 0xd8a47e : 0xf1c6a5, 0.5)); head.add(sk); const hr = new THREE.Mesh(SP(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M(i ? 0x2a2a2a : 0xc04a2a, 0.8)); hr.position.y = 0.03; head.add(hr);
    for (const sx of [-1, 1]) { const ey = new THREE.Mesh(SP(0.025, 8, 6), M(0x111111, 0.3)); ey.position.set(sx * 0.06, 0.02, 0.15); head.add(ey); }
    const mo = new THREE.Mesh(BX(0.06, 0.012, 0.01), M(0x3a1010, 0.5)); mo.position.set(0, -0.07, 0.16); head.add(mo); head.position.set(x, 0.42, 2.1); head.scale.setScalar(0.92); plane.add(head);
    if (i === 0) { const ph = new THREE.Mesh(RB(0.1, 0.18, 0.015, 0.02), M(0x1a1a1a, 0.3)); ph.position.set(0.14, -0.05, 0.24); head.add(ph); PL.filmer = head; }
    else { const sh = new THREE.Mesh(BX(0.46, 0.62, 0.02), M(0x3a4a66, 0.6)); sh.position.set(x, 0.75, 2.32); sh.rotation.x = 0.25; plane.add(sh); PL.shade = sh; PL.unb = head; } });
  S.add(plane);

  // ---------------- space: Earth (scaled stand-in), stars, the ISS ----------------
  const KS = 1 / 2000; const earth = makeEarth(THREE, RE * KS, 12); earth.rotation.set(0.3, 2.2, 0.1); S.add(earth);
  const starsG = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false }));
  { const r = rng(5), a = []; for (let i = 0; i < 2500; i++) { const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1); a.push(Math.sin(ph) * Math.cos(th) * 9000, Math.cos(ph) * 9000, Math.sin(ph) * Math.sin(th) * 9000); } starsG.geometry.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); } S.add(starsG);
  const iss = new THREE.Group(); { const B = Builder(); const tr = M(0xd8d8d8, 0.4, 0.5), pan = M(0x2a3a8a, 0.25, 0.4), gold = M(0xd8b060, 0.35, 0.6), mod = M(0xf0f0f0, 0.5);
    B.add(BX(100, 2.4, 2.4), tr, 0, 0, 0); for (const x of [-44, -30, 30, 44]) for (const s of [-1, 1]) { B.add(BX(11, 0.2, 34), pan, x, 0, s * 19); B.add(BX(0.6, 0.6, 36), gold, x, 0, s * 18); }
    B.add(CY(2.2, 2.2, 40, 16), mod, 0, -3, 0, Math.PI / 2, 0, 0); B.add(CY(2.0, 2.0, 12, 16), mod, -6, -3, 0, 0, 0, Math.PI / 2); for (const x of [-12, 12]) B.add(BX(8, 0.2, 6), M(0xf4f4f4, 0.6), x, 2, 0);
    B.build(iss); } S.add(iss);

  // ---------------- garden table, pizza, chair, hero ----------------
  const TZ = 0.78, TOPY = 0.75;
  const tableG = new THREE.Group(); { const B = Builder(); const wood = M(0xc89a62, 0.7), cloth = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = (i + j) % 2 ? '#f4f0e8' : '#d8383a'; c.fillRect(i * 16, j * 16, 16, 16); } }), roughness: 0.85 });
    B.add(BX(1.5, 0.06, 0.95), cloth, 0, TOPY, TZ); for (const x of [-0.65, 0.65]) for (const z of [TZ - 0.38, TZ + 0.38]) B.add(CY(0.035, 0.035, TOPY, 8), wood, x, TOPY / 2, z);
    // open pizza box + pizza with one slice missing
    B.add(BX(0.5, 0.03, 0.5), M(0xd8b888, 0.85), -0.45, TOPY + 0.045, TZ + 0.05); B.add(BX(0.5, 0.5, 0.03), M(0xd8b888, 0.85), -0.45, TOPY + 0.3, TZ - 0.21, -0.25);
    const pz = new THREE.CylinderGeometry(0.2, 0.2, 0.025, 32, 1, false, 0.9, Math.PI * 2 - 0.9); B.add(pz, M(0xf2b84a, 0.7), -0.45, TOPY + 0.075, TZ + 0.05);
    for (let i = 0; i < 7; i++) { const a = 1.2 + i * 0.75, r = 0.06 + (i % 3) * 0.04; B.add(CY(0.025, 0.025, 0.01, 12), M(0xb8302a, 0.6), -0.45 + Math.cos(a) * r, TOPY + 0.092, TZ + 0.05 + Math.sin(a) * r); }
    B.add(CY(0.04, 0.03, 0.12, 12), M(0x3a8a4a, 0.2, 0.1), 0.45, TOPY + 0.09, TZ - 0.2); B.add(CY(0.12, 0.12, 0.012, 20), M(0xf4f4f4, 0.4), 0.25, TOPY + 0.04, TZ + 0.1);
    B.build(tableG); } WG.add(tableG);
  // the slice (flies onto Mittens' head)
  const sliceG = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.2, -0.08); sh.quadraticCurveTo(0.23, 0, 0.2, 0.08); sh.lineTo(0, 0); return new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }); })();
  const slice = new THREE.Group(); { const s = new THREE.Mesh(sliceG, M(0xf2b84a, 0.7)); s.rotation.x = -Math.PI / 2; s.position.x = -0.1; slice.add(s); for (const [x, z] of [[0.0, 0.0], [0.07, 0.03], [0.06, -0.035]]) { const p = new THREE.Mesh(CY(0.02, 0.02, 0.01, 10), M(0xb8302a, 0.6)); p.position.set(x, 0.022, z); slice.add(p); } slice.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  S.add(slice);
  const rig = new THREE.Group(); S.add(rig);
  const SEAT = 0.5;
  { const B = Builder(); const w = M(0x8a5a32, 0.7);
    B.add(RB(0.52, 0.06, 0.5, 0.02), w, 0, SEAT - 0.03, 0); for (const x of [-0.22, 0.22]) for (const z of [-0.21, 0.21]) B.add(CY(0.025, 0.025, SEAT - 0.06, 8), w, x, (SEAT - 0.06) / 2, z);
    for (const x of [-0.22, 0.22]) B.add(BX(0.04, 0.6, 0.04), w, x, SEAT + 0.3, -0.23); for (let i = 0; i < 3; i++) B.add(BX(0.46, 0.06, 0.03), w, 0, SEAT + 0.2 + i * 0.17, -0.23);
    B.build(rig); }
  const P = makePerson(THREE, { shirt: 0x2fa0b8, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; rig.add(P.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit); const MS = 0.8;
  // the Pigeon on your roof ridge
  const pig = new THREE.Group(); { const g = M(0x8a8f9a, 0.7), d = M(0x5a5f6a, 0.7);
    const b = new THREE.Mesh(SP(0.16, 16, 12), g); b.scale.set(1, 0.85, 1.35); b.position.y = 0.16; pig.add(b); const hd = new THREE.Mesh(SP(0.085, 14, 10), d); hd.position.set(0, 0.33, 0.14); pig.add(hd);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 8), M(0xe8c070, 0.5)); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.32, 0.24); pig.add(bk);
    for (const sx of [-1, 1]) { const ey = new THREE.Mesh(SP(0.022, 8, 6), M(0xffa020, 0.3)); ey.position.set(sx * 0.05, 0.35, 0.2); pig.add(ey); const pu = new THREE.Mesh(SP(0.012, 6, 5), M(0x111111, 0.3)); pu.position.set(sx * 0.055, 0.35, 0.218); pig.add(pu); }
    const tl = new THREE.Mesh(BX(0.14, 0.03, 0.18), d); tl.position.set(0, 0.16, -0.25); tl.rotation.x = -0.4; pig.add(tl); pig.userData.head = hd; pig.scale.setScalar(1.5); WG.add(pig); }
  pig.position.set(1.6, 8.62, -10.0);

  // ---------------- poses ----------------
  function sitPose(Q) { Q.group.position.set(0, SEAT - 0.75, 0); Q.group.rotation.set(0, 0, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.12); Q.armR.rotation.set(-0.5, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); }
  // hiccup jolt: 0..1 pulse at each hiccup (torso squash + head snap)
  const HICT = [...HOPS.map(h => h[0]), 11.9, 12.2, 12.45, 14.48, 14.72, 14.95, 21.03, 21.2, 21.38, 21.55, 24.08, 24.28, 24.48, 27.98, 28.15, 28.33, 28.5, 31.63, 31.95, 32.9, 36.6];
  const jolt = (t) => { let j = 0; for (const h of HICT) j = Math.max(j, pulse(t, h, 0.22)); return j; };
  const zoomAt = (t) => smooth(V.stare - 0.05, V.stare + 0.12, t) * (1 - smooth(V.w7 - 0.3, V.w7 - 0.08, t));

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.25; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.24, contrast: 1.05, voff: 0, bloom: 0.25, bloomThreshold: 0.9, vignette: 0.32, dof: 0 };
    const alt = altAt(tt); const base = Math.max(0, alt - 2); const hy = alt - base; out.alt = alt; out.n = hicN(tt); out.h = shownH(tt);
    const SPACE = alt > 60000, HIGH = alt > 5000 && !SPACE, CLOUD = alt > 400 && alt <= 5000;
    WG.position.y = -base; WG.visible = alt < 6000;
    // ---------- hero ----------
    const j = jolt(tt); rig.position.set(0, hy + 0.0, 0); rig.rotation.set(0.04 * Math.sin(tt * 1.3) * (alt > 2 ? 1 : 0), 0, 0.05 * Math.sin(tt * 0.9) * (alt > 2 ? 1 : 0) + (tt > 33 ? 0.22 * Math.sin(tt * 2.3) : 0));
    sitPose(P); P.torso.scale.set(1 + 0.08 * j, 1 - 0.1 * j, 1); P.headPivot.rotation.x = -0.35 * j;
    const air = alt > 0.3 || tt > K[0][0];
    if (air) { const up = tt > K[0][0] ? 1 : 0.6; P.armL.rotation.set(-2.5 * up - 0.3 * j, 0, -0.5 - 0.15 * Math.sin(tt * 9)); P.armR.rotation.set(-2.5 * up - 0.3 * j, 0, 0.5 + 0.15 * Math.sin(tt * 9 + 1)); P.legL.rotation.x = -1.45 + 0.25 * Math.sin(tt * 7); P.legR.rotation.x = -1.45 + 0.25 * Math.sin(tt * 7 + 2); }
    else if (tt < 5.62) { P.armR.rotation.set(-1.25, 0, 0.12); } // holding the slice
    let face;
    if (tt < 3.2) face = { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0, 0.2] };
    else if (tt < 5.6) face = { brows: 'worried', eyes: 1.15, mouth: j > 0.2 ? 'o' : 'flat', look: [0, 0.2] };
    else if (tt < 11.9) face = { brows: 'up', eyes: 1.35, mouth: 'o', look: [0.3, 0.5] };
    else if (tt < V.w6) face = { brows: 'up', eyes: 1.45, mouth: 'open', open: 1.4, look: [0, -0.6] };
    else if (tt < V.w7) face = { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.8, -0.2] };
    else if (tt < V.w9) face = { brows: 'worried', eyes: 1.3, mouth: 'o', look: [-0.5, 0.2] };
    else if (tt < V.w11) face = { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.2, look: [0, -0.5] };
    else face = { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.4, 0.4] };
    if (j > 0.3) { face.mouth = 'o'; face.eyes = 1.5; }
    setFace(P, face); life(P, tt, 0.5);
    rig.updateMatrixWorld(true);
    // ---------- the slice + Mittens ----------
    let mp = new THREE.Vector3(), mry = -0.5, mm = 'sleepy', ms = MS; const tableTop = TOPY - base;
    const LAP = 10.25, OFF = V.hic;
    if (tt < LAP) { mp.set(0.55, tableTop + 0.03, TZ + 0.1); mm = tt < 3.25 ? 'sleepy' : tt < 5.62 ? 'unimpressed' : tt < 6.4 ? 'shock' : tt < 8.75 ? 'annoyed' : 'shock';
      if (tt > 8.75 && tt < 9.3) mp.y += Math.sin((tt - 8.75) / 0.55 * Math.PI) * 0.25; }
    else if (tt < OFF) { const u = smooth(LAP, LAP + 0.5, tt); const lap = new THREE.Vector3(0.02, hy + SEAT + 0.22, 0.32); const from = new THREE.Vector3(0.55, tableTop + 0.03, TZ + 0.1); mp.copy(from).lerp(lap, u); mp.y += Math.sin(u * Math.PI) * 0.5; mry = lerp(-0.5, 0.1, u);
      mm = tt < 12.0 ? 'unimpressed' : tt < 14.4 ? 'scared' : tt < V.w6 ? 'shock' : 'unimpressed'; if (u >= 1) { mp.copy(lap); mp.y += 0.03 * j; } }
    else { const u = smooth(OFF, OFF + 0.25, tt); const lap = new THREE.Vector3(0.02, hy + SEAT + 0.22, 0.32), side = new THREE.Vector3(0.78, hy + 0.95 + 0.06 * Math.sin(tt * 2.2), 0.45); mp.copy(lap).lerp(side, smooth(V.w7 - 0.2, V.w7 + 0.6, tt)); mp.y += 0.06 * pulse(tt, OFF, 0.25) + 0.04 * j;
      mry = 0.15; mm = tt < V.w7 ? 'unimpressed' : tt < V.w8 ? 'annoyed' : tt < V.w9 ? 'shock' : tt < V.w11 ? 'scared' : 'smug'; mit.rotation.z = 0.1 * Math.sin(tt * 1.4) + (tt > 33 ? 0.35 * Math.sin(tt * 2.6) : 0); if (tt > 33) mp.y += 0.12 * Math.sin(tt * 3.1); }
    const z = zoomAt(tt);
    mit.position.copy(mp); mit.rotation.set(0, mry, mit.rotation.z || 0); mit.scale.setScalar(ms);
    setCatFace(mit, z > 0 ? 'unimpressed' : mm, 0.3); catLife(mit, tt, z > 0 ? 0.15 : 1.1); MC.headPivot.rotation.set(0, z > 0 ? 0.25 : 0.25 * Math.sin(tt * 0.8), 0);
    MC.legs.forEach((l, i) => l.rotation.x = (tt > LAP && tt < LAP + 0.5) ? -0.9 : (tt > V.w7 ? 0.35 * Math.sin(tt * 6 + i) : 0));
    mit.updateMatrixWorld(true);
    // slice: in your hand -> flips at hic 5 -> lands on Mittens' head and stays there
    const FL0 = 5.65, FL1 = 6.35;
    if (tt < FL0) { P.armR.userData.end?.getWorldPosition(tv); if (!P.armR.userData.end) P.armR.getWorldPosition(tv); slice.position.copy(tv).add(v.set(0.02, 0.02, 0.08)); slice.rotation.set(0.2, -Math.PI / 2, 0); }
    else { MC.head.getWorldPosition(tv2); const topM = tv2.clone().add(v.set(0, 0.17 * MS, 0)); if (tt < FL1) { const u = (tt - FL0) / (FL1 - FL0); const a = new THREE.Vector3(0.18, hy + 1.05, 0.35); slice.position.copy(a).lerp(topM, u); slice.position.y += Math.sin(u * Math.PI) * 0.6; slice.rotation.set(u * Math.PI * 2.0, -Math.PI / 2 + u, u * 1.5); }
      else { slice.position.copy(topM); slice.rotation.set(0.55, mry + 0.6, -0.12); } }
    // ---------- the Pigeon ----------
    pig.rotation.set(0, -0.3 + (tt > 12.4 ? 0.5 * smooth(12.3, 12.6, tt) : 0.2 * Math.sin(tt * 2)), 0); pig.userData.head.position.y = 0.33 + 0.03 * Math.abs(Math.sin(tt * 5)); pig.position.y = 8.62 + (tt > 12.6 && tt < 13.2 ? Math.sin((tt - 12.6) / 0.6 * Math.PI) * 0.4 : 0);
    // ---------- church bell swings when you pass ----------
    bell.rotation.z = Math.sin(tt * 6) * 0.5 * smooth(14.6, 15.0, tt) * (1 - smooth(18, 19, tt));
    // ---------- clouds, deck, plane, space ----------
    clouds.visible = alt > 200 && alt < 6000;
    deck.visible = HIGH; deck.position.set(0, -700, 0); deckT.offset.x = tt * 0.004;
    plane.visible = HIGH && tt > 23.5 && tt < 28.4; { const px = 4.2 - (Math.min(tt, 25.3) - 24.08) * 1.3; plane.position.set(px, 2.0, -8.6); plane.rotation.set(0, 0, 0.01 * Math.sin(tt)); }
    PL.shade.position.y = lerp(0.98, 0.45, smooth(26.4, 26.9, tt)); PL.unb.rotation.y = tt > 25.9 && tt < 26.9 ? 0.3 : 0; PL.filmer.rotation.y = -0.2 + 0.1 * Math.sin(tt * 2);
    earth.visible = starsG.visible = SPACE; iss.visible = SPACE;
    // ---------- sky / fog / light by altitude ----------
    const kH = smooth(300, 9000, alt), kS = smooth(40000, 150000, alt);
    const zc = zenDay.clone().lerp(zenHigh, kH).lerp(zenSp, kS), hc = horDay.clone().lerp(horHigh, kH).lerp(horSp, kS); sky.material.uniforms.zen.value.copy(zc); sky.material.uniforms.hor.value.copy(hc);
    S.fog.color.copy(hc); S.fog.near = SPACE ? 1e6 : alt < 40 ? 60 : alt < 400 ? 250 : alt < 5000 ? 1600 : 1500; S.fog.far = SPACE ? 2e6 : alt < 40 ? 700 : alt < 400 ? 2200 : alt < 5000 ? 9000 : 9000;
    hemi.intensity = SPACE ? 0.55 : 1.0; sunL.color.set(SPACE ? 0xffffff : kH > 0.5 ? 0xfff0d8 : 0xffd29a); sunL.intensity = SPACE ? 3.2 : HIGH ? 1.9 : 2.8;
    // ---------- camera ----------
    const C = camAt(tt, hy, alt);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (z > 0) { MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(Math.sin(mry) * 1.3, 0.08, Math.cos(mry) * 1.3)); cam.position.lerp(fpos, z); cam.lookAt(C.look.clone().lerp(tv, z)); cam.fov = lerp(C.fov, 30, z); }
    cam.near = 0.05; cam.far = SPACE ? 12000 : alt > 400 ? 30000 : 6000; cam.updateProjectionMatrix();
    sky.scale.setScalar(cam.far * 0.8); sky.position.copy(cam.position); starsG.position.copy(cam.position);
    // Earth stand-in: real direction and angular size, scaled by KS toward the camera
    if (SPACE) { const cW = new THREE.Vector3(0, -base - RE, 0); const d = cW.sub(cam.position); earth.position.copy(cam.position).addScaledVector(d, KS); earth.rotation.y = 2.2 + tt * 0.01 + Math.max(0, tt - 32) * 0.03 + Math.pow(Math.max(0, tt - 33), 1.3) * 0.1; earth.rotation.x = 0.3 + Math.max(0, tt - 33) * 0.03;
      // the ISS: you pass it while climbing through 420 km (shown compressed so it can be seen)
      const dy = (ISS_ALT - alt) * 0.002; iss.position.set(-20 + (tt - 32.5) * 4, hy + dy, -120); iss.rotation.set(0.2, 0.4 + tt * 0.02, 0.1); iss.visible = Math.abs(dy) < 900; }
    const look = C.look; const dd = cam.position.distanceTo(look);
    const shy = Math.max(6, Math.min(dd * 1.4, 60)); sunL.position.copy(look).addScaledVector(sunDir, shy * 3); sunL.target.position.copy(look); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    faceL.position.copy(cam.position).lerp(rig.position.clone().add(v.set(0, 1.3, 0)), 0.4).add(v.set(0, 0.5, 0)); faceL.intensity = 3.0;
    out.scene = S; out.camera = cam; out.zoom = z; out.space = alt > 300; out.focus = z > 0.5 ? mit : P.group;
    out.shake = 0.05 * pulse(tt, 5.62, 0.4) + 0.06 * pulse(tt, 8.75, 0.4) + 0.08 * pulse(tt, 11.9, 0.5) + 0.06 * pulse(tt, 14.48, 0.5) + 0.06 * pulse(tt, 21.03, 0.5) + 0.06 * pulse(tt, 24.08, 0.5) + 0.07 * pulse(tt, 27.98, 0.6) + 0.07 * pulse(tt, 31.63, 0.6) + 0.07 * pulse(tt, 36.6, 0.6) + 0.02 * pulse(tt, 3.25, 0.2) + 0.02 * pulse(tt, 4.45, 0.2);
    if (HIGH) { out.exposure = 0.88; out.contrast = 1.12; } if (SPACE) { out.exposure = 1.05; out.vignette = 0.25; out.bloom = 0.35; }
    return out;
  }
  // camera keys per shot (local coords; the hero rig is at (0, hy, 0))
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  function camAt(tt, hy, alt) {
    const g1 = { pos: V3(-0.3, 1.6, 3.9), look: V3(0.05, 1.0, 0.3), fov: 46 };
    const g2 = { pos: V3(2.0, 1.75, 5.0), look: V3(0.0, 1.3 + 0.5 * hy, 0.2), fov: 50 };
    const up = { pos: V3(6.5, hy + 0.9, 9.0), look: V3(0.0, hy - 0.1, -1.0), fov: 50 };
    const ch = { pos: V3(4.2, hy + 1.7, 6.2), look: V3(-0.3, hy - 0.2, -1.2), fov: 54 };
    const tw = { pos: V3(1.7, hy + 2.0, 3.0), look: V3(0.3, hy + 1.1, 0), fov: 46 };
    const cl = { pos: V3(2.2, hy + 4.2, 4.6), look: V3(0, hy - 0.6, -2.0), fov: 54 };
    const pl = { pos: V3(1.6, hy + 1.85, 5.6), look: V3(0.45, hy + 0.9, -3.0), fov: 54 };
    const sp = { pos: V3(1.9, hy + 2.2, 4.8), look: V3(0.0, hy + 0.2, -3.5), fov: 54 };
    let r;
    if (tt < 8.6) r = g1;
    else if (tt < 11.85) r = mix(g1, g2, smooth(8.6, 9.1, tt));
    else if (tt < 14.45) r = mix(g2, up, smooth(11.85, 12.6, tt));
    else if (tt < V.w6) r = mix(up, ch, smooth(14.45, 15.3, tt));
    else if (tt < V.w7) r = mix(ch, tw, smooth(V.w6 - 0.1, V.w6 + 0.6, tt));
    else if (tt < V.w8) r = mix(tw, cl, smooth(V.w7, V.w7 + 0.8, tt));
    else if (tt < V.w9 && tt <= 25.3) r = mix(cl, pl, smooth(V.w8 - 0.1, V.w8 + 0.5, tt));
    else if (tt < V.w9 && tt > 25.3) { const wx = plane.position.x; const ws = { pos: V3(1.25, hy + 1.3, 3.6), look: V3(wx - 1.0, 2.5, -6.6), fov: 46 }; r = mix(pl, ws, smooth(25.3, 25.9, tt) * (1 - smooth(27.5, 27.95, tt))); }
    else { r = mix(pl, sp, smooth(V.w9, V.w9 + 0.9, tt)); const k = Math.max(0, tt - 32.0); const a = -(0.12 * k + 0.006 * k * k); const dx = r.pos.x, dz = r.pos.z; r.pos.x = dx * Math.cos(a) + dz * Math.sin(a); r.pos.z = -dx * Math.sin(a) + dz * Math.cos(a); r.pos.y += 0.05 * k; r.pos.multiplyScalar(1 + 0.05 * k - 0.09 * Math.sin(k * 2.6)); r.pos.y += 0.35 * Math.sin(k * 3.1); r.pos.y += hy * 0; r.look.set(0.45, hy + 0.75 - 0.03 * k, 0); }
    return { pos: r.pos.clone(), look: r.look.clone(), fov: r.fov };
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 640) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0], clamp(p[1], minY, 1650), txt, t - a, { dur: b - a, size }); };
  const fmtH = (x) => x < 1 ? `${Math.round(x * 100)} cm` : x < 20 ? `${(Math.round(x * 10) / 10).toString()} m` : x < 1000 ? `${Math.round(x)} m` : x < 20000 ? `${(x / 1000).toFixed(1)} km` : `${Math.round(x / 1000)} km`;
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF EVERY HICCUP WAS', size: 76 }, { text: 'TWICE AS STRONG?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.55, y: 0.1 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    if (t > 2.6 && st.zoom < 0.3 && st.n > 0) drawSideCounter(ctx, W, 1920, { label: `HICCUP #${st.n}`, value: fmtH(st.h), note: 'HEIGHT', y: 1920 * 0.25 });
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera;
    for (const [a, b] of [[5.62, 6.3], [8.75, 9.5], [11.9, 12.6], [14.48, 15.1], [21.03, 21.7], [24.08, 24.7], [27.98, 28.6], [31.63, 32.3], [36.6, 37.3]]) bubAt(ctx, P.head, camO, 'HIC!', tt, a, b, 46, 0.42);
    bubAt(ctx, pig.userData.head, camO, 'COO?!', tt, 12.7, 14.2, 40, 0.25);
    bubAt(ctx, PL.filmer, camO, 'NOBODY WILL BELIEVE THIS', tt, 24.9, 26.3, 30, 0.35);
    bubAt(ctx, mit, camO, 'hic.', tt, V.hic, V.hic + 0.55, 30, 0.55);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
