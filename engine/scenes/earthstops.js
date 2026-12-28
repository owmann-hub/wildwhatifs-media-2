import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, makeEarth, makeCatCam, stars, carGeos, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Dec 28 episode: "What if the Earth stopped spinning?"  TYPE RULE (fear), ESCALATE. Counter = HOW FAST YOUR STREET SPINS (km/h), 1,300 -> 0.
// The solid Earth brakes in steps; air, water and loose things keep going east at the speed the ground lost.
// -10 (cereal keeps going) -> -50 (gale, laundry flat) -> -120 (hurricane, trampoline leaves) -> -260 (> Cat 5, cars roll; you hang on the mailbox like a flag,
// Mittens holds your ankle) -> -700 (> fastest train, your house leaves) -> -1,000 (> a jet, the whole town flies east) -> 0 (1 day = 1 year) -> oceans run to the poles.
// Places: breakfast in your front garden (A) -> your street, wide (B) -> your town from above (C) -> the Earth from space (D). Frame 0 = the D end state, then REWIND.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.65, l2: 6.65, l3: 9.12, l4: 12.4, l5: 16.1, l6: 20.05, l7: 22.3, ST: 26.0, l8: 27.45, l9: 31.3, l10: 33.5 };
const TOT = 36.5; export { TOT, T };
const HOLD = 1.5, RW = 2.6, JOLT = 5.7, STE = 27.35;
const sB = 12.3, sC = 27.4, sD = 33.45, ZB = 21.45, LIFTH = 23.9;
const SPIN = [[0, 1300], [JOLT, 1300], [JOLT + 0.4, 1290], [9.4, 1290], [9.9, 1250], [12.6, 1250], [13.1, 1180], [16.3, 1180], [16.8, 1040], [22.5, 1040], [23.0, 600], [27.6, 600], [28.1, 300], [31.3, 300], [31.9, 0], [TOT, 0]];
function spin(t) { for (let i = 1; i < SPIN.length; i++) { const [t1, v1] = SPIN[i], [t0, v0] = SPIN[i - 1]; if (t <= t1) return lerp(v0, v1, easeInOut((t - t0) / Math.max(1e-6, t1 - t0))); } return 0; }
const wind = (t) => 1300 - spin(t); // km/h, the speed the ground lost
export { spin };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mc = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return mc.get(k); };
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  await document.fonts.ready;

  // ---------- cast ----------
  const P = makePerson(THREE, { shirt: 0x2f9be0, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 });
  const REP = makePerson(THREE, { shirt: 0xffc21a, pants: 0x2a3550, hair: 0x2a1a12, skin: 0xd9a37c, seed: 71, hairStyle: 'short', headScale: 1.28 }); // THE WEATHER REPORTER (yellow raincoat)
  const NEI = makePerson(THREE, { shirt: 0xe85a8a, pants: 0x5a4a7a, hair: 0xd8d4cc, skin: 0xf0c8a8, seed: 44, hairStyle: 'long', headScale: 1.28 }); // THE NEIGHBOUR
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat;
  const mic = new THREE.Group(); mesh(CY(0.018, 0.014, 0.2, 10), M(0x222222, 0.4), 0, -0.1, 0, mic); mesh(SP(0.04, 14, 10), M(0x555555, 0.5, 0.6), 0, 0.01, 0, mic);
  mesh(RB(0.07, 0.05, 0.07, 0.01), M(0xd23a2a, 0.5), 0, -0.07, 0, mic);
  for (const Q of [P, REP, NEI]) Q.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }

  // ================= YOUR STREET (street kit v2) =================
  const ST = await createStreet({ THREE, W, H }); const SA = ST.scene; const camA = ST.camera; camA.far = 2000;
  SA.remove(SA.children[SA.children.length - 1]); SA.remove(SA.children[SA.children.length - 1]);
  // find the kit's houses, trees and parked cars; hide the fence in front of your garden and the kit bins (we roll our own)
  const HOUSE = [], TREES = [], CARS = [];
  for (const o of [...SA.children]) {
    if (o.isGroup && o.children.length > 30 && (Math.abs(o.position.z) < 0.01 || Math.abs(o.position.z - 28) < 0.01)) HOUSE.push(o);
    else if (o.isGroup && (Math.abs(o.position.z - 5) < 0.01 || Math.abs(o.position.z - 22.5) < 0.01)) TREES.push(o);
    else if (o.isGroup && (Math.abs(o.position.z - 11.2) < 0.01 || Math.abs(o.position.z - 16.8) < 0.01)) CARS.push(o);
    else if (o.isMesh && Math.abs(o.position.z - 6.9) < 0.12 && Math.abs(o.position.x) < 4.8) o.visible = false;
    else if (o.isMesh && Math.abs(o.position.z - 7.5) < 0.05 && (Math.abs(o.position.x - 5.2) < 0.05 || Math.abs(o.position.x - 5.9) < 0.05)) o.visible = false;
  }
  const myHouse = HOUSE.find(h => Math.abs(h.position.x) < 0.1 && Math.abs(h.position.z) < 0.1);
  // pivots so things tumble in the wind
  const pivot = (o) => { const p = new THREE.Group(); p.position.copy(o.position); p.userData.p0 = o.position.clone(); SA.add(p); o.position.set(0, 0, 0); p.add(o); return p; };
  const houseP = HOUSE.map(pivot), carP = CARS.map(pivot); carP.forEach(p => { if (Math.abs(p.userData.p0.x - 10) < 0.1) p.userData.p0.x = 19; });
  // bare foundations left when the houses leave
  const slabM = M(0x8a8178, 0.95); for (const h of houseP) { const s = mesh(BX(8.7, 0.16, 7.3), slabM, h.userData.p0.x, 0.08, h.userData.p0.z, SA); s.visible = false; h.userData.slab = s; }
  // more of the town (behind your row and across the street) for the view from above: clones of the kit houses
  const extra = []; { const r = rng(5); for (const zr of [-26, -52, 54, 80]) for (let i = 0; i < 6; i++) { const src = HOUSE[(i + (zr > 0 ? 2 : 0)) % HOUSE.length]; const c = src.clone(); c.position.set(0, 0, 0); c.rotation.y = zr > 30 ? Math.PI : 0; const p = new THREE.Group(); p.position.set(-35 + i * 14 + (r() - 0.5) * 2, 0, zr); p.userData.p0 = p.position.clone(); p.add(c); SA.add(p); extra.push(p); } }
  const allHouses = [...houseP, ...extra];
  houseP.forEach((h, i) => h.userData.lift = h === pivot ? 0 : 0);

  // garden table + breakfast (your front garden; your house at x 0, front wall z 3.5)
  const TX = 1.6, TZ = 5.45;
  const table = new THREE.Group(); table.position.set(TX, 0, TZ); SA.add(table);
  { const wd = M(0xf4efe6, 0.5); mesh(CY(0.52, 0.52, 0.05, 32), wd, 0, 0.75, 0, table); mesh(CY(0.04, 0.05, 0.72, 12), M(0x3a3a40, 0.4, 0.6), 0, 0.37, 0, table); mesh(CY(0.3, 0.3, 0.03, 24), M(0x3a3a40, 0.4, 0.6), 0, 0.015, 0, table);
    const cloth = mesh(CY(0.53, 0.53, 0.012, 32), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#e24a4a'; g.fillRect(i * 32, j * 32, 32, 32); } }), roughness: 0.8 }), 0, 0.782, 0, table); }
  const bowl = mesh(new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.3, side: THREE.DoubleSide }), -0.12, 0.9, 0.12, table);
  const milk = mesh(CY(0.095, 0.095, 0.01, 24), M(0xfaf8f0, 0.3), -0.12, 0.865, 0.12, table);
  const juice = mesh(CY(0.04, 0.035, 0.14, 16), new THREE.MeshPhysicalMaterial({ color: 0xff9a1f, roughness: 0.1, transparent: true, opacity: 0.85 }), 0.22, 0.86, 0.05, table);
  const cerealM = [M(0xe8a23a, 0.6), M(0xd0782a, 0.6), M(0xf2c25a, 0.6)];
  const CER = []; { const r = rng(3); for (let i = 0; i < 46; i++) { const c = mesh(new THREE.TorusGeometry(0.014, 0.007, 6, 10), cerealM[i % 3], 0, 0, 0, SA); c.userData = { o: V3(TX - 0.12 + (r() - 0.5) * 0.14, 0.885 + r() * 0.02, TZ + 0.12 + (r() - 0.5) * 0.14), v: V3(2.8 + r() * 1.0, 0.8 + r() * 1.6, (r() - 0.5) * 0.9), sp: V3(r() * 9, r() * 9, r() * 9), d: r() * 0.12 }; CER.push(c); } }
  const DROPS = []; { const r = rng(4); for (let i = 0; i < 18; i++) { const d = mesh(SP(0.012 + r() * 0.01, 8, 6), M(0xfaf8f0, 0.25), 0, 0, 0, SA); d.userData = { v: V3(2.6 + r() * 1.2, 0.5 + r() * 1.4, (r() - 0.5) * 0.6), d: r() * 0.1 }; DROPS.push(d); } }
  const spoon = mesh(RB(0.02, 0.005, 0.16, 0.002), M(0xd8dce4, 0.2, 0.9), 0, 0, 0, SA);
  // washing line in your garden (runs front-back so the clothes fly out flat like flags)
  const LX = -0.7, LY = 1.95, LZ0 = 4.4, LZ1 = 6.6;
  for (const z of [LZ0, LZ1]) mesh(CY(0.035, 0.04, LY, 10), M(0xe8e8ec, 0.4, 0.5), LX, LY / 2, z, SA);
  mesh(CY(0.006, 0.006, LZ1 - LZ0, 6).rotateX(Math.PI / 2), M(0xf8f8f8, 0.5), LX, LY - 0.03, (LZ0 + LZ1) / 2, SA);
  const CLOTHES = []; { const items = [[0.42, 0.55, '#e24a4a', 'shirt'], [0.34, 0.9, '#3a5fa8', 'jeans'], [0.5, 0.7, '#ffffff', 'sheet'], [0.14, 0.22, '#ffd23f', 'sock'], [0.4, 0.5, '#ff8fb0', 'tee']];
    let z = LZ0 + 0.18; for (const [w, h, c, kind] of items) { const geo = new THREE.PlaneGeometry(w, h, 6, 8).translate(0, -h / 2, 0); geo.rotateY(Math.PI / 2); // plane in the y-z plane, hanging down
      const tex = canvasTex(64, 64, (g) => { g.fillStyle = c; g.fillRect(0, 0, 64, 64); if (kind === 'jeans') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(30, 20, 4, 44); } if (kind === 'shirt' || kind === 'tee') { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(28, 6, 8, 8); } });
      const m = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, SA); const pv = new THREE.Group(); pv.position.set(LX, LY - 0.03, z + w / 2); SA.add(pv); pv.add(m); m.position.set(0, 0, 0);
      m.userData.base = geo.attributes.position.array.slice(); m.userData.h = h; CLOTHES.push(pv); z += w + 0.1; } }
  // trampoline in the neighbour's garden (house at x 14)
  const tramp = new THREE.Group(); SA.add(tramp); const TP0 = V3(9.8, 0, 4.6);
  { const pad = mesh(new THREE.TorusGeometry(1.55, 0.13, 10, 40).rotateX(Math.PI / 2), M(0x2f7de1, 0.5), 0, 0.85, 0, tramp); mesh(CY(1.45, 1.45, 0.02, 40), M(0x15151a, 0.8), 0, 0.8, 0, tramp);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const l = mesh(CY(0.04, 0.04, 0.85, 8), M(0x9aa0a8, 0.3, 0.7), Math.cos(a) * 1.45, 0.42, Math.sin(a) * 1.45, tramp); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(CY(0.02, 0.02, 1.4, 6), M(0x333333, 0.5), Math.cos(a) * 1.55, 1.55, Math.sin(a) * 1.55, tramp); } }
  // our own rolling bins
  const BINS = []; for (const [x, c] of [[5.2, 0x2f5f3f], [5.9, 0x2f4f8f]]) { const b = new THREE.Group(); SA.add(b); mesh(RB(0.6, 1.0, 0.6, 0.06), M(c, 0.6), 0, 0, 0, b); mesh(RB(0.66, 0.08, 0.66, 0.03), M(new THREE.Color(c).multiplyScalar(0.8).getHex(), 0.6), 0, 0.54, 0, b); b.userData.x0 = x; BINS.push(b); }
  // wind streaks + leaves
  const NS = 260, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }), NS); streaks.frustumCulled = false; SA.add(streaks);
  const NL = 220, leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.06), new THREE.MeshStandardMaterial({ color: 0x6a9a3a, roughness: 0.8, side: THREE.DoubleSide }), NL); leaves.frustumCulled = false; SA.add(leaves);
  { const c = new THREE.Color(); const r = rng(14); for (let i = 0; i < NL; i++) { c.setHSL(0.18 + r() * 0.12, 0.6, 0.35 + r() * 0.15); leaves.setColorAt(i, c); } }
  const rS = rng(77); const SD0 = Array.from({ length: Math.max(NS, NL) }, () => [rS(), rS(), rS(), rS()]);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3();
  function windFX(tt, k, cx, cz, span, hmax) { // k 0..1 strength; streaks/leaves in a box around (cx, cz)
    for (let i = 0; i < NS; i++) { const [a, b, c, d] = SD0[i]; const len = 0.6 + 3.5 * k; const u = ((a + tt * (0.25 + 1.6 * k) * (0.7 + d)) % 1); p4.set(cx - span + u * span * 2, 0.2 + b * hmax, cz - span * 0.6 + c * span * 1.2); s4.set(len, 1, 1); q4.identity(); m4.compose(p4, q4, k > 0.02 ? s4 : s4.set(0, 0, 0)); streaks.setMatrixAt(i, m4); }
    streaks.instanceMatrix.needsUpdate = true; streaks.material.opacity = 0.12 + 0.3 * k;
    for (let i = 0; i < NL; i++) { const [a, b, c, d] = SD0[i]; const u = ((a + tt * (0.12 + 0.9 * k) * (0.6 + d)) % 1); p4.set(cx - span + u * span * 2, 0.15 + b * hmax * 0.7 + 0.3 * Math.sin(tt * 3 + i), cz - span * 0.6 + c * span * 1.2); e4.set(tt * 7 * d + i, tt * 5 + i, tt * 6 * b); q4.setFromEuler(e4); s4.setScalar(k > 0.02 ? 1.4 : 0); m4.compose(p4, q4, s4); leaves.setMatrixAt(i, m4); }
    leaves.instanceMatrix.needsUpdate = true; }

  // ================= D: THE EARTH FROM SPACE =================
  const SE = new THREE.Scene(); SE.background = new THREE.Color(0x02040c); const RE = 100;
  const stE = stars(THREE, 9000, 20000, 5); stE.material.size = 2.4; SE.add(stE);
  SE.add(new THREE.HemisphereLight(0x8aa8ff, 0x101830, 0.22)); const sunE = new THREE.DirectionalLight(0xfff2e0, 3.4); sunE.position.set(-600, 150, 60); SE.add(sunE);
  const earthG = makeEarth(THREE, RE, 9); SE.add(earthG); const earthM = earthG.userData.earth;
  // night-side city lights on the normal Earth
  // stopped Earth: one continent around the middle, oceans gathered at both poles (simplified drawing of the non-spinning-Earth model)
  const EW = 2048, EH = 1024; const lr = rng(31); const ph = Array.from({ length: 8 }, () => [lr() * 6.28, 1 + Math.floor(lr() * 5), lr()]);
  const coast = (lon) => { let s = 0; ph.forEach(([p, f, a], i) => s += Math.sin(lon * f + p) * (0.05 + 0.06 * a) / (1 + i * 0.3)); return s; };
  const stopT = canvasTex(EW, EH, (g, w, h) => { const id = g.createImageData(w, h); const r = rng(8);
    for (let y = 0; y < h; y++) { const lat = (0.5 - y / h) * Math.PI; for (let x = 0; x < w; x++) { const lon = x / w * Math.PI * 2; const edge = 0.72 + coast(lon + (lat > 0 ? 0 : 2.1)) + 0.04 * Math.sin(lon * 13 + lat * 9);
      const al = Math.abs(lat); let R, G, B; const n = Math.sin(lon * 7 + lat * 11) * 0.5 + Math.sin(lon * 17 - lat * 23) * 0.3 + Math.sin(lon * 31 + lat * 5) * 0.2;
      if (al < edge) { const dry = al < 0.42 && n > -0.1; if (dry) { R = 205 + 25 * n; G = 170 + 20 * n; B = 112 + 10 * n; } else { R = 78 + 30 * n; G = 132 + 25 * n; B = 62 + 15 * n; } if (al > edge - 0.04) { R = 220; G = 205; B = 160; } }
      else { const d = clamp((al - edge) / 0.5); R = 18 - 10 * d; G = 70 - 30 * d; B = 150 - 30 * d; if (al > 1.38) { R = G = B = 225; } }
      const i4 = (y * w + x) * 4; id.data[i4] = R; id.data[i4 + 1] = G; id.data[i4 + 2] = B; id.data[i4 + 3] = 255; } }
    g.putImageData(id, 0, 0); });
  // reveal order (alphaMap, green channel): bright = early (equator first), dark = late (poles) -> the water drains from the middle toward the poles
  const revT = canvasTex(1024, 512, (g, w, h) => { const id = g.createImageData(w, h); for (let y = 0; y < h; y++) { const lat = (0.5 - y / h) * Math.PI; for (let x = 0; x < w; x++) { const lon = x / w * Math.PI * 2; const vv = clamp(1 - Math.abs(lat) / 1.6 + 0.06 * Math.sin(lon * 9 + lat * 5) + 0.04 * Math.sin(lon * 23)); const i4 = (y * w + x) * 4; id.data[i4] = id.data[i4 + 1] = id.data[i4 + 2] = Math.round(vv * 255); id.data[i4 + 3] = 255; } } g.putImageData(id, 0, 0); });
  revT.colorSpace = THREE.NoColorSpace;
  const stopM = new THREE.MeshStandardMaterial({ map: stopT, alphaMap: revT, alphaTest: 0.999, roughness: 0.85 });
  const stopE = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.0015, 128, 64), stopM); earthG.add(stopE);
  const cloudsE = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.006, 96, 48), new THREE.MeshStandardMaterial({ map: canvasTex(2048, 1024, (g, w, h) => { const r = rng(8); g.clearRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, h * (0.1 + r() * 0.8), 4 + r() * 18, 1.5 + r() * 4, 0, 0, 7); g.fill(); } }), transparent: true, opacity: 0.55, depthWrite: false, roughness: 1 }));
  earthG.add(cloudsE);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.12, 'rgba(255,240,200,0.95)'); gr.addColorStop(0.4, 'rgba(255,200,120,0.25)'); gr.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, fog: false }));
  sunGlow.position.copy(sunE.position).normalize().multiplyScalar(900); sunGlow.scale.setScalar(160); SE.add(sunGlow);
  const camE = new THREE.PerspectiveCamera(40, W / H, 0.5, 50000);
  const catCam = makeCatCam(THREE, 0xf0a040, 0xbfe3ff);
  const faceL = new THREE.PointLight(0xffe2c4, 1.4, 7, 1.3);

  const BUB = [];
  function update(tv0) { let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.2; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.35, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; } return out; }

  // pose: hanging flat in the wind from the mailbox post (body points +x, downwind); k 0 = standing gripping, 1 = flat flag
  const POST = V3(1.9, 1.0, 7.6);
  function flagPose(Q, k, tt, ph = 0) {
    Q.armR.rotation.set(lerp(-1.2, -3.0, k), 0, lerp(0.3, 0.05, k)); Q.armL.rotation.set(lerp(-1.2, -3.0, k), 0, lerp(-0.3, -0.05, k));
    const fl = k * (0.12 * Math.sin(tt * 13 + ph) + 0.06 * Math.sin(tt * 21 + ph));
    Q.legL.rotation.set(fl, 0, -0.08 + 0.12 * k * Math.sin(tt * 17 + ph)); Q.legR.rotation.set(-fl, 0, 0.08 + 0.1 * k * Math.sin(tt * 15 + ph + 1));
    Q.group.rotation.set(0, 0, lerp(1.0, Math.PI / 2 + fl * 0.3, k));
    // place so the hands stay on the post
    Q.group.position.set(0, 0, 0); Q.group.updateMatrixWorld(true); Q.armL.userData.end.getWorldPosition(tv); Q.armR.userData.end.getWorldPosition(tv2); tv.add(tv2).multiplyScalar(0.5);
    Q.group.position.set(POST.x + 0.08 - tv.x, POST.y - tv.y, POST.z + 0.13 - tv.z); }

  function updateS(tt) {
    const out = { tt, env: 0.38, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.3, bloomThreshold: 0.92, bloomRadius: 0.45, vignette: 0.26, dof: 0 };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 48, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sB ? 'A' : tt < sC ? 'B' : tt < sD ? 'C' : 'D';
    const wk = wind(tt); const kw = clamp(wk / 1000);
    stand(P); stand(REP); stand(NEI); MC.headPivot.rotation.set(0, 0, 0); mit.rotation.set(0, 0, 0); mit.visible = true;
    let mm = 'neutral', pos, look, fov = 55, focus = P.head, S = SA, cam = camA;
    if (loc !== 'D') {
      // ---- world state on your street ----
      // breakfast: cereal + milk fly east at the jolt
      const tj = tt - JOLT;
      CER.forEach(c => { const u = c.userData; const t1 = tj - u.d; if (t1 <= 0) { c.position.copy(u.o); c.rotation.copy(new THREE.Euler(u.sp.x, u.sp.y, 0)); c.visible = tt < sB; return; }
        const x = u.o.x + u.v.x * t1, y0 = u.o.y + u.v.y * t1 - 4.9 * t1 * t1, y = Math.max(0.02, y0); c.position.set(y0 < 0.02 ? u.o.x + u.v.x * t1 * 1.15 : x, y, u.o.z + u.v.z * t1); c.rotation.set(u.sp.x + t1 * 9, u.sp.y + t1 * 7, u.sp.z * t1); c.visible = tt < sB && t1 < 1.6; });
      DROPS.forEach(d => { const u = d.userData; const t1 = tj - u.d; d.visible = t1 > 0 && t1 < 0.9 && tt < sB; if (!d.visible) return; d.position.set(TX - 0.12 + u.v.x * t1, Math.max(0.02, 0.88 + u.v.y * t1 - 4.9 * t1 * t1), TZ + 0.12 + u.v.z * t1); });
      const emptied = smooth(JOLT, JOLT + 0.3, tt); milk.scale.set(1, 1, 1); milk.position.y = lerp(0.865, 0.82, emptied); milk.visible = emptied < 0.95;
      table.visible = tt < sB + 6; table.position.x = TX + (tt > T.l4 ? (tt - T.l4) * 3 : 0); table.rotation.z = tt > T.l4 ? -(tt - T.l4) * 2 : 0; table.position.y = tt > T.l4 ? 0.3 * (tt - T.l4) : 0;
      // laundry: hanging -> flat in the wind (+x) and flapping
      const lk = clamp(wk / 45);
      CLOTHES.forEach((pv, i) => { const th = lerp(0.03 * Math.sin(tt * 1.3 + i), Math.PI / 2 - 0.12 + 0.08 * Math.sin(tt * 9 + i), smooth(0, 1, lk)); pv.rotation.set(0, 0, th); pv.visible = tt < T.l5 + 3;
        if (tt > T.l4 + 0.6 + i * 0.25) { const f = tt - (T.l4 + 0.6 + i * 0.25); pv.position.set(LX + f * 9, LY - 0.03 + f * 3, pv.position.z); pv.rotation.x = f * 4; } else pv.position.x = LX, pv.position.y = LY - 0.03;
        const m = pv.children[0], a = m.geometry.attributes.position, b = m.userData.base; for (let j = 0; j < a.count; j++) { const yy = b[j * 3 + 1]; const dd = -yy / m.userData.h; a.array[j * 3] = b[j * 3] + lk * dd * 0.09 * Math.sin(tt * 16 - dd * 7 + i) ; } a.needsUpdate = true; m.geometry.computeVertexNormals(); });
      // trampoline: lifts at hurricane force and flies over the roofs
      const tu = clamp((tt - (T.l4 + 1.7)) / 3.2); tramp.position.set(TP0.x + 14 * tu * tu + 2 * tu, TP0.y + 16 * Math.sin(tu * 1.3) * tu + (tu > 0 ? 0.3 : 0), TP0.z + 1.5 * tu); tramp.rotation.set(0.9 * tu, 0, -2.6 * tu); tramp.visible = tu < 0.999;
      if (tu <= 0 && tt > T.l4) tramp.rotation.z = -0.05 * Math.sin(tt * 18) * kw;
      // bins roll east
      BINS.forEach((b, i) => { const t1 = Math.max(0, tt - (T.l4 + 0.4 + i * 0.3)); b.position.set(b.userData.x0 + 5 * t1 * t1 * 0.5 + 2 * t1, 0.5 + (t1 > 0 ? 0.0 : 0), 7.5 + 0.4 * t1); b.rotation.set(0, 0, t1 > 0 ? -Math.PI / 2 - t1 * 4 : 0); if (t1 > 0) b.position.y = 0.32; b.visible = b.position.x < 60; });
      // trees bend; cars roll; houses leave; the whole town flies
      TREES.forEach((g, i) => { const bend = clamp(wk / 300) * 0.55 + 0.04 * kw * Math.sin(tt * 7 + i); g.rotation.z = -bend; g.visible = !(tt > T.l8 - 0.5 + (i % 5) * 0.2); });
      carP.forEach((p, i) => { const t1 = Math.max(0, tt - (T.l5 + 0.6 + i * 0.35)); p.position.set(p.userData.p0.x + 2.5 * t1 * t1 + 2 * t1, 0.5 * Math.min(1, t1 * 2) * (1 + Math.abs(Math.sin(t1 * 3))), p.userData.p0.z - (p.userData.p0.z < 14 ? Math.min(2.2, 1.2 * t1) : -0.5 * t1)); p.rotation.set(0, 0, -t1 * 3.2); if (t1 <= 0) p.position.y = 0; p.visible = p.position.x < 120; });
      allHouses.forEach((p, i) => { const r0 = (i * 0.618) % 1; const start = p === houseP[HOUSE.indexOf(myHouse)] ? LIFTH : (i < houseP.length ? LIFTH + 0.3 + r0 * 0.9 : sC - 0.6 + r0 * 4.5); const t1 = Math.max(0, tt - start);
        const big = i >= houseP.length; p.position.set(p.userData.p0.x + (big ? 4 : 6) * t1 * t1 + 1.5 * t1, (big ? 1.5 * t1 + 2.2 * t1 * t1 : 0.6 * t1 + 5.5 * t1 * t1) * (0.6 + r0), p.userData.p0.z + 1.0 * t1 * (r0 - 0.5)); p.rotation.set(0.25 * t1 * (r0 - 0.5), 0.3 * t1 * r0, -0.35 * t1 * (0.5 + r0)); if (t1 > 0) p.position.y += 0.05 * Math.sin(tt * 30 + i);
        if (p.userData.slab) p.userData.slab.visible = t1 > 0; });
      windFX(tt, clamp(wk / 260), loc === 'C' ? 5 : 2, loc === 'C' ? 10 : 9, loc === 'C' ? 50 : 16, loc === 'C' ? 30 : 7);
    }

    if (loc === 'A') { // ---- breakfast in your front garden: -10 (cereal), -50 (gale, laundry) ----
      S = SA; cam = camA; out.env = 0.35; out.vignette = 0.28;
      SA.add(P.group); P.group.position.set(TX - 0.05, 0, TZ - 0.62); P.group.rotation.y = 0;
      const jolt = smooth(JOLT, JOLT + 0.12, tt) * (1 - smooth(JOLT + 0.35, JOLT + 0.9, tt));
      const lean = smooth(T.l3 + 0.2, T.l3 + 1.0, tt);
      P.group.rotation.z = -0.32 * jolt + 0.16 * lean + 0.02 * lean * Math.sin(tt * 9); P.group.position.x += 0.12 * jolt - 0.1 * lean;
      // eating, then gripping the table
      const eat = tt < JOLT ? 0.5 + 0.5 * Math.sin(tt * 2.6) : 0;
      P.armR.rotation.set(lerp(-0.6, -1.9, eat), 0, lerp(0.25, -0.35, eat)); P.armL.rotation.set(-0.75, 0, -0.1);
      if (tt > JOLT) { P.armR.rotation.set(-0.85 - 0.3 * jolt, 0, 0.35 + 0.6 * jolt); P.armL.rotation.set(-0.85, 0, -0.25 - 0.5 * jolt); }
      if (tt > T.l3 + 0.2) { P.armL.rotation.set(-0.95, 0, -0.15); P.armR.rotation.set(-0.95, 0, 0.15); }
      P.armR.updateMatrixWorld(true); P.group.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv); spoon.position.copy(tv).add(V3(0, 0.02, 0.06)); spoon.rotation.set(-0.8, 0, 0); spoon.visible = tt < JOLT;
      setFace(P, tt < JOLT ? { brows: 'neutral', eyes: 1.0, mouth: eat > 0.8 ? 'flat' : 'smile', look: [0, 0] } : tt < T.l3 ? { brows: 'up', eyes: 1.45, mouth: 'open', open: 1.3, look: [0.8, -0.2] } : { brows: 'squint', eyes: 0.6, mouth: 'grit', look: [-0.3, 0] });
      if (tt > JOLT + 0.3 && tt < T.l3) P.headPivot.rotation.y = 0.55;
      // Mittens on the table
      SA.add(mit); mit.scale.setScalar(0.85); const ms = smooth(JOLT, JOLT + 0.4, tt) * 0.28; mit.position.set(TX + 0.18 + ms, 0.79, TZ + 0.02); mit.rotation.y = -0.35 + (tt > JOLT ? 0.3 : 0); mit.rotation.z = -0.2 * jolt;
      mm = tt < JOLT ? 'smug' : tt < JOLT + 1.4 ? 'shock' : tt < T.l3 ? 'annoyed' : 'annoyed'; if (tt > T.l3) { MC.headPivot.rotation.y = 0.4; }
      if (tt < T.l3) { const u = clamp((tt - RW) / (T.l3 - RW)); pos = V3(lerp(0.7, 1.0, u), 1.42, lerp(7.85, 7.55, u)); look = V3(TX + 0.15 + 0.25 * smooth(JOLT, JOLT + 0.8, tt), 1.08, TZ - 0.2); fov = lerp(50, 54, u); focus = tt > JOLT && tt < JOLT + 1.2 ? bowl : P.head; }
      else { const u = clamp((tt - T.l3) / (sB - T.l3)); pos = V3(lerp(0.4, 0.1, u), lerp(1.8, 2.0, u), lerp(9.4, 10.0, u)); look = V3(lerp(0.4, 0.3, u), 1.35, 5.2); fov = 56; focus = P.head; }
      SA.add(faceL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.2;
    } else if (loc === 'B') { // ---- your street: -120 (hurricane, trampoline), -260 (cars), the mailbox, -700 (your house leaves), Mittens' stare ----
      S = SA; cam = camA; out.env = 0.35; out.vignette = 0.3; out.sat = lerp(1.15, 1.05, kw); out.shake = 0.004 + 0.006 * kw;
      SA.add(P.group); const fk = smooth(T.l5 + 0.5, T.l5 + 1.6, tt); flagPose(P, fk, tt);
      setFace(P, tt < T.l5 + 0.5 ? { brows: 'worried', eyes: 0.8, mouth: 'grit', look: [-0.4, 0] } : tt < T.l7 ? { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.4, look: [0.5, 0.3] } : { brows: 'worried', eyes: 1.35, mouth: 'open', open: 1.1, look: [-0.6, 0.4] });
      P.headPivot.rotation.z = tt > T.l7 ? -0.5 : 0;
      // Mittens on your ankle
      SA.add(mit); mit.scale.setScalar(0.8); P.group.updateMatrixWorld(true); P.legR.userData.end.getWorldPosition(tv);
      const ck = smooth(T.l5 + 0.8, T.l5 + 1.8, tt);
      mit.position.set(tv.x + lerp(0.15, 0.08, ck), lerp(0, tv.y - 0.2, ck), tv.z + 0.12); mit.rotation.set(0, lerp(-1.1, -Math.PI / 2 + 0.55, ck), lerp(0, Math.PI / 2 - 0.1 + 0.08 * Math.sin(tt * 14), ck) * -1);
      if (ck < 0.05) { mit.position.set(tv.x + 0.25, 0, tv.z + 0.15); mit.rotation.set(0, -1.1, 0); }
      mm = tt < T.l5 ? 'scared' : tt < ZB ? 'shock' : tt < T.l7 ? 'annoyed' : tt < T.ST ? 'shock' : 'stare';
      // the weather reporter on the sidewalk, leaning into the wind
      SA.add(REP.group); const rl = clamp(wk / 260); REP.group.position.set(-3.4 + (tt > T.l5 + 1.2 ? Math.pow(tt - T.l5 - 1.2, 2) * 6 : 0), tt > T.l5 + 1.2 ? Math.min(3, (tt - T.l5 - 1.2) * 2.5) : 0, 9.1); REP.group.rotation.set(0, 0.25, 0.6 * rl + (tt > T.l5 + 1.2 ? -(tt - T.l5 - 1.2) * 5 : 0));
      REP.armR.rotation.set(-1.35, 0, 0.25); REP.armL.rotation.set(-0.2, 0, -0.9 - 0.2 * Math.sin(tt * 10)); REP.legL.rotation.x = 0.5 * rl; REP.legR.rotation.x = -0.15;
      setFace(REP, tt < T.l5 + 1.0 ? { brows: 'up', eyes: 1.1, mouth: 'open', open: 1.1 + 0.4 * Math.sin(tt * 12), look: [0, 0] } : { brows: 'up', eyes: 1.5, mouth: 'o', look: [0.5, 0.4] }); life(REP, tt, 0.4);
      SA.add(mic); REP.group.updateMatrixWorld(true); REP.armR.userData.end.getWorldPosition(tv); mic.position.copy(tv).add(V3(0, 0.06, 0.05)); mic.rotation.set(0.3, 0, 0.2);
      REP.group.visible = REP.group.position.x < 30;
      B2(REP.head, "IT'S JUST A BREEZE!", T.l4 + 0.5, T.l5 + 0.6, 46, 0.55);
      // the neighbour at her gate, watching her trampoline leave
      SA.add(NEI.group); NEI.group.position.set(8.6, 0, 7.3); NEI.group.rotation.set(0, -0.6, 0.18 * rl); NEI.armR.rotation.set(-2.6, 0, 0.3); NEI.armL.rotation.set(-0.3, 0, -0.5);
      setFace(NEI, tt < T.l4 + 1.6 ? { brows: 'worried', eyes: 0.9, mouth: 'flat' } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0.6, 0.8] }); life(NEI, tt, 0.4); NEI.headPivot.rotation.x = -0.35 * smooth(T.l4 + 1.8, T.l4 + 2.6, tt);
      NEI.group.visible = tt < T.l5 + 1.4; if (tt > T.l5 + 0.9) { const f = tt - T.l5 - 0.9; NEI.group.position.x += 0; NEI.group.visible = f < 0.5; }
      B2(NEI.head, 'MY TRAMPOLINE!', T.l4 + 2.2, T.l5 + 0.6, 46, 0.55);
      if (tt < T.l6) { // reporter -> trampoline -> you on the mailbox as the cars roll
        const k1 = smooth(T.l4 + 1.4, T.l4 + 2.3, tt), k2 = smooth(T.l5 - 0.3, T.l5 + 0.8, tt);
        tramp.updateMatrixWorld(true); const ty = Math.min(tramp.position.y + 1, 9), tx = Math.min(tramp.position.x, 16);
        pos = V3(-2.2 + 0.8 * clamp((tt - sB) / 1.5), 1.9, 14.6).lerp(V3(tx - 1.5, 2.6 + ty * 0.3, 18.6), k1).lerp(V3(lerp(0.6, 1.6, clamp((tt - T.l5) / 3.9)), 3.4, 17.6), k2);
        look = V3(-3.2, 1.35, 9.1).lerp(V3(tx, 1.4 + ty * 0.9, 6), k1).lerp(V3(2.8, 1.2, 7.6), k2); fov = 56; focus = k2 > 0.5 ? P.head : k1 > 0.5 ? tramp : REP.head; }
      else if (tt < T.l7) { const u = clamp((tt - T.l6) / (T.l7 - T.l6)); pos = V3(lerp(2.6, 3.0, u), lerp(1.55, 1.45, u), lerp(11.6, 11.0, u)); look = V3(lerp(2.9, 3.3, u), 1.1, 7.6); fov = 56; focus = P.head; }
      else { const u = clamp((tt - T.l7) / (T.ST - T.l7)); pos = V3(lerp(3.0, 3.6, u), lerp(1.6, 2.2, u), lerp(12.0, 14.6, u)); look = V3(lerp(2.8, 2.4, u), lerp(1.6, 3.6, smooth(LIFTH - 0.4, LIFTH + 1.4, tt)), lerp(7.0, 4.0, u)); fov = lerp(56, 62, u); focus = tt > LIFTH && tt < LIFTH + 1.6 ? houseP[HOUSE.indexOf(myHouse)] : P.head; }
      // boom zoom on Mittens holding your ankle
      const zz = smooth(ZB, ZB + 0.12, tt) * (1 - smooth(ZB + 0.6, ZB + 0.72, tt)); out.zoom = zz; if (zz > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(0.15, 0.1, 0.85)), zz); look.lerp(tv, zz); fov = lerp(fov, 34, zz); focus = mit; }
      SA.add(faceL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.3;
    } else if (loc === 'C') { // ---- your town from above: -1,000, faster than a jet ----
      S = SA; cam = camA; out.env = 0.35; out.vignette = 0.3; out.shake = 0.004; out.bloom = 0.25;
      SA.add(P.group); flagPose(P, 1, tt); setFace(P, { brows: 'worried', eyes: 1.4, mouth: 'open', open: 1.3, look: [0, 0.6] });
      SA.add(mit); mit.scale.setScalar(0.8); P.group.updateMatrixWorld(true); P.legR.userData.end.getWorldPosition(tv); mit.position.set(tv.x + 0.08, tv.y - 0.2, tv.z + 0.12); mit.rotation.set(0, -Math.PI / 2 + 0.55, -(Math.PI / 2 - 0.1 + 0.08 * Math.sin(tt * 14))); mm = 'scared';
      const u = easeInOut(clamp((tt - sC) / (sD - sC))); pos = V3(lerp(-22, -28, u), lerp(14, 24, u), lerp(26, 36, u)); look = V3(lerp(6, 14, u), lerp(8, 13, u), lerp(-8, -14, u)); fov = lerp(60, 64, u); focus = extra[8];
      SA.add(faceL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.0;
    } else { // ---- D: the Earth from space: 0 km/h (1 day = 1 year), the oceans run to the poles ----
      S = SE; cam = camE; out.env = 0.25; out.bloom = 0.45; out.bloomThreshold = 0.88; out.exposure = 1.05; out.vignette = 0.3; out.space = true;
      // still turning when we arrive, then it stops
      const st = clamp((tt - sD) / 0.6); earthG.rotation.set(0.38, 2.0 + 0.35 * (st - st * st / 2) * 2, 0.08); cloudsE.rotation.y = 0.2 * (tt - sD);
      const rv = smooth(T.l10 + 0.15, TOT - 0.75, tt); stopM.alphaTest = lerp(0.999, 0.02, rv); stopE.visible = rv > 0.001;
      const u = clamp((tt - sD) / (TOT - sD)); const e = easeOut(u);
      const ang = lerp(1.6, -0.45, u), dist = lerp(260, 500, e); pos = V3(Math.sin(ang) * dist, lerp(90, 140, e), Math.cos(ang) * dist); look = V3(0, lerp(14, 18, e), 0); fov = 40; focus = earthG;
      catCam.update(tt, tt < T.l10 ? 'unimpressed' : 'shock'); out.inset = { scene: catCam.scene, camera: catCam.camera, x: 0.8, y: 0.84, r: 0.13, show: 1 };
    }
    if (loc !== 'D') { setCatFace(mit, mm, 0.55); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1); life(P, tt, 0.3); }
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    // Mittens' stare (B, after your house leaves): lens push-in on his face, silence
    const zs = loc === 'B' && tt > T.ST - 0.05 && tt < STE + 0.1 ? smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(STE - 0.12, STE + 0.05, tt)) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); const lk = cam.position.clone().add(look.clone().sub(pos).normalize().multiplyScalar(cam.position.distanceTo(tv))); cam.lookAt(lk.lerp(tv, zs)); cam.fov = lerp(fov, lerp(22, 17, smooth(T.ST, STE, tt)), zs); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    out.scene = S; out.camera = cam; out.zoom = Math.max(out.zoom || 0, zs); out.focus = zs > 0.5 ? mit : focus; out.loc = loc; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function bubbles(ctx, s) { for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 600, 1250), txt, s.tt - a0, { dur: b - a0, size }); } }
  const NOTES = [[T.l2, T.l3, '\u221210 km/h: LIKE A BUS BRAKING'], [T.l3, sB, 'WIND: 50 km/h (GALE)'], [T.l4, T.l5, 'WIND: 120 km/h = HURRICANE'], [T.l5, T.l7, 'WIND: 260 km/h > CATEGORY 5'], [T.l7, T.ST, 'WIND: 700 km/h > FASTEST TRAIN'], [T.l8, sD, 'WIND: 1,000 km/h > A JET'], [T.l9, T.l10, '1 DAY = 1 YEAR'], [T.l10, 99, 'THE OCEANS FLOW TO THE POLES']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF THE EARTH', size: 104 }, { text: 'STOPPED SPINNING?', size: 112, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.55, y: 0.07 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 1500, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) { if (!s.hold) bubbles(ctx, s); return; }
    const titleOn = t < 2.8; const y0 = titleOn ? 420 : 40;
    const val = Math.round(spin(tt) / 10) * 10; const num = val.toLocaleString('en-US'); const bump = SPIN.some(([k], i) => i > 1 && SPIN[i][1] < SPIN[i - 1][1] && tt > SPIN[i - 1][0] && tt < k + 0.2) ? 1 : 0;
    ctx.save(); ctx.translate(540, y0 + 130); const fsz = 160; ctx.scale(1 + 0.06 * bump, 1 + 0.06 * bump); ctx.textAlign = 'center'; ctx.font = `900 50px ${FONT}`; strokeT(ctx, 'YOUR STREET SPINS AT', 0, -fsz * 0.7, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; const wn = ctx.measureText(num).width; ctx.font = `900 90px ${FONT}`; const wu = ctx.measureText(' km/h').width; const x0 = -(wn + wu) / 2;
    const col = val === 0 ? '#ff5a4a' : '#ffd23f';
    ctx.textAlign = 'left'; ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, num, x0, 30, col, 18); ctx.font = `900 90px ${FONT}`; strokeT(ctx, ' km/h', x0 + wn, 30, col, 12); ctx.restore();
    let lab = null; for (const [a, b, l] of NOTES) if (tt >= a + 0.3 && tt < b) lab = l;
    if (lab && !titleOn) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 46px ${FONT}`; const w = ctx.measureText(lab).width + 52; ctx.fillStyle = 'rgba(20,30,70,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 200, w, 72, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 237); ctx.restore(); }
    if (s.hold) return; bubbles(ctx, s); }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
