import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, makeCatCam, makeEarth, makeBurst, softTex, setFace, life, drawTitleTimed, drawBubble, stars, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 2 episode: "What if Mittens and a lion doubled every minute?"  TYPE DUEL (plan_december 'mittens-vs-lion'), OPENING TEST A (already happening).
// PLACE: the lion enclosure of a small town zoo at golden hour (new: no zoo before). Frame 0: the fight is on - Mittens hisses through
// the fence, the lion roars, both are already swelling and the scoreboard is rolling.
// Both double in height every minute: Mittens 0.25 m x 2^m, the lion 1.2 m x 2^m. Minute 1: the lion steps over the fence, Mittens
// goes for the real prize: YOUR ICE CREAM (shout = comment moment + boom zoom). Minute 4: the lion is six floors tall, its tail flips the
// ice-cream van (the Unbothered Person keeps eating his sandwich). TWIST: both double, so the lion always stays ~5x taller... so Mittens
// climbs onto its head (crown moves to Mittens, 'CHECKMATE.'). Minute 13: 11.9 km, Mittens swats a jet like a fly. Cut to space:
// minute 19, 760 km, higher than the Space Station. Mittens wins, still licking your ice cream.
// Cast: THE UNBOTHERED PERSON (bench, sandwich) + THE PIGEON (fence rail, 'COO?!', then judges from the bench).
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const T = { w0: 0.05, w1: 2.75, w2: 7.98, w3: 10.25, w4: 12.7, w4s: 15.4, w5: 16.7, w6: 19.35, w7: 21.55, w8: 25.05, w9: 27.6, w10: 30.75, w11: 33.45, w12: 36.0 };
const TOT = 38.6;
// Dec 2 retention rule (first reward by ~5 s): video time tv -> scene time ts. The setup stretch ts 2.75-10.2 plays in tv 2.75-6.55; after it everything is 3.65 s earlier.
const WA = 2.75, WB = 6.55, WS = 10.2, DT = WS - WB; const TOTV = +(TOT - DT).toFixed(2);
const warp = (tv) => tv <= WA ? tv : tv <= WB ? WA + (tv - WA) * (WS - WA) / (WB - WA) : tv + DT;
const CUT = 30.72;               // scene A (metres) -> scene B (space, km)
const ONTOP = 26.55;             // Mittens lands on the lion's head
// doubling count m vs video time (continuous growth, fast rolls at the step lines)
const MK = [[0, 0], [10.4, 1.0], [12.6, 1.12], [16.75, 1.5], [18.0, 4.0], [21.5, 4.35], [25.0, 4.8], [27.4, 5.6], [27.75, 5.7], [29.0, 13.0], [30.72, 13.4], [30.8, 13.5], [32.1, 19.0], [36.0, 19.9], [38.6, 20.6]];
function mAt(t) { if (t <= 0) return 0; for (let i = 1; i < MK.length; i++) if (t <= MK[i][0]) { const [a, la] = MK[i - 1], [b, lb] = MK[i]; const u = (t - a) / (b - a); const fast = lb - la > 2; return lerp(la, lb, fast ? smooth(0, 1, u) : u); } return MK[MK.length - 1][1]; }
const HM = 0.25, HL = 1.2;       // real heights (m) at minute 0
const CAT_TOP = 0.58;            // makeCat: top of the head at scale 1
const kM = HM / CAT_TOP, kL = HL / CAT_TOP;
export { TOT };

