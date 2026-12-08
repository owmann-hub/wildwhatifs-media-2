import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawBubble, drawTeaser, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 8 episode: "What if your phone got ten percent heavier with every notification?"  (plan_december 'phone-heavy').
// Rule: m(n) = 200 g x 1.1^n.  Own counter: NOTIFICATION #n + the weight, big at the top centre.
// ★★ opening: frame 0 = the END STATE (notification 130, 48 t: your phone sunk into a cracked crater in the road at the bus stop, the car with a
// crushed bumper, the bus stopped behind it, you kneeling at the kerb, Mittens on the kerb), title on screen + spoken, 1.4 s hold, ◀◀ REWIND
// to the afternoon at the bus-stop bench.  Steps: #10 half a kilo, your thumb shakes -> #30 3.5 kg, you hold it like a baby -> #50 23 kg, THUD on
// the bench -> TWIST the group chat wakes up (counter spins) -> #80 410 kg, the bench snaps -> #90 1 t, a car bumps it and loses -> #116 12.7 t,
// the bus -> the text arrives: whisper 'you... up?' + Mittens stare (boom zoom) -> #126 33 t, it sinks -> climbs to #131.
// Place: a bus-stop bench on a warm European town street (new).  Cast: THE UNBOTHERED PERSON (bench, sandwich) + THE PIGEON (bus-stop sign).
const FONT = '"Inter Display", Inter, sans-serif';
const TOT = 38.6; export { TOT };
const HOLD = 1.4, RW = 2.6;
const V = { w1: 3.5, w2: 6.05, w3: 9.35, w4: 12.4, w5: 15.6, w6: 19.4, w7: 22.4, w8: 25.9, w9: 29.4, w9w: 30.8, w10: 32.6, w11: 35.8 };
const I = { 10: 6.0, 30: 9.35, 50: 12.45, chat: 16.0, 80: 19.45, 90: 22.4, bump: 23.55, 116: 25.9, text: 29.4, 126: 32.6 };
const KF = [[0, 0], [RW, 0], [3.6, 1], [5.9, 4], [6.0, 10], [9.25, 13], [9.35, 30], [12.35, 33], [12.45, 50], [16.0, 52], [19.35, 79], [19.45, 80], [22.3, 84], [22.4, 90], [25.8, 96], [25.9, 116], [30.6, 120], [32.5, 125], [32.6, 126], [35.6, 127], [TOT, 131]];
function notifN(t) { for (let i = 1; i < KF.length; i++) { const [t1, n1] = KF[i], [t0, n0] = KF[i - 1]; if (t < t1) return Math.floor(n0 + (n1 - n0) * clamp((t - t0) / Math.max(1e-6, t1 - t0)) + 1e-6); } return KF[KF.length - 1][1]; }
const mOf = (n) => 0.2 * Math.pow(1.1, n);
const SINK = I[126] + 0.9;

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

  // ---------------- scene, light (golden afternoon) ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 3000);
  const sky = makeSkyDome(THREE, 0x4f8fdc, 0xffd2a0, [-0.5, 0.3, -0.7]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xe4eeff, 0x8a7060, 0.85); S.add(hemi);
  const sunDir = new THREE.Vector3(-0.55, 0.55, 0.62).normalize();
  const sunL = new THREE.DirectionalLight(0xffd29a, 2.9); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 2.6, 6, 1.4); S.add(faceL);
  const screenL = new THREE.PointLight(0x9ad0ff, 0, 2.2, 1.6); S.add(screenL);
  S.fog = new THREE.Fog(0xffd2a0, 40, 260);
  const SW = 0.15, KERB = -3.6;

  // ---------------- street: asphalt road along x, sidewalk + houses on the far side (z < -3.6) ----------------
  const asT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5a5a60'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 5000; i++) { const k = 70 + r() * 50; c.fillStyle = `rgb(${k},${k},${k + 6})`; c.fillRect(r() * w, r() * h, 2, 2); } });
  asT.wrapS = asT.wrapT = THREE.RepeatWrapping; asT.repeat.set(40, 4);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 14), new THREE.MeshStandardMaterial({ map: asT, roughness: 0.92 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 3.4); road.receiveShadow = true; road.name = 'street'; S.add(road);
  { const B = Builder(); for (let x = -60; x < 60; x += 4) B.add(BX(2.2, 0.012, 0.14), M(0xf4f0e0, 0.6), x, 0.006, 0.6); B.add(BX(120, 0.012, 0.12), M(0xf4f0e0, 0.6), 0, 0.006, KERB + 0.35); B.build(S, false); }
  const swT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#c4b49c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a49480'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(100, 2);
  const sw = new THREE.Mesh(BX(200, SW, 3.2), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.85 })); sw.position.set(0, SW / 2, KERB - 1.6); sw.receiveShadow = true; sw.name = 'sidewalk'; S.add(sw);
  { const k = new THREE.Mesh(BX(200, SW + 0.02, 0.18), M(0xb8b0a4, 0.8)); k.position.set(0, (SW + 0.02) / 2, KERB + 0.05); k.receiveShadow = true; k.name = 'kerb'; S.add(k); }
  // houses (fronts at z = -7.2)
  { const B = Builder(); const R = rng(8); const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8].map(c => M(c, 0.85));
    const roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75)); const corn = M(0xfff4e0, 0.7), shut = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a, 0x5a8a8a].map(c => M(c, 0.7)), door = [0x6a3a2a, 0x2f5ab0, 0x3f7a5a].map(c => M(c, 0.6)), glass = M(0x4a6a8a, 0.15, 0.3);
    let x = -40, hi = 0; const fz = -7.2; while (x < 50) { const w = 5.5 + R() * 4; const cx = x + w / 2; const fl = 2 + Math.floor(R() * 2); const fh = 3.0, h = fl * fh + 0.5; const wm = walls[Math.floor(R() * walls.length)];
      B.add(BX(w - 0.05, h, 8), wm, cx, h / 2, fz - 4); B.add(BX(w + 0.1, 0.35, 0.5), corn, cx, h - 0.1, fz + 0.1); B.add(BX(w, 1.6, 7), roofs[hi % 3], cx, h + 0.55, fz - 3.6, -0.32, 0, 0);
      const nw = Math.max(1, Math.floor(w / 2.2)); for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = x + (i + 0.5) * w / nw, wy = f * fh + 1.6;
        if (f === 0 && i === 0) { B.add(BX(1.1, 2.2, 0.08), door[hi % 3], wx, 1.1 + SW, fz + 0.02); continue; }
        if (f === 0 && hi % 3 === 1) { B.add(BX(1.6, 1.8, 0.06), glass, wx, 1.5, fz + 0.03); continue; }
        B.add(BX(0.86, 1.4, 0.06), glass, wx, wy, fz + 0.03); const sm = shut[(f + i + hi) % 4]; B.add(BX(0.42, 1.4, 0.05), sm, wx - 0.66, wy, fz + 0.04); B.add(BX(0.42, 1.4, 0.05), sm, wx + 0.66, wy, fz + 0.04); B.add(BX(1.0, 0.1, 0.14), corn, wx, wy - 0.75, fz + 0.07);
        if ((f + i + hi) % 3 === 1 && f > 0) { B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.8, fz + 0.3); B.add(SP(0.16, 8, 6), M(0x4a8a3a, 0.8), wx - 0.4, wy - 0.6, fz + 0.35); B.add(SP(0.08, 8, 6), M(0xe04a6a, 0.7), wx - 0.35, wy - 0.48, fz + 0.42); } }
      if (hi % 3 === 1) { B.add(BX(w * 0.8, 0.08, 1.3), M([0xd8342c, 0x2f8a5a, 0x2f6ad8][hi % 3], 0.7), cx, 2.75, fz + 0.65, 0.3, 0, 0); }
      x += w; hi++; }
    const G = new THREE.Group(); B.build(G); G.traverse(o => { if (o.isMesh) o.name = 'house'; }); S.add(G); }
  // shop sign
  { const t = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#2f5a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe8b0'; c.textAlign = 'center'; c.font = `900 70px ${FONT}`; c.fillText('FORNO ROSA', w / 2, 92); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); s.position.set(-4.5, 3.4, -7.12); S.add(s); }
  // trees, lamps, bins
  { const B = Builder(); for (const x of [-9, 6.5, 16, -18]) { B.add(CY(0.1, 0.14, 2.4, 8), M(0x6a4a2e, 0.85), x, 1.2 + SW, -5.9); B.add(SP(1.3, 14, 10), M(0x4f9a3a, 0.85), x, 3.2, -5.9); B.add(SP(0.9, 12, 10), M(0x62aa44, 0.85), x + 0.5, 3.6, -5.6); }
    for (const x of [-13, 11]) { B.add(CY(0.06, 0.08, 4, 8), M(0x2a2a30, 0.5, 0.4), x, 2.0, -4.0); B.add(SP(0.17, 10, 8), M(0xfff0c0, 0.4), x, 4.05, -4.0); }
    B.add(CY(0.25, 0.22, 0.8, 14), M(0x3a6a4a, 0.6), -2.6, 0.4 + SW, -5.9); B.build(S); }
  // the bus stop: a pole with a round sign + a timetable
  const STOP = new THREE.Vector3(2.0, SW, -4.15);
  { const B = Builder(); B.add(CY(0.04, 0.04, 2.6, 10), M(0x8a8a90, 0.4, 0.6), STOP.x, SW + 1.3, STOP.z); B.add(BX(0.35, 0.5, 0.04), M(0xf4f4f0, 0.6), STOP.x, SW + 1.5, STOP.z + 0.05); B.build(S); }
  const stopT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.fillStyle = '#2f6ad8'; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 84px ${FONT}`; c.fillText('BUS', 128, 158); });
  const stopSign = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshStandardMaterial({ map: stopT, roughness: 0.5, side: THREE.DoubleSide })); stopSign.position.set(STOP.x, SW + 2.75, STOP.z); stopSign.rotation.y = 0.5; stopSign.name = 'sign'; S.add(stopSign);

  // ---------------- the bench (two halves that snap at #80) ----------------
  const BENCH = new THREE.Vector3(0.2, SW, -5.0), SEAT = SW + 0.46;
  const benchL = new THREE.Group(), benchR = new THREE.Group();
  for (const [G, s] of [[benchL, -1], [benchR, 1]]) { const B = Builder(); const wood = M(0xb8743a, 0.7), iron = M(0x2a2a30, 0.5, 0.5);
    for (let i = 0; i < 4; i++) B.add(RB(1.2, 0.05, 0.11, 0.02), wood, s * 0.6, 0.46, -0.2 + i * 0.13);
    for (let i = 0; i < 3; i++) B.add(RB(1.2, 0.1, 0.04, 0.02), wood, s * 0.6, 0.62 + i * 0.14, -0.3, -0.15, 0, 0);
    B.add(BX(0.06, 0.46, 0.5), iron, s * 1.1, 0.23, -0.05); B.add(BX(0.06, 0.4, 0.06), iron, s * 1.1, 0.7, -0.3);
    B.build(G); G.traverse(o => { if (o.isMesh) o.name = 'bench'; }); G.position.copy(BENCH); S.add(G); }
  // the dent where the phone lands (#50) is shown by sagging the inner ends

  // ---------------- the phone (cartoon 1.7x so it reads) ----------------
  const PH = { w: 0.13, h: 0.27, d: 0.022 };
  const phone = new THREE.Group(); phone.rotation.order = 'YXZ';
  const phBody = new THREE.Mesh(RB(PH.w, PH.h, PH.d, 0.02), M(0x1c1c22, 0.3, 0.4)); phBody.castShadow = true; phBody.name = 'phone'; phone.add(phBody);
  const scrC = document.createElement('canvas'); scrC.width = 256; scrC.height = 512; const scrX = scrC.getContext('2d'); const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PH.w * 0.9, PH.h * 0.93), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); scr.position.z = PH.d / 2 + 0.001; phone.add(scr);
  const phGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0x9ad0ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); phGlow.scale.setScalar(0.8); phone.add(phGlow);
  S.add(phone);
  let scrKey = '';
  function drawScreen(n, mode) { const key = n + '|' + mode; if (key === scrKey) return; scrKey = key; const c = scrX, w = 256, h = 512;
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a5ad8'); g.addColorStop(1, '#a04ac8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 54px ${FONT}`; c.fillText('16:20', w / 2, 92);
    if (mode === 'text') { c.fillStyle = 'rgba(255,255,255,0.96)'; c.beginPath(); c.roundRect(14, 170, w - 28, 170, 26); c.fill(); c.fillStyle = '#2a8a4a'; c.font = `800 26px ${FONT}`; c.textAlign = 'left'; c.fillText('● MESSAGE', 34, 212); c.fillStyle = '#111'; c.font = `900 72px ${FONT}`; c.fillText('u up?', 34, 300); return; }
    const k = Math.min(4, Math.max(1, Math.ceil(n / 30))); for (let i = 0; i < k; i++) { const y = 140 + i * 88; c.fillStyle = 'rgba(255,255,255,0.92)'; c.beginPath(); c.roundRect(14, y, w - 28, 76, 18); c.fill();
      c.fillStyle = ['#d8342c', '#2a8a4a', '#2f6ad8', '#e09020'][i]; c.beginPath(); c.arc(42, y + 38, 16, 0, 7); c.fill(); c.fillStyle = '#111'; c.textAlign = 'left'; c.font = `800 24px ${FONT}`;
      c.fillText(mode === 'chat' || n > 50 ? ['GROUP CHAT', 'GROUP CHAT', 'APP UPDATE', 'GROUP CHAT'][i] : ['NEW EMAIL', 'GAME', 'NEWS', 'APP'][i], 68, y + 32); c.fillStyle = '#555'; c.font = `600 20px ${FONT}`; c.fillText(i === 0 ? `${n} new` : 'now', 68, y + 60); }
    c.fillStyle = '#d8342c'; c.beginPath(); c.arc(w - 40, 40, 30, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `900 ${n > 99 ? 24 : 30}px ${FONT}`; c.fillText(String(n), w - 40, 51);
    scrT.needsUpdate = true; }

  // ---------------- the hole: cracks + crater + asphalt chunks ----------------
  const PP = new THREE.Vector3(0.3, 0, -3.0);   // where the phone ends up on the road
  const crackT = canvasTex(512, 512, (c, w, h) => { const r = rng(21); c.strokeStyle = '#1a1612'; c.lineCap = 'round'; for (let k = 0; k < 16; k++) { let x = w / 2, y = h / 2, a = k / 16 * Math.PI * 2 + r() * 0.3; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 12; s++) { a += (r() - 0.5) * 0.7; const L = 12 + r() * 14; x += Math.cos(a) * L; y += Math.sin(a) * L; c.lineWidth = Math.max(1.5, 9 - s * 0.7); c.lineTo(x, y); } c.stroke(); } });
  const cracks = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: crackT, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); cracks.rotation.x = -Math.PI / 2; cracks.position.set(PP.x, 0.012, PP.z); cracks.renderOrder = 2; S.add(cracks);
  const holeT = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 5, 128, 128, 128); g.addColorStop(0, '#0c0a08'); g.addColorStop(0.55, '#231c16'); g.addColorStop(0.75, '#4a4038'); g.addColorStop(0.9, 'rgba(90,80,72,0.7)'); g.addColorStop(1, 'rgba(90,90,96,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const crater = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: holeT, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 })); crater.rotation.x = -Math.PI / 2; crater.position.set(PP.x, 0.014, PP.z); crater.renderOrder = 3; S.add(crater);
  const NCH = 16; const chunks = new THREE.InstancedMesh(RB(0.3, 0.09, 0.22, 0.03), M(0x55555c, 0.9), NCH); chunks.castShadow = chunks.receiveShadow = true; chunks.name = 'chunks'; S.add(chunks);
  const chS = (() => { const r = rng(44); return Array.from({ length: NCH }, (_, i) => [i / NCH * Math.PI * 2 + r() * 0.3, 0.8 + r() * 0.5, r() * 0.6 + 0.3, r()]); })();

  // ---------------- the car (rolls in from +x, bumps the phone, loses) ----------------
  const car = new THREE.Group(); const carBody = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.22, metalness: 0.25 });
  const front = new THREE.Group(); front.position.z = 1.4; car.add(front);
  { const B = Builder(); B.add(RB(1.75, 0.72, 2.6, 0.28), carBody, 0, 0.66, -0.6); B.add(RB(1.6, 0.68, 2.1, 0.3), carBody, 0, 1.28, -0.5); B.add(BX(0.4, 0.12, 0.08), M(0xd02a2a, 0.4), -0.6, 0.8, -1.92); B.add(BX(0.4, 0.12, 0.08), M(0xd02a2a, 0.4), 0.6, 0.8, -1.92); B.build(car);
    const F = Builder(); F.add(RB(1.75, 0.66, 1.3, 0.26), carBody, 0, 0.63, 0); F.add(BX(0.38, 0.14, 0.08), M(0xfff2c4, 0.3), -0.55, 0.74, 0.64); F.add(BX(0.38, 0.14, 0.08), M(0xfff2c4, 0.3), 0.55, 0.74, 0.64); F.add(RB(1.8, 0.2, 0.16, 0.06), M(0xdadada, 0.25, 0.8), 0, 0.42, 0.66); F.build(front); }
  const cglass = new THREE.Mesh(BX(1.62, 0.48, 1.9), M(0x2a3a4a, 0.08, 0.5)); cglass.position.set(0, 1.3, -0.5); car.add(cglass);
  for (const x of [-0.82, 0.82]) for (const z of [-1.3, 1.3]) { const ty = new THREE.Mesh(CY(0.33, 0.33, 0.24, 18), M(0x1a1a1a, 0.8)); ty.rotation.z = Math.PI / 2; ty.position.set(x, 0.33, z); car.add(ty); }
  const driver = makePerson(THREE, { shirt: 0x8e5bb5, pants: 0x2b2f3a, hair: 0x2a2a2a, skin: 0xd8a47e, seed: 31, hairStyle: 'side' }); driver.group.scale.setScalar(0.9); driver.group.position.set(-0.38, -0.25, -0.35); driver.legL.rotation.x = driver.legR.rotation.x = -1.45; driver.armL.rotation.x = driver.armR.rotation.x = -1.2; car.add(driver.group);
  car.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (!o.name) o.name = 'car'; } });
  car.rotation.y = -Math.PI / 2; S.add(car);   // front (+z) points toward -x
  const CAR_LANE = -2.3, CAR_STOP = PP.x + 0.07 + 2.0;

  // ---------------- the bus (pulls in behind the car at #116) ----------------
  const bus = new THREE.Group();
  { const B = Builder(); const body = M(0x2f9a8a, 0.35, 0.2), win = M(0x24343e, 0.1, 0.5), wh = M(0xf4f4f0, 0.5);
    B.add(RB(2.5, 2.7, 11.5, 0.3), body, 0, 1.75, 0); B.add(BX(2.52, 0.9, 10.6), win, 0, 2.35, -0.2); B.add(BX(2.3, 1.5, 0.06), M(0x6a90a8, 0.1, 0.4), 0, 2.1, 5.76); B.add(BX(2.52, 0.12, 11.52), wh, 0, 1.75, 0); B.add(BX(1.4, 0.3, 0.06), M(0x101010, 0.5), 0, 3.0, 5.77);
    for (const z of [-3.8, 3.6]) for (const x of [-1.2, 1.2]) B.add(CY(0.5, 0.5, 0.32, 18), M(0x1a1a1a, 0.8), x, 0.5, z, 0, 0, Math.PI / 2);
    B.add(BX(0.36, 0.16, 0.06), M(0xfff2c4, 0.3), -0.85, 0.85, 5.77); B.add(BX(0.36, 0.16, 0.06), M(0xfff2c4, 0.3), 0.85, 0.85, 5.77); B.build(bus); }
  const busT = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb020'; c.textAlign = 'center'; c.font = `800 44px monospace`; c.fillText('7 CENTRO', w / 2, 48); });
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.28), new THREE.MeshBasicMaterial({ map: busT })); s.position.set(0, 3.0, 5.81); bus.add(s); }
  bus.traverse(o => { if (o.isMesh) { o.castShadow = true; if (!o.name) o.name = 'bus'; } }); bus.rotation.y = -Math.PI / 2; S.add(bus);
  const BUS_STOP = CAR_STOP + 2.1 + 0.8 + 5.8;

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xe05a4a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; S.add(P.group);
  const U = makePerson(THREE, { shirt: 0x4caf7a, pants: 0x3a3a3a, hair: 0x8a8a8a, skin: 0xb5835a, shoe: 0x6a3a2a, seed: 14, hairStyle: 'side' }); U.group.rotation.order = 'YXZ'; S.add(U.group);
  const sandwich = new THREE.Group(); { const B = Builder(); B.add(RB(0.16, 0.04, 0.1, 0.015), M(0xe8c080, 0.8), 0, 0, 0); B.add(BX(0.17, 0.02, 0.11), M(0x5aaa3a, 0.8), 0, 0.03, 0); B.add(RB(0.16, 0.04, 0.1, 0.015), M(0xe8c080, 0.8), 0, 0.06, 0); B.build(sandwich); } S.add(sandwich);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit); const MS = 0.85;
  // THE PIGEON on the bus-stop sign
  const pig = new THREE.Group(); { const B = Builder(); const g = M(0x8a8f9a, 0.8); B.add(SP(0.11, 14, 10), g, 0, 0.1, 0, 0, 0, 0, [1, 0.9, 1.4]); B.add(SP(0.07, 12, 10), M(0x6a7a8a, 0.8), 0, 0.22, 0.1); B.add(new THREE.ConeGeometry(0.02, 0.06, 8), M(0xe0a040, 0.6), 0, 0.21, 0.18, Math.PI / 2, 0, 0); B.add(BX(0.02, 0.06, 0.12), M(0x6a7080, 0.8), 0, 0.1, -0.16, 0.4, 0, 0); B.build(pig); }
  const pEyes = []; for (const s of [-1, 1]) { const ey = new THREE.Mesh(SP(0.018, 8, 6), M(0xffffff, 0.3)); ey.position.set(s * 0.045, 0.24, 0.14); const pu = new THREE.Mesh(SP(0.01, 6, 6), M(0x111111, 0.3)); pu.position.z = 0.012; ey.add(pu); pig.add(ey); pEyes.push(ey); }
  pig.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'pigeon'; } }); pig.position.set(STOP.x, SW + 3.11, STOP.z); S.add(pig);

  // ---------------- poses ----------------
  function sitPose(Q, x, z, ry = 0, y = SEAT) { Q.group.position.set(x, y - 0.805, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.12); Q.armR.rotation.set(-0.5, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function standPose(Q, x, z, ry = 0, y = SW) { Q.group.position.set(x, y, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function kneelPose(Q, x, z, ry, k) { standPose(Q, x, z, ry); Q.torso.rotation.x = 0.22 * k; Q.headPivot.rotation.x = 0.2 * k; }   // leaning over the kerb toward the phone
  const zoomM = (t) => smooth(V.w9w - 0.08, V.w9w + 0.05, t) * (1 - smooth(V.w10 - 0.3, V.w10 - 0.12, t));   // boom zoom on Mittens' stare (whisper)

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.25; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const HX = -0.42, UX = 0.95, MX0 = -0.92;
  const HSTAND = new THREE.Vector3(-0.45, 0, -4.05);
  function updateS(tt) {
    const out = { tt, env: 0.3, exposure: 0.9, sat: 1.3, contrast: 1.1, voff: 0, bloom: 0.18, bloomThreshold: 0.95, vignette: 0.28, dof: 0 };
    const n = notifN(tt); out.n = n; const mass = mOf(n);
    const snap = smooth(I[80], I[80] + 0.25, tt);
    const ding = Math.max(...[I[10], I[30], I[50], I[80], I[90], I[116], I[126]].map(k => pulse(tt, k, 0.3)), tt > I.chat && tt < I[80] ? 0.6 * Math.max(0, Math.sin(tt * 19)) : 0);
    // ---------- phone position ----------
    let phonePos = new THREE.Vector3(), phRot = [0, 0, 0], inHand = false;
    const bounce = tt > I[80] && tt < I[80] + 1.6;
    if (tt < I[50]) inHand = true;
    else if (tt < I[80]) { phonePos.set(BENCH.x - 0.05, SEAT + 0.012 - 0.06 * smooth(I.chat, I[80], tt), BENCH.z - 0.02); phRot = [-Math.PI / 2, 0.3, 0]; }
    else if (bounce) { const u = (tt - I[80]) / 1.6; const a = new THREE.Vector3(BENCH.x - 0.05, SEAT - 0.06, BENCH.z), b1 = new THREE.Vector3(0.2, SW + 0.012, -4.3), b2 = new THREE.Vector3(PP.x, 0.012, PP.z);
      if (u < 0.3) { const k = u / 0.3; phonePos.copy(a).lerp(b1, k); phonePos.y = lerp(a.y, b1.y, k * k); } else { const k = (u - 0.3) / 0.7; phonePos.copy(b1).lerp(b2, easeOut(k)); phonePos.y = Math.max(0.012, b1.y * (1 - k) + 0.35 * Math.sin(k * Math.PI) * (1 - k)); }
      phRot = [-Math.PI / 2, 0.3 + u * 6.0, 0]; }
    else { phonePos.copy(PP); phonePos.y = 0.022; phRot = [-Math.PI / 2, 0.3 + 6.0, 0]; }
    // sinking
    const sk = smooth(SINK - 0.2, TOT, tt); if (tt > SINK - 0.2) { phonePos.y = 0.03 - 0.03 * sk - 0.02 * smooth(SINK - 0.2, SINK + 0.4, tt); phRot = [-Math.PI / 2 + 0.5 * smooth(SINK - 0.2, SINK + 0.6, tt), 0.3 + 6.0, 0.18 * smooth(SINK - 0.2, SINK + 0.6, tt)]; }
    // nudge by the car at the bump
    if (tt > I.bump) phonePos.x -= 0.06 * smooth(I.bump, I.bump + 0.15, tt);
    drawScreen(n, tt > I.text ? 'text' : tt > I.chat ? 'chat' : 'normal');
    // ---------- hero ----------
    let face = { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.2, -0.4] };
    const shake = Math.sin(tt * 40) * 0.03;
    if (tt < I[80]) {
      sitPose(P, HX, BENCH.z + 0.02);
      if (tt < I[30]) { const k = smooth(I[10], I[10] + 0.4, tt); P.armR.rotation.set(-1.25 + 0.35 * k + (tt > I[10] ? shake : 0), 0, -0.25); P.armL.rotation.set(-0.5, 0, -0.1); P.headPivot.rotation.x = 0.35;
        face = tt < I[10] ? { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.15, -0.6] } : { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0.15, -0.6] }; }
      else if (tt < I[50]) { P.armR.rotation.set(-1.1, 0, -0.55); P.armL.rotation.set(-1.1, 0, 0.55); P.torso.rotation.x = 0.1; P.headPivot.rotation.x = 0.4; face = { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0, -0.7] }; P.headPivot.rotation.z = 0.15 * Math.sin(tt * 3); }
      else { const lean = smooth(I.chat, I.chat + 0.5, tt); P.armR.rotation.set(-0.3, 0, 0.1); P.armL.rotation.set(-0.6, 0, -0.1); P.headPivot.rotation.set(0.5 * lean, -0.45 * lean, 0); P.torso.rotation.set(0.2 * lean, -0.2 * lean, 0);
        face = tt < I[50] + 0.8 ? { brows: 'up', eyes: 1.45, mouth: 'o', look: [0.6, -0.5] } : tt < I.chat ? { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.5, -0.5] } : { brows: 'worried', eyes: 1.3, mouth: 'open', open: 1.1, look: [0.7, -0.6] }; } }
    else if (tt < I[80] + 1.1) { const u = smooth(I[80], I[80] + 0.35, tt); sitPose(P, HX - 0.1 * u, BENCH.z + 0.02, 0, SEAT - 0.3 * u); P.armL.rotation.set(-2.2 * u, 0, -0.4); P.armR.rotation.set(-2.2 * u, 0, 0.4); P.torso.rotation.x = -0.25 * u; face = { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.6, look: [0, 0.3] }; }
    else { const u = smooth(I[80] + 1.1, I[80] + 2.2, tt); const from = new THREE.Vector3(HX - 0.1, 0, BENCH.z + 0.02); const p = from.clone().lerp(HSTAND, u); const ry = 0.55;
      const kn = smooth(SINK - 0.6, SINK + 0.2, tt) + (tt > V.w9 && tt < V.w9w + 0.3 ? 0.6 * smooth(V.w9, V.w9 + 0.3, tt) : 0);
      const ry2 = lerp(ry, 0.2, smooth(V.w9, V.w9 + 0.6, tt)); kneelPose(P, p.x, p.z, ry2, clamp(kn)); if (u > 0 && u < 1) { const s = Math.sin(tt * 11); P.legL.rotation.x = 0.4 * s; P.legR.rotation.x = -0.4 * s; P.armL.rotation.x = -0.3 * s; P.armR.rotation.x = 0.3 * s; }
      if (tt > I.bump - 0.2 && tt < I.bump + 1.2) { P.armL.rotation.set(-2.6, 0, -0.3); P.armR.rotation.set(-2.6, 0, 0.3); }
      if (tt > V.w9 && tt < V.w10) { P.armR.rotation.set(-1.3, 0, 0.2); }
      if (tt > SINK - 0.3) { const hh = smooth(SINK - 0.3, SINK + 0.2, tt); const wv = Math.sin(tt * 6.5); P.armL.rotation.set(-2.7 * hh + 0.35 * wv * hh, 0, -0.55 * hh); P.armR.rotation.set(-2.7 * hh - 0.35 * wv * hh, 0, 0.55 * hh); P.torso.rotation.z = 0.06 * wv * hh; }
      P.headPivot.rotation.x = tt > I[116] - 0.6 && tt < I[116] + 1.4 ? -0.1 : 0.35;
      face = tt < I.bump - 0.3 ? { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0.4, -0.5] } : tt < I[116] - 0.6 ? { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0.7, -0.3] }
        : tt < V.w9 ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.9, 0.1] } : tt < V.w10 ? { brows: 'up', eyes: 1.45, mouth: 'smile', look: [0.3, -0.7] } : { brows: 'worried', eyes: 1.4, mouth: 'open', open: 1.3, look: [0.3, -0.7] }; }
    setFace(P, face); life(P, tt, 0.6); P.group.updateMatrixWorld(true);
    if (inHand) { if (tt < I[30]) { P.armR.userData.end.getWorldPosition(tv); phonePos.copy(tv).add(v.set(0.0, 0.07, 0.04)); phRot = [-0.5, 0, 0]; }
      else { P.armR.userData.end.getWorldPosition(tv); P.armL.userData.end.getWorldPosition(tv2); phonePos.copy(tv).add(tv2).multiplyScalar(0.5).add(v.set(0, 0.06, 0.02)); phRot = [-1.1, 0, 0.0]; } }
    phone.position.copy(phonePos); phone.rotation.set(phRot[0], phRot[1], phRot[2]); phone.scale.setScalar(inHand ? 1 : tt < I[80] ? 1.2 : lerp(1.2, 1.65, smooth(I[80], I[80] + 1.6, tt))); phone.updateMatrixWorld(true);
    phGlow.material.opacity = 0.55 * ding + 0.12; screenL.position.copy(phonePos).add(v.set(0, 0.25, 0)); screenL.intensity = 1.2 * ding;
    // ---------- the bench: sags at #50, snaps at #80 ----------
    const sag = 0.08 * smooth(I[50], I[50] + 0.15, tt) + 0.06 * smooth(I.chat, I[80], tt);
    benchL.rotation.set(0, 0, -sag * 0.6 - 0.55 * snap); benchR.rotation.set(0, 0, sag * 0.6 + 0.55 * snap);
    // each half pivots about its outer leg top, so the broken inner ends drop to the ground
    for (const [G, sg] of [[benchL, -1], [benchR, 1]]) { const a = G.rotation.z, px = sg * 1.1, py = 0.46; G.position.set(BENCH.x + px - (px * Math.cos(a) - py * Math.sin(a)), BENCH.y + py - (px * Math.sin(a) + py * Math.cos(a)), BENCH.z); }
    // ---------- the Unbothered Person (eats through everything) ----------
    if (tt < I[80] + 0.2) { sitPose(U, UX, BENCH.z + 0.02, -0.15); if (tt > I[80]) { U.group.position.y -= 0.25 * snap; } }
    else { const u = smooth(I[80] + 0.2, I[80] + 0.8, tt); standPose(U, lerp(UX, 1.25, u), lerp(BENCH.z + 0.02, -4.9, u), -0.35); U.group.position.y = SW * u + (SEAT - 0.805 - 0.25) * (1 - u); }
    const bite = Math.max(0, Math.sin(tt * 2.2)); U.armR.rotation.set(-1.7 - 0.5 * bite, 0, -0.35); U.headPivot.rotation.x = 0.05;
    setFace(U, { brows: 'neutral', eyes: 0.85, mouth: bite > 0.8 ? 'o' : 'flat', look: [-0.3, 0] }); life(U, tt + 3, 0.5); U.group.updateMatrixWorld(true);
    U.armR.userData.end.getWorldPosition(tv); sandwich.position.copy(tv).add(v.set(0, 0.06, 0.05)); sandwich.rotation.set(0.3, 0.4, 0);
    // ---------- Mittens ----------
    let mp = new THREE.Vector3(), mry = 0.3, mm = 'sleepy';
    const MBENCH = new THREE.Vector3(MX0, SEAT + 0.02, BENCH.z + 0.05), MKERB = new THREE.Vector3(0.95, SW, -3.85);
    if (tt < I[80]) { mp.copy(MBENCH); mry = 0.5; mm = tt < I[10] ? 'sleepy' : tt < I[30] ? 'unimpressed' : tt < I[50] ? 'shock' : tt < I[50] + 0.8 ? 'scared' : tt < I.chat ? 'annoyed' : 'annoyed'; if (tt > I[30] && tt < I[50]) mry = 0.9; }
    else { const u = smooth(I[80], I[80] + 0.5, tt); const w2 = smooth(I[80] + 0.9, I[80] + 2.0, tt); const mid = new THREE.Vector3(MX0 - 0.3, SW, -4.4); mp.copy(MBENCH).lerp(mid, u); mp.y = lerp(MBENCH.y, SW, u) + Math.sin(u * Math.PI) * 0.5; mp.lerp(MKERB, w2); if (w2 > 0 && w2 < 1) mp.y += 0.04 * Math.abs(Math.sin(tt * 12));
      const HOOD = new THREE.Vector3(1.2, 0.97, -2.35), EDGE = new THREE.Vector3(-0.3, 0.0, -2.55); const hj = smooth(I.bump + 0.9, I.bump + 1.4, tt), ej = smooth(V.w10 - 0.1, V.w10 + 0.5, tt);
      if (hj > 0) { mp.lerp(HOOD, hj); mp.y += Math.sin(hj * Math.PI) * 0.5; } if (ej > 0) { const y0 = mp.y; mp.lerp(EDGE, ej); mp.y = lerp(y0, EDGE.y, ej) + Math.sin(ej * Math.PI) * 0.5; }
      mry = w2 < 1 ? 1.2 : ej > 0.5 ? -0.25 : hj > 0 ? -0.9 : -0.6; mm = tt < I[80] + 0.9 ? 'scared' : tt < I.bump ? 'unimpressed' : tt < I.bump + 1.2 ? 'shock' : tt < I[116] ? 'smug' : tt < V.w9 ? 'shock' : tt < V.w10 ? 'unimpressed' : tt < SINK + 0.5 ? 'scared' : 'unimpressed'; }
    const zm = zoomM(tt);
    if (zm > 0 || (tt > V.w9w - 0.1 && tt < V.w10)) mry = 0.1;
    mit.position.copy(mp); mit.rotation.set(0, mry, 0); mit.scale.setScalar(MS);
    setCatFace(mit, zm > 0 ? 'unimpressed' : mm, 0.3); catLife(mit, tt, zm > 0 ? 0.1 : 1.1);
    MC.headPivot.rotation.set(0, zm > 0 ? 0 : (tt > V.w10 + 0.5 ? 0.25 + 0.15 * Math.sin(tt * 1.1) : tt > I[80] + 2.0 ? 0.5 : -0.4 + 0.2 * Math.sin(tt * 0.8)), 0);
    mit.updateMatrixWorld(true);
    // ---------- pigeon ----------
    pig.rotation.set(0, -0.6 + 0.3 * Math.sin(tt * 1.3) + (tt > I[80] && tt < I[80] + 1.2 ? 0.8 : 0), 0); pig.position.y = SW + 3.11 + 0.25 * pulse(tt, I[80], 0.6) + 0.15 * pulse(tt, I.bump, 0.5) + 0.3 * pulse(tt, SINK, 0.7);
    pEyes.forEach(ey => ey.scale.setScalar(tt > I[80] && tt < I[80] + 1 || tt > SINK && tt < SINK + 1 ? 1.6 : 1));
    // ---------- car ----------
    { const t0 = I.bump - 1.3; let x; if (tt < t0) x = 60; else if (tt < I.bump) { const u = (tt - t0) / 1.3; x = lerp(CAR_STOP + 14, CAR_STOP, 1 - Math.pow(1 - u, 1.6)); } else x = CAR_STOP;
      car.visible = tt > t0 - 0.1; car.position.set(x, 0, CAR_LANE); const hit = tt > I.bump ? 1 : 0; const jolt = pulse(tt, I.bump, 0.5);
      car.rotation.set(0, -Math.PI / 2, 0); car.rotation.x = 0; car.rotateX(-0.06 * jolt * Math.cos((tt - I.bump) * 25));
      front.scale.set(1, 1 - 0.08 * hit, 1 - 0.35 * hit); front.position.z = 1.4 - 0.22 * hit; front.rotation.x = -0.12 * hit;
      setFace(driver, { brows: tt > I.bump ? 'up' : 'neutral', eyes: tt > I.bump ? 1.5 : 1, mouth: tt > I.bump ? 'o' : 'flat' }); life(driver, tt + 7, 0.4); }
    // ---------- bus ----------
    { const t0 = I[116] - 1.6; let x; if (tt < t0) x = 120; else { const u = clamp((tt - t0) / 1.6); x = lerp(BUS_STOP + 30, BUS_STOP, 1 - Math.pow(1 - u, 2)); } bus.visible = tt > t0 - 0.1; bus.position.set(x, 0, CAR_LANE + 0.1); bus.rotation.set(0, -Math.PI / 2, 0); bus.rotateX(-0.02 * pulse(tt, I[116] - 0.05, 0.5)); }
    // ---------- cracks, crater, chunks ----------
    { const cr = tt < I[116] ? 0 : tt < I[126] ? lerp(0.6, 1.2, smooth(I[116], I[116] + 0.4, tt)) : lerp(1.2, 3.2, smooth(I[126], SINK, tt)) + 1.4 * smooth(SINK, TOT, tt);
      cracks.visible = cr > 0; cracks.scale.setScalar(Math.max(0.001, cr)); cracks.position.x = PP.x - 0.06;
      const hk = smooth(SINK - 0.2, SINK + 0.6, tt); crater.visible = hk > 0; crater.scale.setScalar(Math.max(0.001, 0.35 * hk + 0.25 * smooth(SINK, TOT, tt))); crater.position.x = PP.x - 0.06;
      chunks.visible = hk > 0; if (chunks.visible) { for (let i = 0; i < NCH; i++) { const [a, rr, tilt, s] = chS[i]; const R = (0.42 + 0.15 * s) * (0.6 + 0.4 * hk) + 0.15 * smooth(SINK, TOT, tt); m4.compose(v.set(PP.x - 0.06 + Math.cos(a) * R * rr, 0.02 + 0.02 * hk, PP.z + Math.sin(a) * R * rr * 0.9), q.setFromEuler(e.set(Math.sin(a) * tilt * hk, a, -Math.cos(a) * tilt * hk)), sc.set(0.7 + s * 0.6, 1, 0.7 + s * 0.5)); chunks.setMatrixAt(i, m4); } chunks.instanceMatrix.needsUpdate = true; } }
    // ---------- camera ----------
    const C = camAt(tt);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (zm > 0) { MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(-1.15, 0.2, 0.6)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 50, zm);
      mit.rotation.y = Math.atan2(cam.position.x - mit.position.x, cam.position.z - mit.position.z); mit.updateMatrixWorld(true); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    sky.scale.setScalar(2000); sky.position.copy(cam.position);
    const shy = 9; sunL.position.copy(BENCH).addScaledVector(sunDir, 30); sunL.target.position.copy(BENCH).add(v.set(0.5, 0, 1.0)); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = 1; c.far = 80; c.updateProjectionMatrix(); }
    faceL.position.copy(cam.position).lerp(P.head.getWorldPosition(tv), 0.6).add(v.set(0, 0.35, 0)); faceL.intensity = 2.4;
    out.scene = S; out.camera = cam; out.zoom = zm; out.focus = zm > 0.5 ? mit : phone; out.mass = mass;
    out.shake = 0.03 * pulse(tt, I[50], 0.3) + 0.08 * pulse(tt, I[80], 0.5) + 0.07 * pulse(tt, I.bump, 0.5) + 0.04 * pulse(tt, I[116], 0.4) + 0.12 * pulse(tt, SINK - 0.2, 1.0) + 0.05 * smooth(SINK, SINK + 0.8, tt);
    return out;
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  function camAt(tt) {
    const a = { pos: V3(-0.1, 1.2, -2.45), look: V3(-0.52, 0.9, -5.0), fov: 50 };          // you + Mittens + phone on the bench
    const b = { pos: V3(0.25, 1.3, -2.2), look: V3(-0.25, 0.85, -5.0), fov: 52 };           // + the seat (THUD)
    const c = { pos: V3(0.6, 1.5, -1.2), look: V3(0.0, 0.75, -4.6), fov: 54 };            // the bench snaps
    const d = { pos: V3(-1.9, 1.7, 0.4), look: V3(0.8, 0.7, -3.4), fov: 52 };           // the road: phone, car (from the left, the car never blocks the phone)
    const f = { pos: V3(-5.2, 2.0, -1.0), look: V3(3.0, 0.9, -2.6), fov: 50 };            // down the lane: phone, car (Mittens on the hood), bus
    const g = { pos: V3(-0.5, 1.7, 1.7), look: V3(0.2, 1.32, -3.6), fov: 47 };           // end: the hole, you, Mittens, car
    let r;
    if (tt < I[50] - 0.3) r = a;
    else if (tt < I[80] - 0.3) r = mix(a, b, smooth(I[50] - 0.3, I[50] + 0.2, tt));
    else if (tt < I[80] + 1.0) r = mix(b, c, smooth(I[80] - 0.3, I[80] + 0.2, tt));
    else if (tt < I[116] - 1.8) r = mix(c, d, smooth(I[80] + 1.0, I[80] + 1.8, tt));
    else if (tt < V.w9) r = mix(d, f, smooth(I[116] - 1.8, I[116] - 0.9, tt));
    else { r = mix(f, g, smooth(V.w9, V.w9 + 0.7, tt)); const k = Math.max(0, tt - SINK); r.pos.y += 0.06 * k; r.pos.x += 0.14 * k; r.pos.z -= 0.12 * k; r.look.x += 0.03 * k; }
    return { pos: r.pos.clone(), look: r.look.clone(), fov: r.fov };
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 640, dx = 0) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0] + dx, clamp(p[1], minY, 1650), txt, t - a, { dur: b - a, size }); };
  const fmtM = (kg) => kg < 1 ? `${Math.round(kg * 1000)} g` : kg < 10 ? `${(Math.round(kg * 10) / 10)} kg` : kg < 1000 ? `${Math.round(kg)} kg` : kg < 10000 ? `${(kg / 1000).toFixed(1)} t` : `${Math.round(kg / 1000)} t`;
  const labelOf = (n) => n >= 126 ? 'CONCRETE CRACKS' : n >= 116 ? '= A CITY BUS' : n >= 90 ? '= A SMALL CAR' : n >= 80 ? '≈ A GRAND PIANO' : n >= 50 ? 'OVER THE 23 KG BAG LIMIT' : n >= 30 ? '= A NEWBORN BABY' : n >= 10 ? 'HALF A KILO' : 'A NORMAL PHONE';
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function drawTopCounter(ctx, n, y0, bump) { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.font = `900 54px ${FONT}`; strokeT(ctx, `NOTIFICATION #${n}`, 540, y0, '#ffd23f', 10);
    ctx.save(); ctx.translate(540, y0 + 132); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 136px ${FONT}`; strokeT(ctx, fmtM(mOf(n)), 0, 0, '#ffffff', 14); ctx.restore();
    ctx.font = `800 40px ${FONT}`; strokeT(ctx, labelOf(n), 540, y0 + 192, '#ffffff', 8); ctx.restore(); }
  const CHAT = ['LOL', 'WAIT WHAT', '??', 'HAHAHA', 'WHO\'S IN', 'OMG', 'brb', 'NO WAY', 'LMAO', 'SEND PICS OF THE CAT'];
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF YOUR PHONE GOT', size: 76 }, { text: '10% HEAVIER WITH EVERY', size: 84 }, { text: 'NOTIFICATION?', size: 100, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.65, y: 0.075 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    const titleOn = t < 2.7;
    if (st.n > 0 && st.zoom < 0.3 && st.rw === 0) { const bump = Math.max(...[I[10], I[30], I[50], I[80], I[90], I[116], I[126]].map(k => pulse(tt, k, 0.35)), tt > I.chat && tt < I[80] ? 0.25 * Math.max(0, Math.sin(tt * 19)) : 0); drawTopCounter(ctx, st.n, titleOn ? 480 : 170, bump); }
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera;
    bubAt(ctx, phone, camO, 'DING', tt, I[10], I[10] + 0.7, 36, 0.12, 700);
    bubAt(ctx, phone, camO, 'THUD.', tt, I[50] + 0.02, I[50] + 0.8, 44, 0.12, 700);
    if (tt > I.chat && tt < I[80] - 0.1) { const k = Math.floor((tt - I.chat) / 0.33); for (let j = 0; j < 3; j++) { const i = k - j; if (i < 0) continue; const a = I.chat + i * 0.33; bubAt(ctx, phone, camO, CHAT[i % CHAT.length], tt, a, a + 0.95, 34, 0.2 + 0.12 * j, 640, ((i * 137) % 5 - 2) * 120); } }
    bubAt(ctx, benchL, camO, 'CRACK!', tt, I[80] + 0.02, I[80] + 0.8, 48, 0.6, 700);
    bubAt(ctx, pig, camO, 'COO?!', tt, I[80] + 0.2, I[80] + 1.3, 36, 0.45, 640);
    bubAt(ctx, U.head, camO, 'mm.', tt, I[80] + 1.0, I[80] + 2.2, 34, 0.45, 640);
    bubAt(ctx, car, camO, 'CRUNCH.', tt, I.bump + 0.02, I.bump + 0.9, 44, 1.5, 700);
    bubAt(ctx, pig, camO, 'COO?!', tt, SINK, SINK + 1.2, 36, 0.45, 640);
    for (const a of [35.6, 36.35, 37.1, 37.85]) bubAt(ctx, phone, camO, 'DING', tt, a, a + 0.6, 40, 0.15, 700, (a * 300 % 3 - 1) * 90);
    bubAt(ctx, phone, camO, 'u up?', tt, I.text + 0.1, V.w9w - 0.1, 50, 0.15, 700);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
