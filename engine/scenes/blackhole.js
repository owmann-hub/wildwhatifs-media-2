import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, makeEarth, stars, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Dec 26 episode: "What if a black hole appeared in your room?"  TYPE RULE. Counter = the black hole's PULL REACH (where its pull beats Earth's gravity).
// R = (c/2) sqrt(D/g) for a black hole of diameter D. It eats and grows: proton 2 m -> nucleus 6 m -> atom 500 m -> virus 15 km -> hair 400 km -> sand grain 1,500 km -> marble = Earth's mass, 6,371 km.
// Places: your bedroom (A) -> your street, street kit v2 (B) -> your town from the air (C) -> orbit next to the space station (D) -> the whole Earth with you + Mittens on your bed (E).
// Frame 0 = the E end state (Earth stretched toward the marble-sized black hole), then REWIND to the bedroom.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.75, l2: 5.55, l3: 9.35, l4: 13.6, l5: 17.1, l6: 20.5, l7: 24.6, l8: 29.0, ST: 31.4, l9: 33.0 };
const TOT = 35.2; export { TOT, T };
const HOLD = 1.55, RW = 2.7, APP = 3.15, STE = 32.9;
const sB = 13.35, sC = 16.9, sD = 20.3, sE = 24.4, ZB = 12.75;
const RK = [[T.l2, 0, 2], [T.l3, 2, 6], [T.l4, 6, 500], [T.l5, 500, 15000], [T.l6, 15000, 400000], [T.l7, 400000, 1500000], [T.l8, 1500000, 6371000]];
function reach(tt) { if (tt < T.l2) return 0; let r = 0; for (const [k, a, b] of RK) if (tt >= k) r = Math.exp(lerp(Math.log(Math.max(a, 0.01)), Math.log(b), easeOut(clamp((tt - k - 0.35) / 0.8))));
  if (tt > T.l8 + 1.2) r *= 1 + 0.035 * (tt - T.l8 - 1.2); return r; }
