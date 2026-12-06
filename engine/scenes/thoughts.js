import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawSideCounter, drawTeaser, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 6 episode: "What if everyone could hear your thoughts for one day?"  TYPE RULE CHANGE (plan_december 'thoughts-loud').
// One place: a café table on a town square (BAR LUNA, a fountain, benches). Counter = the clock + your thoughts heard so far
// (6,200 thoughts a day, Tseng & Poppenk 2020). ★★ opening: frame 0 = the END STATE (midnight, the whole square in tinfoil hats
// staring at Mittens, whose giant thought bubble says CHECKMATE IN 3), title on screen + spoken, 1.4 s hold, ◀◀ REWIND to 8 AM.
// Steps: 8 AM first thought, the café turns -> the waiter hears 'TASTES LIKE SOCKS' -> 10 AM the square hums your song ->
// noon the boss hears 'THIS COULD'VE BEEN AN EMAIL' -> 2 PM TWIST you hear everyone (bubbles everywhere) -> WHISPER push-in on the
// waiter 'SOCKS?!' -> 4 PM the first date: both think 'I HOPE THEY PAY' -> 6 PM tinfoil hats, nope -> midnight: Mittens' thought (boom zoom).
// Cast (new): THE WAITER, THE FIRST DATE (a couple); THE UNBOTHERED PERSON (bench, sandwich). Mittens on your table with a chessboard all day.
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 36.4; export { TOT };
const HOLD = 1.4, RW = 2.6;
const V = { w1: 2.7, w2: 6.45, w3: 9.6, w4: 13.2, w5: 16.1, w5w: 18.9, w6: 22.1, w7: 25.7, w9: 29.2, w10: 31.4, w11: 33.8 };
const PH = [2.6, 6.3, 9.45, 13.05, 15.95, 18.75, 21.95, 25.55, 29.05];
const phaseOf = (t) => { let p = 0; for (let i = 0; i < PH.length; i++) if (t >= PH[i]) p = i; return p; };
// minutes since 8:00 keyed to video time (rolls during the 0.15 s jumps)
const CK = [[2.6, 0], [6.3, 3], [6.45, 4], [9.45, 12], [9.6, 120], [13.05, 134], [13.2, 240], [15.95, 252], [16.1, 360], [21.95, 382], [22.1, 480], [25.55, 494], [25.7, 600], [29.05, 614], [29.2, 960], [TOT, 968]];
function minAt(t) { if (t <= CK[0][0]) return 0; for (let i = 1; i < CK.length; i++) if (t <= CK[i][0]) { const [a, la] = CK[i - 1], [b, lb] = CK[i]; return lerp(la, lb, (t - a) / (b - a)); } return CK[CK.length - 1][1]; }
function fmtClock(m) { const tm = (8 * 60 + Math.floor(m)) % 1440; let h = Math.floor(tm / 60); const mm = tm % 60; const ap = h >= 12 ? 'PM' : 'AM'; if (tm === 0 || h === 0) return `12:${String(mm).padStart(2, '0')} AM`; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; }
const thoughtsAt = (m) => Math.round(6200 * m / 960);

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, draw }; return t; }
  const glowT = softTex(THREE, 128);
  await document.fonts.ready;

  // ---------------- scene, light ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 3000);
  const sky = makeSkyDome(THREE, 0x4a8ad8, 0xffcf9a, [0.5, 0.3, 0.8]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x8a7060, 1.0); S.add(hemi);
  const sunL = new THREE.DirectionalLight(0xffd29a, 2.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 3.2, 7, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0xffcf9a, 30, 200);

  // ---------------- ground: cobbled square ----------------
  const cobT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7d7064'; c.fillRect(0, 0, w, h); const r = rng(29); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const x = i * 32 + (j % 2) * 16 - 16, y = j * 32; const k = 150 + r() * 55; c.fillStyle = `rgb(${k},${k * 0.9},${k * 0.78})`; c.beginPath(); c.roundRect(x + 2, y + 2, 28, 28, 8); c.fill(); } });
  cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(80, 80);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: cobT, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'square'; S.add(ground);

  // ---------------- town houses around the square ----------------
  const shopNames = ['FIORI', 'LIBRI', 'PANE', 'OTTICA', 'DOLCI', 'GELATI', 'SARTO', 'FOTO', 'VINI', 'BICI'];
  const signTex = (txt, bg, fg = '#fff8e8', w0 = 256) => canvasTex(w0, 48, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `800 30px ${FS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 2); });
  const litWin = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.2, metalness: 0.2, emissive: 0xffc070, emissiveIntensity: 0.2 });
  const signs = [];
  function row(seed, x0r, x1r, skip) { const G = new THREE.Group(); const B = Builder(); const R = rng(seed);
    const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8].map(c => M(c, 0.85)), roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75));
    const glass = M(0x3a4a5a, 0.15, 0.3), frame = M(0xf8f4ec, 0.6), shut = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a, 0x5a8a8a].map(c => M(c, 0.7)), corn = M(0xfff4e0, 0.7), iron = M(0x2a2a30, 0.5, 0.4);
    const xs = []; let x = x0r; while (x < x1r) { const w = 4.5 + R() * 4; xs.push([x, x + w]); x += w; }
    const shops = [];
    xs.forEach(([a, b], hi) => { const w = b - a, cx = (a + b) / 2; const fl = 3 + Math.floor(R() * 3); const fh = 3.1, h = fl * fh + 0.6; const wm = walls[(hi * 3 + seed) % walls.length]; const zf = (hi % 3 === 1 ? -0.25 : 0);
      B.add(BX(w - 0.05, h, 8), wm, cx, h / 2, zf - 4); B.add(BX(w + 0.1, 0.35, 0.5), corn, cx, h - 0.1, zf + 0.1); B.add(BX(w + 0.1, 0.18, 0.25), corn, cx, fh + 0.2, zf + 0.05);
      B.add(BX(w, 1.6, 7), roofs[hi % 3], cx, h + 0.55, zf - 3.6, -0.32, 0, 0);
      const nw = Math.max(1, Math.floor(w / 2.1)); for (let f = 1; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = a + (i + 0.5) * w / nw, wy = f * fh + 1.5; const lit = (hi * 7 + f * 3 + i) % 3 === 0;
        B.add(BX(0.85, 1.4, 0.06), lit ? litWin : glass, wx, wy, zf + 0.02); B.add(BX(1.0, 0.1, 0.14), frame, wx, wy - 0.75, zf + 0.07); const sm = shut[(hi + f) % shut.length]; B.add(BX(0.42, 1.4, 0.05), sm, wx - 0.66, wy, zf + 0.04); B.add(BX(0.42, 1.4, 0.05), sm, wx + 0.66, wy, zf + 0.04);
        if ((hi + f + i) % 3 === 0) { B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.8, zf + 0.3); B.add(BX(1.3, 0.04, 0.04), iron, wx, wy - 0.1, zf + 0.58); for (let k = 0; k < 6; k++) B.add(BX(0.025, 0.7, 0.025), iron, wx - 0.6 + k * 0.24, wy - 0.42, zf + 0.58); B.add(SP(0.16, 8, 6), M(0x4a8a3a, 0.8), wx - 0.45, wy - 0.6, zf + 0.35); B.add(SP(0.08, 8, 6), M(0xe04a6a, 0.7), wx - 0.4, wy - 0.48, zf + 0.42); } }
      if (!skip(a, b)) { B.add(BX(Math.min(2.4, w * 0.45), 1.9, 0.06), litWin, cx - w * 0.18, 1.35, zf + 0.02); B.add(BX(1.0, 2.2, 0.06), M(0x6a3a2a, 0.6), cx + w * 0.28, 1.1, zf + 0.02); shops.push([cx, w, zf, hi]); } });
    B.build(G);
    shops.forEach(([cx, w, zf, hi]) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6, w * 0.5), 0.46), new THREE.MeshStandardMaterial({ map: signTex(shopNames[(hi + seed) % shopNames.length], ['#2f5a4a', '#7a2a2a', '#2a3a6a', '#5a3a6a'][hi % 4]), roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.1 })); s.material.emissiveMap = s.material.map; s.position.set(cx - w * 0.18, 2.6, zf + 0.05); G.add(s); signs.push(s.material);
      const aw = new THREE.Mesh(BX(Math.min(2.8, w * 0.5), 0.06, 1.1), M([0xd8463a, 0x2f7a5a, 0x2f5aa0, 0xe8a02a][hi % 4], 0.8)); aw.position.set(cx - w * 0.18, 2.35, zf + 0.55); aw.rotation.x = 0.28; aw.castShadow = true; G.add(aw); });
    return G; }
  const CAFEX = 0.6; // the café BAR LUNA behind your table
  { const g = row(7, -40, 40, (a, b) => b > CAFEX - 2.8 && a < CAFEX + 2.8); g.position.z = -6.5; S.add(g); }
  { const g = row(14, -30, 30, () => false); g.rotation.y = Math.PI / 2; g.position.x = -9; S.add(g); }
  { const g = row(21, -30, 30, () => false); g.rotation.y = -Math.PI / 2; g.position.x = 9.5; S.add(g); }
  // café front
  { const B = Builder(); const wood = M(0x2f4a3a, 0.6); B.add(BX(4.4, 2.1, 0.06), litWin, CAFEX - 0.5, 1.3, -6.47); B.add(BX(4.6, 0.14, 0.14), wood, CAFEX - 0.5, 0.25, -6.43); B.add(BX(4.6, 0.14, 0.14), wood, CAFEX - 0.5, 2.4, -6.43); B.add(BX(1.0, 2.3, 0.08), wood, CAFEX + 2.2, 1.15, -6.47); B.build(S); }
  const cafeSign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.66), new THREE.MeshStandardMaterial({ map: signTex('BAR LUNA', '#1f4a7a', '#ffe9b0', 320), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.1 })); cafeSign.material.emissiveMap = cafeSign.material.map; cafeSign.position.set(CAFEX, 2.8, -6.42); S.add(cafeSign); signs.push(cafeSign.material);
  { const aw = new THREE.Group(); for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(BX(0.6, 0.06, 1.6), M(i % 2 ? 0xf8f0e0 : 0x2f6aa8, 0.8)); s.position.set(CAFEX - 2.1 + i * 0.6, 2.5, -5.75); s.rotation.x = 0.3; s.castShadow = true; aw.add(s); } S.add(aw); }
  // fountain
  const FX = -3.1, FZ = -2.2;
  { const B = Builder(); const st = M(0xe8dcc8, 0.7); B.add(CY(1.05, 1.1, 0.5, 32), st, FX, 0.25, FZ); B.add(CY(0.18, 0.24, 1.3, 16), st, FX, 0.9, FZ); B.add(CY(0.5, 0.3, 0.16, 24), st, FX, 1.55, FZ); B.add(SP(0.14, 14, 10), st, FX, 1.75, FZ); B.build(S); }
  const waterM = new THREE.MeshStandardMaterial({ color: 0x6ab8e8, roughness: 0.1, metalness: 0.1, emissive: 0x1a4a6a, emissiveIntensity: 0.2 });
  { const w = new THREE.Mesh(CY(0.95, 0.95, 0.04, 32), waterM); w.position.set(FX, 0.45, FZ); S.add(w); }
  // lamps
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffd080, emissiveIntensity: 0 });
  const LAMPS = [[-1.9, -1.0], [2.9, -1.3], [-5.5, 1.5], [5.4, 1.0], [-4.0, -5.0], [4.6, -5.0]]; const glows = [];
  { const B = Builder(); for (const [x, z] of LAMPS) { B.add(CY(0.06, 0.08, 3.6, 8), M(0x2a2a30, 0.5, 0.4), x, 1.8, z); B.add(SP(0.2, 12, 10), M(0x2a2a30, 0.5, 0.4), x, 3.65, z); } B.build(S); }
  for (const [x, z] of LAMPS) { const b = new THREE.Mesh(SP(0.17, 12, 10), bulbM); b.position.set(x, 3.75, z); S.add(b); const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); g.scale.setScalar(2.6); g.position.copy(b.position); S.add(g); glows.push(g); }
  const lampL = [new THREE.PointLight(0xffb060, 0, 8, 1.3), new THREE.PointLight(0xffb060, 0, 8, 1.3)]; lampL[0].position.set(-1.9, 3.4, -0.6); lampL[1].position.set(2.9, 3.4, -0.9); S.add(...lampL);
  // trees in planters + bench
  { const B = Builder(); const lf = [M(0x4f9a3a, 0.85), M(0x3f8a32, 0.85)], bark = M(0x6a4a2e, 0.85), pot = M(0xb8704a, 0.8);
    for (const [x, z] of [[-6.4, -3.6], [6.6, -3.8], [-6.8, 2.8], [6.9, 2.6]]) { B.add(CY(0.5, 0.42, 0.6, 16), pot, x, 0.3, z); B.add(CY(0.08, 0.12, 2.2, 8), bark, x, 1.6, z); B.add(SP(1.0, 16, 12), lf[0], x, 3.0, z); B.add(SP(0.75, 14, 10), lf[1], x + 0.5, 2.6, z + 0.2); }
    const wd = M(0x9a6a3a, 0.7), ir = M(0x2a2a30, 0.5, 0.4); const BXp = -1.7, BZp = 0.15; B.add(BX(1.6, 0.06, 0.45), wd, BXp, 0.45, BZp); B.add(BX(1.6, 0.4, 0.05), wd, BXp, 0.7, BZp - 0.22, -0.15); for (const sx of [-0.7, 0.7]) B.add(BX(0.06, 0.45, 0.45), ir, BXp + sx, 0.22, BZp);
    B.build(S); }

  // ---------------- café tables ----------------
  const TX = 0, TZ = 1.8, TOP = 0.76;
  function table(x, z) { const B = Builder(); B.add(CY(0.5, 0.5, 0.04, 32), M(0xf4efe6, 0.4), x, TOP - 0.02, z); B.add(CY(0.035, 0.035, 0.72, 10), M(0x2a2a30, 0.4, 0.6), x, 0.38, z); B.add(CY(0.26, 0.3, 0.03, 20), M(0x2a2a30, 0.4, 0.6), x, 0.015, z); B.build(S); }
  function chair(x, z, ry) { const g = new THREE.Group(); const B = Builder(); const c = M(0x2a6a9a, 0.5, 0.2); B.add(RB(0.44, 0.05, 0.42, 0.02), c, 0, 0.45, 0); B.add(RB(0.44, 0.42, 0.04, 0.02), c, 0, 0.7, -0.2, -0.1); for (const a of [-0.19, 0.19]) for (const b of [-0.18, 0.18]) B.add(CY(0.015, 0.015, 0.45, 6), c, a, 0.225, b); B.build(g); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); return g; }
  table(TX, TZ); const HRY = 0.8; chair(TX - 0.62, TZ - 0.05, HRY);
  const DTX = 1.95, DTZ = -0.2; table(DTX, DTZ); chair(DTX - 0.6, DTZ, Math.PI / 2); chair(DTX + 0.6, DTZ, -Math.PI / 2);
  table(-1.5, -4.0); chair(-2.05, -4.0, Math.PI / 2); table(3.6, 1.6); chair(3.05, 1.6, Math.PI / 2);
  // cups
  const cupM = M(0xffffff, 0.3);
  function mkCup() { const g = new THREE.Group(); const c = new THREE.Mesh(CY(0.045, 0.035, 0.08, 16), cupM); c.position.y = 0.04; const cf = new THREE.Mesh(CY(0.04, 0.04, 0.005, 16), M(0x4a2a14, 0.3)); cf.position.y = 0.078; const sa = new THREE.Mesh(CY(0.07, 0.07, 0.008, 16), cupM); const h = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 12), cupM); h.position.set(0.05, 0.045, 0); g.add(c, cf, sa, h); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  const cup = mkCup(); S.add(cup); { const c2 = mkCup(); c2.position.set(DTX - 0.22, TOP, DTZ); S.add(c2); const c3 = mkCup(); c3.position.set(DTX + 0.22, TOP, DTZ + 0.05); S.add(c3); }
  // chessboard + pieces
  const CBX = TX + 0.05, CBZ = TZ + 0.12;
  { const t = canvasTex(256, 256, (c, w, h) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = (i + j) % 2 ? '#6a4020' : '#f0d8a8'; c.fillRect(i * 32, j * 32, 32, 32); } });
    const b = new THREE.Mesh(BX(0.32, 0.02, 0.32), [M(0x4a2a14, 0.5), M(0x4a2a14, 0.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), M(0x4a2a14, 0.5), M(0x4a2a14, 0.5), M(0x4a2a14, 0.5)]); b.position.set(CBX, TOP + 0.01, CBZ); b.rotation.y = 0.3; b.castShadow = true; b.receiveShadow = true; S.add(b); }
  const pieces = []; { const R = rng(4); for (let i = 0; i < 9; i++) { const wh = i % 2 === 0; const g = new THREE.Group(); const m = M(wh ? 0xfaf4e8 : 0x1a1a1a, 0.4); const b = new THREE.Mesh(CY(0.012, 0.016, 0.03, 10), m); b.position.y = 0.015; const hd = new THREE.Mesh(SP(0.011, 8, 6), m); hd.position.y = 0.038; g.add(b, hd); if (i === 0 || i === 5) { const k = new THREE.Mesh(CY(0.004, 0.008, 0.03, 6), m); k.position.y = 0.055; g.add(k); }
      g.userData.p = [(R() - 0.5) * 0.24, (R() - 0.5) * 0.24]; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); S.add(g); pieces.push(g); } }
  // laptop (noon): screen shows the boss on a video call
  const bossT = canvasTex(256, 168, () => {}); const drawBoss = (mood) => { const c = bossT.userData.c.getContext('2d'); const w = 256, h = 168; c.fillStyle = '#cfe0f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#a8c0d8'; c.fillRect(0, 110, w, 58);
    c.fillStyle = '#3a4a6a'; c.beginPath(); c.ellipse(128, 168, 70, 50, 0, Math.PI, 0); c.fill(); c.fillStyle = '#e8b890'; c.beginPath(); c.ellipse(128, 78, 42, 50, 0, 0, 7); c.fill(); c.fillStyle = '#5a5a5a'; c.beginPath(); c.ellipse(128, 40, 44, 20, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#fff'; for (const x of [112, 144]) { c.beginPath(); c.ellipse(x, 74, mood ? 11 : 8, mood ? 12 : 8, 0, 0, 7); c.fill(); } c.fillStyle = '#111'; for (const x of [112, 144]) { c.beginPath(); c.arc(x, 75, mood ? 4 : 5, 0, 7); c.fill(); }
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 4; c.beginPath(); if (mood) { c.moveTo(100, mood ? 52 : 58); c.lineTo(122, 60); c.moveTo(156, 52); c.lineTo(134, 60); } else { c.moveTo(102, 60); c.lineTo(122, 58); c.moveTo(154, 60); c.lineTo(134, 58); } c.stroke();
    c.fillStyle = '#5a1a1a'; if (mood) { c.beginPath(); c.ellipse(128, 106, 12, 9, 0, 0, 7); c.fill(); } else { c.lineWidth = 4; c.strokeStyle = '#5a1a1a'; c.beginPath(); c.arc(128, 98, 14, 0.2, Math.PI - 0.2); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(6, 6, 64, 22); c.fillStyle = '#fff'; c.font = '700 15px sans-serif'; c.fillText('BOSS', 14, 23); c.fillStyle = '#e03a3a'; c.beginPath(); c.arc(240, 16, 6, 0, 7); c.fill(); bossT.needsUpdate = true; bossT.userData.mood = mood; };
  drawBoss(0);
  const laptop = new THREE.Group(); { const al = M(0xb8bcc4, 0.3, 0.6); const base = new THREE.Mesh(RB(0.34, 0.015, 0.24, 0.01), al); base.position.y = 0.008; const lid = new THREE.Group(); lid.position.set(0, 0.015, -0.115); lid.rotation.x = -0.25; const lb = new THREE.Mesh(RB(0.34, 0.23, 0.012, 0.01), al); lb.position.y = 0.115; const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.2), new THREE.MeshBasicMaterial({ map: bossT })); scr.position.set(0, 0.115, 0.007); lid.add(lb, scr); laptop.add(base, lid); laptop.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  laptop.position.set(TX - 0.12, TOP, TZ + 0.18); laptop.rotation.y = -0.55; S.add(laptop);

  // ---------------- tinfoil hat geometry (crumpled cone) ----------------
  const foilG = (() => { const g = new THREE.ConeGeometry(0.2, 0.34, 14, 4, true); const p = g.attributes.position; const R = rng(8); for (let i = 0; i < p.count; i++) { const k = 1 + (R() - 0.5) * 0.18; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
  const foilM = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.22, metalness: 0.9, side: THREE.DoubleSide, flatShading: true });
  const hats = [];
  function addHat(Q, s = 1) { const h = new THREE.Mesh(foilG, foilM); h.position.set(0, 0.36, -0.01); h.scale.setScalar(s); h.rotation.x = -0.12; h.castShadow = true; Q.headPivot.add(h); hats.push(h); return h; }

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); S.add(P.group); addHat(P);
  const Wt = makePerson(THREE, { shirt: 0xffffff, pants: 0x1a1a1a, hair: 0x1a1210, skin: 0xd8a07a, shoe: 0x1a1a1a, seed: 11, hairStyle: 'short' }); S.add(Wt.group); addHat(Wt);
  { const ap = new THREE.Mesh(RB(0.4, 0.5, 0.04, 0.02), M(0x1a1a1a, 0.8)); ap.position.set(0, 0.95, 0.15); Wt.group.add(ap); const bt = new THREE.Mesh(BX(0.08, 0.04, 0.02), M(0x1a1a1a, 0.6)); bt.position.set(0, 1.42, 0.15); Wt.group.add(bt);
    const mus = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12, Math.PI), M(0x1a1210, 0.8)); mus.position.set(0, 0.085, 0.16); mus.scale.set(1, 0.5, 1); Wt.headPivot.add(mus); }
  const tray = new THREE.Mesh(CY(0.16, 0.16, 0.012, 20), M(0xc0c4c8, 0.3, 0.7)); S.add(tray);
  const DA = makePerson(THREE, { shirt: 0xd83a5a, pants: 0x2a2a3a, hair: 0x8a3a1a, skin: 0xf4cdb0, shoe: 0x2a1a1a, seed: 21, hairStyle: 'long' }); S.add(DA.group); addHat(DA);
  const DB = makePerson(THREE, { shirt: 0x3a8a6a, pants: 0x3a3a4a, hair: 0x2a1a10, skin: 0xc89070, shoe: 0x5a3a2a, seed: 33, hairStyle: 'short' }); S.add(DB.group); addHat(DB);
  // the Unbothered Person on the bench with his sandwich
  const UB = makePerson(THREE, { shirt: 0x7a4ab0, pants: 0x3a3a4a, skin: 0xe0b090, shoe: 0xf2f2f2, seed: 44, hairStyle: 'bald' }); S.add(UB.group); addHat(UB);
  const sandwich = new THREE.Group(); { const br = M(0xe8c080, 0.8); const a = new THREE.Mesh(RB(0.16, 0.03, 0.1, 0.01), br); const b = a.clone(); b.position.y = 0.05; const l = new THREE.Mesh(BX(0.17, 0.02, 0.11), M(0x5aaa3a, 0.8)); l.position.y = 0.025; sandwich.add(a, b, l); } S.add(sandwich);
  const CROWD = [[-0.4, -3.0, 0x2f7de1, 0x3a2a1a, 'short'], [0.95, -2.5, 0xe05a2a, 0xd8b060, 'long'], [2.8, -2.4, 0x5ab0a0, 0x1a1a1a, 'short'], [3.6, -0.9, 0xf0c03a, 0x6a3a1a, 'long'], [-3.9, -0.2, 0x8a5ad8, 0x2a1a10, 'short'], [-2.4, -3.9, 0xd84a8a, 0x1a1a1a, 'long'], [1.7, -4.4, 0x4a6a3a, 0xa86a3a, 'short'], [-4.4, -3.5, 0x3a5ab0, 0xe8d8a0, 'long'], [3.9, -3.9, 0xb03a3a, 0x3a2a1a, 'short'], [-1.0, -5.0, 0x2aa0d8, 0x5a3a20, 'long'], [-0.9, -1.4, 0xe8e0d0, 0x1a1a1a, 'short']];
  const crowd = CROWD.map(([x, z, sh, hr, hs], i) => { const Q = makePerson(THREE, { shirt: sh, pants: [0x2b2f3a, 0x4a3a2a, 0x2a3a5a][i % 3], hair: hr, skin: [0xf1c6a5, 0xd8a07a, 0xb07a50, 0xf4cdb0][i % 4], seed: 60 + i, hairStyle: hs }); S.add(Q.group); addHat(Q); Q.x = x; Q.z = z; return Q; });
  const walkers = [0, 1].map(i => { const Q = makePerson(THREE, { shirt: [0xd8a03a, 0x6a8ad8][i], pants: 0x2b2f3a, hair: [0x2a1a10, 0x8a5a2a][i], seed: 90 + i, hairStyle: ['short', 'long'][i] }); S.add(Q.group); addHat(Q); return Q; });
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit);
  const mHat = new THREE.Mesh(foilG, foilM); mHat.scale.setScalar(0.55); mHat.position.set(0, 0.25, 0.04); MC.headPivot.add(mHat); hats.push(mHat);
  const MPOS = new THREE.Vector3(TX + 0.3, TOP, TZ - 0.12), MRY = -0.85, MS = 0.8;

  // ---------------- poses ----------------
  const SEAT = 0.47;
  function sitPose(Q, x, z, ry = 0) { Q.group.position.set(x, SEAT - 0.805, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.12); Q.armR.rotation.set(-0.5, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function standPose(Q, x, z, ry = 0) { Q.group.position.set(x, 0, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function walkPose(Q, t, sp = 7) { const s = Math.sin(t * sp); Q.legL.rotation.set(0.6 * s, 0, 0); Q.legR.rotation.set(-0.6 * s, 0, 0); Q.armL.rotation.set(-0.5 * s, 0, -0.08); Q.armR.rotation.set(0.5 * s, 0, 0.08); Q.group.position.y += Math.abs(s) * 0.05; }
  const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const HX = TX - 0.62, HZ = TZ - 0.05;
  const T1 = 4.55;                   // your first thought pops ('Today, everyone hears them')
  const TSOCK = 7.55, TSONG = 10.4, TMAIL = 13.85, TTWIST = 16.75, TPAY = 23.85, TFOIL = 25.75, TMIT = 29.25;
  const zoomM = (t) => smooth(TMIT - 0.02, TMIT + 0.1, t) * (1 - smooth(TMIT + 0.85, TMIT + 1.15, t)); // boom zoom on Mittens
  const zoomW = (t) => smooth(V.w5w - 0.1, V.w5w + 1.6, t) * (1 - smooth(21.75, 21.95, t));         // slow whisper push-in on the waiter

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  // light per phase: [sunDir, sun colour, sun intensity, zenith, horizon, hemi]
  const LIGHT = [
    [[0.75, 0.32, 0.6], 0xffd29a, 2.7, 0x5a96e0, 0xffd6a8, 1.0],  // 8 AM
    [[0.75, 0.32, 0.6], 0xffd29a, 2.7, 0x5a96e0, 0xffd6a8, 1.0],
    [[0.55, 0.6, 0.6], 0xfff0d8, 2.9, 0x3f8ae0, 0xcfe6ff, 1.05], // 10 AM
    [[0.2, 0.9, 0.45], 0xfff6e8, 3.0, 0x3a86e0, 0xd8ecff, 1.1],  // noon
    [[-0.3, 0.8, 0.55], 0xfff0d8, 2.9, 0x3f8ae0, 0xd8e8ff, 1.05], // 2 PM
    [[-0.3, 0.8, 0.55], 0xfff0d8, 2.9, 0x3f8ae0, 0xd8e8ff, 1.05],
    [[-0.6, 0.5, 0.6], 0xffdcaa, 2.8, 0x4a8ad8, 0xffd6a0, 1.0],   // 4 PM
    [[-0.75, 0.2, 0.6], 0xffa860, 2.6, 0x5a78c8, 0xff9a6a, 0.9],  // 6 PM
    [[-0.3, 0.6, 0.7], 0x8aa0ff, 0.3, 0x0a1238, 0x2a2a6a, 0.22],  // midnight
  ];
  const BUB = []; // filled every frame for the HUD: [obj, text, t0, t1, size, dy, style]

  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.22, contrast: 1.05, voff: 0, bloom: 0.25, bloomThreshold: 0.9, vignette: 0.3, dof: 0 };
    const ph = phaseOf(tt); out.ph = ph; const mins = minAt(tt); out.mins = mins; BUB.length = 0;
    const night = ph === 8 ? 1 : 0;
    // ---------- light ----------
    const L = LIGHT[ph]; const sd = new THREE.Vector3(...L[0]).normalize();
    sky.material.uniforms.zen.value.set(L[3]); sky.material.uniforms.hor.value.set(L[4]); S.fog.color.set(L[4]);
    sunL.color.set(L[1]); sunL.intensity = L[2]; hemi.intensity = L[5]; hemi.color.set(night ? 0x8a9aff : 0xdfeaff);
    let jump = 0; for (const p of PH.slice(1)) jump = Math.max(jump, 1 - Math.abs(tt - (p + 0.05)) / 0.22); jump = clamp(jump); out.flash = 0.2 * jump;
    bulbM.emissiveIntensity = night ? 2.4 : (ph === 7 ? 0.8 : 0); glows.forEach(g => g.material.opacity = night ? 0.8 : (ph === 7 ? 0.35 : 0)); lampL.forEach(l => l.intensity = night ? 5 : 0);
    litWin.emissiveIntensity = night ? 1.1 : (ph === 7 ? 0.7 : 0.2); for (const s of signs) s.emissiveIntensity = night ? 0.9 : 0.1;
    // ---------- hats ----------
    const hatOn = ph >= 7; hats.forEach(h => h.visible = hatOn);
    // ---------- you ----------
    sitPose(P, HX, HZ, HRY); let face = { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.3, 0] };
    let cupHeld = false;
    if (ph === 0) { const sip = smooth(2.9, 3.5, tt) * (1 - smooth(4.1, 4.5, tt)); P.armR.rotation.set(-0.5 - 1.6 * sip, 0, 0.12 - 0.5 * sip); cupHeld = sip > 0.2; P.headPivot.rotation.x = -0.15 * sip;
      face = tt < T1 ? { brows: 'neutral', eyes: 0.8 + 0.2 * (1 - sip), mouth: 'smile', look: [0.3, 0] } : { brows: 'up', eyes: 1.4, mouth: 'o', look: [0.9 * Math.sin(tt * 3), 0.3] };
      if (tt > T1) P.headPivot.rotation.y = 0.6 * Math.sin((tt - T1) * 2.2); }
    else if (ph === 1) { const sip = smooth(6.5, 6.9, tt) * (1 - smooth(7.4, 7.7, tt)); P.armR.rotation.set(-0.5 - 1.6 * sip, 0, 0.12 - 0.5 * sip); cupHeld = sip > 0.2;
      face = tt < 7.2 ? { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.2, 0] } : tt < TSOCK ? { brows: 'angry', eyes: 0.7, mouth: 'grit', look: [0, -0.3] } : { brows: 'worried', eyes: 1.35, mouth: 'o', look: [1, 0.4] };
      if (tt > TSOCK) P.headPivot.rotation.y = 0.5; }
    else if (ph === 2) { P.headPivot.rotation.z = 0.18 * Math.sin(tt * 7.2); P.armL.rotation.set(-0.9, 0, -0.2 + 0.2 * Math.sin(tt * 7.2)); face = tt < TSONG + 0.9 ? { brows: 'up', eyes: 0.6, mouth: 'smile', look: [0, 0.3] } : { brows: 'up', eyes: 1.35, mouth: 'o', look: [-0.6, 0.4] }; if (tt > TSONG + 0.9) P.headPivot.rotation.y = -0.5; }
    else if (ph === 3) { const ty = Math.sin(tt * 22) * (tt < TMAIL ? 1 : 0); P.armL.rotation.set(-1.15 + 0.05 * ty, 0, 0.25); P.armR.rotation.set(-1.15 - 0.05 * ty, 0, -0.25); P.headPivot.rotation.x = 0.2; P.headPivot.rotation.y = -0.35;
      face = tt < TMAIL ? { brows: 'neutral', eyes: 0.6, mouth: 'flat', look: [-0.4, -0.5] } : { brows: 'worried', eyes: 1.45, mouth: 'o', look: [-0.6, -0.4] }; }
    else if (ph === 4) { const k = smooth(TTWIST, TTWIST + 0.25, tt); P.armL.rotation.set(-0.5 - 2.3 * k, 0, -0.12 - 0.55 * k); P.armR.rotation.set(-0.5 - 2.3 * k, 0, 0.12 + 0.55 * k); face = k > 0.5 ? { brows: 'worried', eyes: 0.35, mouth: 'grit', look: [0, 0] } : { brows: 'neutral', eyes: 1, mouth: 'flat', look: [0, 0] }; P.headPivot.rotation.y = 0.25 * Math.sin(tt * 9) * k; }
    else if (ph === 5) { P.headPivot.rotation.y = 0.8; face = { brows: 'worried', eyes: 1.25, mouth: 'flat', look: [1, 0.2] }; }
    else if (ph === 6) { P.headPivot.rotation.y = 0.9; P.armR.rotation.set(-1.2, 0, 0.3); face = tt < TPAY + 0.4 ? { brows: 'up', eyes: 1.1, mouth: 'smile', look: [1, 0.1] } : { brows: 'up', eyes: 1.4, mouth: 'o', look: [1, 0.1] }; }
    else if (ph === 7) { P.headPivot.rotation.y = 0.2; P.armR.rotation.set(-2.2, 0, -0.3); face = { brows: 'worried', eyes: 0.8, mouth: 'flat', look: [0, 0.8] }; }
    else { P.headPivot.rotation.y = -0.25; face = { brows: 'up', eyes: 1.45, mouth: 'o', look: [1, 0.3] }; }
    setFace(P, face); life(P, tt, 0.5); P.group.updateMatrixWorld(true);
    // cup
    if (cupHeld) { P.armR.userData.end.getWorldPosition(tv); cup.position.copy(tv).add(v.set(0.0, 0.0, 0.05)); }
    else if (ph >= 2 || (ph === 1 && tt > 8.7)) cup.position.set(-9, -9, -9);
    else cup.position.set(TX - 0.25, TOP, TZ + 0.1);
    laptop.visible = ph === 3; if (ph === 3) { const md = tt > TMAIL + 0.3 ? 1 : 0; if (bossT.userData.mood !== md) drawBoss(md); }
    // chess pieces: Mittens moves one now and then
    pieces.forEach((g, i) => { const [px, pz] = g.userData.p; const mv = i === 3 ? 0.08 * Math.floor(ph / 2) : (i === 6 ? -0.06 * Math.floor((ph + 1) / 3) : 0); g.position.set(CBX + px + mv * 0.3, TOP + 0.02, CBZ + pz + mv); });
    // ---------- the waiter ----------
    Wt.group.visible = true; let wf = { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, 0] }; tray.visible = false;
    if (ph <= 1) { const x = ph === 0 ? 1.6 : lerp(1.6, TX + 0.8, easeOut(clamp((tt - 6.3) / 0.6))), z = ph === 0 ? -1.6 : lerp(-1.6, TZ - 0.45, easeOut(clamp((tt - 6.3) / 0.6)));
      standPose(Wt, x, z, ph === 0 ? faceTo(x, z, HX, HZ) : faceTo(x, z, HX, HZ)); if (ph === 1 && tt < 6.9) walkPose(Wt, tt, 9);
      Wt.armL.rotation.set(-1.3, 0, -0.2); tray.visible = true;
      if (ph === 0 && tt > T1) { wf = { brows: 'up', eyes: 1.4, mouth: 'o', look: [0, 0] }; }
      if (ph === 1 && tt > TSOCK + 0.15) { wf = { brows: 'angry', eyes: 0.75, mouth: 'grit', look: [0, 0] }; Wt.armR.rotation.set(-1.3 * smooth(8.4, 8.7, tt), 0, 0.2); if (tt > 8.7) { Wt.armR.userData.end.getWorldPosition(tv); } } }
    else if (ph === 2) { standPose(Wt, 2.9, 0.3, -0.9); Wt.headPivot.rotation.z = 0.2 * Math.sin(tt * 7.2 + 1); wf = { brows: 'angry', eyes: 0.7, mouth: 'flat' }; Wt.armL.rotation.set(-1.3, 0, -0.2); tray.visible = true; }
    else if (ph === 5) { standPose(Wt, 1.05, 0.55, faceTo(1.05, 0.55, HX, HZ)); Wt.armL.rotation.set(-1.0, 0.0, 0.9); Wt.armR.rotation.set(-1.0, 0.0, -0.9); wf = { brows: 'angry', eyes: 0.85, mouth: 'flat', look: [-0.5, 0] }; }
    else { standPose(Wt, 0.9, -4.6, 0.2); wf = { brows: 'angry', eyes: 0.8, mouth: 'flat' }; Wt.armL.rotation.set(-1.0, 0.0, 0.9); Wt.armR.rotation.set(-1.0, 0.0, -0.9); if (ph === 8) Wt.group.rotation.y = faceTo(0.9, -4.6, MPOS.x, MPOS.z); if (ph === 3) Wt.group.position.set(2.9, 0, 0.3); }
    setFace(Wt, wf); life(Wt, tt + 2, 0.5); Wt.group.updateMatrixWorld(true);
    if (tray.visible) { Wt.armL.userData.end.getWorldPosition(tv); tray.position.copy(tv).add(v.set(0, 0.06, 0)); }
    if (ph === 1 && tt > 8.7) { Wt.armR.userData.end.getWorldPosition(tv); cup.position.copy(tv).add(v.set(0, 0.03, 0)); }
    // ---------- the first date ----------
    sitPose(DA, DTX - 0.6, DTZ, Math.PI / 2); sitPose(DB, DTX + 0.6, DTZ, -Math.PI / 2);
    let fa = { brows: 'up', eyes: 1, mouth: 'smile', look: [0, 0] }, fb = { brows: 'up', eyes: 1, mouth: 'smile', look: [0, 0] };
    if (ph === 6) { if (tt > TPAY + 0.6) { const k = smooth(TPAY + 0.6, TPAY + 1.3, tt); DA.headPivot.rotation.y = 0; DB.headPivot.rotation.y = 0; fa = { brows: 'worried', eyes: 1.35, mouth: 'flat', look: [0, 0] }; fb = { brows: 'worried', eyes: 1.35, mouth: 'flat', look: [0, 0] }; DA.torso.rotation.z = -0.05 * k; } else { DA.headPivot.rotation.y = 0.15 * Math.sin(tt); }
      DA.armR.rotation.set(-1.0, 0, 0.2); DB.armL.rotation.set(-1.0, 0, -0.2); }
    else if (ph === 4) { fa = { brows: 'up', eyes: 1.4, mouth: 'o' }; fb = { brows: 'up', eyes: 1.4, mouth: 'o' }; DA.headPivot.rotation.y = -0.6; DB.headPivot.rotation.y = 0.6; }
    else if (ph >= 7) { DA.headPivot.rotation.y = ph === 8 ? -1.3 : -0.4; DB.headPivot.rotation.y = ph === 8 ? 1.3 : 0.4; fa = fb = { brows: 'worried', eyes: ph === 8 ? 1.4 : 0.9, mouth: ph === 8 ? 'o' : 'flat' }; }
    else if (ph === 2) { DA.headPivot.rotation.z = 0.18 * Math.sin(tt * 7.2 + 2); DB.headPivot.rotation.z = 0.18 * Math.sin(tt * 7.2 + 0.5); fa = fb = { brows: 'up', eyes: 0.6, mouth: 'smile' }; }
    else if (ph === 0 && tt > T1) { DA.headPivot.rotation.y = -0.9; DB.headPivot.rotation.y = 1.0; fa = fb = { brows: 'up', eyes: 1.35, mouth: 'o' }; }
    setFace(DA, fa); setFace(DB, fb); life(DA, tt + 4, 0.5); life(DB, tt + 6, 0.5);
    // ---------- the Unbothered Person ----------
    sitPose(UB, -1.7, 0.2, 0.25); { const bite = Math.max(0, Math.sin(tt * 2.2)); UB.armR.rotation.set(-1.2 - 0.9 * bite, 0, 0.35); UB.armL.rotation.set(-0.6, 0, -0.1); setFace(UB, { brows: 'neutral', eyes: 0.7, mouth: bite > 0.8 ? 'o' : 'flat', look: [0, 0] }); life(UB, tt + 8, 0.4); UB.group.updateMatrixWorld(true); UB.armR.userData.end.getWorldPosition(tv); sandwich.position.copy(tv).add(v.set(0.02, 0.05, 0.06)); sandwich.rotation.set(0.3, 0.25, 0); if (ph === 2) UB.headPivot.rotation.z = 0.15 * Math.sin(tt * 7.2); }
    // ---------- the crowd ----------
    crowd.forEach((Q, i) => { const x = Q.x, z = Q.z; let ry = 0.15 * Math.sin(i * 2.3), f = { brows: 'neutral', eyes: 1, mouth: i % 2 ? 'smile' : 'flat', look: [0, 0] };
      standPose(Q, x, z, ry);
      if ((ph === 0 && tt > T1 + i * 0.05) || ph === 1 || ph === 3) { ry = faceTo(x, z, HX, HZ); f = ph === 0 ? { brows: 'up', eyes: 1.4, mouth: 'o' } : { brows: 'up', eyes: 1.1, mouth: i % 3 ? 'smile' : 'o' }; }
      if (ph === 2) { ry = faceTo(x, z, HX, HZ) * 0.5; Q.group.position.y = 0.06 * Math.max(0, Math.sin(tt * 7.2 + i)); Q.headPivot.rotation.z = 0.2 * Math.sin(tt * 7.2 + i); Q.armL.rotation.z = -0.5 - 0.3 * Math.sin(tt * 7.2 + i); Q.armR.rotation.z = 0.5 + 0.3 * Math.sin(tt * 7.2 + i); f = { brows: 'up', eyes: 0.6, mouth: 'smile' }; }
      if (ph === 4 && tt > TTWIST) { ry = faceTo(x, z, crowd[(i + 3) % crowd.length].x, crowd[(i + 3) % crowd.length].z); f = { brows: i % 2 ? 'worried' : 'up', eyes: 1.4, mouth: 'o' }; if (i % 3 === 0) { Q.armL.rotation.set(-2.6, 0, -0.5); Q.armR.rotation.set(-2.6, 0, 0.5); } }
      if (ph === 5 || ph === 6) { ry = faceTo(x, z, DTX, DTZ) * (ph === 6 ? 1 : 0.4); f = { brows: 'neutral', eyes: 1, mouth: 'flat' }; }
      if (ph === 7) { ry = faceTo(x, z, 0, 4) * 0.6; f = { brows: 'worried', eyes: 0.85, mouth: 'flat', look: [0, 0.8] }; Q.armR.rotation.set(-2.5, 0, -0.4); }
      if (ph === 8) { ry = faceTo(x, z, MPOS.x, MPOS.z); f = { brows: 'up', eyes: 1.4, mouth: 'o' }; if (tt > 31.5 + (i % 4) * 0.15) { const c = Math.sin(tt * 13 + i); Q.armL.rotation.set(-1.4, 0, -0.35 + 0.3 * c); Q.armR.rotation.set(-1.4, 0, 0.35 - 0.3 * c); f = { brows: 'up', eyes: 1.2, mouth: 'smile' }; Q.group.position.y = 0.05 * Math.max(0, Math.sin(tt * 6.5 + i)); } }
      Q.group.rotation.y = ry; setFace(Q, f); life(Q, tt + i * 1.7, 0.6); });
    walkers.forEach((Q, i) => { const on = ph <= 3; Q.group.visible = on; if (!on) return; const dir = i ? -1 : 1; const x = dir * (-7 + ((tt * 0.9 + i * 5) % 14)); standPose(Q, x, i ? -5.6 : -4.9, dir * Math.PI / 2); walkPose(Q, tt + i, 7); setFace(Q, { mouth: 'smile', eyes: 1 }); life(Q, tt + 3 * i, 0.4); });
    // ---------- Mittens ----------
    let mm = 'neutral'; MC.headPivot.rotation.set(0, 0, 0);
    if (ph === 0) mm = tt < T1 ? 'neutral' : 'unimpressed';
    else if (ph === 1) mm = tt < TSOCK ? 'neutral' : 'smug';
    else if (ph === 2) mm = 'annoyed';
    else if (ph === 3) mm = tt < TMAIL ? 'sleepy' : 'shock';
    else if (ph === 4) mm = tt < TTWIST ? 'neutral' : 'scared';
    else if (ph === 5) mm = 'unimpressed';
    else if (ph === 6) mm = tt < TPAY ? 'neutral' : 'smug';
    else if (ph === 7) mm = 'annoyed';
    else mm = 'smug';
    const zm = zoomM(tt), zw = zoomW(tt);
    mit.position.copy(MPOS); mit.rotation.set(0, MRY, 0); mit.scale.setScalar(MS);
    if (ph === 0 || ph === 6 || ph === 1) MC.headPivot.rotation.x = 0.35 * (ph === 0 && tt > T1 ? 0 : 1); // studying the board
    setCatFace(mit, mm, 0.3); catLife(mit, tt, 1.1); if (ph === 4 && tt > TTWIST) { mit.position.y += 0.08 * Math.abs(Math.sin((tt - TTWIST) * 9)) * (1 - smooth(TTWIST + 0.6, TTWIST + 1.2, tt)); }
    if (ph !== 0 && ph !== 1 && ph !== 6) MC.headPivot.rotation.y = ph === 8 ? 0.55 : 0.2 * Math.sin(tt * 0.8);
    mit.updateMatrixWorld(true);
    // ---------- thought bubbles (HUD) ----------
    const B = (o, txt, a, b, size = 40, dy = 0.42, style = 0) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy, style]); };
    const end = PH.concat([TOT + 1]);
    const phEnd = (p) => end[p + 1] - 0.12;
    B(P.head, 'MMM. COFFEE.', T1, phEnd(0), 44);
    B(P.head, 'TASTES LIKE SOCKS.', TSOCK, phEnd(1), 46);
    B(P.head, '♪ LA LA LAAA ♪', 9.75, phEnd(2), 44);
    if (ph === 2) crowd.forEach((Q, i) => { if (i % 2 === 0 || i === 3) B(Q.head, '♪ LA LA ♪', TSONG + i * 0.07, phEnd(2), 28, 0.4); });
    B(Wt.head, '♪ LA LA ♪', TSONG + 0.2, phEnd(2), 28, 0.4);
    B(P.head, "THIS COULD'VE BEEN AN EMAIL", TMAIL, phEnd(3), 40);
    const TW = ['I LEFT THE OVEN ON', 'NICE SHOES', 'IS THAT A CAT?', 'LATE AGAIN', 'PIGEON!', "WHO'S HE?", 'NAP TIME', 'WIFI?', 'PIZZA...', 'OOPS', 'HE CAN HEAR US'];
    if (ph === 4) { crowd.forEach((Q, i) => B(Q.head, TW[i], TTWIST + (i % 5) * 0.06, phEnd(4), 30, [0.4, 0.95, 1.5][i % 3])); B(DA.head, 'CUTE.', TTWIST + 0.1, phEnd(4), 30, 0.4); B(UB.head, 'SANDWICH.', TTWIST + 0.15, phEnd(4), 30, 0.4); }
    B(Wt.head, 'SOCKS?!', V.w5w + 0.3, phEnd(5), 48, 0.45);
    B(DA.head, 'I HOPE THEY PAY', TPAY, phEnd(6), 36, 0.42); B(DB.head, 'I HOPE THEY PAY', TPAY + 0.12, phEnd(6), 36, 0.42);
    if (ph === 7) { B(P.head, 'STILL LOUD.', TFOIL + 0.6, phEnd(7), 40); [0, 3, 6, 9].forEach((i, k) => B(crowd[i].head, ['NOT WORKING', 'I LOOK SILLY', 'ITCHY', 'CAN YOU HEAR ME?'][k], TFOIL + 0.9 + k * 0.1, phEnd(7), 28, 0.55)); B(UB.head, 'SANDWICH.', TFOIL + 1.2, phEnd(7), 28, 0.55); }
    if (ph === 8) { B(MC.head, 'CHECKMATE IN 3.', TMIT, TOT + 1, 66, 0.3, 1); [1, 4, 8].forEach((i, k) => B(crowd[i].head, ['IS HE WINNING?', 'GENIUS', '...'][k], TMIT + 1.4 + k * 0.1, TOT + 1, 28, 0.55)); [0, 2, 5, 7].forEach((i, k) => B(crowd[i].head, ['GG', 'BRAVO!', 'TEACH ME', 'GG'][k], 31.7 + k * 0.45, TOT + 1, 28, 0.9)); }
    // ---------- camera ----------
    const C = camAt(tt, ph);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (zm > 0) { MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(Math.sin(MRY) * 1.1 + 0.15, 0.15, Math.cos(MRY) * 1.1 + 0.4)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(tv.clone().add(v.set(0, 0.12, 0)), zm)); cam.fov = lerp(C.fov, 34, zm); }
    if (zw > 0) { Wt.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(-0.6, 0.0, 2.1)); cam.position.lerp(fpos, zw); cam.lookAt(C.look.clone().lerp(tv.clone().add(v.set(0, -0.15, 0)), zw)); cam.fov = lerp(C.fov, 40, zw); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    sky.scale.setScalar(2500); sky.position.copy(cam.position);
    const look = C.look; const shy = 14; sunL.position.copy(look).addScaledVector(sd, shy * 3); sunL.target.position.copy(look); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.55).add(v.set(0, 0.4, 0)); faceL.intensity = night ? 3.5 : 2.6;
    out.scene = S; out.camera = cam; out.zoom = Math.max(zm, zw); out.zoomM = zm; out.zoomW = zw; out.focus = zm > 0.5 ? mit : zw > 0.5 ? Wt.group : ph === 6 ? DA.group : P.group;
    out.shake = 0.05 * pulse(tt, TTWIST, 0.5) + 0.04 * pulse(tt, TMIT, 0.4) + 0.03 * jump;
    if (night) { out.env = 0.07; out.exposure = 1.0; out.bloom = 0.5; out.bloomThreshold = 0.75; out.sat = 1.3; }
    if (ph === 7) { out.sat = 1.28; }
    return out;
  }
  // ---------------- camera per phase ----------------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const base = { pos: V3(0.35, 1.55, 5.7), look: V3(0.0, 1.05, 1.5), fov: 46 };
  const wide = { pos: V3(0.3, 2.3, 7.6), look: V3(0.1, 1.15, 0.2), fov: 50 };
  const endS = { pos: V3(0.35, 2.05, 5.9), look: V3(0.15, 1.2, 0.9), fov: 48 };
  function camAt(tt, ph) {
    let r;
    if (ph === 0) { const a = { pos: V3(0.0, 1.45, 4.4), look: V3(-0.2, 1.05, 1.7), fov: 46 }; r = mix(a, base, smooth(T1, T1 + 1.2, tt)); }
    else if (ph === 1) { r = mix({ pos: V3(0.3, 1.6, 6.0), look: V3(0.12, 1.2, 1.4), fov: 46 }, { pos: V3(0.35, 1.6, 5.6), look: V3(0.15, 1.25, 1.4), fov: 46 }, smooth(6.4, 9.0, tt)); }
    else if (ph === 2) { r = mix(base, wide, smooth(TSONG - 0.2, TSONG + 1.2, tt)); }
    else if (ph === 3) { const a = { pos: V3(0.2, 1.45, 3.9), look: V3(-0.2, 1.0, 1.75), fov: 46 }; r = mix(a, { pos: V3(0.25, 1.45, 3.6), look: V3(-0.2, 1.05, 1.75), fov: 46 }, smooth(13.2, 15.9, tt)); }
    else if (ph === 4) { r = mix(base, wide, smooth(TTWIST - 0.1, TTWIST + 0.5, tt)); r.pos.z += 0.25 * smooth(TTWIST, 18.7, tt); }
    else if (ph === 5) { r = { pos: V3(0.6, 1.6, 5.6), look: V3(0.4, 1.2, 1.0), fov: 46 }; }
    else if (ph === 6) { const a = { pos: V3(1.85, 1.6, 4.2), look: V3(1.95, 1.15, 0.0), fov: 46 }; r = mix(a, { pos: V3(1.95, 1.6, 3.7), look: V3(1.95, 1.2, -0.1), fov: 46 }, smooth(22.1, 25.5, tt)); }
    else if (ph === 7) { r = mix(wide, { pos: V3(0.2, 2.1, 6.8), look: V3(0.1, 1.15, 0.6), fov: 50 }, smooth(25.7, 29.0, tt)); }
    else { const k = Math.max(0, tt - (TMIT + 1.1)); r = mix({ pos: V3(0.4, 1.7, 4.8), look: V3(0.2, 1.05, 1.3), fov: 48 }, endS, smooth(TMIT + 0.9, TMIT + 3.0, tt)); r.pos.z += 0.02 * k; r.pos.y += 0.01 * k; const a = 0.55 * clamp((TOT - tt) / (TOT - 30.2)); const dx = r.pos.x - r.look.x, dz = r.pos.z - r.look.z; r.pos.x = r.look.x + dx * Math.cos(a) + dz * Math.sin(a); r.pos.z = r.look.z - dx * Math.sin(a) + dz * Math.cos(a); r.pos.y += 0.5 * a; }
    return { pos: r.pos.clone(), look: r.look.clone(), fov: r.fov };
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  // a thought bubble: a soft cloud with two small circles down to the head
  function drawThought(ctx, x, y, hx, hy, text, age, dur, size, big) {
    if (age < 0) return; const pop = age < 0.16 ? 0.4 + 0.6 * easeOut(age / 0.16) + 0.12 * Math.sin(age / 0.16 * Math.PI) : 1;
    ctx.save(); ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(text).width + size * 1.1, h = size * 1.7;
    const cx = clamp(x, w / 2 + 24, 1080 - w / 2 - 24);
    ctx.fillStyle = big ? '#fff7d6' : '#ffffff'; ctx.strokeStyle = '#111'; ctx.lineWidth = big ? 7 : 5;
    // trail circles
    for (const [k, r] of [[0.35, size * 0.16], [0.68, size * 0.24]]) { const px = lerp(hx, cx, k), py = lerp(hy, y, k); ctx.beginPath(); ctx.arc(px, py, r * Math.min(1, pop), 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.translate(cx, y - h / 2); ctx.scale(pop, pop);
    ctx.beginPath(); const n = Math.max(5, Math.round(w / (size * 0.9))); // cloud: rounded rect + bumps
    for (let i = 0; i < n; i++) { const bx = -w / 2 + (i + 0.5) * w / n; ctx.moveTo(bx + size * 0.5, -h / 2 + 4); ctx.arc(bx, -h / 2 + 4, size * 0.5, 0, 7); ctx.moveTo(bx + size * 0.5, h / 2 - 4); ctx.arc(bx, h / 2 - 4, size * 0.5, 0, 7); }
    ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; if (big) ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.roundRect(-w / 2 + ctx.lineWidth * 0.6, -h / 2 + ctx.lineWidth * 0.6, w - ctx.lineWidth * 1.2, h - ctx.lineWidth * 1.2, h / 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2);
    ctx.restore(); }
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    if (!(st.rw > 0)) { const camO = st.camera;
      for (const [o, txt, a, b, size, dy, style] of BUB) { if (st.zoomW > 0.3 && o !== Wt.head) continue; if (st.zoomM > 0.3 && o !== MC.head) continue;
        o.updateMatrixWorld(true); o.getWorldPosition(tv); const ph = proj(tv.clone(), camO); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (!p || !ph) continue;
        const sz = style ? size : size * clamp(1.15 - (st.zoom || 0) * 0.1, 0.8, 1.2); const y = clamp(p[1] - (style ? 60 : 30), 480, 1560); drawThought(ctx, p[0], y, ph[0], ph[1] - 40, txt, tt - a, b - a, sz, style === 1); } }
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF EVERYONE COULD', size: 74 }, { text: 'HEAR YOUR THOUGHTS?', size: 88, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.6, y: 0.1 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    if (t > 2.65 && st.zoom < 0.3) drawSideCounter(ctx, W, 1920, { label: fmtClock(st.mins), value: thoughtsAt(st.mins).toLocaleString('en-US'), note: 'THOUGHTS HEARD', y: 1920 * 0.105, size: 76, bump: Math.max(0, ...PH.slice(1).map(p => pulse(tt, p, 0.4))) });
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
