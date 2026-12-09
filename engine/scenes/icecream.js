import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawBubble, drawTeaser, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 9 episode: "What if your ice cream and the polar ice melted at the same speed?"  (plan_december 'ice-cream-melt', type DUEL).
// Duel: YOUR CONE vs THE POLES, tied by the rule; own counter = % MELTED (big, top centre) + SEA +S m, S = 70 m x p (USGS: ~70 m if all ice melted).
// ★★ opening: frame 0 = the END STATE (100 %, +70 m: you on a pink inflatable flamingo with an empty cone, Mittens on the ring, only the lighthouse
// top above the sea, a floating car and the floating gelato kiosk), title on screen + spoken, 1.4 s hold, ◀◀ REWIND (the sea drains back) to the
// promenade of a seaside town on a hot day.  Steps: 1 % beach gone (umbrella floats off with its sunbather) -> 3 % 2 m you're afloat -> 5 % cars
// float -> 10 % 7 m the gelato shop floats off, still open -> TWIST you eat faster, it melts in your mouth too (counter spins) -> BRAIN FREEZE shout +
// Mittens stare (boom zoom) -> 40 % 28 m the church clock -> 70 % 49 m hilltop café is beachfront -> 90 % 63 m only the lighthouse -> 100 % (loop).
// Place: a seaside town promenade + the hill behind it (new).  Cast: THE SUNBATHER (new), THE GELATO SELLER (new), THE CAFÉ COUPLE (new).
const FONT = '"Inter Display", Inter, sans-serif';
const TOT = 37.4; export { TOT };
const HOLD = 1.4, RW = 2.6;
const V = { w1: 3.55, w2: 7.7, w3: 10.25, w4: 12.45, w5: 14.6, w6: 19.05, w6s: 22.35, w7: 23.95, w8: 27.15, w9: 30.35, w10: 32.55, w11: 34.1 };
const I = { drip: 5.0, p1: 8.55, p3: 10.25, p5: 12.45, p10: 14.6, eat: 19.05, freeze: 22.3, p40: 23.95, p70: 27.15, p90: 30.35 };
const KF = [[0, 0], [RW, 0], [I.drip, 0.15], [7.7, 0.5], [8.55, 1], [10.15, 1.6], [10.25, 3], [12.35, 3.6], [12.45, 5], [14.5, 6], [14.6, 10], [19.05, 12], [22.2, 38], [23.85, 39], [23.95, 40], [27.05, 46], [27.15, 70], [30.25, 76], [30.35, 90], [TOT, 100]];
function pctOf(t) { for (let i = 1; i < KF.length; i++) { const [t1, n1] = KF[i], [t0, n0] = KF[i - 1]; if (t < t1) { const u = clamp((t - t0) / Math.max(1e-6, t1 - t0)); return n0 + (n1 - n0) * (t1 - t0 < 0.2 ? smooth(0, 1, u) : u); } } return 100; }
const seaOf = (p) => 0.7 * p;   // metres, p in %
// ground height along z (inland = -z): beach, 2 m promenade, 5 m upper street, the hill, the 48 m plateau
const G = (z) => z > 24 ? -2 : z > 0 ? 0.75 - z * 2.75 / 24 : z > -12 ? 2.0 : z > -18 ? 5.0 : z > -70 ? 5 + (-18 - z) * 0.83 : 48.2;
// the flamingo's z for a sea level S (keyframes at the set pieces)
const FZK = [[0, -1.5], [2.0, -1.5], [3.5, -5.2], [7, -8.5], [12, -12.5], [28, -26.5], [49, -61.5], [63, -71.5], [70, -74.5]];
function fzOf(S) { for (let i = 1; i < FZK.length; i++) { const [s1, z1] = FZK[i], [s0, z0] = FZK[i - 1]; if (S < s1) return lerp(z0, z1, smooth(0, 1, (S - s0) / (s1 - s0))); } return FZK[FZK.length - 1][1]; }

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

  // ---------------- scene, light (hot golden afternoon) ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(48, W / H, 0.05, 4000);
  const sky = makeSkyDome(THREE, 0x3f8ee6, 0xffdcae, [-0.4, 0.35, 0.8]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xe8f2ff, 0x8a7a60, 0.9); S.add(hemi);
  const sunDir = new THREE.Vector3(0.45, 0.62, 0.65).normalize();
  const sunL = new THREE.DirectionalLight(0xffd8a4, 3.0); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 2.6, 7, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0xffe2c0, 60, 420);

  // ---------------- ground: beach, sea wall, promenade, upper street, hill, plateau ----------------
  const sandT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ecd29a'; c.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 4000; i++) { const k = r(); c.fillStyle = k > 0.5 ? 'rgba(255,240,200,0.5)' : 'rgba(190,160,110,0.4)'; c.fillRect(r() * w, r() * h, 2, 2); } });
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(30, 4);
  const pavT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8c8ac'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8a688'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  pavT.wrapS = pavT.wrapT = THREE.RepeatWrapping; pavT.repeat.set(120, 6);
  const grassT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7cae4a'; c.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 3000; i++) { c.fillStyle = r() > 0.5 ? 'rgba(150,200,90,0.5)' : 'rgba(80,130,50,0.5)'; c.fillRect(r() * w, r() * h, 3, 3); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(30, 15);
  { const beach = new THREE.Mesh(new THREE.PlaneGeometry(240, Math.hypot(24, 2.75)), new THREE.MeshStandardMaterial({ map: sandT, roughness: 0.95 })); beach.rotation.x = -Math.PI / 2 + Math.atan2(2.75, 24); beach.position.set(0, -0.625, 12); beach.receiveShadow = true; beach.name = 'beach'; S.add(beach);
    const sea0 = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), M(0xc8b080, 1)); sea0.rotation.x = -Math.PI / 2; sea0.position.set(0, -2.2, 900); sea0.name = 'seabed'; S.add(sea0);
    const prom = new THREE.Mesh(BX(240, 4.2, 12), new THREE.MeshStandardMaterial({ map: pavT, roughness: 0.85 })); prom.position.set(0, -0.1, -6); prom.receiveShadow = true; prom.castShadow = true; prom.name = 'promenade'; S.add(prom);
    const wallT = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#c9b48e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8946e'; c.lineWidth = 3; for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 32; x < w; x += 64) c.strokeRect(x, y, 64, 32); });
    wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(60, 1);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(240, 2.6), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.9 })); wall.position.set(0, 0.7, 0.001); wall.receiveShadow = true; wall.name = 'seawall'; S.add(wall);
    const up = new THREE.Mesh(BX(240, 6, 6.1), new THREE.MeshStandardMaterial({ map: pavT, roughness: 0.85 })); up.position.set(0, 2.0, -15); up.receiveShadow = true; up.castShadow = true; up.name = 'upperstreet'; S.add(up);
    const L = Math.hypot(52, 43.2); const hill = new THREE.Mesh(BX(260, 2, L), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); hill.rotation.x = Math.atan2(43.2, 52); hill.position.set(0, (5 + 48.2) / 2 - 1.0 * Math.cos(Math.atan2(43.2, 52)), -44 - Math.sin(Math.atan2(43.2, 52))); hill.receiveShadow = true; hill.name = 'hill'; S.add(hill);
    const fill = new THREE.Mesh(BX(260, 50, 52), M(0x6a9a40, 0.95)); fill.position.set(0, -20 + 4.9, -44 - 0); fill.name = 'hillfill'; fill.visible = false; S.add(fill);
    const plat = new THREE.Mesh(BX(260, 50, 120), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); plat.position.set(0, 48.2 - 25, -130); plat.receiveShadow = true; plat.name = 'plateau'; S.add(plat);
    // steps up from the promenade + the hill street (a paved strip up the middle)
    const st = new THREE.Mesh(BX(5, 2, L), new THREE.MeshStandardMaterial({ map: pavT, roughness: 0.85 })); st.rotation.x = hill.rotation.x; st.position.copy(hill.position).add(v.set(0, 0.06, 0)); st.receiveShadow = true; st.name = 'hillstreet'; S.add(st); }
  // promenade railing, bench, lamps, palm trees
  { const B = Builder(); const iron = M(0x2a4a6a, 0.5, 0.4), wood = M(0xb8743a, 0.7);
    for (let x = -60; x <= 60; x += 1.2) if (Math.abs(x) > 2.6) B.add(CY(0.03, 0.03, 0.9, 6), iron, x, 2.45, -0.25);
    B.add(BX(56, 0.06, 0.06), iron, -31.6, 2.9, -0.25); B.add(BX(56, 0.06, 0.06), iron, 31.6, 2.9, -0.25);
    for (const x of [-6, 7.5, 20, -19]) { B.add(CY(0.07, 0.09, 4.2, 8), iron, x, 4.1, -1.2); B.add(SP(0.22, 10, 8), M(0xfff2c8, 0.4), x, 6.3, -1.2); }
    for (let i = 0; i < 4; i++) B.add(RB(1.6, 0.05, 0.11, 0.02), wood, 3.4, 2.46, -2.3 - i * 0.13); B.add(RB(1.6, 0.4, 0.05, 0.02), wood, 3.4, 2.75, -2.75, -0.15, 0, 0); B.add(BX(0.06, 0.45, 0.5), iron, 2.65, 2.22, -2.5); B.add(BX(0.06, 0.45, 0.5), iron, 4.15, 2.22, -2.5);
    for (const x of [-10, 12, -24, 26]) { for (let k = 0; k < 7; k++) B.add(CY(0.17 - k * 0.012, 0.19 - k * 0.012, 0.85, 8), M(0x8a6a4a, 0.9), x + k * 0.05, 2.4 + k * 0.82, -3.2); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; B.add(BX(2.4, 0.06, 0.55), M(0x3f8a3a, 0.8), x + 0.35 + Math.cos(a) * 1.1, 8.0 - 0.25, -3.2 + Math.sin(a) * 1.1, 0, -a, -0.35); } }
    B.build(S); }
  // seafront houses on the promenade (z = -10), upper-street houses (z = -17), hill rows; the central street (|x| < 4) stays free
  const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe8f0, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8, 0xffffff, 0xbfe3d0].map(c => M(c, 0.85));
  const roofs = [0xc0603e, 0xa85a40, 0x9a4a36, 0x4a6a9a].map(c => M(c, 0.75)); const glass = M(0x4a7aa8, 0.15, 0.3), shut = [0x2f8ab0, 0x3f8a5a, 0x2a5ab0, 0xe0a040].map(c => M(c, 0.7)), corn = M(0xfff4e0, 0.7);
  { const B = Builder(); const R = rng(17); let hi = 0;
    function house(x0, w, zf, base, fl) { const fh = 2.9, h = fl * fh + 0.4, d = 6, cx = x0 + w / 2, wm = walls[Math.floor(R() * walls.length)]; const b0 = base - 6;
      B.add(BX(w - 0.1, h + 6, d), wm, cx, b0 + (h + 6) / 2, zf - d / 2); B.add(BX(w + 0.1, 0.3, 0.4), corn, cx, base + h - 0.1, zf + 0.1);
      B.add(new THREE.CylinderGeometry(0.01, w * 0.62, 1.8, 4, 1), roofs[hi % 4], cx, base + h + 0.9, zf - d / 2, 0, Math.PI / 4, 0, [1, 1, d / w]);
      const nw = Math.max(1, Math.floor(w / 2.1)); for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = x0 + (i + 0.5) * w / nw, wy = base + f * fh + 1.5;
        if (f === 0 && i === 0) { B.add(BX(1.0, 2.1, 0.08), shut[(hi + 2) % 4], wx, base + 1.05, zf + 0.02); continue; }
        B.add(BX(0.85, 1.3, 0.06), glass, wx, wy, zf + 0.03); const sm = shut[(f + i + hi) % 4]; B.add(BX(0.4, 1.3, 0.05), sm, wx - 0.64, wy, zf + 0.04); B.add(BX(0.4, 1.3, 0.05), sm, wx + 0.64, wy, zf + 0.04);
        if ((f + i + hi) % 3 === 1 && f > 0) B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.75, zf + 0.3); }
      hi++; }
    const row = (zf, baseFn, fl0, skip) => { let x = -70; while (x < 70) { const w = 5 + R() * 3.5; if (x + w > -4 && x < 4) { x = 4; continue; } if (skip && skip(x, w)) { x += w; continue; } house(x, w, zf, baseFn(zf - 3), fl0 + Math.floor(R() * 2)); x += w + 0.1; } };
    row(-10.1, () => 2.0, 2); row(-18.1, () => 5.0, 2);
    for (let zf = -24; zf > -69; zf -= 7) row(zf, (z) => G(z) - 0.2, 1, (x, w) => (zf < -26 && zf > -42 && x + w > -10 && x < 1) || (zf < -60 && x + w > -1 && x < 9));
    const Gp = new THREE.Group(); B.build(Gp); Gp.traverse(o => { if (o.isMesh) o.name = 'house'; }); S.add(Gp); }
  // trees on the hill
  { const B = Builder(); const R = rng(23); for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 120, z = -20 - R() * 75; if (Math.abs(x) < 5) continue; const y = G(z); B.add(CY(0.15, 0.2, 2.2, 7), M(0x6a4a2e, 0.85), x, y + 1.1, z); B.add(SP(1.4 + R() * 0.6, 10, 8), M([0x4f9a3a, 0x62aa44, 0x3f8a3a][i % 3], 0.85), x, y + 3.1, z); } B.build(S); }
  // shop sign on the seafront
  { const t = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#2f6ad8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 66px ${FONT}`; c.fillText('BAR MARINA', w / 2, 90); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); s.position.set(-8, 5.4, -10.0); S.add(s); }

  // ---------------- the church (clock at 28 m) ----------------
  const CH = new THREE.Vector3(-2.4, G(-33), -33);
  const clockT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = '#2a2a2a'; c.stroke(); c.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(128 + Math.cos(a) * 96 - 5, 128 + Math.sin(a) * 96 - 5, 10, 10); }
    c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 50, 128 - 30); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 40); c.stroke(); });
  { const B = Builder(); const stone = M(0xf2e2c4, 0.85), roof = M(0x8a4a36, 0.7); const tb = CH.y - 3, top = 36;
    B.add(BX(4.0, top - tb, 4.0), stone, CH.x, (tb + top) / 2, CH.z); B.add(BX(4.3, 0.35, 4.3), M(0xfff4e0, 0.7), CH.x, top, CH.z);
    B.add(new THREE.ConeGeometry(2.2, 6.5, 4), roof, CH.x, top + 3.4, CH.z, 0, Math.PI / 4, 0);
    B.add(BX(0.9, 1.6, 0.1), M(0x3a2a20, 0.6), CH.x, 33.8, CH.z + 2.02);
    B.add(BX(7.5, 9, 14), stone, CH.x - 5.8, CH.y + 1.5, CH.z - 5); B.add(new THREE.CylinderGeometry(0.01, 5.6, 3.4, 4, 1), roof, CH.x - 5.8, CH.y + 7.6, CH.z - 4, 0, Math.PI / 4, 0, [1, 1, 1.8]);
    const Gc = new THREE.Group(); B.build(Gc); Gc.traverse(o => { if (o.isMesh) o.name = 'church'; }); S.add(Gc); }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), new THREE.MeshStandardMaterial({ map: clockT, roughness: 0.5 })); clock.position.set(CH.x, 30.6, CH.z + 2.03); clock.name = 'clock'; S.add(clock);

  // ---------------- hilltop café terrace (48.5 m) ----------------
  const CAF = new THREE.Vector3(3.4, 48.5, -66.5);
  { const B = Builder(); B.add(BX(7, 0.3, 5), M(0xb07a4a, 0.75), CAF.x, CAF.y - 0.15, CAF.z); B.add(BX(7, 8, 5), M(0xe8d2b0, 0.9), CAF.x, CAF.y - 4.3, CAF.z);
    for (const dx of [-1.6, 1.6]) { B.add(CY(0.45, 0.45, 0.05, 18), M(0xffffff, 0.5), CAF.x + dx, CAF.y + 0.75, CAF.z + 0.6); B.add(CY(0.04, 0.04, 0.75, 8), M(0x333333, 0.5), CAF.x + dx, CAF.y + 0.37, CAF.z + 0.6);
      B.add(CY(0.03, 0.03, 2.4, 8), M(0xdddddd, 0.5), CAF.x + dx, CAF.y + 1.2, CAF.z + 0.6); B.add(new THREE.ConeGeometry(1.3, 0.55, 12), M(dx < 0 ? 0xe04a4a : 0x2fa0e0, 0.7), CAF.x + dx, CAF.y + 2.45, CAF.z + 0.6); }
    B.add(BX(7.2, 3.2, 0.2), M(0xf6e4c0, 0.85), CAF.x, CAF.y + 1.6, CAF.z - 2.5); B.build(S); }
  { const t = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#e04a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 70px ${FONT}`; c.fillText('CAFÉ BELVEDERE', w / 2, 92); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); s.position.set(CAF.x, CAF.y + 2.6, CAF.z - 2.38); S.add(s); }
  const cafe = []; for (const [dx, sh, hr] of [[-1.6, 0x8a5bc8, 0x2a1a10], [1.6, 0x3fae7a, 0xd8b060]]) { const Q = makePerson(THREE, { shirt: sh, pants: 0x34405a, hair: hr, skin: dx < 0 ? 0xc89070 : 0xf0c8a8, seed: dx < 0 ? 41 : 43, hairStyle: dx < 0 ? 'side' : 'long' }); Q.group.rotation.order = 'YXZ'; S.add(Q.group);
    const cup = new THREE.Mesh(CY(0.05, 0.04, 0.09, 12), M(0xffffff, 0.4)); S.add(cup); cafe.push({ Q, dx, cup }); }

  // ---------------- the lighthouse (base 48.2 m, top 74 m) ----------------
  const LH = new THREE.Vector3(-1.2, 48.2, -86);
  { const B = Builder(); const n = 6, hh = 21 / n; for (let i = 0; i < n; i++) { const r0 = 2.4 - i * 0.22, r1 = 2.4 - (i + 1) * 0.22; B.add(CY(r1, r0, hh, 24), M(i % 2 ? 0xd8342c : 0xfafafa, 0.6), LH.x, LH.y + hh * (i + 0.5), LH.z); }
    B.add(CY(1.9, 1.9, 0.3, 24), M(0x2a2a30, 0.5), LH.x, LH.y + 21.15, LH.z); B.add(CY(1.2, 1.2, 2.2, 16), M(0xfff6c8, 0.2, 0.2), LH.x, LH.y + 22.4, LH.z);
    B.add(new THREE.ConeGeometry(1.5, 1.6, 16), M(0xd8342c, 0.6), LH.x, LH.y + 24.3, LH.z); B.add(SP(0.25, 10, 8), M(0x2a2a30, 0.5), LH.x, LH.y + 25.2, LH.z);
    const Gl = new THREE.Group(); B.build(Gl); Gl.traverse(o => { if (o.isMesh) o.name = 'lighthouse'; }); S.add(Gl); }
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff0b0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); lamp.scale.setScalar(6); lamp.position.set(LH.x, LH.y + 22.4, LH.z); S.add(lamp);

  // ---------------- the sea (a rising plane with gentle waves) ----------------
  const seaGeo = new THREE.PlaneGeometry(700, 700, 110, 110); seaGeo.rotateX(-Math.PI / 2); const seaP = seaGeo.attributes.position; const seaBase = Float32Array.from(seaP.array);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x2aa6c8, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.84 });
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = true; sea.name = 'sea'; sea.renderOrder = 5; S.add(sea);
  const foamT = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.65, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: foamT, transparent: true, depthWrite: false, opacity: 0.8 })); foam.rotation.x = -Math.PI / 2; foam.renderOrder = 6; S.add(foam);
  const waveH = (x, z, t) => 0.07 * Math.sin(x * 0.35 + t * 1.6) + 0.05 * Math.sin(z * 0.5 - t * 2.1) + 0.03 * Math.sin((x + z) * 0.9 + t * 3);

  // ---------------- beach: umbrella + THE SUNBATHER, towels, a sandcastle ----------------
  const umb = new THREE.Group(); { const B = Builder(); B.add(CY(0.03, 0.03, 2.2, 8), M(0xffffff, 0.5), 0, 1.1, 0); for (let k = 0; k < 8; k++) B.add(new THREE.ConeGeometry(1.25, 0.5, 3, 1, true, k / 8 * Math.PI * 2, Math.PI / 4), M(k % 2 ? 0xffffff : 0xff6a3a, 0.7), 0, 2.2, 0); B.build(umb); } umb.traverse(o => { if (o.isMesh) o.material.side = THREE.DoubleSide; }); S.add(umb);
  const sunb = makePerson(THREE, { shirt: 0xffd23f, pants: 0x2fa0e0, hair: 0x1a1a1a, skin: 0xd09068, seed: 22, hairStyle: 'short' }); sunb.group.rotation.order = 'YXZ'; S.add(sunb.group);
  const UMB0 = new THREE.Vector3(-1.0, G(2.4), 2.4);
  { const B = Builder(); B.add(BX(0.9, 0.02, 1.9), M(0x3fae7a, 0.8), -1.6, G(3.4) + 0.03, 3.4, Math.atan2(2.75, 24)); B.add(BX(0.9, 0.02, 1.9), M(0xff8fb0, 0.8), 4.6, G(3.8) + 0.03, 3.8, Math.atan2(2.75, 24));
    B.add(CY(0.35, 0.45, 0.4, 10), M(0xe8c888, 0.95), 2.4, G(4.4) + 0.15, 4.4); B.add(CY(0.18, 0.25, 0.3, 10), M(0xe8c888, 0.95), 2.4, G(4.4) + 0.5, 4.4); B.add(CY(0.12, 0.12, 0.25, 6), M(0xe8c888, 0.95), 2.75, G(4.4) + 0.1, 4.7);
    B.add(SP(0.3, 12, 10), M(0xffffff, 0.6), 5.8, G(3.0) + 0.3, 3.0); B.build(S); }
  const ball = new THREE.Mesh(SP(0.32, 16, 12), M(0xff4040, 0.5)); S.add(ball);

  // ---------------- parked cars on the promenade road (float at ~2.6 m) ----------------
  function mkCar(col) { const g = new THREE.Group(); const body = new THREE.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.25 }); const B = Builder();
    B.add(RB(1.75, 0.72, 4.0, 0.28), body, 0, 0.66, 0); B.add(RB(1.6, 0.66, 2.1, 0.3), body, 0, 1.28, -0.2); B.add(BX(1.62, 0.46, 1.9), M(0x2a3a4a, 0.08, 0.5), 0, 1.3, -0.2);
    for (const x of [-0.82, 0.82]) for (const z of [-1.3, 1.3]) B.add(CY(0.33, 0.33, 0.24, 18), M(0x1a1a1a, 0.8), x, 0.33, z, 0, 0, Math.PI / 2);
    B.add(BX(0.38, 0.14, 0.06), M(0xfff2c4, 0.3), -0.55, 0.74, 2.0); B.add(BX(0.38, 0.14, 0.06), M(0xfff2c4, 0.3), 0.55, 0.74, 2.0); B.build(g); g.traverse(o => { if (o.isMesh) o.name = 'car'; }); S.add(g); return g; }
  const cars = [{ g: mkCar(0xf2c230), x0: 5.6, z0: -7.6, ry: 1.57, ox: 6.4, oz: -6.5, ph: 0 }, { g: mkCar(0xd8342c), x0: -6.2, z0: -7.4, ry: 1.57, ox: -6.0, oz: -2.5, ph: 2 }];

  // ---------------- the gelato kiosk + THE GELATO SELLER (upper street, 5 m) ----------------
  const kiosk = new THREE.Group();
  { const B = Builder(); B.add(RB(2.6, 1.1, 1.8, 0.08), M(0xfff4e8, 0.6), 0, 0.55, 0); B.add(BX(2.7, 0.12, 1.9), M(0xff8fb0, 0.6), 0, 1.15, 0); B.add(BX(0.08, 1.3, 0.08), M(0xffffff, 0.5), -1.25, 1.8, 0.85); B.add(BX(0.08, 1.3, 0.08), M(0xffffff, 0.5), 1.25, 1.8, 0.85);
    for (let k = 0; k < 6; k++) B.add(BX(0.46, 0.08, 2.1), M(k % 2 ? 0xffffff : 0xff6aa0, 0.6), -1.15 + k * 0.46, 2.5, 0.15, 0.25, 0, 0);
    for (let k = 0; k < 4; k++) B.add(SP(0.14, 12, 10), M([0xffd0e0, 0x9ee8c8, 0xfff0b0, 0x8a5a3a][k], 0.6), -0.75 + k * 0.5, 1.25, 0.45); B.build(kiosk); }
  { const t = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#ff6aa0'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 84px ${FONT}`; c.fillText('GELATO', w / 2, 96); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); s.position.set(0, 3.0, 1.0); kiosk.add(s);
    const o = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#2a8a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 76px ${FONT}`; c.fillText('OPEN', w / 2, 92); });
    const os = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshStandardMaterial({ map: o, roughness: 0.6 })); os.position.set(0.6, 0.55, 0.91); kiosk.add(os); }
  kiosk.traverse(o => { if (o.isMesh) { o.castShadow = true; if (!o.name) o.name = 'kiosk'; } }); S.add(kiosk);
  const seller = makePerson(THREE, { shirt: 0xffffff, pants: 0x2b2f3a, hair: 0x2a1a10, skin: 0xe0a882, seed: 37, hairStyle: 'short' }); kiosk.add(seller.group); seller.group.position.set(-0.3, -0.2, -0.3);
  const sScoop = new THREE.Mesh(SP(0.09, 10, 8), M(0xffd0e0, 0.6)); kiosk.add(sScoop);
  const KI0 = new THREE.Vector3(-2.9, 5.0, -14.2);

  // ---------------- the flamingo float, you, the cone, Mittens ----------------
  const fl = new THREE.Group(); const pinkM = new THREE.MeshStandardMaterial({ color: 0xff7fb4, roughness: 0.28, metalness: 0.05 });
  { const B = Builder(); B.add(new THREE.TorusGeometry(0.72, 0.3, 18, 40), pinkM, 0, 0.2, 0, Math.PI / 2, 0, 0);
    const pts = []; for (let i = 0; i <= 9; i++) { const u = i / 9; pts.push([0.62 + 0.25 * Math.sin(u * 2.6), 0.35 + u * 1.45, -0.5 - 0.35 * Math.sin(u * 3.0)]); }
    pts.forEach(([x, y, z], i) => B.add(SP(0.17 - i * 0.005, 14, 10), pinkM, x, y, z));
    const [hx, hy, hz] = pts[9]; B.add(SP(0.24, 18, 14), pinkM, hx, hy + 0.12, hz + 0.1, 0, 0, 0, [0.9, 0.9, 1.15]);
    B.add(new THREE.ConeGeometry(0.09, 0.32, 12), M(0xfff0e0, 0.5), hx, hy + 0.02, hz + 0.38, 1.9, 0, 0); B.add(new THREE.ConeGeometry(0.05, 0.12, 10), M(0x1a1a1a, 0.5), hx, hy - 0.08, hz + 0.5, 2.2, 0, 0);
    for (const s of [-1, 1]) { B.add(SP(0.06, 10, 8), M(0xffffff, 0.3), hx + s * 0.16, hy + 0.2, hz + 0.22); B.add(SP(0.035, 8, 6), M(0x111111, 0.3), hx + s * 0.19, hy + 0.21, hz + 0.26); }
    B.build(fl); } fl.traverse(o => { if (o.isMesh) o.name = 'flamingo'; }); S.add(fl);
  const P = makePerson(THREE, { shirt: 0x2fa0e0, pants: 0xf2a030, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; S.add(P.group);
  const cone = new THREE.Group();
  const waffleT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8a050'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8702a'; c.lineWidth = 6; for (let i = -128; i < 256; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.stroke(); c.beginPath(); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); } });
  const coneM = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 18), new THREE.MeshStandardMaterial({ map: waffleT, roughness: 0.8 })); coneM.rotation.x = Math.PI; cone.add(coneM);
  const scoopM = new THREE.MeshStandardMaterial({ color: 0x9ee8c8, roughness: 0.45 });
  const scoop = new THREE.Mesh(SP(0.11, 20, 16), scoopM); scoop.position.y = 0.16; cone.add(scoop);
  const scoop2 = new THREE.Mesh(SP(0.09, 18, 14), new THREE.MeshStandardMaterial({ color: 0xffc8d8, roughness: 0.45 })); scoop2.position.y = 0.3; cone.add(scoop2);
  const dripsM = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(SP(0.025, 8, 6), scoopM); d.scale.set(1, 1.5, 1); S.add(d); dripsM.push(d); }
  cone.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'cone'; } }); S.add(cone);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit); const MS = 0.85;

  // ---------------- poses ----------------
  function sitPose(Q, x, y, z, ry = 0) { Q.group.position.set(x, y - 0.805, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.12); Q.armR.rotation.set(-0.5, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  const zoomM = (t) => smooth(I.freeze - 0.05, I.freeze + 0.1, t) * (1 - smooth(V.w7 - 0.3, V.w7 - 0.1, t));

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.03; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  function updateS(tt) {
    const out = { tt, env: 0.3, exposure: 0.95, sat: 1.3, contrast: 1.08, voff: 0, bloom: 0.16, bloomThreshold: 0.95, vignette: 0.25, dof: 0 };
    const pct = pctOf(tt), Sx = seaOf(pct); out.pct = pct; out.sea = Sx;
    // sea surface
    for (let i = 0; i < seaP.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; seaP.array[i * 3 + 1] = waveH(x, z, tt); } seaP.needsUpdate = true; seaGeo.computeVertexNormals();
    sea.position.y = Sx - 0.02; sea.visible = Sx > -0.5;
    // ---------- flamingo ----------
    const fz = fzOf(Sx); const fy = Math.max(2.1, Sx + waveH(0, fz, tt) * 1.3); const afloat = fy > 2.1;
    const chK = smooth(20, 27, Sx) * (1 - smooth(38, 46, Sx)); out.chK = chK;
    const F = new THREE.Vector3(0.2 * Math.sin(tt * 0.4) + 1.6 * chK, fy, fz); out.F = F;
    fl.position.set(F.x, F.y - 0.08, F.z); const rk = 1 + 2.5 * smooth(V.w10 - 0.5, V.w10 + 0.5, tt); fl.rotation.set(0.05 * rk * Math.sin(tt * 1.3) * (afloat ? 1 : 0), 0.25 + 0.06 * Math.sin(tt * 0.5) + 0.07 * Math.max(0, tt - I.p90) + 0.18 * rk * Math.sin(tt * 0.9) * smooth(V.w10 - 0.5, V.w10 + 0.5, tt), 0.04 * rk * Math.sin(tt * 1.7) * (afloat ? 1 : 0)); fl.updateMatrixWorld(true);
    foam.visible = Sx > 1.6; foam.position.set(F.x, Sx + 0.03, F.z); foam.scale.setScalar(1 + 0.08 * Math.sin(tt * 3));
    // ---------- you ----------
    const hp = new THREE.Vector3(0, 0.47, -0.32).applyMatrix4(fl.matrixWorld); sitPose(P, hp.x, hp.y, hp.z, fl.rotation.y);
    P.group.rotation.x = fl.rotation.x; P.group.rotation.z = fl.rotation.z;
    let face = { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.3, -0.4] };
    const eating = tt > I.eat && tt < I.freeze; const frz = tt > I.freeze && tt < V.w7 + 0.4;
    const holdArm = () => { P.armR.rotation.set(-1.25, 0, -0.28); P.armL.rotation.set(-0.4, 0, -0.15); };
    if (tt < I.drip) { holdArm(); face = { brows: 'up', eyes: 1, mouth: 'smile', look: [0.25, -0.35] }; P.headPivot.rotation.x = 0.2; }
    else if (tt < I.p3) { holdArm(); face = tt < I.p1 ? { brows: 'neutral', eyes: 1.05, mouth: 'smile', look: [0.35, -0.35] } : { brows: 'up', eyes: 1.35, mouth: 'o', look: [-0.6, -0.2] }; P.headPivot.rotation.set(0.15, tt > I.p1 ? 0.35 : 0, 0); }
    else if (tt < I.eat) { holdArm(); const k = smooth(I.p3, I.p3 + 0.3, tt) * (1 - smooth(I.p3 + 1.2, I.p3 + 1.6, tt)); P.armL.rotation.set(-2.4 * k - 0.4 * (1 - k), 0, -0.3);
      face = tt < I.p5 ? { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.3, look: [0, 0] } : tt < I.p10 ? { brows: 'worried', eyes: 1.25, mouth: 'o', look: [0.7, -0.1] } : { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.2, look: [-0.7, -0.1] };
      P.headPivot.rotation.y = tt > I.p10 ? -0.4 : tt > I.p5 ? 0.35 : 0; }
    else if (eating) { const ph = (tt - I.eat) * 4.2; const k = 0.5 + 0.5 * Math.sin(ph * Math.PI * 2 - Math.PI / 2); P.armR.rotation.set(-1.3 - 0.95 * k, 0, -0.28 + 0.28 * k); P.armL.rotation.set(-0.4, 0, -0.15);
      face = { brows: 'worried', eyes: 1.2, mouth: k > 0.6 ? 'open' : 'o', open: 1.4, look: [0, 0.3] }; P.headPivot.rotation.x = -0.1 * k; }
    else if (frz) { P.armL.rotation.set(-2.75, 0, -0.55); P.armR.rotation.set(-2.2, 0, 0.25); face = { brows: 'angry', eyes: 0.15, mouth: 'grit', look: [0, 0] }; P.headPivot.rotation.x = -0.15 + 0.05 * Math.sin(tt * 30); }
    else { holdArm(); const w = Math.sin(tt * 2);
      face = tt < I.p70 ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [-0.8, 0.4] } : tt < I.p90 ? { brows: 'up', eyes: 1.35, mouth: 'open', open: 1.2, look: [0.8, 0.3] } : tt < V.w10 ? { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [-0.4, 0.5] } : { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.2, 0] };
      P.headPivot.rotation.y = tt < I.p70 ? -0.45 : tt < I.p90 ? 0.4 : -0.2 * w; P.headPivot.rotation.x = tt < I.p90 ? -0.25 : 0; }
    if (tt > V.w10) { const wv = Math.sin(tt * 7); P.armL.rotation.set(-2.6 + 0.4 * wv, 0, -0.5); P.armR.rotation.set(-2.3 - 0.4 * wv, 0, 0.4); face = { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.2, look: [0, 0] }; }
    setFace(P, face); life(P, tt, 0.6); P.group.updateMatrixWorld(true);
    // the cone in your right hand: scoops shrink with p
    P.armR.userData.end.getWorldPosition(tv); cone.position.copy(tv).add(v.set(0, 0.13, 0.02)); cone.rotation.set(eating ? -0.5 : 0, 0, 0);
    if (frz) cone.position.add(v.set(0.05, -0.1, 0.1));
    const left = 1 - pct / 100; scoop2.scale.setScalar(Math.max(0.001, clamp(left * 2 - 1, 0, 1) ** 0.4)); scoop2.visible = left > 0.5; scoop.scale.set(Math.max(0.001, Math.min(1, left * 2) ** 0.4), Math.max(0.001, Math.min(1, left * 2) ** 0.55), Math.max(0.001, Math.min(1, left * 2) ** 0.4)); scoop.visible = left > 0.01;
    scoop.position.y = 0.13 + 0.03 * Math.min(1, left * 2); cone.updateMatrixWorld(true);
    dripsM.forEach((d, i) => { const per = 0.9, ph = ((tt - I.drip) / per + i / 3) % 1; const on = tt > I.drip && left > 0.03; d.visible = on; if (!on) return; cone.getWorldPosition(tv2); d.position.set(tv2.x + 0.04 * (i - 1), tv2.y - 0.12 - ph * ph * 1.1, tv2.z + 0.02); d.scale.set(1, 1.3 + ph, 1); });
    // ---------- Mittens on the ring ----------
    const ml = new THREE.Vector3(-0.66, 0.47, 0.18).applyMatrix4(fl.matrixWorld);
    mit.position.copy(ml); mit.scale.setScalar(MS);
    let mm = tt < I.drip ? 'sleepy' : tt < I.p1 ? 'unimpressed' : tt < I.p3 ? 'shock' : tt < I.p5 ? 'scared' : tt < I.p10 ? 'annoyed' : tt < I.eat ? 'shock' : tt < I.freeze ? 'annoyed' : tt < V.w7 ? 'unimpressed' : tt < I.p70 ? 'shock' : tt < I.p90 ? 'happy' : tt < V.w10 ? 'smug' : 'unimpressed';
    const zm = zoomM(tt); let mry = 0.35 + fl.rotation.y;
    if (tt > I.freeze - 0.1 && tt < V.w7) mry = 1.2;   // stares at you
    mit.rotation.set(0, mry, 0);
    setCatFace(mit, zm > 0 ? 'unimpressed' : mm, 0.3); catLife(mit, tt, zm > 0 ? 0.1 : 1.1);
    MC.headPivot.rotation.set(0, zm > 0 ? -0.9 : (tt < I.drip ? 0 : 0.3 * Math.sin(tt * 0.9)), 0); mit.updateMatrixWorld(true);
    // ---------- beach: umbrella + sunbather float away at ~0.6 m ----------
    { const fk = smooth(0.55, 1.6, Sx); const drift = Math.max(0, tt - (I.p1 - 0.8)); const p = UMB0.clone(); if (fk > 0) { p.y = lerp(UMB0.y, Sx, fk) + waveH(p.x, p.z, tt); p.x += 0.35 * drift; p.z += 0.25 * drift; }
      umb.position.copy(p); umb.rotation.set(0, 0, fk * 0.55 + 0.05 * Math.sin(tt * 2)); umb.visible = Sx < 12;
      if (fk < 0.05) { sunb.group.position.set(UMB0.x + 1.0, p.y + 0.12, UMB0.z); sunb.group.rotation.set(-Math.PI / 2, 0.6, 0); sunb.legL.rotation.set(0, 0, 0); sunb.legR.rotation.set(0, 0, 0); sunb.armL.rotation.set(0, 0, -2.6); sunb.armR.rotation.set(0, 0, 2.6); setFace(sunb, { brows: 'neutral', eyes: 0.15, mouth: 'smile' }); }
      else { umb.updateMatrixWorld(true); sunb.group.position.copy(p).add(v.set(0.35, -1.1 + 0.3, 0)); sunb.group.rotation.set(0, 0.5, fk * 0.3); sunb.armL.rotation.set(-2.9, 0, 0.3); sunb.armR.rotation.set(-2.9, 0, -0.1); sunb.legL.rotation.set(0.5 * Math.sin(tt * 8), 0, 0); sunb.legR.rotation.set(-0.5 * Math.sin(tt * 8), 0, 0); setFace(sunb, { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.3, look: [0.5, 0.3] }); }
      life(sunb, tt + 2, 0.5); sunb.group.visible = Sx < 12;
      ball.position.set(1.2 + (Sx > 0.4 ? -0.6 * Math.max(0, tt - 7) : 0), Math.max(G(4.0) + 0.32, Sx + 0.2 + waveH(1, 4, tt)), 4.0); ball.visible = Sx < 12; }
    // ---------- cars ----------
    for (const c of cars) { const fk = smooth(2.5, 3.6, Sx); const p = new THREE.Vector3(c.x0, 2.0, c.z0); if (fk > 0) { const follow = smooth(3.6, 9, Sx); p.y = lerp(2.0, Sx - 0.85, fk) + waveH(p.x, p.z, tt + c.ph) * 1.5; p.x = lerp(c.x0, F.x + c.ox, follow); p.z = lerp(c.z0, F.z + c.oz, follow); }
      c.g.position.copy(p); c.g.rotation.set(0.06 * fk * Math.sin(tt * 1.4 + c.ph), c.ry + fk * (0.5 + 0.1 * Math.sin(tt * 0.3 + c.ph)), 0.08 * fk * Math.sin(tt * 1.1 + c.ph)); }
    // ---------- the gelato kiosk floats off (still open) ----------
    { const fk = smooth(5.3, 6.6, Sx); const p = KI0.clone(); if (fk > 0) { const follow = smooth(6.6, 12, Sx); p.y = lerp(KI0.y, Sx - 0.55, fk) + waveH(p.x, p.z, tt + 1) * 1.4; p.x = lerp(KI0.x, F.x + 3.3, follow); p.z = lerp(KI0.z, F.z - 2.6, follow); }
      kiosk.position.copy(p); kiosk.rotation.set(0.05 * fk * Math.sin(tt * 1.6), 0.3 * fk + 0.08 * Math.sin(tt * 0.4) * fk, 0.06 * fk * Math.sin(tt * 1.2));
      const wave = Math.sin(tt * 6); seller.armR.rotation.set(-2.3 + 0.3 * wave, 0, 0.2); seller.armL.rotation.set(-1.0, 0, -0.1); setFace(seller, { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.3, 0] }); life(seller, tt + 5, 0.6);
      kiosk.updateMatrixWorld(true); seller.armR.userData.end.getWorldPosition(tv); kiosk.worldToLocal(tv); sScoop.position.copy(tv).add(v.set(0, 0.1, 0)); }
    // ---------- café couple: keep their coffee as the sea arrives ----------
    for (const c of cafe) { const y = Math.max(CAF.y + 0.48, Sx - 0.25 + waveH(CAF.x + c.dx, CAF.z, tt) * (Sx > 49 ? 1 : 0)); sitPose(c.Q, CAF.x + c.dx + (c.dx < 0 ? -0.55 : 0.55), y, CAF.z + 0.9, c.dx < 0 ? 0.7 : -0.7);
      const sip = Math.max(0, Math.sin(tt * 1.3 + c.dx)); c.Q.armR.rotation.set(-1.4 - 0.6 * sip, 0, -0.3); c.Q.headPivot.rotation.y = c.dx < 0 ? -0.35 : 0.35;
      setFace(c.Q, Sx > 48.6 ? { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [c.dx < 0 ? 0.4 : -0.4, 0] } : { brows: 'neutral', eyes: 1, mouth: 'flat' }); life(c.Q, tt + c.dx, 0.5); c.Q.group.updateMatrixWorld(true);
      c.Q.armR.userData.end.getWorldPosition(tv); c.cup.position.copy(tv).add(v.set(0, 0.08, 0.02)); }
    lamp.material.opacity = 0.55 + 0.4 * Math.max(0, Math.sin(tt * 4)); lamp.scale.setScalar(5 + 3 * Math.max(0, Math.sin(tt * 4)));
    // ---------- camera ----------
    out_sea = Sx; const C = camAt(tt, F);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (zm > 0) { MC.head.getWorldPosition(tv); P.head.getWorldPosition(tv2); const mid = tv.clone().lerp(tv2, 0.35); const fpos = mid.clone().add(v.set(0.25, 0.25, 1.55)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(mid.add(v.set(0, 0.05, 0)), zm)); cam.fov = lerp(C.fov, 46, zm); }
    cam.near = 0.05; cam.far = 4000; cam.updateProjectionMatrix();
    sky.scale.setScalar(3000); sky.position.copy(cam.position);
    const shy = 14; sunL.position.copy(F).addScaledVector(sunDir, 40); sunL.target.position.copy(F).add(v.set(0, 0, -6)); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = 1; c.far = 120; c.updateProjectionMatrix(); }
    faceL.position.copy(cam.position).lerp(P.head.getWorldPosition(tv), 0.6).add(v.set(0, 0.35, 0)); faceL.intensity = 2.4;
    out.scene = S; out.camera = cam; out.zoom = zm; out.focus = zm > 0.5 ? mit : P.head;
    out.shake = 0.02 * pulse(tt, I.p3, 0.3) + 0.03 * pulse(tt, I.p10, 0.4) + (eating ? 0.012 : 0) + 0.05 * pulse(tt, I.freeze, 0.5) + 0.03 * pulse(tt, I.p70, 0.4);
    return out;
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z); let out_sea = 0;
  function camAt(tt, F) {
    // rides with the flamingo, from the sea side, looking inland at you, the waterline and the town behind you
    const k0 = 1 - smooth(I.p3 - 0.5, I.p3 + 0.6, tt);      // on the promenade: a bit higher so the beach shows at the bottom
    const end = Math.max(0, tt - I.p90);
    const ck = smooth(18, 26, out_sea) * (1 - smooth(40, 47, out_sea));
    const off = V3(1.6 - 1.7 * ck + 0.4 * k0 + 0.08 * Math.sin(tt * 0.5), 2.5 + 3.2 * k0 + 0.12 * end, 7.0 + 6.0 * k0 + 0.3 * end).applyAxisAngle(V3(0, 1, 0), 0.07 * end);
    const pos = F.clone().add(off); const ek = smooth(V.w9, V.w9 + 1.0, tt); pos.y += 0.3 * ek * Math.sin(tt * 2.4); pos.x += 0.25 * ek * Math.sin(tt * 1.7);
    const look = F.clone().add(V3(-0.5 - 1.6 * ck + 0.12 * end, 1.0 - 1.6 * k0, -10).applyAxisAngle(V3(0, 1, 0), 0.07 * end));
    return { pos, look, fov: 52 };
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 640, dx = 0) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0] + dx, clamp(p[1], minY, 1650), txt, t - a, { dur: b - a, size }); };
  const fmtS = (s) => s < 10 ? `+${(Math.round(s * 10) / 10).toFixed(1)} m` : `+${Math.round(s)} m`;
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function coneIcon(ctx, x, y, left) { ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(34, -6); ctx.lineTo(0, 78); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#d8a050'; ctx.fill();
    const r = 38 * Math.pow(Math.max(0, left), 0.5); if (r > 1) { ctx.beginPath(); ctx.arc(0, -10, r, Math.PI, 0); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#9ee8c8'; ctx.fill(); }
    if (left < 0.98) { ctx.fillStyle = '#9ee8c8'; ctx.beginPath(); ctx.ellipse(10, 20, 6, 12, 0, 0, 7); ctx.fill(); } ctx.restore(); }
  function iceIcon(ctx, x, y, left) { ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.beginPath(); ctx.ellipse(0, 52, 56, 18, 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#2aa6c8'; ctx.fill();
    const s = Math.pow(Math.max(0, left), 0.6); if (s > 0.02) { ctx.beginPath(); ctx.moveTo(-46 * s, 50); ctx.lineTo(-28 * s, 50 - 70 * s); ctx.lineTo(-6 * s, 50 - 50 * s); ctx.lineTo(12 * s, 50 - 88 * s); ctx.lineTo(44 * s, 50); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#f4fbff'; ctx.fill(); }
    ctx.restore(); }
  function drawTopCounter(ctx, pct, sea, y0, bump) { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    const p = Math.min(100, Math.round(pct)); const left = 1 - pct / 100;
    ctx.font = `900 44px ${FONT}`; strokeT(ctx, 'MELTED', 540, y0, '#ffd23f', 9);
    ctx.save(); ctx.translate(540, y0 + 128); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 140px ${FONT}`; strokeT(ctx, `${p}%`, 0, 0, '#ffffff', 14); ctx.restore();
    ctx.font = `900 56px ${FONT}`; strokeT(ctx, `SEA ${fmtS(sea)}`, 540, y0 + 200, '#7fe6ff', 10);
    ctx.shadowBlur = 0; coneIcon(ctx, 165, y0 + 20, left); iceIcon(ctx, 915, y0 + 20, left);
    ctx.font = `900 30px ${FONT}`; strokeT(ctx, 'YOUR CONE', 165, y0 + 150, '#ffffff', 7); strokeT(ctx, 'THE POLES', 915, y0 + 150, '#ffffff', 7);
    ctx.restore(); }
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF YOUR ICE CREAM', size: 84 }, { text: 'AND THE POLAR ICE MELTED', size: 80 }, { text: 'AT THE SAME SPEED?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.65, y: 0.075 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    const titleOn = t < 2.7;
    if (st.zoom < 0.3) { const bump = Math.max(...[I.p1, I.p3, I.p5, I.p10, I.p40, I.p70, I.p90].map(k => pulse(tt, k, 0.35)), tt > I.eat && tt < I.freeze ? 0.2 * Math.max(0, Math.sin(tt * 25)) : 0); drawTopCounter(ctx, st.pct, st.sea, titleOn ? 470 : 150, bump); }
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera;
    bubAt(ctx, cone, camO, 'PLIP', tt, I.drip, I.drip + 0.8, 34, 0.25, 640);
    bubAt(ctx, umb, camO, 'BYE!', tt, I.p1 + 0.1, I.p1 + 1.4, 40, 2.6, 640);
    bubAt(ctx, mit, camO, 'MRRP?!', tt, I.p3 + 0.1, I.p3 + 1.0, 36, 0.75, 640);
    bubAt(ctx, cars[0].g, camO, 'BLUB.', tt, I.p5 + 0.2, I.p5 + 1.2, 38, 2.0, 640);
    bubAt(ctx, seller.head, camO, 'STILL OPEN!', tt, I.p10 + 1.8, I.p10 + 3.6, 38, 0.6, 640);
    bubAt(ctx, P.head, camO, 'NOM NOM', tt, I.eat + 0.4, I.freeze - 0.2, 38, 0.55, 640);
    bubAt(ctx, clock, camO, 'BLONG', tt, I.p40 + 1.0, I.p40 + 2.4, 44, 1.6, 640);
    bubAt(ctx, cafe[1].Q.head, camO, 'NICE VIEW.', tt, I.p70 + 1.2, I.p70 + 3.0, 38, 0.6, 640);
    bubAt(ctx, mit, camO, 'this is fine.', tt, I.p90 + 0.4, V.w10 + 0.3, 38, 0.75, 640);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