const SIZES = [[T.l2, 'A PROTON'], [T.l3, 'A NUCLEUS'], [T.l4, 'AN ATOM'], [T.l5, 'A VIRUS'], [T.l6, 'A HAIR'], [T.l7, 'A GRAIN OF SAND'], [T.l8, 'A MARBLE = 1 EARTH']];
export { reach };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mc = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return mc.get(k); };
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const signM = (txt, bg, fg = '#fff', w = 512, h = 128, fs = 80) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 4); }), side: THREE.DoubleSide });
  await document.fonts.ready;

  // ---------- black hole visual: black core + photon ring glow + swirling accretion disk ----------
  const diskTex = (() => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const id = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (x - N / 2) / (N / 2), dy = (y - N / 2) / (N / 2), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const band = smooth(0.2, 0.3, r) * (1 - smooth(0.6, 1.0, r)); const sw = 0.62 + 0.38 * Math.sin(a * 3 + Math.log(r + 0.01) * 11) * Math.sin(a * 7 - r * 23 + 1.3) ;
      const k = band * sw; const hot = 1 - smooth(0.25, 0.75, r); const i4 = (y * N + x) * 4;
      id.data[i4] = 255 * clamp(k * 1.25); id.data[i4 + 1] = 255 * clamp(k * (0.45 + 0.6 * hot)); id.data[i4 + 2] = 255 * clamp(k * (0.12 + 0.75 * hot * hot)); id.data[i4 + 3] = 255 * clamp(k * 1.4); }
    g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glowTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,250,235,0)'); gr.addColorStop(0.3, 'rgba(255,250,235,0)'); gr.addColorStop(0.37, 'rgba(255,245,220,1)'); gr.addColorStop(0.45, 'rgba(255,210,140,0.85)'); gr.addColorStop(0.4, 'rgba(255,140,50,0.45)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  function makeBH() { const g = new THREE.Group();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); glow.scale.setScalar(3.4); g.add(glow);
    const dm = new THREE.MeshBasicMaterial({ map: diskTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
    const disk = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), dm); disk.rotation.x = -Math.PI / 2 + 0.35; g.add(disk);
    const disk2 = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), dm); disk2.rotation.x = -Math.PI / 2 + 0.35; disk2.scale.setScalar(0.62); g.add(disk2);
    const core = new THREE.Mesh(SP(0.62, 32, 24), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, transparent: true, opacity: 1 })); core.renderOrder = 5; g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 10, 48), new THREE.MeshBasicMaterial({ color: 0xfff0c8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); ring.renderOrder = 6; g.add(ring);
    const light = new THREE.PointLight(0xff9a40, 0, 30, 1.6); g.add(light);
    g.userData = { glow, disk, disk2, core, ring, light };
    const DBGs = new URLSearchParams(location.search).get('dbg') || ''; if (DBGs.includes('core')) core.visible = false; if (DBGs.includes('glow')) glow.visible = false; if (DBGs.includes('disk')) disk.visible = disk2.visible = false; if (DBGs.includes('ring')) ring.visible = false;
    g.setT = (tt, cam) => { disk.rotation.z = -tt * 1.6; disk2.rotation.z = -tt * 2.7; if (cam) ring.quaternion.copy(cam.quaternion); glow.material.rotation = tt * 0.3; };
    return g; }

  // ---------- spiral-in helper ----------
  const base = o => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() });
  function suck(o, b, c, u, turns = 1.1, axis = UP) { if (u <= 0) { o.visible = true; o.position.copy(b.p); o.quaternion.copy(b.q); o.scale.copy(b.s); return; } if (u >= 1) { o.visible = false; return; }
    o.visible = true; const f = 1 - Math.pow(u, 1.7); v.copy(b.p).sub(c); q.setFromAxisAngle(axis, turns * 6.283 * Math.pow(u, 1.4)); v.applyQuaternion(q).multiplyScalar(f);
    const lift = Math.sin(Math.PI * Math.min(1, u * 1.3)) * 0.18 * b.p.distanceTo(c); o.position.copy(c).add(v).addScaledVector(axis, lift * f);
    q2.setFromAxisAngle(tv2.set(0.6, 0.3, 0.7).normalize(), u * 5); o.quaternion.copy(b.q).premultiply(q2); o.scale.copy(b.s).multiplyScalar(Math.max(0.02, Math.pow(1 - u, 0.45))); }

  // ---------- shared characters ----------
  const P = makePerson(THREE, { shirt: 0x2bb3b1, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 });
  const BRO = makePerson(THREE, { shirt: 0x7a3ad8, pants: 0x2a2a34, hair: 0x1a1210, skin: 0xd9a27a, seed: 44, hairStyle: 'short', headScale: 1.25 });
  { const hm = M(0x1a1a1f, 0.4); const band = mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 24, Math.PI), hm, 0, 0.12, 0, BRO.headPivot); band.rotation.z = 0; for (const sx of [-1, 1]) mesh(CY(0.07, 0.07, 0.05, 16), M(0x34e07a, 0.4), sx * 0.2, 0.08, 0, BRO.headPivot).rotation.z = Math.PI / 2; }
  const NB = makePerson(THREE, { shirt: 0xf2b8c8, pants: 0x5a6a8a, hair: 0xb0b0b0, skin: 0xf0c8a8, seed: 71, hairStyle: 'bald', headScale: 1.22 });
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat;
  const cc = makeCatCam(THREE, 0xf0a040, 0xffd9b0);
  const pad = new THREE.Group(); mesh(RB(0.22, 0.03, 0.13, 0.03), M(0x1a1a22, 0.5), 0, 0, 0, pad); for (const sx of [-1, 1]) mesh(SP(0.035, 10, 8), M(0x1a1a22, 0.5), sx * 0.1, -0.01, 0.02, pad);
  const cup = new THREE.Group(); mesh(CY(0.05, 0.042, 0.11, 14), M(0xffffff, 0.4), 0, 0, 0, cup); mesh(new THREE.TorusGeometry(0.03, 0.009, 6, 10), M(0xffffff, 0.4), 0.055, 0, 0, cup); mesh(CY(0.044, 0.044, 0.005, 14), M(0x5a3a20, 0.4), 0, 0.05, 0, cup);
  // your bed (travels with you from the bedroom to space)
  const bed = new THREE.Group(); { mesh(RB(1.05, 0.32, 2.05, 0.05), M(0x9a6a40, 0.7), 0, 0.22, 0, bed); mesh(RB(1.0, 0.22, 1.95, 0.08), M(0xf6f2ea, 0.85), 0, 0.48, 0, bed);
    mesh(RB(1.02, 0.1, 1.35, 0.05), M(0x3a7bd5, 0.85), 0, 0.6, 0.3, bed); mesh(RB(0.62, 0.14, 0.36, 0.07), M(0xffffff, 0.9), 0, 0.64, -0.75, bed); mesh(RB(1.1, 0.8, 0.08, 0.04), M(0x9a6a40, 0.7), 0, 0.55, -1.03, bed);
    for (const [x, z] of [[-0.45, -0.95], [0.45, -0.95], [-0.45, 0.95], [0.45, 0.95]]) mesh(CY(0.04, 0.04, 0.12, 8), M(0x7a5030, 0.7), x, 0.06, z, bed); }
  const seatBed = () => { // you + Mittens on the bed (bed-local coordinates)
    bed.add(P.group); P.group.position.set(-0.05, 0, 0.35); P.group.rotation.set(0, Math.PI / 2, 0); sitP(P, 0.66); P.armL.rotation.set(-0.9, 0, -0.5); P.armR.rotation.set(-0.9, 0, 0.5);
    bed.add(mit); mit.position.set(0.22, 0.62, 0.82); mit.rotation.set(0, 0.35, 0); mit.scale.setScalar(1.05); };
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  function sitP(Q, seatY) { Q.legL.rotation.x = Q.legR.rotation.x = -1.5; Q.group.position.y = seatY - 0.75; Q.torso.rotation.x = -0.05; }
  const handPos = (Q, arm = 'armR', off = [0, 0, 0]) => { Q.group.updateMatrixWorld(true); Q[arm].userData.end.getWorldPosition(tv); return tv.clone().add(v.set(...off)); };

  // ================= A: BEDROOM (main scene) =================
  const SA = new THREE.Scene();
  const skyA = makeSkyDome(THREE, 0x4f9ae8, 0xffe0c0, [0.55, 0.32, -0.75]); skyA.scale.setScalar(400); SA.add(skyA);
  const hemiA = new THREE.HemisphereLight(0xf4f6ff, 0xb8a890, 1.05); SA.add(hemiA);
  const sunA = new THREE.DirectionalLight(0xffd6a8, 2.4); sunA.position.set(-6, 9, -14); sunA.castShadow = true; sunA.shadow.mapSize.set(2048, 2048); sunA.shadow.bias = -0.0004; sunA.shadow.normalBias = 0.03; { const c = sunA.shadow.camera; c.left = c.bottom = -6; c.right = c.top = 6; c.near = 1; c.far = 40; } SA.add(sunA, sunA.target);
  const roomL = new THREE.PointLight(0xfff0d8, 6, 12, 1.2); roomL.position.set(0.3, 2.4, 0.8); SA.add(roomL);
  const faceL = new THREE.PointLight(0xffe2c4, 1.2, 7, 1.3); SA.add(faceL);
  const RW_ = 4.6, RD = 5.0, RH = 2.7; const wm = M(0xbfe3c8, 0.88);
  { const f = mesh(new THREE.PlaneGeometry(RW_, RD), M(0xb88a5a, 0.75), 0, 0.005, 0, SA); f.rotation.x = -Math.PI / 2; f.castShadow = false; f.name = 'floor';
    const ce = mesh(BX(RW_ + 0.4, 0.2, RD + 0.4), M(0xfaf6ee, 0.9), 0, RH + 0.1, 0, SA); ce.name = 'ceiling';
    // back wall with a window hole (window at x -0.8, y 1.0..2.2)
    const bw = (x, y, w, h) => { const o = mesh(BX(w, h, 0.2), wm, x, y, -RD / 2 - 0.1, SA); o.name = 'wall'; };
    bw(-1.95, RH / 2, 1.1 + 0.4, RH); bw(1.05, RH / 2, 2.9 + 0.0, RH); bw(-0.8, 0.5, 1.2, 1.0); bw(-0.8, 2.45, 1.2, 0.5);
    for (const [x, z, ww, dd] of [[0, RD / 2 + 0.1, RW_ + 0.4, 0.2], [-RW_ / 2 - 0.1, 0, 0.2, RD], [RW_ / 2 + 0.1, 0, 0.2, RD]]) { const wl = mesh(BX(ww, RH, dd), wm, x, RH / 2, z, SA); wl.name = 'wall'; }
    for (const y of [1.0, 2.2]) mesh(BX(1.3, 0.07, 0.12), M(0xffffff, 0.5), -0.8, y, -RD / 2 + 0.02, SA); for (const x of [-1.42, -0.8, -0.18]) mesh(BX(0.06, 1.2, 0.12), M(0xffffff, 0.5), x, 1.6, -RD / 2 + 0.02, SA);
    const rug = mesh(new THREE.CircleGeometry(1.1, 40), M(0xf2a36a, 0.95), 0.1, 0.012, 0.2, SA); rug.rotation.x = -Math.PI / 2; rug.castShadow = false; }
  // outside the window: a garden + houses far away
  { const gg = mesh(new THREE.PlaneGeometry(200, 200), M(0x86b25e, 0.95), 0, -0.05, -100, SA); gg.rotation.x = -Math.PI / 2; for (let i = 0; i < 6; i++) { mesh(BX(6, 5, 6), M([0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee][i], 0.85), -14 + i * 6, 2.5, -22 - (i % 2) * 4, SA); } mesh(SP(2.2, 12, 10), M(0x4f9a4a, 0.85), -3, 2.6, -9, SA); }
  const furniture = [];
  const FA = (o) => { furniture.push(o); return o; };
  SA.add(bed); bed.position.set(-1.55, 0, -1.0);
  const desk = FA(new THREE.Group()); desk.position.set(1.35, 0, -2.1); SA.add(desk); mesh(RB(1.3, 0.05, 0.65, 0.02), M(0xf4efe6, 0.6), 0, 0.76, 0, desk); for (const [x, z] of [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]]) mesh(CY(0.025, 0.025, 0.76, 8), M(0x8a8f9a, 0.4, 0.5), x, 0.38, z, desk);
  const lampD = FA(new THREE.Group()); lampD.position.set(1.85, 0.79, -2.25); SA.add(lampD); mesh(CY(0.07, 0.08, 0.03, 12), M(0xffd23f, 0.5), 0, 0, 0, lampD); mesh(CY(0.012, 0.012, 0.35, 6), M(0xffd23f, 0.5), 0, 0.18, 0, lampD); mesh(CY(0.05, 0.11, 0.12, 14), M(0xffd23f, 0.5), 0.04, 0.36, 0.04, lampD);
  const smalls = []; { const r = rng(12);
    const paperM = M(0xfffdf5, 0.8); for (let i = 0; i < 6; i++) { const p = mesh(BX(0.21, 0.004, 0.29), paperM, 1.1 + r() * 0.5, 0.79 + i * 0.006, -2.05 + r() * 0.2, SA); p.rotation.y = r() - 0.5; smalls.push([p, 6.0 + i * 0.22]); }
    const hw = mesh(new THREE.PlaneGeometry(0.21, 0.29), signM('HOMEWORK', '#fffdf5', '#c8102e', 256, 320, 44), 1.3, 0.83, -2.0, SA); hw.rotation.x = -Math.PI / 2; smalls.push([hw, 7.2]);
    const sockM = [M(0xe23a3a, 0.9), M(0xffd23f, 0.9), M(0x3a7bd5, 0.9)]; for (let i = 0; i < 5; i++) { const s = new THREE.Group(); mesh(RB(0.09, 0.06, 0.24, 0.03), sockM[i % 3], 0, 0.03, 0, s); mesh(RB(0.09, 0.06, 0.12, 0.03), sockM[i % 3], 0, 0.03, 0.15, s).rotation.x = 0.0; s.position.set(-0.7 + r() * 1.5, 0, -0.2 + r() * 1.1); s.rotation.y = r() * 6; SA.add(s); smalls.push([s, 4.6 + i * 0.6]); }
    for (let i = 0; i < 4; i++) { const p = mesh(CY(0.008, 0.008, 0.17, 6), M([0xffd23f, 0x2fa86a, 0xe23a3a, 0x3a7bd5][i], 0.5), 0.9 + i * 0.08, 0.8, -1.9, SA); p.rotation.z = Math.PI / 2; smalls.push([p, 6.6 + i * 0.25]); }
    const pz = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 3), M(0xf2b040, 0.6), 0.6, 0.02, 0.9, SA); smalls.push([pz, 7.8]); }
  smalls.forEach(s => s.push(base(s[0])));
  const poster = FA(mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshBasicMaterial({ map: canvasTex(256, 340, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a1050'); gr.addColorStop(1, '#5a2a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w / 2, h * 0.45, 60, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(w / 2, h * 0.45, 110, 26, -0.3, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.fillText('SPACE', w / 2, h * 0.88); }) }), RW_ / 2 - 0.01, 1.7, 0.2, SA)); poster.rotation.y = -Math.PI / 2;
  const tvS = FA(new THREE.Group()); tvS.position.set(RW_ / 2 - 0.25, 0, -0.55); SA.add(tvS); mesh(RB(0.4, 0.5, 1.2, 0.03), M(0x3a3a48, 0.6), 0, 0.25, 0, tvS); mesh(RB(0.06, 0.6, 1.0, 0.02), M(0x111318, 0.4), 0, 0.85, 0, tvS);
  const tvScr = mesh(new THREE.PlaneGeometry(0.94, 0.54), new THREE.MeshBasicMaterial({ map: canvasTex(256, 148, (g, w, h) => { g.fillStyle = '#2a9a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ad0ff'; g.fillRect(0, 0, w, h * 0.45); g.fillStyle = '#e23a3a'; g.fillRect(w * 0.45, h * 0.5, 22, 30); g.fillStyle = '#fff'; g.font = `900 22px ${FONT}`; g.fillText('LVL 99', 10, 24); }) }), -0.035, 0.85, 0, tvS); tvScr.rotation.y = -Math.PI / 2;
  const chair = FA(new THREE.Group()); chair.position.set(0.95, 0, -0.45); SA.add(chair); { const cm = M(0x1a1a22, 0.5), rm = M(0xe23a3a, 0.5); mesh(RB(0.55, 0.12, 0.55, 0.05), cm, 0, 0.48, 0, chair); mesh(RB(0.12, 0.85, 0.55, 0.05), cm, -0.3, 0.92, 0, chair); mesh(RB(0.13, 0.5, 0.2, 0.04), rm, -0.31, 0.95, 0, chair); mesh(CY(0.03, 0.03, 0.4, 8), M(0x8a8f9a, 0.4, 0.5), 0, 0.24, 0, chair); for (let i = 0; i < 5; i++) { const a = i * 1.2566; mesh(BX(0.3, 0.03, 0.04), cm, Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15, chair).rotation.y = -a; } }
  const wardrobe = FA(new THREE.Group()); wardrobe.position.set(-RW_ / 2 + 0.32, 0, 1.4); SA.add(wardrobe); mesh(RB(0.6, 2.1, 1.2, 0.03), M(0xe8d2b0, 0.7), 0, 1.05, 0, wardrobe); mesh(BX(0.02, 1.9, 0.01), M(0x8a6a40, 0.7), 0.31, 1.05, 0, wardrobe); for (const z of [-0.08, 0.08]) mesh(SP(0.025, 8, 6), M(0xc8ccd4, 0.3, 0.6), 0.32, 1.05, z, wardrobe);
  furniture.push(bed); const furnB = furniture.map(base);
  const bhA = makeBH(); SA.add(bhA); const CA = V3(0.05, 1.15, -0.55); bhA.position.copy(CA);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ringA = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 96), ringM); ringA.rotation.x = -Math.PI / 2; ringA.position.set(CA.x, 0.02, CA.z); SA.add(ringA);
  const camA = new THREE.PerspectiveCamera(58, W / H, 0.05, 1000);

  // ================= B: YOUR STREET (street kit v2) =================
  const ST = await createStreet({ THREE, W, H }); const SB = ST.scene; const camB = ST.camera;
  // drop the kit's own demo hero + cat (the last two things it adds)
  SB.remove(SB.children[SB.children.length - 1]); SB.remove(SB.children[SB.children.length - 1]);
  const CB = V3(0, 4.3, 6.5); const bhB = makeBH(); SB.add(bhB); bhB.position.copy(CB); bhB.scale.setScalar(1.35);
  const ringB = new THREE.Mesh(new THREE.RingGeometry(0.985, 1.0, 128), ringM); ringB.rotation.x = -Math.PI / 2; ringB.position.set(CB.x, 0.08, CB.z); SB.add(ringB);
  const lampN = new THREE.Group(); lampN.position.set(8.5, 0, 12.0); SB.add(lampN); { const m = M(0x2b2f36, 0.35, 0.7); mesh(CY(0.08, 0.12, 5.2, 10), m, 0, 2.6, 0, lampN); mesh(SP(0.18, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd890, emissiveIntensity: 2 }), 0, 5.3, 0, lampN); }
  const sucklist = []; SB.children.forEach(o => { if (o === bhB || o === ringB || o === lampN || o.isLight || o.type === 'Object3D' || o.renderOrder === -10) return; if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 25) return; }
    if (o.position.z > 18) return; const d = o.position.distanceTo(CB); sucklist.push([o, base(o), d]); });

  // ================= C: YOUR TOWN FROM THE AIR =================
  const SC = new THREE.Scene(); const skyC = makeSkyDome(THREE, 0x4f86d6, 0xffd2a0, [-0.6, 0.25, -0.75]); skyC.scale.setScalar(60000); SC.add(skyC); SC.fog = new THREE.Fog(0xf2cfa8, 4000, 30000);
  SC.add(new THREE.HemisphereLight(0x9cc2ff, 0x6b5a48, 0.9)); const sunC = new THREE.DirectionalLight(0xffc080, 2.6); sunC.position.set(-3000, 2500, -4000); SC.add(sunC);
  const fieldT = canvasTex(1024, 1024, (g, w, h) => { const r = rng(4); const cols = ['#7fb257', '#93c066', '#a8c46a', '#6aa04a', '#c8b86a', '#8ab85c']; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = cols[Math.floor(r() * 6)]; g.fillRect(i * 64, j * 64, 64, 64); } g.fillStyle = '#d8cdb8'; for (let i = 0; i <= 16; i += 2) { g.fillRect(i * 64 - 3, 0, 6, h); g.fillRect(0, i * 64 - 3, w, 6); } });
  fieldT.wrapS = fieldT.wrapT = THREE.RepeatWrapping; fieldT.repeat.set(12, 12);
  { const gp = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), new THREE.MeshStandardMaterial({ map: fieldT, roughness: 0.95 })); gp.rotation.x = -Math.PI / 2; SC.add(gp);
    const tn = new THREE.Mesh(new THREE.CircleGeometry(2700, 64), new THREE.MeshStandardMaterial({ color: 0xcfc4b0, roughness: 0.95 })); tn.rotation.x = -Math.PI / 2; tn.position.y = 0.5; SC.add(tn); }
  const NHo = 2300, houseI = new THREE.InstancedMesh(new THREE.BoxGeometry(24, 16, 20).translate(0, 8, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), NHo), roofI = new THREE.InstancedMesh(new THREE.ConeGeometry(19, 10, 4).rotateY(Math.PI / 4).translate(0, 21, 0).scale(1, 1, 0.85), new THREE.MeshStandardMaterial({ roughness: 0.8 }), NHo);
  const HD = []; { const r = rng(31), col = new THREE.Color(); const WALL = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee, 0xe9c39a], ROOF = [0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436];
    for (let i = 0; i < NHo; i++) { const a = r() * 6.283, d = 90 + Math.sqrt(r()) * 2550; const x = Math.cos(a) * d, z = Math.sin(a) * d; HD.push([x, z, r() * 6.28, d, r()]); houseI.setColorAt(i, col.set(WALL[i % 7])); roofI.setColorAt(i, col.set(ROOF[i % 4])); } }
  houseI.frustumCulled = roofI.frustumCulled = false; SC.add(houseI, roofI);
  const NTr = 1400, treeI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(14, 1).translate(0, 16, 0), new THREE.MeshStandardMaterial({ color: 0x4f8f3a, roughness: 0.85, flatShading: true }), NTr); treeI.frustumCulled = false; SC.add(treeI);
  const TD = []; { const r = rng(77); for (let i = 0; i < NTr; i++) { const a = r() * 6.283, d = 120 + Math.sqrt(r()) * 3600; TD.push([Math.cos(a) * d, Math.sin(a) * d, d, r()]); } }
  const stadium = new THREE.Group(); stadium.position.set(900, 0, -500); SC.add(stadium); mesh(new THREE.TorusGeometry(110, 34, 10, 40), M(0xe8e4dc, 0.6), 0, 12, 0, stadium).rotation.x = Math.PI / 2; { const pitch = mesh(new THREE.CircleGeometry(80, 32), M(0x3aa04a, 0.9), 0, 2, 0, stadium); pitch.rotation.x = -Math.PI / 2; } const stadB = base(stadium);
  const CC = V3(0, 420, 0); const bhC = makeBH(); SC.add(bhC); bhC.position.copy(CC); bhC.scale.setScalar(70); bhC.userData.light.distance = 6000; bhC.userData.light.decay = 0.6;
  const ringC = new THREE.Mesh(new THREE.RingGeometry(0.992, 1.0, 256), ringM); ringC.rotation.x = -Math.PI / 2; ringC.position.y = 3; ringC.scale.setScalar(15134); SC.add(ringC);
  const camC = new THREE.PerspectiveCamera(52, W / H, 5, 120000);

  // ================= D + E: SPACE (metres; the camera stays near the origin for precision) =================
  const RE = 6.371e6;
  const earthBase = makeEarth(THREE, RE, 9); const earthMat = earthBase.userData.earth.material;
  function spaceScene(CE, segs) { const S = new THREE.Scene(); S.background = new THREE.Color(0x060a1e);
    const st = stars(THREE, 2600, 5e8, 3); st.material.size = 2.4; S.add(st);
    S.add(new THREE.HemisphereLight(0x9ab8ff, 0x203050, 0.35)); const sun = new THREE.DirectionalLight(0xfff2e0, 3.0); sun.position.set(0.55, 0.45, 0.7).multiplyScalar(1e8); S.add(sun);
    const geo = new THREE.SphereGeometry(RE, segs, segs / 2); const earth = new THREE.Mesh(geo, earthMat); earth.position.copy(CE); S.add(earth);
    const atm = earthBase.children[1].clone(); atm.position.copy(CE); S.add(atm);
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.006, 96, 48), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 512, (g, w, h) => { const r = rng(8); g.clearRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, h * (0.12 + r() * 0.76), 8 + r() * 38, 3 + r() * 9, 0, 0, 7); g.fill(); } }), transparent: true, depthWrite: false, roughness: 1 })); clouds.position.copy(CE); S.add(clouds);
    return { S, earth, atm, clouds, basePos: geo.attributes.position.array.slice(), baseNrm: geo.attributes.normal.array.slice(), sun }; }
  const CED = V3(0, -6.771e6, 0); const SPD = spaceScene(CED, 128);
  const nbD = V3(0.05, 1, -0.12).normalize(); const BD = CED.clone().addScaledVector(nbD, RE);
  const CEE = V3(0, 0.9e6, -2.35e7); const SPE = spaceScene(CEE, 192);
  const nbE = V3(-0.22, 0.28, 1).normalize(); const BE = CEE.clone().addScaledVector(nbE, RE);
  // black holes + spiral decals tangent to the surface
  const swirlTex = canvasTex(512, 512, (g, w, h) => { const id = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const s = 0.5 + 0.5 * Math.sin(a * 4 + Math.log(r + 0.02) * 9); const k = (1 - smooth(0.55, 1.0, r)) * smooth(0.02, 0.15, r) * Math.pow(s, 2); const i4 = (y * w + x) * 4; id.data[i4] = 235; id.data[i4 + 1] = 245; id.data[i4 + 2] = 255; id.data[i4 + 3] = 255 * clamp(k * 1.1); } g.putImageData(id, 0, 0); });
  const oceanTex = canvasTex(512, 512, (g, w, h) => { const id = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const s = 0.5 + 0.5 * Math.sin(a * 3 + Math.log(r + 0.02) * 7 + 1); const k = (1 - smooth(0.6, 1.0, r)) * smooth(0.05, 0.2, r) * (0.55 + 0.45 * s); const i4 = (y * w + x) * 4; id.data[i4] = 20 + 60 * s; id.data[i4 + 1] = 90 + 80 * s; id.data[i4 + 2] = 200 + 50 * s; id.data[i4 + 3] = 255 * clamp(k); } g.putImageData(id, 0, 0); });
  function decal(S, pos, n, tex, add = false) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide })); m.position.copy(pos); m.quaternion.setFromUnitVectors(V3(0, 0, 1), n); S.add(m); return m; }
  const bhD = makeBH(); SPD.S.add(bhD); bhD.position.copy(BD).addScaledVector(nbD, 3e4); bhD.userData.disk.quaternion.setFromUnitVectors(V3(0, 0, 1), nbD); bhD.userData.disk2.quaternion.copy(bhD.userData.disk.quaternion);
  const swD = decal(SPD.S, BD.clone().addScaledVector(nbD, 2.2e4), nbD, swirlTex);
  const bhE = makeBH(); SPE.S.add(bhE); bhE.position.copy(BE).addScaledVector(nbE, 6e4); bhE.userData.disk.quaternion.setFromUnitVectors(V3(0, 0, 1), nbE.clone().add(V3(0, 0.6, 0)).normalize()); bhE.userData.disk2.quaternion.copy(bhE.userData.disk.quaternion);
  const NDE = nbE.clone().add(V3(0, 0.6, 0)).normalize(), E1 = new THREE.Vector3().crossVectors(NDE, UP).normalize(), E2 = new THREE.Vector3().crossVectors(NDE, E1);
  const swE = decal(SPE.S, BE.clone().addScaledVector(nbE, 3.5e4), nbE, swirlTex), ocE = decal(SPE.S, BE.clone().addScaledVector(nbE, 1.5e4), nbE, oceanTex);
  const sphM = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const reachD = new THREE.Mesh(SP(1, 48, 24), sphM); reachD.position.copy(BD); SPD.S.add(reachD);
  const moon = new THREE.Mesh(SP(1.737e6, 48, 24), M(0xb8b4aa, 0.95)); moon.position.set(1.9e7, 7e6, -4.6e7); moon.visible = false;
  // the space station (our own simple model, ~100 m)
  const iss = new THREE.Group(); SPD.S.add(iss); { const gold = M(0xd8b060, 0.4, 0.6), wht = M(0xe8e8ec, 0.5, 0.2), pan = new THREE.MeshStandardMaterial({ color: 0x2a4a9a, roughness: 0.3, metalness: 0.5, emissive: 0x0a1840, emissiveIntensity: 0.6 });
    mesh(BX(108, 2.2, 2.2), M(0xb8bcc4, 0.4, 0.6), 0, 0, 0, iss); for (const z of [-14, -4, 6, 16]) mesh(CY(2.2, 2.2, 9, 16), wht, 0, -2, z, iss).rotation.x = Math.PI / 2; mesh(CY(2.4, 2.4, 40, 16), wht, 0, -2, 1, iss).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) for (const k of [0, 1]) for (const s2 of [-1, 1]) { const p = mesh(BX(12, 0.3, 34), pan, sx * (36 + k * 15), 0, s2 * 19, iss); } for (const sx of [-1, 1]) mesh(BX(8, 0.3, 14), wht, sx * 22, 4, 0, iss); mesh(SP(1.6, 10, 8), gold, 0, -2, 22, iss); }
  iss.position.set(0, 0, 0); const issBase = base(iss);
  const debE = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 400); debE.frustumCulled = false; SPE.S.add(debE); { const col = new THREE.Color(); const r = rng(5); const C = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0x3a7bd5, 0xe23a3a]; for (let i = 0; i < 400; i++) debE.setColorAt(i, col.set(C[i % 6])); }
  const DD = []; { const r = rng(55); for (let i = 0; i < 400; i++) DD.push([r(), r(), r(), r()]); }
  const camD = new THREE.PerspectiveCamera(50, W / H, 0.5, 1e9), camE = new THREE.PerspectiveCamera(42, W / H, 0.05, 1e9);
  const faceS = new THREE.PointLight(0xffe2c4, 2.0, 8, 1.2); const bhGlowE = new THREE.PointLight(0xff9a40, 2.2, 14, 1.0);

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.25; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.43, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; out.inset = null; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.35, bloomThreshold: 0.9, bloomRadius: 0.45, vignette: 0.22, dof: 0 };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sB ? 'A' : tt < sC ? 'B' : tt < sD ? 'C' : tt < sE ? 'D' : 'E';
    const R = reach(tt);
    for (const Q of [P, BRO, NB]) stand(Q); pad.visible = cup.visible = false; P.group.visible = true;
    MC.headPivot.rotation.set(0, 0, 0); MC.body.rotation.set(0, 0, 0); mit.rotation.set(0, 0, 0); mit.scale.setScalar(1.05); bed.rotation.set(0, 0, 0); bed.scale.setScalar(1); bed.visible = true; mit.visible = true;
    let mm = 'neutral', pos, look, fov = 55, focus = P.head, S = SA, cam = camA, cmood = null, cshow = 0, cx = 0.78, cy = 0.74;
    if (loc === 'A') { // ---- your bedroom ----
      out.interior = true; S = SA; SA.add(bed); const app = smooth(APP - 0.05, APP + 0.35, tt); const pop = Math.max(0, 1 - Math.abs(tt - APP - 0.15) / 0.25);
      bhA.visible = tt > APP - 0.05; bhA.scale.setScalar(0.0001 + (0.2 + 0.05 * smooth(T.l3, T.l3 + 1, tt)) * app * (1 + 0.6 * pop)); bhA.userData.light.intensity = 3.5 * app + 4 * pop; bhA.userData.light.distance = 9;
      ringA.visible = R > 0.05; ringA.scale.setScalar(Math.max(0.01, R));
      furniture.forEach((o, i) => { o.visible = true; o.position.copy(furnB[i].p); o.quaternion.copy(furnB[i].q); o.scale.copy(furnB[i].s); });
      const flutter = smooth(APP + 0.8, APP + 1.6, tt);
      for (const [o, st, b] of smalls) { const u = clamp((tt - st) / 1.5); suck(o, b, CA, u, 1.3); if (u <= 0 && flutter > 0) { o.position.y += 0.03 * flutter * (0.5 + 0.5 * Math.sin(tt * 13 + st * 7)); o.rotation.z = 0.15 * flutter * Math.sin(tt * 9 + st); } }
      // 6 m: the furniture slides toward the black hole
      const k6 = smooth(T.l3 + 0.5, sB - 0.2, tt);
      const slide = (o, i, amt, spin = 0) => { o.position.lerp(tv.copy(CA).setY(o.position.y), amt); o.rotation.y += spin; if (amt > 0) o.position.y += 0.25 * amt * Math.sin(Math.PI * amt); };
      slide(desk, 0, 0.35 * k6, 0.4 * k6); slide(chair, 4, 0.42 * k6, 1.6 * k6); slide(tvS, 3, 0.18 * k6, 0.25 * k6); slide(wardrobe, 5, 0.12 * k6, -0.2 * k6); slide(bed, 6, 0.32 * k6, 0.45 * k6);
      { const pu = clamp((tt - T.l3 - 0.3) / 1.6); suck(lampD, furnB[1], CA, pu, 1.2); if (pu <= 0) { lampD.position.copy(furnB[1].p); } const qu = clamp((tt - T.l3 - 1.2) / 1.8); suck(poster, furnB[2], CA, qu, 1.0); }
      // you + Mittens on the bed
      seatBed(); const scared = tt > APP + 0.1; setFace(P, !scared ? { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [0.6, 0] } : tt < T.l3 ? { brows: 'up', eyes: 1.45, mouth: 'o', look: [0.8, 0] } : { brows: 'worried', eyes: 1.35, mouth: 'open', open: 1.4, look: [0.8, 0] });
      P.headPivot.rotation.y = scared ? -0.35 : 0; if (tt > T.l3) { P.armL.rotation.set(-0.3, 0, -1.1); P.armR.rotation.set(-0.5, 0, 1.2); }
      mm = tt < APP ? 'sleepy' : tt < T.l2 ? 'shock' : tt < T.l3 + 0.6 ? 'annoyed' : 'scared'; if (tt > APP) MC.headPivot.rotation.y = -0.7;
      // your brother keeps gaming
      chair.updateMatrixWorld(true); chair.localToWorld(tv.set(0, 0, 0)); BRO.group.position.copy(tv); BRO.group.rotation.y = chair.rotation.y + Math.PI / 2; SA.add(BRO.group); sitP(BRO, 0.55); BRO.group.position.x = tv.x; BRO.group.position.z = tv.z; BRO.group.position.y = chair.position.y - 0.2;
      BRO.armL.rotation.set(-1.15, 0, -0.35); BRO.armR.rotation.set(-1.15, 0, 0.35); const bt = Math.sin(tt * 19) * 0.04; BRO.armL.rotation.x += bt; BRO.armR.rotation.x -= bt; pad.visible = true; SA.add(pad); pad.position.copy(handPos(BRO, 'armR', [0, 0, 0])).lerp(handPos(BRO, 'armL'), 0.5); pad.rotation.set(-0.5, BRO.group.rotation.y, 0);
      setFace(BRO, { brows: 'squint', eyes: 0.7, mouth: 'flat', look: [0, -0.2] }); life(BRO, tt, 0.2);
      B2(mit, '?!', APP + 0.15, APP + 1.4, 52, 0.62); B2(BRO.head, 'SIX SEVEN!', T.l3 + 1.25, sB - 0.4, 54, 0.45);
      const u = clamp((tt - RW) / (sB - RW)); pos = V3(lerp(1.8, 1.65, u), lerp(1.6, 1.55, u), lerp(2.35, 2.15, u)); look = V3(lerp(-1.15, -0.9, u), lerp(1.0, 0.95, u), lerp(-0.85, -0.6, u)); fov = 66; focus = tt > APP ? bhA : P.head;
      if (tt > T.l3) out.shake = 0.012 * k6;
      // boom zoom on your brother, still gaming
      const zz = smooth(ZB, ZB + 0.12, tt) * (1 - smooth(sB - 0.12, sB, tt)); out.zoom = zz; if (zz > 0) { BRO.head.getWorldPosition(tv); BRO.group.getWorldDirection(tv2); pos.lerp(tv.clone().addScaledVector(tv2, 1.5).add(V3(0, 0.1, 0.3)), zz); look.lerp(tv, zz); fov = lerp(fov, 40, zz); focus = BRO.head; }
      faceL.position.copy(P.head.getWorldPosition(tv)).add(V3(0.6, 0.4, 0.9)); faceL.intensity = 1.1;
      cam = camA; }
    else if (loc === 'B') { // ---- your street: 500 m reach ----
      S = SB; cam = camB; out.env = 0.35; out.bloom = 0.4; out.vignette = 0.3;
      bhB.userData.light.intensity = 60; bhB.userData.light.distance = 60; bhB.scale.setScalar(2.1 + 0.5 * smooth(sB, sC, tt)); ringB.scale.setScalar(Math.min(R, 120));
      for (const [o, b, d] of sucklist) { const st = sB + 0.55 + d * 0.045, u = clamp((tt - st) / (1.6 + d * 0.012)); suck(o, b, CB, u, 0.9); }
      // you + Mittens on your bed, orbiting the black hole
      SB.add(bed); seatBed(); const a = (tt - sB) * 1.9 - 0.4; bed.position.set(CB.x + Math.cos(a) * 4.6, CB.y + 0.6 + Math.sin(a) * 1.4, CB.z + Math.sin(a) * 2.2); bed.rotation.set(0.25 * Math.sin(a), -a + 1.2, 0.3 * Math.cos(a));
      setFace(P, { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.6 }); P.armL.rotation.set(-2.6, 0, -0.5); P.armR.rotation.set(-0.6, 0, 1.2); mm = 'scared';
      // the neighbour hangs from the lamp post like a flag, still holding his coffee
      SB.add(NB.group); const hk = smooth(sB + 0.4, sB + 0.9, tt); const lu = clamp((tt - (sC - 1.0)) / 0.9); NB.group.position.set(lampN.position.x - 0.22 - 1.95 * hk, lerp(0.0, 3.0, hk), lampN.position.z + 0.25); NB.group.rotation.set(0, 0, -Math.PI / 2 * hk * 0.96 + 0.04 * Math.sin(tt * 7));
      NB.armR.rotation.set(-3.0 + 0.06 * Math.sin(tt * 3), 0, 0.15); NB.armL.rotation.set(-1.3, 0, -0.3);
      NB.legL.rotation.x = 0.12 * Math.sin(tt * 9); NB.legR.rotation.x = -0.12 * Math.sin(tt * 9 + 1); SB.add(cup); cup.visible = true; cup.position.copy(handPos(NB, 'armL', [0, 0.05, 0])); cup.rotation.set(0, 0, 0);
      setFace(NB, { brows: 'neutral', eyes: 0.85, mouth: 'smile' }); life(NB, tt, 0.2);
      const lb = base(lampN); if (lu > 0) { const b0 = { p: V3(8.5, 0, 12.0), q: new THREE.Quaternion(), s: V3(1, 1, 1) }; suck(lampN, b0, CB, lu, 0.7); NB.group.visible = lu < 0.5; cup.visible = lu < 0.5; } else { lampN.visible = true; lampN.position.set(8.5, 0, 12.0); lampN.quaternion.identity(); lampN.scale.setScalar(1); }
      B2(NB.head, 'MORNING!', sB + 1.0, sC - 0.9, 52, 0.55);
      const u = clamp((tt - sB) / (sC - sB)); pos = V3(lerp(11.0, 12.5, u), lerp(3.2, 4.4, u), lerp(21.0, 23.0, u)); look = V3(lerp(2.6, 2.2, u), lerp(4.0, 4.4, u), 5.0); fov = 56; focus = P.head; out.shake = 0.01;
      faceL.intensity = 0; SB.add(faceS); P.head.getWorldPosition(tv); faceS.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.5)); }
    else if (loc === 'C') { // ---- your town lifts off: 15 km ----
      S = SC; cam = camC; out.env = 0.3; out.bloom = 0.45;
      bhC.scale.setScalar(70 + 50 * smooth(sC, sD, tt)); bhC.userData.light.intensity = 8;
      const col = new THREE.Color();
      for (let i = 0; i < NHo; i++) { const [x, z, ry, d] = HD[i]; const u = clamp((tt - (sC + 0.45 + d / 2550 * 1.5)) / 1.7); const b = { p: tv.set(x, 0, z), q: q.setFromAxisAngle(UP, ry), s: s3.set(1, 1, 1) }; const o = dummy; suck(o, { p: b.p.clone(), q: b.q.clone(), s: b.s.clone() }, CC, u, 0.8); o.updateMatrix(); if (!o.visible) o.matrix.makeScale(0, 0, 0); houseI.setMatrixAt(i, o.matrix); roofI.setMatrixAt(i, o.matrix); }
      for (let i = 0; i < NTr; i++) { const [x, z, d] = TD[i]; const u = clamp((tt - (sC + 0.3 + d / 3600 * 1.9)) / 1.7); suck(dummy, { p: V3(x, 0, z), q: new THREE.Quaternion(), s: V3(1, 1, 1) }, CC, u, 0.8); dummy.updateMatrix(); if (!dummy.visible) dummy.matrix.makeScale(0, 0, 0); treeI.setMatrixAt(i, dummy.matrix); }
      houseI.instanceMatrix.needsUpdate = roofI.instanceMatrix.needsUpdate = treeI.instanceMatrix.needsUpdate = true; suck(stadium, stadB, CC, clamp((tt - (sC + 1.2)) / 1.8), 0.7);
      ringC.scale.setScalar(Math.max(500, R));
      const u = clamp((tt - sC) / (sD - sC)); pos = V3(lerp(-450, -350, u), lerp(650, 1000, u), lerp(1500, 1900, u)); look = V3(0, lerp(250, 400, u), lerp(-150, -50, u)); fov = 52; focus = bhC;
      cmood = 'shock'; cshow = smooth(sC + 0.6, sC + 0.9, tt) * (1 - smooth(sD - 0.3, sD - 0.1, tt)); cx = 0.22; cy = 0.74; P.group.visible = false; bed.visible = false; mit.visible = false; }
    else if (loc === 'D') { // ---- orbit: 400 km, the space station turns toward you ----
      S = SPD.S; cam = camD; out.env = 0.2; out.exposure = 0.82; SPD.sun.intensity = 1.9; SPD.clouds.visible = false; out.bloom = 0.55; out.bloomThreshold = 0.8;
      SPD.earth.rotation.set(0.25, 0, Math.PI / 2 - 0.35); const sc = 2.4e5 * (0.9 + 0.5 * smooth(sD, sE, tt)); bhD.scale.setScalar(sc / 4.5); bhD.userData.light.intensity = 0; swD.scale.setScalar(4.5e5 * (0.7 + 0.5 * smooth(sD, sE, tt))); swD.rotation.z = 0; swD.material.rotation = 0; swD.quaternion.setFromUnitVectors(V3(0, 0, 1), nbD); swD.rotateZ(-tt * 0.5);
      reachD.scale.setScalar(Math.max(1e4, R)); { const D = new URLSearchParams(location.search).get('dbg') || ''; reachD.visible = !D.includes('reach'); SPD.atm.visible = !D.includes('atm'); swD.visible = !D.includes('sw'); bhD.visible = !D.includes('bh'); }
      const k = smooth(T.l6 + 1.3, sE, tt); iss.position.copy(issBase.p); iss.quaternion.copy(issBase.q); { tv.copy(BD).sub(iss.position).normalize(); q.setFromUnitVectors(V3(0, 0, -1), tv); iss.quaternion.slerp(q, k * 0.85); iss.position.addScaledVector(tv, 120 * k * k); iss.position.y -= 8 * k; }
      const u = clamp((tt - sD) / (sE - sD)); const dB = BD.clone().sub(issBase.p).normalize(); pos = issBase.p.clone().addScaledVector(dB, -lerp(150, 175, u)).add(V3(lerp(55, 45, u), lerp(30, 24, u), 0)); look = issBase.p.clone().addScaledVector(dB, 90); fov = 50; focus = iss;
      B2(iss, 'HOUSTON?!', T.l6 + 2.0, sE - 0.15, 52, 14);
      cmood = 'scared'; cshow = smooth(T.l6 + 0.6, T.l6 + 0.9, tt); cx = 0.78; cy = 0.76; P.group.visible = false; bed.visible = false; mit.visible = false; }
    else { // ---- E: the whole Earth. 1,500 km: the ocean runs to your house. Marble: as heavy as Earth ----
      S = SPE.S; cam = camE; out.env = 0.25; out.bloom = 0.55; out.bloomThreshold = 0.82;
      const k8 = smooth(T.l8 + 0.25, TOT, tt), k7 = smooth(T.l7 + 0.4, T.l7 + 2.5, tt);
      // Earth stretches toward the black hole
      { const p = SPE.earth.geometry.attributes.position, b0 = SPE.basePos; const kk = k8 * 0.55; const bl = tv2.copy(nbE).multiplyScalar(RE); const dirty = SPE.dirty || kk > 0;
        for (let i = 0; i < p.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1], z = b0[i * 3 + 2]; if (kk <= 0) { if (dirty) p.setXYZ(i, x, y, z); continue; } const w = Math.max(0, (x * nbE.x + y * nbE.y + z * nbE.z) / RE); const f = kk * Math.pow(w, 5) * 1.6 + kk * 0.05 * w;
          p.setXYZ(i, x + (bl.x * 1.12 - x) * f * 0.5, y + (bl.y * 1.12 - y) * f * 0.5, z + (bl.z * 1.12 - z) * f * 0.5); }
        if (dirty) { p.needsUpdate = true; if (kk > 0) SPE.earth.geometry.computeVertexNormals(); else SPE.earth.geometry.attributes.normal.array.set(SPE.baseNrm); SPE.earth.geometry.attributes.normal.needsUpdate = true; } SPE.dirty = kk > 0; SPE.atm.visible = false; SPE.clouds.visible = kk < 0.25; SPE.clouds.material.opacity = 0.32 * (1 - kk * 4); }
      SPE.earth.rotation.set(-0.55, 0.4, 0); const dsc = lerp(1.2e6, 2.1e6, k7) * (1 + 1.6 * k8); bhE.scale.setScalar(dsc / 4.5); bhE.userData.light.intensity = 0; bhE.position.copy(BE).addScaledVector(nbE, 6e4 + 9e5 * k8);
      swE.scale.setScalar(lerp(4e5, 1.55e6, k7) * (1 + 1.2 * k8)); swE.quaternion.setFromUnitVectors(V3(0, 0, 1), nbE); swE.rotateZ(-tt * 0.45); ocE.scale.setScalar(lerp(1e5, 1.5e6, k7) * (1 + 1.4 * k8)); ocE.quaternion.setFromUnitVectors(V3(0, 0, 1), nbE); ocE.rotateZ(-tt * 0.3); ocE.material.opacity = k7;
      // debris (houses, cars, boats) spiralling in
      for (let i = 0; i < 400; i++) { const [a, b, c, d] = DD[i]; const ph = (tt * (0.05 + d * 0.06) + a) % 1; const ang = b * 6.283 + ph * 9; const rr = dsc * (1.1 - ph) * 0.9; tv.copy(bhE.position).addScaledVector(E1, Math.cos(ang) * rr).addScaledVector(E2, Math.sin(ang) * rr).addScaledVector(NDE, (c - 0.5) * rr * 0.12); m4.compose(tv, q.setFromAxisAngle(UP, tt + i), s3.setScalar(9e4 * (0.4 + c) * (1 - ph * 0.7) * smooth(sE, sE + 0.8, tt))); debE.setMatrixAt(i, m4); } debE.instanceMatrix.needsUpdate = true;
      moon.position.set(lerp(7e6, 5.5e6, k8), lerp(5e6, 4e6, k8), lerp(-5e7, -4.6e7, k8));
      { const D = new URLSearchParams(location.search).get('dbg') || ''; debE.visible = !D.includes('deb'); moon.visible = false; swE.visible = !D.includes('sw'); ocE.visible = !D.includes('oc'); bhE.visible = !D.includes('bh'); SPE.clouds.visible = SPE.clouds.visible && !D.includes('cl'); SPE.atm.visible = SPE.atm.visible && !D.includes('atm'); }
      // you + Mittens on the bed in the foreground
      SPE.S.add(bed); seatBed(); const fl = Math.sin(tt * 1.3); bed.position.set(0.55 + 0.08 * fl, -1.55 + 0.06 * Math.sin(tt * 1.7), -5.6); bed.rotation.set(0.32 + 0.03 * fl, -0.55 + 0.05 * Math.sin(tt * 0.9), 0.06 * fl);
      setFace(P, tt < T.l8 ? { brows: 'up', eyes: 1.35, mouth: 'o', look: [-0.6, 0.6] } : { brows: 'worried', eyes: 1.45, mouth: 'open', open: 1.5, look: [-0.6, 0.6] }); P.headPivot.rotation.y = -0.5; P.headPivot.rotation.x = -0.2; P.armR.rotation.set(tt > T.ST - 0.4 && tt < STE + 0.3 ? -0.6 : -2.4, 0, 0.6);
      mm = tt < T.ST ? 'unimpressed' : tt < STE ? 'stare' : 'smug'; MC.headPivot.rotation.y = tt < T.ST ? -0.6 : 0.3;
      SPE.S.add(faceS); P.head.getWorldPosition(tv); faceS.position.copy(tv).add(V3(0.4, 0.6, 1.2)); faceS.intensity = 2.2; SPE.S.add(bhGlowE); bhGlowE.position.copy(tv).add(V3(-1.5, 1.8, -2.5));
      const u = clamp((tt - sE) / (TOT - sE)); pos = V3(lerp(0.4, 0.15, u), lerp(-0.2, 0.0, u), lerp(1.2, 0.6, u)); look = V3(lerp(-1.5e6, -1.6e6, u), lerp(2.1e6, 2.3e6, u), CEE.z).sub(pos).normalize().multiplyScalar(30).add(pos); fov = 44; focus = P.head;
      cam = camE; }
    // Mittens
    setCatFace(mit, mm, 0.6); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    if (S !== SA || true) life(P, tt, 0.35);
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    // Mittens' stare (E only): push in on his face, silence
    const zs = loc === 'E' && tt > T.ST - 0.05 && tt < STE + 0.1 ? smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(STE - 0.12, STE + 0.08, tt)) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); const lk = cam.position.clone().add(look.clone().sub(pos).normalize().multiplyScalar(cam.position.distanceTo(tv))); cam.lookAt(lk.lerp(tv, zs)); cam.fov = lerp(fov, lerp(13, 10, smooth(T.ST, STE, tt)), zs); out.shake = 0; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (S === SA) { skyA.position.copy(cam.position); bhA.setT(tt, cam); } else if (S === SB) bhB.setT(tt, cam); else if (S === SC) { skyC.position.copy(cam.position); bhC.setT(tt, cam); } else if (S === SPD.S) bhD.setT(tt, cam); else bhE.setT(tt, cam);
    if (cmood) { cc.update(VT, cmood); out.inset = { scene: cc.scene, camera: cc.camera, x: cx, y: cy, r: 0.12, show: cshow, ring: '#ffa040' }; }
    if (loc === 'E' && tt > T.l9) { cc.update(VT, 'smug'); }
    out.scene = S; out.camera = cam; if (out.zoom === undefined) out.zoom = zs; else out.zoom = Math.max(out.zoom, zs); out.focus = zs > 0.5 ? mit : focus; out.loc = loc; out.R = R; out.space = loc === 'D' || loc === 'E'; return out;
  }
  const dummy = new THREE.Object3D();

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function fmt(r) { if (r < 999.5) return [String(Math.round(r)), 'm']; const km = r / 1000; return [km < 99.5 ? String(Math.round(km)) : Math.round(km).toLocaleString('en-US'), 'km']; }
  function bubbles(ctx, s) { for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1460), txt, s.tt - a0, { dur: b - a0, size }); } }
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF A BLACK HOLE', size: 92 }, { text: 'APPEARED IN', size: 96 }, { text: 'YOUR ROOM?', size: 112, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.65, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 760, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) { if (!s.hold) bubbles(ctx, s); return; }
    const titleOn = t < 2.9; const y0 = titleOn ? 480 : 40; const r = reach(tt);
    ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    if (tt < T.l2 && !s.hold) { if (tt > APP) { ctx.font = `900 60px ${FONT}`; ctx.shadowBlur = 0; const lab = 'A BLACK HOLE APPEARED'; const w = ctx.measureText(lab).width + 56; ctx.fillStyle = 'rgba(20,16,40,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 60, w, 92, 24); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 106); } ctx.restore(); if (!s.hold) bubbles(ctx, s); return; }
    const [num, unit] = fmt(r); const bump = RK.some(([k]) => tt > k + 0.3 && tt < k + 1.0) ? 1 : 0;
    ctx.save(); ctx.translate(540, y0 + 125); const fsz = 150; ctx.scale(1 + 0.06 * bump, 1 + 0.06 * bump); ctx.font = `900 50px ${FONT}`; strokeT(ctx, 'PULL BEATS GRAVITY UP TO', 0, -fsz * 0.72, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; const wn = ctx.measureText(num).width; ctx.font = `900 84px ${FONT}`; const wu = ctx.measureText(' ' + unit).width; const x0 = -(wn + wu) / 2;
    ctx.textAlign = 'left'; ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, num, x0, 28, '#ffd23f', 18); ctx.font = `900 84px ${FONT}`; strokeT(ctx, ' ' + unit, x0 + wn, 28, '#ffd23f', 12); ctx.restore();
    let lab = SIZES[0][1]; for (const [k, l] of SIZES) if (tt >= k) lab = l; lab = 'BLACK HOLE SIZE: ' + lab;
    ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.font = `900 46px ${FONT}`; const w = ctx.measureText(lab).width + 52; ctx.fillStyle = 'rgba(28,20,60,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 196, w, 72, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 233);
    ctx.restore();
    if (s.hold) return; bubbles(ctx, s); }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
