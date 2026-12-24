import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, makeCrowd, RoundedBoxGeometry } from './lib.js';
// Dec 24 episode: "What if you were invisible for one day?"  TYPE RULE CHANGE, counter = the CLOCK of your invisible day.
// Rule: your body (and the clothes you wear) is invisible; anything you hold, eat or that lands on you is not.
// Places: your bathroom (7 AM toothbrush) -> your kitchen (7:30 cereal) -> the bus stop (9 AM someone sits on you) -> the street in the rain (noon, outline)
// -> the cafe terrace (2 PM floating umbrella 'IT'S AI!', 5 PM the news van) -> the town square at dusk (8 PM the whole town looking for you).
// Frame 0 = the 8 PM end state, then REWIND to 6:58 AM at the sink.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.75, l2: 6.85, l3: 10.0, l4: 13.6, l5: 18.0, l6: 21.8, l7: 25.4, l8: 28.5, ST: 31.2, l9: 33.0 };
const TOT = 35.6; export { TOT, T };
const HOLD = 1.5, RW = 2.7, VAN = 4.2, STE = 32.9;
const sB = 9.9, sC = 13.4, sD = 17.8, sE = 21.6, sF = 28.3, SIT = 16.0, JUMP = 16.45;
// clock in minutes after midnight
const CK = [[RW, 418], [VAN, 420], [T.l2, 420], [T.l3, 450], [T.l4, 540], [T.l5, 720], [T.l6, 840], [T.l7, 1020], [T.l8, 1200], [TOT + 0.01, 1222]];
function clock(t) { if (t < RW) return 1221; for (let i = 0; i < CK.length - 1; i++) { const [k0, m0] = CK[i], [k1, m1] = CK[i + 1]; if (t < k1) { if (i === 0) return lerp(m0, m1, clamp((t - k0) / (k1 - k0))); const prev = CK[i - 1][1]; const roll = easeOut(clamp((t - k0) / 0.55)); return lerp(prev + 4, m0, roll) + (i === CK.length - 2 ? (m1 - m0) : Math.min(6, (m1 - m0) * 0.04)) * clamp((t - k0) / (k1 - k0)); } } return 1222; }
export { clock };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), s3 = new THREE.Vector3();
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mc = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return mc.get(k); };
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const S = new THREE.Scene();
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = S) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const signM = (txt, bg, fg = '#fff', w = 512, h = 128, fs = 80) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 4); }), side: THREE.DoubleSide });
  await document.fonts.ready;

  // ---------- light + sky ----------
  const sky = makeSkyDome(THREE, 0x4f9ae8, 0xffe0c0, [0.55, 0.32, 0.75]); sky.scale.setScalar(4000); S.add(sky); const skyU = sky.material.uniforms;
  S.fog = new THREE.Fog(0xffe8d4, 90, 700);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 8000);
  const hemi = new THREE.HemisphereLight(0xf4f6ff, 0xb8a890, 1.1); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd6a8, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; S.add(sun, sun.target);
  const sc = sun.shadow.camera; const shadowBox = (r, far) => { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = far; sc.updateProjectionMatrix(); };
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3); S.add(faceL);
  const roomL = new THREE.PointLight(0xfff0d8, 0, 14, 1.2); S.add(roomL);
  const lampL = [0, 1].map(() => { const l = new THREE.PointLight(0xffb060, 0, 30, 1.4); S.add(l); return l; });
  const white = M(0xfffaf0, 0.65), dk = M(0x22242a, 0.7), glass = M(0x9fd0ee, 0.12, 0.25), wood = M(0x9a6a40, 0.8), metal = M(0xc8ccd4, 0.3, 0.6);

  // ---------- ground + street (street along x at z = 13) ----------
  const grass = mesh(new THREE.PlaneGeometry(4000, 4000), M(0x86b25e, 0.95), 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false; grass.name = 'ground';
  const roadM = M(0x5d606a, 0.92), walkM = M(0xd2c6b4, 0.95);
  { const r = mesh(new THREE.PlaneGeometry(4000, 7), roadM, 0, 0.0, 13); r.rotation.x = -Math.PI / 2; r.castShadow = false; r.name = 'road';
    const w1 = mesh(new THREE.PlaneGeometry(4000, 4.0), walkM, 0, 0.01, 7.5); w1.rotation.x = -Math.PI / 2; w1.castShadow = false; const w2 = mesh(new THREE.PlaneGeometry(4000, 2.2), walkM, 0, 0.01, 17.6); w2.rotation.x = -Math.PI / 2; w2.castShadow = false; }
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.2), new THREE.MeshBasicMaterial({ color: 0xf0e0a0 }), 40); for (let i = 0; i < 40; i++) { m4.compose(v.set(-120 + i * 6, 0.012, 13), q.setFromEuler(eu.set(-Math.PI / 2, 0, 0)), s3.set(1, 1, 1)); dash.setMatrixAt(i, m4); } S.add(dash);
  const WALL = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee, 0xe9c39a, 0xb9dc9a], TRIM = [0x2f6f8f, 0xb5483a, 0x3a5a9a, 0x2f7a5a, 0x6a4a8a];
  function gable(w, h, d, m, parent, y) { const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return mesh(g, m, 0, y, 0, parent); }
  function roof(w, d, h, y0, m, parent) { const L = Math.hypot(d / 2 + 0.4, h + 0.25), a = Math.atan2(h + 0.25, d / 2 + 0.4); for (const s of [-1, 1]) { const r = mesh(BX(w + 0.8, 0.22, L), m, 0, y0 + (h + 0.25) / 2 - 0.12, s * (d / 2 + 0.4) / 2, parent); r.rotation.x = s * a; } }
  function townHouse(x, z, ry, k, floors = 2) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); const wm = M(WALL[k % WALL.length], 0.85), tc = M(TRIM[k % TRIM.length], 0.6); const hh = floors * 2.6;
    mesh(BX(8, hh, 8), wm, 0, hh / 2, 0, g); gable(8, 2.8, 8, wm, g, hh); roof(8, 8, 2.8, hh, M([0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][k % 4], 0.8), g);
    for (let f = 0; f < floors; f++) for (const dx of [-2.2, 2.2]) { const y = 1.5 + f * 2.5; mesh(BX(1.5, 1.6, 0.1), white, dx, y, 4.02, g); mesh(BX(1.2, 1.3, 0.1), glass, dx, y, 4.06, g); for (const s of [-1, 1]) mesh(BX(0.4, 1.5, 0.08), tc, dx + s * 0.98, y, 4.05, g); if (f > 0 && (k + f) % 2) mesh(BX(2.0, 0.12, 0.7), white, dx, y - 0.85, 4.35, g); }
    mesh(BX(1.2, 2.2, 0.12), tc, 0, 1.1, 4.04, g); return g; }
  [-44, -33, -22, -11, 0, 11, 33, 44].forEach((x, i) => townHouse(x, 0, 0, i * 3 + 1, 2 + (i % 2)));
  [-44, -33, -22, -11, 0, 11, 22, 33, 44].forEach((x, i) => townHouse(x, 26, Math.PI, i * 5 + 2, 2 + ((i + 1) % 2)));
  // street trees + lamps
  const treeM = M(0x4f9a4a, 0.85), trunkM = M(0x7a5a3a, 0.9);
  for (const x of [-38, -27, -16, -5.5, 5.5, 16.5, 28, 38]) { mesh(CY(0.12, 0.16, 2.4, 8), trunkM, x, 1.2, 9.9); mesh(SP(1.3, 12, 10), treeM, x, 3.2, 9.9).scale.set(1, 1.15, 1); }
  for (const x of [-30, -10, 8, 26]) { mesh(CY(0.06, 0.08, 4.2, 8), dk, x, 2.1, 9.7); mesh(SP(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc070, emissiveIntensity: 0.6 }), x, 4.3, 9.7); }
  // ---------- bus stop (x = -4, sidewalk z ~ 8) ----------
  const BSX = -4.2, BSZ = 7.6;
  { const g = new THREE.Group(); g.position.set(BSX, 0, BSZ); S.add(g); const fr = M(0x2a4a7a, 0.5, 0.3);
    for (const sx of [-1.5, 1.5]) for (const sz of [-0.55]) mesh(BX(0.08, 2.5, 0.08), fr, sx, 1.25, sz, g);
    const back = mesh(BX(3.1, 1.9, 0.04), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.1, transparent: true, opacity: 0.35 }), 0, 1.25, -0.6, g); back.castShadow = false;
    mesh(BX(3.4, 0.1, 1.5), fr, 0, 2.5, -0.05, g); mesh(BX(2.4, 0.08, 0.45), wood, 0, 0.45, -0.3, g); for (const sx of [-1, 1]) mesh(BX(0.06, 0.45, 0.4), fr, sx * 1.1, 0.22, -0.3, g);
    mesh(CY(0.04, 0.04, 2.8, 8), fr, 2.0, 1.4, 0.4, g); const sg = mesh(new THREE.CircleGeometry(0.32, 24), signM('BUS 7', '#2a6fd6', '#fff', 256, 256, 70), 2.0, 2.65, 0.43, g); sg.castShadow = false;
    const ad = mesh(new THREE.PlaneGeometry(1.2, 1.6), signM('SUMMER SALE', '#ff5a7a', '#fff', 256, 340, 34), -1.0, 1.35, -0.57, g); ad.castShadow = false; }
  // ---------- cafe terrace (x = 22, front at z = 4) ----------
  const CX = 22; const tvTex = canvasTex(512, 300, (c, w, h) => { c.fillStyle = '#c8102e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.fillText('BREAKING', w / 2, 70); c.fillStyle = '#111'; c.fillRect(0, 100, w, 200); c.fillStyle = '#ffd23f'; c.font = `900 44px ${FONT}`; c.fillText('FLOATING UMBRELLA', w / 2, 270);
    c.fillStyle = '#e23a3a'; c.beginPath(); c.moveTo(w / 2 - 90, 200); c.quadraticCurveTo(w / 2, 110, w / 2 + 90, 200); c.closePath(); c.fill(); c.fillStyle = '#ddd'; c.fillRect(w / 2 - 3, 198, 6, 34); });
  const tvM = new THREE.MeshBasicMaterial({ map: tvTex });
  { const g = new THREE.Group(); g.position.set(CX, 0, 0); S.add(g); const wm = M(0xf6efe0, 0.85); mesh(BX(10, 5.6, 8), wm, 0, 2.8, 0, g); gable(10, 2.8, 8, wm, g, 5.6); roof(10, 8, 2.8, 5.6, M(0x7a4a5a, 0.8), g);
    mesh(BX(7.5, 2.4, 0.1), glass, 0, 1.5, 4.03, g); mesh(BX(7.9, 0.15, 0.2), M(0x2f7a5a, 0.6), 0, 2.78, 4.05, g);
    const aw = mesh(BX(9, 0.08, 2.4), M(0x2f9a6a, 0.7), 0, 3.0, 5.1, g); aw.rotation.x = 0.22; for (let i = 0; i < 9; i++) mesh(BX(0.5, 0.09, 2.42), M(0xfffaf0, 0.7), -4 + i, 3.01, 5.1, g).rotation.x = 0.22;
    const nm = mesh(new THREE.PlaneGeometry(4.2, 0.8), signM('CAFÉ NUBE', '#2f7a5a', '#fff', 512, 100, 70), 0, 3.9, 4.06, g); nm.castShadow = false;
    const tvs = mesh(new THREE.PlaneGeometry(1.7, 1.0), tvM, 2.3, 1.75, 4.1, g); tvs.castShadow = false; mesh(BX(1.85, 1.15, 0.06), dk, 2.3, 1.75, 4.06, g);
    for (const [x, z] of [[-3, 6.0], [-0.6, 6.4]]) { mesh(CY(0.45, 0.45, 0.04, 20), white, x, 0.75, z, g); mesh(CY(0.04, 0.04, 0.75, 8), dk, x, 0.37, z, g); for (const s of [-1, 1]) mesh(RB(0.4, 0.45, 0.4, 0.05), M(0x2f7a5a, 0.6), x + s * 0.65, 0.22, z, g); } }
  // news van
  const van = new THREE.Group(); { const vm = M(0xf4f4f8, 0.4, 0.2); mesh(RB(4.6, 2.0, 2.0, 0.2), vm, 0, 1.3, 0, van); mesh(RB(1.2, 1.4, 1.9, 0.2), vm, 2.6, 1.0, 0, van); mesh(BX(0.05, 0.7, 1.6), glass, 3.22, 1.4, 0, van);
    for (const x of [-1.4, 2.4]) for (const z of [-1, 1]) { const w = mesh(CY(0.38, 0.38, 0.3, 16), dk, x, 0.38, z, van); w.rotation.x = Math.PI / 2; }
    const lg = mesh(new THREE.PlaneGeometry(3.2, 0.9), signM('TV 9 NEWS', '#c8102e', '#fff', 512, 140, 92), 0, 1.5, 1.02, van); lg.castShadow = false;
    mesh(CY(0.05, 0.05, 0.8, 8), metal, -1, 2.7, 0, van); const dish = mesh(SP(0.6, 16, 8, 0, 6.3, 0, 1.2), metal, -1, 3.1, 0, van); dish.rotation.x = -1.1; dish.material = new THREE.MeshStandardMaterial({ color: 0xe8eaf0, roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide }); }
  van.position.set(CX + 4.8, 0, 12.0); S.add(van);
  const mic = new THREE.Group(); mesh(CY(0.02, 0.02, 0.22, 8), dk, 0, 0, 0, mic); mesh(SP(0.045, 10, 8), dk, 0, 0.13, 0, mic); mesh(BX(0.07, 0.05, 0.07), M(0xc8102e, 0.5), 0, 0.06, 0, mic); S.add(mic);
  const tvcam = new THREE.Group(); mesh(RB(0.25, 0.28, 0.55, 0.04), dk, 0, 0, 0, tvcam); mesh(CY(0.08, 0.1, 0.25, 12), dk, 0, 0, 0.35, tvcam).rotation.x = Math.PI / 2; const camLight = mesh(BX(0.1, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0, 0.17, 0.1, tvcam); S.add(tvcam);

  // ---------- town square at dusk (centre 0, 0, -200) ----------
  const QZ = -200; { const pv = mesh(new THREE.CircleGeometry(40, 48), M(0xc9b79a, 0.9), 0, 0.02, QZ); pv.rotation.x = -Math.PI / 2; pv.castShadow = false; pv.name = 'ground';
    const ring = mesh(new THREE.RingGeometry(6, 6.6, 48), M(0xa89478, 0.9), 0, 0.03, QZ); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
    const BQ = []; { const r = rng(55); for (let i = 0; i < 26; i++) { const a = -Math.PI * 0.95 + i / 26 * Math.PI * 1.9 + Math.PI / 2; const R = 30 + r() * 4; BQ.push({ x: Math.cos(a) * R, z: QZ + Math.sin(a) * R, ry: -a - Math.PI / 2, h: 9 + r() * 8, c: WALL[Math.floor(r() * WALL.length)] }); } }
    const qb = new THREE.InstancedMesh(BX(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.85 }), BQ.length); const qw = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd890 }), BQ.length * 12);
    const col = new THREE.Color(); let wi = 0; BQ.forEach((b, i) => { q.setFromEuler(eu.set(0, b.ry, 0)); m4.compose(v.set(b.x, 0, b.z), q, s3.set(7.5, b.h, 7)); qb.setMatrixAt(i, m4); qb.setColorAt(i, col.set(b.c));
      for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) { if ((i + f + k) % 3 === 0) continue; const lx = -2.4 + k * 2.4, ly = 2 + f * 2.4; const off = v.set(lx, ly, 3.52).applyQuaternion(q); m4.compose(tv.set(b.x + off.x, off.y, b.z + off.z), q, s3.set(1.0, 1.2, 1)); qw.setMatrixAt(wi++, m4); } });
    qw.count = wi; qb.castShadow = true; qb.receiveShadow = true; S.add(qb, qw);
    // big screen building behind the hero
    const bg = new THREE.Group(); bg.position.set(0, 0, QZ - 30); S.add(bg); mesh(BX(16, 22, 8), M(0x5a5a7a, 0.7), 0, 11, 0, bg); const scr = mesh(new THREE.PlaneGeometry(12, 7), tvM, 0, 14, 4.05, bg); scr.castShadow = false; mesh(BX(12.6, 7.6, 0.2), dk, 0, 14, 3.95, bg);
    // fountain + lamps
    mesh(CY(2.2, 2.4, 0.6, 28), M(0xd8ccb8, 0.8), -9, 0.3, QZ - 6); mesh(CY(1.9, 1.9, 0.05, 28), M(0x5aa8d8, 0.1, 0.2), -9, 0.58, QZ - 6); mesh(CY(0.25, 0.35, 1.6, 12), M(0xd8ccb8, 0.8), -9, 1.1, QZ - 6);
    for (const [x, z] of [[-6, -4], [6, -5], [-5, 6], [7, 5], [0, -9]]) { mesh(CY(0.07, 0.09, 4, 8), dk, x, 2, QZ + z); mesh(SP(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffb050, emissiveIntensity: 1.4 }), x, 4.1, QZ + z); } }
  // crowd with phone lights, all searching around you
  const crowd = makeCrowd(THREE, 80, { seed: 12, target: (R, i) => { const a = 1.9 + R() * 4.6, r = 3.2 + R() * 16; return [Math.cos(a) * r, QZ + Math.sin(a) * r]; }, source: (R, i, tg) => [tg[0] * 1.6, QZ + (tg[1] - QZ) * 1.6], arrive: (R) => R() * 2, alwaysVisible: true }); S.add(crowd);
  // torch beams
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beams = []; { const r = rng(8); for (let i = 0; i < 9; i++) { const b = mesh(new THREE.ConeGeometry(0.9, 6, 16, 1, true).translate(0, -3, 0), beamM, 0, 0, 0); b.castShadow = b.receiveShadow = false; const a = r() * 6.28, rr = 5 + r() * 9; b.userData = { x: Math.cos(a) * rr, z: QZ + Math.sin(a) * rr, ph: r() * 6.28 }; beams.push(b); } }
  const drone = new THREE.Group(); mesh(RB(0.6, 0.18, 0.6, 0.06), dk, 0, 0, 0, drone); for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) mesh(CY(0.2, 0.2, 0.02, 12), M(0x888888, 0.5), x, 0.1, z, drone); S.add(drone);
  const dBeam = mesh(new THREE.ConeGeometry(2.6, 12, 20, 1, true).translate(0, -6, 0), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, 0, 0); dBeam.castShadow = dBeam.receiveShadow = false;
  const spot = mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }), 0, 0.05, 0); spot.rotation.x = -Math.PI / 2; spot.castShadow = spot.receiveShadow = false;

  // ---------- interior: bathroom + kitchen (offset X0 = 300) ----------
  const X0 = 300; const IN = new THREE.Group(); IN.position.set(X0, 0, 0); S.add(IN);
  const tileT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9fe0d0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8fff8'; c.lineWidth = 6; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(4, 3); const tileM = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.35 });
  const kWallM = M(0x4a9ab8, 0.85), floorK = M(0xc89a6a, 0.75);
  { const fb = mesh(new THREE.PlaneGeometry(4.0, 5), M(0xeef4f6, 0.4), -2.5, 0.01, 0, IN); fb.rotation.x = -Math.PI / 2; fb.castShadow = false; fb.name = 'floor';
    const fk = mesh(new THREE.PlaneGeometry(5.0, 5), floorK, 2.0, 0.01, 0, IN); fk.rotation.x = -Math.PI / 2; fk.castShadow = false; fk.name = 'floor';
    const ce = mesh(BX(9.2, 0.2, 5.2), M(0xfaf6ee, 0.9), 0, 2.8, 0, IN); ce.name = 'ceiling';
    const bw = mesh(BX(4.1, 2.8, 0.2), tileM, -2.5, 1.4, -2.6, IN); bw.name = 'wall'; const lw = mesh(BX(0.2, 2.8, 5.2), tileM, -4.6, 1.4, 0, IN); lw.name = 'wall'; const fw = mesh(BX(4.1, 2.8, 0.2), tileM, -2.5, 1.4, 2.6, IN); fw.name = 'wall';
    const pw = mesh(BX(0.2, 2.8, 5.2), kWallM, -0.5, 1.4, 0, IN); pw.name = 'wall'; const kb = mesh(BX(5.1, 2.8, 0.2), kWallM, 2.0, 1.4, -2.6, IN); kb.name = 'wall'; const kr = mesh(BX(0.2, 2.8, 5.2), kWallM, 4.6, 1.4, 0, IN); kr.name = 'wall'; const kf = mesh(BX(5.1, 2.8, 0.2), kWallM, 2.0, 1.4, 2.6, IN); kf.name = 'wall'; }
  // bathroom: sink cabinet, mirror, towel, shelf with cups, toilet
  const SKX = -2.5; mesh(RB(1.2, 0.85, 0.55, 0.04), M(0xffffff, 0.5), SKX, 0.42, -2.2, IN); mesh(CY(0.28, 0.22, 0.1, 20), M(0xf4f8fa, 0.2), SKX, 0.88, -2.2, IN); mesh(CY(0.02, 0.02, 0.2, 8), metal, SKX, 1.0, -2.42, IN);
  const mirror = mesh(RB(0.9, 1.0, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: 0xd8ecf8, roughness: 0.05, metalness: 0.7 }), SKX, 1.65, -2.48, IN); mesh(RB(1.0, 1.1, 0.03, 0.02), M(0xf2a65a, 0.6), SKX, 1.65, -2.5, IN);
  const cupB = mesh(CY(0.05, 0.04, 0.11, 12), M(0xff7a9a, 0.5), SKX + 0.45, 0.93, -2.35, IN);
  mesh(BX(0.6, 0.06, 0.3), wood, -3.9, 1.6, -2.1, IN).rotation.y = 0.0; mesh(BX(0.5, 0.8, 0.06), M(0xffd23f, 0.85), -4.48, 1.4, -0.9, IN).rotation.y = Math.PI / 2;
  mesh(RB(0.45, 0.42, 0.6, 0.12), M(0xffffff, 0.4), -4.1, 0.21, 0.6, IN); mesh(RB(0.45, 0.6, 0.18, 0.06), M(0xffffff, 0.4), -4.35, 0.6, 0.6, IN);
  mesh(CY(0.3, 0.26, 0.5, 18), M(0xd8b878, 0.9), SKX + 0.8, 0.25, -0.75, IN); const duck = mesh(SP(0.07, 12, 10), M(0xffd23f, 0.5), SKX - 0.45, 0.93, -2.3, IN);
  // kitchen: table, chairs, counter, fridge, window
  const TBX = 2.0, TBZ = -0.55; mesh(RB(1.4, 0.06, 0.9, 0.02), M(0xffffff, 0.6), TBX, 0.75, TBZ, IN); for (const [x, z] of [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]]) mesh(CY(0.03, 0.03, 0.75, 8), wood, TBX + x, 0.37, TBZ + z, IN);
  const chair = mesh(RB(0.45, 0.06, 0.45, 0.02), wood, TBX, 0.46, TBZ - 0.75, IN); mesh(RB(0.45, 0.6, 0.06, 0.02), wood, TBX, 0.8, TBZ - 0.98, IN);
  mesh(RB(2.2, 0.9, 0.6, 0.03), M(0x3a7bd5, 0.6), 3.3, 0.45, -2.2, IN); mesh(BX(2.2, 0.05, 0.62), M(0xeeeeee, 0.4), 3.3, 0.92, -2.2, IN); mesh(RB(0.8, 1.9, 0.7, 0.06), M(0xf0f0f4, 0.4, 0.1), 0.2, 0.95, -2.15, IN);
  { const wn = mesh(BX(1.2, 1.0, 0.05), new THREE.MeshBasicMaterial({ color: 0xbfe8ff }), 3.5, 1.65, -2.49, IN); wn.castShadow = false; mesh(BX(1.3, 0.08, 0.1), white, 3.5, 1.15, -2.46, IN); mesh(BX(1.3, 0.08, 0.1), white, 3.5, 2.15, -2.46, IN); mesh(BX(0.06, 1.0, 0.1), white, 3.5, 1.65, -2.46, IN); const pst = mesh(new THREE.PlaneGeometry(0.6, 0.8), signM('CEREAL', '#ffd23f', '#c8102e', 256, 340, 54), 1.45, 1.6, -2.48, IN); pst.castShadow = false; }
  const bowl = new THREE.Group(); { const bm = new THREE.MeshStandardMaterial({ color: 0xff8a4a, roughness: 0.5, side: THREE.DoubleSide }); mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.1, 24, 1, true), bm, 0, 0.05, 0, bowl); mesh(CY(0.09, 0.09, 0.01, 20), bm, 0, 0.0, 0, bowl); } mesh(CY(0.135, 0.135, 0.01, 20), M(0xfffaf0, 0.4), 0, 0.08, 0, bowl); bowl.position.set(X0 + TBX, 0.78, TBZ - 0.2); S.add(bowl);
  const cerealM = M(0xf2b040, 0.6); const NCER = 60; const cereal = new THREE.InstancedMesh(new THREE.TorusGeometry(0.028, 0.013, 6, 10), cerealM, NCER); cereal.frustumCulled = false; S.add(cereal);
  const spoon = new THREE.Group(); mesh(BX(0.015, 0.008, 0.16), metal, 0, 0, -0.08, spoon); mesh(SP(0.025, 10, 6).scale(1, 0.4, 1.3), metal, 0, 0, 0.02, spoon); S.add(spoon);
  const brush = new THREE.Group(); mesh(BX(0.02, 0.02, 0.18), M(0x2bb3b1, 0.5), 0, 0, -0.06, brush); mesh(BX(0.022, 0.03, 0.04), M(0xffffff, 0.6), 0, 0.02, 0.03, brush); S.add(brush);
  const foam = new THREE.InstancedMesh(SP(0.02, 8, 6), M(0xffffff, 0.4), 14); foam.frustumCulled = false; S.add(foam);
  // sparkles when you vanish
  const spk = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.03, 0), new THREE.MeshBasicMaterial({ color: 0xfff6c0 }), 60); spk.frustumCulled = false; S.add(spk); const SPK = []; { const r = rng(4); for (let i = 0; i < 60; i++) SPK.push([r() - 0.5, r(), r() - 0.5, r()]); }
  // umbrella
  const umb = new THREE.Group(); { const cm = new THREE.MeshStandardMaterial({ color: 0xe23a3a, roughness: 0.5, side: THREE.DoubleSide }); mesh(SP(0.75, 16, 6, 0, Math.PI * 2, 0, 1.1), cm, 0, 0.55, 0, umb).scale.set(1, 0.55, 1); mesh(CY(0.012, 0.012, 1.0, 6), dk, 0, 0.1, 0, umb); const hd = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), dk, 0.05, -0.4, 0, umb); hd.rotation.z = Math.PI; } S.add(umb);
  // rain
  const NR = 1400; const rain = new THREE.InstancedMesh(BX(0.012, 0.35, 0.012), new THREE.MeshBasicMaterial({ color: 0xdbe8ff, transparent: true, opacity: 0.55 }), NR); rain.frustumCulled = false; rain.castShadow = false; S.add(rain); const RD = []; { const r = rng(17); for (let i = 0; i < NR; i++) RD.push([r(), r(), r(), r()]); }
  const drops = new THREE.InstancedMesh(SP(0.022, 6, 5), new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.02, metalness: 0.3, transparent: true, opacity: 0.85 }), 90); drops.frustumCulled = false; S.add(drops); const DR = []; { const r = rng(23); for (let i = 0; i < 90; i++) DR.push([r(), r(), r()]); }

  // ---------- characters ----------
  const P = makePerson(THREE, { shirt: 0x2bb3b1, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  // invisibility: swap every material of the hero for a faint glass one (or a wet, watery one in the rain)
  const PM = []; P.group.traverse(o => { if (o.isMesh) PM.push([o, o.material]); });
  const origMats = [...new Set(PM.map(x => x[1]))];
  const glassM = new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0xa8dcff, emissiveIntensity: 0.4, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.3, depthWrite: false });
  const wetM = new THREE.MeshStandardMaterial({ color: 0x9fd6ff, emissive: 0x3a86c8, emissiveIntensity: 0.45, roughness: 0.02, metalness: 0.55, transparent: true, opacity: 0.58, depthWrite: false });
  function setInv(k, wet = 0) { if (k <= 0) { PM.forEach(([o, m]) => o.material = m); origMats.forEach(m => { m.transparent = false; m.opacity = 1; }); return; }
    if (k < 1) { PM.forEach(([o, m]) => o.material = m); origMats.forEach(m => { m.transparent = true; m.opacity = 1 - 0.86 * k; }); return; }
    const mm = wet > 0 ? wetM : glassM; if (wet > 0) { wetM.opacity = lerp(0.3, 0.58, wet); wetM.emissiveIntensity = lerp(0.4, 0.45, wet); } PM.forEach(([o]) => o.material = mm); }
  const SIT_P = makePerson(THREE, { shirt: 0x6a8a3a, pants: 0x4a3a2a, hair: 0x2a2a2a, skin: 0xd8a47e, seed: 41, hairStyle: 'bald', headScale: 1.26 }); S.add(SIT_P.group);
  const SITHAT = mesh(CY(0.19, 0.21, 0.1, 16), M(0x2a3a5a, 0.7), 0, 0, 0); // flat cap on the sitter
  const REP = makePerson(THREE, { shirt: 0xffc83a, pants: 0x2c3448, hair: 0x7a3a1a, skin: 0xf0c8a8, seed: 66, hairStyle: 'long', headScale: 1.24 }); S.add(REP.group);
  const CAMP = makePerson(THREE, { shirt: 0x333a48, pants: 0x1a1a22, hair: 0x1a1a1a, skin: 0x8d5a3b, seed: 91, hairStyle: 'short', headScale: 1.22 }); S.add(CAMP.group);
  const WALKERS = [[0xffffff, 0x6a3a1a, 0xf0c8a8], [0x3a7bd5, 0x1a1a1a, 0xb5835a], [0xff6a1a, 0xe8e8ee, 0xe8b890], [0xe84a8a, 0x3b2416, 0x8d5a3b]].map(([s, h, k], i) => { const Q = makePerson(THREE, { shirt: s, hair: h, skin: k, seed: 70 + i * 3, hairStyle: i % 2 ? 'long' : 'short', headScale: 1.3 }); S.add(Q.group); return Q; });
  const wUmb = [0x3a7bd5, 0xffd23f].map(c => { const g = new THREE.Group(); mesh(SP(0.6, 14, 6, 0, Math.PI * 2, 0, 1.1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, side: THREE.DoubleSide }), 0, 0.45, 0, g).scale.set(1, 0.55, 1); mesh(CY(0.012, 0.012, 0.9, 6), dk, 0, 0.05, 0, g); S.add(g); return g; });
  const phones = WALKERS.map(() => mesh(RB(0.08, 0.16, 0.015, 0.01), new THREE.MeshStandardMaterial({ color: 0x111318, emissive: 0x8fc8ff, emissiveIntensity: 0.4, roughness: 0.3 }), 0, 0, 0));
  const mit = makeCat(THREE, 0xf0a040); S.add(mit); const MC = mit.userData.cat;
  const cc = makeCatCam(THREE, 0xf0a040, 0xd8f0ff);
  const youObj = new THREE.Object3D(); S.add(youObj);

  // ---------- poses ----------
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.group.rotation.order = 'XYZ'; Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  function walk(Q, t, k = 1) { const s = Math.sin(t * 8); Q.legL.rotation.x = 0.5 * s * k; Q.legR.rotation.x = -0.5 * s * k; Q.armL.rotation.x = -0.45 * s * k; Q.armR.rotation.x = 0.45 * s * k; Q.group.position.y += 0.04 * Math.abs(Math.cos(t * 8)) * k; }
  function sit(Q, seatY) { Q.legL.rotation.x = Q.legR.rotation.x = -1.5; Q.group.position.y = seatY - 0.75; Q.torso.rotation.x = -0.05; }
  const place = (Q, x, z, ry, y = 0) => { Q.group.position.set(x, y, z); Q.group.rotation.y = ry; };
  const handPos = (Q, arm = 'armR', off = [0, 0, 0]) => { Q.group.updateMatrixWorld(true); Q[arm].userData.end.getWorldPosition(tv); return tv.clone().add(v.set(...off)); };
  const headPos = (Q, off = [0, 0, 0]) => { Q.group.updateMatrixWorld(true); Q.head.getWorldPosition(tv); return tv.clone().add(v.set(...off)); };
  const holdUmb = (Q, g, s = 1) => { Q.armR.rotation.set(-2.6, 0, 0.15); const hp = handPos(Q, 'armR'); g.position.set(hp.x, hp.y + 0.45 * s, hp.z); g.rotation.set(0, 0, 0.05); g.visible = true; };

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.25; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.43, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; out.inset = null; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.4, exposure: 1.0, sat: 1.18, contrast: 1.05, voff: 1, bloom: 0.12, bloomThreshold: 0.95, bloomRadius: 0.4, vignette: 0.2, dof: 0, interior: false };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sB ? 'A' : tt < sC ? 'B' : tt < sD ? 'C' : tt < sE ? 'D' : tt < sF ? 'E' : 'F';
    for (const Q of [P, SIT_P, REP, CAMP, ...WALKERS]) stand(Q); SIT_P.group.visible = REP.group.visible = CAMP.group.visible = false; WALKERS.forEach(Q => Q.group.visible = false);
    brush.visible = spoon.visible = umb.visible = mic.visible = tvcam.visible = SITHAT.visible = false; wUmb.forEach(g => g.visible = false); phones.forEach(p => p.visible = false);
    foam.count = 0; cereal.count = 0; spk.count = 0; rain.count = 0; drops.count = 0; crowd.visible = false; beams.forEach(b => b.visible = false); drone.visible = dBeam.visible = spot.visible = false; van.visible = false;
    mit.visible = true; mit.position.set(0, 0, 0); mit.rotation.set(0, 0, 0); MC.headPivot.rotation.set(0, 0, 0); mit.scale.setScalar(1.15);
    lampL.forEach(l => l.intensity = 0);
    let mm = 'neutral', pos, look, fov = 50, focus = P.head, inv = 1, wet = 0, fp = null; let raining = 0;
    shadowBox(18, 140); roomL.intensity = 0;
    const D = loc === 'D' ? { zen: 0x7a9ac8, hor: 0xd8e4f0, sun: 0xfff0e0, si: 1.6, hi: 1.35, fog: 0xc8d6e6, el: 0.6, fn: 40, ff: 300 }
      : loc === 'E' && tt < T.l7 ? { zen: 0x6aa0e0, hor: 0xffe8d0, sun: 0xffe8c8, si: 2.4, hi: 1.1, fog: 0xe8e4e0, el: 0.5, fn: 60, ff: 500 }
      : loc === 'E' ? { zen: 0x5a80d0, hor: 0xffb880, sun: 0xffa860, si: 2.4, hi: 0.95, fog: 0xffc8a0, el: 0.16, fn: 60, ff: 500 }
      : loc === 'F' ? { zen: 0x1a2a6a, hor: 0xff8a6a, sun: 0xffa070, si: 0.8, hi: 0.6, fog: 0x3a3a78, el: 0.12, fn: 25, ff: 140 }
      : { zen: 0x4f9ae8, hor: 0xffe8c8, sun: 0xffe0b8, si: 2.6, hi: 1.1, fog: 0xffead8, el: 0.45, fn: 90, ff: 700 };
    hemi.color.set(loc === 'F' ? 0x8a9ae0 : 0xf4f6ff); hemi.groundColor.set(loc === 'F' ? 0x6a5070 : 0xb8a890); skyU.zen.value.set(D.zen); skyU.hor.value.set(D.hor); sun.color.set(D.sun); sun.intensity = D.si; hemi.intensity = D.hi; S.fog.color.set(D.fog); S.fog.near = D.fn; S.fog.far = D.ff;

    if (loc === 'A') { // ---- bathroom: 6:58 brushing, you vanish at 7:00; the toothbrush keeps brushing ----
      out.interior = true; roomL.intensity = 7; roomL.position.set(X0 - 2.3, 2.4, -0.6);
      place(P, X0 + SKX, -1.15, Math.PI); P.headPivot.rotation.y = 0.0; inv = smooth(VAN, VAN + 0.7, tt);
      P.armR.rotation.set(-1.75, 0, -0.75 + 0.1 * Math.sin(tt * 18)); const hp = handPos(P, 'armR'); brush.visible = true; brush.position.copy(hp); brush.position.y += 0.06; brush.rotation.set(0.1, Math.PI / 2 - 0.9 + 0.15 * Math.sin(tt * 18), 0.3);
      const mo = headPos(P, [0, -0.06, -0.2]); foam.count = 10; for (let i = 0; i < 10; i++) { const a = i * 2.4; m4.compose(v.set(mo.x + Math.cos(a) * 0.05, mo.y + Math.sin(a * 1.3) * 0.02, mo.z + Math.sin(a) * 0.02), q.identity(), s3.setScalar(0.8 + 0.4 * Math.sin(tt * 9 + i))); foam.setMatrixAt(i, m4); } foam.instanceMatrix.needsUpdate = true;
      setFace(P, tt < VAN ? { brows: 'neutral', eyes: 0.55, mouth: 'flat' } : { brows: 'up', eyes: 1.4, mouth: 'o' });
      if (tt > VAN - 0.2 && tt < VAN + 1.2) { spk.count = 60; const u = (tt - VAN + 0.2) / 1.4; P.group.updateMatrixWorld(true); for (let i = 0; i < 60; i++) { const [a, b, c, d] = SPK[i]; const s = Math.max(0, Math.sin(Math.PI * clamp(u * 1.3 - d * 0.3))) * 1.2; m4.compose(v.set(P.group.position.x + a * 0.7, 0.2 + b * 1.8 + u * 0.3, P.group.position.z + c * 0.5), q.setFromEuler(eu.set(tt * 3 + i, tt * 2, 0)), s3.setScalar(s)); spk.setMatrixAt(i, m4); } spk.instanceMatrix.needsUpdate = true; }
      mit.position.set(X0 + SKX + 0.8, 0.52, -0.75); mit.rotation.y = -2.6; mm = tt < VAN ? 'sleepy' : tt < VAN + 2.2 ? 'shock' : 'unimpressed'; if (tt > VAN) MC.headPivot.rotation.y = -0.4;
      const u = clamp((tt - RW) / (sB - RW)); const zi = smooth(T.l2 - 0.3, T.l2 + 0.6, tt);
      pos = V3(X0 + SKX + lerp(0.12, 0.05, u), lerp(1.68, 1.62, u), -2.32); look = V3(X0 + SKX + 0.25, lerp(1.3, 1.35, u), 0.5); fov = lerp(74, 66, zi); focus = brush;
      B2(mit, '?!', VAN + 0.6, VAN + 1.8, 52, 0.55); }
    else if (loc === 'B') { // ---- kitchen: you can watch your cereal go down into your stomach ----
      out.interior = true; roomL.intensity = 7; roomL.position.set(X0 + 2.2, 2.4, 0.6);
      place(P, X0 + TBX, TBZ - 0.75, 0); sit(P, 0.5);
      const trips = [10.35, 11.35, 12.35]; let ph = 0, tripI = -1; trips.forEach((t0, i) => { if (tt >= t0 && tt < t0 + 1.0) { ph = (tt - t0) / 1.0; tripI = i; } });
      const lift = ph > 0 ? Math.sin(Math.PI * clamp(ph * 1.6)) : 0; P.armR.rotation.set(-0.6 - 1.4 * lift, 0, 0.35 - 0.2 * lift); P.armL.rotation.set(-0.7, 0, -0.2);
      spoon.visible = true; const hp = handPos(P, 'armR'); spoon.position.copy(hp); spoon.rotation.set(0, Math.PI, 0);
      P.group.updateMatrixWorld(true); const mouthW = headPos(P, [0, -0.05, 0.12]); P.torso.getWorldPosition(tv2); const stom = tv2.clone().add(v.set(0, 0.0, 0.07));
      // cereal: in the bowl, on the spoon, sliding down, in the stomach
      let nc = 0; const done = trips.filter(t0 => tt > t0 + 1.25).length; const r = rng(3);
      for (let i = 0; i < 14; i++) { const a = i * 2.6, rr = 0.03 + (i % 4) * 0.022; m4.compose(v.set(bowl.position.x + Math.cos(a) * rr, bowl.position.y + 0.09, bowl.position.z + Math.sin(a) * rr), q.setFromEuler(eu.set(1.3, a, 0)), s3.setScalar(1)); cereal.setMatrixAt(nc++, m4); }
      for (let k = 0; k < done * 7; k++) { const a = k * 2.2, b = k * 1.3; const rr = 0.045 + (k % 3) * 0.02; m4.compose(v.set(stom.x + Math.cos(a) * rr, stom.y + Math.sin(b) * 0.05 - 0.02, stom.z + Math.sin(a) * rr * 0.6), q.setFromEuler(eu.set(a, b, 0)), s3.setScalar(1.15)); cereal.setMatrixAt(nc++, m4); }
      if (tripI >= 0) { const t0 = trips[tripI]; const sp = tt - t0; for (let k = 0; k < 7; k++) { let p; if (sp < 0.62) p = spoon.position.clone().add(v.set((k % 3 - 1) * 0.018, 0.02, 0.0 + (k % 2) * 0.012)); else { const d = clamp((sp - 0.62 - k * 0.035) / 0.4); p = mouthW.clone().lerp(stom, easeInOut(d)); p.x += Math.sin(k * 2.1) * 0.015; }
          m4.compose(p, q.setFromEuler(eu.set(k, k * 2, 0)), s3.setScalar(1.15)); cereal.setMatrixAt(nc++, m4); } }
      if (tripI >= 0 && tt - trips[tripI] > 1.0) { /* landing */ }
      cereal.count = nc; cereal.instanceMatrix.needsUpdate = true;
      mit.position.set(X0 + TBX + 0.45, 0.78, TBZ - 0.5); mit.rotation.y = -0.9; MC.headPivot.rotation.y = -0.55; mit.scale.setScalar(1.0); mm = 'shock';
      const u = clamp((tt - sB) / (sC - sB)); pos = V3(X0 + TBX - lerp(0.3, 0.35, u), lerp(1.3, 1.25, u), TBZ + lerp(1.35, 1.2, u)); look = V3(X0 + TBX, 0.98, TBZ - 0.75); fov = 55; fov = 58; focus = bowl;
      cc.update(VT, 'shock'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.72, r: 0.13, show: smooth(11.6, 11.9, tt) * (1 - smooth(13.1, 13.35, tt)), ring: '#f2b040' }; }
    else if (loc === 'C') { // ---- the bus stop: nobody sees you, so someone sits on you ----
      shadowBox(20, 140); place(P, BSX - 0.45, BSZ - 0.25, 0); sit(P, 0.5); P.armL.rotation.set(-0.5, 0, -0.1); P.armR.rotation.set(-0.5, 0, 0.1);
      mit.position.set(BSX + 0.55, 0.49, BSZ - 0.3); mit.rotation.y = -0.3; mm = tt < JUMP ? 'neutral' : 'smug';
      SIT_P.group.visible = true; SITHAT.visible = true; let sitY = 0; const arr = SIT - 0.55;
      if (tt < arr) { const k = clamp((tt - sC) / (arr - sC)); place(SIT_P, lerp(BSX - 8, BSX - 0.45, easeOut(k * 1.02)), BSZ + 0.9, Math.PI / 2); walk(SIT_P, tt); setFace(SIT_P, { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [0.5, 0] }); }
      else if (tt < SIT) { const k = clamp((tt - arr) / 0.55); place(SIT_P, BSX - 0.45, lerp(BSZ + 0.9, BSZ - 0.05, k), lerp(Math.PI / 2, 0, k)); setFace(SIT_P, { brows: 'neutral', eyes: 1.0, mouth: 'flat' }); }
      else if (tt < JUMP) { place(SIT_P, BSX - 0.45, BSZ - 0.02, Math.PI); sit(SIT_P, 0.82); SIT_P.group.rotation.y = 0; setFace(SIT_P, { brows: 'up', eyes: 1.5, mouth: 'o' }); }
      else { const k = clamp((tt - JUMP) / 0.4); place(SIT_P, BSX - 0.45 - 0.9 * easeOut(k), BSZ + 0.6 * easeOut(k), 0.3, Math.sin(Math.PI * k) * 0.6); SIT_P.armL.rotation.set(-2.9, 0, -0.5); SIT_P.armR.rotation.set(-2.9, 0, 0.5); setFace(SIT_P, { brows: 'up', eyes: 1.7, mouth: 'open', open: 2.0 }); }
      if (tt >= SIT && tt < JUMP) SIT_P.group.rotation.y = 0;
      life(SIT_P, tt, 0.3); SIT_P.group.updateMatrixWorld(true); SIT_P.head.getWorldPosition(tv); SITHAT.position.set(tv.x, tv.y + 0.25, tv.z); SITHAT.rotation.copy(SIT_P.group.rotation);
      const u = clamp((tt - sC) / (sD - sC)); pos = V3(BSX + lerp(2.2, 1.8, u), lerp(1.45, 1.4, u), BSZ + lerp(4.3, 4.0, u)); look = V3(BSX - 0.3, 0.95, BSZ - 0.2); fov = 50; focus = tt > 14.3 && tt < SIT - 0.6 ? SIT_P.head : youObj;
      youObj.position.set(BSX - 0.45, 0.9, BSZ - 0.1);
      const zz = smooth(JUMP + 0.05, JUMP + 0.2, tt) * (1 - smooth(JUMP + 0.75, JUMP + 0.95, tt)); out.zoom = 0;
      if (zz > 0) { SIT_P.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(0.6, 0.1, 1.4)), zz); look.lerp(tv, zz); fov = lerp(fov, 30, zz); }
      B2(SIT_P.head, 'AAAAH!', JUMP, sD, 58, 0.55);
      cc.update(VT, tt < JUMP ? 'neutral' : 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.72, r: 0.13, show: smooth(JUMP + 1.0, JUMP + 1.25, tt), ring: '#2a6fd6' }; }
    else if (loc === 'D') { // ---- noon, rain: every drop outlines your body ----
      raining = 1; shadowBox(24, 160); const k = clamp((tt - sD) / (sE - sD)); place(P, lerp(-1.5, 2.0, k), 8.4, Math.PI / 2); walk(P, tt, 0.9); wet = smooth(T.l5 + 0.3, T.l5 + 2.2, tt);
      mit.position.set(lerp(-1.5, 2.0, k) - 0.8, 0, 7.6); mit.rotation.y = Math.PI / 2; mm = 'annoyed'; mit.position.y += 0.03 * Math.abs(Math.sin(tt * 9));
      WALKERS.forEach((Q, i) => { if (i > 2) return; Q.group.visible = true; const st = tt > T.l5 + 2.0 + i * 0.25; place(Q, 5.5 + i * 1.6, 9.0 + (i % 2) * 1.3, -Math.PI / 2 - 0.3); if (!st) { Q.group.position.x += 1.5 * (1 - clamp((tt - sD) / 2.4)); walk(Q, tt + i); }
        setFace(Q, st ? { brows: 'up', eyes: 1.5, mouth: i === 1 ? 'open' : 'o', open: 1.6 } : { brows: 'neutral', eyes: 1.0, mouth: 'flat' }); if (st && i === 0) Q.armR.rotation.set(-1.6, 0, 0.2); if (i !== 0) { Q.armR.rotation.set(-2.6, 0, 0.15); const hp = handPos(Q, 'armR'); wUmb[i - 1].visible = true; wUmb[i - 1].position.set(hp.x, hp.y + 0.4, hp.z); } life(Q, tt, 0.3); });
      const hx = P.group.position.x; pos = V3(hx + 2.3, 1.45, 11.6); look = V3(hx + 0.6, 1.05, 8.3); fov = 52; focus = youObj; youObj.position.set(P.group.position.x, 1.0, 8.4);
      B2(WALKERS[0].head, 'A WATER GHOST?!', T.l5 + 2.2, sE, 44, 0.5); }
    else if (loc === 'E') { // ---- the cafe terrace: 2 PM floating umbrella, 5 PM the news ----
      raining = 0.35; wet = 0.75; shadowBox(26, 160); const news = tt > T.l7 - 0.2;
      if (!news) { const k = clamp((tt - sE) / (T.l7 - sE)); place(P, CX - 4.5 + 3.0 * k, 8.6, Math.PI / 2); walk(P, tt, 0.85); holdUmb(P, umb); mit.position.set(CX - 5.3 + 3.0 * k, 0, 7.9); mit.rotation.y = Math.PI / 2; mm = 'unimpressed';
        WALKERS.forEach((Q, i) => { if (i === 0) return; Q.group.visible = true; place(Q, CX - 1.6 + (i - 1) * 0.9, 6.7 + (i % 2) * 0.4, -0.9 + i * 0.12); Q.armR.rotation.set(-1.7, 0, 0.1); phones[i].visible = true; phones[i].position.copy(handPos(Q, 'armR', [-0.05, 0.08, 0])); phones[i].rotation.set(0, Q.group.rotation.y, 0); setFace(Q, { brows: 'up', eyes: 1.3, mouth: i === 2 ? 'open' : 'smile' }); life(Q, tt, 0.3); });
        const hx = P.group.position.x; pos = V3(hx + 1.7, 1.75, 13.2); look = V3(hx + 0.8, 1.6, 8.8); fov = 52; focus = umb;
        B2(WALKERS[2].head, "IT'S AI!", T.l6 + 1.6, T.l7 - 0.3, 52, 0.55); }
      else { place(P, CX - 1.0, 8.6, 0.4); holdUmb(P, umb); P.armL.rotation.set(-0.3, 0, -0.3); mit.position.set(CX - 1.7, 0, 8.2); mit.rotation.y = 0.5; mm = 'happy';
        van.visible = true; REP.group.visible = true; place(REP, CX + 0.6, 9.4, -0.35); REP.armR.rotation.set(-1.9, 0, 0.25); mic.visible = true; mic.position.copy(handPos(REP, 'armR', [0, 0.05, 0])); mic.rotation.set(0, 0, 0.0); setFace(REP, { brows: 'up', eyes: 1.25, mouth: Math.sin(tt * 14) > 0 ? 'open' : 'o', open: 1.2 }); life(REP, tt, 0.4);
        CAMP.group.visible = true; place(CAMP, CX + 1.6, 12.2, Math.PI + 0.25); CAMP.armR.rotation.set(-2.6, 0, 0.2); CAMP.armL.rotation.set(-1.2, 0, -0.3); tvcam.visible = true; tvcam.position.copy(headPos(CAMP, [0.16, 0.05, 0])); tvcam.rotation.set(0, Math.PI + 0.25, 0); setFace(CAMP, { brows: 'neutral', eyes: 1.0, mouth: 'flat' }); life(CAMP, tt, 0.3);
        WALKERS.forEach((Q, i) => { if (i === 0 || i === 3) return; Q.group.visible = true; place(Q, CX - 3.0 - i * 0.9, 9.8 + i * 0.4, 0.9); Q.armR.rotation.set(-1.7, 0, 0.1); phones[i].visible = true; phones[i].position.copy(handPos(Q, 'armR', [0.05, 0.08, 0])); phones[i].rotation.set(0, Q.group.rotation.y, 0); setFace(Q, { brows: 'up', eyes: 1.3, mouth: 'o' }); life(Q, tt, 0.3); });
        const k = clamp((tt - T.l7) / (sF - T.l7)); pos = V3(lerp(CX - 0.1, CX - 0.3, k), lerp(1.9, 2.0, k), lerp(13.4, 14.0, k)); look = V3(CX - 0.1, 1.5, 8.6); fov = 50; focus = umb;
        B2(REP.head, 'A FLOATING UMBRELLA!', T.l7 + 0.5, sF, 40, 0.55);
        cc.update(VT, 'happy'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.22, y: 0.72, r: 0.12, show: smooth(T.l7 + 1.4, T.l7 + 1.7, tt), ring: '#c8102e' }; }
      youObj.position.set(P.group.position.x, 1.0, P.group.position.z); }
    else { // ---- F: 8 PM, the town square: the whole town is out looking for you ----
      raining = 0.4; wet = 0.85; shadowBox(40, 200); place(P, 0, QZ, 0.3); P.headPivot.rotation.x = -0.2; holdUmb(P, umb); P.armL.rotation.set(-0.3, 0, -0.25);
      lampL[0].intensity = 22; lampL[0].position.set(-6, 4.2, QZ - 4); lampL[1].intensity = 22; lampL[1].position.set(6, 4.2, QZ - 5);
      crowd.visible = true; crowd.userData.update(tt - sF + 2.2, [0, QZ]);
      beams.forEach((b, i) => { b.visible = true; const d = b.userData; const a = tt * 0.9 + d.ph; b.position.set(d.x, 1.5, d.z); b.rotation.set(Math.PI / 2 - 0.35 + 0.15 * Math.sin(a), Math.atan2(-d.x, -(d.z - QZ)) + 0.6 * Math.sin(a * 0.7), 0, 'YXZ'); });
      drone.visible = dBeam.visible = spot.visible = true; const da = tt * 0.55; const dx = 5 * Math.sin(da), dz = QZ - 4 + 2 * Math.cos(da * 1.3); drone.position.set(dx, 12, dz); dBeam.position.set(dx, 12, dz); dBeam.rotation.set(0, 0, 0); spot.position.set(dx, 0.05, dz);
      WALKERS.forEach((Q, i) => { Q.group.visible = true; const a = 0.7 + i * 1.5; place(Q, Math.cos(a) * 2.6, QZ + Math.sin(a) * 2.6, a + Math.PI * 0.6 + 0.4 * Math.sin(tt * 1.4 + i)); Q.armR.rotation.set(-1.6, 0, 0.1); phones[i].visible = true; phones[i].position.copy(handPos(Q, 'armR', [0, 0.08, 0])); setFace(Q, { brows: 'up', eyes: 1.25, mouth: i % 2 ? 'o' : 'flat', look: [Math.sin(tt * 2 + i), 0] }); Q.headPivot.rotation.y = 0.6 * Math.sin(tt * 1.7 + i * 2); life(Q, tt, 0.3); });
      mit.position.set(0.55, 0, QZ + 0.45); mit.rotation.y = 0.55; mit.scale.setScalar(1.3); mm = tt < T.ST ? 'smug' : tt < STE ? 'stare' : 'smug'; MC.headPivot.rotation.x = tt < T.ST ? -0.25 : 0;
      const k = easeInOut(clamp((tt - sF) / (TOT - sF))); pos = V3(lerp(2.8, 3.6, k), lerp(1.9, 2.4, k), QZ + lerp(4.6, 7.0, k)); look = V3(lerp(0.1, -0.1, k), lerp(1.55, 1.9, k), QZ + lerp(0, -1.0, k)); fov = 56; out.exposure = 0.95; focus = umb;
      youObj.position.set(0, 1.0, QZ);
      B2(WALKERS[1].head, 'WHERE IS IT?!', sF + 0.8, T.ST - 0.2, 44, 0.5);
      cc.update(VT, mm === 'stare' ? 'unimpressed' : 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.74, r: 0.12, show: smooth(T.l9 + 0.4, T.l9 + 0.7, tt), ring: '#ffd23f' }; }

    // invisibility + rain + wet drops
    setInv(inv, wet);
    if (raining > 0) { const n = Math.round(NR * raining); rain.count = n; const cx = pos.x, cz = pos.z; const lx = look.x, lz = look.z; const mx = (cx + lx) / 2, mz = (cz + lz) / 2;
      for (let i = 0; i < n; i++) { const [a, b, c, d] = RD[i]; const y = 8 - ((tt * (9 + d * 3) + b * 8) % 8); v.set(mx + (a - 0.5) * 14, y, mz + (c - 0.5) * 12); const near = v.distanceTo(pos) < 2.5 ? 0.0001 : 1; m4.compose(v, q.identity(), s3.setScalar(near)); rain.setMatrixAt(i, m4); } rain.instanceMatrix.needsUpdate = true; }
    if (wet > 0.05 && P.group.visible) { P.group.updateMatrixWorld(true); P.torso.getWorldPosition(tv2); const hp = headPos(P); drops.count = 90; for (let i = 0; i < 90; i++) { const [a, b, c] = DR[i]; const ang = a * 6.28; const onHead = i < 25; const base = onHead ? hp : tv2; const rr = onHead ? 0.2 : 0.24; const yy = onHead ? (b - 0.3) * 0.3 : (b - 0.5) * 0.9 - ((tt * 0.6 + c) % 1) * 0.15;
        m4.compose(v.set(base.x + Math.cos(ang) * rr, base.y + yy, base.z + Math.sin(ang) * rr * 0.75), q.identity(), s3.setScalar(wet * (0.7 + c * 0.6))); drops.setMatrixAt(i, m4); } drops.instanceMatrix.needsUpdate = true; }
    if (inv < 1) life(P, tt, 0.35); else life(P, tt, 0.35);
    setCatFace(mit, mm, 0.6); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    // camera + Mittens' stare (F only)
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look); const zs = loc === 'F' && tt > T.ST - 0.05 && tt < STE + 0.1 ? smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(STE - 0.1, STE + 0.1, tt)) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); mit.getWorldPosition(tv); tv.y += 0.55; const u = smooth(T.ST, STE, tt), dd = lerp(3.0, 2.3, u); const dir = V3(0.55, 0.12, 0.83).normalize(); cam.position.lerp(tv.clone().add(dir.multiplyScalar(dd)), zs); cam.lookAt(look.clone().lerp(tv, zs)); cam.fov = lerp(fov, 32, zs); out.shake = 0;
      mit.rotation.y = lerp(0.55, 0.62, zs); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    sun.target.position.set(look.x, 0, look.z); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).add(v.set(0.5, D.el + 0.25, 0.75).normalize().multiplyScalar(120));
    (zs > 0.5 ? mit : (inv >= 1 ? mit : P.head)).getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(cam.position).sub(tv).normalize().multiplyScalar(1.4)).add(v.set(0, 0.3, 0)); faceL.intensity = loc === 'F' ? 2.2 : 1.2;
    out.scene = S; out.camera = cam; out.zoom = zs; out.focus = zs > 0.5 ? mit : focus; out.loc = loc; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function clockText(m) { m = Math.floor(m) % 1440; let h = Math.floor(m / 60), mi = m % 60; const ap = h < 12 ? 'AM' : 'PM'; h = h % 12; if (h === 0) h = 12; return [h + ':' + String(mi).padStart(2, '0'), ap]; }
  const LAB = t => t < T.l2 ? 'REAL CLOAKS: ABOUT 5 cm' : t < T.l3 ? 'THINGS YOU HOLD: VISIBLE' : t < sC ? 'FOOD: VISIBLE TILL DIGESTED' : t < sD ? 'MITTENS FOLLOWS YOUR SMELL' : t < sE ? 'WATER ON YOU: VISIBLE' : t < T.l7 ? 'FLOATING UMBRELLA' : t < sF ? 'ON THE NEWS' : 'THE WHOLE TOWN IS LOOKING';
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOU WERE', size: 100 }, { text: 'INVISIBLE FOR ONE DAY?', size: 104, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.65, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 340, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) return; const titleOn = t < 2.9; const y0 = titleOn ? 420 : 40; const [ct, ap] = clockText(clock(tt)); const bump = ct !== clockText(clock(Math.max(RW, tt - 0.12)))[0] && Math.abs(clock(tt) - clock(tt - 0.12)) > 3 ? 1 : 0;
    ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 125); const fsz = 150; ctx.scale(1 + 0.08 * bump, 1 + 0.08 * bump); ctx.font = `900 56px ${FONT}`; strokeT(ctx, tt < VAN ? 'NORMAL DAY' : 'INVISIBLE DAY', 0, -fsz * 0.72, '#ffffff', 12);
    ctx.font = `900 ${fsz}px ${FONT}`; const wct = ctx.measureText(ct).width; ctx.font = `900 70px ${FONT}`; const wap = ctx.measureText(' ' + ap).width; const x0 = -(wct + wap) / 2;
    ctx.textAlign = 'left'; ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, ct, x0, 28, '#ffd23f', 18); ctx.font = `900 70px ${FONT}`; strokeT(ctx, ' ' + ap, x0 + wct, 28, '#ffd23f', 12); ctx.restore();
    if (!titleOn) { const lab = LAB(tt); ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 48; ctx.fillStyle = 'rgba(40,110,200,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 200, w, 64, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 233); }
    ctx.restore();
    if (s.hold) return;
    for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1460), txt, tt - a0, { dur: b - a0, size }); } }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
