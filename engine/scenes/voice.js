import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, RoundedBoxGeometry } from './lib.js';
// Dec 22 episode: "What if your voice was as loud as a jet?"  TYPE RULE CHANGE (one day), counter = WORD n (words said today) + the clock.
// Places: your kitchen (7:00) -> your block from the street -> the street + mum's house 2 km away -> the library -> the park -> the main street (taxis)
// -> karaoke on the town square at sunset -> the whole town from above. Frame 0 = the karaoke end state, then REWIND.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.75, l2: 5.6, l3: 8.6, l4: 12.3, l5: 16.0, l5w: 18.0, l5c: 19.8, l6: 21.9, l7: 25.2, ST: 28.85, l8: 30.5, l9: 34.6 };
const TOT = 37.0; export { TOT, T };
const HOLD = 1.5, RW = 2.7;
const MORNING = 6.05, sB = 6.35, sC = 8.5, sD = 12.2, sE = 14.0, RING_MUM = 15.0, sF = 15.9, BOOMW = 19.85, sG = 21.7, sH = 25.1, TAXI = 25.95, sI = 30.4, sJ = 32.9;
export { MORNING, BOOMW, TAXI };
const ramp = (t, a, b, x, y, e = (u) => u) => lerp(x, y, e(clamp((t - a) / (b - a))));
function words(t) { // words said so far today
  if (t < MORNING) return 0; if (t < T.l3) return 1 + Math.floor(Math.max(0, t - 7.2) * 1.5);
  if (t < T.l4) return 4 + Math.floor(Math.max(0, t - 9.2) * 2.5);
  if (t < T.l5) return Math.round(ramp(t, T.l4, T.l4 + 0.5, 12, 30, easeOut) + Math.max(0, t - 12.8) * 4);
  if (t < T.l6) return Math.round(ramp(t, T.l5, T.l5 + 0.6, 50, 900, easeOut) + Math.max(0, t - 16.6) * 6);
  if (t < T.l7) return Math.round(ramp(t, T.l6, T.l6 + 0.6, 940, 2000, easeOut) + Math.max(0, t - 22.5) * 60);
  if (t < T.l8) return Math.round(ramp(t, T.l7, T.l7 + 0.6, 2200, 6000, easeOut) + Math.max(0, t - 25.8) * 70);
  return Math.round(ramp(t, T.l8, T.l8 + 1.2, 6400, 16000, easeOut) + Math.max(0, t - (T.l8 + 1.2)) * 130);
}
const clock = (t) => t < sB ? '7:00 AM' : t < sD ? '7:05 AM' : t < sF ? '9:30 AM' : t < sG ? '11:40 AM' : t < sH ? '2:15 PM' : t < sI ? '5:30 PM' : '8:15 PM';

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
  const roomL = new THREE.PointLight(0xfff0d8, 0, 30, 1.2); S.add(roomL);
  const stageL = new THREE.SpotLight(0xffe0b0, 0, 40, 0.5, 0.5, 1.2); S.add(stageL, stageL.target);
  const white = M(0xfffaf0, 0.65), dk = M(0x22242a, 0.7), glass = M(0x9fd0ee, 0.12, 0.25), wood = M(0x9a6a40, 0.8), orange = M(0xff7a1a, 0.45), steel = M(0xaab4c0, 0.35, 0.5);

  // ---------- ground + main street (along z at x = 0) ----------
  const grass = mesh(new THREE.PlaneGeometry(4000, 4000), M(0x86b25e, 0.95), 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false; grass.name = 'ground';
  const roadM = M(0x5d606a, 0.92), walkM = M(0xd2c6b4, 0.95);
  for (const x of [0, -150, 150, -300, 300]) { const r = mesh(new THREE.PlaneGeometry(8, 4000), roadM, x, 0.0, 0); r.rotation.x = -Math.PI / 2; r.castShadow = false; r.name = 'road';
    for (const s of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(2.4, 4000), walkM, x + s * 5.2, 0.01, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; } }
  for (const z of [-150, 210, -400, 420]) { const r = mesh(new THREE.PlaneGeometry(4000, 8), roadM, 0, 0.004, z); r.rotation.x = -Math.PI / 2; r.castShadow = false; }
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xf0e0a0 }), 70); for (let i = 0; i < 70; i++) { m4.compose(v.set(0, 0.012, -210 + i * 6), q.setFromEuler(eu.set(-Math.PI / 2, 0, 0)), s3.set(1, 1, 1)); dash.setMatrixAt(i, m4); } S.add(dash);

  // ---------- street houses: 3-storey town houses with balconies (z = -60..90), your block at (-1, 0) is taller ----------
  const WALL = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee, 0xe9c39a, 0xb9dc9a, 0xffc0a0], TRIM = [0x2f6f8f, 0xb5483a, 0x3a5a9a, 0x2f7a5a, 0x6a4a8a, 0xc0603a];
  const houses = []; const HZ = [-60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195];
  const winLit = []; // your block's windows (light up at 'Morning!')
  const SIGNS = ['PANETTERIA', 'CAFÉ NORA', 'FIORI', 'LIBRI', 'GELATERIA', 'FERRAMENTA', 'OTTICA', 'PIZZA LUNA'];
  for (const side of [-1, 1]) HZ.forEach((z, k) => {
    const mine = side < 0 && z === 0; const g = new THREE.Group(); g.position.set(side * 14.5, 0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; S.add(g);
    const fl = mine ? 4 : 3 + ((k + (side > 0 ? 1 : 0)) % 2), hh = fl * 3.1 + 0.4, wid = 12.6;
    const wm = M(mine ? 0xffd47a : WALL[(k * 4 + (side > 0 ? 3 : 0)) % WALL.length], 0.85), tc = M(mine ? 0x2f6f8f : TRIM[(k * 5 + (side > 0 ? 2 : 0)) % TRIM.length], 0.6);
    mesh(BX(wid, hh, 8), wm, 0, hh / 2, 0, g); mesh(BX(wid + 0.5, 0.5, 8.5), M(0xf3ead8, 0.8), 0, hh + 0.2, 0, g);
    mesh(BX(wid, 0.25, 0.3), M(0xf3ead8, 0.8), 0, 3.25, 4.1, g);
    const roofC = M([0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][(k + side + 2) % 4], 0.8); const rf = mesh(BX(wid - 1, 1.4, 6), roofC, 0, hh + 1.1, 0, g); rf.scale.y = 1;
    const wins = [];
    for (let f = 0; f < fl; f++) for (const dx of [-4.2, 0, 4.2]) { const y = 1.5 + f * 3.1; if (f === 0 && dx === 0) continue;
      mesh(BX(1.7, 1.9, 0.12), white, dx, y + 0.1, 4.02, g); const gm = mine ? new THREE.MeshStandardMaterial({ color: 0x9fd0ee, roughness: 0.15, metalness: 0.2, emissive: 0xffc070, emissiveIntensity: 0 }) : glass;
      const gw = mesh(BX(1.4, 1.6, 0.1), gm, dx, y + 0.1, 4.07, g); if (mine) wins.push({ gw, gm, f, dx, y });
      for (const s of [-1, 1]) mesh(BX(0.5, 1.8, 0.08), tc, dx + s * 1.15, y + 0.1, 4.06, g);
      if (f > 0 && dx !== 0) { mesh(BX(2.4, 0.15, 0.9), M(0xe8e0d0, 0.8), dx, y - 0.85, 4.5, g); for (let b = 0; b < 7; b++) mesh(CY(0.025, 0.025, 0.8, 6), dk, dx - 1.1 + b * 0.367, y - 0.4, 4.9, g); mesh(BX(2.4, 0.06, 0.06), dk, dx, y, 4.92, g); } }
    if (mine) winLit.push(...wins);
    mesh(BX(1.4, 2.4, 0.14), tc, 0, 1.2, 4.05, g);
    if (!mine && (k + side) % 2 === 0) { const s = mesh(new THREE.PlaneGeometry(4.6, 0.9), signM(SIGNS[(k + (side > 0 ? 3 : 0)) % SIGNS.length], ['#2f6f8f', '#b5483a', '#2f7a5a', '#6a4a8a'][k % 4], '#fff', 512, 100, 64), -3.9, 2.75, 4.1, g); s.castShadow = false;
      const aw = mesh(BX(3.6, 0.12, 1.4), M([0xe8303a, 0x2fa84a, 0x3a7bd5, 0xffc83a][k % 4], 0.7), 4.2, 2.6, 4.7, g); aw.rotation.x = 0.3; }
    houses.push({ g, side, z, k, mine, hh });
  });
  const myBlock = houses.find(h => h.mine);
  // trees, lamps, parked cars along the street
  const treeG = new THREE.Group(); S.add(treeG); const crownM = M(0x4f9a4a, 0.85);
  for (const side of [-1, 1]) for (let z = -66; z <= 96; z += 12) { if (Math.abs(z) < 7 && side < 0) continue; mesh(CY(0.14, 0.2, 2.6, 8), wood, side * 6.0, 1.3, z + 3, treeG); const c = mesh(SP(1.3, 14, 10), crownM, side * 6.0, 3.3, z + 3, treeG); c.scale.set(1, 1.15, 1); }
  for (const [x, z, c] of [[-3, -24, 0xe84a4a], [3, 22, 0x3a9ad8], [-3, 40, 0xffffff], [3, -38, 0x4ab08a], [-3, 66, 0x8e5bb5]]) { const g = new THREE.Group(); mesh(RB(1.8, 0.8, 4.2, 0.3), M(c, 0.35, 0.2), 0, 0.6, 0, g); mesh(RB(1.6, 0.6, 2.3, 0.24), M(c, 0.35, 0.2), 0, 1.25, -0.2, g); mesh(RB(1.64, 0.3, 2.34, 0.1), M(0x2c4456, 0.12, 0.4), 0, 1.25, -0.2, g); for (const sx of [-0.85, 0.85]) for (const sz of [-1.35, 1.35]) { const w = mesh(CY(0.34, 0.34, 0.24, 14), dk, sx, 0.34, sz, g); w.rotation.z = Math.PI / 2; } g.position.set(x, 0, z); S.add(g); }

  // ---------- town filler (instanced houses) ----------
  const FH = []; { const r = rng(31); for (const sx of [0, -150, 150, -300, 300]) for (const side of [-1, 1]) for (let z = -460; z <= 460; z += 14) { const x = sx + side * 14.5; if (sx === 0 && z > -70 && z < 205) continue; if (Math.abs(z - 210) < 9 || Math.abs(z + 150) < 9 || Math.abs(Math.abs(z) - 410) < 12) continue;
      if (sx === 0 && z < -80 && z > -145) continue; FH.push({ x, z, side, w: 11 + r() * 2, h: 6 + r() * 6, c: WALL[Math.floor(r() * WALL.length)], rc: [0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][Math.floor(r() * 4)] }); } }
  const fBody = new THREE.InstancedMesh(BX(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.85 }), FH.length);
  const fRoof = new THREE.InstancedMesh(BX(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), FH.length);
  { const col = new THREE.Color(); FH.forEach((h, i) => { m4.compose(v.set(h.x, 0, h.z), q.identity(), s3.set(8, h.h, h.w)); fBody.setMatrixAt(i, m4); fBody.setColorAt(i, col.set(h.c)); m4.compose(v.set(h.x, h.h, h.z), q.identity(), s3.set(7, 1.3, h.w - 1)); fRoof.setMatrixAt(i, m4); fRoof.setColorAt(i, col.set(h.rc)); }); }
  fBody.castShadow = fRoof.castShadow = true; fBody.receiveShadow = true; S.add(fBody, fRoof);
  // balcony singers all over town (end state): little people on top of / in front of the filler houses, arms up
  const SPOTS = []; houses.forEach(h => { if (h.z < 75) return; const fl = Math.round((h.hh - 0.4) / 3.1); for (let f2 = 1; f2 < fl; f2++) for (const dx of [-4.2, 4.2]) { h.g.updateMatrixWorld(true); v.set(dx + 0.5 * Math.sin(f2 * 3 + dx), 1.5 + f2 * 3.1 - 0.78, 4.55); h.g.localToWorld(v); SPOTS.push([v.x, v.y, v.z, h.g.rotation.y, 0.95]); } });
  FH.forEach((h, i) => { if (i % 2) return; SPOTS.push([h.x - h.side * 4.6, Math.min(h.h - 1.6, 3.1 + 3.1 * (i % 4 ? 1 : 0)), h.z, h.side < 0 ? Math.PI / 2 : -Math.PI / 2, 1.7]); });
  const NS = Math.min(SPOTS.length, 600); const sBody = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.32, 0.7, 4, 8).translate(0, 0.7, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), NS);
  const sHead = new THREE.InstancedMesh(SP(0.3, 12, 9).translate(0, 1.55, 0), M(0xf1c6a5, 0.6), NS); const sArm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.1, 0.6, 3, 6).translate(0, 0.35, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), NS * 2);
  { const col = new THREE.Color(); const SH = [0xe8303a, 0x3a7bd5, 0xffc83a, 0x2fa84a, 0x8e5bb5, 0xffffff, 0xf28c38, 0x2bb3b1]; for (let i = 0; i < NS; i++) { const c = SH[i % SH.length]; sBody.setColorAt(i, col.set(c)); sArm.setColorAt(i * 2, col); sArm.setColorAt(i * 2 + 1, col); } }
  sBody.frustumCulled = sHead.frustumCulled = sArm.frustumCulled = false; S.add(sBody, sHead, sArm);
  function singers(t, show) { for (let i = 0; i < NS; i++) { const [x, y, z, ry, ss] = SPOTS[i]; const sc2 = show ? ss : 0.0001; const bob = 0.1 * ss * Math.abs(Math.sin(t * 6 + i));
      q.setFromEuler(eu.set(0, ry, 0)); m4.compose(v.set(x, y + bob, z), q, s3.setScalar(sc2)); sBody.setMatrixAt(i, m4); sHead.setMatrixAt(i, m4);
      for (const s of [-1, 1]) { const a = s * (2.6 + 0.3 * Math.sin(t * 7 + i + s)); q.setFromEuler(eu.set(0, ry, a)); const ox = Math.cos(ry) * s * 0.35 * sc2, oz = -Math.sin(ry) * s * 0.35 * sc2; m4.compose(v.set(x + ox, y + bob + 1.15 * sc2, z + oz), q, s3.setScalar(sc2)); sArm.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m4); } }
    sBody.instanceMatrix.needsUpdate = sHead.instanceMatrix.needsUpdate = sArm.instanceMatrix.needsUpdate = true; }
  const FT = []; { const r = rng(77); for (let i = 0; i < 300; i++) { const x = (r() - 0.5) * 900, z = (r() - 0.5) * 900; if (Math.abs(x) < 26 && z > -80 && z < 180) continue; if ([0, -150, 150, -300, 300].some(sx => Math.abs(x - sx) < 22)) continue; FT.push([x, z, 2 + r() * 2.5]); } }
  const trees = new THREE.InstancedMesh(SP(1, 10, 8).translate(0, 2.4, 0), crownM, FT.length); FT.forEach(([x, z, s], i) => { m4.compose(v.set(x, 0, z), q.identity(), s3.set(s, s * 1.2, s)); trees.setMatrixAt(i, m4); }); trees.castShadow = true; S.add(trees);

  // ---------- the park (z = -80 .. -145 on the main street) ----------
  const park = new THREE.Group(); S.add(park);
  { const pg = mesh(new THREE.PlaneGeometry(60, 64), M(0x76b04e, 0.95), 0, 0.02, -112, park); pg.rotation.x = -Math.PI / 2; pg.castShadow = false;
    const path = mesh(new THREE.CircleGeometry(9, 40), M(0xe2cfa8, 0.95), 0, 0.03, -112, park); path.rotation.x = -Math.PI / 2; path.castShadow = false;
    const r = rng(12); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 14 + r() * 14; const x = Math.cos(a) * d, z = -112 + Math.sin(a) * d * 1.1; mesh(CY(0.16, 0.22, 2.6, 8), wood, x, 1.3, z, park); const c = mesh(SP(1.6 + r() * 0.6, 14, 10), M([0x4f9a4a, 0x5aa84e, 0x3f8a46][i % 3], 0.85), x, 3.5, z, park); c.scale.y = 1.15; }
    mesh(CY(1.6, 1.8, 0.8, 24), M(0xd8d0c4, 0.8), 0, 0.4, -112, park); const fw = mesh(CY(1.3, 1.3, 0.1, 24), M(0x6ac0e8, 0.15, 0.2), 0, 0.78, -112, park); fw.castShadow = false; }
  const bench = new THREE.Group(); mesh(RB(2.0, 0.1, 0.55, 0.03), wood, 0, 0.5, 0, bench); mesh(RB(2.0, 0.5, 0.08, 0.03), wood, 0, 0.85, -0.25, bench); for (const sx of [-0.85, 0.85]) mesh(BX(0.08, 0.5, 0.5), dk, sx, 0.25, 0, bench); bench.position.set(-3.5, 0, -100.5); bench.rotation.y = 0.35; S.add(bench);
  // dogs
  function makeDog(c, s, seed) { const g = new THREE.Group(); const m = M(c, 0.75); const body = mesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 10), m, 0, 0.42, 0, g); body.rotation.x = Math.PI / 2;
    const hp = new THREE.Group(); hp.position.set(0, 0.55, 0.3); g.add(hp); mesh(SP(0.15, 14, 10), m, 0, 0.05, 0.03, hp); const sn = mesh(SP(0.08, 10, 8), M(0xfff0dc, 0.7), 0, 0.0, 0.16, hp); sn.scale.set(1, 0.8, 1.3); mesh(SP(0.03, 8, 6), dk, 0, 0.03, 0.25, hp);
    const mo = mesh(SP(0.05, 10, 8), M(0x4a1010, 0.6), 0, -0.05, 0.19, hp); mo.scale.set(1, 0.7, 0.5);
    for (const sx of [-1, 1]) { mesh(SP(0.025, 8, 6), dk, sx * 0.06, 0.1, 0.15, hp); const ear = mesh(SP(0.06, 10, 8), M(new THREE.Color(c).multiplyScalar(0.7).getHex(), 0.8), sx * 0.12, 0.08, -0.02, hp); ear.scale.set(0.5, 1.2, 0.8); }
    const legs = []; for (const sx of [-0.09, 0.09]) for (const sz of [-0.2, 0.2]) { const lp = new THREE.Group(); lp.position.set(sx, 0.36, sz); g.add(lp); mesh(CY(0.04, 0.035, 0.36, 8), m, 0, -0.18, 0, lp); legs.push(lp); }
    const tl = new THREE.Group(); tl.position.set(0, 0.5, -0.3); g.add(tl); const tm = mesh(new THREE.CapsuleGeometry(0.03, 0.22, 3, 8), m, 0, 0.12, 0, tl); tl.rotation.x = -0.7;
    g.scale.setScalar(s); g.userData = { hp, legs, tl, mo, seed }; S.add(g); return g; }
  const DOGC = [0xc8864a, 0x2a2420, 0xf0e6d6, 0x9a6a3a, 0xe8c070, 0x6a5040, 0xd8d0c8, 0xb05a2a, 0x403a3a, 0xf4d4a0, 0x8a7a6a, 0xc8a070, 0x5a3a2a, 0xe0e0e0];
  const dogs = DOGC.map((c, i) => makeDog(c, 0.95 + (i % 4) * 0.2, i));
  // ---------- taxis ----------
  const taxis = []; for (let i = 0; i < 26; i++) { const g = new THREE.Group(); const y = M(0xffc21a, 0.35, 0.15); mesh(RB(1.9, 0.8, 4.4, 0.3), y, 0, 0.62, 0, g); mesh(RB(1.7, 0.62, 2.4, 0.24), y, 0, 1.28, -0.15, g); mesh(RB(1.74, 0.34, 2.44, 0.1), M(0x2c4456, 0.12, 0.4), 0, 1.3, -0.15, g);
    mesh(RB(0.8, 0.26, 0.34, 0.06), signM('TAXI', '#ffffff', '#111', 256, 96, 70), 0, 1.72, -0.15, g); const ch = mesh(BX(1.92, 0.12, 4.0), M(0x222222, 0.6), 0, 0.62, 0, g); ch.scale.y = 0.6;
    for (const sx of [-0.88, 0.88]) for (const sz of [-1.4, 1.4]) { const w = mesh(CY(0.35, 0.35, 0.24, 14), dk, sx, 0.35, sz, g); w.rotation.z = Math.PI / 2; } for (const sx of [-0.6, 0.6]) mesh(BX(0.3, 0.14, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), sx, 0.7, 2.21, g);
    S.add(g); taxis.push(g); }
  // ---------- mum's house (on the other side of town) ----------
  const mumH = new THREE.Group(); mumH.position.set(-150 + 14.5, 0, 120); mumH.rotation.y = -Math.PI / 2; S.add(mumH);
  { const wm = M(0xf7a8b8, 0.85); mesh(BX(12, 9.7, 8), wm, 0, 4.85, 0, mumH); mesh(BX(12.5, 0.5, 8.5), M(0xf3ead8, 0.8), 0, 9.9, 0, mumH); mesh(BX(11, 1.4, 6), M(0xb5503a, 0.8), 0, 10.8, 0, mumH);
    for (let f = 0; f < 3; f++) for (const dx of [-4, 0, 4]) { const y = 1.6 + f * 3.1; mesh(BX(1.7, 1.9, 0.12), white, dx, y, 4.02, mumH); mesh(BX(1.4, 1.6, 0.1), glass, dx, y, 4.07, mumH); for (const s of [-1, 1]) mesh(BX(0.5, 1.8, 0.08), M(0x2f7a5a, 0.6), dx + s * 1.15, y, 4.06, mumH); }
    mesh(BX(3.6, 0.18, 1.5), M(0xe8e0d0, 0.8), 0, 3.85, 4.75, mumH); for (let b = 0; b < 10; b++) mesh(CY(0.025, 0.025, 0.9, 6), dk, -1.7 + b * 0.38, 4.35, 5.45, mumH); mesh(BX(3.6, 0.06, 0.06), dk, 0, 4.8, 5.47, mumH);
    for (const dx of [-1.4, 1.4]) { const pot = mesh(CY(0.2, 0.15, 0.3, 12), M(0xc0603a, 0.8), dx, 4.1, 5.1, mumH); mesh(SP(0.28, 10, 8), M(0xff5a8a, 0.8), dx, 4.45, 5.1, mumH); } }
  // ---------- the town square + karaoke stage (z = 120..175 on the main street) ----------
  const square = new THREE.Group(); S.add(square);
  { const pl = mesh(new THREE.PlaneGeometry(19, 56), M(0xe0cfb0, 0.9), 0, 0.025, 147, square); pl.rotation.x = -Math.PI / 2; pl.castShadow = false;
    const st = mesh(RB(10, 1.0, 6, 0.1), M(0x3a2a4a, 0.7), 0, 0.5, 168, square); mesh(BX(10.4, 0.15, 0.2), M(0xffd23f, 0.5), 0, 1.02, 165, square);
    const back = mesh(new THREE.PlaneGeometry(10, 4.4), signM('KARAOKE', '#d8306a', '#ffffff', 1024, 450, 210), 0, 3.4, 170.9, square); back.rotation.y = Math.PI;
    for (const sx of [-4.2, 4.2]) { const sp = mesh(RB(1.2, 1.8, 1.0, 0.1), dk, sx, 1.9, 167.5, square); mesh(CY(0.38, 0.38, 0.05, 20), M(0x555a66, 0.4, 0.4), sx, 2.1, 167.0, square).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 18; i++) { const b = mesh(SP(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: [0xff5a8a, 0xffd23f, 0x5ad0ff, 0x8aff7a][i % 4], emissive: [0xff5a8a, 0xffd23f, 0x5ad0ff, 0x8aff7a][i % 4], emissiveIntensity: 1.2 }), -9 + i * 1.06, 5.9 + 0.5 * Math.sin(i * 0.9), 166, square); b.castShadow = false; } }
  const micStand = new THREE.Group(); mesh(CY(0.02, 0.02, 1.4, 8), steel, 0, 0.7, 0, micStand); mesh(SP(0.06, 10, 8), dk, 0, 1.45, 0.02, micStand); S.add(micStand);
  // karaoke crowd (in ear defenders)
  const NC = 60; const cBody = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 8).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), NC); const cHead = new THREE.InstancedMesh(SP(0.19, 12, 9).translate(0, 1.5, 0), M(0xf1c6a5, 0.6), NC);
  const cMuff = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.07, 0.36, 3, 8).rotateZ(Math.PI / 2).translate(0, 1.52, 0), orange, NC); const CP = []; { const r = rng(4); const col = new THREE.Color(); for (let i = 0; i < NC; i++) { CP.push([(r() - 0.5) * 16, 150 + r() * 12, r()]); cBody.setColorAt(i, col.set([0xe8303a, 0x3a7bd5, 0xffc83a, 0x2fa84a, 0x8e5bb5, 0xffffff, 0x2bb3b1][i % 7])); cHead.setColorAt(i, col.set([0xf1c6a5, 0xd8a47e, 0xb5835a, 0x8d5a3b][i % 4])); } }
  cBody.frustumCulled = cHead.frustumCulled = cMuff.frustumCulled = false; S.add(cBody, cHead, cMuff);
  function crowd(t, show) { for (let i = 0; i < NC; i++) { const [x, z, p] = CP[i]; const s = show ? 1 : 0.0001; q.setFromEuler(eu.set(0, Math.PI + 0.3 * (p - 0.5), 0)); m4.compose(v.set(x, 0.2 * Math.abs(Math.sin(t * 6 + p * 9)), z), q, s3.setScalar(s)); cBody.setMatrixAt(i, m4); cHead.setMatrixAt(i, m4); cMuff.setMatrixAt(i, m4); }
    cBody.instanceMatrix.needsUpdate = cHead.instanceMatrix.needsUpdate = cMuff.instanceMatrix.needsUpdate = true; }

  // ---------- interiors (far away so they never show outside): the kitchen and the library ----------
  function room(cx, cz, w, d, h, wallC, floorC) { const g = new THREE.Group(); g.position.set(cx, 0, cz); S.add(g);
    const fl = mesh(new THREE.PlaneGeometry(w, d), M(floorC, 0.8), 0, 0, 0, g); fl.rotation.x = -Math.PI / 2; fl.name = 'floor';
    const ce = mesh(new THREE.PlaneGeometry(w, d), M(0xfaf6ee, 0.9), 0, h, 0, g); ce.rotation.x = Math.PI / 2; ce.name = 'ceiling';
    const wm = M(wallC, 0.9); const bw = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, -d / 2, g); bw.name = 'wall';
    const lw = mesh(new THREE.PlaneGeometry(d, h), wm, -w / 2, h / 2, 0, g); lw.rotation.y = Math.PI / 2; const rw = mesh(new THREE.PlaneGeometry(d, h), wm, w / 2, h / 2, 0, g); rw.rotation.y = -Math.PI / 2;
    const fw = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, d / 2, g); fw.rotation.y = Math.PI; return g; }
  const KX = 700, KZ = 0; const kitchen = room(KX, KZ, 8, 7, 3.0, 0xbfe3d6, 0xd8b890);
  { const win = mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(512, 320, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb6f0'); gr.addColorStop(1, '#ffd9b0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff9d7e', '#ffd47a', '#8fd0c4', '#f7a8b8', '#9cc4ee', '#e9c39a', '#b9dc9a'][i]; const bx = i * 75 - 10, bh = 120 + (i * 53) % 90; c.fillRect(bx, h - bh, 70, bh); c.fillStyle = 'rgba(255,240,200,0.9)'; for (let y = h - bh + 15; y < h - 20; y += 34) for (let x = bx + 10; x < bx + 60; x += 24) c.fillRect(x, y, 12, 16); } }) }), 0.6, 1.75, -3.49, kitchen);
    win.castShadow = false; mesh(BX(2.8, 0.12, 0.2), white, 0.6, 0.92, -3.42, kitchen); mesh(BX(0.1, 1.8, 0.1), white, 0.6, 1.75, -3.45, kitchen);
    mesh(RB(3.6, 0.9, 0.7, 0.04), M(0xf6efe0, 0.6), -1.6, 0.45, -3.1, kitchen); mesh(BX(3.6, 0.06, 0.74), M(0x5a5f6a, 0.4), -1.6, 0.93, -3.1, kitchen); mesh(RB(0.9, 2.0, 0.7, 0.06), M(0xeeeeee, 0.35, 0.1), -3.4, 1.0, -3.0, kitchen);
    mesh(RB(3.6, 0.7, 0.4, 0.04), M(0xf6efe0, 0.6), -1.6, 2.2, -3.25, kitchen); const kettle = mesh(SP(0.16, 14, 10), M(0xe8303a, 0.4, 0.2), -2.4, 1.1, -3.1, kitchen);
    for (let i = 0; i < 4; i++) { const pl = mesh(CY(0.13, 0.13, 0.03, 16), M(0xffffff, 0.3), -0.8 + i * 0.3, 2.62, -3.3, kitchen); pl.rotation.x = Math.PI / 2; }
    const fr = mesh(new THREE.PlaneGeometry(0.7, 0.5), signM('KARAOKE 8 PM', '#ffd23f', '#d8306a', 512, 360, 80), 2.6, 1.8, -3.49, kitchen); fr.castShadow = false;
    const lamp = mesh(SP(0.25, 14, 10, 0, 6.3, 0, 1.6), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc070, emissiveIntensity: 0.5 }), 0, 2.6, 0, kitchen); mesh(CY(0.01, 0.01, 0.4, 6), dk, 0, 2.8, 0, kitchen); }
  const table = new THREE.Group(); mesh(RB(2.2, 0.08, 1.2, 0.03), M(0xc89a6a, 0.6), 0, 0.76, 0, table); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(CY(0.04, 0.04, 0.76, 8), wood, sx * 0.95, 0.38, sz * 0.5, table);
  for (const [x, c] of [[-0.55, 0xffffff], [0.55, 0x8fd0c4]]) { const bowl = mesh(SP(0.13, 16, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), M(c, 0.4), x, 0.93, 0.15, table); mesh(CY(0.11, 0.11, 0.01, 14), M(0xffd080, 0.8), x, 0.9, 0.15, table); }
  mesh(CY(0.05, 0.05, 0.12, 12), M(0xe8303a, 0.4), -0.25, 0.86, 0.3, table); const milk = mesh(RB(0.12, 0.26, 0.12, 0.02), M(0xf4f8ff, 0.5), 0.05, 0.93, -0.2, table); table.position.set(KX, 0, KZ - 0.2); S.add(table);
  const chairs = []; for (const sx of [-1, 1]) { const ch = new THREE.Group(); mesh(RB(0.5, 0.06, 0.5, 0.02), wood, 0, 0.48, 0, ch); mesh(RB(0.5, 0.6, 0.05, 0.02), wood, 0, 0.8, -0.23, ch); for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) mesh(CY(0.025, 0.025, 0.48, 6), wood, a, 0.24, b, ch); ch.position.set(KX + sx * 1.05, 0, KZ - 0.2); ch.rotation.y = -sx * Math.PI / 2; S.add(ch); chairs.push(ch); }
  const LX = 700, LZ = 200; const library = room(LX, LZ, 14, 12, 5.0, 0xf0e2c8, 0x9a6a40);
  { const BK = [0xc0392b, 0x2f6f8f, 0x2f7a5a, 0xd8a03a, 0x6a4a8a, 0xe8e0d0, 0x8a3a3a, 0x3a5a9a]; const nb = 900; const books = new THREE.InstancedMesh(BX(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), nb); const col = new THREE.Color(); const r = rng(8); let k = 0;
    const shelf = (x0, z0, ry, len) => { const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry; library.add(g); mesh(BX(len, 4.4, 0.5), M(0x7a4a2a, 0.8), 0, 2.2, -0.05, g);
      for (let row = 0; row < 5; row++) { const y = 0.35 + row * 0.85; mesh(BX(len, 0.06, 0.55), M(0x8a5a32, 0.8), 0, y - 0.03, 0.05, g); let x = -len / 2 + 0.1; while (x < len / 2 - 0.15 && k < nb) { const w = 0.06 + r() * 0.06, h = 0.5 + r() * 0.22; g.updateMatrixWorld(true);
          v.set(x + w / 2, y + h / 2, 0.08).applyMatrix4(g.matrixWorld); q.setFromEuler(eu.set(0, ry, 0)); m4.compose(v, q, s3.set(w, h, 0.4)); books.setMatrixAt(k, m4); books.setColorAt(k, col.set(BK[Math.floor(r() * BK.length)])); k++; x += w + 0.005; } } };
    library.updateMatrixWorld(true); shelf(0, -5.7, 0, 13.5); shelf(-6.7, 0, Math.PI / 2, 11); shelf(6.7, 0, -Math.PI / 2, 11); books.count = k; books.castShadow = true; S.add(books);
    for (let i = 0; i < 4; i++) { const lp = mesh(SP(0.35, 14, 10, 0, 6.3, 0, 1.6), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc070, emissiveIntensity: 0.6 }), -3 + (i % 2) * 6, 4.3, -2 + Math.floor(i / 2) * 4, library); }
    const sg = mesh(new THREE.PlaneGeometry(2.2, 0.6), signM('SILENCE PLEASE', '#2f6f8f', '#fff', 512, 140, 62), 0, 4.65, -5.4, library); sg.castShadow = false; }
  const ltables = []; for (const [x, z] of [[-2.2, -1.0], [2.4, -1.4], [0.2, 2.2]]) { const g = new THREE.Group(); mesh(RB(2.4, 0.08, 1.2, 0.03), M(0xb07a4a, 0.6), 0, 0.76, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(CY(0.04, 0.04, 0.76, 8), wood, sx * 1.05, 0.38, sz * 0.5, g); const lmp = mesh(CY(0.02, 0.02, 0.4, 6), M(0x2f7a5a, 0.5, 0.3), 0.8, 0.98, 0, g); mesh(CY(0.08, 0.16, 0.14, 12), M(0x2f7a5a, 0.5, 0.3), 0.8, 1.2, 0, g); g.position.set(LX + x, 0, LZ + z); S.add(g); ltables.push(g); }
  const bookTower = []; for (let i = 0; i < 7; i++) { const b = mesh(RB(0.36, 0.09, 0.26, 0.01), M([0xc0392b, 0x2f6f8f, 0xd8a03a, 0x2f7a5a, 0x6a4a8a, 0x3a5a9a, 0x8a3a3a][i], 0.7), 0, 0, 0); bookTower.push(b); }
  const quietSign = new THREE.Group(); mesh(CY(0.02, 0.02, 0.6, 6), wood, 0, -0.3, 0, quietSign); mesh(new THREE.PlaneGeometry(0.8, 0.4), signM('QUIET!', '#ffffff', '#c0392b', 512, 256, 150), 0, 0.15, 0, quietSign).castShadow = false; S.add(quietSign);

  // ---------- characters ----------
  const P = makePerson(THREE, { shirt: 0x2bb3b1, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const phone = mesh(RB(0.08, 0.16, 0.015, 0.01), M(0x111318, 0.3), 0, 0, 0); const mic = mesh(CY(0.035, 0.02, 0.22, 10), dk, 0, 0, 0); mesh(SP(0.05, 10, 8), M(0x777777, 0.4, 0.5), 0, 0.13, 0, mic);
  const bag = new THREE.Group(); mesh(RB(0.36, 0.42, 0.2, 0.06), M(0xe8303a, 0.7), 0, 0, 0, bag); S.add(bag);
  function muffs(Q, s = 1, cat = false) { const g = new THREE.Group(); const band = mesh(new THREE.TorusGeometry(0.19 * s, 0.018 * s, 8, 24, Math.PI), orange, 0, 0, 0, g); for (const sx of [-1, 1]) { const c = mesh(CY(0.075 * s, 0.075 * s, 0.07 * s, 16), orange, sx * 0.19 * s, 0, 0, g); c.rotation.z = Math.PI / 2; mesh(CY(0.05 * s, 0.05 * s, 0.072 * s, 12), dk, sx * 0.205 * s, 0, 0, g).rotation.z = Math.PI / 2; }
    if (cat) { g.position.set(0, 0.07, 0.04); } else g.position.set(0, 0.14, 0); Q.add(g); return g; }
  const FM = makePerson(THREE, { shirt: 0x8e5bb5, pants: 0x34405e, hair: 0x1a1a1a, skin: 0xb5835a, seed: 31, hairStyle: 'long', headScale: 1.22 }); S.add(FM.group); const fmMuff = muffs(FM.headPivot, 1);
  const spoon = mesh(CY(0.012, 0.012, 0.22, 6), steel, 0, 0, 0);
  const MUM = makePerson(THREE, { shirt: 0xff8ac0, pants: 0x5a4a6a, hair: 0xd8d8e0, skin: 0xf0c8a8, seed: 88, hairStyle: 'long', headScale: 1.24 }); S.add(MUM.group); const mumPhone = mesh(RB(0.08, 0.16, 0.015, 0.01), M(0x111318, 0.3), 0, 0, 0);
  const LIB = makePerson(THREE, { shirt: 0x2f7a5a, pants: 0x3a3a44, hair: 0x9a9aa4, skin: 0xe8b890, seed: 61, hairStyle: 'short', headScale: 1.24 }); S.add(LIB.group);
  for (const sx of [-1, 1]) { const gl = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16), dk, sx * 0.066, 0.175, 0.17, LIB.headPivot); }
  const RD = [[0xffc83a, 0x3b2416, 0xd8a07a], [0xe8303a, 0xe0a040, 0xf4c4a0], [0x3a7bd5, 0x1a1a1a, 0x8d5a3b]].map(([s, h, k], i) => { const Q = makePerson(THREE, { shirt: s, hair: h, skin: k, seed: 40 + i * 3, hairStyle: i === 1 ? 'long' : 'short', headScale: 1.25 }); S.add(Q.group); return Q; });
  const NBR = [[0xffffff, 0x6a3a1a, 0xf0c8a8], [0x3a7bd5, 0x1a1a1a, 0xb5835a], [0xff6a1a, 0xe8e8ee, 0xe8b890], [0x4caf7a, 0x3b2416, 0x8d5a3b], [0xe84a8a, 0x1a1a1a, 0xd8a07a], [0xffd23f, 0x9a4a1a, 0xf1c6a5]].map(([s, h, k], i) => { const Q = makePerson(THREE, { shirt: s, hair: h, skin: k, seed: 70 + i * 3, hairStyle: i % 2 ? 'long' : 'short', headScale: 1.3 }); S.add(Q.group); return Q; });
  const mit = makeCat(THREE, 0xf0a040); S.add(mit); const MC = mit.userData.cat; const mitMuff = muffs(MC.headPivot, 0.85, true);
  const cc = makeCatCam(THREE, 0xf0a040, 0xd8ecff);

  // ---------- sound rings: expanding glowing shells ----------
  const ringMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { op: { value: 0 }, tint: { value: new THREE.Color(0xfff6c0) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float op; uniform vec3 tint; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0-abs(dot(vN,vV)); float r = smoothstep(0.55,0.97,f); gl_FragColor = vec4(mix(vec3(1.0),tint,r)*1.15, (0.06+0.85*r)*op); }' });
  const RINGS = []; for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, depthWrite: false, fog: false })); r.material.uniforms = { op: { value: 0 } }; r.frustumCulled = false; r.renderOrder = 5; S.add(r); r.name = 'ring'; RINGS.push(r); }
  function rings(tt, list) { let k = 0; for (const [t0, x, y, z, spd, life2, op] of list) { const a = tt - t0; if (a < 0 || a > life2 || k >= RINGS.length) continue; const r = RINGS[k++]; r.visible = true; r.position.set(x, y, z); r.scale.setScalar(0.05 + spd * a); r.material.opacity = Math.min(1, 1.2 * (op ?? 1) * (1 - a / life2) * Math.min(1, a / 0.06)); r.quaternion.copy(cam.quaternion); }
    for (; k < RINGS.length; k++) RINGS[k].visible = false; }

  // ---------- poses ----------
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  function sit(Q) { Q.legL.rotation.x = -1.5; Q.legR.rotation.x = -1.5; Q.group.position.y -= 0.38; }
  function walk(Q, t, k = 1) { const s = Math.sin(t * 8); Q.legL.rotation.x = 0.5 * s * k; Q.legR.rotation.x = -0.5 * s * k; Q.armL.rotation.x = -0.45 * s * k; Q.armR.rotation.x = 0.45 * s * k; Q.group.position.y += 0.04 * Math.abs(Math.cos(t * 8)) * k; }
  const place = (Q, x, z, ry, y = 0) => { Q.group.position.set(x, y, z); Q.group.rotation.y = ry; };
  const handPos = (Q, arm = 'armR', off = [0, 0, 0]) => { Q.group.updateMatrixWorld(true); Q[arm].userData.end.getWorldPosition(tv); return tv.clone().add(v.set(...off)); };
  const mouthPos = (Q) => { Q.group.updateMatrixWorld(true); Q.head.getWorldPosition(tv); return tv.clone(); };

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.25; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.43, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; out.inset = null; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.4, exposure: 1.0, sat: 1.18, contrast: 1.05, voff: 1, bloom: 0.12, bloomThreshold: 0.95, bloomRadius: 0.4, vignette: 0.2, dof: 0, interior: false };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sB ? 'A' : tt < sC ? 'B' : tt < sD ? 'C' : tt < sE ? 'D' : tt < sF ? 'E' : tt < sG ? 'F' : tt < sH ? 'G' : tt < sI ? 'H' : tt < sJ ? 'I' : 'J';
    const indoor = loc === 'A' || loc === 'C' || loc === 'F', sunset = loc === 'I' || loc === 'J', aerial = loc === 'J';
    // ---- defaults ----
    for (const Q of [P, FM, MUM, LIB, ...RD, ...NBR]) stand(Q); FM.group.visible = MUM.group.visible = LIB.group.visible = false; RD.forEach(Q => Q.group.visible = false); NBR.forEach(Q => Q.group.visible = false);
    phone.visible = mic.visible = bag.visible = spoon.visible = mumPhone.visible = quietSign.visible = false; micStand.visible = sunset; mitMuff.visible = false; fmMuff.visible = tt > T.l3 - 0.1;
    dogs.forEach(d => d.visible = false); taxis.forEach(c => c.visible = false); bookTower.forEach(b => b.visible = false);
    crowd(tt, sunset); singers(tt, aerial || (loc === 'I' && tt > T.l8 + 1.6));
    mit.visible = true; mit.position.set(0, 0, 0); mit.rotation.set(0, 0, 0); MC.headPivot.rotation.set(0, 0, 0); mit.scale.setScalar(1.2);
    winLit.forEach(w => { const on = tt > sB + 0.15 + (w.f * 3 + (w.dx + 4.2) / 4.2) * 0.09; w.gm.emissiveIntensity = on ? 1.4 : 0; w.gm.color.set(on ? 0xffe0a0 : 0x9fd0ee); });
    let mm = 'neutral', f = { brows: 'neutral', eyes: 1.1, mouth: 'smile' }, pos, look, fov = 50, focus = P.head, R = [];
    shadowBox(18, 140); roomL.intensity = 0; stageL.intensity = 0;
    // lighting
    const D = sunset ? { zen: 0x4a5ad0, hor: 0xffa070, sun: 0xffb070, si: 2.4, hi: 1.0, fog: 0xffc8a8, el: 0.22 } : tt < sD ? { zen: 0x6aa8f0, hor: 0xffd8b0, sun: 0xffcfa0, si: 2.4, hi: 1.05, fog: 0xffe0c8, el: 0.3 } : { zen: 0x4f9ae8, hor: 0xffe8c8, sun: 0xffe0b8, si: 2.7, hi: 1.1, fog: 0xffead8, el: 0.5 };
    skyU.zen.value.set(D.zen); skyU.hor.value.set(D.hor); sun.color.set(D.sun); sun.intensity = indoor ? 0.6 : D.si; hemi.intensity = D.hi; S.fog.color.set(D.fog); S.fog.near = aerial ? 300 : 90; S.fog.far = aerial ? 1500 : 700;

    if (loc === 'A') { // ---- kitchen, 7:00: breakfast, then 'MORNING!' ----
      out.interior = true; roomL.intensity = 9; roomL.position.set(KX, 2.5, KZ + 1);
      place(P, KX - 0.62, KZ - 0.2, Math.PI / 2 - 0.35); sit(P); P.armR.rotation.set(-1.1, 0, 0.2); P.armL.rotation.set(-0.5, 0, -0.1); f = { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [0.4, 0] };
      const sh = tt > MORNING - 0.1; if (sh) { P.headPivot.rotation.x = -0.25; P.armL.rotation.set(-2.4, 0, -0.5); P.armR.rotation.set(-2.4, 0, 0.5); f = { brows: 'up', eyes: 1.3, mouth: 'open', open: 2.0 }; }
      FM.group.visible = true; place(FM, KX + 0.62, KZ - 0.2, -Math.PI / 2 + 0.35); sit(FM); FM.armR.rotation.set(-1.2, 0, -0.1); spoon.visible = true; spoon.position.copy(handPos(FM, 'armR', [0, 0.08, 0.02])); spoon.rotation.set(0.6, 0, 0);
      setFace(FM, sh ? { brows: 'worried', eyes: 1.5, mouth: 'o', look: [-0.6, 0] } : { brows: 'neutral', eyes: 0.7, mouth: 'flat', look: [0, -0.5] }); if (sh) { FM.group.position.y += 0.08 * Math.max(0, 1 - (tt - MORNING) * 3); FM.headPivot.rotation.z = 0.2; } life(FM, tt, 0.4);
      mit.position.set(KX + 0.05, 0.8, KZ - 0.45); mit.rotation.y = 0.2; mm = sh ? 'shock' : 'sleepy'; if (sh) mit.position.y += 0.25 * Math.max(0, Math.sin(clamp((tt - MORNING) / 0.35) * Math.PI));
      if (sh) for (let i = 0; i < 4; i++) R.push([MORNING + i * 0.22, KX - 0.55, 1.55, KZ - 0.05, 4, 0.9]);
      const a = clamp((tt - RW) / (sB - RW)); pos = V3(KX + lerp(0.4, 0.1, a), lerp(1.85, 1.75, a), KZ + lerp(3.0, 2.6, a)); look = V3(KX - 0.1, 1.05, KZ - 0.4); fov = 50;
      B2(P.head, 'MORNING!', MORNING - 0.05, sB, 58, 0.5); if (sh) out.shake = 0.16 * (1 - clamp((tt - MORNING) / 0.3)); }
    else if (loc === 'B') { // ---- your block from the street: every window lights up, neighbours lean out ----
      const g = myBlock.g; const L = (dx, y, dz = 4.5) => { v.set(dx, y, dz); g.localToWorld(v); return v.clone(); };
      NBR.forEach((Q, i) => { const w = [[-4.2, 3], [4.2, 3], [-4.2, 2], [4.2, 1], [-4.2, 1], [4.2, 2]][i]; const p = L(w[0], 0.25 + w[1] * 3.1, 4.65); const on = tt > sB + 0.35 + i * 0.12; Q.group.visible = on; place(Q, p.x, p.z, g.rotation.y, p.y - 0.75);
        Q.armL.rotation.set(-1.0, 0, -0.4); Q.armR.rotation.set(-1.0 - (i % 2) * 1.3, 0, 0.4); setFace(Q, { brows: i % 2 ? 'angry' : 'worried', eyes: 1.3, mouth: i % 3 ? 'open' : 'o' }); life(Q, tt, 0.5); });
      P.group.visible = true; const pp = L(0, 0, 5.6); place(P, pp.x + 0.3, pp.z + 0.5, -Math.PI / 2 + 0.4); P.armL.rotation.set(-2.4, 0, -0.5); P.armR.rotation.set(-2.4, 0, 0.5); f = { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.6 };
      mit.position.set(pp.x + 1.1, 0, pp.z + 0.1); mit.rotation.y = -1.4; mm = 'scared';
      for (let i = 0; i < 6; i++) R.push([sB - 0.3 + i * 0.3, pp.x + 0.3, 1.7, pp.z + 0.5, 8, 1.4]);
      const a = clamp((tt - sB) / (sC - sB)); pos = V3(lerp(2.0, 2.6, a), lerp(2.6, 3.4, a), lerp(8.2, 9.4, a)); look = V3(-10.5, lerp(5.5, 6.2, a), 0); fov = 56; focus = myBlock.g; out.voff = 0.4;
      B2(NBR[0].head, 'WHAT?!', sB + 0.5, sC, 48, 0.45); B2(NBR[3].head, "IT'S 7 AM!", sB + 0.9, sC, 44, 0.45); }
    else if (loc === 'C') { // ---- kitchen: your flatmate in ear defenders ----
      out.interior = true; roomL.intensity = 9; roomL.position.set(KX, 2.5, KZ + 1);
      place(P, KX - 0.62, KZ - 0.2, Math.PI / 2 - 0.35); sit(P); const talk = Math.sin(tt * 9) > 0; P.armR.rotation.set(-1.0 - 0.2 * Math.sin(tt * 4), 0, 0.2); P.armL.rotation.set(-0.6, 0, -0.2); f = { brows: 'up', eyes: 1.0, mouth: talk ? 'open' : 'smile', open: 1.1, look: [0.6, 0] };
      FM.group.visible = true; place(FM, KX + 0.62, KZ - 0.2, -Math.PI / 2 + 0.25); sit(FM); const u = (tt * 1.2) % 1; FM.armR.rotation.set(-1.0 - 0.5 * Math.sin(u * 6.28), 0, -0.1); spoon.visible = true; spoon.position.copy(handPos(FM, 'armR', [0, 0.08, 0.02])); spoon.rotation.set(0.6, 0, 0);
      setFace(FM, { brows: 'neutral', eyes: 0.55, mouth: 'flat', look: [-0.3, -0.2] }); life(FM, tt, 0.3);
      mit.position.set(KX + 0.15, 0.8, KZ - 0.4); mit.rotation.y = -0.3; mm = 'annoyed'; MC.ears.forEach((e, i) => e.rotation.z = (i ? -1 : 1) * 1.1); mitMuff.visible = false;
      for (let i = 0; i < 5; i++) R.push([sC + 0.6 + i * 0.75, KX - 0.55, 1.55, KZ - 0.05, 3, 0.7, 0.7]);
      const a = clamp((tt - sC) / (sD - sC)); pos = V3(KX + lerp(1.0, 0.9, a), lerp(1.55, 1.5, a), KZ + lerp(1.9, 1.6, a)); look = V3(KX + 0.4, 1.15, KZ - 0.3); fov = 46; focus = FM.head;
      B2(P.head, 'PASS THE MILK', sC + 1.6, sC + 3.0, 42, 0.5); }
    else if (loc === 'D') { // ---- the street: 'HI MUM!' on the phone ----
      place(P, -6.0, 8.5, 0.5); walk(P, tt, 0.3); P.armR.rotation.set(-2.2, 0, 0.75); phone.visible = true; phone.position.copy(handPos(P, 'armR', [0, 0.08, 0.04])); phone.rotation.set(0, 0.5, 0); P.headPivot.rotation.z = 0.15;
      f = { brows: 'up', eyes: 1.1, mouth: Math.sin(tt * 9) > 0 ? 'open' : 'smile', open: 1.4 }; mit.position.set(-5.2, 0, 8.2); mit.rotation.y = -0.4; mm = 'unimpressed';
      for (let i = 0; i < 5; i++) R.push([sD + 0.3 + i * 0.35, -6.0, 1.7, 8.5, 6, 1.2, 0.9]);
      const a = clamp((tt - sD) / (sE - sD)); pos = V3(lerp(-3.2, -3.4, a), lerp(1.7, 1.75, a), lerp(12.6, 12.0, a)); look = V3(-6.3, 1.3, 8.0); fov = 46;
      B2(P.head, 'HI MUM!', sD + 0.3, sE, 52, 0.5); }
    else if (loc === 'E') { // ---- mum's balcony, 2 km away: phone first, then the real voice 6 s later ----
      MUM.group.visible = true; v.set(0, 4.0, 5.1); mumH.localToWorld(v); const mp = v.clone(); place(MUM, mp.x, mp.z, mumH.rotation.y, mp.y - 0.06);
      const hit = tt > RING_MUM; MUM.armR.rotation.set(-2.2, 0, 0.75); mumPhone.visible = true; mumPhone.position.copy(handPos(MUM, 'armR', [0, 0.08, 0.04])); mumPhone.rotation.set(0, mumH.rotation.y, 0);
      setFace(MUM, hit ? { brows: 'up', eyes: 1.5, mouth: 'o', look: [-0.8, 0] } : { brows: 'neutral', eyes: 1.0, mouth: 'smile' }); if (hit) { MUM.headPivot.rotation.y = 0.8; MUM.group.position.y += 0.06 * Math.max(0, 1 - (tt - RING_MUM) * 3); } life(MUM, tt, 0.4);
      // the real voice rolls across town toward her
      R.push([RING_MUM - 2.6, -6, 1.7, 8.5, 68, 3.4, 1], [RING_MUM - 2.25, -6, 1.7, 8.5, 68, 3.4, 0.8]);
      P.group.visible = false; mit.visible = false;
      const a = clamp((tt - sE) / (sF - sE)); pos = V3(mp.x - lerp(4.6, 4.0, a), mp.y + lerp(1.3, 1.1, a), mp.z + lerp(3.6, 3.2, a)); look = V3(mp.x + 0.6, mp.y + 0.7, mp.z - 0.8); fov = 50; focus = MUM.head; out.voff = 0.6; shadowBox(30, 200);
      B2(MUM.head, 'HELLO, DEAR!', sE + 0.1, RING_MUM - 0.1, 44, 0.5); B2(MUM.head, '...AND AGAIN?!', RING_MUM + 0.1, sF, 44, 0.5); if (hit) out.shake = 0.08 * (1 - clamp((tt - RING_MUM) / 0.4)); }
    else if (loc === 'F') { // ---- the library: you whisper, it's louder than a chainsaw ----
      out.interior = true; roomL.intensity = 16; roomL.position.set(LX, 4.2, LZ + 2);
      const tb = ltables[2].position; place(P, tb.x - 0.2, tb.z + 0.85, Math.PI); sit(P); P.armL.rotation.set(-1.2, 0, -0.1); P.armR.rotation.set(-1.2, 0, 0.1);
      const wsp = tt > T.l5w && tt < BOOMW; const boom = tt > BOOMW; if (boom) P.headPivot.rotation.y = 1.1; f = wsp ? { brows: 'up', eyes: 0.9, mouth: 'o', look: [0, 0] } : boom ? { brows: 'worried', eyes: 1.4, mouth: 'grit' } : { brows: 'neutral', eyes: 1.0, mouth: 'smile' }; if (wsp) { P.armR.rotation.set(-2.6, 0, 0.6); P.headPivot.rotation.x = 0.1; }
      bag.visible = true; bag.position.set(tb.x + 0.6, 0.7, tb.z + 1.0); mit.position.set(tb.x + 0.6, 0.85, tb.z + 1.02); mit.rotation.y = Math.PI + 0.3; mit.scale.setScalar(0.95); mitMuff.visible = true; mm = boom ? 'unimpressed' : 'neutral';
      RD.forEach((Q, i) => { Q.group.visible = true; const t2 = ltables[i === 2 ? 1 : 0].position; const sx = i === 1 ? 0.6 : -0.6; place(Q, t2.x + sx, t2.z + (i === 2 ? -0.85 : 0.85), i === 2 ? 0 : Math.PI); sit(Q); Q.armL.rotation.set(-1.1, 0, -0.1); Q.armR.rotation.set(-1.1, 0, 0.1);
        if (boom) { const b = clamp((tt - BOOMW) / 0.25); Q.group.position.y += 0.35 * Math.sin(b * Math.PI) ; Q.armL.rotation.set(-2.8, 0, -0.6); Q.armR.rotation.set(-2.8, 0, 0.6); setFace(Q, { brows: 'up', eyes: 1.6, mouth: 'open', open: 2 }); } else setFace(Q, { brows: 'neutral', eyes: 0.8, mouth: 'flat', look: [0, -0.7] }); Q.headPivot.rotation.x = boom ? -0.2 : 0.35; life(Q, tt, 0.3); });
      LIB.group.visible = true; place(LIB, LX + 2.3, LZ - 0.2, -2.0); if (boom) { quietSign.visible = true; LIB.armR.rotation.set(-2.9, 0, 0.3); quietSign.position.copy(handPos(LIB, 'armR', [0, 0.3, 0])); quietSign.rotation.set(0, LIB.group.rotation.y + Math.PI, 0); setFace(LIB, { brows: 'angry', eyes: 1.2, mouth: 'open', open: 1.6 }); } else setFace(LIB, { brows: 'neutral', eyes: 0.9, mouth: 'flat' }); life(LIB, tt, 0.4);
      const t1 = ltables[1].position; bookTower.forEach((b, i) => { b.visible = true; const fall = boom ? clamp((tt - BOOMW - i * 0.03) / 0.5) : 0; b.position.set(t1.x - 0.6 + fall * (0.4 + i * 0.22), Math.max(0.05, 0.85 + i * 0.095 - fall * fall * (0.8 + i * 0.1)), t1.z + 0.1 + fall * 0.3 * (i % 2 ? 1 : -1)); b.rotation.set(fall * 1.2 * (i % 2 ? 1 : -1), i * 0.15, fall * (1 + i * 0.4)); });
      if (wsp) R.push([T.l5w + 0.3, tb.x - 0.2, 1.3, tb.z + 0.85, 2, 1.4, 0.35]); if (boom) for (let i = 0; i < 4; i++) R.push([BOOMW + i * 0.2, tb.x - 0.2, 1.3, tb.z + 0.85, 6, 1.0, 1]);
      if (tt < T.l5w) { const a = clamp((tt - sF) / (T.l5w - sF)); pos = V3(LX + lerp(4.5, 4.0, a), lerp(3.2, 3.0, a), LZ + lerp(5.3, 5.0, a)); look = V3(LX - 0.5, 1.0, LZ + 0.2); fov = 55; }
      else if (!boom) { const a = clamp((tt - T.l5w) / (BOOMW - T.l5w)); P.group.updateMatrixWorld(true); P.head.getWorldPosition(tv); pos = V3(tv.x + lerp(1.0, 0.75, a), tv.y + 0.05, tv.z - lerp(1.6, 1.15, a)); look = tv.clone().add(v.set(0.2, -0.1, 0)); fov = 40; out.vignette = 0.45; }
      else { const a = clamp((tt - BOOMW) / (sG - BOOMW)); pos = V3(LX + lerp(4.4, 4.8, a), lerp(3.1, 3.3, a), LZ + lerp(5.3, 5.6, a)); look = V3(LX + 0.7, 1.0, LZ + 0.6); fov = 66; out.shake = 0.18 * (1 - clamp((tt - BOOMW) / 0.35)); }
      B2(LIB.head, 'SHHH!', sF + 0.8, T.l5w - 0.2, 46, 0.5); B2(RD[1].head, 'IT\u2019S GIVING JET ENGINE', BOOMW + 0.4, sG, 38, 0.45); }
    else if (loc === 'G') { // ---- the park: every dog in town answers ----
      place(P, -3.0, -100.0, Math.PI - 0.1); P.armR.rotation.set(-1.2, 0, 0.3); f = { brows: 'up', eyes: 1.3, mouth: tt < sG + 1.0 ? 'open' : 'o', open: 1.2, look: [0, 0] };
      mit.position.set(-3.9, 0.55, -100.7); mit.rotation.y = Math.PI - 0.3; const scared = tt > sG + 1.4; mm = scared ? (tt > sG + 2.6 ? 'smug' : 'scared') : 'happy'; if (tt > sG + 2.6) { P.group.updateMatrixWorld(true); P.head.getWorldPosition(tv); mit.position.set(tv.x, tv.y + 0.22, tv.z - 0.05); mit.rotation.y = Math.PI; mit.scale.setScalar(0.8); }
      dogs.forEach((d, i) => { d.visible = true; const a0 = i * 2.39, d0 = 22 + (i % 5) * 4; const arr = sG + 0.3 + (i % 7) * 0.12; const u = clamp((tt - arr) / 1.3, 0, 1); const ex = -3.0 + Math.cos(a0) * (2.4 + (i % 3) * 0.9), ez = -100.0 + Math.sin(a0) * (2.0 + (i % 3) * 0.8) - 2.6;
        const sx = -3 + Math.cos(a0) * d0, sz = -100 + Math.sin(a0) * d0 - 4; const e = easeOut(u); d.position.set(lerp(sx, ex, e), 0, lerp(sz, ez, e)); d.rotation.y = u < 1 ? Math.atan2(ex - sx, ez - sz) : Math.atan2(-3 - ex, -100 - ez);
        const U = d.userData; const run = u > 0 && u < 1; U.legs.forEach((l, j) => l.rotation.x = run ? 0.8 * Math.sin(tt * 16 + j * 1.6 + i) : 0); U.tl.rotation.z = 0.6 * Math.sin(tt * 14 + i); const howl = !run && Math.sin(tt * 2 + i) > -0.3; U.hp.rotation.x = howl ? -0.9 : 0; U.mo.scale.y = howl ? 1.3 : 0.7; });
      for (let i = 0; i < 5; i++) R.push([sG + 0.2 + i * 0.35, -3.0, 1.7, -100, 10, 1.5, 0.9]);
      const a = clamp((tt - sG) / (sH - sG)); pos = V3(lerp(1.5, 2.5, a), lerp(2.6, 4.2, a), lerp(-95.0, -94.0, a)); look = V3(-3.2, 0.7, -101.5); fov = 50; focus = P.head; shadowBox(30, 160);
      B2(P.head, 'GOOD BOY?', sG + 0.1, sG + 1.4, 46, 0.5); }
    else if (loc === 'H') { // ---- main street: 'TAXI!' -> every taxi in town stops. Then Mittens' stare ----
      place(P, -5.6, 20, Math.PI / 2 + 0.25); const shout = tt > TAXI - 0.2; if (shout) { P.armR.rotation.set(-2.9, 0, 0.35); f = { brows: 'up', eyes: 1.2, mouth: 'open', open: 2.0 }; } else { f = { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0.5, 0] }; }
      if (tt > TAXI + 2.0) f = { brows: 'worried', eyes: 1.3, mouth: 'flat', look: [0.6, 0] };
      mit.position.set(-5.0, 0.0, 21.3); mit.rotation.y = 0.9; mm = tt < TAXI + 0.4 ? 'neutral' : tt < T.ST ? 'unimpressed' : 'stare';
      taxis.forEach((c, i) => { c.visible = true; const lane = i % 2 ? 1.8 : -1.8, slot = Math.floor(i / 2); const dir = slot % 2 ? -1 : 1; const zEnd = 20 + dir * (3 + Math.floor(slot / 2) * 5.0) * (slot === 0 ? 0 : 1) + (slot === 0 ? (lane > 0 ? 0 : -1) : 0);
        const arr = TAXI + 0.4 + slot * 0.16; const u = clamp((tt - (arr - 1.4)) / 1.4); const zS = zEnd - dir * 90; const z = lerp(zS, zEnd, easeOut(u)); c.position.set(lane, 0, z); c.rotation.y = dir > 0 ? 0 : Math.PI; if (u < 0.02) c.visible = false; });
      if (shout) for (let i = 0; i < 5; i++) R.push([TAXI - 0.1 + i * 0.3, -5.6, 1.9, 20, 14, 1.6, 1]);
      const a = clamp((tt - sH) / (T.ST - sH)); pos = V3(lerp(1.5, 3.5, a), lerp(3.0, 9.5, a), lerp(27, 33, a)); look = V3(-3.0, 0.8, 18.5); fov = 52; focus = P.head; shadowBox(40, 200);
      B2(P.head, 'TAXI!', TAXI - 0.2, TAXI + 1.2, 64, 0.5); }
    else if (loc === 'I') { // ---- karaoke on the town square at sunset ----
      place(P, 0, 168, Math.PI, 1.0); P.armR.rotation.set(-2.0, 0, 0.55); P.armL.rotation.set(-2.6, 0, -0.6); mic.visible = true; mic.position.copy(handPos(P, 'armR', [0, 0.1, -0.02])); mic.rotation.set(-0.5, 0, 0); f = { brows: 'up', eyes: 0.6, mouth: 'open', open: 2.0 }; P.headPivot.rotation.x = -0.25;
      micStand.position.set(1.2, 1.0, 166.5); mit.position.set(-4.2, 2.8, 167.4); mit.rotation.y = Math.PI; mitMuff.visible = true; mm = 'smug';
      stageL.intensity = 260; stageL.position.set(0, 9, 158); stageL.target.position.set(0, 1.5, 168); stageL.target.updateMatrixWorld();
      for (let i = 0; i < 9; i++) R.push([T.l8 - 0.3 + i * 0.35, 0, 2.6, 168, 9, 1.8, 0.9]);
      const a = clamp((tt - sI) / (sJ - sI)); pos = V3(lerp(-1.5, -2.0, a), lerp(3.2, 4.0, a), lerp(156.0, 153.0, a)); look = V3(0, 2.6, 168); fov = 44; focus = P.head; shadowBox(40, 200);
      B2(P.head, '\u266A LAAA \u266A', T.l8 + 1.0, sJ, 52, 0.55); }
    else { // ---- J: the whole town from above, singing back ----
      place(P, 0, 168, Math.PI, 1.0); P.armR.rotation.set(-2.0, 0, 0.55); P.armL.rotation.set(-2.6, 0, -0.6); mic.visible = true; mic.position.copy(handPos(P, 'armR', [0, 0.1, -0.02])); f = { brows: 'up', eyes: 0.6, mouth: 'open', open: 2.0 };
      micStand.position.set(1.2, 1.0, 166.5); mit.position.set(-4.2, 2.8, 167.4); mit.rotation.y = Math.PI; mitMuff.visible = true; mm = 'smug'; stageL.intensity = 260; stageL.position.set(0, 9, 158); stageL.target.position.set(0, 1.5, 168); stageL.target.updateMatrixWorld();
      const pr = (tt - sJ); for (let i = 0; i < 8; i++) { const t0 = sJ + Math.floor(pr / 0.4) * 0.4 - i * 0.4; R.push([t0, 0, 2.6, 168, 14, 3.0, 1]); }
      const k = easeInOut(clamp((tt - sJ) / 3.8)); pos = V3(lerp(-3, -12, k), lerp(5.5, 20, k), lerp(152, 132, k)); look = V3(lerp(0, 0, k), lerp(2.8, 6, k), lerp(168, 175, k)); fov = 50; focus = P.head; shadowBox(80, 400); out.vignette = 0.15;
      cc.update(VT, 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.76, r: 0.13, show: smooth(sJ + 0.8, sJ + 1.1, tt), ring: '#ffd23f' }; }

    setFace(P, f); life(P, tt, 0.35);
    setCatFace(mit, mm, 0.6); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    if (loc === 'C') MC.ears.forEach((e, i) => e.rotation.z = (i ? -1 : 1) * 1.0);
    // camera + Mittens' stare
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look); const zs = tt > T.ST - 0.05 && tt < sI ? smooth(T.ST - 0.05, T.ST + 0.25, tt) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); mit.getWorldPosition(tv); tv.y += 0.5; const u = smooth(T.ST, sI, tt), dd = lerp(2.2, 1.5, u); const dir = V3(0.9, 0.2, 0.6).normalize(); cam.position.lerp(tv.clone().add(dir.multiplyScalar(dd)), zs); cam.lookAt(look.clone().lerp(tv, zs)); cam.fov = lerp(fov, 32, zs); out.shake = 0; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); rings(tt, R);
    sun.target.position.set(look.x, 0, look.z); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).add(v.set(0.55, aerial ? 0.6 : D.el + 0.15, 0.7).normalize().multiplyScalar(aerial ? 500 : 80));
    (zs > 0.5 ? mit : P.head).getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(cam.position).sub(tv).normalize().multiplyScalar(1.6)).add(v.set(0, 0.3, 0)); faceL.intensity = aerial ? 0 : 1.3;
    out.scene = S; out.camera = cam; out.zoom = zs; out.focus = zs > 0.5 ? mit : focus; out.loc = loc; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const N0 = (n) => Math.round(n).toLocaleString('en-US');
  const LAB = t => t < MORNING ? 'TALKING: 60 dB \u00b7 YOU: 140 dB' : t < sC ? 'THE WHOLE BUILDING: AWAKE' : t < sD ? 'UNDER 10 m: 120 dB = PAIN' : t < RING_MUM - 0.3 ? 'MUM LIVES 2 km AWAY' : t < sF ? '2 km AWAY: 6 s LATER' : t < T.l5c ? 'A WHISPER: 30 dB' : t < sG ? 'YOUR WHISPER: 110 dB' : t < sH ? 'HEARD 3 km AWAY' : t < sI ? 'EVERY TAXI IN TOWN' : 'AVERAGE DAY: 16,000 WORDS';
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOUR VOICE WAS', size: 92 }, { text: 'AS LOUD AS A JET?', size: 112, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.65, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 340, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) return; const titleOn = t < 2.9; const y0 = titleOn ? 420 : 40; const n = words(tt); const bump = n !== words(Math.max(RW, tt - 0.12)) ? 1 : 0;
    ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 125); const big = N0(n); const fsz = 140; ctx.scale(1 + 0.08 * bump, 1 + 0.08 * bump); ctx.font = `900 64px ${FONT}`; strokeT(ctx, 'WORD', 0, -fsz * 0.78, '#ffffff', 12); ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, big, 0, 18, '#ffd23f', 18); ctx.restore();
    ctx.font = `900 58px ${FONT}`; strokeT(ctx, clock(tt), 540, y0 + 222, '#ffffff', 11);
    if (!titleOn) { const lab = LAB(tt); ctx.shadowBlur = 0; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 48; ctx.fillStyle = 'rgba(200,50,100,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 258, w, 64, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 291); }
    ctx.restore();
    if (s.hold) return; for (const [o, txt, a, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 520, 1500), txt, tt - a, { dur: b - a, size }); } }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
