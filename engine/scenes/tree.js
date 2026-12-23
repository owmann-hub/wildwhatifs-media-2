import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, RoundedBoxGeometry } from './lib.js';
// Dec 23 episode: "What if a tree grew in your bedroom?"  TYPE TIME-LAPSE, counter = TREE AGE (+ its height).
// Princess tree (Paulownia tomentosa): up to 4.6 m a year (UT AgResearch / NC State), leaves up to 66 cm, 15 m by year 10, seeds from year 8-10, 20 million a year (USDA Silvics).
// Places: your ground-floor bedroom (day 1, month 4) -> your house from the street (months 7, 9) -> the bedroom in autumn (year 1)
// -> the street, wide (year 2) -> the neighbour's garden (year 6) -> the town from above (year 10). Frame 0 = the year-10 end state, then REWIND.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.7, l2: 5.35, l3: 8.0, l4: 10.6, l5: 13.9, l6: 17.1, l7: 19.8, l8: 21.9, l9: 25.0, ST: 28.3, l10: 30.0 };
const TOT = 33.6; export { TOT, T };
const HOLD = 1.5, RW = 2.7;
const SPROUT = 6.3, sB = 10.6, sC = 17.1, sD = 19.8, sE = 21.9, sF = 25.0, ROOTS = 23.0, STE = 29.9;
const AGEK = [[0, 0], [SPROUT, 1 / 365], [T.l3, 4 / 12], [T.l4, 7 / 12], [T.l5, 9 / 12], [T.l6, 1.0], [T.l7, 2.0], [T.l8, 6.0], [T.l9, 10.0], [TOT + 0.01, 14.0]];
function age(t) { if (t < SPROUT) return 0; for (let i = 1; i < AGEK.length - 1; i++) { const [k0, a0] = AGEK[i], [k1, a1] = AGEK[i + 1]; if (t < k1) { const st = i === 1 ? a0 : AGEK[i - 1][1] + 0.15 * (a0 - AGEK[i - 1][1]); return lerp(st, a0, easeOut(clamp((t - k0) / 0.6))) + 0.15 * (a1 - a0) * clamp((t - k0) / (k1 - k0)); } } return AGEK[AGEK.length - 2][1]; }
const height = (a) => a <= 0 ? 0 : a <= 2 ? Math.max(0.12, 4.57 * a) : a <= 10 ? 9.14 + 5.86 * Math.pow((a - 2) / 8, 0.8) : 15 + 0.3 * (a - 10);
export { age, height };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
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
  const white = M(0xfffaf0, 0.65), dk = M(0x22242a, 0.7), glass = M(0x9fd0ee, 0.12, 0.25), wood = M(0x9a6a40, 0.8);

  // ---------- ground + street (street along x at z = 13) ----------
  const grass = mesh(new THREE.PlaneGeometry(4000, 4000), M(0x86b25e, 0.95), 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false; grass.name = 'ground';
  const roadM = M(0x5d606a, 0.92), walkM = M(0xd2c6b4, 0.95);
  for (const z of [13, -60, 86, -133, 159]) { const r = mesh(new THREE.PlaneGeometry(4000, 7), roadM, 0, 0.0, z); r.rotation.x = -Math.PI / 2; r.castShadow = false; r.name = 'road';
    for (const s of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(4000, 2.2), walkM, 0, 0.01, z + s * 4.6); w.rotation.x = -Math.PI / 2; w.castShadow = false; } }
  for (const x of [-60, 60, -125, 125]) { const r = mesh(new THREE.PlaneGeometry(7, 4000), roadM, x, 0.004, 0); r.rotation.x = -Math.PI / 2; r.castShadow = false; }
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.2), new THREE.MeshBasicMaterial({ color: 0xf0e0a0 }), 40); for (let i = 0; i < 40; i++) { m4.compose(v.set(-120 + i * 6, 0.012, 13), q.setFromEuler(eu.set(-Math.PI / 2, 0, 0)), s3.set(1, 1, 1)); dash.setMatrixAt(i, m4); } S.add(dash);

  // ---------- houses ----------
  const WALL = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee, 0xe9c39a, 0xb9dc9a], TRIM = [0x2f6f8f, 0xb5483a, 0x3a5a9a, 0x2f7a5a, 0x6a4a8a];
  function gable(w, h, d, m, parent, y) { const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return mesh(g, m, 0, y, 0, parent); }
  function roof(w, d, h, y0, m, parent) { const L = Math.hypot(d / 2 + 0.4, h + 0.25), a = Math.atan2(h + 0.25, d / 2 + 0.4); for (const s of [-1, 1]) { const r = mesh(BX(w + 0.8, 0.22, L), m, 0, y0 + (h + 0.25) / 2 - 0.12, s * (d / 2 + 0.4) / 2, parent); r.rotation.x = s * a; } }
  function simpleHouse(x, z, ry, k) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); const wm = M(WALL[k % WALL.length], 0.85), tc = M(TRIM[k % TRIM.length], 0.6);
    mesh(BX(8, 5.2, 8), wm, 0, 2.6, 0, g); gable(8, 2.8, 8, wm, g, 5.2); roof(8, 8, 2.8, 5.2, M([0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][k % 4], 0.8), g);
    for (const y of [1.5, 4.0]) for (const dx of [-2.2, 2.2]) { mesh(BX(1.5, 1.6, 0.1), white, dx, y, 4.02, g); mesh(BX(1.2, 1.3, 0.1), glass, dx, y, 4.06, g); for (const s of [-1, 1]) mesh(BX(0.4, 1.5, 0.08), tc, dx + s * 0.98, y, 4.05, g); }
    mesh(BX(1.2, 2.2, 0.12), tc, 0, 1.1, 4.04, g); return g; }
  const NBH = []; [-33, -22, -11, 11, 22, 33].forEach((x, i) => NBH.push(simpleHouse(x, 0, 0, i * 3 + 1)));
  [-33, -22, -11, 0, 11, 22, 33].forEach((x, i) => simpleHouse(x, 26, Math.PI, i * 5 + 2));
  // fences between front gardens
  const fenceM = M(0xf3ead8, 0.8); for (const x of [-27.5, -16.5, -5.5, 5.5, 16.5, 27.5]) { mesh(BX(0.12, 0.9, 6.5), fenceM, x, 0.45, 7.6); }
  for (const x of [-33, -22, -11, 0, 11, 22, 33]) { const p = mesh(new THREE.PlaneGeometry(1.3, 7), M(0xd8c8a8, 0.95), x - 2, 0.02, 7.6); p.rotation.x = -Math.PI / 2; p.castShadow = false; }
  // town filler (instanced) further away
  const FH = []; { const r = rng(31); for (let gx = -150; gx <= 150; gx += 11) for (const gz of [-73, -47, -20, 47, 73, 99, 120, -110, -90, 146, 172]) { if (Math.abs(gx) < 40 && (gz === -20)) continue; if ([-60, 60, -125, 125].some(sx => Math.abs(gx - sx) < 7)) continue; FH.push({ x: gx + (r() - 0.5) * 1.5, z: gz, h: 5 + r() * 3, c: WALL[Math.floor(r() * WALL.length)], rc: [0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][Math.floor(r() * 4)] }); } }
  const fBody = new THREE.InstancedMesh(BX(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.85 }), FH.length);
  const fRoof = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), FH.length);
  { const col = new THREE.Color(); FH.forEach((h, i) => { m4.compose(v.set(h.x, 0, h.z), q.identity(), s3.set(8, h.h, 8)); fBody.setMatrixAt(i, m4); fBody.setColorAt(i, col.set(h.c)); m4.compose(v.set(h.x, h.h, h.z), q.identity(), s3.set(8, 2.6, 8)); fRoof.setMatrixAt(i, m4); fRoof.setColorAt(i, col.set(h.rc)); }); }
  fBody.castShadow = fRoof.castShadow = true; fBody.receiveShadow = true; S.add(fBody, fRoof);
  const FT = []; { const r = rng(77); for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 320, z = (r() - 0.5) * 320; if (Math.abs(x) < 42 && z > -8 && z < 34) continue; if (FH.some(h => Math.abs(h.x - x) < 5 && Math.abs(h.z - z) < 5)) continue; FT.push([x, z, 1.6 + r() * 1.6]); } }
  const ftrees = new THREE.InstancedMesh(SP(1, 10, 8).translate(0, 2.4, 0), M(0x4f9a4a, 0.85), FT.length); FT.forEach(([x, z, s], i) => { m4.compose(v.set(x, 0, z), q.identity(), s3.set(s, s * 1.2, s)); ftrees.setMatrixAt(i, m4); }); ftrees.castShadow = true; S.add(ftrees);

  // ---------- YOUR house (origin, front at z = 4) with the ground-floor bedroom (x 0..3.9, z 0..3.9) ----------
  const home = new THREE.Group(); S.add(home); const hw = M(0xffd47a, 0.85), htc = M(0x2f6f8f, 0.6);
  const WX0 = 1.2, WX1 = 2.8, WY0 = 0.8, WY1 = 2.35;
  mesh(BX(WX0 + 4, 5.2, 0.2), hw, (WX0 - 4) / 2, 2.6, 4, home); mesh(BX(4 - WX1, 5.2, 0.2), hw, (4 + WX1) / 2, 2.6, 4, home);
  mesh(BX(WX1 - WX0, WY0, 0.2), hw, (WX0 + WX1) / 2, WY0 / 2, 4, home); mesh(BX(WX1 - WX0, 5.2 - WY1, 0.2), hw, (WX0 + WX1) / 2, (5.2 + WY1) / 2, 4, home);
  mesh(BX(8, 5.2, 0.2), hw, 0, 2.6, -4, home); for (const s of [-1, 1]) mesh(BX(0.2, 5.2, 8), hw, s * 4, 2.6, 0, home);
  const innerM = M(0xcfe0f0, 0.9); const iw1 = mesh(BX(0.15, 2.6, 8), innerM, -0.05, 1.3, 0, home); const iw2 = mesh(BX(4, 2.6, 0.15), innerM, 2, 1.3, -0.05, home); iw1.name = iw2.name = 'wall';
  const slab = mesh(BX(8, 0.22, 8), M(0xfaf6ee, 0.9), 0, 2.71, 0, home); slab.name = 'ceiling';
  const floor = mesh(new THREE.PlaneGeometry(3.9, 3.9), M(0xc89a6a, 0.75), 1.98, 0.012, 1.98, home); floor.rotation.x = -Math.PI / 2; floor.name = 'floor';
  gable(8, 2.8, 8, hw, home, 5.2); roof(8, 8, 2.8, 5.2, M(0xb5503a, 0.8), home);
  // inner wall paint (bedroom side) + window frame
  { const bw = mesh(new THREE.PlaneGeometry(3.8, 2.55), M(0xbfe0f4, 0.9), 2, 1.28, 0.03, home); bw.castShadow = false; const lw = mesh(new THREE.PlaneGeometry(3.8, 2.55), M(0xbfe0f4, 0.9), 0.03, 1.28, 2, home); lw.rotation.y = Math.PI / 2; lw.castShadow = false;
    const fw = mesh(new THREE.PlaneGeometry(1.2, 2.55), M(0xbfe0f4, 0.9), 0.6, 1.28, 3.89, home); fw.rotation.y = Math.PI; fw.castShadow = false; const fw2 = mesh(new THREE.PlaneGeometry(1.1, 2.55), M(0xbfe0f4, 0.9), 3.35, 1.28, 3.89, home); fw2.rotation.y = Math.PI; fw2.castShadow = false;
    for (const [w, h, x, y] of [[WX1 - WX0 + 0.2, 0.1, 2, WY0], [WX1 - WX0 + 0.2, 0.1, 2, WY1], [0.1, WY1 - WY0, WX0, (WY0 + WY1) / 2], [0.1, WY1 - WY0, WX1, (WY0 + WY1) / 2]]) mesh(BX(w, h, 0.32), white, x, y, 4, home);
    mesh(BX(WX1 - WX0 + 0.4, 0.08, 0.5), white, 2, WY0 - 0.05, 4.1, home); }
  const sash = new THREE.Group(); sash.position.set(WX1, 0, 4.16); home.add(sash); mesh(BX(0.06, WY1 - WY0, 0.05), white, -0.03, (WY0 + WY1) / 2, 0, sash); mesh(BX(WX1 - WX0, 0.06, 0.05), white, -(WX1 - WX0) / 2, WY0 + 0.03, 0, sash); mesh(BX(WX1 - WX0, 0.06, 0.05), white, -(WX1 - WX0) / 2, WY1 - 0.03, 0, sash); mesh(BX(WX1 - WX0 - 0.1, WY1 - WY0 - 0.1, 0.02), new THREE.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.35 }), -(WX1 - WX0) / 2, (WY0 + WY1) / 2, 0, sash);
  // other windows + door of your house
  for (const [x, y] of [[-2.2, 1.5], [-2.2, 4.0], [2.0, 4.0]]) { mesh(BX(1.5, 1.6, 0.1), white, x, y, 4.12, home); mesh(BX(1.2, 1.3, 0.1), glass, x, y, 4.16, home); for (const s of [-1, 1]) mesh(BX(0.4, 1.5, 0.08), htc, x + s * 0.98, y, 4.15, home); }
  mesh(BX(1.1, 2.2, 0.12), htc, -0.7, 1.1, 4.12, home);
  // bedroom furniture: bed (head at the front wall left of the window), nightstand, wardrobe, rug, poster
  const bed = new THREE.Group(); home.add(bed); bed.position.set(0.72, 0, 2.6); mesh(RB(1.1, 0.32, 2.1, 0.06), wood, 0, 0.3, 0, bed); mesh(RB(1.04, 0.16, 2.0, 0.06), M(0xffffff, 0.8), 0, 0.52, 0, bed); mesh(RB(1.12, 0.8, 0.1, 0.04), wood, 0, 0.55, 1.08, bed);
  const pillow = mesh(RB(0.62, 0.14, 0.42, 0.07), M(0xf8f4ff, 0.8), 0, 0.66, 0.78, bed); const blanket = mesh(RB(1.08, 0.12, 1.3, 0.05), M(0x3a7bd5, 0.85), 0, 0.64, -0.3, bed);
  mesh(RB(0.45, 0.5, 0.4, 0.04), wood, 0.25, 0.25, 0.5, home).position.set(0.3, 0.25, 0.4); 
  mesh(RB(0.6, 2.1, 1.4, 0.04), M(0xe8e0d0, 0.7), 3.55, 1.05, 1.3, home);
  const rug = mesh(new THREE.CircleGeometry(0.8, 32), M(0xf28c8c, 0.9), 2.1, 0.02, 2.0, home); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;
  const poster = mesh(new THREE.PlaneGeometry(0.7, 0.95), signM('GALAXY', '#2a2a6a', '#ffd23f', 256, 340, 52), 0.04, 1.6, 1.6, home); poster.rotation.y = Math.PI / 2; poster.castShadow = false;
  const lampN = mesh(SP(0.11, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc070, emissiveIntensity: 0.8 }), 0.3, 0.68, 0.4, home);
  // the plant pot under the window
  const PX = 2.0, PZ = 3.35; const potG = new THREE.Group(); potG.position.set(PX, 0, PZ); potG.scale.set(0.85, 0.95, 0.85); home.add(potG);
  const potA = mesh(CY(0.26, 0.19, 0.42, 20, 1, true), M(0xc8643a, 0.75), 0, 0.21, 0, potG); potA.material.side = THREE.DoubleSide; const soil = mesh(CY(0.24, 0.24, 0.02, 20), M(0x4a3020, 0.95), 0, 0.4, 0, potG);
  const shards = [0, 1, 2].map(i => { const s = mesh(BX(0.22, 0.3, 0.04), M(0xc8643a, 0.75), 0, 0, 0, potG); s.visible = false; return s; });
  // roots (after the pot cracks)
  const rootM = M(0x7a5a3a, 0.85); const roots = []; for (let i = 0; i < 6; i++) { const r = mesh(CY(0.05, 0.02, 1, 8), rootM, 0, 0, 0, home); r.visible = false; roots.push(r); }

  // ---------- the tree: custom tapered tube along a fixed path, revealed up to its height ----------
  const ctrl = [V3(PX, 0.4, PZ), V3(PX, 1.0, PZ), V3(PX, 1.45, PZ + 0.15), V3(PX, 1.68, PZ + 0.65), V3(PX, 1.95, 4.55), V3(PX + 0.05, 2.8, 5.25), V3(PX + 0.05, 4.2, 5.55), V3(PX, 6.5, 5.6), V3(PX - 0.1, 9.5, 5.45), V3(PX - 0.2, 12.5, 5.25), V3(PX - 0.3, 16.5, 5.0)];
  const curve = new THREE.CatmullRomCurve3(ctrl); const NP = 220; const pts = curve.getSpacedPoints(NP - 1);
  const RS = 12; const tPos = new Float32Array(NP * RS * 3), tNor = new Float32Array(NP * RS * 3); const idx = []; for (let i = 0; i < NP - 1; i++) for (let j = 0; j < RS; j++) { const a = i * RS + j, b = i * RS + (j + 1) % RS, c = (i + 1) * RS + j, d = (i + 1) * RS + (j + 1) % RS; idx.push(a, c, b, b, c, d); }
  const tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('normal', new THREE.BufferAttribute(tNor, 3)); tGeo.setIndex(idx);
  const barkM = M(0x8a6a4e, 0.9); const trunk = mesh(tGeo, barkM); trunk.frustumCulled = false; trunk.name = 'tree';
  const frames = curve.computeFrenetFrames(NP - 1, false);
  function trunkUpdate(Hh, rb) { // returns the index of the tip point
    let n = 1; while (n < NP - 1 && pts[n].y <= Hh) n++; const tipI = n; let L = 0; const dist = new Array(tipI + 1).fill(0); for (let i = tipI - 1; i >= 0; i--) dist[i] = dist[i + 1] + pts[i].distanceTo(pts[i + 1]);
    for (let i = 0; i < NP; i++) { const ii = Math.min(i, tipI); const p = pts[ii], N = frames.normals[ii], B = frames.binormals[ii]; const r = i >= tipI ? 0.003 : Math.min(rb, 0.006 + dist[i] * 0.03 + (i < 3 ? rb * 0.2 : 0));
      for (let j = 0; j < RS; j++) { const a = j / RS * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a); const nx = cx * N.x + sy * B.x, ny = cx * N.y + sy * B.y, nz = cx * N.z + sy * B.z; const k = (i * RS + j) * 3; tPos[k] = p.x + r * nx; tPos[k + 1] = p.y + r * ny; tPos[k + 2] = p.z + r * nz; tNor[k] = nx; tNor[k + 1] = ny; tNor[k + 2] = nz; } }
    tGeo.attributes.position.needsUpdate = tGeo.attributes.normal.needsUpdate = true; tGeo.computeBoundingSphere(); return tipI; }
  // branches: each starts at a height along the trunk (once the tree is old enough) and grows with age
  const BR = []; { const r = rng(5); for (let i = 0; i < 16; i++) { const h0 = 3.2 + i * 0.75 + r() * 0.4; const a = i * 2.4 + r(); BR.push({ h0, a, tilt: 0.75 + r() * 0.35, len0: 1.6 + r() * 1.6, born: 0.7 + (h0 - 3.2) / 4.57 * 0.6 }); } }
  const branchMesh = new THREE.InstancedMesh(CY(0.5, 1, 1, 8).translate(0, 0.5, 0), barkM, BR.length); branchMesh.castShadow = true; branchMesh.frustumCulled = false; S.add(branchMesh);
  // leaves: heart-shaped, instanced
  const lsh = new THREE.Shape(); lsh.moveTo(0, -0.5); lsh.bezierCurveTo(0.35, -0.2, 0.55, 0.15, 0.4, 0.38); lsh.bezierCurveTo(0.25, 0.55, 0.05, 0.45, 0, 0.3); lsh.bezierCurveTo(-0.05, 0.45, -0.25, 0.55, -0.4, 0.38); lsh.bezierCurveTo(-0.55, 0.15, -0.35, -0.2, 0, -0.5);
  const leafGeo = new THREE.ShapeGeometry(lsh, 8); leafGeo.rotateX(-Math.PI / 2 + 0.25);
  const NL = 900; const leafM = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }); const leaves = new THREE.InstancedMesh(leafGeo, leafM, NL); leaves.castShadow = true; leaves.frustumCulled = false; S.add(leaves);
  const LF = []; { const r = rng(9); for (let i = 0; i < NL; i++) LF.push({ k: r(), u: r(), a: r() * 6.28, rr: r(), ry: r() * 6.28, tilt: (r() - 0.5) * 0.8, s: 0.8 + r() * 0.4, fall: r(), hue: r() }); }
  const LCOL = [0x3f8f3a, 0x4f9a40, 0x5aa84e, 0x468a3c]; const ACOL = [0xd8a03a, 0xc87a2a, 0xe0b850, 0xa8682a];
  const pillowLeaf = mesh(leafGeo, M(0x4f9a40, 0.7), 0, 0, 0, bed); pillowLeaf.material = leafM.clone(); pillowLeaf.material.color.set(0x4f9a40); pillowLeaf.visible = false;
  // flowers (violet panicles) for year 10
  const NFL = 260; const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8).scale(1, 1.6, 1), new THREE.MeshStandardMaterial({ color: 0xa070e0, roughness: 0.6, emissive: 0x4a2080, emissiveIntensity: 0.25 }), NFL); flowers.frustumCulled = false; S.add(flowers);
  // fallen leaves on the bedroom floor (autumn)
  const NFL2 = 90; const floorLeaves = new THREE.InstancedMesh(new THREE.ShapeGeometry(lsh, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), NFL2); floorLeaves.frustumCulled = false; S.add(floorLeaves);
  { const r = rng(14); const col = new THREE.Color(); for (let i = 0; i < NFL2; i++) floorLeaves.setColorAt(i, col.set(ACOL[i % 4])); floorLeaves.userData.p = Array.from({ length: NFL2 }, () => [0.25 + r() * 3.5, 0.2 + r() * 3.5, r() * 6.28, 0.45 + r() * 0.25, r()]); }
  // seeds in the air + sprouts all over town
  const NSEED = 700; const seeds = new THREE.InstancedMesh(SP(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff8e8, fog: false }), NSEED); seeds.frustumCulled = false; S.add(seeds);
  const SD = []; { const r = rng(21); for (let i = 0; i < NSEED; i++) SD.push([r(), r(), r(), r()]); }
  const sproutGeoS = CY(0.05, 0.07, 1, 6).translate(0, 0.5, 0); const sproutStem = new THREE.InstancedMesh(sproutGeoS, barkM, 400); const sproutLeaf = new THREE.InstancedMesh(leafGeo, M(0x5ab84a, 0.7), 1500); sproutStem.frustumCulled = sproutLeaf.frustumCulled = false; sproutStem.castShadow = sproutLeaf.castShadow = true; S.add(sproutStem, sproutLeaf);
  const SPR = []; { const r = rng(33); let tries = 0; while (SPR.length < 330 && tries < 20000) { tries++; const x = (r() - 0.5) * 92, z = -12 + r() * 50; if (Math.abs(z - 13) < 5.8) continue; const hx = Math.round(x / 11) * 11; if (Math.abs(x - hx) < 4.6 && ((z > -4.6 && z < 4.6) || (z > 21.4 && z < 30.6))) continue; if (Math.abs(x - hx + 2) < 0.9 && z > 4 && z < 11.2) continue; if (Math.hypot(x - 2, z - 5.5) < 3) continue; SPR.push({ x, z, s: 0.7 + r() * 0.8, d: r(), ry: r() * 6.28 }); } }
  const ROOTSP = [[7.5, 6.2], [9.4, 8.8], [12.6, 6.0], [14.4, 9.6], [8.2, 10.4], [11.2, 10.0], [13.8, 7.6], [10.2, 6.6], [7.0, 8.4], [15.2, 5.6], [6.4, 10.6], [12.0, 8.4]];
  function sprouts(list, fn) { let k = 0, kl = 0; list.forEach((p, i) => { const g = fn(p, i); if (g <= 0.001) return; const hh = 0.2 + 1.3 * g * p.s; m4.compose(v.set(p.x, 0, p.z), q.setFromEuler(eu.set(0, p.ry, 0)), s3.set(0.6 + 0.6 * g, hh, 0.6 + 0.6 * g)); sproutStem.setMatrixAt(k++, m4);
      for (let j = 0; j < 4; j++) { const a = p.ry + j * 1.6; m4.compose(v.set(p.x + Math.cos(a) * 0.25 * (0.6 + g), hh * (0.75 + j * 0.08), p.z + Math.sin(a) * 0.25 * (0.6 + g)), q.setFromEuler(eu.set(0, -a + Math.PI / 2, 0)), s3.setScalar(0.4 + 0.8 * g)); sproutLeaf.setMatrixAt(kl++, m4); } });
    return [k, kl]; }
  const tulips = new THREE.InstancedMesh(SP(0.1, 8, 6), M(0xff3a5a, 0.6), 24); { for (let i = 0; i < 24; i++) { m4.compose(v.set(6.5 + (i % 12) * 0.75, 0.45, 5.3 + Math.floor(i / 12) * 0.5), q.identity(), s3.set(1, 1.3, 1)); tulips.setMatrixAt(i, m4); } } S.add(tulips);

  // ---------- characters ----------
  const P = makePerson(THREE, { shirt: 0x2bb3b1, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const PJ = M(0x8fb8ff, 0.8); // pyjamas at night
  const rake = new THREE.Group(); mesh(CY(0.02, 0.02, 1.5, 6), wood, 0, 0.75, 0, rake); mesh(BX(0.5, 0.05, 0.06), dk, 0, 0.02, 0, rake); for (let i = 0; i < 7; i++) mesh(BX(0.015, 0.12, 0.015), dk, -0.22 + i * 0.073, -0.05, 0.02, rake); S.add(rake);
  const NB = makePerson(THREE, { shirt: 0xe84a8a, pants: 0x5a4a6a, hair: 0xd8d8e0, skin: 0xf0c8a8, seed: 88, hairStyle: 'long', headScale: 1.24 }); S.add(NB.group);
  const can = new THREE.Group(); mesh(CY(0.12, 0.14, 0.26, 14), M(0x3aa86a, 0.5, 0.2), 0, 0, 0, can); const spout = mesh(CY(0.02, 0.025, 0.35, 8), M(0x3aa86a, 0.5, 0.2), 0.18, 0.05, 0, can); spout.rotation.z = -1.0; S.add(can);
  const KID = makePerson(THREE, { shirt: 0xffc83a, pants: 0x34405e, hair: 0x1a1a1a, skin: 0xb5835a, seed: 31, hairStyle: 'short', headScale: 1.3 }); S.add(KID.group); const kphone = mesh(RB(0.08, 0.16, 0.015, 0.01), M(0x111318, 0.3), 0, 0, 0);
  const WALKERS = [[0xffffff, 0x6a3a1a, 0xf0c8a8], [0x3a7bd5, 0x1a1a1a, 0xb5835a], [0xff6a1a, 0xe8e8ee, 0xe8b890], [0x4caf7a, 0x3b2416, 0x8d5a3b]].map(([s, h, k], i) => { const Q = makePerson(THREE, { shirt: s, hair: h, skin: k, seed: 70 + i * 3, hairStyle: i % 2 ? 'long' : 'short', headScale: 1.3 }); S.add(Q.group); return Q; });
  const mit = makeCat(THREE, 0xf0a040); S.add(mit); const MC = mit.userData.cat;
  const cc = makeCatCam(THREE, 0xf0a040, 0xd8f0c8);
  const seedOne = new THREE.Group(); { const c = mesh(SP(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0, 0, 0, seedOne); const w = mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: 0xf8ecd0, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 0, 0, seedOne); w.rotation.x = -Math.PI / 2; } S.add(seedOne);
  const tipObj = new THREE.Object3D(); S.add(tipObj);

  // ---------- poses ----------
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.group.rotation.order = 'XYZ'; Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  function walk(Q, t, k = 1) { const s = Math.sin(t * 8); Q.legL.rotation.x = 0.5 * s * k; Q.legR.rotation.x = -0.5 * s * k; Q.armL.rotation.x = -0.45 * s * k; Q.armR.rotation.x = 0.45 * s * k; Q.group.position.y += 0.04 * Math.abs(Math.cos(t * 8)) * k; }
  const place = (Q, x, z, ry, y = 0) => { Q.group.position.set(x, y, z); Q.group.rotation.y = ry; };
  const handPos = (Q, arm = 'armR', off = [0, 0, 0]) => { Q.group.updateMatrixWorld(true); Q[arm].userData.end.getWorldPosition(tv); return tv.clone().add(v.set(...off)); };
  const ptAtH = (h) => { let i = 0; while (i < NP - 1 && pts[i].y < h) i++; return pts[i]; };

  // ---------- tree state for an age ----------
  const col = new THREE.Color();
  function treeState(a, tt, season) { // season: 'summer' | 'autumn' (falling, fr = fraction fallen) | 'bloom'
    const Hh = height(a), on = a > 0; trunk.visible = on; if (!on) { leaves.count = 0; branchMesh.count = 0; flowers.count = 0; return null; }
    const Hy = Hh + 0.4; const rb = Math.min(0.28, 0.02 + 0.026 * a); const tipI = trunkUpdate(Hy, rb); const tip = pts[tipI];
    // branches
    let nb = 0; const ends = []; BR.forEach((b, i) => { if (a < b.born || b.h0 > Hy - 1.2) return; const base = ptAtH(b.h0); const g2 = clamp((a - b.born) / 3); const len = b.len0 * (0.25 + 0.75 * g2) * Math.min(1.6, 0.6 + a * 0.12);
      const dir = v.set(Math.cos(b.a) * Math.sin(b.tilt), Math.cos(b.tilt), Math.sin(b.a) * Math.sin(b.tilt) * 0.7 + 0.25).normalize(); q.setFromUnitVectors(up, dir); const rr = Math.max(0.025, rb * 0.45 * (0.4 + 0.6 * g2));
      m4.compose(base, q, s3.set(rr / 0.75, len, rr / 0.75)); branchMesh.setMatrixAt(nb++, m4); ends.push(base.clone().addScaledVector(dir, len)); ends.push(base.clone().addScaledVector(dir, len * 0.6)); });
    branchMesh.count = nb; branchMesh.instanceMatrix.needsUpdate = true;
    ends.push(tip.clone(), ptAtH(0.4 + Hh * 0.85).clone());
    // leaves
    const young = a < 0.9; const nLeaves = young ? Math.round(clamp(2 + a * 30, 2, 16)) : Math.min(NL, Math.round(120 + a * 75));
    const leafS = young ? lerp(0.16, 0.62, clamp(a * 3.2)) : lerp(0.66, 0.58, clamp((a - 1) / 6)); const crownR = young ? 0 : Math.min(3.8, 0.9 + a * 0.32);
    let nl = 0; for (let i = 0; i < nLeaves; i++) { const L = LF[i]; let p;
      if (young) { const hh2 = 0.4 + Hh * lerp(0.35, 1.0, (i + 0.5) / nLeaves); const pp = ptAtH(hh2); const aa = i * 2.3; p = v.set(pp.x + Math.cos(aa) * leafS * 0.55, pp.y - 0.05, pp.z + Math.sin(aa) * leafS * 0.55); q.setFromEuler(eu.set(0.1, -aa + Math.PI / 2, 0)); }
      else { const e = ends[Math.floor(L.k * ends.length)]; const r2 = crownR * Math.cbrt(L.rr) * 0.6; p = v.set(e.x + Math.cos(L.a) * r2, e.y + (L.u - 0.4) * crownR * 0.6, e.z + Math.sin(L.a) * r2); q.setFromEuler(eu.set(L.tilt, L.ry, L.tilt * 0.5)); }
      let sc2 = leafS * L.s; let c = LCOL[Math.floor(L.hue * 4)];
      if (season.kind === 'autumn') { c = ACOL[Math.floor(L.hue * 4)]; if (L.fall < season.fr) { const ft = (season.fr - L.fall) / 0.25; if (ft > 1) continue; p.y -= ft * ft * 3.5; p.x += Math.sin(ft * 6 + i) * 0.3 * ft; q.multiply(new THREE.Quaternion().setFromEuler(eu.set(ft * 3, 0, ft * 2))); } }
      m4.compose(p, q, s3.setScalar(sc2)); leaves.setMatrixAt(nl, m4); leaves.setColorAt(nl, col.set(c)); nl++; }
    leaves.count = nl; leaves.instanceMatrix.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    let nf = 0; if (season.kind === 'bloom') { for (let i = 0; i < NFL; i++) { const L = LF[(i * 3 + 1) % NL]; const e = ends[Math.floor(L.k * ends.length)]; const r2 = crownR * Math.cbrt(L.rr) * 0.7; m4.compose(v.set(e.x + Math.cos(L.a) * r2, e.y + crownR * 0.3 + L.u * 0.4, e.z + Math.sin(L.a) * r2), q.identity(), s3.setScalar(1.1)); flowers.setMatrixAt(nf++, m4); } }
    flowers.count = nf; flowers.instanceMatrix.needsUpdate = true;
    tipObj.position.copy(ptAtH(0.4 + Math.max(0.1, Hh * 0.8)));
    return { Hh, tip, ends, crownR, rb }; }

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.25; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.43, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; out.inset = null; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.4, exposure: 1.0, sat: 1.18, contrast: 1.05, voff: 1, bloom: 0.12, bloomThreshold: 0.95, bloomRadius: 0.4, vignette: 0.2, dof: 0, interior: false };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sB ? 'A' : tt < sC ? 'B' : tt < sD ? 'C' : tt < sE ? 'D' : tt < sF ? 'E' : 'F';
    const a = age(tt);
    // ---- defaults ----
    for (const Q of [P, NB, KID, ...WALKERS]) stand(Q); NB.group.visible = KID.group.visible = false; WALKERS.forEach(Q => Q.group.visible = false); P.mats.shirt.color.set(0x2bb3b1); P.mats.pants.color.set(0x2c3448);
    rake.visible = can.visible = kphone.visible = seedOne.visible = pillowLeaf.visible = false; floorLeaves.count = 0; seeds.count = 0; sash.rotation.y = -1.9;
    mit.visible = true; mit.position.set(0, 0, 0); mit.rotation.set(0, 0, 0); MC.headPivot.rotation.set(0, 0, 0); mit.scale.setScalar(1.15);
    // pot: whole until month ~7, then cracked with roots in the floor
    const cracked = a > 0.55; potA.visible = soil.visible = !cracked; shards.forEach((s, i) => { s.visible = cracked; const an = i * 2.1 + 0.4; s.position.set(Math.cos(an) * 0.3, 0.1, Math.sin(an) * 0.3); s.rotation.set(0.9 * Math.cos(an), an, 0.9 * Math.sin(an)); });
    roots.forEach((r, i) => { r.visible = cracked; const an = i * 1.05 + 0.3, len = Math.min(1.6, 0.5 + a * 0.25); r.position.set(PX + Math.cos(an) * len * 0.5, 0.03, PZ + Math.sin(an) * len * 0.5 * 0.6); r.scale.set(1 + Math.min(2, a * 0.3), len, 1 + Math.min(2, a * 0.3)); r.rotation.set(Math.PI / 2, 0, -an + Math.PI / 2); r.rotation.order = 'YXZ'; r.rotation.set(Math.PI / 2, -an + Math.PI / 2, 0); });
    const season = loc === 'C' ? { kind: 'autumn', fr: clamp((tt - sC + 0.3) / 2.2) * 1.05 } : loc === 'F' ? { kind: 'bloom' } : { kind: 'summer' };
    const tr = treeState(a, tt, season);
    let mm = 'neutral', f = { brows: 'neutral', eyes: 1.1, mouth: 'smile' }, pos, look, fov = 50, focus = P.head; let spr = [0, 0];
    shadowBox(18, 140); roomL.intensity = 0;
    const D = loc === 'A' && tt < T.l3 ? { zen: 0x5a90e0, hor: 0xffc8a0, sun: 0xffb880, si: 2.2, hi: 1.0, fog: 0xffd8c0, el: 0.2 } : loc === 'C' ? { zen: 0x6aa0e0, hor: 0xffd0a0, sun: 0xffc080, si: 2.3, hi: 1.0, fog: 0xffd8b8, el: 0.25 } : { zen: 0x4f9ae8, hor: 0xffe8c8, sun: 0xffe0b8, si: 2.7, hi: 1.1, fog: 0xffead8, el: 0.45 };
    skyU.zen.value.set(D.zen); skyU.hor.value.set(D.hor); sun.color.set(D.sun); sun.intensity = D.si; hemi.intensity = D.hi; S.fog.color.set(D.fog); S.fog.near = loc === 'F' ? 250 : 90; S.fog.far = loc === 'F' ? 1400 : 700;
    const H0 = tr ? tr.Hh : 0;

    if (loc === 'A') { // ---- your bedroom: a seed blows in (day 1), then month 4: one leaf as big as your pillow ----
      out.interior = true; roomL.intensity = 6; roomL.position.set(1.9, 2.3, 1.6);
      if (tt < T.l3) { // sitting on the bed with your phone, the seed drifts in
        place(P, 0.72, 3.05, Math.PI + 0.15, 0); P.legL.rotation.x = P.legR.rotation.x = -1.5; P.group.position.y = -0.17; P.torso.rotation.x = -0.15; P.armR.rotation.set(-1.0, 0, 0.3); P.armL.rotation.set(-0.8, 0, -0.2);
        const seen = tt > 4.4; f = seen ? { brows: 'up', eyes: 1.25, mouth: 'o', look: [0.6, 0.3] } : { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [0, -0.6] }; if (seen) P.headPivot.rotation.y = 0.5;
        if (tt > 2.9 && tt < SPROUT) { seedOne.visible = true; const u = clamp((tt - 2.9) / (SPROUT - 0.1 - 2.9)); const e = easeInOut(u); seedOne.position.set(lerp(2.3, PX, e) + 0.25 * Math.sin(u * 9), lerp(2.3, 0.44, e) + 0.12 * Math.sin(u * 13) * (1 - u), lerp(7.5, PZ, e)); seedOne.rotation.y = tt * 5; }
        mit.position.set(0.95, 0.6, 2.25); mit.rotation.y = Math.PI - 0.5; mm = tt > 4.4 ? (tt > SPROUT ? 'shock' : 'neutral') : 'sleepy'; if (tt > 4.4) MC.headPivot.rotation.y = 0.3;
        if (tt > SPROUT) f = { brows: 'up', eyes: 1.35, mouth: 'open', open: 1.3, look: [0.6, -0.3] };
        const u = clamp((tt - RW) / (T.l3 - RW)); const zin = smooth(SPROUT - 0.2, T.l3, tt); pos = V3(lerp(2.0, 2.0, u) + 0.2 * zin, lerp(1.8, 1.65, u) - 0.25 * zin, lerp(0.3, 0.45, u) + 1.2 * zin); look = V3(lerp(1.45, 1.5, u) + 0.3 * zin, lerp(0.8, 0.65, zin), 3.0); fov = lerp(72, 60, zin); focus = tt < SPROUT ? seedOne : P.head;
        B2(P.head, 'A SEED?', 4.6, SPROUT - 0.1, 44, 0.5); }
      else { // month 4: you're asleep, the giant leaf lies over your pillow
        place(P, 0.72, 1.12, 0, 0.68); P.group.rotation.order = 'ZXY'; P.group.rotation.set(Math.PI / 2, 0, Math.PI); P.armL.rotation.set(0, 0, -0.15); P.armR.rotation.set(0, 0, 0.15);
        const woke = tt > T.l3 + 1.3; f = woke ? { brows: 'up', eyes: 1.3, mouth: 'o' } : { brows: 'neutral', eyes: 0.1, mouth: 'flat' };
        pillowLeaf.visible = true; pillowLeaf.position.set(0.0, 0.75, 0.72); pillowLeaf.rotation.set(0.25, Math.PI, 0.0); pillowLeaf.scale.setScalar(0.66);
        mit.position.set(1.55, 0.83, 3.9); mit.rotation.y = Math.PI - 0.3; mm = woke ? 'unimpressed' : 'sleepy';
        const u = clamp((tt - T.l3) / (sB - T.l3)); pos = V3(lerp(2.3, 2.4, u), lerp(2.05, 2.15, u), lerp(1.3, 1.2, u)); look = V3(1.45, 0.9, 3.0); fov = 62; focus = pillowLeaf; }
      if (tt > SPROUT && tt < SPROUT + 0.5) out.shake = 0.05 * (1 - (tt - SPROUT) / 0.5); }
    else if (loc === 'B') { // ---- your house from the street: out the window (month 7); Mittens moves into the tree (month 9) ----
      P.group.visible = true; place(P, 2.0, 3.25, 0, 0); P.armL.rotation.set(-1.4, 0, -0.3); P.armR.rotation.set(-1.4, 0, 0.3); P.headPivot.rotation.x = -0.35; f = { brows: 'up', eyes: 1.25, mouth: 'o', look: [0, 0.6] };
      if (tt > T.l5) { f = { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.3, 0.6] }; P.armR.rotation.set(-2.2, 0, 0.6); }
      if (tt < T.l5) { mit.position.set(2.65, WY0 + 0.05, 4.15); mit.rotation.y = 0.2; mm = 'neutral'; }
      else { const u = clamp((tt - T.l5 - 0.3) / 1.4); const p0 = V3(2.65, WY0 + 0.05, 4.15), p1 = ptAtH(3.05); mit.position.lerpVectors(p0, V3(p1.x + 0.35, p1.y - 0.1, p1.z + 0.15), easeInOut(u)); mit.position.y += Math.sin(u * Math.PI) * 0.5; mit.rotation.y = 0.5; mm = u < 1 ? 'happy' : 'smug'; if (u >= 1) { mit.rotation.y = -0.2; } }
      WALKERS[0].group.visible = true; const wx = lerp(-12, 8, clamp((tt - sB) / 6.5)); place(WALKERS[0], wx, 10.2, Math.PI / 2); walk(WALKERS[0], tt); WALKERS[0].headPivot.rotation.set(-0.3, -0.9, 0); setFace(WALKERS[0], { brows: 'up', eyes: 1.4, mouth: 'o' }); life(WALKERS[0], tt, 0.3);
      const u = clamp((tt - sB) / (sC - sB)); pos = V3(lerp(5.6, 5.0, u), lerp(2.0, 2.6, u), lerp(10.6, 10.0, u)); look = V3(2.0, lerp(2.3, 2.9, u), 4.6); fov = 52; focus = tipObj;
      B2(P.head, "IT WON'T CLOSE!", T.l5 + 1.6, sC, 48, 0.45); }
    else if (loc === 'C') { // ---- the bedroom in autumn: every giant leaf falls, you rake your bedroom ----
      out.interior = true; roomL.intensity = 6; roomL.position.set(1.9, 2.3, 1.6);
      place(P, 1.7, 2.0, 2.6 + 0.15 * Math.sin(tt * 3)); P.armR.rotation.set(-0.9, 0, 0.1); P.armL.rotation.set(-0.7, 0, -0.1); P.torso.rotation.x = 0.15; rake.visible = true; rake.position.copy(handPos(P, 'armR', [0.15, -0.95, 0.35])); rake.rotation.set(0.35, 0.6, 0.0);
      const u2 = clamp((tt - sC) / 2.4); f = tt > T.l6 + 1.6 ? { brows: 'worried', eyes: 0.8, mouth: 'flat', look: [0, -0.6] } : { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [0, -0.6] };
      floorLeaves.count = Math.round(NFL2 * clamp(0.3 + u2)); { const pp = floorLeaves.userData.p; for (let i = 0; i < NFL2; i++) { const [x, z, r0, s, h] = pp[i]; m4.compose(v.set(x, 0.03 + h * 0.08, z), q.setFromEuler(eu.set(0, r0, 0)), s3.setScalar(s)); floorLeaves.setMatrixAt(i, m4); } floorLeaves.instanceMatrix.needsUpdate = true; }
      mit.position.set(0.85, 0.6, 2.9); mit.rotation.y = -0.6; mm = 'annoyed'; pillowLeaf.visible = true; pillowLeaf.material.color.set(0xd8a03a); pillowLeaf.position.set(0.02, 0.62, -0.62); pillowLeaf.rotation.set(0.1, 0.7, 0.05); pillowLeaf.scale.setScalar(0.55);
      KID.group.visible = true; place(KID, 1.7, 5.3, Math.PI); KID.armR.rotation.set(-1.6, 0, 0.2); kphone.visible = true; kphone.position.copy(handPos(KID, 'armR', [0, 0.1, -0.03])); kphone.rotation.set(0, Math.PI, 0); setFace(KID, { brows: 'up', eyes: 1.2, mouth: 'smile' }); life(KID, tt, 0.4);
      const u = clamp((tt - sC) / (sD - sC)); pos = V3(lerp(2.75, 2.6, u), lerp(1.85, 1.95, u), lerp(0.35, 0.5, u)); look = V3(1.75, 1.0, 3.2); fov = 64; focus = P.head;
      B2(KID.head, 'FINALLY TOUCHING GRASS', T.l6 + 0.9, sD, 44, 0.45); }
    else if (loc === 'D') { // ---- the street, wide: taller than your house ----
      P.group.visible = true; place(P, 1.0, 9.6, Math.PI + 0.3); P.headPivot.rotation.x = -0.45; f = { brows: 'up', eyes: 1.3, mouth: 'o', look: [0, 0.7] };
      const top = ptAtH(Math.min(H0, 7.5)); mit.position.set(top.x + 0.5, top.y, top.z + 0.3); mit.rotation.y = 0.3; mm = 'smug';
      WALKERS.forEach((Q, i) => { if (i > 2) return; Q.group.visible = true; place(Q, -2 + i * 3.4, 15.5 + (i % 2) * 1.2, Math.PI + 0.2 * i); Q.headPivot.rotation.x = -0.5; setFace(Q, { brows: 'up', eyes: 1.4, mouth: i % 2 ? 'o' : 'open' }); if (i === 1) { Q.armR.rotation.set(-2.6, 0, 0.3); } life(Q, tt, 0.3); });
      const u = clamp((tt - sD) / (sE - sD)); pos = V3(lerp(-6, -7.5, u), lerp(3.2, 3.6, u), lerp(24, 25.5, u)); look = V3(1.0, 5.4, 4.0); fov = 50; focus = tipObj; shadowBox(30, 160); }
    else if (loc === 'E') { // ---- the neighbour's garden: root sprouts pop up everywhere ----
      NB.group.visible = true; place(NB, 10.6, 9.0, -0.6); can.visible = true; NB.armR.rotation.set(-1.0, 0, 0.3); can.position.copy(handPos(NB, 'armR', [0.05, -0.1, 0.1])); can.rotation.y = -0.6;
      const pop = tt > ROOTS; setFace(NB, pop ? { brows: 'up', eyes: 1.6, mouth: 'open', open: 1.9, look: [-0.4, -0.5] } : { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0, -0.6] }); if (pop) { NB.armL.rotation.set(-2.7, 0, -0.5); NB.headPivot.rotation.x = 0.3; NB.group.position.y += 0.1 * Math.max(0, 1 - (tt - ROOTS) * 3); } life(NB, tt, 0.4);
      spr = sprouts(ROOTSP.map(([x, z], i) => ({ x, z, s: 0.8 + (i % 3) * 0.25, ry: i * 1.7 })), (p, i) => clamp((tt - ROOTS - i * 0.08) / 1.2));
      P.group.visible = true; place(P, 3.3, 7.2, 1.2); f = { brows: 'worried', eyes: 1.1, mouth: 'grit', look: [0.5, 0] }; P.armL.rotation.set(-0.3, 0, -0.3);
      const top = ptAtH(Math.min(H0, 4.0)); mit.position.set(top.x + 0.45, top.y, top.z + 0.2); mit.rotation.y = 1.2; mm = pop ? 'smug' : 'neutral';
      const zz = smooth(ROOTS + 0.25, ROOTS + 0.4, tt) * (1 - smooth(ROOTS + 1.0, ROOTS + 1.2, tt)); out.zoom = 0;
      const u = clamp((tt - sE) / (sF - sE)); pos = V3(lerp(13.5, 14.0, u), lerp(2.2, 2.8, u), lerp(14.8, 15.6, u)); look = V3(8.5, lerp(1.4, 2.4, u), 6.0); fov = 52; focus = NB.head; shadowBox(30, 160);
      if (zz > 0) { NB.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(1.2, 0.1, 2.2)), zz); look.lerp(tv, zz); fov = lerp(fov, 30, zz); }
      B2(NB.head, 'MY TULIPS!', ROOTS + 0.2, sF, 50, 0.5); cc.update(VT, 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.7, r: 0.13, show: smooth(ROOTS + 1.3, ROOTS + 1.6, tt), ring: '#5ab84a' }; }
    else { // ---- F: year 10, the town from above: 20 million seeds, gardens sprouting everywhere ----
      shadowBox(70, 400); P.group.visible = true; place(P, 2.0, 3.55, 0); P.armL.rotation.set(-2.5, 0, -0.5); P.armR.rotation.set(-2.5, 0, 0.5); f = { brows: 'up', eyes: 1.3, mouth: 'open', open: 1.5 };
      const br = tr.ends[Math.min(tr.ends.length - 1, 14)] || tr.tip; const mp = ptAtH(11.5); mit.position.set(mp.x + 0.35, mp.y, mp.z + 0.3); mit.rotation.y = 0.4; mit.scale.setScalar(1.3); mm = tt < T.ST ? 'smug' : tt < STE ? 'stare' : 'smug';
      // seeds: blown from the crown over the town (looping drift)
      seeds.count = NSEED; for (let i = 0; i < NSEED; i++) { const [r1, r2, r3, r4] = SD[i]; const ph = ((tt - sF) * (0.12 + 0.1 * r4) + r1) % 1; const d = ph * 70; const ang = -0.2 + r2 * 1.9; const x = 1.5 + Math.cos(ang) * d + Math.sin(tt * 1.3 + i) * 0.6, z = 5.5 + Math.sin(ang) * d * 0.9 + 4; const y = 12 + r3 * 5 - ph * 8 + Math.sin(tt * 2 + i * 1.7) * 0.4; m4.compose(v.set(x, Math.max(0.5, y), z), q.identity(), s3.setScalar(0.75)); seeds.setMatrixAt(i, m4); } seeds.instanceMatrix.needsUpdate = true;
      spr = sprouts([...SPR, ...ROOTSP.map(([x, z], i) => ({ x, z, s: 1.3, ry: i * 1.7, d: 0 }))], (p, i) => p.d === 0 ? 1 : clamp((tt - sF - 0.4 - p.d * 2.6) / 1.4));
      NB.group.visible = true; place(NB, 9.8, 9.2, -0.4); NB.headPivot.rotation.x = -0.4; setFace(NB, { brows: 'worried', eyes: 1.3, mouth: 'o' }); life(NB, tt, 0.4);
      if (tt < T.ST) { const u = clamp((tt - sF) / (T.ST - sF)); const k = easeInOut(u); pos = V3(lerp(8, 20, k), lerp(8, 18, k), lerp(17, 32, k)); look = V3(lerp(2.5, 2, k), lerp(8, 6.5, k), lerp(5, 7, k)); fov = 54; }
      else { const u = clamp((tt - STE) / (TOT - STE)); const k = easeOut(u); pos = V3(lerp(13, 15.5, k), lerp(11, 12.5, k), lerp(23, 26.5, k)); look = V3(2.2, lerp(7.2, 7.0, k), 5.5); fov = 54; }
      focus = tipObj;
      cc.update(VT, mm === 'stare' ? 'unimpressed' : 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.76, r: 0.13, show: smooth(T.l10 + 0.4, T.l10 + 0.7, tt), ring: '#a070e0' };
      B2(NB.head, 'NOT AGAIN!', sF + 1.2, sF + 2.8, 42, 0.5); }

    sproutStem.count = spr[0]; sproutLeaf.count = spr[1]; sproutStem.instanceMatrix.needsUpdate = sproutLeaf.instanceMatrix.needsUpdate = true;
    tulips.visible = loc === 'E' ? tt < ROOTS + 0.6 : loc !== 'F';
    setFace(P, f); life(P, tt, loc === 'A' && tt > T.l3 ? 0.1 : 0.35, { noBlink: loc === 'A' && tt > T.l3 && tt < T.l3 + 1.3 });
    setCatFace(mit, mm, 0.6); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    // camera + Mittens' stare
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look); const zs = tt > T.ST - 0.05 && tt < STE + 0.1 ? smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(STE - 0.1, STE + 0.1, tt)) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); mit.getWorldPosition(tv); tv.y += 0.5; const u = smooth(T.ST, STE, tt), dd = lerp(2.4, 1.6, u); const dir = V3(0.55, 0.15, 0.82).normalize(); cam.position.lerp(tv.clone().add(dir.multiplyScalar(dd)), zs); cam.lookAt(look.clone().lerp(tv, zs)); cam.fov = lerp(fov, 32, zs); out.shake = 0; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    sun.target.position.set(look.x, 0, look.z); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).add(v.set(0.5, D.el + 0.25, 0.75).normalize().multiplyScalar(120));
    (zs > 0.5 ? mit : P.head).getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(cam.position).sub(tv).normalize().multiplyScalar(1.6)).add(v.set(0, 0.3, 0)); faceL.intensity = loc === 'F' && zs < 0.5 ? 0 : 1.3;
    out.scene = S; out.camera = cam; out.zoom = zs; out.focus = zs > 0.5 ? mit : focus; out.loc = loc; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function ageText(a) { if (a <= 0) return '0 DAYS'; if (a < 31 / 365) { const d = Math.max(1, Math.round(a * 365)); return d + (d === 1 ? ' DAY' : ' DAYS'); } if (a < 0.999) { const m = Math.max(1, Math.round(a * 12)); return m + (m === 1 ? ' MONTH' : ' MONTHS'); } const y = Math.floor(a + 0.001); return y + (y === 1 ? ' YEAR' : ' YEARS'); }
  const hTxt = (h) => h < 1 ? Math.round(h * 100) + ' cm TALL' : h.toFixed(1) + ' m TALL';
  const LAB = t => t < T.l2 ? 'PRINCESS TREE: UP TO 4.6 m A YEAR' : t < T.l3 ? 'SEEDS FLY ON THE WIND' : t < sB ? 'LEAF: UP TO 66 cm' : t < T.l5 ? 'NEEDS SUNLIGHT' : t < sC ? "MITTENS' NEW BED" : t < sD ? 'AUTUMN: EVERY LEAF FALLS' : t < sE ? 'YOUR HOUSE: 8 m' : t < sF ? 'ROOTS SPROUT NEW TREES' : '20 MILLION SEEDS A YEAR';
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF A TREE GREW', size: 100 }, { text: 'IN YOUR BEDROOM?', size: 112, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.65, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 340, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) return; const titleOn = t < 2.9; const y0 = titleOn ? 420 : 40; const a = age(tt); const at = ageText(a); const bump = at !== ageText(age(Math.max(RW, tt - 0.12))) ? 1 : 0;
    ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 125); const fsz = 132; ctx.scale(1 + 0.08 * bump, 1 + 0.08 * bump); ctx.font = `900 60px ${FONT}`; strokeT(ctx, 'TREE AGE', 0, -fsz * 0.8, '#ffffff', 12); ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, at, 0, 18, '#ffd23f', 18); ctx.restore();
    ctx.font = `900 58px ${FONT}`; strokeT(ctx, hTxt(height(a)), 540, y0 + 222, '#ffffff', 11);
    if (!titleOn) { const lab = LAB(tt); ctx.shadowBlur = 0; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 48; ctx.fillStyle = 'rgba(46,140,70,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 258, w, 64, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 291); }
    ctx.restore();
    if (s.hold) return;
    if (seedOne.visible) { const p = proj(seedOne.position, s.camera); if (p) { ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(p[0], p[1], 46 + 6 * Math.sin(t * 10), 0, 6.283); ctx.stroke(); ctx.restore(); } }
    for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1460), txt, tt - a0, { dur: b - a0, size }); } }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
