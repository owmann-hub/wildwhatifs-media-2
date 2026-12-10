import { clamp, lerp, smooth, easeOut, easeInOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawTeaser, drawBubble, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 10 episode: "What if gravity flipped every hour at school?"  TYPE RULE CHANGE (plan_december 'gravity-flip-school').
// One place: a ground-floor classroom with big windows onto the schoolyard (bike rack, hoop, the yellow school bus, the teacher's car).
// Own counter: FLIP n (+ the clock). ★★ opening: frame 0 = the END STATE (flip 7, 3 PM, seen from the yard: the class on the ceiling
// through the windows, the school bus + the teacher's car + the hoop falling into the sky), title on screen + spoken, 1.4 s hold,
// ◀◀ REWIND to 8 AM. Steps: F1 everyone falls 3 m up onto the ceiling -> Mittens lands on his feet (boom zoom) -> F2 back down, the fish
// tank lands on the teacher -> F3 outside there's no ceiling, bye bikes -> F4 noon TWIST the teacher tapes everyone down -> F5 it works,
// your shoes don't -> WHISPER 'the test is still on' -> 6 7! F7 the tape gives up (slow motion) -> the school bus falls into the sky.
// Cast (new): THE TEACHER (cardigan, glasses, moustache), THE FRIEND (over-achiever, keeps writing through every flip), THE FILMER.
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 35.0; export { TOT };
const HOLD = 1.4, RW = 2.6;
const T = { w1: 2.65, w2: 5.55, F1: 6.15, w3: 8.85, w4: 11.3, F2: 11.55, w5: 14.6, F3: 14.85, w6: 17.7, F4: 17.95, TAPE: 19.1, w7: 20.8, F5: 21.05, w7w: 23.1, w8: 25.75, F6: 25.55, F7: 26.0, EXT: 27.6, w9: 27.75, w10: 29.8, w11: 31.3 };
const FALL = 0.78, CH = 3.0;   // 3 m ceiling: t = sqrt(2h/g) = 0.78 s
// slow motion after flip 7 (the climax): physics time runs at 0.3x, then 0.1x once everyone has landed
function physT(tt) { if (tt <= T.F7) return tt; const a = Math.min(tt - T.F7, 2.6); const b = Math.max(0, tt - T.F7 - 2.6); return T.F7 + a * 0.3 + b * 0.012; }
const SCALE_AFTER = (tt) => tt > T.F7 ? 0.3 : 1;
// clock: minutes since 8:00
const CK = [[2.6, 0], [5.55, 50], [T.F1, 60], [11.45, 95], [T.F2, 120], [14.5, 150], [T.F3, 180], [17.85, 215], [T.F4, 240], [21.0, 300], [T.F5, 300], [25.5, 340], [T.F6, 360], [25.95, 410], [T.F7, 420], [TOT, 421]];
function minAt(t) { if (t <= CK[0][0]) return 0; for (let i = 1; i < CK.length; i++) if (t <= CK[i][0]) { const [a, la] = CK[i - 1], [b, lb] = CK[i]; return lerp(la, lb, (t - a) / (b - a)); } return 421; }
function fmtClock(m) { const tm = 8 * 60 + Math.floor(m); let h = Math.floor(tm / 60) % 24; const mm = tm % 60; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; }
function flipAt(t) { if (t < 2.6) return 7; return t >= T.F7 ? 7 : t >= T.F6 ? 6 : t >= T.F5 ? 5 : t >= T.F4 ? 4 : t >= T.F3 ? 3 : t >= T.F2 ? 2 : t >= T.F1 ? 1 : 0; }

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true, cast = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = shadow && cast; mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const glowT = softTex(THREE, 128);
  await document.fonts.ready;

  // ---------------- scene, light ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(56, W / H, 0.05, 3000);
  const sky = makeSkyDome(THREE, 0x3f8ae0, 0xffe2b8, [0.3, 0.6, 0.7]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xe8f0ff, 0x9a8070, 0.95); S.add(hemi);
  const sunL = new THREE.DirectionalLight(0xffdcaa, 2.6); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const SUND = new THREE.Vector3(0.35, 0.8, 0.55).normalize();
  const faceL = new THREE.PointLight(0xffe4c8, 3.0, 7, 1.4); S.add(faceL);
  const roomL = [new THREE.PointLight(0xfff2dc, 6, 9, 1.2), new THREE.PointLight(0xfff2dc, 5, 9, 1.2)]; roomL[0].position.set(0, 1.6, 1.8); roomL[1].position.set(0, 1.6, -1.8); S.add(...roomL);
  S.fog = new THREE.Fog(0xffe2b8, 40, 260);

  // ---------------- the classroom (x -3..3, z -3.6..5.2, y 0..3) ----------------
  const XW = 3.0, ZB = -3.6, ZF = 5.2;
  const room = new THREE.Group(); S.add(room);
  const floorT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c9b48e'; c.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? '#d6c39c' : '#bfa882'; c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(4, 6);
  const ceilT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8d2c6'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  ceilT.wrapS = ceilT.wrapT = THREE.RepeatWrapping; ceilT.repeat.set(4, 6);
  { const f = new THREE.Mesh(BX(XW * 2, 0.1, ZF - ZB), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.55 })); f.position.set(0, -0.05, (ZF + ZB) / 2); f.receiveShadow = true; f.name = 'floor'; room.add(f);
    const c = new THREE.Mesh(BX(XW * 2 + 0.4, 0.12, ZF - ZB + 0.4), [M(0xf0ece2, 0.9), M(0xf0ece2, 0.9), M(0xd8d0c0, 0.9), new THREE.MeshStandardMaterial({ map: ceilT, roughness: 0.85 }), M(0xf0ece2, 0.9), M(0xf0ece2, 0.9)]); c.position.set(0, CH + 0.06, (ZF + ZB) / 2); c.receiveShadow = true; c.name = 'ceiling'; room.add(c); }
  const wallM = M(0xbfe0d0, 0.85), wallM2 = M(0xf6e3b8, 0.85), extM = M(0xf2d6a8, 0.85), frameM = M(0xffffff, 0.5), sillM = M(0xe8e0d0, 0.6);
  { const B = Builder();
    // side walls (thick, so they look right from outside too)
    B.add(BX(0.25, CH, ZF - ZB), wallM, -XW - 0.125, CH / 2, (ZF + ZB) / 2); B.add(BX(0.25, CH, ZF - ZB), wallM, XW + 0.125, CH / 2, (ZF + ZB) / 2);
    B.add(BX(XW * 2, CH, 0.25), wallM2, 0, CH / 2, ZF + 0.125);
    // back wall with two big windows (openings x -2.6..-0.15 and 0.15..2.6, y 0.8..2.92)
    const WY0 = 0.8, WY1 = 2.92;
    B.add(BX(XW * 2 + 0.5, WY0, 0.25), wallM2, 0, WY0 / 2, ZB - 0.125); B.add(BX(XW * 2 + 0.5, CH - WY1 + 0.12, 0.25), wallM2, 0, (WY1 + CH + 0.12) / 2, ZB - 0.125);
    for (const x of [-2.8, 0, 2.8]) B.add(BX(x === 0 ? 0.3 : 0.4 + 0.25, WY1 - WY0, 0.25), wallM2, x + (x === 0 ? 0 : Math.sign(x) * 0.1), (WY0 + WY1) / 2, ZB - 0.125);
    for (const [a, b] of [[-2.6, -0.15], [0.15, 2.6]]) { const cx = (a + b) / 2, w = b - a; B.add(BX(w, 0.07, 0.3), frameM, cx, WY0 + 0.03, ZB - 0.1); B.add(BX(w, 0.07, 0.3), frameM, cx, WY1 - 0.03, ZB - 0.1); B.add(BX(0.06, WY1 - WY0, 0.3), frameM, cx, (WY0 + WY1) / 2, ZB - 0.1); B.add(BX(w, 0.05, 0.3), frameM, cx, 1.95, ZB - 0.1); B.add(BX(w + 0.1, 0.05, 0.42), sillM, cx, WY0, ZB + 0.06); }
    // outside face of the school: render facade above + second floor + roof
    B.add(BX(14, 3.9, 0.3), extM, 0, CH + 0.12 + 1.95, ZB - 0.2);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) { B.add(BX(1.8, 1.6, 0.06), M(0x6a8aa8, 0.2, 0.3), x, CH + 2.0, ZB - 0.37); B.add(BX(1.95, 0.1, 0.12), frameM, x, CH + 1.15, ZB - 0.38); }
    B.add(BX(14.4, 0.35, 0.6), M(0xd8c4a0, 0.7), 0, CH + 4.05, ZB - 0.3);
    B.add(BX(4.0, CH, 0.3), extM, -5.0, CH / 2, ZB - 0.2); B.add(BX(4.0, CH, 0.3), extM, 5.0, CH / 2, ZB - 0.2);
    for (const x of [-5.6, 5.6]) { B.add(BX(1.6, 1.8, 0.06), M(0x6a8aa8, 0.2, 0.3), x, 1.7, ZB - 0.37); }
    B.build(room, true, false); }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.55), new THREE.MeshStandardMaterial({ map: canvasTex(512, 80, (c, w, h) => { c.fillStyle = '#2a5a9a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6dc'; c.font = `800 46px ${FS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCUOLA ROSSI', w / 2, h / 2 + 3); }), roughness: 0.6 })); s.position.set(0, CH + 3.35, ZB - 0.36); s.rotation.y = Math.PI; room.add(s); }
  // ceiling light panels
  const panelM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 0.9 });
  { const B = Builder(); for (const z of [-2.2, 0.4, 3.0]) for (const x of [-1.5, 1.5]) B.add(BX(1.2, 0.03, 0.5), panelM, x, CH - 0.015, z); B.build(room, false); }
  // posters + clock on the side walls, a cabinet + fish tank by the back window
  const posterT = (txt, bg) => canvasTex(256, 320, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `900 54px ${FONT}`; c.textAlign = 'center'; c.fillText(txt, w / 2, 90); c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 5; i++) c.fillRect(40, 140 + i * 30, w - 80 - (i % 2) * 50, 12); });
  for (const [x, z, txt, bg] of [[-XW + 0.01, -2.0, 'π = 3.14', '#d8463a'], [XW - 0.01, -1.4, 'a² + b²', '#2f7a5a'], [-XW + 0.01, 1.6, 'MATH', '#2f5aa0'], [XW - 0.01, 1.9, '7 × 8 = 56', '#e8a02a']]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: posterT(txt, bg), roughness: 0.7 })); p.position.set(x, 1.75, z); p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; room.add(p); }
  const TKX = 1.75, TKZ = -3.2;
  { const B = Builder(); const wd = M(0xa8784a, 0.7); B.add(RB(1.3, 0.85, 0.6, 0.03), wd, TKX, 0.425, TKZ); B.build(room); }
  const tank = new THREE.Group(); { const gl = new THREE.MeshStandardMaterial({ color: 0xcfefff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 }); const sh = new THREE.Mesh(BX(0.7, 0.42, 0.38), gl); sh.position.y = 0.21; tank.add(sh); const rim = new THREE.Mesh(BX(0.72, 0.03, 0.4), M(0x2a2a30, 0.5)); rim.position.y = 0.42; tank.add(rim); const bs = new THREE.Mesh(BX(0.72, 0.04, 0.4), M(0x2a2a30, 0.5)); bs.position.y = 0.02; tank.add(bs); }
  const tankWater = new THREE.Mesh(BX(0.66, 0.34, 0.34), new THREE.MeshStandardMaterial({ color: 0x4ab0e8, roughness: 0.05, transparent: true, opacity: 0.55, emissive: 0x1a5a8a, emissiveIntensity: 0.25 })); tankWater.position.y = 0.2; tank.add(tankWater);
  const tankLid = new THREE.Mesh(BX(0.72, 0.03, 0.4), M(0x9aa0a8, 0.6)); tankLid.position.y = 0.45; tank.add(tankLid);
  room.add(tank);
  const fishM = M(0xff7a1a, 0.4); const mkFish = () => { const g = new THREE.Group(); const b = new THREE.Mesh(SP(0.05, 14, 10), fishM); b.scale.set(1.4, 1, 0.6); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 8), fishM); tl.rotation.z = Math.PI / 2; tl.position.x = -0.08; const ey = new THREE.Mesh(SP(0.012, 8, 6), M(0x111111, 0.3)); ey.position.set(0.045, 0.015, 0.025); g.add(b, tl, ey); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; };
  const fish = mkFish(); room.add(fish);
  const puddleM = new THREE.MeshStandardMaterial({ color: 0x5ab8f0, roughness: 0.05, transparent: true, opacity: 0.65, emissive: 0x1a5a8a, emissiveIntensity: 0.3 });
  const ceilPuddle = new THREE.Mesh(CY(1, 1, 0.02, 32), puddleM); room.add(ceilPuddle);
  const floorPuddle = new THREE.Mesh(CY(1, 1, 0.015, 32), puddleM); room.add(floorPuddle);
  const blob = new THREE.Group(); { const R = rng(5); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(SP(0.12 + R() * 0.08, 14, 10), puddleM); b.position.set((R() - 0.5) * 0.5, (R() - 0.5) * 0.3, (R() - 0.5) * 0.4); blob.add(b); } } room.add(blob);

  // ---------------- desks, chairs, tests ----------------
  const testT = canvasTex(256, 340, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8463a'; c.font = `900 40px ${FONT}`; c.textAlign = 'center'; c.fillText('MATH TEST', w / 2, 52); c.fillStyle = '#556'; for (let i = 0; i < 7; i++) { c.font = `700 22px ${FONT}`; c.textAlign = 'left'; c.fillText(`${i + 1}.  ${3 + i} × ${7 - i % 3} = ____`, 24, 100 + i * 32); } });
  const testM = new THREE.MeshStandardMaterial({ map: testT, roughness: 0.8, side: THREE.DoubleSide });
  const tapeM = M(0xc4c8cc, 0.45, 0.3);
  function mkDesk() { const g = new THREE.Group(); const B = Builder(); const top = M(0xe0b878, 0.55), met = M(0x3a5a8a, 0.4, 0.5);
    B.add(RB(0.72, 0.04, 0.52, 0.015), top, 0, 0.72, 0); for (const a of [-0.32, 0.32]) for (const b of [-0.22, 0.22]) B.add(CY(0.016, 0.016, 0.7, 8), met, a, 0.35, b); B.add(BX(0.62, 0.12, 0.02), met, 0, 0.62, 0.24); B.build(g);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.29), testM); t.rotation.x = -Math.PI / 2; t.position.set(0.02, 0.745, -0.02); t.rotation.z = 0.12; g.add(t); g.userData.test = t;
    const pen = new THREE.Mesh(CY(0.006, 0.006, 0.15, 6), M(0xf0c020, 0.5)); pen.rotation.set(Math.PI / 2, 0, 0.9); pen.position.set(0.2, 0.75, 0.05); g.add(pen);
    const tp = new THREE.Group(); for (const [x, z, r] of [[-0.1, -0.13, 0.6], [0.13, 0.12, 0.6]]) { const s = new THREE.Mesh(BX(0.08, 0.006, 0.025), tapeM); s.position.set(x, 0.75, z); s.rotation.y = r; tp.add(s); }
    for (const a of [-0.32, 0.32]) for (const b of [-0.22, 0.22]) { const s = new THREE.Mesh(BX(0.1, 0.012, 0.04), tapeM); s.position.set(a, 0.006, b); s.rotation.y = 0.7; tp.add(s); }
    g.add(tp); g.userData.tape = tp; return g; }
  function mkChair() { const g = new THREE.Group(); const B = Builder(); const c = M(0xd8463a, 0.5, 0.1), met = M(0x3a5a8a, 0.4, 0.5); B.add(RB(0.42, 0.04, 0.4, 0.015), c, 0, 0.45, 0); B.add(RB(0.42, 0.3, 0.03, 0.015), c, 0, 0.74, -0.2, -0.08); for (const a of [-0.18, 0.18]) for (const b of [-0.17, 0.17]) B.add(CY(0.013, 0.013, 0.45, 6), met, a, 0.225, b); B.build(g);
    const tp = new THREE.Group(); for (const a of [-0.18, 0.18]) for (const b of [-0.17, 0.17]) { const s = new THREE.Mesh(BX(0.09, 0.012, 0.04), tapeM); s.position.set(a, 0.006, b); s.rotation.y = -0.6; tp.add(s); } g.add(tp); g.userData.tape = tp; return g; }
  function mkBag(col) { const g = new THREE.Group(); const b = new THREE.Mesh(RB(0.3, 0.36, 0.16, 0.06), M(col, 0.7)); b.position.y = 0.18; const p = new THREE.Mesh(RB(0.22, 0.14, 0.05, 0.03), M(col, 0.6)); p.position.set(0, 0.12, 0.09); g.add(b, p); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  // seats: [x, z (student position), shirt, hair, hairStyle, skin, role]
  const SEATS = [
    [0.0, 0.55, 0xe8a33a, 0x5a3a20, 'short', 0xf1c6a5, 'you'],
    [-1.1, 0.0, 0xd84a8a, 0x2a1a10, 'long', 0xc89070, 'friend'],
    [1.1, -0.55, 0x2fa0d8, 0x1a1a1a, 'short', 0xd8a07a, 'filmer'],
    [-0.55, -1.75, 0x4aa05a, 0xd8b060, 'long', 0xf4cdb0, 'a'],
    [0.6, -2.05, 0x8a5ad8, 0x6a3a1a, 'short', 0xb07a50, 'b'],
  ];
  const desks = [], chairs = [], kids = [], bags = [];
  SEATS.forEach(([x, z, sh, hr, hs, sk, role], i) => { const d = mkDesk(); room.add(d); desks.push(d); const c = mkChair(); room.add(c); chairs.push(c);
    const Q = makePerson(THREE, { shirt: sh, pants: [0x2f3a68, 0x3a3a4a, 0x2a3a5a][i % 3], hair: hr, skin: sk, shoe: [0xf2f2f2, 0xe84a5a, 0x2a2a30, 0xf2f2f2, 0x3a7ad8][i], seed: 5 + i * 11, hairStyle: hs, headScale: i === 0 ? 1.22 : 1.16 }); room.add(Q.group); Q.x = x; Q.z = z; Q.role = role; kids.push(Q);
    const b = mkBag([0x2f7de1, 0xe8a02a, 0x5a3a6a, 0xd8463a, 0x3a8a6a][i]); room.add(b); bags.push(b); });
  const P = kids[0], FR = kids[1], FI = kids[2];
  // the friend's glasses + the filmer's phone
  function glasses(Q, col = 0x1a1a1a) { const g = new THREE.Group(); for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16), M(col, 0.4)); r.position.set(sx * 0.066, 0.175, 0.175); g.add(r); } const br = new THREE.Mesh(BX(0.04, 0.008, 0.008), M(col, 0.4)); br.position.set(0, 0.18, 0.18); g.add(br); Q.headPivot.add(g); }
  glasses(FR, 0x8a2a4a);
  const phone = new THREE.Mesh(RB(0.07, 0.14, 0.012, 0.01), M(0x1a1a1a, 0.3, 0.4)); room.add(phone);
  const friendPen = new THREE.Mesh(CY(0.007, 0.007, 0.15, 6), M(0xf0c020, 0.5)); room.add(friendPen);
  const friendTest = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.29), testM); room.add(friendTest);
  // the teacher
  const TE = makePerson(THREE, { shirt: 0x8a6a4a, pants: 0x4a4a52, hair: 0x8a8a8a, skin: 0xf0c8a8, shoe: 0x3a2a1a, seed: 77, hairStyle: 'short' }); room.add(TE.group); glasses(TE);
  { const mus = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12, Math.PI), M(0x8a8a8a, 0.8)); mus.position.set(0, 0.085, 0.16); mus.scale.set(1, 0.5, 1); TE.headPivot.add(mus);
    const tie = new THREE.Mesh(BX(0.06, 0.3, 0.02), M(0xd83a3a, 0.6)); tie.position.set(0, 1.25, 0.15); TE.group.add(tie); }
  const TX0 = 1.35, TZ0 = -2.55;
  // shoes that fall off at flip 5: copies of each kid's shoes
  const flyShoes = []; kids.forEach((Q, i) => { for (const leg of [Q.legL, Q.legR]) { const end = leg.userData.end; const s = new THREE.Mesh(end.geometry, end.material); s.castShadow = true; s.visible = false; room.add(s); flyShoes.push({ s, Q, leg, i }); } });
  const sockM = M(0xf4f4f0, 0.8);
  // tape strips on laps
  const lapTape = kids.map(Q => { const s = new THREE.Mesh(BX(0.5, 0.06, 0.34), tapeM); s.visible = false; room.add(s); return s; });
  const chestTape = kids.map(Q => { const g = new THREE.Group(); for (const r of [0.75, -0.75]) { const s = new THREE.Mesh(BX(0.07, 0.72, 0.02), tapeM); s.rotation.z = r; s.position.z = 0.15; g.add(s); } g.position.y = 1.18; g.visible = false; Q.group.add(g); return g; });
  // Mittens
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; room.add(mit);
  const mitTape = new THREE.Mesh(BX(0.32, 0.02, 0.06), tapeM); mitTape.position.set(0, 0.34, 0); mit.add(mitTape);

  // ---------------- the schoolyard ----------------
  const yard = new THREE.Group(); S.add(yard);
  const asT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7a7a80'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 900; i++) { const k = 100 + r() * 50; c.fillStyle = `rgba(${k},${k},${k + 6},0.5)`; c.fillRect(r() * w, r() * h, 2, 2); } });
  asT.wrapS = asT.wrapT = THREE.RepeatWrapping; asT.repeat.set(30, 30);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: asT, roughness: 0.9 })); g.rotation.x = -Math.PI / 2; g.position.set(0, -0.11, ZB - 110); g.receiveShadow = true; g.name = 'yard'; yard.add(g);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), M(0x6aa84a, 0.95)); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.13, -60); grass.receiveShadow = true; yard.add(grass);
    const B = Builder(); const line = M(0xf8f4e8, 0.8); B.add(BX(0.08, 0.01, 9), line, -3.5, -0.1, -10); B.add(BX(0.08, 0.01, 9), line, 3.5, -0.1, -10); B.add(BX(7, 0.01, 0.08), line, 0, -0.1, -14.5); B.add(new THREE.TorusGeometry(1.6, 0.04, 4, 40), line, 0, -0.1, -10, Math.PI / 2);
    // fence + trees
    for (let x = -14; x <= 14; x += 0.5) B.add(BX(0.04, 1.4, 0.04), M(0x2f6a4a, 0.6, 0.3), x, 0.6, -27); B.add(BX(28, 0.06, 0.05), M(0x2f6a4a, 0.6, 0.3), 0, 1.25, -27);
    const lf = [M(0x4f9a3a, 0.85), M(0x3f8a32, 0.85)], bark = M(0x6a4a2e, 0.85);
    for (const [x, z, s] of [[-6.5, -8, 1.2], [6.8, -9.5, 1.4], [-8.5, -20, 1.1], [8.2, -22, 1.3], [-3.5, -29, 1.0], [4, -30, 1.2]]) { B.add(CY(0.12 * s, 0.16 * s, 2.4 * s, 8), bark, x, 1.2 * s, z); B.add(SP(1.3 * s, 16, 12), lf[0], x, 3.0 * s, z); B.add(SP(0.9 * s, 14, 10), lf[1], x + 0.6 * s, 2.5 * s, z + 0.3); }
    B.build(yard); }
  // town houses beyond the fence
  { const B = Builder(); const R = rng(11); const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a].map(c => M(c, 0.85)), roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75)); const glass = M(0x3a4a5a, 0.15, 0.3), sh = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a].map(c => M(c, 0.7));
    let x = -30; let hi = 0; while (x < 30) { const w = 5 + R() * 3.5, fl = 3 + Math.floor(R() * 2), h = fl * 3.1; const cx = x + w / 2, z = -36 - (hi % 2) * 0.8; B.add(BX(w - 0.1, h, 7), walls[hi % walls.length], cx, h / 2, z); B.add(BX(w, 1.6, 6.5), roofs[hi % 3], cx, h + 0.5, z + 0.4, 0.32);
      for (let f = 0; f < fl; f++) for (let i = 0; i < Math.max(1, Math.floor(w / 2.2)); i++) { const wx = x + (i + 0.5) * w / Math.max(1, Math.floor(w / 2.2)); B.add(BX(0.9, 1.3, 0.06), glass, wx, f * 3.1 + 1.6, z + 3.52); B.add(BX(0.4, 1.3, 0.05), sh[(hi + f) % 3], wx - 0.66, f * 3.1 + 1.6, z + 3.53); B.add(BX(0.4, 1.3, 0.05), sh[(hi + f) % 3], wx + 0.66, f * 3.1 + 1.6, z + 3.53); }
      x += w; hi++; }
    B.build(yard); }
  // bike rack + bikes
  const bikes = []; { const B = Builder(); for (let i = 0; i < 6; i++) B.add(new THREE.TorusGeometry(0.35, 0.025, 6, 16, Math.PI), M(0x9aa0a8, 0.4, 0.6), -2.0 + i * 0.75, 0, -5.8); B.build(yard); }
  function mkBike(col) { const g = new THREE.Group(); const fr = M(col, 0.45, 0.3), tyre = M(0x1a1a1a, 0.7), met = M(0xb8bcc4, 0.3, 0.7);
    for (const x of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 24), tyre); w.position.set(x, 0.35, 0); g.add(w); const hub = new THREE.Mesh(CY(0.03, 0.03, 0.06, 8), met); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.35, 0); g.add(hub); }
    const bar = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1); const b = new THREE.Mesh(CY(0.022, 0.022, L, 8), fr); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); b.rotation.z = Math.atan2(x1 - x2, y2 - y1); g.add(b); };
    bar(-0.5, 0.35, -0.05, 0.38); bar(-0.05, 0.38, 0.38, 0.75); bar(-0.05, 0.38, -0.2, 0.78); bar(-0.2, 0.78, 0.38, 0.75); bar(-0.5, 0.35, -0.2, 0.78); bar(0.38, 0.75, 0.5, 0.35); bar(0.38, 0.75, 0.33, 0.95);
    const seat = new THREE.Mesh(RB(0.2, 0.05, 0.1, 0.02), M(0x1a1a1a, 0.6)); seat.position.set(-0.22, 0.82, 0); g.add(seat); const hb = new THREE.Mesh(CY(0.018, 0.018, 0.4, 8), met); hb.rotation.x = Math.PI / 2; hb.position.set(0.33, 0.95, 0); g.add(hb);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  [0xd8463a, 0x2f7de1, 0x3aa05a, 0xf0c020, 0xd84a8a].forEach((c, i) => { const b = mkBike(c); b.userData.base = new THREE.Vector3(-2.0 + i * 0.75 + (i === 2 ? 0.75 : 0), 0, -5.8); b.rotation.y = Math.PI / 2 + (i % 2 ? 0.05 : -0.05); yard.add(b); bikes.push(b); });
  const ball = new THREE.Mesh(SP(0.12, 16, 12), M(0xe8702a, 0.6)); ball.userData.base = new THREE.Vector3(1.2, 0.12, -7.2); ball.castShadow = true; yard.add(ball);
  // basketball hoop
  const hoop = new THREE.Group(); { const B = Builder(); const pole = M(0x3a5a8a, 0.4, 0.5); B.add(CY(0.07, 0.09, 3.0, 10), pole, 0, 1.5, 0); B.add(RB(0.9, 0.5, 0.6, 0.1), M(0x2a2a30, 0.6), 0, 0.12, 0); B.add(BX(1.2, 0.8, 0.05), M(0xffffff, 0.4), 0, 3.2, 0.25); B.add(new THREE.TorusGeometry(0.23, 0.02, 6, 20), M(0xe8502a, 0.5, 0.3), 0, 2.95, 0.5, Math.PI / 2); B.build(hoop); }
  hoop.userData.base = new THREE.Vector3(-2.6, 0, -12.8); hoop.rotation.y = 0.3; yard.add(hoop);
  // the yellow school bus
  const bus = new THREE.Group(); { const B = Builder(); const yel = M(0xffc21a, 0.45, 0.1), blk = M(0x1a1a1a, 0.6), gl = M(0x2a3a4a, 0.15, 0.3), wh = M(0xf0f0f0, 0.4);
    B.add(RB(9.6, 2.5, 2.5, 0.3), yel, 0, 1.75, 0); B.add(RB(1.5, 1.2, 2.4, 0.2), yel, 5.3, 1.1, 0); B.add(BX(9.62, 0.12, 2.52), blk, 0, 1.25, 0); B.add(BX(9.62, 0.08, 2.52), blk, 0, 1.05, 0);
    for (let i = 0; i < 8; i++) { B.add(BX(0.95, 0.75, 2.53), gl, -4.0 + i * 1.12, 2.3, 0); } B.add(BX(0.06, 1.6, 2.0), gl, 4.81, 2.15, 0);
    for (const x of [-3.2, 3.6]) for (const z of [-1.15, 1.15]) { B.add(CY(0.52, 0.52, 0.32, 20), blk, x, 0.52, z, Math.PI / 2); B.add(CY(0.24, 0.24, 0.34, 14), wh, x, 0.52, z, Math.PI / 2); }
    B.add(BX(0.08, 0.3, 2.6), M(0x2a2a30, 0.5), 6.05, 0.75, 0); B.build(bus);
    const lt = canvasTex(1024, 128, (c, w, h) => { c.fillStyle = '#ffc21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = `900 96px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', w / 2, h / 2 + 4); });
    for (const sz of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.7), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.5 })); p.position.set(-0.6, 1.6, sz * 1.27); if (sz < 0) p.rotation.y = Math.PI; bus.add(p); } }
  bus.userData.base = new THREE.Vector3(-0.3, 0, -10.0); yard.add(bus);
  // the teacher's red car
  const car = new THREE.Group(); { const B = Builder(); const red = M(0xd8302a, 0.35, 0.2), gl = M(0x2a3a4a, 0.15, 0.3), blk = M(0x1a1a1a, 0.6); B.add(RB(3.8, 0.8, 1.7, 0.3), red, 0, 0.7, 0); B.add(RB(2.0, 0.65, 1.55, 0.25), red, -0.2, 1.35, 0); B.add(BX(2.02, 0.45, 1.5), gl, -0.2, 1.38, 0);
    for (const x of [-1.2, 1.2]) for (const z of [-0.8, 0.8]) B.add(CY(0.34, 0.34, 0.25, 16), blk, x, 0.34, z, Math.PI / 2); B.build(car); }
  car.userData.base = new THREE.Vector3(3.3, 0, -7.0); car.rotation.y = 0.15; yard.add(car);

  // ---------------- poses ----------------
  const SEAT = 0.47;
  function sitPose(Q) { Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.6, 0, -0.12); Q.armR.rotation.set(-0.6, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function standLimbs(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function starLimbs(Q, t, k = 1) { const w = Math.sin(t * 9) * 0.25 * k; Q.legL.rotation.set(0.1, 0, -0.45 - w); Q.legR.rotation.set(-0.1, 0, 0.45 + w); Q.armL.rotation.set(0, 0, -1.9 + w); Q.armR.rotation.set(0, 0, 1.9 - w); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  // a person's "state": surface 0 = seated on the floor chair, 1 = flat on the ceiling (back to the ceiling, face down),
  // 2 = flat on the floor (face up), 3 = seated + taped, pulled up (arms float up)
  function placeState(Q, st, x, z, ry, t, jumble = 0) {
    if (st === 0 || st === 3 || st === 4) { Q.group.position.set(x, SEAT - 0.805, z); Q.group.rotation.set(0, ry, 0); sitPose(Q); if (st === 3) { const w = Math.sin(t * 3 + Q.seed) * 0.15; Q.armL.rotation.set(-2.9 + w, 0, -0.35); Q.armR.rotation.set(-2.9 - w, 0, 0.35); Q.headPivot.rotation.x = -0.15; } }
    else if (st === 1) { Q.group.position.set(x + jumble * 0.2, CH - 0.17, z - 0.55); Q.group.rotation.set(Math.PI / 2, 0, ry * 0.3 + jumble); starLimbs(Q, t, 0.3); }
    else { Q.group.position.set(x - jumble * 0.2, 0.17, z + 0.2); Q.group.rotation.set(-Math.PI / 2, 0, Math.PI + ry * 0.3 + jumble); starLimbs(Q, t, 0.3); } }
  // timeline of surfaces: [time of the flip, new state]; position falls with u^2 over FALL
  const KID_TL = [[-9, 0], [T.F1, 1], [T.F2, 2], [T.w5 - 0.1, 0], [T.F3, 1], [T.F4, 2], [T.TAPE, 4], [T.F5, 3], [T.F7, 1]];
  function stateAt(TL, tp) { let i = 0; for (let k = 0; k < TL.length; k++) if (tp >= TL[k][0]) i = k; return i; }
  const tmpA = { p: new THREE.Vector3(), r: new THREE.Euler() };
  function poseKid(Q, i, tt, tp) {
    const TL = KID_TL; const k = stateAt(TL, tp); const [tf, st] = TL[k]; const prev = k > 0 ? TL[k - 1][1] : 0; const dt = tp - tf;
    const ry = 0; // students face +z (towards the camera / the board)
    const jum = (Math.sin(i * 3.7 + k) * 0.35);
    const isFall = (st === 1 || st === 2) && dt < FALL && k > 0 && tf !== T.w5 - 0.1 && tf !== T.TAPE && tf !== T.F5;
    if (!isFall) { placeState(Q, st, Q.x, Q.z, ry, tp, jum); return { st, landed: dt, fallU: 1 }; }
    // falling: from the previous state's pose to this one
    placeState(Q, prev, Q.x, Q.z, ry, tp, Math.sin(i * 3.7 + k - 1) * 0.35); const p0 = Q.group.position.clone(), r0 = Q.group.rotation.clone();
    placeState(Q, st, Q.x, Q.z, ry, tp, jum); const p1 = Q.group.position.clone(), r1 = Q.group.rotation.clone();
    const u = clamp(dt / FALL), uu = u * u, ur = easeInOut(u);
    Q.group.position.set(lerp(p0.x, p1.x, ur), lerp(p0.y, p1.y, uu), lerp(p0.z, p1.z, ur)); Q.group.rotation.set(lerp(r0.x, r1.x, ur), lerp(r0.y, r1.y, ur), lerp(r0.z, r1.z, ur));
    if (u < 0.85) { const w = Math.sin(tp * 22 + i) * 0.4; Q.armL.rotation.set(-2.6 + w, 0, -0.6); Q.armR.rotation.set(-2.6 - w, 0, 0.6); Q.legL.rotation.set(-0.8 + w, 0, -0.2); Q.legR.rotation.set(-0.4 - w, 0, 0.2); }
    return { st, landed: -1, fallU: u, prev }; }
  // desks/chairs/bags: surface 0 floor, 1 ceiling (top-first, legs hanging), taped from TAPE until F7
  const OBJ_TL = [[-9, 0], [T.F1, 1], [T.F2, 0], [T.F3, 1], [T.F4, 0], [T.F7, 1]];
  function placeObj(o, x, z, ry, tp, topH, i, extraY = 0) { const k = stateAt(OBJ_TL, tp); const [tf, st] = OBJ_TL[k]; const prev = k > 0 ? OBJ_TL[k - 1][1] : 0; const dt = tp - tf;
    const yOf = (s) => s === 1 ? CH - topH : 0; const jit = (s, kk) => s === 1 || kk >= 2 ? Math.sin(i * 2.1 + kk) * 0.18 : 0;
    let y = yOf(st), j = jit(st, k); if (dt < FALL && k > 0) { const u = clamp(dt / FALL); y = lerp(yOf(prev), yOf(st), u * u); j = lerp(jit(prev, k - 1), j, u); }
    if (tp >= T.w5 - 0.1 && tp < T.F3) { y = 0; j = 0; } // the class tidied up before 11:00
    if (tp >= T.TAPE && tp < T.F7) { y = 0; j = 0; }
    o.position.set(x, y + extraY, z); o.rotation.set(0, ry + j, 0); return st; }

  const zoomM = (t) => smooth(T.w3 + 0.05, T.w3 + 0.17, t) * (1 - smooth(T.w3 + 0.95, T.w3 + 1.25, t));      // boom zoom on Mittens
  const zoomW = (t) => smooth(T.w7w - 0.15, T.w7w + 1.7, t) * (1 - smooth(T.w8 - 0.3, T.w8 - 0.1, t));       // whisper push-in on you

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
    const out = { tt, env: 0.35, exposure: 0.88, sat: 1.25, contrast: 1.05, voff: 0, bloom: 0.22, bloomThreshold: 0.92, vignette: 0.28, dof: 0 };
    const tp = physT(tt); out.tp = tp; out.mins = minAt(tt); out.flip = flipAt(tt); BUB.length = 0;
    const ext = tt >= T.EXT; out.ext = ext;
    let jump = 0; for (const f of [T.F1, T.F2, T.F3, T.F4, T.F5, T.F7]) jump = Math.max(jump, pulse(tt, f, 0.25)); out.flash = 0.18 * jump;
    // ---------- kids ----------
    const kidInfo = kids.map((Q, i) => { const r = poseKid(Q, i, tt, tp); return r; });
    kids.forEach((Q, i) => { const r = kidInfo[i]; let f = { brows: 'neutral', eyes: 1, mouth: 'flat', look: [0, -0.3] };
      if (tp < T.F1) { f = Q.role === 'you' ? (tt < 3.6 ? { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, -0.4] } : { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0, -0.6] }) : Q.role === 'friend' ? { brows: 'up', eyes: 1, mouth: 'smile', look: [0, -0.7] } : { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0, -0.5] }; if (tt > T.w2 + 0.3) f = { brows: 'up', eyes: 1.3, mouth: 'o', look: [0, 0.8] }; }
      else if (r.fallU < 1) f = { brows: 'up', eyes: 1.45, mouth: 'o', look: [0, 0] };
      else if (r.st === 1) f = Q.role === 'friend' ? { brows: 'neutral', eyes: 0.8, mouth: 'smile', look: [0.4, 0] } : { brows: 'worried', eyes: 1.3, mouth: i % 2 ? 'o' : 'grit', look: [0, 0] };
      else if (r.st === 2) f = { brows: 'worried', eyes: 1.2, mouth: i % 2 ? 'flat' : 'o', look: [0.3, 0] };
      else if (r.st === 3) f = Q.role === 'friend' ? { brows: 'up', eyes: 0.9, mouth: 'smile', look: [0, -0.7] } : { brows: 'worried', eyes: 1.25, mouth: 'grit', look: [0, 0.3] };
      if (r.st === 0 && tt >= T.w5 - 0.1 && tt < T.F3) f = { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0, 0.7] };
      if (Q.role === 'you' && tt > T.w7w - 0.2 && tt < T.F7) f = { brows: 'worried', eyes: 0.75, mouth: 'flat', look: [0, -0.8] };
      setFace(Q, f); life(Q, tt + i * 1.3, r.fallU < 1 ? 0.2 : 0.5); Q.group.updateMatrixWorld(true); });
    // the friend writes in every state; the filmer films
    { FR.armR.rotation.x += 0.0; const wr = Math.sin(tt * 18) * 0.04; if (kidInfo[1].st === 0 || kidInfo[1].st === 3) { FR.armR.rotation.set(-1.0 + wr, 0, 0.25); FR.headPivot.rotation.x = 0.3; }
      FR.group.updateMatrixWorld(true); FR.armR.userData.end.getWorldPosition(tv); friendPen.position.copy(tv); friendPen.rotation.set(0.4, 0, 0.5);
      const ss = kidInfo[1].st; friendTest.visible = ss === 1 || ss === 2; if (friendTest.visible) { friendTest.position.copy(tv).add(v.set(0.05, ss === 1 ? -0.03 : 0.03, 0.05)); friendTest.rotation.set(ss === 1 ? Math.PI / 2 : -Math.PI / 2, 0, 0.3); } friendPen.visible = true; }
    { if (kidInfo[2].st === 0 || kidInfo[2].st === 3) { FI.armL.rotation.set(-1.7, 0.2, -0.3); } FI.group.updateMatrixWorld(true); FI.armL.userData.end.getWorldPosition(tv); phone.position.copy(tv).add(v.set(0, 0.06, 0.02)); phone.rotation.set(0.2, Math.PI, 0); }
    // desks, chairs, bags (desk in front of the student towards +z, chair under him)
    kids.forEach((Q, i) => { placeObj(desks[i], Q.x, Q.z + 0.42, 0, tp, 0.76, i); placeObj(chairs[i], Q.x, Q.z - 0.02, 0, tp, 0.9, i + 7); placeObj(bags[i], Q.x + 0.42, Q.z + 0.05, 0.3, tp, 0.36, i + 3);
      const taped = tt >= T.TAPE && tt < T.F7 + 0.5; desks[i].userData.tape.visible = chairs[i].userData.tape.visible = taped && tt < T.F7;
      lapTape[i].visible = taped && (kidInfo[i].st === 3 || kidInfo[i].st === 4); chestTape[i].visible = lapTape[i].visible; if (lapTape[i].visible) { lapTape[i].position.set(Q.x, SEAT + 0.12, Q.z + 0.1); }
      if (taped && tt >= T.F7 && tt < T.F7 + 0.5) { lapTape[i].visible = true; lapTape[i].position.set(Q.x + 0.1, SEAT + 0.12 + 2.0 * smooth(T.F7, T.F7 + 0.5, tt), Q.z + 0.1); lapTape[i].rotation.set(1.2, 0.4, 0.3); } else lapTape[i].rotation.set(0, 0, 0); });
    // shoes fall off at flip 5 (only the untaped shoes); back on after flip 7? no: they stay on the ceiling
    flyShoes.forEach(({ s, Q, leg, i }, k) => { const on = tt >= T.F5 && tt < T.F7 + 3; s.visible = on; leg.userData.end.material = on ? sockM : leg.userData.end.material === sockM ? s.material : leg.userData.end.material;
      if (!on) return; const d = clamp((tp - T.F5) / 0.55); leg.userData.end.getWorldPosition(tv); const xx = tv.x + (k % 2 ? 0.06 : -0.06), zz = tv.z; s.position.set(xx, lerp(tv.y, CH - 0.05, d * d), zz); s.rotation.set(d * Math.PI, k * 0.7, 0); });
    // ---------- the teacher ----------
    { const k = stateAt([[-9, 0], [T.F1, 1], [T.F2, 0], [T.F3, 1], [T.F4, 0], [T.F7, 1]], tp); const TLt = [[-9, 0], [T.F1, 1], [T.F2, 0], [T.F3, 1], [T.F4, 0], [T.F7, 1]]; const [tf, st] = TLt[k]; const prev = k ? TLt[k - 1][1] : 0; const dt = tp - tf;
      const place = (s) => { if (s === 0) { TE.group.position.set(TX0, 0, TZ0); TE.group.rotation.set(0, -0.45, 0); standLimbs(TE); } else { TE.group.position.set(TX0 - 0.2, CH - 0.17, TZ0 + 0.3); TE.group.rotation.set(Math.PI / 2, 0, -0.4); starLimbs(TE, tp, 0.3); } };
      if (dt < FALL && k > 0) { place(prev); const p0 = TE.group.position.clone(), r0 = TE.group.rotation.clone(); place(st); const u = clamp(dt / FALL); TE.group.position.set(lerp(p0.x, TE.group.position.x, easeInOut(u)), lerp(p0.y, TE.group.position.y, u * u), lerp(p0.z, TE.group.position.z, easeInOut(u))); TE.group.rotation.set(lerp(r0.x, TE.group.rotation.x, easeInOut(u)), TE.group.rotation.y, lerp(r0.z, TE.group.rotation.z, easeInOut(u))); TE.armL.rotation.set(-2.6, 0, -0.5); TE.armR.rotation.set(-2.6, 0, 0.5); }
      else place(st);
      let f = { brows: 'neutral', eyes: 1, mouth: 'smile' };
      if (st === 0 && tp < T.F1) { TE.armR.rotation.set(-1.0, 0, 0.2); if (tt > T.w2 + 0.3) f = { brows: 'up', eyes: 1.3, mouth: 'o', look: [0, 0.8] }; }
      if (st === 1) f = { brows: 'worried', eyes: 1.3, mouth: 'o' };
      const wet = tp >= T.F2 + FALL && tp < T.w5 - 0.1; if (wet) { f = { brows: 'angry', eyes: 0.8, mouth: 'flat', look: [0.5, 0] }; TE.armL.rotation.set(-0.3, 0, -0.5); TE.armR.rotation.set(-0.3, 0, 0.5); }
      if (tt >= T.w6 && tt < T.F5 && st === 0) { const tap = tt > T.TAPE; f = { brows: 'angry', eyes: 0.9, mouth: tap ? 'smile' : 'grit', look: [0, -0.3] }; TE.armL.rotation.set(-1.2, 0, -0.2); TE.armR.rotation.set(-1.2 + 0.2 * Math.sin(tt * 14), 0, 0.2); if (tt < T.TAPE && tt > T.F4 + FALL) { TE.group.position.set(lerp(TX0, 0.6, smooth(T.F4 + 0.8, T.TAPE, tt)), 0, lerp(TZ0, -1.0, smooth(T.F4 + 0.8, T.TAPE, tt))); } }
      if (tt >= T.F5 && st === 0) { f = { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0, 0.4] }; TE.armL.rotation.set(-1.4, 0, -0.3); }
      TE.mats.shirt.color.setHex(wet ? 0x5a4a3a : 0x8a6a4a); setFace(TE, f); life(TE, tt + 5, 0.5); TE.group.updateMatrixWorld(true); }
    // ---------- fish tank, water, fish ----------
    { const ctk = stateAt([[-9, 0], [T.F1, 1], [T.F2, 0]], tp); const dt1 = tp - T.F1, dt2 = tp - T.F2;
      tank.position.set(TKX, 0.85, TKZ); tank.rotation.set(0, 0, 0); tankLid.visible = tt >= T.w5 - 0.1; tankWater.visible = true; ceilPuddle.visible = false; floorPuddle.visible = false; blob.visible = false;
      if (tt < T.w5 - 0.1) {
        if (tp >= T.F1 && tp < T.F2) { const u = clamp(dt1 / 0.9); tank.position.y = lerp(0.85, CH - 0.45, u * u); tank.rotation.z = Math.PI * smooth(0.5, 1, u); // flips over against the ceiling
          tankWater.visible = u < 0.85; ceilPuddle.visible = u > 0.8; ceilPuddle.position.set(TKX - 0.3, CH - 0.012, TKZ + 0.5); ceilPuddle.scale.set(0.3 + 0.9 * smooth(0.8, 1.6, dt1 / FALL), 1, 0.3 + 0.7 * smooth(0.8, 1.6, dt1 / FALL));
          fish.position.set(TKX - 0.25 + 0.05 * Math.sin(tp * 7), lerp(1.05, CH - 0.06, u * u), TKZ + 0.3); fish.rotation.set(Math.PI, tp * 3, 0.4 * Math.sin(tp * 11)); }
        else if (tp >= T.F2) { const u = clamp(dt2 / FALL); tank.position.y = lerp(CH - 0.45, 0.85, u * u); tank.rotation.z = Math.PI * (1 - smooth(0, 0.6, u)); tankWater.visible = false;
          blob.visible = u < 1; blob.position.set(TX0 - 0.05, lerp(CH - 0.2, 1.9, u * u), TZ0 + 0.1); blob.scale.set(1 + u, 1 - 0.3 * u, 1 + u);
          floorPuddle.visible = u >= 0.9; floorPuddle.position.set(TX0, 0.01, TZ0 + 0.1); floorPuddle.scale.set(0.5 + 0.5 * smooth(0.9, 1.6, dt2 / FALL), 1, 0.4 + 0.4 * smooth(0.9, 1.6, dt2 / FALL));
          if (u < 1) { fish.position.set(TX0, lerp(CH - 0.1, 2.0, u * u), TZ0 + 0.1); } else { TE.head.getWorldPosition(tv); fish.position.copy(tv).add(v.set(0, 0.24, 0)); } fish.rotation.set(0, 0.6, 0.3 * Math.sin(tp * 12)); }
        else { fish.position.set(TKX + 0.15 * Math.sin(tt * 1.3), 1.07, TKZ + 0.05 * Math.cos(tt * 1.3)); fish.rotation.set(0, -1.3 * Math.cos(tt * 1.3) + Math.PI / 2, 0); } }
      else { // lid on and taped from 11:00; the tank falls with the gravity but stays shut
        const k = stateAt(OBJ_TL, tp); const [tf, st] = OBJ_TL[k]; const prev = k ? OBJ_TL[k - 1][1] : 0; const dt = tp - tf; const yOf = (s) => s === 1 ? CH - 0.47 : 0.85; let y = yOf(st); if (dt < FALL && k > 0) { const u = clamp(dt / FALL); y = lerp(yOf(prev), y, u * u); } if (tt < T.F3) y = 0.85; if (tt >= T.TAPE && tt < T.F7) y = 0.85; tank.position.y = y;
        fish.position.set(TKX + 0.15 * Math.sin(tt * 1.3), y + 0.22 + (st === 1 && y > 2 ? 0.12 : 0), TKZ); fish.rotation.set(0, Math.PI / 2 - 1.3 * Math.cos(tt * 1.3), 0); } }
    // ---------- Mittens (on your desk; lands on his feet every time) ----------
    let mm = 'neutral'; MC.headPivot.rotation.set(0, 0, 0);
    { const k = stateAt(OBJ_TL, tp); const [tf, st] = OBJ_TL[k]; const prev = k ? OBJ_TL[k - 1][1] : 0; const dt = tp - tf; const deskTop = 0.74;
      const yOf = (s) => s === 1 ? CH : deskTop; let y = yOf(st), rz = st === 1 ? Math.PI : 0;
      if (tt >= T.w5 - 0.1 && tt < T.F3) { y = deskTop; rz = 0; } else if (tt >= T.TAPE && tt < T.F7) { y = deskTop; rz = 0; }
      else if (dt < FALL && k > 0) { const u = clamp(dt / FALL); y = lerp(yOf(prev), yOf(st), u * u); const r0 = prev === 1 ? Math.PI : 0, r1 = st === 1 ? Math.PI : 0; rz = lerp(r0, r1, smooth(0.15, 0.75, u)); }
      mit.position.set(P.x + 0.24, y, P.z + 0.5); mit.rotation.set(0, 0.35, rz); mit.scale.setScalar(1.0);
      if (rz > 1.5 && st === 1) mit.position.y = CH; mit.userData.up = rz;
      mitTape.visible = tt >= T.TAPE && tt < T.F7;
      if (tp < T.F1) mm = tt < 4.2 ? 'sleepy' : 'neutral'; else if (dt < FALL) mm = 'shock';
      else if (tt < T.F2) mm = 'smug'; else if (tt < T.w5) mm = 'unimpressed'; else if (tt < T.F4) mm = 'annoyed'; else if (tt < T.F5) mm = 'annoyed'; else if (tt < T.F7) mm = 'unimpressed'; else mm = tt < T.F7 + 2.4 ? 'shock' : 'smug';
      if (tt >= T.F5 && tt < T.F7) { MC.tail.rotation.x = 0.8; } }
    setCatFace(mit, mm, 0.3); catLife(mit, tt, 1.1); if (tt >= T.F5 && tt < T.F7) MC.tail.rotation.x = 2.6 + 0.1 * Math.sin(tt * 3); mit.updateMatrixWorld(true);
    // ---------- outside: bikes (flip 3) + bus, car, hoop, ball (flip 7) ----------
    const upF = (t0, base, obj, spin = 0.4) => { const d = tp - t0; if (d <= 0) { obj.position.copy(base); return 0; } const h = 0.5 * 9.81 * d * d; obj.position.set(base.x, base.y + h, base.z); obj.rotation.x = spin * d; return h; };
    const bikesGone = tt >= T.F3; bikes.forEach((b, i) => { b.visible = true; if (bikesGone && tp > T.F3 + 6) b.visible = false; else if (bikesGone) { upF(T.F3 + i * 0.03, b.userData.base, b, 0.6 + i * 0.2); b.rotation.y = Math.PI / 2 + (tp - T.F3) * (i % 2 ? 0.5 : -0.4); } else { b.position.copy(b.userData.base); b.rotation.set(0, Math.PI / 2 + (i % 2 ? 0.05 : -0.05), 0); } });
    if (tt >= T.F3) { upF(T.F3, ball.userData.base, ball, 2); if (tp > T.F3 + 6) ball.visible = false; } else { ball.visible = true; ball.position.copy(ball.userData.base); }
    if (tt >= T.F7) { ball.visible = false; }
    for (const [o, d, sp] of [[bus, 0, 0.12], [car, 0.05, 0.3], [hoop, 0.1, 0.25]]) { if (tt >= T.F7) { upF(T.F7 + d, o.userData.base, o, sp); o.rotation.z = (o === bus ? -0.08 : 0.2) * (tp - T.F7) + (o === bus ? 0.1 : 0.25) * Math.sin(tt * 1.3 + (o === car ? 1 : 0)); o.rotation.y = (o === bus ? 0 : o === car ? 0.15 : 0.3) + 0.2 * Math.sin(tt * 1.1); } else { o.position.copy(o.userData.base); o.rotation.x = 0; o.rotation.z = 0; } }
    // ---------- light ----------
    sunL.intensity = 2.6; const look = ext ? new THREE.Vector3(0, 2, -7) : new THREE.Vector3(0, 1.2, 0); const shy = ext ? 16 : 7;
    sunL.position.copy(look).addScaledVector(SUND, shy * 3); sunL.target.position.copy(look); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    // ---------- bubbles ----------
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(TE.head, 'TEST TIME!', 3.0, 5.3, 40, 0.5);
    B2(FI.head, "I'M LIVE!", T.F1 + 1.0, T.w3 - 0.1, 36, -0.55);
    B2(TE.head, 'WHO DID THIS?!', T.F2 + 1.1, T.w5 - 0.2, 40, 0.75);
    B2(FR.head, 'DONE!', T.F5 + 0.9, T.w7w - 0.25, 40, 0.55);
    B2(FI.head, '6 7!', T.F6 - 0.05, T.F7 + 1.2, 52, 0.55);
    B2(TE.head, 'PENCILS DOWN.', T.TAPE + 0.3, T.w7 - 0.1, 36, 0.55);
    // ---------- camera ----------
    const C = camAt(tt); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zm = zoomM(tt), zw = zoomW(tt);
    if (zm > 0) { MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(0.25, -0.35, 1.0)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 36, zm); }
    if (zw > 0) { P.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(-0.12, 0.14, 1.1)); cam.position.lerp(fpos, zw); cam.lookAt(C.look.clone().lerp(tv.clone().add(v.set(0, -0.08, 0)), zw)); cam.fov = lerp(C.fov, 40, zw); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    sky.scale.setScalar(2500); sky.position.copy(cam.position);
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.6).add(v.set(0, 0.3, 0)); faceL.intensity = ext ? 0 : 3.0;
    roomL.forEach(l => l.intensity = ext ? 8 : 2.6);
    out.scene = S; out.camera = cam; out.zoom = Math.max(zm, zw); out.zoomM = zm; out.zoomW = zw; out.interior = !ext;
    out.focus = zm > 0.5 ? mit : ext ? bus : (tt >= T.F2 + 0.6 && tt < T.w5 - 0.1) ? TE.group : (tt >= T.F3 - 0.3 && tt < T.F3 + 1.4) ? bikes[2] : (tt >= T.F3 && tt < T.w6) ? bus : tt < 2.6 ? null : P.group;
    out.shake = 0.06 * jump + 0.04 * pulse(tt, T.F2 + FALL, 0.35);
    return out;
  }
  // ---------------- camera ----------------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const wide = { pos: V3(0.25, 1.5, 4.9), look: V3(0.0, 1.5, -1.0), fov: 58 };
  const close = { pos: V3(0.15, 1.35, 3.2), look: V3(0.0, 1.2, -0.2), fov: 54 };
  const teach = { pos: V3(0.75, 1.6, 0.6), look: V3(1.3, 1.45, -2.55), fov: 54 };
  const win = { pos: V3(1.35, 1.35, -2.4), look: V3(1.2, 4.6, -9.0), fov: 62 };
  const ext0 = { pos: V3(0.5, 0.8, -19.5), look: V3(0.0, 3.8, -4.0), fov: 54 };
  const ext1 = { pos: V3(0.2, 0.7, -22.5), look: V3(0.0, 5.2, -4.5), fov: 56 };
  function camAt(tt) {
    if (tt < T.w2) return mixC(close, wide, smooth(3.2, 5.6, tt));
    if (tt < T.w4) return mixC(wide, { pos: V3(0.25, 1.1, 4.5), look: V3(0.05, 2.25, -0.6), fov: 58 }, smooth(T.F1 + 0.2, T.F1 + 1.6, tt));
    if (tt < T.w5 - 0.1) return mixC({ pos: V3(0.25, 1.5, 4.6), look: V3(0.3, 1.4, -1.2), fov: 56 }, teach, smooth(T.F2 + 0.3, T.F2 + 1.4, tt));
    if (tt < T.w6) return mixC({ pos: V3(1.3, 1.45, -1.4), look: V3(1.2, 2.0, -9.0), fov: 60 }, win, smooth(T.F3 - 0.1, T.F3 + 1.6, tt));
    if (tt < T.w7) return mixC({ pos: V3(0.25, 1.5, 4.7), look: V3(0.1, 1.3, -1.0), fov: 56 }, wide, smooth(T.F4, T.TAPE, tt));
    if (tt < T.w8) return mixC(wide, { pos: V3(0.25, 1.6, 4.6), look: V3(0.0, 1.9, -1.0), fov: 58 }, smooth(T.F5, T.F5 + 1.0, tt));
    if (tt < T.EXT) return mixC({ pos: V3(0.25, 1.45, 4.9), look: V3(0.0, 1.6, -1.2), fov: 58 }, { pos: V3(0.25, 1.2, 4.6), look: V3(0.0, 2.1, -1.5), fov: 60 }, smooth(T.F7, T.EXT, tt));
    const k = smooth(T.EXT, TOT, tt), u = tt - T.EXT; const r = mixC(ext0, ext1, k); r.pos.x += 3.2 * Math.sin(u * 0.9) ; r.pos.y += 2.4 * k + 0.45 * Math.sin(u * 1.8); r.look.y += 0.9 * k + 0.3 * Math.sin(u * 1.2); r.look.x += 1.0 * Math.sin(u * 0.9); return r;
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function drawTopCounter(ctx, n, clock, y0, bump) { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 120); ctx.scale(1 + 0.2 * bump, 1 + 0.2 * bump); ctx.font = `900 150px ${FONT}`; const w1 = ctx.measureText('FLIP ').width; ctx.textAlign = 'left'; const w2 = ctx.measureText(String(n)).width; const x0 = -(w1 + w2) / 2;
    strokeT(ctx, 'FLIP ', x0, 0, '#ffd23f', 16); strokeT(ctx, String(n), x0 + w1, 0, '#ffffff', 16); ctx.restore();
    ctx.font = `900 54px ${FONT}`; strokeT(ctx, clock, 540, y0 + 192, '#ffffff', 10); ctx.restore(); }
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF GRAVITY FLIPPED', size: 88 }, { text: 'EVERY HOUR AT SCHOOL?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.65, y: 0.075 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    const titleOn = t < 2.7;
    if (st.zoom < 0.3 && !(st.rw > 0) && !(t >= 2.6 && t < T.w2 - 0.2)) { const bump = Math.max(...[T.F1, T.F2, T.F3, T.F4, T.F5, T.F6, T.F7].map(k => pulse(tt, k, 0.35))); drawTopCounter(ctx, st.flip, fmtClock(st.mins), titleOn ? 380 : 90, bump); }
    if (t >= 2.6 && t < T.w2 - 0.2) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 64px ${FONT}`; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; strokeT(ctx, fmtClock(st.mins), 540, 190, '#ffffff', 11); ctx.restore(); }
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 520, 1500), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