export async function create({ THREE, W, H }) {
  const R = rng(1202);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const glowT = softTex(THREE, 128);
  const ADD = (c, o = 1) => new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o, fog: false });
  await document.fonts.ready;

  // ---------------- the lion (our own toy lion: the Mittens body plan in tawny + a big mane + tail tuft) ----------------
  function makeLion() { const L = makeCat(THREE, 0xdcae64); const C = L.userData.cat;
    const mane = new THREE.Mesh(SP(0.17, 28, 20), M(0x8a4a1c, 0.9)); mane.scale.set(1.38, 1.32, 0.62); mane.position.set(0, 0.05, -0.05); C.headPivot.add(mane);
    const mane2 = new THREE.Mesh(SP(0.15, 24, 16), M(0xa8602a, 0.9)); mane2.scale.set(1.3, 1.22, 0.55); mane2.position.set(0, 0.04, 0.0); C.headPivot.add(mane2);
    const tuft = new THREE.Mesh(SP(0.055, 14, 10), M(0x6a3a18, 0.9)); tuft.position.y = 0.2; C.tailMesh.add(tuft);
    C.mouthO.scale.set(1.6, 1.8, 0.4); L.traverse(o => { if (o.isMesh) o.castShadow = true; }); return L; }

  // =====================================================================================================
  // SCENE A (metres): the zoo, the town, the clouds, cruising height
  // Layout: fence along x at z = -0.45 (visitor side z > -0.45). The lion stands behind it facing +z, Mittens in front facing it.
  // The duel group D is anchored at the lion's rear P0 and scaled 2^m, so the lion's head comes over the fence and Mittens is pushed back.
  // =====================================================================================================
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 4e6);
  const sky = makeSkyDome(THREE, 0x3f86dc, 0xffd6a0, [-0.55, 0.32, 0.75]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x7a7050, 1.0); S.add(hemi);
  const sunDir = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();
  const sunL = new THREE.DirectionalLight(0xffd6a0, 2.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 4, 6, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0xffd6a8, 60, 600);
  // ground: big patchwork land (reads as fields + towns from the sky), zoo lawn on top
  const landT = canvasTex(1024, 1024, (c, w, h) => { const r = rng(5); c.fillStyle = '#7aa04a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 110; c.fillStyle = ['#8fb055', '#a8b860', '#6f9a42', '#c8b870', '#5f8a3a', '#9aa85a'][Math.floor(r() * 6)]; c.save(); c.translate(x, y); c.rotate(r() * 0.4); c.fillRect(-s / 2, -s / 3, s, s * 0.66); c.restore(); }
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, s = 14 + r() * 40; c.fillStyle = 'rgba(200,170,150,0.9)'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(230,220,200,0.6)'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(r() * w, 0); c.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.7, r() * w, h); c.stroke(); }
    c.strokeStyle = '#4a7ab0'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, h * 0.62); c.bezierCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.85, w, h * 0.7); c.stroke(); });
  landT.wrapS = landT.wrapT = THREE.RepeatWrapping; landT.repeat.set(400, 400);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(1.6e6, 1.6e6), new THREE.MeshStandardMaterial({ map: landT, roughness: 1 })); land.rotation.x = -Math.PI / 2; land.position.y = -0.02; land.receiveShadow = true; land.name = 'land'; S.add(land);
  const grassT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6aa844'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${60 + r() * 60},${130 + r() * 60},${40 + r() * 30},0.6)`; c.fillRect(r() * w, r() * h, 2, 5); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(160, 160);
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(800, 64), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.0; lawn.receiveShadow = true; lawn.name = 'lawn'; S.add(lawn);
  // enclosure sand + visitor path
  const sandT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e0c48a'; c.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${190 + r() * 50},${160 + r() * 40},${100 + r() * 30},0.7)`; c.fillRect(r() * w, r() * h, 3, 3); } });
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(10, 6);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshStandardMaterial({ map: sandT, roughness: 1 })); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.01, -9.5); s.receiveShadow = true; S.add(s);
    const pT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8c8a8'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${170 + r() * 50},${160 + r() * 40},${140 + r() * 30},0.7)`; c.fillRect(r() * w, r() * h, 4, 4); } }); pT.wrapS = pT.wrapT = THREE.RepeatWrapping; pT.repeat.set(20, 2);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 3.2), new THREE.MeshStandardMaterial({ map: pT, roughness: 1 })); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.012, 1.3); p.receiveShadow = true; S.add(p); }
  // fence (wooden posts + 2 rails); the middle section breaks at minute 1
  const fenceFixed = new THREE.Group(), fenceBreak = new THREE.Group(); S.add(fenceFixed, fenceBreak);
  { const B = Builder(), B2 = Builder(); const wood = M(0x8a5a32, 0.8), wood2 = M(0xa86e3e, 0.8);
    for (let x = -14; x <= 14; x += 1.4) { const br = Math.abs(x) < 1.5; (br ? B2 : B).add(RB(0.1, 1.05, 0.1, 0.02), wood, x, 0.52, -0.45); }
    for (let x0 = -14; x0 < 14; x0 += 1.4) { const br = Math.abs(x0 + 0.7) < 1.5; for (const y of [0.45, 0.9]) (br ? B2 : B).add(RB(1.45, 0.08, 0.05, 0.02), wood2, x0 + 0.7, y, -0.42); }
    B.build(fenceFixed); B2.build(fenceBreak); }
  // zoo sign
  const signT = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#2f5a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8d8a0'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#ffe8b0'; c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LIONS', w / 2, h / 2 + 3); });
  { const g = new THREE.Group(); const p = new THREE.Mesh(CY(0.04, 0.04, 1.5, 8), M(0x6a4a2a)); p.position.y = 0.75; g.add(p); const s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.03), [M(0x2f5a3a), M(0x2f5a3a), M(0x2f5a3a), M(0x2f5a3a), new THREE.MeshStandardMaterial({ map: signT }), M(0x2f5a3a)]); s.position.y = 1.45; s.castShadow = true; g.add(s); g.position.set(-1.6, 0, -0.3); g.rotation.y = 0.25; S.add(g); }
  // enclosure rocks + acacia, zoo trees, benches, lamp posts
  { const B = Builder(); const rock = M(0xb8a088, 0.9), rock2 = M(0xa08a70, 0.9);
    for (const [x, z, s] of [[-3.5, -5, 1.4], [-2.2, -6.2, 0.9], [4.2, -6.5, 1.8], [5.6, -4.6, 0.8], [-6, -8, 2.2], [7, -9, 2.6]]) { B.add(new THREE.DodecahedronGeometry(s, 1), rock, x, s * 0.45, z, 0, x, 0, [1.3, 0.7, 1]); B.add(new THREE.DodecahedronGeometry(s * 0.6, 1), rock2, x + s * 0.6, s * 0.3, z + 0.3, 0, z, 0, [1.2, 0.8, 1]); }
    const trunk = M(0x6a4a2a, 0.9), leafA = M(0x6a9a3a, 0.85), leafB = M(0x4f8a34, 0.85);
    B.add(CY(0.12, 0.2, 3.2, 8), trunk, -4.5, 1.6, -9.5); B.add(SP(1.0, 16, 10), leafA, -4.5, 3.4, -9.5, 0, 0, 0, [2.4, 0.45, 2.0]);
    for (const [x, z] of [[-9, 3.5], [-12, -2], [9.5, 3.2], [13, -1.5], [-7.5, 6], [8, 7], [-16, 5], [16, 4]]) { B.add(CY(0.12, 0.16, 2.2, 8), trunk, x, 1.1, z); B.add(SP(1.2, 14, 10), (x > 0 ? leafA : leafB), x, 2.9, z); B.add(SP(0.8, 12, 8), leafA, x + 0.6, 3.4, z + 0.3); }
    for (const x of [-5.5, 3.0]) { B.add(BX(1.5, 0.07, 0.42), M(0x8a5a3a, 0.7), x, 0.46, 3.2); B.add(BX(1.5, 0.38, 0.06), M(0x8a5a3a, 0.7), x, 0.72, 3.42); for (const dx of [-0.6, 0.6]) B.add(BX(0.06, 0.46, 0.4), M(0x2a2a30, 0.5, 0.4), x + dx, 0.23, 3.2); }
    for (const x of [-7, 7]) { B.add(CY(0.04, 0.05, 3.0, 8), M(0x2a2a30, 0.5, 0.4), x, 1.5, 2.9); B.add(SP(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffd080, emissiveIntensity: 0.6 }), x, 3.05, 2.9); }
    B.build(S); }
  // bench for THE UNBOTHERED PERSON (near the ice-cream van, right of the lion)
  { const B = Builder(); B.add(BX(1.5, 0.07, 0.42), M(0x8a5a3a, 0.7), 6.2, 0.46, -2.6); B.add(BX(1.5, 0.38, 0.06), M(0x8a5a3a, 0.7), 6.2, 0.72, -2.82); for (const dx of [-0.6, 0.6]) B.add(BX(0.06, 0.46, 0.4), M(0x2a2a30, 0.5, 0.4), 6.2 + dx, 0.23, -2.6); B.build(S); }
  // the ice-cream van 'GELATO' (flipped by the tail at minute 4)
  const vanT = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#fbe9f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8508a'; c.font = `900 54px ${FS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GELATO', w / 2, h / 2 + 3); });
  const van = new THREE.Group(); { const B = Builder(); const body = M(0xfbe9f0, 0.4), pink = M(0xe8508a, 0.5), tyre = M(0x1a1a1a, 0.8), glass = M(0x3a4a5a, 0.15, 0.3);
    B.add(RB(4.2, 2.1, 2.0, 0.25), body, 0, 1.45, 0); B.add(RB(1.2, 1.2, 1.9, 0.2), body, 2.4, 1.0, 0); B.add(BX(0.05, 0.8, 1.6), glass, 3.0, 1.35, 0); B.add(BX(4.25, 0.25, 2.05), pink, 0, 0.62, 0);
    for (const x of [-1.4, 2.2]) for (const z of [-0.95, 0.95]) B.add(CY(0.38, 0.38, 0.28, 18), tyre, x, 0.38, z, Math.PI / 2, 0, 0);
    B.add(BX(2.0, 0.9, 0.05), glass, -0.3, 1.75, 1.01); B.add(CY(0.32, 0.05, 0.7, 14), M(0xd8a060, 0.7), -1.6, 3.1, 0); B.add(SP(0.42, 16, 12), M(0xffb0d0, 0.6), -1.6, 3.55, 0); B.build(van);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshStandardMaterial({ map: vanT, roughness: 0.6 })); sg.position.set(-0.3, 2.65, 1.02); van.add(sg); }
  van.position.set(9.5, 0, -6.0); van.rotation.y = 0.35; S.add(van);
  // town around the zoo: varied warm town houses (instanced boxes + roofs), rings out to ~2 km
  { const N = 1400; const boxG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), roofG = new THREE.ConeGeometry(0.75, 0.5, 4, 1).rotateY(Math.PI / 4).translate(0, 0.25, 0);
    const hb = new THREE.InstancedMesh(boxG, new THREE.MeshStandardMaterial({ roughness: 0.85 }), N), hr = new THREE.InstancedMesh(roofG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N); hb.castShadow = hb.receiveShadow = hr.castShadow = true;
    const wc = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8].map(c => new THREE.Color(c)), rc = [0xb5523a, 0xa85a40, 0x9a4a36, 0xc0683a].map(c => new THREE.Color(c)); const r = rng(77); let n = 0;
    while (n < N) { const a = r() * Math.PI * 2, d = 40 + Math.pow(r(), 0.7) * 1800; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > -40 && Math.abs(x) < 120 + 0.6 * z) continue; const w = 7 + r() * 8, dp = 8 + r() * 6, h = 7 + r() * 12;
      m4.compose(v.set(x, 0, z), q.setFromEuler(e.set(0, Math.round(r()) * Math.PI / 2 + (r() - 0.5) * 0.1, 0)), sc.set(w, h, dp)); hb.setMatrixAt(n, m4); hb.setColorAt(n, wc[Math.floor(r() * wc.length)]);
      m4.compose(v.set(x, h, z), q, sc.set(w * 1.05, 3 + r() * 2, dp * 1.05)); hr.setMatrixAt(n, m4); hr.setColorAt(n, rc[Math.floor(r() * rc.length)]); n++; }
    S.add(hb, hr); }
  // clouds: soft white puffs 1.5-3.5 km up
  const cloudM = new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const cloudG = new THREE.Group(); S.add(cloudG); { const r = rng(31); for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = 1500 + Math.pow(r(), 0.6) * 90000; const cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = 1800 + r() * 1500;
      for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(cloudM); const sz = 1200 + r() * 2200; s.scale.set(sz * 1.6, sz, 1); s.position.set(cx + (r() - 0.5) * sz, cy + (r() - 0.5) * 300, cz + (r() - 0.5) * sz); cloudG.add(s); } } }
  // the duel group (anchored at the lion's rear)
  const P0 = new THREE.Vector3(0.2, 0, -2.1);
  const D = new THREE.Group(); D.position.copy(P0); S.add(D);
  const lion = makeLion(); lion.rotation.order = 'YXZ'; lion.scale.setScalar(kL); lion.position.set(0, 0, 0.26 * kL); D.add(lion); const LC = lion.userData.cat;
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; mit.scale.setScalar(kM); D.add(mit); const MC = mit.userData.cat;
  const MIT0 = new THREE.Vector3(0.0, 0, 1.95);  // Mittens' spot in front of the lion (local)
  const HEADTOP = new THREE.Vector3(0, 0.555 * kL, (0.26 + 0.27) * kL); // top of the lion's head (local, between the ears)
  // the ice cream (pink scoop on a cone): world-scale fixed (it does not grow)
  const cone = new THREE.Group(); { const c = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 14).rotateX(Math.PI), M(0xd8a060, 0.7)); c.position.y = -0.04; cone.add(c); const s = new THREE.Mesh(SP(0.038, 14, 10), M(0xff9ac8, 0.55)); s.position.y = 0.025; cone.add(s); const s2 = new THREE.Mesh(SP(0.03, 12, 8), M(0xfff0d0, 0.55)); s2.position.set(0.01, 0.06, 0); cone.add(s2); } S.add(cone);
  // characters
  const P = makePerson(THREE, { shirt: 0x2bb3b1, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; S.add(P.group);
  const ub = makePerson(THREE, { shirt: 0x7a4fd0, pants: 0xf2e3c6, hair: 0xd9d4cc, skin: 0xd8a47e, shoe: 0x3a2a1e, seed: 21, hairStyle: 'bald' }); S.add(ub.group);
  const sandwich = new THREE.Group(); { const b1 = new THREE.Mesh(RB(0.16, 0.035, 0.1, 0.015), M(0xe0b070, 0.7)); b1.position.y = -0.03; sandwich.add(b1); const l = new THREE.Mesh(BX(0.17, 0.02, 0.11), M(0x5fae44, 0.7)); sandwich.add(l); const b2 = b1.clone(); b2.position.y = 0.03; sandwich.add(b2); } S.add(sandwich);
  const pigeon = new THREE.Group(); { const gm = M(0x8d94a0, 0.6), nk = M(0x5f8a7a, 0.4, 0.3); const b = new THREE.Mesh(SP(0.13, 18, 14), gm); b.scale.set(0.85, 0.8, 1.25); b.position.y = 0.14; pigeon.add(b);
    const h = new THREE.Mesh(SP(0.07, 16, 12), nk); h.position.set(0, 0.29, 0.12); pigeon.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 8).rotateX(Math.PI / 2), M(0xe8b040, 0.5)); bk.position.set(0, 0.28, 0.2); pigeon.add(bk);
    for (const sx of [-1, 1]) { const ey = new THREE.Mesh(SP(0.016, 8, 6), M(0xff6a20, 0.3)); ey.position.set(sx * 0.045, 0.31, 0.16); pigeon.add(ey); const wg = new THREE.Mesh(SP(0.1, 12, 8), M(0x6f7684, 0.6)); wg.scale.set(0.3, 0.6, 1.2); wg.position.set(sx * 0.1, 0.15, -0.02); pigeon.add(wg); pigeon.userData['w' + sx] = wg; }
    pigeon.scale.setScalar(0.75); pigeon.traverse(o => { if (o.isMesh) o.castShadow = true; }); } S.add(pigeon);
  // the jet Mittens swats (drawn ~8x real size so it reads next to a 2-km cat)
  const jet = new THREE.Group(); { const B = Builder(); const wh = M(0xf6f6f2, 0.35, 0.2), bl = M(0x1d5f99, 0.4);
    B.add(new THREE.CapsuleGeometry(2.0, 32, 8, 16).rotateZ(Math.PI / 2), wh, 0, 0, 0); B.add(RB(10, 0.5, 34, 0.2), M(0x9aa3ad, 0.4), 0, -0.6, 0); B.add(RB(3, 5, 0.6, 0.2), bl, -15, 3.5, 0); B.add(RB(4, 0.4, 13, 0.15), wh, -15, 0.5, 0); B.add(RB(28, 0.6, 0.2, 0.1), bl, 0, 0.4, 2.02); B.add(RB(28, 0.6, 0.2, 0.1), bl, 0, 0.4, -2.02); B.build(jet); }
  jet.scale.setScalar(18); S.add(jet);
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(6, 18, 1, 10, 1, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false })); S.add(trail);
  // effects
  const splinters = makeBurst(THREE, 70, { seed: 3, origin: (r) => [(r() - 0.5) * 2.4, 0.3 + r() * 0.7, -0.45], dir: (r) => { const a = r() * 6.28; return [Math.cos(a) * 0.6, 0.7 + r() * 0.6, 0.5 + Math.sin(a) * 0.4]; }, speed: [1.5, 3.5], life: [0.6, 1.2], gravity: 9.8, size: 5, color: 0x8a5a32, opacity: 1, square: true }); S.add(splinters);
  const dust = makeBurst(THREE, 90, { seed: 6, origin: (r) => [(r() - 0.5) * 2, 0.2 + r() * 0.4, -0.3 + (r() - 0.5) * 1], dir: (r) => { const a = r() * 6.28; return [Math.cos(a), 0.15 + r() * 0.3, Math.sin(a)]; }, speed: [1, 2.5], life: [0.8, 1.6], drag: 1.5, size: 26, color: 0xe8d8b8, opacity: 0.7 }); S.add(dust);
  const vanDust = makeBurst(THREE, 110, { seed: 9, origin: (r) => [9.5 + (r() - 0.5) * 5, 0.3 + r(), -6 + (r() - 0.5) * 3], dir: (r) => { const a = r() * 6.28; return [Math.cos(a), 0.2 + r() * 0.4, Math.sin(a)]; }, speed: [2, 5], life: [0.8, 1.8], drag: 1.2, size: 34, color: 0xeedcc0, opacity: 0.75 }); S.add(vanDust);
  const sprinkles = makeBurst(THREE, 50, { seed: 12, origin: (r) => [9.0 + (r() - 0.5) * 3, 2 + r() * 2, -5.6], dir: (r) => { const a = r() * 6.28; return [Math.cos(a), 0.8 + r() * 0.5, Math.sin(a)]; }, speed: [3, 6], life: [0.8, 1.5], gravity: 9.8, size: 7, color: 0xff8ac0, opacity: 1, square: true }); S.add(sprinkles);
  const mcam = makeCatCam(THREE, 0xf0a040, 0xffe2b0);
  { const c2 = cone.clone(); c2.scale.setScalar(1.4); c2.position.set(0.0, -0.03, 0.27); c2.rotation.set(0.5, 0, 0); mcam.cat.userData.cat.headPivot.add(c2); mcam.cat.userData.cone = c2; }

  // =====================================================================================================
  // SCENE B (kilometres): Earth, the lion standing on it with Mittens on its head, the Space Station passing
  // =====================================================================================================
  const B = new THREE.Scene(); B.background = new THREE.Color(0x040820); const camB = new THREE.PerspectiveCamera(46, W / H, 5, 2e6);
  B.add(stars(THREE, 6000, 1.5e6, 17)); B.add(new THREE.HemisphereLight(0xbfd4ff, 0x40304a, 0.8)); const RE = 6371;
  const sunB = new THREE.DirectionalLight(0xfff0dc, 3.0); sunB.position.set(-0.5, 0.55, 0.75).multiplyScalar(1e5); B.add(sunB);
  const fillB = new THREE.DirectionalLight(0x9ab8ff, 0.7); fillB.position.set(0.8, -0.1, 0.5).multiplyScalar(1e5); B.add(fillB);
  const earthB = makeEarth(THREE, RE, 22); earthB.position.set(0, -RE, 0); earthB.rotation.set(1.25, 0.6, 0); B.add(earthB);
  const DB = new THREE.Group(); B.add(DB);
  const lionB = makeLion(); lionB.rotation.order = 'YXZ'; lionB.scale.setScalar(kL); lionB.position.set(0, 0, 0.26 * kL); DB.add(lionB); const LCB = lionB.userData.cat;
  const mitB = makeCat(THREE, 0xf0a040); mitB.rotation.order = 'YXZ'; mitB.scale.setScalar(kM); mitB.position.copy(HEADTOP); DB.add(mitB); const MCB = mitB.userData.cat;
  const iss = new THREE.Group(); { const Bd = Builder(); const pan = new THREE.MeshStandardMaterial({ color: 0x2a3a8a, roughness: 0.3, metalness: 0.6, emissive: 0x101840, emissiveIntensity: 0.5 }), tr = M(0xd8d8d8, 0.4, 0.6);
    Bd.add(BX(1.0, 0.08, 0.08), tr, 0, 0, 0); for (const x of [-0.42, -0.28, 0.28, 0.42]) for (const s of [-1, 1]) Bd.add(BX(0.1, 0.01, 0.32), pan, x, 0, s * 0.2); Bd.add(CY(0.04, 0.04, 0.3, 10), tr, 0, 0, 0, Math.PI / 2, 0, 0); Bd.add(CY(0.035, 0.035, 0.2, 10), tr, 0.05, 0, 0, 0, 0, Math.PI / 2); Bd.build(iss, false); }
  B.add(iss); const issGlow = new THREE.Sprite(ADD(0xffffff, 0.8)); B.add(issGlow);
  const issRing = new THREE.Mesh(new THREE.TorusGeometry(RE + 415, 0.8, 4, 400), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, depthWrite: false })); issRing.position.set(0, -RE, 0); issRing.visible = false; B.add(issRing);

  // ---------------- helpers ----------------
  const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  function walkPose(Q, t, on, sp = 7) { const s = Math.sin(t * sp) * on; Q.legL.rotation.set(0.6 * s, 0, 0); Q.legR.rotation.set(-0.6 * s, 0, 0); Q.armL.rotation.set(-0.5 * s, 0, -0.08); Q.armR.rotation.set(0.5 * s, 0, 0.08); Q.group.position.y += Math.abs(Math.sin(t * sp)) * 0.05 * on; }
  const zoomAt = (t) => smooth(15.35, 15.5, t) * (1 - smooth(16.25, 16.45, t)); // boom zoom on Mittens with your ice cream
  const mitMood = (t) => t < 7.98 ? 'annoyed' : t < 10.25 ? 'smug' : t < 12.7 ? 'shock' : t < 15.35 ? 'happy' : t < 16.7 ? 'smug' : t < 19.35 ? 'shock' : t < 21.55 ? 'unimpressed' : t < 25.05 ? 'annoyed' : t < 27.6 ? 'smug' : t < 30.75 ? 'happy' : t < 33.45 ? 'shock' : 'smug';
  const lionMood = (t) => t < 1.6 ? 'shock' : t < 7.98 ? 'annoyed' : t < 21.55 ? 'smug' : t < 25.05 ? 'smug' : t < 30.75 ? 'annoyed' : 'unimpressed';
  // Mittens' local position/rotation in the duel group
  function mitPose(t) { const p = MIT0.clone(); let ry = Math.PI + 0.85, y = 0, rx = 0;
    if (t > 14.75 && t < 15.35) { const u = (t - 14.75) / 0.6; y = Math.sin(u * Math.PI) * 0.22; ry = lerp(Math.PI + 0.85, Math.PI * 1.6, smooth(0, 0.5, u)); } // hop up to the cone
    if (t >= 15.1 && t < 21.55) ry = Math.PI * 1.75 + 0.1 * Math.sin(t);    // turned to the camera, licking
    if (t >= 21.55 && t < 25.2) ry = Math.PI + 0.35;
    if (t >= 25.2) { // climb: crouch, leap to the mane, then onto the head
      const a = smooth(25.35, 25.95, t), b = smooth(25.95, 26.55, t); const mane = new THREE.Vector3(0.25 * kL, 0.32 * kL, 0.62 * kL);
      p.lerpVectors(MIT0, mane, a); y = Math.sin(a * Math.PI) * 0.25 * kL * (1 - b); if (b > 0) { p.lerp(HEADTOP, b); y += Math.sin(b * Math.PI) * 0.18 * kL; }
      ry = lerp(Math.PI + 0.35, Math.PI * 2 + 0.25, smooth(25.3, 26.9, t)); if (t > 25.2 && t < 25.4) y -= 0.02; }
    p.y += y; return { p, ry, rx }; }
  // camera A: framing the duel by its size. Before the climb: both in frame (Mittens front, lion behind). After: the lion with Mittens on top.
  function camA(t) { const m = mAt(t), s = Math.pow(2, m);
    // opening: close, a little to the right; then pulls back with the growth
    const pre = { look: new THREE.Vector3(0.0, 0.6, -0.25).sub(P0).multiplyScalar(s).add(P0), d: 2.9 * s, az: 0.32, el: 0.1, fov: 50 };
    const loc = (x, y, z) => new THREE.Vector3(x, y, z).multiplyScalar(s).add(P0);
    let look = loc(0.05, 0.52, 1.5), d = 3.0 * s, az = 0.22, el = 0.14, fov = 50;
    if (t < 9.8) { const u = smooth(8.8, 9.8, t); const lk = pre.look.clone().lerp(look, u); look = lk; d = lerp(pre.d, d, u); }
    const sd = smooth(18.9, 19.6, t) * (1 - smooth(21.3, 22.2, t)); if (sd > 0) { look.lerp(new THREE.Vector3(5.5, 0.3 * s, -2.5), sd); d = lerp(d, 2.3 * s, sd); az = lerp(az, 1.05, sd); el = lerp(el, 0.2, sd); }
    // after the climb, frame lion + Mittens from in front and a little below
    const c = smooth(25.0, 27.3, t); if (c > 0) { const l2 = loc(0, 0.62 * HL * 1.1, 0.9 * kL * 0.6); look.lerp(l2, c); d = lerp(d, 2.6 * s * 1.45 * 1.1, c); az = lerp(az, -0.12, c); el = lerp(el, 0.06, c); }
    // jet shot: closer on Mittens on top of the lion's head
    const j = smooth(28.0, 28.8, t) * (1 - smooth(30.9, 31, t)); if (j > 0) { const l3 = loc(HEADTOP.x + 0.05, HEADTOP.y + 0.1, HEADTOP.z + 0.1); look.lerp(l3, j); d = lerp(d, 1.7 * s, j); az = lerp(az, 0.35, j); el = lerp(el, 0.03, j); }
    const pos = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(look);
    if (pos.y < 0.35) pos.y = 0.35;
    return { pos, look, fov, s }; }

  function update(tv) { return updateS(warp(tv)); }
  function updateS(tt) {
    if (tt > 38.25) { const o = update((tt - 38.25) * 0.1); o.flash = 0.35 * (1 - clamp((tt - 38.25) / 0.2)); return o; } // loop: snap back to the opening shot
    const m = mAt(tt), s = Math.pow(2, m); const out = { tt, m, s, env: 0.45, exposure: 0.98, sat: 1.22, contrast: 1.04, voff: 1.35, bloom: 0.3, bloomThreshold: 0.92, vignette: 0.38 };
    const mm = mitMood(tt), lm = lionMood(tt);
    if (tt >= CUT) return updateB(tt, out, m, s, mm);
    D.scale.setScalar(s);
    // ---- the lion ----
    lion.rotation.set(0, 0, 0); setCatFace(lion, lm, 0.3); catLife(lion, tt, 1.0); LC.headPivot.rotation.set(0, 0.12 * Math.sin(tt * 0.6), 0);
    if (tt < 1.6) { LC.headPivot.rotation.x = -0.25 + 0.05 * Math.sin(tt * 30); LC.mouthO.visible = true; LC.mouth.visible = LC.smile.visible = false; } // ROAR
    LC.legs.forEach(l => { l.position.y = 0.07; }); LC.legs[3].position.z = 0.15; LC.legs[1].position.z = 0.15;
    { const lift = smooth(9.6, 10.0, tt) * (1 - smooth(10.2, 10.45, tt)); LC.legs[3].position.y = 0.07 + 0.12 * lift; LC.legs[3].position.z = 0.15 + 0.08 * lift; }
    if (tt > 19.2 && tt < 20.6) { const u = (tt - 19.2) / 1.4; LC.tail.rotation.z = Math.sin(u * Math.PI * 2) * 1.5; LC.tail.rotation.x = -0.2; }
    if (tt > ONTOP - 0.4 && tt < CUT) { LC.headPivot.rotation.x = -0.35; LC.headPivot.rotation.y = 0.1 * Math.sin(tt * 2); } // looks up at the cat on its head
    // ---- Mittens ----
    const mp = mitPose(tt); mit.position.copy(mp.p); mit.rotation.set(mp.rx, mp.ry, 0);
    setCatFace(mit, zoomAt(tt) > 0 ? 'smug' : mm, 0.3); catLife(mit, tt, 1.2); MC.headPivot.rotation.set(0.05, 0.25 * Math.sin(tt * 0.7), 0);
    MC.legs.forEach(l => l.position.y = 0.07); MC.legs[1].position.z = MC.legs[3].position.z = 0.15;
    if (tt < 2.4) { const sw = Math.max(0, Math.sin(tt * 7)); MC.legs[3].position.y = 0.07 + 0.09 * sw; MC.legs[3].position.z = 0.15 + 0.06 * sw; } // swatting through the fence
    if (tt > 28.2 && tt < 29.4) { const sw = Math.max(0, Math.sin((tt - 28.2) * 9)); MC.legs[3].position.y = 0.07 + 0.12 * sw; MC.legs[3].position.z = 0.15 + 0.1 * sw; MC.headPivot.rotation.y = 0.5; } // swats the jet
    if (tt >= ONTOP) { MC.legs[0].position.y = MC.legs[2].position.y = 0.04; } // sits
    // ---- the fence breaks at minute 1 ----
    { const k = smooth(10.15, 10.5, tt); fenceBreak.rotation.x = 1.45 * k; fenceBreak.position.set(0, -0.02 * k, -0.45 + 0.45 * k); fenceBreak.updateMatrixWorld(); }
    splinters.userData.update(tt, 10.2); dust.userData.update(tt, 10.22);
    // ---- you: next to Mittens with an ice cream; it's gone at 15.1; then you run ----
    D.updateMatrixWorld(true); mit.getWorldPosition(tv); const mw = tv.clone();
    let hx = mw.x - 0.62 - 0.08 * s, hz = mw.z - 0.05; const run = smooth(16.6, 20, tt); hx -= run * 14; hz += run * 3;
    P.group.position.set(hx, 0, hz); P.group.rotation.set(0, tt < 16.6 ? faceTo(hx, hz, 0.4, -1.0) * 0.6 : -Math.PI / 2 - 0.3, 0);
    P.legL.rotation.set(0, 0, 0); P.legR.rotation.set(0, 0, 0); P.armL.rotation.set(-0.2, 0, -0.1); P.armR.rotation.set(-0.2, 0, 0.1); P.headPivot.rotation.set(0, 0, 0);
    if (tt < 15.1) { P.armR.rotation.set(-0.75, 0, 0.35); if (tt > 12.7) P.headPivot.rotation.set(0.15, 0.4, 0); }
    if (tt > 15.1 && tt < 16.6) { P.armR.rotation.set(-1.0, 0, 0.15); P.armL.rotation.set(-0.3, 0, -0.5); P.headPivot.rotation.set(0.25, 0.5, 0); } // empty hand
    if (tt > 16.6) walkPose(P, tt, 1, 11);
    const hf = tt < 1.6 ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.4, 0] } : tt < 10.2 ? { brows: 'worried', eyes: 1.15, mouth: 'flat', look: [0.5, 0] } : tt < 12.7 ? { brows: 'up', eyes: 1.35, mouth: 'open', open: 1.2, look: [0.4, 0.3] }
      : tt < 15.1 ? { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.3, -0.5] } : tt < 16.6 ? { brows: 'worried', eyes: 1.3, mouth: 'o', look: [0.4, -0.6] } : { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.4, look: [0.6, 0.4] };
    setFace(P, hf); life(P, tt, 0.6); P.group.updateMatrixWorld(true);
    // the cone: in your hand -> in Mittens' mouth (stays world-size)
    if (tt < 15.12) { P.armR.userData.end.getWorldPosition(tv); cone.position.copy(tv).add(v.set(0, 0.09, 0.02)); cone.rotation.set(0, 0, 0); cone.visible = true; }
    else { MC.headPivot.updateMatrixWorld(true); tv.set(0, -0.02, 0.27); MC.headPivot.localToWorld(tv); cone.position.copy(tv); cone.rotation.set(0.6, mp.ry, 0); cone.visible = tt < 26; }
    // ---- THE UNBOTHERED PERSON: on the bench, eating, whatever happens ----
    { const G = ub.group; G.position.set(6.2, 0.47 - 0.78, -2.6); G.rotation.set(0, 0.1, 0); ub.legL.rotation.set(-1.45, 0, -0.06); ub.legR.rotation.set(-1.45, 0, 0.06); ub.armL.rotation.set(-0.5, 0, -0.15);
      const bite = Math.max(0, Math.sin(tt * 2.2)); ub.armR.rotation.set(-1.5 - 0.5 * bite, 0, 0.35); ub.headPivot.rotation.set(0.05, 0, 0);
      setFace(ub, { brows: 'neutral', eyes: 0.85, mouth: bite > 0.7 ? 'open' : 'flat', open: 0.6, look: [0, -0.2] }); life(ub, tt, 0.4); G.updateMatrixWorld(true); ub.armR.userData.end.getWorldPosition(tv); sandwich.position.copy(tv).add(v.set(0, 0.05, 0.05)); sandwich.rotation.set(0, 0.1, 0.3); }
    // ---- the van: flipped by the tail ----
    { const k = smooth(19.75, 20.35, tt); van.rotation.set(0, 0.35, -k * Math.PI * 0.52); van.position.set(9.5 + 1.5 * k, 2.2 * Math.sin(k * Math.PI), -6.0); vanDust.userData.update(tt, 20.25); sprinkles.userData.update(tt, 19.95); }
    // ---- THE PIGEON: fence rail -> flies off at the paw -> sits on the bench judging ----
    { const fly = smooth(10.1, 11.6, tt); const a = new THREE.Vector3(0.75, 0.94, -0.42), b = new THREE.Vector3(5.6, 0.5, -2.55); const pp = a.clone().lerp(b, fly); pp.y += Math.sin(fly * Math.PI) * 2.0; pigeon.position.copy(pp);
      pigeon.rotation.set(0, fly > 0 && fly < 1 ? Math.atan2(b.x - a.x, b.z - a.z) : (fly >= 1 ? 0.4 : 0.6 + 0.3 * Math.sin(tt * 1.3)), 0); const fl = fly > 0 && fly < 1 ? Math.sin(tt * 40) : 0; pigeon.userData['w-1'].rotation.z = 0.9 * fl; pigeon.userData['w1'].rotation.z = -0.9 * fl; }
    // ---- the jet (swatted at 28.4: wobbles and swerves away) ----
    { const on = tt > 27.6 && tt < CUT; jet.visible = trail.visible = on; if (on) { D.updateMatrixWorld(true); tv.copy(HEADTOP).add(v.set(0.1 * kM, 0.36 * kM, 0.55 * kM)); D.localToWorld(tv);
        const u = tt - 27.6; const hit = smooth(28.45, 28.7, tt); const jx = tv.x - 1500 + u * 1750, jy = tv.y + hit * 220 * Math.sin((tt - 28.45) * 9) - hit * (tt - 28.45) * 350, jz = tv.z + 300 + hit * (tt - 28.45) * 900;
        jet.position.set(jx, jy, jz); jet.rotation.set(hit * 0.6 * Math.sin((tt - 28.4) * 7), -hit * 0.9 * smooth(28.5, 29.5, tt), hit * 0.3); trail.position.copy(jet.position).add(v.set(-150, 0, 0)); trail.scale.set(2500 + u * 1750, 2, 2); trail.rotation.copy(jet.rotation); } }
    // ---- sky / light / fog scale with the shot ----
    const C = camA(tt); const cpos = C.pos, look = C.look; cam.position.copy(cpos); cam.lookAt(look); cam.fov = C.fov;
    const zz = zoomAt(tt); if (zz > 0) { MC.head.getWorldPosition(tv); cam.lookAt(look.clone().lerp(tv, zz)); cam.fov = lerp(C.fov, 11, zz); }
    cam.position.x += 0.01 * s * Math.sin(tt * 0.4); cam.near = Math.max(0.03, cpos.distanceTo(look) * 0.01); cam.far = 4e6; cam.updateProjectionMatrix();
    const dd = cpos.distanceTo(look); S.fog.near = Math.max(40, dd * 1.4); S.fog.far = Math.max(500, dd * 14); sky.scale.setScalar(Math.max(1e5, dd * 50)); sky.position.copy(cam.position);
    const shy = Math.max(6, dd * 1.6); sunL.position.copy(look).addScaledVector(sunDir, shy * 3); sunL.target.position.copy(look); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    const hiA = smooth(3, 5, Math.log10(Math.max(1, cpos.y))); sky.material.uniforms.zen.value.set(0x3f86dc).lerp(new THREE.Color(0x1d4fa8), hiA); sky.material.uniforms.hor.value.set(0xffd6a0).lerp(new THREE.Color(0xbcd8f0), hiA * 0.6); S.fog.color.copy(sky.material.uniforms.hor.value);
    sky.material.uniforms.sunDir.value.copy(sunDir);
    faceL.position.copy(P.group.position).add(v.set(0.6, 2.0, 1.4)); faceL.intensity = tt < 17 ? 3 : 0;
    out.scene = S; out.camera = cam; out.focus = zz > 0.5 ? mit : (tt < 19 || (tt > 22.2 && tt < 25) ? mit : lion); out.dof = tt < 17 ? 0.08 : 0; out.focusY = 0.6; out.focusH = 0.3;
    out.shake = 0.04 * pulse(tt, 10.2, 0.4) + 0.04 * pulse(tt, 20.2, 0.5) + 0.02 * pulse(tt, 0.1, 1.2) + 0.03 * pulse(tt, 28.45, 0.4);
    out.space = false;
    const showMC = smooth(22.0, 22.3, tt) * (1 - smooth(24.6, 24.9, tt));
    if (showMC > 0.01) { mcam.update(tt, 'annoyed'); mcam.cat.userData.cone.visible = true; out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.79, y: 0.72, r: 0.15, show: showMC, ring: '#ffd23f' }; }
    return out;
  }
  function updateB(tt, out, m, s, mm) {
    const sk = s / 1000; DB.scale.setScalar(sk); // km
    lionB.rotation.set(0, 0, 0); setCatFace(lionB, 'unimpressed', 0.3); catLife(lionB, tt, 1.0); LCB.headPivot.rotation.set(-0.3, 0.1 * Math.sin(tt), 0);
    mitB.rotation.set(0, Math.PI * 2 + 0.25, 0); setCatFace(mitB, mm, 0.3); catLife(mitB, tt, 1.2); MCB.headPivot.rotation.set(0.05, 0.3 * Math.sin(tt * 0.6), 0); MCB.legs[0].position.y = MCB.legs[2].position.y = 0.04;
    if (tt > 31.6 && tt < 33.2) MCB.headPivot.rotation.y = 0.9; // looks at the Space Station
    const top = 1.45 * HL / 1.2 * sk * 1.0; const Htot = (HEADTOP.y + 0.6 * kM) * sk;
    // ISS: orbit at 415 km, passing in front of the lion from left to right
    const ang = lerp(-0.075, 0.075, (tt - 30.75) / 6.0); const rI = RE + 415; issGlow.material.opacity = 0.5; iss.scale.setScalar(85); iss.rotation.set(0.3, 0.2, -ang); issGlow.position.copy(iss.position); issGlow.scale.setScalar(90);
    // camera: from space, a little to the side, Earth's curve below
    const pull = smooth(30.75, 33.5, tt); const look = new THREE.Vector3(0, Htot * lerp(0.62, 0.45, pull), Htot * 0.2); const d = Htot * lerp(2.0, 4.2, pull) + 200;
    const az = 0.32, el = lerp(0.05, 0.16, pull); camB.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d).add(look); camB.lookAt(look); { const zI = 1.6 * kL * sk; iss.position.set((zI - look.z) * Math.tan(az) + lerp(-0.45, 0.45, (tt - 30.75) / 5.0) * Htot, 415, zI); issGlow.position.copy(iss.position); } camB.near = Math.max(1, d * 0.005); camB.far = 2e6; camB.fov = 46; camB.updateProjectionMatrix();
    out.scene = B; out.camera = camB; out.focus = DB; out.dof = 0; out.space = true; out.exposure = 0.92; out.bloom = 0.3; out.bloomThreshold = 0.88; out.vignette = 0.45;
    out.flash = 0.35 * pulse(tt, CUT, 0.35);
    const showMC = smooth(33.6, 33.9, tt) * (1 - smooth(37.7, 38.0, tt));
    if (showMC > 0.01) { mcam.update(tt, tt < 36 ? 'smug' : 'happy'); mcam.cat.userData.cone.visible = true; const C2 = mcam.cat.userData.cat; C2.mouthO.visible = false; out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.76, y: 0.74, r: 0.17, show: showMC, ring: '#ffd23f' }; }
    return out;
  }

  // ---------------- on-screen text: title, one caption line, the duel scoreboard ----------------
  const VO = ['w1', 'w3', 'w4', 'w4s', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11', 'w12'];
  const TXT = { w1: 'Mittens, 25 cm. The lion, 1.2 m.', w2: 'Mittens should lose. But he has a plan.', w3: 'One minute. The lion steps over the fence.', w4: 'Mittens, half a metre, goes for the real prize.', w4s: 'YOUR ICE CREAM.',
    w5: 'Four minutes. The lion is six floors tall.', w6: 'Its tail flips the ice-cream van.', w7: 'Both double, so the lion stays almost 5x taller.', w8: 'So Mittens does what cats do. He climbs.', w9: 'Thirteen minutes. Mittens swats a jet like a fly.',
    w10: 'Nineteen minutes. Higher than the Space Station.', w11: 'Mittens wins. Still licking your ice cream.', w12: 'Who do you think really won? 👇' };
  let DUR = {}; try { DUR = await (await fetch('audio/lionduel_dur.json')).json(); } catch (_) {}
  const CAP = VO.map((id, i) => [T[id], i + 1 < VO.length ? (id === 'w1' ? T[VO[i + 1]] - 0.05 : Math.min(T[id] + (DUR[id] ?? 2.2) + 0.45, T[VO[i + 1]] - 0.05)) : 1e9, TXT[id], id]);
  function wrapText(ctx, text, maxW) { const ws = text.split(' '); const ls = []; let cur = ''; for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { ls.push(cur); cur = w; } else cur = n; } ls.push(cur); return ls; }
  function topText(ctx, W, t, a, b, txt, size = 50, y = 250, shout = false) { if (t < a || t > b) return; const al = clamp(Math.min((t - a) / 0.15, (b - t) / 0.15));
    ctx.save(); ctx.globalAlpha = al; ctx.font = shout ? `900 ${size * 1.6}px ${FONT}` : `italic 700 ${size}px ${FS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 16; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.fillStyle = shout ? '#ffd23f' : '#fff';
    if (shout) { const k = 1 + 0.25 * Math.max(0, 1 - (t - a) / 0.2); ctx.translate(540, y); ctx.scale(k, k); ctx.translate(-540, -y); }
    wrapText(ctx, txt, W * 0.88).forEach((l, i) => { ctx.strokeText(l, W / 2, y + i * size * 1.22); ctx.fillText(l, W / 2, y + i * size * 1.22); }); ctx.restore(); }
  const fmt = (x) => x < 1 ? `${Math.round(x * 100)} cm` : x < 10 ? `${x.toFixed(1)} m` : x < 1000 ? `${Math.round(x)} m` : x < 10000 ? `${(x / 1000).toFixed(1)} km` : `${Math.round(x / 1000).toLocaleString('en-US')} km`;
  function board(ctx, tt, st) { const m = st.m, s = Math.pow(2, m); const on = tt >= ONTOP; const vM = on ? (HM + HL) * s : HM * s, vL = HL * s;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; const y = 520;
    const col = (x, name, val, lead, c) => { ctx.font = `800 36px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = c; ctx.strokeText(name, x, y - 98); ctx.fillText(name, x, y - 98);
      ctx.font = `900 ${lead ? 96 : 80}px ${FONT}`; ctx.lineWidth = 12; ctx.strokeText(val, x, y); ctx.fillStyle = '#fff'; ctx.fillText(val, x, y); if (lead) { ctx.font = `64px ${FONT}`; ctx.fillText('👑', x, y - 150); } };
    col(290, on ? 'MITTENS (ON TOP)' : 'MITTENS', fmt(vM), on, '#ffc070'); col(790, 'LION', fmt(vL), !on, '#f0d8a0');
    ctx.font = `800 34px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#ffd23f'; const mn = `MINUTE ${Math.floor(m + 1e-6)}`; ctx.strokeText(mn, 540, y + 60); ctx.fillText(mn, 540, y + 60); ctx.restore(); }
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 720) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0], clamp(p[1], minY, 1700), txt, t - a, { dur: b - a, size }); };
  function hud(ctx, tt0, st) { const W = 1080; const tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF MITTENS AND A LION', size: 78 }, { text: 'DOUBLED EVERY MINUTE?', size: 84, accent: true }], tt, '#ffd23f', { start: 0, wps: 1000, outAt: 2.5, y: 0.1 });
    const z = zoomAt(tt); const camO = st.camera;
    for (const [a, b, txt, id] of CAP) if (id !== 'w12') { if (id === 'w4s') { if (z > 0.3) topText(ctx, W, tt, a, b + 0.2, txt, 60, 330, true); } else if (z < 0.5) topText(ctx, W, tt, a, b, txt); }
    if (z < 0.5 && tt > 0) board(ctx, tt, st);
    if (tt < CUT && z < 0.5) { bubAt(ctx, pigeon, camO, 'COO?!', tt, 10.5, 11.9, 40, 0.5);
      bubAt(ctx, ub.headPivot, camO, 'MM. GOOD SANDWICH.', tt, 20.4, 22.0, 34, 0.4);
      bubAt(ctx, MC.head, camO, 'CHECKMATE.', tt, 26.7, 28.0, 40, 0.15 * kM * st.s, 760); }
    if (tt >= T.w12) topText(ctx, W, tt, T.w12, 1e9, TXT.w12, 56, 250);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOTV } };
}
