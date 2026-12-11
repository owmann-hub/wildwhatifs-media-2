import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeSkyDome, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, stars, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 11 episode: "What if you never needed to sleep again?"  TYPE TIME-LAPSE (plan_december 'no-sleep'; yesterday was RULE CHANGE).
// Own counter: NIGHT n + free hours (8 h a night). ★★ opening: frame 0 = the END STATE (night 365): an Olympic-size pool dug by hand
// behind your house, the dirt mountain taller than your roof, you on a pink lilo, Mittens glaring from the top of the dirt pile, the
// neighbour selling POOL tickets; title on screen + spoken; 1.4 s hold, ◀◀ REWIND to night 1, 11 PM in your bedroom.
// Steps: 3 AM homework done + room spotless (time-lapse) -> Mittens sleeps 15 h a day (awkward stare, boom zoom) -> night 7: 56 free
// hours, 'you could learn piano', you pick a shovel -> night 30: 200 m3, bye shed -> the neighbour sells tickets -> night 60 TWIST: the
// water pipe bursts, the hole fills -> night 200: the dirt pile passes your roof -> night 365: an Olympic pool, dug by hand.
// Cast (new mix): THE SALESMAN (neighbour over the fence, HOLE TOURS €2 -> POOL €20) + THE SLEEPY NEIGHBOUR (new: in his window with
// an eye mask, 'I'M SLEEPMAXXING!' = the trend nod) + a small ticket queue.
const FONT = '"Inter Display", Inter, sans-serif';
const TOT = 34.6; export { TOT };
const HOLD = 1.4, RW = 2.6;
const T = { w1: 2.7, w2: 5.8, w3: 8.7, ST: 10.45, w4: 11.9, w5: 15.35, DIG: 15.5, w6: 16.55, SHED: 18.6, w7: 19.6, w8: 21.1, PIPE: 22.45, w9: 23.35, ROOF: 25.1, w10: 26.35, w11: 29.95, w12: 31.45 };
const RATE = 0.86 * 8; // m3 per night: 8 free hours x 0.86 m3/h
const NK = [[0, 1], [T.w4 - 0.01, 1], [T.w4, 7], [T.DIG + 0.9, 7], [T.SHED, 30], [T.w8, 30], [T.PIPE, 60], [T.w9 - 0.1, 60], [T.ROOF, 200], [T.w10, 200], [T.w10 + 2.0, 365], [TOT, 365]];
function nightAt(t) { for (let i = 1; i < NK.length; i++) if (t <= NK[i][0]) { const [a, la] = NK[i - 1], [b, lb] = NK[i]; if (b - a < 0.02) return lb; return lerp(la, lb, easeInOut((t - a) / (b - a))); } return 365; }
// bedroom clock: minutes after 11 PM
const CK = [[2.6, 0], [T.w2, 25], [T.w2 + 2.4, 240], [T.w4, 300]];
function minAt(t) { if (t <= CK[0][0]) return 0; for (let i = 1; i < CK.length; i++) if (t <= CK[i][0]) { const [a, la] = CK[i - 1], [b, lb] = CK[i]; return lerp(la, lb, (t - a) / (b - a)); } return 300; }
function fmtClock(m) { const tm = 23 * 60 + Math.floor(m); let h = Math.floor(tm / 60) % 24; const mm = tm % 60; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; }

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true, cast = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = shadow && cast; mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  await document.fonts.ready;

  // ---------------- scene, light (night: dark-blue world, warm lamps) ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(56, W / H, 0.05, 3000);
  const sky = makeSkyDome(THREE, 0x0e1c52, 0x4a62b8, [-0.35, 0.42, 0.85]); S.add(sky);
  const st = stars(THREE, 1500, 2000, 4); S.add(st);
  const hemi = new THREE.HemisphereLight(0x9ab4ff, 0x4a3a5a, 1.35); S.add(hemi);
  const moon = new THREE.DirectionalLight(0xc4d4ff, 1.4); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0005; moon.shadow.radius = 3; S.add(moon, moon.target);
  const MOOND = new THREE.Vector3(-0.35, 0.8, -0.5).normalize();
  const flood = new THREE.SpotLight(0xffc880, 380, 140, 1.05, 0.7, 1.3); flood.position.set(3, 7.5, 7.2); flood.target.position.set(0, -1, -18); S.add(flood, flood.target);
  const flood2 = new THREE.PointLight(0xffb870, 80, 60, 1.4); flood2.position.set(14, 5, -10); S.add(flood2);
  const faceL = new THREE.PointLight(0xffe4c8, 3.0, 7, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0x2a3a80, 70, 320);

  // ================= GARDEN =================
  const G = new THREE.Group(); S.add(G);
  const lawnT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4f8f3e'; c.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 2400; i++) { const g = 110 + r() * 70; c.fillStyle = `rgba(${50 + r() * 30},${g},${40 + r() * 20},0.7)`; c.fillRect(r() * w, r() * h, 2, 4); } });
  lawnT.wrapS = lawnT.wrapT = THREE.RepeatWrapping; lawnT.repeat.set(0.25, 0.25);
  const lawnM = new THREE.MeshStandardMaterial({ map: lawnT, roughness: 0.95 });
  const dirtT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7a5434'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 1800; i++) { const k = 70 + r() * 70; c.fillStyle = `rgba(${k + 40},${k},${k * 0.6},0.6)`; c.fillRect(r() * w, r() * h, 3, 3); } for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(150,140,130,0.8)'; c.beginPath(); c.arc(r() * w, r() * h, 2 + r() * 4, 0, 7); c.fill(); } });
  dirtT.wrapS = dirtT.wrapT = THREE.RepeatWrapping; dirtT.repeat.set(3, 3);
  const dirtM = new THREE.MeshStandardMaterial({ map: dirtT, roughness: 0.95 });
  const wallT = dirtT.clone(); wallT.needsUpdate = true; wallT.repeat.set(4, 1);
  const pitWallM = new THREE.MeshStandardMaterial({ map: wallT, color: 0xb08868, roughness: 0.95 });
  // ground with a rectangular hole, rebuilt when the pit grows
  const ground = new THREE.Mesh(new THREE.BufferGeometry(), lawnM); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'lawn'; G.add(ground);
  let lastKey = '';
  function setGround(x0, x1, z0, z1) { const key = [x0, x1, z0, z1].map(a => a.toFixed(3)).join(); if (key === lastKey) return; lastKey = key;
    const s = new THREE.Shape(); s.moveTo(-150, -80); s.lineTo(150, -80); s.lineTo(150, 220); s.lineTo(-150, 220); s.lineTo(-150, -80);
    if (x1 - x0 > 0.05) { const hpath = new THREE.Path(); hpath.moveTo(x0, -z1); hpath.lineTo(x0, -z0); hpath.lineTo(x1, -z0); hpath.lineTo(x1, -z1); hpath.lineTo(x0, -z1); s.holes.push(hpath); }
    const g = new THREE.ShapeGeometry(s); const p = g.attributes.position; const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    ground.geometry.dispose(); ground.geometry = g; }
  const ZP = 1.0, DEP = 2.0; // pit starts at z = 1 (by the patio) and grows towards -z; 2 m deep
  const pitW = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(BX(1, 1, 1), pitWallM); m.receiveShadow = true; G.add(m); return m; });
  const pitF = new THREE.Mesh(BX(1, 0.1, 1), dirtM); pitF.receiveShadow = true; pitF.name = 'pitfloor'; G.add(pitF);
  const waterM = new THREE.MeshLambertMaterial({ color: 0x2a86d0, transparent: true, opacity: 0.9, emissive: 0x15508a, emissiveIntensity: 0.45 });
  const water = new THREE.Mesh(BX(1, 1, 1), waterM); G.add(water);
  const ripT = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; const r = rng(2); for (let i = 0; i < 40; i++) { c.beginPath(); const x = r() * w, y = r() * h; c.arc(x, y, 6 + r() * 20, 0.2, 2.2); c.stroke(); } });
  ripT.wrapS = ripT.wrapT = THREE.RepeatWrapping; const ripM = new THREE.MeshBasicMaterial({ map: ripT, transparent: true, opacity: 0.5, depthWrite: false });
  const ripple = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ripM); ripple.rotation.x = -Math.PI / 2; G.add(ripple);
  // the dirt pile (cone at the ~35 deg angle of repose), beside the house
  const PX = -14, PZ = 16;
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 6), dirtM); pile.castShadow = true; pile.receiveShadow = true; pile.name = 'pile'; G.add(pile);
  // the house (x -2..8, z 8..16, ridge 8.5 m), your lit window upstairs
  const HX = 3, HZ = 12;
  { const B = Builder(); const wallC = M(0xf2d6a8, 0.85), roofC = M(0xb5523a, 0.75), trim = M(0xffffff, 0.5), lit = EM(0xffc870, 1.1), dark = M(0x2a3550, 0.3, 0.2);
    B.add(BX(10, 6, 8), wallC, HX, 3, HZ);
    B.add(BX(10.6, 0.3, 5.3), roofC, HX, 7.25, HZ - 2.05, -0.6); B.add(BX(10.6, 0.3, 5.3), roofC, HX, 7.25, HZ + 2.05, 0.6);
    B.add(BX(10, 2.5, 0.2), wallC, HX, 7.1, HZ - 0.0, 0, 0, 0, [1, 1, 1]);
    for (const [x, y, l] of [[0, 1.6, 1], [6, 1.6, 1], [0.2, 4.4, 1], [3, 4.4, 0], [6, 4.4, 1]]) { B.add(BX(1.4, 1.5, 0.08), l ? lit : dark, x, y, HZ - 4.02); B.add(BX(1.6, 0.12, 0.2), trim, x, y - 0.8, HZ - 4.05); }
    B.add(BX(1.2, 2.3, 0.08), M(0x6a3a2a, 0.6), 3, 1.15, HZ - 4.02); B.add(BX(1.25, 0.6, 0.05), lit, 3, 2.0, HZ - 4.05);
    B.add(BX(0.8, 1.6, 0.8), M(0xb06a4a, 0.8), HX + 3, 8.6, HZ + 1);
    // patio
    B.add(BX(10, 0.12, 3.6), M(0xc8b8a0, 0.8), HX, 0.06, HZ - 5.8);
    B.build(G); }
  // string lights over the patio
  { const B = Builder(); const bulb = EM(0xffd890, 2.2); for (let i = 0; i <= 14; i++) { const x = -2 + i * 10 / 14; const y = 3.6 - 0.5 * Math.sin(i / 14 * Math.PI); B.add(SP(0.08, 10, 8), bulb, x, y, HZ - 6.8); } B.build(G, false); }
  // garden fence (right side, along x = 15) + back fence far away, a few trees
  { const B = Builder(); const wd = M(0x9a6a40, 0.85);
    for (let z = -70; z <= 8; z += 0.32) B.add(BX(0.12, 1.5, 0.26), wd, 15, 0.75, z); B.add(BX(0.08, 0.1, 78), wd, 14.92, 1.2, -31); B.add(BX(0.08, 0.1, 78), wd, 14.92, 0.4, -31);
    for (let z = -70; z <= 8; z += 0.32) B.add(BX(0.12, 1.5, 0.26), wd, -34, 0.75, z);
    const lf = [M(0x3f7a3a, 0.85), M(0x2f6a32, 0.85)], bark = M(0x5a3a26, 0.85);
    for (const [x, z, s] of [[30, -42, 1.3], [-26, -36, 1.5], [24, -30, 1.4], [-30, -8, 1.2], [30, -12, 1.6], [-8, -66, 1.4], [24, -72, 1.6]]) { B.add(CY(0.15 * s, 0.2 * s, 3 * s, 8), bark, x, 1.5 * s, z); B.add(SP(1.6 * s, 16, 12), lf[0], x, 3.6 * s, z); B.add(SP(1.1 * s, 14, 10), lf[1], x + 0.7 * s, 3.0 * s, z + 0.4); }
    B.build(G); }
  // neighbour's house (right, over the fence), sleepy neighbour in the lit window
  const NX = 24, NZ = 4;
  { const B = Builder(); B.add(BX(8, 6, 9), M(0xdfe3c8, 0.85), NX, 3, NZ); B.add(BX(8.6, 0.3, 5.8), M(0x9a4a36, 0.75), NX - 2.2, 7.2, NZ, 0, 0, 0.6); B.add(BX(8.6, 0.3, 5.8), M(0x9a4a36, 0.75), NX + 2.2, 7.2, NZ, 0, 0, -0.6);
    B.add(BX(0.08, 1.6, 1.8), EM(0xffd890, 0.9), NX - 4.02, 4.3, NZ - 1.5); B.add(BX(0.08, 1.4, 1.2), M(0x2a3550, 0.3), NX - 4.02, 1.6, NZ + 2); B.add(BX(0.1, 0.12, 2.0), M(0xffffff, 0.5), NX - 4.06, 3.45, NZ - 1.5); B.build(G); }
  const SN = makePerson(THREE, { shirt: 0x6a8ad8, pants: 0x6a8ad8, hair: 0x3a2a1a, skin: 0xe8b898, seed: 41, hairStyle: 'short' }); SN.group.position.set(NX - 3.6, 2.4, NZ - 1.5); SN.group.rotation.y = -Math.PI / 2; SN.armL.rotation.set(0, 0, -0.2); SN.armR.rotation.set(-2.6, 0, 0.3); G.add(SN.group);
  { const mask = new THREE.Mesh(RB(0.34, 0.09, 0.06, 0.03), M(0xff7ab8, 0.6)); mask.position.set(0, 0.29, 0.12); SN.headPivot.add(mask); }
  // houses further away (street behind the neighbour)
  { const B = Builder(); const R = rng(17); const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0].map(c => M(c, 0.85)); const lit = EM(0xffc070, 0.9), dark = M(0x2a3550, 0.3);
    for (let i = 0; i < 9; i++) { const x = -60 + i * 15 + R() * 4, z = -88 - R() * 6, w = 9 + R() * 3, h = 6 + R() * 4; B.add(BX(w, h, 7), walls[i % 5], x, h / 2, z); B.add(BX(w + 0.4, 0.4, 7.4), M(0xa85a40, 0.75), x, h + 0.2, z); for (let k = 0; k < 3; k++) B.add(BX(1.1, 1.2, 0.08), R() < 0.4 ? lit : dark, x - w / 3 + k * w / 3, h * 0.6, z + 3.55); }
    B.build(G); }
  // the garden shed (tips into the hole at night 30)
  const shed = new THREE.Group(); { const B = Builder(); B.add(BX(2.6, 2.0, 2.0), M(0x5a8a5a, 0.8), 0, 1.0, 0); B.add(BX(2.9, 0.12, 1.3), M(0x7a4a3a, 0.8), 0, 2.25, -0.55, 0.55); B.add(BX(2.9, 0.12, 1.3), M(0x7a4a3a, 0.8), 0, 2.25, 0.55, -0.55); B.add(BX(0.9, 1.6, 0.06), M(0x3a6a3a, 0.8), 0.3, 0.8, -1.02); B.add(SP(0.05), M(0xd0c060, 0.4, 0.6), 0.65, 0.85, -1.06); B.build(shed); }
  const SHX = -2.5, SHZ = -14.2; shed.position.set(SHX, 0, SHZ); G.add(shed);
  // patio table + a tiny keyboard (the piano you could learn)
  { const B = Builder(); B.add(CY(0.6, 0.6, 0.06, 20), M(0xf0f0f0, 0.5), -0.5, 0.75, 6.4); B.add(CY(0.05, 0.05, 0.75, 8), M(0x888888, 0.4, 0.6), -0.5, 0.37, 6.4); B.add(BX(0.9, 0.06, 0.28), M(0x1a1a1a, 0.4), -0.5, 0.81, 6.4, 0, 0.3); B.add(BX(0.82, 0.02, 0.14), M(0xffffff, 0.4), -0.5, 0.845, 6.4, 0, 0.3); B.build(G); }
  // water pipe across the garden at z = -18, 1 m down; broken stub + fountain
  const PIPEZ = -18.0;
  const stub = new THREE.Mesh(CY(0.09, 0.09, 1.0, 12), M(0x9aa0a8, 0.35, 0.6)); stub.rotation.z = Math.PI / 2; G.add(stub);
  const NDROP = 220; const drops = new THREE.InstancedMesh(SP(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fd6ff, emissive: 0x3a90e0, emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.75 }), NDROP); drops.frustumCulled = false; G.add(drops);
  const dropR = rng(33); const DROP = Array.from({ length: NDROP }, () => ({ ph: dropR(), vy: 6.5 + dropR() * 3.5, vx: 1.2 + dropR() * 2.6, vz: (dropR() - 0.5) * 1.6 }));
  const column = new THREE.Mesh(CY(0.12, 0.3, 1, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, emissive: 0x6ac0ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.7, roughness: 0.1 })); G.add(column);
  // dirt clods flying from the shovel to the pile
  const clods = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(SP(0.16 + 0.05 * (i % 3), 10, 8), dirtM); m.castShadow = true; G.add(m); return m; });
  // the lilo
  const lilo = new THREE.Group(); { const pk = M(0xff6aa8, 0.35); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(CY(0.22, 0.22, 0.8, 16), pk); t.rotation.x = Math.PI / 2; t.position.set(-0.75 + i * 0.5, 0, 0); lilo.add(t); } const pil = new THREE.Mesh(CY(0.16, 0.16, 0.8, 14), M(0xffffff, 0.4)); pil.rotation.x = Math.PI / 2; pil.position.set(1.15, 0.08, 0); lilo.add(pil); lilo.traverse(o => { if (o.isMesh) o.castShadow = true; }); } G.add(lilo);
  // the salesman + his sign + the queue (over the right fence)
  const SA = makePerson(THREE, { shirt: 0xffd23f, pants: 0x2a3a5a, hair: 0x1a1a1a, skin: 0xc89070, seed: 63, hairStyle: 'short' }); SA.group.position.set(16.0, 0.0, -6.5); SA.group.rotation.y = -Math.PI / 2; G.add(SA.group);
  const signT = (a, b) => canvasTex(512, 300, (c, w, h) => { c.fillStyle = '#fff6dc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8463a'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#d8463a'; c.font = `900 92px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a, w / 2, 105); c.fillStyle = '#1a1a1a'; c.font = `900 110px ${FONT}`; c.fillText(b, w / 2, 215); });
  const signA = new THREE.MeshStandardMaterial({ map: signT('HOLE TOURS', '€2'), roughness: 0.6, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 }), signB = new THREE.MeshStandardMaterial({ map: signT('POOL', '€20'), roughness: 0.6 });
  const sign = new THREE.Group(); { const p = new THREE.Mesh(BX(1.9, 1.1, 0.05), signA); p.position.y = 2.4; const pole = new THREE.Mesh(CY(0.04, 0.04, 2.0, 8), M(0x6a4a2a, 0.8)); pole.position.y = 1.0; sign.add(p, pole); sign.userData.p = p; sign.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  sign.position.set(15.7, 0, -4.9); sign.rotation.y = -Math.PI / 2 + 0.55; G.add(sign);
  const queue = [[0xd84a8a, 0x2a1a10, 'long', 0xf1c6a5], [0x4aa05a, 0xd8b060, 'short', 0xb07a50], [0x8a5ad8, 0x6a3a1a, 'long', 0xf4cdb0]].map(([sh, hr, hs, sk], i) => { const Q = makePerson(THREE, { shirt: sh, hair: hr, hairStyle: hs, skin: sk, seed: 70 + i * 9 }); Q.group.position.set(16.8 + i * 0.15, 0, -8.4 - i * 1.0); Q.group.rotation.y = -Math.PI / 2 - 0.2; G.add(Q.group); return Q; });

  // you (garden) + shovel; Mittens (garden)
  const PG = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); G.add(PG.group);
  const shovel = new THREE.Group(); { const h = new THREE.Mesh(CY(0.025, 0.025, 1.3, 8), M(0x9a6a3a, 0.7)); h.position.y = -0.65; const bl = new THREE.Mesh(RB(0.26, 0.32, 0.03, 0.04), M(0xa8b0b8, 0.3, 0.7)); bl.position.y = -1.42; const gr = new THREE.Mesh(BX(0.16, 0.04, 0.04), M(0x1a1a1a, 0.5)); shovel.add(h, bl, gr); shovel.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  G.add(shovel);
  const mitG = makeCat(THREE, 0xf0a040); mitG.rotation.order = 'YXZ'; G.add(mitG); const MCG = mitG.userData.cat;

  // ================= BEDROOM (night 1), built at x = 300 =================
  const BRX = 300; const R = new THREE.Group(); R.position.set(BRX, 0, 0); S.add(R);
  const RH = 2.7;
  { const B = Builder(); const fl = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b8875a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,55,30,0.5)'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } }), roughness: 0.6 });
    B.add(BX(5.2, 0.1, 7), fl, 0, -0.05, 0.9); B.add(BX(5.2, 0.1, 7), M(0xf4efe6, 0.9), 0, RH + 0.05, 0.9);
    const wl = M(0x9ab8e8, 0.85), wl2 = M(0xb8a8e0, 0.85);
    B.add(BX(0.1, RH, 7), wl, -2.55, RH / 2, 0.9); B.add(BX(0.1, RH, 7), wl, 2.55, RH / 2, 0.9);
    // back wall with a window (x -0.9..0.9, y 1.0..2.2)
    B.add(BX(5.2, 1.0, 0.1), wl2, 0, 0.5, -2.55); B.add(BX(5.2, RH - 2.2, 0.1), wl2, 0, (RH + 2.2) / 2, -2.55); B.add(BX(1.7, 1.2, 0.1), wl2, -1.75, 1.6, -2.55); B.add(BX(1.7, 1.2, 0.1), wl2, 1.75, 1.6, -2.55);
    B.add(BX(1.9, 0.08, 0.2), M(0xffffff, 0.5), 0, 0.98, -2.5); B.add(BX(0.05, 1.2, 0.12), M(0xffffff, 0.5), 0, 1.6, -2.52);
    // bed (left), desk (centre), shelf (right wall)
    B.add(RB(1.3, 0.4, 2.1, 0.08), M(0x6a4a8a, 0.8), -1.75, 0.3, -1.3); B.add(RB(1.25, 0.15, 2.0, 0.07), M(0xf4f0ff, 0.9), -1.75, 0.55, -1.3); B.add(RB(1.25, 0.12, 1.3, 0.06), M(0x5a8ad8, 0.85), -1.75, 0.66, -0.95); B.add(RB(0.6, 0.15, 0.4, 0.07), M(0xffffff, 0.9), -1.75, 0.7, -2.0); B.add(BX(1.3, 0.9, 0.1), M(0x5a3a6a, 0.7), -1.75, 0.65, -2.4);
    B.add(RB(1.4, 0.05, 0.7, 0.02), M(0xe0b878, 0.55), 0.2, 0.75, 0.2); for (const a of [-0.6, 0.6]) for (const b of [-0.3, 0.3]) B.add(CY(0.025, 0.025, 0.75, 8), M(0x3a3a4a, 0.4, 0.4), 0.2 + a, 0.375, 0.2 + b);
    B.add(RB(0.45, 0.05, 0.42, 0.02), M(0xd8463a, 0.5), 0.2, 0.45, -0.45); B.add(RB(0.45, 0.45, 0.05, 0.02), M(0xd8463a, 0.5), 0.2, 0.72, -0.68);
    for (const y of [0.9, 1.4, 1.9]) B.add(BX(0.32, 0.04, 1.4), M(0xe8d8b8, 0.6), 2.33, y, -1.4);
    B.add(CY(0.1, 0.13, 0.04, 14), M(0x2a2a30, 0.4), 0.75, 0.79, 0.05); B.add(CY(0.015, 0.015, 0.4, 6), M(0x2a2a30, 0.4), 0.75, 0.98, 0.05); B.add(CY(0.06, 0.13, 0.14, 14), EM(0xffd890, 1.4), 0.68, 1.18, 0.1, 0, 0, 0.5);
    B.build(R); }
  { const n = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(340, 240, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1c52'); g.addColorStop(1, '#4a62b8'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(5); c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) c.fillRect(r() * w, r() * h * 0.6, 2, 2); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(250, 60, 26, 0, 7); c.fill(); c.fillStyle = '#1a2450'; for (let i = 0; i < 7; i++) { const x = i * 52, hh = 50 + r() * 50; c.fillRect(x, h - hh, 48, hh); c.fillStyle = '#ffd070'; c.fillRect(x + 10, h - hh + 14, 8, 10); c.fillStyle = '#1a2450'; } }) })); n.position.set(0, 1.6, -2.62); R.add(n); }
  const lamp = new THREE.PointLight(0xffc880, 4, 7, 1.3); lamp.position.set(BRX + 0.6, 1.3, 0.5); S.add(lamp);
  const roomFill = new THREE.PointLight(0xc8d0ff, 5, 9, 1.2); roomFill.position.set(BRX, 2.3, 2.2); S.add(roomFill);
  // homework stacks (TODO -> DONE) + mess that tidies itself
  const paperM = M(0xffffff, 0.8); const todo = new THREE.Group(), done = new THREE.Group(); R.add(todo, done);
  for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(BX(0.24, 0.035, 0.32), paperM); p.position.set(0, i * 0.04, 0); p.rotation.y = (i % 3 - 1) * 0.12; p.castShadow = true; todo.add(p); const d = p.clone(); done.add(d); }
  todo.position.set(-0.3, 0.79, 0.25); done.position.set(0.25, 0.79, 0.35);
  const doneTag = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), new THREE.MeshBasicMaterial({ map: canvasTex(256, 100, (c, w, h) => { c.fillStyle = '#3aa05a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `900 64px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DONE', w / 2, h / 2 + 3); }) })); R.add(doneTag);
  const mess = []; { const r = rng(21); const cols = [0xd8463a, 0x2f7de1, 0xf0c020, 0x3aa05a, 0x8a5ad8, 0xe8702a, 0x2fa0d8, 0xd84a8a];
    for (let i = 0; i < 8; i++) { const book = i % 2 === 0; const m = new THREE.Mesh(book ? BX(0.22, 0.05, 0.3) : RB(0.34, 0.06, 0.26, 0.03), M(cols[i], 0.7)); m.castShadow = true; R.add(m);
      mess.push({ m, a: new THREE.Vector3(-1.6 + r() * 3.4, 0.03, 0.4 + r() * 1.6), ra: r() * 3, b: new THREE.Vector3(2.33, 0.95 + Math.floor(i / 3) * 0.5, -1.95 + (i % 3) * 0.32 + 0.1), d: i * 0.18 }); } }
  const PB = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); R.add(PB.group);
  const pen = new THREE.Mesh(CY(0.007, 0.007, 0.15, 6), M(0xf0c020, 0.5)); S.add(pen);
  const mitB = makeCat(THREE, 0xf0a040); mitB.rotation.order = 'YXZ'; R.add(mitB); const MCB = mitB.userData.cat;
  mitB.position.set(-1.75, 0.72, -1.05); mitB.rotation.set(0, 0.5, 0);

  // ---------------- poses ----------------
  function sitPose(Q) { Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.9, 0, -0.12); Q.armR.rotation.set(-0.9, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function stand(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function digPose(Q, t, k = 1) { const s = Math.sin(t * 7); const w = (s * 0.5 + 0.5); Q.armL.rotation.set(-0.6 - 0.9 * w * k, 0, 0.35); Q.armR.rotation.set(-0.4 - 1.0 * w * k, 0, -0.25); Q.torso.rotation.x = 0.25 * (1 - w) * k; Q.legL.rotation.set(-0.35, 0, 0); Q.legR.rotation.set(0.25, 0, 0); return w; }

  const zoomM = (t) => smooth(T.ST - 0.05, T.ST + 0.08, t) * (1 - smooth(T.w4 - 0.35, T.w4 - 0.05, t));

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const mc = makeCatCam(THREE, 0xf0a040, 0xbcd0ff);
  const BUB = [];
  let pileTop = new THREE.Vector3();
  function updateS(tt) {
    const out = { tt, env: 0.35, exposure: 1.0, sat: 1.3, contrast: 1.05, voff: 0, bloom: 0.25, bloomThreshold: 0.93, vignette: 0.3, dof: 0 };
    BUB.length = 0;
    const bed = tt < T.w4; out.bed = bed; G.visible = !bed; R.visible = bed; lamp.visible = roomFill.visible = bed; flood.visible = flood2.visible = !bed;
    const n = nightAt(tt); out.night = Math.round(n); out.mins = minAt(tt); out.hours = bed ? out.mins / 60 : 8 * Math.round(n);
    // ---------- bedroom ----------
    if (bed) {
      const tl = smooth(T.w2, T.w2 + 2.4, tt); // time-lapse 11:25 -> 3 AM
      PB.group.position.set(0.2, 0.45 - 0.805 + 0.0, -0.45); PB.group.rotation.set(0, 0, 0); sitPose(PB);
      const fast = tt > T.w2 && tt < T.w2 + 2.4; const wr = Math.sin(tt * (fast ? 60 : 14)) * (fast ? 0.12 : 0.04);
      PB.armR.rotation.set(-1.15 + wr, 0, 0.25); PB.armL.rotation.set(-1.05, 0, -0.1); PB.headPivot.rotation.x = 0.25;
      let f = { brows: 'neutral', eyes: 1.25, mouth: 'smile', look: [0, -0.6] };
      if (tt < T.w2) f = { brows: 'up', eyes: 1.3, mouth: 'smile', look: [0.2, 0.2] };
      if (tt > T.w2 + 2.4) { PB.armR.rotation.set(-2.7, 0, 0.2); PB.armL.rotation.set(-2.7, 0, -0.2); PB.headPivot.rotation.x = -0.05; f = { brows: 'up', eyes: 1.3, mouth: 'smile', look: [0, 0] }; }
      if (tt > T.w3 + 0.2) { PB.armR.rotation.set(-0.7, 0, 0.1); PB.armL.rotation.set(-0.7, 0, -0.1); PB.headPivot.rotation.set(0, 0.7, 0); f = { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [-0.8, 0] }; }
      if (tt < T.w1 + 0.1) { f = { brows: 'up', eyes: 1.3, mouth: 'smile', look: [0, 0] }; }
      setFace(PB, f); life(PB, tt, 0.5); PB.group.updateMatrixWorld(true);
      PB.armR.userData.end.getWorldPosition(tv); pen.visible = tt < T.w2 + 2.4; pen.position.copy(tv); pen.rotation.set(0.4, 0, 0.5);
      // homework: TODO pile shrinks, DONE pile grows
      const k = Math.round(9 * tl); todo.children.forEach((p, i) => p.visible = i < 9 - k); done.children.forEach((p, i) => p.visible = i < k);
      doneTag.visible = tl > 0.98; doneTag.position.set(0.25, 0.79 + 9 * 0.04 + 0.08, 0.35); doneTag.lookAt(tv.set(BRX + 0.25, 1.3, 4)); doneTag.position.x += 0; doneTag.rotation.set(-0.3, 0, 0);
      mess.forEach(({ m, a, ra, b, d }) => { const u = smooth(T.w2 + 0.4 + d * 0.8, T.w2 + 0.9 + d * 0.8, tt); m.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + Math.sin(u * Math.PI) * 0.8, lerp(a.z, b.z, u)); m.rotation.set(0, lerp(ra, Math.PI / 2, u), 0); });
      // Mittens asleep on the bed; opens his eyes and stares at the camera at ST
      let mm = 'sleepy'; MCB.headPivot.rotation.set(0, 0, 0);
      if (tt > T.w3 + 0.1) mm = 'unimpressed';
      if (tt > T.ST - 0.1) { mm = 'unimpressed'; MCB.headPivot.rotation.set(0.05, -0.35 * smooth(T.ST - 0.1, T.ST + 0.2, tt), 0); }
      if (tt < T.w3) { MCB.headPivot.rotation.set(0.35, 0, 0.3); }
      setCatFace(mitB, mm, 0.35); catLife(mitB, tt, tt > T.ST ? 0.15 : 0.8); mitB.updateMatrixWorld(true);
      if (tt > T.w2 + 0.2 && tt < T.w2 + 2.3) BUB.push([PB.head, 'EASY.', T.w2 + 0.2, T.w2 + 2.3, 40, 0.5]);
      if (tt > T.w1 + 1.0 && tt < T.w2 - 0.1) BUB.push([PB.head, 'NOT TIRED!', T.w1 + 1.0, T.w2 - 0.1, 40, 0.5]);
    }
    // ---------- garden ----------
    const V = RATE * n * smooth(T.DIG, T.DIG + 0.9, tt) * (bed ? 0 : 1); const A = V / DEP; const L = Math.sqrt(2 * A), Wp = L / 2;
    const x0 = -Wp / 2, x1 = Wp / 2, z1 = ZP, z0 = ZP - L; out.V = V; out.L = L;
    setGround(x0, x1, z0, z1);
    const vis = L > 0.05; pitW.forEach(m => m.visible = vis); pitF.visible = vis;
    if (vis) { pitW[0].scale.set(Wp, DEP, 0.1); pitW[0].position.set(0, -DEP / 2, z0 - 0.05); pitW[1].scale.set(Wp, DEP, 0.1); pitW[1].position.set(0, -DEP / 2, z1 + 0.05);
      pitW[2].scale.set(0.1, DEP, L); pitW[2].position.set(x0 - 0.05, -DEP / 2, (z0 + z1) / 2); pitW[3].scale.set(0.1, DEP, L); pitW[3].position.set(x1 + 0.05, -DEP / 2, (z0 + z1) / 2);
      pitF.scale.set(Wp + 0.2, 1, L + 0.2); pitF.position.set(0, -DEP - 0.05, (z0 + z1) / 2); wallT.repeat.set(Math.max(1, L / 3), 1); }
    const burst = tt >= T.PIPE; const wl = burst ? 0.25 * smooth(T.PIPE, T.PIPE + 0.8, tt) + 1.6 * clamp((n - 60) / 305) : 0; out.wl = wl;
    water.visible = ripple.visible = burst && wl > 0.01 && vis; if (water.visible) { water.scale.set(Wp, wl, L); water.position.set(0, -DEP + wl / 2, (z0 + z1) / 2); ripple.scale.set(Wp, L, 1); ripple.position.set(0, -DEP + wl + 0.01, (z0 + z1) / 2); ripT.offset.set(tt * 0.09, tt * 0.15); }
    // pile
    const Vb = 1.25 * V; const pr = Math.cbrt(3 * Vb / (0.7 * Math.PI)), ph = 0.7 * pr; pile.visible = pr > 0.2; pile.scale.set(Math.max(0.01, pr), Math.max(0.01, ph), Math.max(0.01, pr)); pile.position.set(PX, ph / 2 - 0.05, PZ); pileTop.set(PX, ph, PZ); out.pileH = ph;
    // shed tips into the hole at SHED
    { const u = smooth(T.SHED - 0.4, T.SHED + 0.5, tt); shed.visible = !bed && tt < T.SHED + 1.2; shed.position.set(SHX, -1.4 * u * u, SHZ + 1.2 * u); shed.rotation.set(-1.0 * u, 0, 0.25 * u); }
    // you
    const digging = !bed && tt >= T.DIG && tt < T.w10;
    if (!bed) {
      if (tt < T.DIG) { stand(PG); PG.group.position.set(0.6, 0, -0.6); PG.group.rotation.set(0, Math.PI - 0.3, 0); PG.armR.rotation.set(-0.3, 0, 0.1);
        let f = { brows: 'up', eyes: 1.25, mouth: 'smile', look: [0, 0] }; if (tt > T.w4 + 1.8) { PG.headPivot.rotation.y = 0.5; f = { brows: 'neutral', eyes: 1.1, mouth: 'flat', look: [0.6, 0] }; } if (tt > T.w5) { PG.headPivot.rotation.y = -0.5; f = { brows: 'up', eyes: 1.35, mouth: 'smile', look: [-0.6, 0] }; PG.armR.rotation.set(-1.2 * smooth(T.w5, T.DIG, tt), 0, 0.2); }
        setFace(PG, f); }
      else if (tt < T.w10) { // digging at the far end of the pit, on its floor
        const w = digPose(PG, tt, 1); PG.group.position.set(Math.sin(tt * 0.7) * Math.min(1.5, Wp * 0.25), -DEP + (wl > 0.9 ? 0 : 0), z0 + 1.1); PG.group.rotation.set(0, Math.PI - 0.25, 0);
        if (tt < T.DIG + 0.9) PG.group.position.set(0.3, -DEP * smooth(T.DIG, T.DIG + 0.9, tt), lerp(-0.6, z0 + 1.1, smooth(T.DIG, T.DIG + 0.9, tt)));
        let f = { brows: 'angry', eyes: 1.0, mouth: 'grit', look: [0, -0.3] }; if (tt > T.w7 && tt < T.w8) f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [1, 0] }; if (burst && tt < T.PIPE + 1.0) f = { brows: 'up', eyes: 1.45, mouth: 'o', look: [-1, 0.3] }; if (tt > T.w9) f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, 0] };
        setFace(PG, f); }
      else { // floating on the lilo, shovel raised
        stand(PG); const y = -DEP + wl + 0.2; const bob = 0.05 * Math.sin(tt * 2.1); lilo.position.set(0.5, y + bob, -27); lilo.rotation.set(0, 0.5 + 0.5 * Math.sin(tt * 0.8), 0.05 * Math.sin(tt * 1.7));
        PG.group.position.set(1.0 - 0.25, y + bob + 0.27, -16); PG.group.rotation.set(-1.25, 0.5 + 0.1 * Math.sin(tt * 0.4) - Math.PI / 2, 0, 'XYZ');
        PG.group.rotation.set(0, 0, 0); PG.group.rotation.order = 'YXZ'; PG.group.rotation.y = 0.5 + Math.PI / 2 + 0.5 * Math.sin(tt * 0.8) + Math.PI; PG.group.rotation.x = -1.2; PG.group.position.set(0.5, y + bob + 0.32, -27);
        PG.armR.rotation.set(-2.9, 0, 0.3 + 0.15 * Math.sin(tt * 3)); PG.armL.rotation.set(-0.4, 0, -0.6); PG.legL.rotation.set(0, 0, -0.15); PG.legR.rotation.set(0, 0, 0.15); PG.headPivot.rotation.set(0.9, 0, 0);
        setFace(PG, { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, 0.3] }); }
      lilo.visible = tt >= T.w10 || (burst && wl > 0.8);
      if (tt < T.w10 && lilo.visible) { lilo.position.set(-Wp * 0.25, -DEP + wl + 0.2, (z0 + z1) / 2); lilo.rotation.set(0, 0.3 + 0.2 * Math.sin(tt * 0.5), 0); }
      life(PG, tt, 0.5); PG.group.updateMatrixWorld(true);
      // shovel in the right hand (or stuck in the lawn)
      shovel.visible = true;
      if (tt < T.DIG - 0.05 && tt < T.w5 + 0.1) { shovel.position.set(1.5, 1.45, -0.9); shovel.rotation.set(0.12, 0, -0.12); }
      else { PG.armR.userData.end.getWorldPosition(tv); shovel.position.copy(tv); PG.group.getWorldQuaternion(q); shovel.quaternion.copy(q); shovel.rotateX(digging ? -0.9 - 0.6 * Math.sin(tt * 7) * 0.5 : Math.PI); shovel.translateY(0.25); }
      // clods
      clods.forEach((c, i) => { c.visible = digging && tt > T.DIG + 0.5 && tt < T.w9 + 2.5; if (!c.visible) return; const p = (tt * 0.9 + i / clods.length) % 1; PG.group.getWorldPosition(tv); tv.y += 1.0; tv2.copy(pileTop).add(v.set(0, 0.3, 0)); c.position.lerpVectors(tv, tv2, p); c.position.y += Math.sin(p * Math.PI) * (6 + pileTop.y * 0.6); });
      // fountain at the broken pipe in the left wall
      const fo = burst && vis; stub.visible = fo; drops.visible = fo; column.visible = fo;
      if (fo) { const sx = x0 + 0.3; stub.position.set(sx, -1.0, PIPEZ); const big = tt < T.w10 ? 1 : 0.75; let k = 0;
        for (const d of DROP) { const a = ((tt - T.PIPE) * 0.9 + d.ph * 1.6) % 1.6; const vx = d.vx * big, vy = d.vy * big; let px = sx + 0.4 + vx * a, py = -1.0 + vy * a - 4.9 * a * a, pz = PIPEZ + d.vz * a; if (py < -DEP + wl) py = -50; m4.compose(v.set(px, py, pz), q.identity(), sc.setScalar(tt - T.PIPE < 0.15 ? 0.01 : 1)); drops.setMatrixAt(k++, m4); }
        drops.instanceMatrix.needsUpdate = true; const ch = 4.2 * big * smooth(T.PIPE, T.PIPE + 0.3, tt); column.scale.set(1, Math.max(0.01, ch), 1); column.position.set(sx + 0.7, -1.0 + ch / 2, PIPEZ); column.rotation.z = -0.35; }
      // Mittens: on the patio, then on top of the dirt pile
      let mm = 'unimpressed'; MCG.headPivot.rotation.set(0, 0, 0);
      if (tt < T.w6) { mitG.position.set(-1.0, 0.12, 4.9); mitG.rotation.set(0, Math.PI + 0.3, 0); mm = tt < T.w5 ? 'sleepy' : 'unimpressed'; if (tt > T.DIG) mm = 'annoyed'; }
      else { mitG.position.copy(pileTop).add(v.set(0, -0.06, 0)); mitG.rotation.set(0, Math.PI + 0.6, 0); mm = tt < T.SHED - 0.2 ? 'annoyed' : tt < T.SHED + 0.9 ? 'shock' : tt < T.PIPE ? 'smug' : tt < T.PIPE + 1.2 ? 'scared' : tt < T.ROOF ? 'annoyed' : tt < T.w11 ? 'smug' : 'annoyed';
        if (tt > T.w10) { MCG.headPivot.rotation.set(0.1, -0.4, 0); } }
      mitG.scale.setScalar(tt > T.w6 ? 2.6 : 1.0); out.mood = mm;
      setCatFace(mitG, mm, 0.3); catLife(mitG, tt, 1.0); mitG.updateMatrixWorld(true);
      // neighbours
      { const k = tt > T.w6 && tt < T.SHED; let f = k ? { brows: 'angry', eyes: 0.6, mouth: 'open', open: 1.2, look: [0, 0] } : { brows: 'worried', eyes: 0.35, mouth: 'flat' }; if (tt > T.PIPE) f = { brows: 'up', eyes: 1.2, mouth: 'o' }; SN.armR.rotation.set(k ? -2.8 + 0.2 * Math.sin(tt * 9) : -0.3, 0, 0.3); setFace(SN, f); life(SN, tt + 3, 0.6); }
      const sell = tt >= T.w7 - 0.3; SA.group.visible = sign.visible = sell; queue.forEach((Q, i) => { Q.group.visible = sell; stand(Q); setFace(Q, { brows: 'up', eyes: 1.15, mouth: i === 1 ? 'o' : 'smile', look: [0, 0.2] }); life(Q, tt + i, 0.6); Q.headPivot.rotation.y += 0.4; });
      if (sell) { stand(SA); SA.armR.rotation.set(-2.7 + 0.25 * Math.sin(tt * 6), 0, 0.2); setFace(SA, { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, 0] }); life(SA, tt + 7, 0.6); sign.userData.p.material = tt > T.ROOF ? signB : signA; }
    }
    // ---------- light ----------
    const look = bed ? new THREE.Vector3(BRX, 1, 0) : new THREE.Vector3(0, 0, -12); const shy = bed ? 5 : 38;
    moon.position.copy(look).addScaledVector(MOOND, shy * 3); moon.target.position.copy(look); { const c = moon.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    moon.intensity = bed ? 0.3 : 1.4; hemi.intensity = bed ? 0.9 : 1.35;
    // ---------- bubbles ----------
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    if (!bed) {
      B2(PG.head, 'PIANO?', T.w4 + 1.9, T.w5 - 0.05, 40, 0.5);
      B2(SN.head, "I'M SLEEPMAXXING!", T.w6 + 0.2, T.SHED - 0.2, 34, 0.55);
      B2(SA.head, 'TICKETS!', T.w7 + 0.1, T.w8 - 0.1, 40, 0.6);
      B2(PG.head, 'OOPS.', T.PIPE + 0.3, T.w9 - 0.1, 40, 0.5);
    }
    // ---------- camera ----------
    const C = camAt(tt, out); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zm = zoomM(tt);
    if (zm > 0) { MCB.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(0.55, 0.1, 0.75)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 34, zm); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    sky.scale.setScalar(2500); sky.position.copy(cam.position); st.position.copy(cam.position);
    const hero = bed ? PB : PG; hero.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.75).add(v.set(0, 0.3, 0)); faceL.intensity = bed ? 1.1 : (tt < T.w6 ? 4.0 : 0); faceL.distance = 7;
    if (!bed && tt > T.w10 + 0.3) { mc.update(tt, tt < T.w11 ? 'smug' : 'unimpressed'); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.78, y: 0.36, r: 0.15, show: smooth(T.w10 + 0.3, T.w10 + 0.6, tt) }; }
    out.scene = S; out.camera = cam; out.zoom = zm; out.interior = bed;
    out.focus = zm > 0.5 ? mitB : bed ? (tt > T.w3 ? mitB : PB.group) : tt < T.w6 ? PG.group : tt < T.w7 - 0.2 ? shed : tt < T.w8 ? SA.group : tt < T.w9 ? (tt < T.PIPE ? PG.group : stub) : tt < T.w10 ? pile : water;
    out.shake = 0.06 * pulse(tt, T.SHED, 0.4) + 0.05 * pulse(tt, T.PIPE, 0.4);
    return out;
  }
  // ---------------- camera ----------------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const bWide = { pos: V3(BRX + 0.3, 1.55, 3.6), look: V3(BRX + 0.0, 0.95, -0.6), fov: 56 };
  const bClose = { pos: V3(BRX + 0.25, 1.45, 2.5), look: V3(BRX + 0.15, 1.0, -0.3), fov: 54 };
  const bCat = { pos: V3(BRX - 0.6, 1.4, 1.3), look: V3(BRX - 1.6, 0.8, -1.2), fov: 54 };
  function camAt(tt, o) {
    if (tt < T.w2) return mixC(bClose, bWide, smooth(T.w1, T.w2, tt));
    if (tt < T.w3) return mixC(bWide, { pos: V3(BRX + 0.4, 1.7, 3.3), look: V3(BRX + 0.5, 0.95, -0.9), fov: 58 }, smooth(T.w2, T.w3, tt));
    if (tt < T.w4) return mixC({ pos: V3(BRX + 0.2, 1.6, 3.0), look: V3(BRX - 0.6, 0.95, -0.9), fov: 56 }, bCat, smooth(T.w3, T.w3 + 1.4, tt));
    if (tt < T.DIG) return mixC({ pos: V3(1.2, 2.0, -6.5), look: V3(0.4, 1.4, 1.0), fov: 54 }, { pos: V3(2.4, 2.4, -6.0), look: V3(0.8, 1.2, 0.0), fov: 54 }, smooth(T.w4, T.DIG, tt));
    if (tt < T.w7 - 0.15) { const u = smooth(T.DIG, T.SHED - 0.6, tt); return mixC({ pos: V3(3.5, 3.6, -9.5), look: V3(0.0, -0.8, -1.5), fov: 56 }, { pos: V3(9.0, 9.0, -26.0), look: V3(-1.5, -0.8, -9.0), fov: 56 }, u); }
    if (tt < T.w8) return mixC({ pos: V3(6.0, 3.2, -16.0), look: V3(16.0, 1.8, -6.5), fov: 56 }, { pos: V3(7.5, 3.0, -15.0), look: V3(16.0, 1.7, -7.0), fov: 52 }, smooth(T.w7 - 0.15, T.w8, tt));
    if (tt < T.w9) { const sx = -(o.L / 4); return mixC({ pos: V3(sx + 7.0, 4.6, PIPEZ + 10.5), look: V3(sx + 2.6, -1.4, PIPEZ - 0.5), fov: 56 }, { pos: V3(sx + 8.0, 5.2, PIPEZ + 11.5), look: V3(sx + 2.8, 0.2, PIPEZ), fov: 58 }, smooth(T.PIPE, T.w9, tt)); }
    if (tt < T.w10) return mixC({ pos: V3(14, 5, -34), look: V3(-5, 4.0, 6), fov: 56 }, { pos: V3(16, 6, -40), look: V3(-6, 5.0, 8), fov: 56 }, smooth(T.w9, T.w10, tt));
    const k = smooth(T.w10, TOT, tt), u = tt - T.w10; const r = mixC({ pos: V3(8, 10.5, -47), look: V3(-5.5, 2.5, -4), fov: 56 }, { pos: V3(10, 11.5, -46), look: V3(-6, 3.0, -4), fov: 56 }, k); r.pos.x += 4.5 * Math.sin(u * 0.85); r.pos.y += 1.4 * Math.sin(u * 1.3); r.look.x += 1.2 * Math.sin(u * 0.7); return r;
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function drawTopCounter(ctx, n, sub, y0, bump) { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 120); ctx.scale(1 + 0.15 * bump, 1 + 0.15 * bump); ctx.font = `900 140px ${FONT}`; const w1 = ctx.measureText('NIGHT ').width; ctx.textAlign = 'left'; const w2 = ctx.measureText(String(n)).width; const x0 = -(w1 + w2) / 2;
    strokeT(ctx, 'NIGHT ', x0, 0, '#ffd23f', 16); strokeT(ctx, String(n), x0 + w1, 0, '#ffffff', 16); ctx.restore();
    ctx.font = `900 56px ${FONT}`; strokeT(ctx, sub, 540, y0 + 192, '#ffffff', 10); ctx.restore(); }
  let lastN = 1, bumpT = -9;
  function hud(ctx, t, s) { const W = 1080, tt = s.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF YOU NEVER NEEDED', size: 86 }, { text: 'TO SLEEP AGAIN?', size: 100, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.65, y: 0.075 });
    if (s.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', s.rw);
    const titleOn = t < 2.7;
    if (s.zoom < 0.3 && !(s.rw > 0)) { const bump = Math.max(pulse(tt, T.w4, 0.35), pulse(tt, T.SHED, 0.35), pulse(tt, T.PIPE, 0.35), pulse(tt, T.ROOF, 0.35), pulse(tt, T.w10 + 2.0, 0.35));
      const sub = s.bed ? `${fmtClock(s.mins)}  ·  +${Math.floor(s.hours)} H` : `+${s.hours.toLocaleString('en-US')} FREE HOURS`;
      drawTopCounter(ctx, s.night, sub, titleOn ? 380 : 90, bump); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    const camO = s.camera;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 520, 1350), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
