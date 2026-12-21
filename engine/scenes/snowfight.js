import { clamp, lerp, smooth, easeInOut, easeOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, softTex, makeSkyDome, RoundedBoxGeometry } from './lib.js';
// Dec 21 episode: "What if a snowball fight never stopped?"  TYPE DUEL (you vs the neighbours' kids), counter = SNOWBALL n (n x 0.1 kg of snow).
// One street (along z): your house on the -x side, the kids' house on the +x side. Then the rooftops, night, and the whole town from above
// with all its snow in two giant forts. Frame 0 = that end state, then REWIND.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 3.2, l2: 5.7, l3: 9.0, l4: 12.5, l5: 15.7, l5b: 17.35, l6: 18.6, l7: 22.0, ST: 24.55, l8: 26.3, l9: 29.2, l10: 33.3, l11: 35.3 };
const TOT = 37.6; export { TOT, T };
const HOLD = 1.5, RW = 3.0, HIT = 6.1;
const sA2 = 6.25, sA2b = 7.5, sA3 = 9.0, sB = 12.45, PLOW = 15.5, BOOM = 17.3, sC1 = 18.5, MELT = 18.75, sC2 = 21.9, sD = 26.2, sE = 29.1, sE2 = 33.2, sE3 = 35.2, FREEZE = 27.0;
export { HIT, PLOW, BOOM, MELT, FREEZE };
const ramp = (t, a, b, x, y, e = (u) => u) => lerp(x, y, e(clamp((t - a) / (b - a))));
function balls(t) { // snowballs thrown so far
  if (t < HIT) return 0; if (t < sA3) return 1 + Math.floor(Math.max(0, t - 7.6) * 4);
  if (t < sB) return Math.round(ramp(t, sA3, sA3 + 0.7, 7, 3000, easeOut) + Math.max(0, t - 9.7) * 40);
  if (t < sC1) return Math.round(ramp(t, sB, sB + 0.7, 3100, 20000, easeOut) + Math.max(0, t - 13.2) * 2400);
  if (t < sC2) return Math.round(ramp(t, MELT, MELT + 0.75, 32000, 800000, easeOut));
  if (t < sD) return Math.round(800000 + (t - sC2) * 61000);
  if (t < sE) return Math.round(ramp(t, sD, sD + 0.8, 1062000, 5300000, easeOut) + Math.max(0, t - 27) * 410000);
  return Math.round(ramp(t, T.l9, T.l9 + 1.1, 6100000, 1000000000, easeOut) + Math.max(0, t - (T.l9 + 1.1)) * 1234567);
}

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
  S.fog = new THREE.Fog(0xffe8d4, 80, 600);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 8000);
  const hemi = new THREE.HemisphereLight(0xf4f6ff, 0xb8a890, 1.05); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd6a8, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; S.add(sun, sun.target);
  const sc = sun.shadow.camera; const shadowBox = (r, far) => { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = far; sc.updateProjectionMatrix(); };
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3); S.add(faceL);
  const lampLs = []; for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffb060, 0, 26, 1.4); S.add(l); lampLs.push(l); }
  const sTex = softTex(THREE, 128);
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.92 });
  const iceM = new THREE.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.12, metalness: 0.05, emissive: 0x2a6aa0, emissiveIntensity: 0.35, transparent: true, opacity: 0.93 });
  const white = M(0xfffaf0, 0.65), dk = M(0x22242a, 0.7), glass = M(0x9fd0ee, 0.12, 0.25), steel = M(0xaab4c0, 0.35, 0.5), wood = M(0x9a6a40, 0.8);

  // ---------- ground ----------
  const grass = mesh(new THREE.PlaneGeometry(4000, 4000), M(0x7fae5a, 0.95), 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false; grass.name = 'ground';
  const roadM = M(0x5d606a, 0.92), walkM = M(0xc8c0b4, 0.95);
  for (const x of [0, -190, 190, -320, 320]) { const r = mesh(new THREE.PlaneGeometry(8, 4000), roadM, x, 0.0, 0); r.rotation.x = -Math.PI / 2; r.castShadow = false; r.name = 'road';
    for (const s of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(1.6, 4000), walkM, x + s * 4.8, 0.01, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; } }
  for (const z of [-170, 170, -400, 400]) { const r = mesh(new THREE.PlaneGeometry(4000, 8), roadM, 0, 0.004, z); r.rotation.x = -Math.PI / 2; r.castShadow = false; }
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xf0e0a0 }), 70); for (let i = 0; i < 70; i++) { m4.compose(v.set(0, 0.012, -210 + i * 6), q.setFromEuler(eu.set(-Math.PI / 2, 0, 0)), s3.set(1, 1, 1)); dash.setMatrixAt(i, m4); } S.add(dash);
  const snowG = mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, transparent: true }), 0, 0.03, 0); snowG.rotation.x = -Math.PI / 2; snowG.castShadow = false; snowG.name = 'snowground';
  // lumpy snow drifts along the yards (fade with the snow)
  const drifts = new THREE.InstancedMesh(SP(1, 14, 8), snowG.material, 80); { const r = rng(5); for (let i = 0; i < 80; i++) { const s = i % 2 ? 1 : -1; m4.compose(v.set(s * (5.8 + r() * 5), -0.25, -60 + r() * 120), q.identity(), s3.set(1.2 + r() * 1.5, 0.5, 1 + r() * 2)); drifts.setMatrixAt(i, m4); } } drifts.receiveShadow = true; S.add(drifts);

  // ---------- street houses (detailed, z = -56..56) ----------
  const WALL = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee, 0xe9c39a, 0xb9dc9a, 0xffc0a0], TRIM = [0x2f6f8f, 0xb5483a, 0x3a5a9a, 0x2f7a5a, 0x6a4a8a, 0xc0603a];
  const roofShape = new THREE.Shape(); roofShape.moveTo(-4.6, 0); roofShape.lineTo(0, 3.1); roofShape.lineTo(4.6, 0); roofShape.lineTo(-4.6, 0);
  const roofG = new THREE.ExtrudeGeometry(roofShape, { depth: 11.6, bevelEnabled: false }).translate(0, 0, -5.8);
  const capShape = new THREE.Shape(); capShape.moveTo(-4.75, -0.05); capShape.lineTo(0, 3.32); capShape.lineTo(4.75, -0.05); capShape.lineTo(3.9, 0.55); capShape.lineTo(0, 3.0); capShape.lineTo(-3.9, 0.55);
  const capG = new THREE.ExtrudeGeometry(capShape, { depth: 11.8, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 }); // z from 0 to 11.8 -> scale.z shrinks it
  const houses = [];
  const HZ = [-56, -42, -28, -14, 0, 14, 28, 42, 56];
  for (const side of [-1, 1]) HZ.forEach((z, k) => {
    const g = new THREE.Group(); g.position.set(side * 16, 0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; S.add(g); // local +z faces the street
    const hh = 6; const wm = M(WALL[(k * 4 + (side > 0 ? 3 : 0)) % WALL.length], 0.85), tc = M(TRIM[(k * 5 + (side > 0 ? 2 : 0)) % TRIM.length], 0.6);
    mesh(BX(11, hh, 8), wm, 0, hh / 2, 0, g);
    const rf = mesh(roofG, M([0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][(k + side + 2) % 4], 0.8), 0, hh, 0, g); rf.rotation.y = Math.PI / 2; // ridge along local x (the street direction)
    for (const fl of [1.6, 4.3]) for (const dx of [-3.3, 0, 3.3]) { if (fl < 2 && dx === 0) continue; mesh(BX(1.5, 1.6, 0.12), white, dx, fl, 4.02, g); mesh(BX(1.2, 1.3, 0.1), glass, dx, fl, 4.06, g); for (const s of [-1, 1]) mesh(BX(0.45, 1.5, 0.08), tc, dx + s * 1.0, fl, 4.05, g); }
    mesh(BX(1.3, 2.3, 0.14), tc, 0, 1.15, 4.05, g); mesh(SP(0.07, 8, 6), M(0xffd23f, 0.3, 0.6), 0.45, 1.15, 4.16, g); mesh(BX(2.4, 0.25, 1.4), M(0xd8d0c4, 0.9), 0, 0.12, 4.7, g);
    mesh(BX(0.9, 2.0, 0.9), M(0xa0503a, 0.85), 2.8, hh + 2.6, -1.2, g);
    const cap = mesh(capG, snowM, 0, hh, 0, g); cap.rotation.y = Math.PI / 2; cap.position.x = -5.9; cap.castShadow = false; // extruded along local +x from -5.9
    houses.push({ g, cap, side, z, k });
  });
  const myHouse = houses.find(h => h.side < 0 && h.z === 0), kidHouse = houses.find(h => h.side > 0 && h.z === 0);
  // driveway (yours) with its own snow layer, half shovelled at the start
  const drive = mesh(BX(8, 0.06, 3.2), M(0x8a8c94, 0.9), -8, 0.045, 4.4); drive.castShadow = false;
  const driveSnow = mesh(BX(1, 0.22, 3.2), snowM, 0, 0.12, 4.4); driveSnow.castShadow = false;
  const shovel = new THREE.Group(); mesh(CY(0.025, 0.025, 1.2, 8), wood, 0, 0.6, 0, shovel); mesh(RB(0.36, 0.03, 0.3, 0.01), M(0xe8303a, 0.5), 0, 0.0, 0.12, shovel); S.add(shovel);
  // lamps
  const lamps = []; for (const [x, z] of [[-4.9, -9], [4.9, 9], [-4.9, 24]]) { const l = new THREE.Group(); mesh(CY(0.07, 0.1, 4.4, 8), M(0x2f3a44, 0.4, 0.5), 0, 2.2, 0, l); const b = mesh(SP(0.26, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffb050, emissiveIntensity: 0.1 }), 0, 4.5, 0, l); l.position.set(x, 0, z); S.add(l); lamps.push(b); }
  // a few parked cars, snow on top
  for (const [x, z, c] of [[-3, -18, 0xe84a4a], [3, 22, 0x3a9ad8], [-3, 32, 0xffc83a], [3, -34, 0x4ab08a]]) { const g = new THREE.Group(); mesh(RB(1.8, 0.8, 4.2, 0.3), M(c, 0.35, 0.2), 0, 0.6, 0, g); mesh(RB(1.6, 0.6, 2.3, 0.24), M(c, 0.35, 0.2), 0, 1.25, -0.2, g); mesh(RB(1.64, 0.3, 2.34, 0.1), M(0x2c4456, 0.12, 0.4), 0, 1.25, -0.2, g); const sn = mesh(RB(1.5, 0.22, 2.1, 0.1), snowM, 0, 1.62, -0.2, g); sn.userData.snow = true; for (const sx of [-0.85, 0.85]) for (const sz of [-1.35, 1.35]) { const w = mesh(CY(0.34, 0.34, 0.24, 14), dk, sx, 0.34, sz, g); w.rotation.z = Math.PI / 2; } g.position.set(x, 0, z); S.add(g); }

  // ---------- town filler (far houses, instanced) ----------
  const FH = []; { const r = rng(31); for (const sx of [0, -190, 190, -320, 320]) for (const side of [-1, 1]) for (let z = -460; z <= 460; z += 15) { const x = sx + side * 16; if (sx === 0 && Math.abs(z) < 64) continue; if (Math.abs(z - 170) < 9 || Math.abs(z + 170) < 9 || Math.abs(Math.abs(z) - 400) < 9) continue;
      if (Math.hypot(x - 85, z) < 66 || Math.hypot(x + 85, z) < 66) continue; FH.push({ x, z, side, w: 10 + r() * 2.5, h: 4.5 + r() * 3, c: WALL[Math.floor(r() * WALL.length)], rc: [0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][Math.floor(r() * 4)], tr: r() }); } }
  const fBody = new THREE.InstancedMesh(BX(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.85 }), FH.length);
  const fRoof = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).scale(1 / 9.2, 1 / 3.1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), FH.length);
  const fCap = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).scale(1 / 9.2, 1 / 3.1, 1), snowM, FH.length);
  { const col = new THREE.Color(); FH.forEach((h, i) => { m4.compose(v.set(h.x, 0, h.z), q.identity(), s3.set(8, h.h, h.w)); fBody.setMatrixAt(i, m4); fBody.setColorAt(i, col.set(h.c));
    m4.compose(v.set(h.x, h.h, h.z), q.identity(), s3.set(9.2, 3.1, h.w * 1.04)); fRoof.setMatrixAt(i, m4); fRoof.setColorAt(i, col.set(h.rc)); m4.compose(v.set(h.x, h.h + 0.12, h.z), q.identity(), s3.set(9.5, 3.15, h.w * 1.06)); fCap.setMatrixAt(i, m4); }); }
  fBody.castShadow = fRoof.castShadow = true; fBody.receiveShadow = true; S.add(fBody, fRoof, fCap);
  const FT = []; { const r = rng(77); for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 900, z = (r() - 0.5) * 900; if (Math.abs(x) < 26 && Math.abs(z) < 70) continue; if (Math.hypot(x - 85, z) < 62 || Math.hypot(x + 85, z) < 62) continue; if ([0, -190, 190, -320, 320].some(sx => Math.abs(x - sx) < 24)) continue; FT.push([x, z, 2 + r() * 2.5, r()]); } }
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.6, 9).translate(0, 2.0, 0), M(0x3f7a4a, 0.85), FT.length); FT.forEach(([x, z, s], i) => { m4.compose(v.set(x, 0, z), q.identity(), s3.set(s, s, s)); trees.setMatrixAt(i, m4); }); trees.castShadow = true; S.add(trees);

  // ---------- forts ----------
  function makeFort(flagTxt, flagCol, side) { const g = new THREE.Group(); const parts = [];
    const add = (geo, x, y, z) => { const o = mesh(geo, snowM, x, y, z, g); parts.push(o); return o; };
    add(RB(0.6, 1.0, 4.4, 0.18), 0, 0.5, 0); add(RB(1.6, 1.0, 0.6, 0.18), -side * 0.5, 0.5, -2.0); add(RB(1.6, 1.0, 0.6, 0.18), -side * 0.5, 0.5, 2.0);
    for (let i = 0; i < 6; i++) add(RB(0.6, 0.32, 0.45, 0.12), 0, 1.12, -1.95 + i * 0.78);
    const pole = mesh(CY(0.03, 0.03, 1.6, 8), wood, 0, 1.6, -2.0, g); const fl = mesh(new THREE.PlaneGeometry(0.9, 0.5), signM(flagTxt, flagCol, '#fff', 256, 140, 76), -side * 0.46, 2.1, -2.0, g); fl.rotation.y = side < 0 ? 0 : Math.PI;
    const ic = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.34, 6).rotateX(Math.PI).translate(0, -0.17, 0), iceM, 26); { const r = rng(side > 0 ? 3 : 4); for (let i = 0; i < 26; i++) { m4.compose(v.set(side * 0.31, 0.95, -2.1 + i * 0.165), q.identity(), s3.set(1, 0.6 + r() * 1.2, 1)); ic.setMatrixAt(i, m4); } } g.add(ic);
    g.userData = { parts, ic, fl, pole }; S.add(g); return g; }
  const myFort = makeFort('YOU', '#e0343a', -1); myFort.position.set(-5.7, 0, 1.0);
  const kidFort = makeFort('KIDS', '#2fa84a', 1); kidFort.position.set(5.7, 0, 1.0);
  const bank = []; for (let i = 0; i < 30; i++) { const b = mesh(RB(1.4, 1, 4.3, 0.4), snowM, 4.9, 0, -60 + i * 4.1); b.castShadow = true; bank.push(b); }
  // giant forts (end state): 40 m tall truncated cones with battlements and flags
  function bigFort(x, flagTxt, flagCol) { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(15, 55, 40, 64, 6), snowM, 0, 20, 0, g); c.name = 'bigfort';
    { const p = c.geometry.attributes.position; const r = rng(x > 0 ? 8 : 9); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -19.9 && y < 19.9) { const k = 1 + (r() - 0.5) * 0.06; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } c.geometry.computeVertexNormals(); }
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; const b = mesh(RB(3.4, 3.2, 3.0, 0.6), snowM, Math.cos(a) * 14, 41.4, Math.sin(a) * 14, g); b.rotation.y = -a; }
    mesh(CY(0.4, 0.4, 22, 10), wood, 0, 51, 0, g); const f = mesh(new THREE.PlaneGeometry(16, 9), signM(flagTxt, flagCol, '#fff', 512, 290, 200), x < 0 ? 8 : -8, 57.5, 0, g); f.rotation.y = x < 0 ? -0.25 : 0.25;
    g.position.set(x, 0, 0); S.add(g); return g; }
  const bigMine = bigFort(-85, 'YOU', '#e0343a'), bigKids = bigFort(85, 'KIDS', '#2fa84a');

  // ---------- plow ----------
  const plow = new THREE.Group(); { const y = M(0xffa21a, 0.45, 0.1); mesh(RB(2.5, 2.2, 3.2, 0.3), y, 0, 2.0, 0.4, plow); mesh(RB(2.3, 1.0, 1.6, 0.2), M(0x2c4456, 0.12, 0.4), 0, 2.55, 1.35, plow); mesh(RB(2.5, 1.3, 4.2, 0.2), y, 0, 1.2, -3.0, plow); mesh(BX(2.4, 0.4, 7.4), dk, 0, 0.55, -1.3, plow);
    for (const sx of [-1.1, 1.1]) for (const sz of [1.2, -1.8, -4.0]) { const w = mesh(CY(0.6, 0.6, 0.45, 18), dk, sx, 0.6, sz, plow); w.rotation.z = Math.PI / 2; }
    const bl = mesh(RB(3.6, 1.3, 0.25, 0.08), M(0xffd23f, 0.4, 0.3), 0.3, 0.7, 2.9, plow); bl.rotation.y = 0.5; plow.userData.beacon = mesh(SP(0.18, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffa020, emissive: 0xff8000, emissiveIntensity: 1.5 }), 0, 3.2, 0.6, plow);
    mesh(new THREE.PlaneGeometry(2.0, 0.5), signM('CITY PLOW', '#ffffff', '#c05a00', 512, 128, 72), 0, 1.45, -5.12, plow).rotation.y = Math.PI; } S.add(plow);
  const DRV = makePerson(THREE, { shirt: 0xff6a1a, hair: 0x2a2a2a, skin: 0xc8906a, seed: 71, hairStyle: 'short', headScale: 1.2 }); DRV.legL.visible = DRV.legR.visible = false; DRV.group.position.set(-0.4, 1.25, 1.2); plow.add(DRV.group);
  const plowSnow = mesh(SP(1, 14, 10), snowM, 0, 0, 0); plowSnow.castShadow = false;

  // ---------- characters ----------
  const P = makePerson(THREE, { shirt: 0xd8343a, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0x4a3a30, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const scarf = mesh(new THREE.TorusGeometry(0.13, 0.055, 10, 24), M(0xffd23f, 0.8), 0, 1.5, 0, P.group); scarf.rotation.x = Math.PI / 2; mesh(RB(0.12, 0.34, 0.05, 0.02), scarf.material, 0.08, 1.3, 0.15, P.group);
  const splat = mesh(SP(0.1, 14, 10), snowM, 0, 0.16, 0.15, P.headPivot); splat.scale.set(1.25, 1.0, 0.45); splat.castShadow = false;
  const hand = new THREE.Group(); hand.scale.setScalar(1.6); S.add(hand); const handBall = mesh(SP(0.075, 12, 9), snowM, 0, 0, 0, hand);
  const mkKid = (shirt, hat, hair, skin, seed) => { const Q = makePerson(THREE, { shirt, pants: 0x34405e, hair, skin, seed, hairStyle: 'short', headScale: 1.42, eyeScale: 1.45 }); Q.group.scale.setScalar(0.72); const h = mesh(new THREE.SphereGeometry(0.18, 20, 12, 0, 6.3, 0, Math.PI * 0.5), M(hat, 0.8), 0, 0.17, 0, Q.headPivot); h.scale.set(1.05, 1.1, 1.05); mesh(SP(0.07, 12, 8), M(0xffffff, 0.9), 0, 0.37, 0, Q.headPivot); S.add(Q.group); return Q; };
  const K1 = mkKid(0x2fa84a, 0xffd23f, 0x3b2416, 0xd8a07a, 21), K2 = mkKid(0x3a7bd5, 0xff5a8a, 0xe0a040, 0xf4c4a0, 23);
  const NB = [[0x8e5bb5, 0x1a1a1a, 0xb5835a, -1, -14], [0xf28c38, 0x9a4a1a, 0xf1c6a5, 1, -14], [0x4caf7a, 0xe4e4ea, 0xe8b890, -1, 14], [0x3a7bd5, 0x3b2416, 0x8d5a3b, 1, 14], [0xffd23f, 0x6a3a1a, 0xf0c8a8, 1, -28], [0xe84a8a, 0x1a1a1a, 0xd8a07a, -1, -28]].map(([s, h, k, side, z], i) => { const Q = makePerson(THREE, { shirt: s, hair: h, skin: k, seed: 40 + i * 3, hairStyle: i % 3 === 2 ? 'long' : 'short', headScale: 1.25 }); S.add(Q.group); return { Q, side, z }; });
  const GM = makePerson(THREE, { shirt: 0xff8ac0, pants: 0x5a4a6a, hair: 0xe8e8ee, skin: 0xf0c8a8, seed: 88, hairStyle: 'long', headScale: 1.24 }); S.add(GM.group); const gmShovel = shovel.clone(); S.add(gmShovel); const myShovel2 = shovel.clone(); S.add(myShovel2);
  const TEEN = makePerson(THREE, { shirt: 0x222a3a, hair: 0x1a1a1a, skin: 0xb5835a, seed: 93, hairStyle: 'short', headScale: 1.25 }); S.add(TEEN.group); const phone = mesh(RB(0.08, 0.16, 0.015, 0.01), M(0x111318, 0.3), 0, 0, 0);
  const bucket = mesh(CY(0.2, 0.15, 0.34, 16), M(0x2f9ae0, 0.5), 0, 0, 0); const bucketSnow = mesh(SP(0.19, 12, 8), snowM, 0, 0.18, 0, bucket); bucketSnow.scale.y = 0.5;
  const mit = makeCat(THREE, 0xf0a040); S.add(mit); const MC = mit.userData.cat; const mitSnow = mesh(SP(0.09, 12, 8), snowM, 0, 0.25, 0.06, MC.headPivot); mitSnow.scale.set(1.3, 0.7, 1.1);
  const cc = makeCatCam(THREE, 0xf0a040, 0xd8ecff);

  // ---------- snowballs ----------
  const NBALL = 700; const ballsM = new THREE.InstancedMesh(SP(1, 12, 9), snowM, NBALL); ballsM.frustumCulled = false; ballsM.castShadow = true; S.add(ballsM);
  const NP = 40; const puffs = []; for (let i = 0; i < NP; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); S.add(s); puffs.push(s); }
  const BR = rng(91); const JIT = []; for (let i = 0; i < 4096; i++) JIT.push(BR() - 0.5);
  const J = (a, b) => JIT[((a * 131 + b * 977) % 4096 + 4096) % 4096];
  // streams: {A:[x,y,z], B:[x,y,z], n, F (flight s), h (arc), r (ball radius), spread, t0, t1}
  function fly(t, streams) { let k = 0, pk = 0; for (const s of streams) { if (t < s.t0 || t > s.t1) continue; for (let j = 0; j < s.n && k < NBALL; j++) { const ph = (t - s.t0) + j * s.F / s.n; const cyc = Math.floor(ph / s.F), u = (ph % s.F) / s.F; if (ph < s.F * 0.999 && t - s.t0 < s.F && (t - s.t0) < ph - 0) {}
        const sd = s.spread, a = s.A, b = s.B; const ax = a[0] + J(j, cyc) * sd[0], az = a[2] + J(j + 7, cyc) * sd[2], bx = b[0] + J(j + 3, cyc) * sd[0] * 1.3, bz = b[2] + J(j + 5, cyc) * sd[2] * 1.3, by = b[1] + J(j + 9, cyc) * sd[1];
        const y = lerp(a[1], by, u) + s.h * 4 * u * (1 - u); m4.compose(v.set(lerp(ax, bx, u), y, lerp(az, bz, u)), q.identity(), s3.setScalar(s.r)); ballsM.setMatrixAt(k++, m4);
        if (u > 0.88 && pk < NP && s.puff) { const p = puffs[pk++]; const w = (u - 0.88) / 0.12; p.visible = true; p.position.set(bx, by + 0.1, bz); p.scale.setScalar(s.r * (4 + 10 * w)); p.material.opacity = 0.75 * (1 - w); } } }
    for (; k < NBALL; k++) { m4.compose(v.set(0, -50, 0), q.identity(), s3.setScalar(0.0001)); ballsM.setMatrixAt(k, m4); } for (; pk < NP; pk++) puffs[pk].visible = false; ballsM.instanceMatrix.needsUpdate = true; }

  // ---------- poses ----------
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function throwPose(Q, u) { u = ((u % 1) + 1) % 1; const a = u < 0.55 ? lerp(0.4, -2.75, easeInOut(u / 0.55)) : u < 0.75 ? lerp(-2.75, -0.7, easeOut((u - 0.55) / 0.2)) : lerp(-0.7, 0.4, (u - 0.75) / 0.25); Q.armR.rotation.set(a, 0, 0.15); Q.armL.rotation.set(-0.9 + 0.3 * Math.sin(u * 6.28), 0, -0.2); Q.torso.rotation.y = 0.25 * Math.sin(u * 6.28); Q.legL.rotation.x = -0.25; Q.legR.rotation.x = 0.25; }
  function duck(Q, k) { Q.legL.rotation.x = -0.9 * k; Q.legR.rotation.x = -0.9 * k; Q.legL.scale.y = Q.legR.scale.y = 1 - 0.25 * k; Q.group.position.y -= 0.35 * k; Q.group.rotation.x = 0.25 * k; }
  const place = (Q, x, z, ry, y = 0) => { Q.group.position.set(x, y, z); Q.group.rotation.y = ry; };

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.25; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.43, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; out.inset = null; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.4, exposure: 1.0, sat: 1.18, contrast: 1.05, voff: 1, bloom: 0.12, bloomThreshold: 0.95, bloomRadius: 0.4, vignette: 0.2, dof: 0, interior: false };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sA2 ? 'A1' : tt < sA2b ? 'A2' : tt < sA3 ? 'A2b' : tt < sB ? 'A3' : tt < sC1 ? 'B' : tt < sC2 ? 'C1' : tt < sD ? 'C2' : tt < sE ? 'D' : tt < sE2 ? 'E' : tt < sE3 ? 'E2' : 'E3';
    const night = loc === 'D', aerial = loc === 'E' || loc === 'E3';
    // ---- world state ----
    const melt = smooth(MELT, MELT + 0.8, tt); snowG.material.opacity = 1 - melt; snowG.visible = melt < 0.999; drifts.visible = melt < 0.5; drifts.scale.y = 1 - melt;
    S.traverse(o => { if (o.userData && o.userData.snow) o.visible = tt < MELT + 0.4; });
    const late = tt >= sE; // all snow in town is in the two big forts
    fCap.visible = tt < sD; bigMine.visible = bigKids.visible = late; myFort.visible = kidFort.visible = !late || loc === 'E2'; bank.forEach(b => b.visible = tt > PLOW && !late);
    houses.forEach(h => { h.cap.visible = !late; h.cap.scale.z = 1; });
    if (tt >= sC2 && !late) { const prog = smooth(sC2 + 0.2, sD - 0.3, tt); houses.forEach(h => { const busy = (h.side < 0 && (h.z === 0 || h.z === -14 || h.z === -28)); h.cap.scale.z = busy ? Math.max(0.001, 1 - prog * (h.z === 0 ? 0.75 : 0.6)) : 1; }); }
    if (tt >= sD && !late) houses.forEach(h => { h.cap.visible = false; });
    // fort size + ice
    const fs = tt < sA3 + 0.1 ? 0.0001 : tt < sB ? smooth(sA3 + 0.1, sA3 + 1.0, tt) : tt < sD ? 1 + 0.25 * smooth(sB, sB + 1, tt) : 1.6;
    for (const f of [myFort, kidFort]) { f.scale.set(lerp(1, 1.25, clamp(fs - 1)), Math.max(0.0001, fs), lerp(1, 1.15, clamp(fs - 1))); f.visible = f.visible && fs > 0.01; const ice = tt > FREEZE && !late; f.userData.parts.forEach(p => p.material = ice ? iceM : snowM); f.userData.ic.visible = ice; f.userData.ic.scale.y = ice ? smooth(FREEZE, FREEZE + 0.8, tt) : 0.001; f.userData.pole.visible = f.userData.fl.visible = fs > 0.6; }
    if (loc === 'E2') { myFort.visible = kidFort.visible = false; }
    plow.visible = loc === 'B' && tt > PLOW - 0.2 && tt < sC1; plowSnow.visible = plow.visible;
    driveSnow.visible = tt < sB; { const k = tt < sA3 ? 0.55 : 0.55; driveSnow.scale.x = 8 * k; driveSnow.position.x = -4 - 8 * k / 2; }
    // lighting
    const D = night ? { zen: 0x0b1640, hor: 0x2a3a78, sun: 0x8aa8ff, si: 0.55, hi: 0.5, fog: 0x1c2858 } : aerial ? { zen: 0x3f8ae8, hor: 0xffe2c4, sun: 0xffdcae, si: 2.6, hi: 1.05, fog: 0xffe8d4 } : { zen: 0x4f9ae8, hor: 0xffe0c0, sun: 0xffd6a8, si: 2.7, hi: 1.05, fog: 0xffe8d4 };
    skyU.zen.value.set(D.zen); skyU.hor.value.set(D.hor); sun.color.set(D.sun); sun.intensity = D.si; hemi.intensity = D.hi; hemi.color.set(night ? 0x8aa0ff : 0xf4f6ff); S.fog.color.set(D.fog); S.fog.near = aerial ? 300 : 80; S.fog.far = aerial ? 1400 : 600;
    lamps.forEach(b => b.material.emissiveIntensity = night ? 3 : 0.1); lampLs.forEach((l, i) => { l.intensity = night ? 22 : 0; l.position.set(i === 0 ? -4.9 : 4.9, 4.2, i === 0 ? -9 : 9); if (i === 2) l.position.set(0, 3.5, 1); });
    iceM.emissiveIntensity = night ? 0.6 : 0.3;
    // defaults
    for (const Q of [P, K1, K2, GM, TEEN, ...NB.map(n => n.Q)]) stand(Q);
    P.group.visible = K1.group.visible = K2.group.visible = true; GM.group.visible = TEEN.group.visible = false; gmShovel.visible = myShovel2.visible = phone.visible = bucket.visible = false; NB.forEach(n => n.Q.group.visible = false);
    shovel.visible = false; hand.visible = false; splat.visible = tt > HIT && tt < sA3; mitSnow.visible = tt > HIT + 0.12 && tt < sA3;
    mit.position.set(-7.2, 0, 2.2); mit.rotation.set(0, Math.PI / 2, 0); MC.headPivot.rotation.set(0, 0, 0); mit.scale.setScalar(1.15);
    let mm = 'unimpressed', f = { brows: 'neutral', eyes: 1.1, mouth: 'smile' }, kf = { brows: 'up', eyes: 1.2, mouth: 'smile' }, pos, look, fov = 50, focus = P.head, streams = [];
    const kidsThrow = (t0, n = 3) => { place(K1, 7.0, 0.2, -Math.PI / 2); place(K2, 7.0, 2.2, -Math.PI / 2); throwPose(K1, tt * 0.9); throwPose(K2, tt * 0.9 + 0.5); streams.push({ A: [6.8, 1.3, 1.2], B: [-6.6, 1.2, 1.4], spread: [0.6, 0.7, 2.6], n, F: 1.0, h: 1.4, r: 0.075, t0, t1: 99, puff: true }); };
    const meThrow = (t0, n = 2) => { place(P, -7.0, 2.2, Math.PI / 2); throwPose(P, tt * 0.85 + 0.2); streams.push({ A: [-6.8, 1.4, 1.3], B: [6.6, 1.1, 1.2], spread: [0.5, 0.6, 2.6], n, F: 1.0, h: 1.4, r: 0.075, t0, t1: 99, puff: true }); };
    shadowBox(16, 120);

    if (loc === 'A1') { // ---- the driveway ----
      place(P, -8.3, 4.4, Math.PI / 2 - 0.55); const u = (tt * 0.8) % 1; P.armL.rotation.set(-0.9 - 0.3 * Math.sin(u * 6.28), 0, -0.1); P.armR.rotation.set(-0.7 - 0.3 * Math.sin(u * 6.28), 0, 0.1); P.torso.rotation.x = 0.15; P.group.rotation.x = 0.12 + 0.08 * Math.sin(u * 6.28);
      shovel.visible = true; P.group.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv); shovel.position.copy(tv).add(v.set(0.15, -1.0, 0.2)); shovel.rotation.set(0.35, P.group.rotation.y, 0);
      const inc = tt > HIT - 1.0; f = tt < 4.6 ? { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [0, -0.6] } : inc ? { brows: 'up', eyes: 1.5, mouth: 'o', look: [0.8, 0] } : { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0.5, 0] }; if (inc) P.headPivot.rotation.y = 0.5;
      if (tt > HIT - 0.05) { f = { brows: 'worried', eyes: 0.3, mouth: 'open', open: 1.6 }; P.headPivot.rotation.set(-0.35, 0.3, 0.2); }
      mit.position.set(-7.2, 0.22, 5.9); mit.rotation.y = 0.6; mm = tt < 4.5 ? 'sleepy' : inc ? 'shock' : 'unimpressed';
      place(K1, 7.0, 0.6, -Math.PI / 2); throwPose(K1, clamp((tt - (HIT - 1.4)) / 1.0) * 0.75); place(K2, 7.2, 2.4, -Math.PI / 2 - 0.3); K2.armR.rotation.set(-2.6, 0, 0.3);
      if (tt > HIT - 1.0 && tt < HIT) { const u2 = (tt - (HIT - 1.0)) / 1.0; hand.visible = true; hand.position.set(lerp(6.8, -8.25, u2), lerp(1.4, 1.62, u2) + 1.3 * 4 * u2 * (1 - u2), lerp(0.7, 4.55, u2)); }
      const k = easeInOut(clamp((tt - 3) / 3.2)); pos = V3(lerp(-3.6, -4.2, k), lerp(1.7, 1.6, k), lerp(9.6, 9.0, k)); look = V3(-8.0, 1.0, 4.4); fov = 48; B2(P.head, 'PEACEFUL.', 3.6, 4.9, 46, 0.55);
      if (tt > HIT) out.shake = 0.18 * (1 - clamp((tt - HIT) / 0.25)); }
    else if (loc === 'A2') { // ---- close: snow in your face, and on Mittens ----
      place(P, -8.3, 4.4, Math.PI / 2 - 0.55); P.armL.rotation.set(-0.6, 0, -0.5); P.armR.rotation.set(-0.6, 0, 0.5); f = { brows: 'angry', eyes: 0.9, mouth: 'flat', look: [0.8, 0] }; P.headPivot.rotation.y = 0.45; shovel.visible = true; shovel.position.set(-9.2, 0, 4.9); shovel.rotation.set(0.2, 0, 0.25);
      mit.position.set(-7.5, 0.22, 5.3); mit.rotation.y = 0.9; mm = 'annoyed'; MC.headPivot.rotation.y = -0.3; place(K1, 7.0, 0.6, -Math.PI / 2); place(K2, 7.2, 2.4, -Math.PI / 2);
      const a = tt - sA2; pos = V3(-5.5 - 0.15 * a, 1.5, 7.6 - 0.15 * a); look = V3(-8.0, 1.15, 4.6); fov = 44; B2(P.head, '...', sA2 + 0.3, sA2b - 0.05, 60, 0.45); }
    else if (loc === 'A2b') { // ---- the kids cheer, you throw back ----
      kidsThrow(9e9); place(K1, 6.8, 0.4, -Math.PI / 2); place(K2, 7.0, 2.3, -Math.PI / 2 - 0.2); for (const [Q, i] of [[K1, 0], [K2, 1]]) { Q.armR.rotation.set(-2.8, 0, 0.3 + 0.2 * Math.sin(tt * 12 + i)); Q.armL.rotation.set(-2.8, 0, -0.3 - 0.2 * Math.sin(tt * 12 + i)); Q.group.position.y = 0.12 * Math.abs(Math.sin(tt * 8 + i)); }
      kf = { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.5 }; meThrow(sA2b + 0.6, 1); place(P, -7.4, 3.2, Math.PI / 2 - 0.3); throwPose(P, clamp((tt - sA2b) / 1.0) * 0.8);
      f = { brows: 'angry', eyes: 1.0, mouth: 'grit', look: [0.5, 0] }; mit.position.set(-8.6, 0.22, 3.9); mit.rotation.y = 1.2; mm = 'annoyed';
      const a = (tt - sA2b) / 1.5; pos = V3(lerp(-10.5, -10.0, a), lerp(2.3, 2.4, a), lerp(6.4, 6.0, a)); look = V3(4.0, 0.9, 1.6); fov = 36; focus = K1.head;
      B2(K1.head, 'GOT YOU!', sA2b + 0.1, sA3 - 0.05, 56, 0.5); cc.update(VT, 'annoyed'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.66, r: 0.13, show: smooth(sA2b + 0.1, sA2b + 0.3, tt) * (1 - smooth(sA3 - 0.2, sA3, tt)), ring: '#ffd23f' }; }
    else if (loc === 'A3') { // ---- forts ----
      kidsThrow(sA3, 4); meThrow(sA3, 4); const dk2 = 0.5 + 0.5 * Math.sin(tt * 3.1); duck(P, dk2 * 0.6); duck(K2, (1 - dk2) * 0.5); f = dk2 > 0.5 ? { brows: 'worried', eyes: 1.3, mouth: 'grit' } : { brows: 'angry', eyes: 1.0, mouth: 'open' };
      mit.position.set(-6.3, 0.0, 2.8); mit.rotation.y = -1.0; mm = tt < sA3 + 1.2 ? 'shock' : 'smug'; const a = (tt - sA3) / 3.45; pos = V3(lerp(-11.0, -11.5, a), lerp(3.0, 3.3, a), lerp(4.8, 5.2, a)); look = V3(2.0, 0.5, -0.6); fov = 46; focus = myFort;
      B2(K2.head, 'FORT!', sA3 + 0.5, sA3 + 1.8, 52, 0.55); B2(P.head, 'MY FORT!', sA3 + 1.9, sB - 0.1, 50, 0.5); }
    else if (loc === 'B') { // ---- the whole street + the plow ----
      kidsThrow(sB, 5); meThrow(sB, 5); NB.forEach((n, i) => { const Q = n.Q; Q.group.visible = true; place(Q, n.side * 8.0, n.z + 1.5, -n.side * Math.PI / 2 + (i % 2 ? 0.25 : -0.25)); throwPose(Q, tt * 0.8 + i * 0.37); setFace(Q, { brows: i % 2 ? 'angry' : 'up', eyes: 1.2, mouth: 'open' }); life(Q, tt, 0.4);
        streams.push({ A: [n.side * 7.8, 1.5, n.z + 1.5], B: [-n.side * 7.5, 1.1, n.z + 4 * J(i, 1)], spread: [1, 0.6, 6], n: 4, F: 1.1, h: 1.8, r: 0.075, t0: sB + 0.1 * i, t1: 99, puff: true }); });
      mit.position.set(-5.85, 1.25 * 1.25, 1.6); mit.rotation.y = 1.2; const pz = ramp(tt, PLOW, BOOM, -48, 20, (u) => u); plow.position.set(2.1, 0, pz); plowSnow.position.set(2.6, 0.4, pz + 3.4); plowSnow.scale.set(1.8, 1.1 + 0.2 * Math.sin(tt * 20), 1.5);
      plow.userData.beacon.material.emissiveIntensity = 1 + Math.sin(tt * 18); bank.forEach(b => { const h = 2.0 * smooth(b.position.z + 2, b.position.z - 6, pz); b.scale.set(1, Math.max(0.001, h), 1); b.position.y = h * 0.45; });
      stand(DRV); DRV.armR.rotation.set(-2.4, 0, 0.4); setFace(DRV, { brows: 'up', eyes: 1.0, mouth: 'smile' }); life(DRV, tt, 0.3);
      const pl = tt > PLOW + 0.4; mm = pl ? 'shock' : 'happy'; f = pl ? { brows: 'up', eyes: 1.5, mouth: 'o', look: [0.6, 0] } : { brows: 'angry', eyes: 1.1, mouth: 'smile' };
      pos = V3(lerp(-3.5, -2.5, (tt - sB) / 6), 4.8, lerp(17, 15.5, (tt - sB) / 6)); look = V3(0.5, 0.8, -5); fov = 54; focus = myFort;
      B2(NB[2].Q.head, 'TEAM YOU!', sB + 0.4, sB + 1.8, 44, 0.5); B2(NB[1].Q.head, 'TEAM KIDS!', sB + 1.0, sB + 2.4, 44, 0.5); B2(K1.head, 'YESSS!', PLOW + 1.2, BOOM, 52, 0.55);
      if (tt > PLOW + 0.4 && tt < BOOM) { cc.update(VT, 'shock'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.22, y: 0.7, r: 0.13, show: smooth(PLOW + 0.4, PLOW + 0.6, tt) * (1 - smooth(BOOM - 0.15, BOOM, tt)), ring: '#ffd23f' }; }
      if (tt > BOOM && tt < BOOM + 0.65) { // boom zoom on your face: TRAITOR!
        const b = tt - BOOM; place(P, -7.0, 1.3, Math.PI / 2 - 0.45); P.armR.rotation.set(-2.6, 0, 0.5); P.armL.rotation.set(-0.4, 0, -0.6); f = { brows: 'angry', eyes: 1.5, mouth: 'open', open: 2.0 }; P.headPivot.rotation.set(-0.15, 0.25, 0);
        P.group.updateMatrixWorld(true); P.head.getWorldPosition(tv); pos = V3(tv.x + 1.35, tv.y + 0.02, tv.z + 1.0 - 0.3 * b); look = V3(tv.x, tv.y - 0.03, tv.z); fov = 34; out.boomz = true; out.shake = 0.14 * (1 - b / 0.65); } }
    else if (loc === 'C1') { // ---- out of snow ----
      const a = tt - sC1; streams.push({ A: [6.8, 1.3, 1.2], B: [-6.6, 1.2, 1.4], spread: [0.6, 0.7, 2.6], n: 3, F: 1.0, h: 1.4, r: 0.075, t0: sC1, t1: MELT + 0.6, puff: true });
      place(P, -7.4, 3.4, Math.PI / 2 - 0.4); place(K1, 7.0, 0.4, -Math.PI / 2); place(K2, 7.0, 2.6, -Math.PI / 2); const lookD = a > 0.9;
      for (const Q of [P, K1, K2]) { if (lookD) { Q.headPivot.rotation.x = 0.55; Q.armL.rotation.set(-0.7, 0, -0.2); Q.armR.rotation.set(-0.7, 0, 0.2); Q.group.rotation.x = 0.15; } }
      NB.forEach((n, i) => { if (i > 3) return; const Q = n.Q; Q.group.visible = true; place(Q, n.side * 8.5, n.z + 2, -n.side * Math.PI / 2); if (lookD) { Q.headPivot.rotation.x = 0.5; Q.armL.rotation.set(-0.5, 0, -0.6); Q.armR.rotation.set(-0.5, 0, 0.6); setFace(Q, { brows: 'worried', eyes: 1.2, mouth: 'o' }); } life(Q, tt, 0.4); });
      f = lookD ? { brows: 'worried', eyes: 1.3, mouth: 'o', look: [0, -0.8] } : { brows: 'angry', eyes: 1.0, mouth: 'grit' }; kf = lookD ? { brows: 'worried', eyes: 1.3, mouth: 'o', look: [0, -0.8] } : kf;
      mit.position.set(-5.85, 1.25 * 1.25, 2.4); mit.rotation.y = 0.9; mm = lookD ? 'unimpressed' : 'neutral'; if (lookD) MC.headPivot.rotation.x = 0.4;
      pos = V3(lerp(-2.2, -1.8, a / 3.4), lerp(2.6, 3.0, a / 3.4), lerp(9.8, 10.4, a / 3.4)); look = V3(-8.0, 0.9, 0.0); fov = 52; focus = myFort; B2(NB[3].Q.head, "WE'RE OUT!", sC1 + 1.4, sC1 + 2.8, 48, 0.5); B2(K1.head, 'ROOFS!', sC2 - 0.9, sC2, 52, 0.5); }
    else if (loc === 'C2') { // ---- rooftops ----
      const roofY = (x) => 6.2 + (-11.4 - x) * (3.1 / 4.6); // front slope of your row (side -1)
      place(P, -13.2, 3.0, 0.8, roofY(-13.2)); const u = (tt * 0.9) % 1; P.armL.rotation.set(-0.9 - 0.4 * Math.sin(u * 6.28), 0, -0.1); P.armR.rotation.set(-0.7 - 0.4 * Math.sin(u * 6.28), 0, 0.1); P.torso.rotation.x = 0.15; P.legL.rotation.x = -0.35; P.legR.rotation.x = 0.2; f = { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0, -0.5] };
      myShovel2.visible = true; P.group.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv); myShovel2.position.copy(tv).add(v.set(0.2, -1.0, 0.1)); myShovel2.rotation.set(0.3, 1.9, 0.1); bucket.visible = true; bucket.position.set(-12.6, roofY(-12.6) + 0.12, 4.3); bucket.rotation.z = -0.55;
      GM.group.visible = true; gmShovel.visible = true; place(GM, -13.4, -9.8, 0.75, roofY(-13.4)); throwPose(GM, 0.2); GM.armR.rotation.set(-0.8 - 0.4 * Math.sin(tt * 6), 0, 0.1); GM.armL.rotation.set(-0.9 - 0.4 * Math.sin(tt * 6), 0, -0.1); setFace(GM, { brows: 'angry', eyes: 1.0, mouth: 'grit' }); life(GM, tt, 0.4); GM.group.updateMatrixWorld(true); GM.armR.userData.end.getWorldPosition(tv); gmShovel.position.copy(tv).add(v.set(0.2, -1.0, 0.1)); gmShovel.rotation.set(0.3, 1.9, 0.1);
      TEEN.group.visible = true; phone.visible = true; place(TEEN, -13.0, 9.6, 0.9, roofY(-13.0)); TEEN.armR.rotation.set(-1.5, 0, 0.3); TEEN.armL.rotation.set(-1.5, 0, -0.3); setFace(TEEN, { brows: 'up', eyes: 1.3, mouth: 'open' }); life(TEEN, tt, 0.4); TEEN.group.updateMatrixWorld(true); TEEN.armR.userData.end.getWorldPosition(tv); phone.position.copy(tv).add(v.set(0.12, 0.12, 0.05)); phone.rotation.set(0, TEEN.group.rotation.y, 0);
      K1.group.visible = K2.group.visible = false; mit.position.set(-12.6, roofY(-12.6), 4.4); mit.rotation.set(0.0, 1.07, 0); mm = tt < T.ST ? 'unimpressed' : 'stare';
      streams.push({ A: [-12.5, 7.4, 2.8], B: [6.0, 1.3, 1.0], spread: [0.6, 0.5, 2.5], n: 2, F: 1.4, h: 3.5, r: 0.075, t0: sC2 + 0.8, t1: T.ST - 0.3, puff: false });
      const a = (tt - sC2) / 2.6; pos = V3(lerp(5.0, 3.5, clamp(a)), lerp(12.5, 11.8, clamp(a)), lerp(21, 19.5, clamp(a))); look = V3(-13.0, 7.6, 0.5); fov = 50; focus = P.head;
      B2(TEEN.head, 'CHAT, IS THIS REAL?', sC2 + 0.6, sC2 + 2.4, 42, 0.5); B2(GM.head, 'FOR THE KIDS!', sC2 + 1.0, T.ST - 0.2, 42, 0.5); }
    else if (loc === 'D') { // ---- night, ice forts ----
      kidsThrow(sD, 3); meThrow(sD, 3); const dk2 = 0.5 + 0.5 * Math.sin(tt * 2.7); duck(P, dk2 * 0.5); f = { brows: 'angry', eyes: 1.0, mouth: 'grit' };
      // one snowball bounces off the ice wall: clonk
      const bc = tt - 27.35; if (bc > -0.6 && bc < 0.8) { hand.visible = true; if (bc < 0) { const u = (bc + 0.6) / 0.6; hand.position.set(lerp(6.8, -5.1, u), 1.2 + 0.9 * 4 * u * (1 - u), 0.6); } else hand.position.set(-5.1 + 3.0 * bc, Math.max(0.08, 1.0 + 2.5 * bc - 6 * bc * bc), 0.6 + 0.5 * bc); }
      mit.position.set(-5.85, 1.6 * 1.28, 2.2); mit.rotation.y = -1.0; mm = tt < 27.4 ? 'unimpressed' : 'smug'; const a = (tt - sD) / 2.9; pos = V3(lerp(-11.5, -11.0, a), lerp(3.3, 3.0, a), lerp(5.2, 4.8, a)); look = V3(2.0, 0.6, -0.6); fov = 46; focus = myFort; out.bloom = 0.5; out.bloomThreshold = 0.75; out.env = 0.25; out.vignette = 0.3;
      B2(K1.head, 'CLONK?!', 27.45, sE - 0.1, 50, 0.5); }
    else if (loc === 'E2') { // ---- your driveway, finally clear ----
      place(P, -8.6, 4.4, Math.PI / 2 - 0.65); shovel.visible = true; P.armR.rotation.set(-0.3, 0, 0.25); P.armL.rotation.set(0.1, 0, -0.15); P.group.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv); shovel.position.copy(tv).add(v.set(0.1, -0.85, 0.1)); shovel.rotation.set(0.05, 0, 0.12);
      f = { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.5, 0] }; K1.group.visible = K2.group.visible = false; mit.position.set(-7.4, 0.22, 5.8); mit.rotation.y = 0.9; mm = 'smug'; bigMine.visible = true; bigKids.visible = true; myFort.visible = kidFort.visible = false;
      streams.push({ A: [-85, 41, -6], B: [85, 41, 6], spread: [10, 3, 26], n: 14, F: 3.2, h: 45, r: 1.2, t0: 0, t1: 99 }, { A: [85, 41, 6], B: [-85, 41, -6], spread: [10, 3, 26], n: 14, F: 3.2, h: 45, r: 1.2, t0: 0.4, t1: 99 });
      const a = (tt - sE2) / 2; pos = V3(lerp(5.5, 5.0, a), 1.6, lerp(15.0, 14.4, a)); look = V3(-24, lerp(13, 14.5, a), -1); fov = 62; shadowBox(30, 200); }
    else { // ---- E / E3: the town from above ----
      K1.group.visible = K2.group.visible = P.group.visible = false; mit.visible = true; mit.position.set(-85, 43.2, 2); mm = 'smug';
      for (const [A, B, d] of [[[-85, 41, -4], [85, 41, 4], 0], [[85, 41, 4], [-85, 41, -4], 1.6]]) streams.push({ A, B, spread: [10, 3, 26], n: 18, F: 3.2, h: 45, r: 2.0, t0: d, t1: 99 });
      for (let i = 0; i < 6; i++) { const z = -150 + i * 60, sx = i % 2 ? 190 : -190; streams.push({ A: [sx, 2, z], B: [-sx * 0.95, 2, z + 30], spread: [6, 0, 30], n: 6, F: 4.0, h: 70, r: 1.1, t0: i * 0.3, t1: 99 }); }
      const k = loc === 'E' ? easeInOut(clamp((tt - sE) / 4.1)) : 1, k2 = loc === 'E3' ? easeInOut(clamp((tt - sE3) / 2.4)) : 0;
      pos = V3(lerp(lerp(-165, -215, k), -232, k2), lerp(lerp(62, 118, k), 126, k2), lerp(lerp(140, 150, k), 156, k2)); look = V3(lerp(lerp(-40, 2, k), 6, k2), lerp(lerp(30, 14, k), 12, k2), lerp(lerp(10, -10, k), -12, k2)); fov = 50; focus = bigMine; shadowBox(260, 900); out.vignette = 0.15;
      cc.update(VT, tt < sE + 1.2 ? 'shock' : 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.76, y: 0.77, r: 0.14, show: loc === 'E3' ? 1 : smooth(sE + 0.6, sE + 0.9, tt), ring: '#ffd23f' }; }

    // faces + life
    setFace(P, f); life(P, tt, 0.35); for (const Q of [K1, K2]) { setFace(Q, kf); life(Q, tt, 0.4); }
    setCatFace(mit, mm, 0.6); if (mm === 'stare') { const cs = mit.userData.catState; cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    fly(tt, streams);
    // camera + Mittens' stare
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look); const zs = tt > T.ST - 0.05 && tt < sD ? smooth(T.ST - 0.05, T.ST + 0.25, tt) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); mit.getWorldPosition(tv); tv.y += 0.42; const u = smooth(T.ST, sD, tt), dd = lerp(2.4, 1.6, u); const dir = V3(1.0, 0.25, 0.55).normalize(); cam.position.lerp(tv.clone().add(dir.multiplyScalar(dd)), zs); cam.lookAt(look.clone().lerp(tv, zs)); cam.fov = lerp(fov, 32, zs); out.shake = 0; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    sun.target.position.set(look.x, 0, look.z); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).add(v.set(0.55, aerial ? 0.6 : 0.42, 0.7).normalize().multiplyScalar(aerial ? 500 : 60));
    (zs > 0.5 ? mit : P.head).getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(cam.position).sub(tv).normalize().multiplyScalar(1.6)).add(v.set(0, 0.3, 0)); faceL.intensity = aerial ? 0 : night ? 2.2 : 1.2;
    out.scene = S; out.camera = cam; out.zoom = zs; out.focus = zs > 0.5 ? mit : focus; out.loc = loc; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const N0 = (n) => Math.round(n).toLocaleString('en-US');
  const mass = (n) => { const kg = n * 0.1; if (n === 0) return 'NO SNOW USED YET'; if (kg < 1) return `${Math.round(kg * 1000)} g OF SNOW`; if (kg < 1000) return `${N0(kg)} kg OF SNOW`; return `${N0(kg / 1000)} TONNES OF SNOW`; };
  const LAB = t => t < HIT ? 'SNOW ON THE GROUND: 20 cm' : t < sA3 ? 'ONE SNOWBALL: 100 g' : t < sB ? 'ENOUGH FOR A WALL: 300 kg' : t < PLOW ? 'THE WHOLE STREET JOINS' : t < sC1 ? 'PLOW SNOWBANK: 2 m' : t < sC2 ? 'ALL THE SNOW ON YOUR STREET: 80 t' : t < sD ? 'THE ONLY SNOW LEFT: ROOFS' : t < sE ? 'NIGHT: −10 °C' : t < T.l10 ? 'EACH FORT: 40 m TALL' : "ALL THE TOWN'S SNOW: 100,000 t";
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF A SNOWBALL FIGHT', size: 92 }, { text: 'NEVER STOPPED?', size: 112, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.95, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '◀◀ REWIND', 540, 340, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3 || s.boomz) return; const titleOn = t < 3.2; const y0 = titleOn ? 420 : 40; const n = balls(tt); const bump = n !== balls(Math.max(RW, tt - 0.12)) ? 1 : 0;
    ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 125); const big = N0(n); const fsz = big.length > 9 ? 118 : 140; ctx.scale(1 + 0.08 * bump, 1 + 0.08 * bump); ctx.font = `900 64px ${FONT}`; strokeT(ctx, 'SNOWBALL', 0, -fsz * 0.78, '#ffffff', 12); ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, big, 0, 18, '#ffd23f', 18); ctx.restore();
    ctx.font = `900 58px ${FONT}`; strokeT(ctx, mass(n), 540, y0 + 222, '#ffffff', 11);
    if (!titleOn) { const lab = LAB(tt); ctx.shadowBlur = 0; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 48; ctx.fillStyle = s.loc === 'D' ? 'rgba(40,110,200,0.95)' : 'rgba(60,70,170,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 258, w, 64, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 291); }
    ctx.restore();
    if (s.hold) return; for (const [o, txt, a, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 520, 1500), txt, tt - a, { dur: b - a, size }); } }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
