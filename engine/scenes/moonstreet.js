import { clamp, lerp, smooth, easeInOut, easeOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace as setFace0, life, drawTitleTimed, drawBubble, softTex, makeSkyDome, stars, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 18 episode: "What if your street had Moon gravity for one day?"  TYPE RULE CHANGE, counter = the clock (8 AM -> 11:59:59 PM) + one big number per step.
// Place (new): a street of narrow gabled town houses; one step = one new spot on it: your stoop, the garage hoop, grandma's balcony, the bus stop + fruit stall,
// the road with the speed bump, the roof, the air above the street at night.
// Real physics: g = 1.62; every flight on screen is a true parabola (only the truck and Mittens' jump are time-scaled).
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l1: 2.95, l2: 5.65, l3: 8.1, l4: 11.25, l5: 14.55, l6: 18.45, l7: 22.85, ST: 26.8, l8: 28.2, l9: 30.9, l10: 35.3 };
const TOT = 37.0; export { TOT, T };
const HOLD = 1.5, RW = 2.95, G = 1.62;
const HOP = 5.2, HOPV = 2.97, DUNK = T.l3 + 0.25, BRAKE = T.l5 + 1.05, CRASH = T.l5 + 2.9, BUMP = T.l6 + 1.35, LANDT = BUMP + 2.4, CAT0 = T.l7 + 0.75, CAT1 = T.l7 + 2.75;
const APEX = 35.0, APH = 23.0, LAUNCH = APEX - Math.sqrt(2 * APH / G); export { HOP, DUNK, CRASH, BUMP, LANDT, CAT0, CAT1, LAUNCH };
// lib's 'worried' brows tilt the angry way: flip them so worried reads as worried
const setFace = (Q, f = {}) => { setFace0(Q, f); if (f.brows === 'worried') { Q.browL.rotation.z = 0.32; Q.browR.rotation.z = -0.32; Q.browL.position.y = Q.browR.position.y = 0.256; } };
const flight = (t) => APH - 0.5 * G * (t - APEX) ** 2;

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), s3 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const S = new THREE.Scene(); const ST = new THREE.Group(); // ST = static world, merged by material at the end
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (parent || S).add(o); return o; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  await document.fonts.ready;

  // ---------------- light ----------------
  const sky = makeSkyDome(THREE, 0x3f8ae8, 0xffe2b8, [-0.5, 0.45, 0.7]); sky.scale.setScalar(2500); S.add(sky); const skyU = sky.material.uniforms;
  const starPts = stars(THREE, 1800, 2000, 17); S.add(starPts); starPts.material.transparent = true;
  S.fog = new THREE.Fog(0xffe6c8, 60, 420);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 6000);
  const hemi = new THREE.HemisphereLight(0xfff4e4, 0x9a8a78, 1.0); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcae, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; S.add(sun); S.add(sun.target);
  { const c = sun.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 1; c.far = 140; }
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3); S.add(faceL);
  const sTex = softTex(THREE, 128);
  const moonT = canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(110, 100, 10, 128, 128, 128); g.addColorStop(0, '#fffdf0'); g.addColorStop(1, '#f4e6b8'); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = 'rgba(190,176,140,0.5)'; for (const [x, y, r] of [[90, 80, 26], [150, 110, 18], [110, 160, 30], [175, 170, 14], [70, 130, 12], [160, 65, 10], [190, 120, 9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
  const moonS = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonT, transparent: true, fog: false, depthWrite: false, toneMapped: false })); moonS.scale.setScalar(200); S.add(moonS);
  const moonG = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, color: 0xbfd0ff, transparent: true, opacity: 0.28, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); moonG.scale.setScalar(400); S.add(moonG);

  // ---------------- ground ----------------
  const ground = mesh(new THREE.PlaneGeometry(4000, 4000), M(0x8fa676, 0.95), 0, -0.03, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; ground.name = 'ground';
  const swT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d9cfc0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#bfb3a2'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(45, 1);
  for (const z of [1.7, 11.7]) { const sw = mesh(BX(150, 0.12, 3.4), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.9 }), 0, 0.04, z); sw.castShadow = false; sw.name = 'sidewalk'; }
  const roadT = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#5c6070'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7efd6'; for (let x = 0; x < w; x += 128) c.fillRect(x, h / 2 - 3, 66, 6); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(16, 1);
  const road = mesh(new THREE.PlaneGeometry(260, 6.6), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 }), 0, 0.0, 6.7); road.rotation.x = -Math.PI / 2; road.castShadow = false; road.name = 'road';

  // ---------------- houses: narrow gabled town houses, 8 m wide, 3 floors ----------------
  const winDay = new THREE.MeshStandardMaterial({ color: 0xa9d8f2, roughness: 0.12, metalness: 0.25, emissive: 0x2a4050, emissiveIntensity: 0.3 });
  const winLit = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, roughness: 0.15, metalness: 0.1, emissive: 0xffb54a, emissiveIntensity: 0 });
  const WALL = ['#ff9d7e', '#ffd47a', '#8fd0c4', '#f6efe0', '#f7a8b8', '#9cc4ee', '#e9c39a', '#b9dc9a'], TRIM = ['#2f6f8f', '#b5483a', '#3a5a9a', '#2f7a5a', '#6a4a8a', '#c0603a', '#2a6a6a', '#9a3a5a'], ROOF = [0xb5503a, 0x7a4a5a, 0x9a4436, 0x5a5a72];
  const GH = [2.4, 2.4, 2.0, 2.8];
  const white = M(0xfffaf0, 0.65);
  const tri = (w, h, d) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, 0, -d); };
  function house(k, side, o = {}) {
    const g = new THREE.Group(); const R = rng(100 + k * 7 + (side < 0 ? 991 : 0)); R(); R(); const x = k * 8; g.position.set(x, 0, side > 0 ? 0 : 13.4); if (side < 0) g.rotation.y = Math.PI; ST.add(g);
    const ri = ((k * 7 + (k >> 1) * 3 + (side < 0 ? 1 : 0)) % 4 + 4) % 4; const ci = ((k * 3 + (side < 0 ? 4 : 0)) % 8 + 8) % 8, wm = M(new THREE.Color(o.wall ?? WALL[ci]).getHex(), 0.85), tc = M(new THREE.Color(o.trim ?? TRIM[(ci * 3 + 1) % 8]).getHex(), 0.6), rc = M(ROOF[ri], 0.75); const gh = o.gh ?? GH[ri], h = 9.2;
    const b = mesh(BX(7.96, h, 9), wm, 0, h / 2, -4.5, g); b.name = 'building'; const tr = mesh(tri(7.96, gh, 9), wm, 0, h, 0, g); tr.name = 'building';
    const L = Math.hypot(4.15, gh), an = Math.atan2(gh, 4); for (const sx of [-1, 1]) { const rf = mesh(BX(L + 0.15, 0.2, 9.5), rc, sx * 2.05, h + gh / 2 + 0.06, -4.5, g); rf.rotation.z = -sx * an; rf.name = 'building'; const ed = mesh(BX(L + 0.2, 0.26, 0.16), white, sx * 2.05, h + gh / 2 + 0.04, 0.3, g); ed.rotation.z = -sx * an; }
    mesh(BX(8, 0.18, 0.2), white, 0, 3.1, 0.06, g); mesh(BX(8, 0.18, 0.2), white, 0, 6.15, 0.06, g);
    const rw = mesh(CY(0.45, 0.45, 0.1, 24), white, 0, h + gh * 0.36, 0.04, g); rw.rotation.x = Math.PI / 2; const rg = mesh(CY(0.34, 0.34, 0.1, 24), winDay, 0, h + gh * 0.36, 0.07, g); rg.rotation.x = Math.PI / 2;
    const win = (wx, wy, w = 1.1, hh = 1.6, hole = false) => { mesh(BX(w + 0.22, hh + 0.22, 0.12), white, wx, wy, 0.03, g); if (hole) mesh(BX(w, hh, 0.06), M(0x5a4038, 0.9), wx, wy, 0.09, g); else { mesh(BX(w, hh, 0.06), R() < 0.6 ? winLit : winDay, wx, wy, 0.09, g); mesh(BX(0.06, hh, 0.05), white, wx, wy, 0.12, g); mesh(BX(w, 0.06, 0.05), white, wx, wy + hh * 0.15, 0.12, g); }
      for (const sx of [-1, 1]) mesh(BX(0.42, hh + 0.1, 0.07), tc, wx + sx * (w / 2 + 0.36), wy, 0.07, g); mesh(BX(w + 0.5, 0.1, 0.3), white, wx, wy - hh / 2 - 0.12, 0.14, g);
      if (!hole && R() < 0.5) { mesh(BX(w, 0.2, 0.24), M(0x9a5a3a, 0.8), wx, wy - hh / 2 + 0.02, 0.22, g); for (let i = 0; i < 5; i++) mesh(SP(0.12, 8, 6), M([0xff5a6a, 0xffd23f, 0xff8fc0][i % 3], 0.7), wx - w / 2 + 0.12 + i * 0.22, wy - hh / 2 + 0.2, 0.24, g); } };
    for (let f = 1; f < 3; f++) for (const wx of [-2.4, 0, 2.4]) { if (o.skip && o.skip(f, wx)) continue; win(wx, f * 3.05 + 1.65, 1.1, 1.6, o.hole && o.hole(f, wx)); }
    if (o.ground) o.ground(g, win, tc); else if (R() < 0.45 && !o.plain) { // shop
      const names = [['PANE & CO', '#b5483a'], ['LIBRI', '#2f6f8f'], ['FIORI', '#2f7a5a'], ['CAFFÈ BLU', '#3a5a9a'], ['SCARPE', '#6a4a8a'], ['GIOCHI', '#c0603a']]; const n = names[Math.floor(R() * 6)]; mesh(BX(6.8, 2.5, 0.14), tc, 0, 1.45, 0.04, g); mesh(BX(3.4, 1.7, 0.1), winLit, -1.3, 1.35, 0.1, g); mesh(BX(1.2, 2.2, 0.1), white, 2.0, 1.2, 0.1, g); mesh(BX(0.95, 1.9, 0.1), winLit, 2.0, 1.2, 0.13, g);
      for (let i = 0; i < 8; i++) { const a = mesh(BX(0.85, 0.06, 1.1), i % 2 ? white : tc, -2.98 + i * 0.85, 2.42, 0.6, g); a.rotation.x = 0.3; }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(512, 58, (c, w, h2) => { c.fillStyle = n[1]; c.fillRect(0, 0, w, h2); c.fillStyle = '#fff'; c.font = '900 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n[0], w / 2, h2 / 2 + 2); }) })); sg.position.set(0, 2.82, 0.14); sg.userData.keep = true; g.add(sg); }
    else { mesh(BX(1.35, 2.5, 0.14), white, -2.2, 1.65, 0.03, g); mesh(BX(1.1, 2.3, 0.12), tc, -2.2, 1.6, 0.07, g); for (let i = 0; i < 3; i++) mesh(BX(1.9, 0.16, 0.36 * (3 - i)), M(0xe6ddd0, 0.85), -2.2, 0.18 + i * 0.16, 0.18 * (3 - i), g); win(0.4, 1.75); win(2.6, 1.75, 0.9); }
    if (o.chim !== false) { const cx = o.chim ?? (R() < 0.5 ? 2.2 : -2.2); mesh(BX(0.8, 2.2, 0.8), M(0xd9b48c, 0.85), cx, 9.75, -1.6, g); mesh(BX(0.98, 0.16, 0.98), white, cx, 10.9, -1.6, g); }
    return g;
  }
  for (let k = -9; k <= 9; k++) {
    if (k === 0) house(k, 1, { wall: '#ffd47a', trim: '#2f6f8f', plain: true, chim: 2.2, gh: 2.4, hole: (f, wx) => f === 1 && wx === 0 }); // YOUR house
    else if (k === -1) house(k, 1, { wall: '#8fd0c4', trim: '#b5483a', ground: (g, win, tc) => { mesh(BX(3.6, 2.7, 0.14), white, 0, 1.4, 0.03, g); for (let i = 0; i < 5; i++) mesh(BX(3.2, 0.44, 0.1), M(0xf2f6fa, 0.5), 0, 0.36 + i * 0.5, 0.09, g); win(-2.9, 1.7, 0.8, 1.4); win(2.9, 1.7, 0.8, 1.4); }, skip: (f, wx) => f === 1 && wx === 0 });
    else if (k === 1) house(k, 1, { wall: '#f7a8b8', trim: '#3a5a9a', plain: true, chim: -2.2, skip: (f, wx) => f === 1 && wx > -1, ground: (g, win) => { win(-2.8, 1.75, 0.9); win(1.9, 1.7, 1.3, 1.5); } });
    else if (k === 4) house(k, 1, { wall: '#f6efe0', trim: '#2f7a5a', ground: (g, win, tc) => { mesh(BX(6.8, 2.5, 0.14), tc, 0, 1.45, 0.04, g); mesh(BX(5.6, 1.8, 0.1), winLit, 0, 1.4, 0.1, g); for (let i = 0; i < 8; i++) { const a = mesh(BX(0.85, 0.06, 1.3), i % 2 ? white : tc, -2.98 + i * 0.85, 2.45, 0.7, g); a.rotation.x = 0.3; }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(512, 58, (c, w, h2) => { c.fillStyle = '#2f7a5a'; c.fillRect(0, 0, w, h2); c.fillStyle = '#fff'; c.font = '900 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FRUTTA', w / 2, h2 / 2 + 2); }) })); sg.position.set(0, 2.82, 0.14); sg.userData.keep = true; g.add(sg); } });
    else house(k, 1);
    house(k, -1);
  }
  // town beyond (instanced)
  { const tr = rng(77); const B = []; for (let gx = -16; gx <= 16; gx++) for (let gz = -13; gz <= 14; gz++) { const x = gx * 13 + (tr() - 0.5) * 3, z = gz * 14 + (tr() - 0.5) * 3; if (z > -15 && z < 29 && Math.abs(x) < 84) continue; if (Math.abs(z - 6.7) < 9) continue; B.push([x, z, 7 + tr() * 4, 6.5 + tr() * 5, 7 + tr() * 4, Math.floor(tr() * 8), Math.floor(tr() * 4)]); }
    const tw = canvasTex(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#8fb6cc'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.fillRect(12 + i * 40, 12 + j * 42, 20, 26); }); const twE = canvasTex(128, 128, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ffb050'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i * 2 + j) % 3) c.fillRect(12 + i * 40, 12 + j * 42, 20, 26); });
    var townM = new THREE.MeshStandardMaterial({ map: tw, emissiveMap: twE, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 });
    const bi = new THREE.InstancedMesh(BX(1, 1, 1).translate(0, 0.5, 0), townM, B.length), ri = new THREE.InstancedMesh(new THREE.ConeGeometry(0.76, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), B.length); const col = new THREE.Color();
    B.forEach(([x, z, w, h, d, c, r], i) => { m4.compose(v.set(x, 0, z), q.identity(), s3.set(w, h, d)); bi.setMatrixAt(i, m4); bi.setColorAt(i, col.set(WALL[c])); m4.compose(v.set(x, h, z), q, s3.set(w, 2.6, d)); ri.setMatrixAt(i, m4); ri.setColorAt(i, col.set(ROOF[r])); }); bi.frustumCulled = ri.frustumCulled = false; bi.name = ri.name = 'building'; S.add(bi, ri); }
  // trees + lamps
  const lampM = EM(0xffe2a0, 0.2); const pools = [];
  const poolM = new THREE.MeshBasicMaterial({ map: sTex, color: 0xffb860, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const [x, z] of [[-28, 3], [-19, 3], [-44, 3], [44, 3], [-34, 10.6], [-22, 10.6], [-9, 10.6], [5, 10.6], [20, 10.6], [35, 10.6], [52, 10.6]]) { const g = new THREE.Group(); mesh(CY(0.11, 0.17, 2.6, 10), M(0x7a5638, 0.9), 0, 1.3, 0, g); mesh(SP(1.15), M(0x62b552, 0.8), 0, 3.2, 0, g); mesh(SP(0.85), M(0x7cc45e, 0.8), 0.55, 3.8, 0.2, g); mesh(SP(0.8), M(0x55a648, 0.8), -0.5, 3.7, -0.2, g); g.position.set(x, 0.1, z); ST.add(g); }
  for (const x of [-52, -36, -14.5, -3.9, 27.6, 40, 56]) for (const z of [3.1, 10.4]) { const X = z > 5 ? x + 5 : x; const g = new THREE.Group(); mesh(CY(0.05, 0.08, 3.6, 10), M(0x2f3a44, 0.4, 0.5), 0, 1.8, 0, g); mesh(CY(0.2, 0.2, 0.1, 12), M(0x2f3a44, 0.4, 0.5), 0, 3.98, 0, g); mesh(SP(0.19), lampM, 0, 3.75, 0, g); g.position.set(X, 0.1, z); ST.add(g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), poolM); p.rotation.x = -Math.PI / 2; p.position.set(X, 0.13, z); S.add(p); pools.push(p); }
  // parked cars (far kerb)
  const mkCar = (x, z, c) => { const g = new THREE.Group(); const bm = M(c, 0.35, 0.2); mesh(RB(3.7, 0.72, 1.6, 0.28), bm, 0, 0.6, 0, g); mesh(RB(2.0, 0.6, 1.45, 0.24), bm, -0.15, 1.18, 0, g); mesh(BX(1.9, 0.38, 1.47), M(0x30485a, 0.1, 0.5), -0.15, 1.2, 0, g); for (const sx of [-1.2, 1.2]) for (const sz of [-0.72, 0.72]) { const w = mesh(CY(0.33, 0.33, 0.22, 16), M(0x22242a, 0.7), sx, 0.34, sz, g); w.rotation.x = Math.PI / 2; } for (const sz of [-0.5, 0.5]) mesh(SP(0.12, 10, 8), M(0xfff6d0, 0.2), 1.83, 0.7, sz, g); g.position.set(x, 0, z); ST.add(g); };
  mkCar(-40, 9.0, 0xe84a4a); mkCar(-29, 9.0, 0x3a9ad8); mkCar(13, 9.0, 0xffc83a); mkCar(27, 9.0, 0x4ab08a); mkCar(45, 9.0, 0xf2f2f2);
  // speed bump
  { const b = mesh(CY(1.0, 1.0, 6.4, 24), M(0xffc83a, 0.7), -20, -0.9, 6.7, ST); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 1); b.name = 'bump'; for (let i = 0; i < 5; i++) { const s = mesh(CY(1.003, 1.003, 0.6, 24), M(0x2a2a30, 0.8), -20, -0.9, 4.1 + i * 1.3, ST); s.rotation.x = Math.PI / 2; } }
  // hoop on the garage wall (x=-8): rim at 3.05 m
  const HX = -8, RZ = 0.62, net = [];
  { mesh(BX(1.5, 1.0, 0.06), white, HX, 3.55, 0.28, ST); mesh(BX(0.6, 0.45, 0.02), M(0xe8503a, 0.6), HX, 3.4, 0.315, ST); mesh(BX(0.5, 0.36, 0.025), white, HX, 3.4, 0.317, ST); mesh(BX(0.12, 0.12, 0.3), M(0x3a3a40, 0.5), HX, 3.5, 0.12, ST);
    const r = mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 28), M(0xff5a1a, 0.4), HX, 3.05, RZ, ST); r.rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const n = mesh(CY(0.008, 0.008, 0.42, 4), white, HX + Math.cos(a) * 0.2, 2.84, RZ + Math.sin(a) * 0.2, ST); n.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); } }
  const ball = new THREE.Group(); mesh(SP(0.13, 20, 14), M(0xf0782a, 0.7), 0, 0, 0, ball); for (const r of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const l = mesh(new THREE.TorusGeometry(0.131, 0.004, 6, 28), M(0x2a1a10, 0.7), 0, 0, 0, ball); l.rotation.set(r[0], r[1], 0); } S.add(ball);
  // grandma's outside stairs + balcony (house k=1): stairs x 4.5 -> 7.4, balcony x 7.2..11.4 y=3.1
  { const st = M(0xe9dfd0, 0.85), rl = M(0x2f3a44, 0.4, 0.5); for (let i = 0; i < 10; i++) { const hh = 0.31 * (i + 1); mesh(BX(0.3, 0.2, 1.1), st, 4.65 + i * 0.29, hh, 0.95, ST); } const sg = mesh(BX(4.2, 0.18, 0.1), st, 6.0, 1.6, 0.42, ST); sg.rotation.z = Math.atan2(3.1, 2.9);
    mesh(BX(4.3, 0.2, 1.7), st, 9.4, 3.0, 0.85, ST).name = 'balcony'; mesh(BX(4.3, 0.06, 0.06), rl, 9.4, 4.05, 1.66, ST); mesh(BX(0.06, 0.06, 1.7), rl, 11.5, 4.05, 0.85, ST); for (let i = 0; i <= 21; i++) mesh(CY(0.016, 0.016, 0.95, 6), rl, 7.3 + i * 0.2, 3.58, 1.66, ST); for (const x of [7.5, 11.3]) { mesh(CY(0.07, 0.07, 3.0, 10), rl, x, 1.5, 1.55, ST); }
    mesh(BX(1.3, 2.3, 0.1), white, 10.4, 4.25, 0.04, ST); mesh(BX(1.05, 2.1, 0.08), winLit, 10.4, 4.2, 0.08, ST);
    for (let i = 0; i < 7; i++) mesh(SP(0.13, 8, 6), M([0xff5a6a, 0xffd23f, 0xff8fc0][i % 3], 0.7), 8.0 + i * 0.22, 3.2, 1.75, ST); }
  // bus stop + bus (near lane), fruit stall
  const bus = new THREE.Group(); { const bm = M(0x2f9ad8, 0.35, 0.1); mesh(RB(9, 2.5, 2.3, 0.25), bm, 0, 1.75, 0, bus); for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) mesh(BX(1.2, 0.95, 0.06), M(0x24405a, 0.1, 0.4), -2.1 + i * 1.5, 2.15, sz * 1.14, bus); mesh(BX(0.06, 1.2, 1.9), M(0x24405a, 0.1, 0.4), 4.5, 2.05, 0, bus); mesh(BX(9.02, 0.2, 2.32), M(0xffd23f, 0.5), 0, 1.15, 0, bus);
    mesh(BX(1.2, 2.1, 0.08), M(0x1a2430, 0.8), -3.7, 1.55, -1.13, bus); for (const sx of [-3, 3]) for (const sz of [-1.0, 1.0]) { const w = mesh(CY(0.48, 0.48, 0.3, 18), M(0x22242a, 0.7), sx, 0.48, sz, bus); w.rotation.x = Math.PI / 2; } for (const sz of [-0.8, 0.8]) mesh(SP(0.16, 10, 8), M(0xfff6d0, 0.2), 4.48, 0.9, sz, bus);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.36), new THREE.MeshBasicMaterial({ map: canvasTex(256, 50, (c, w, h) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23f'; c.font = '900 36px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('6 MOON ST', w / 2, h / 2 + 2); }) })); t.rotation.y = Math.PI / 2; t.position.set(4.54, 2.83, 0); bus.add(t); } bus.position.set(20.8, 0, 4.85); S.add(bus);
  { const g = new THREE.Group(); mesh(CY(0.04, 0.04, 2.6, 8), M(0x3a3a40, 0.5), 0, 1.3, 0, g); mesh(BX(0.7, 0.45, 0.06), M(0x2f7ae0, 0.5), 0, 2.5, 0, g); g.position.set(15.6, 0.1, 3.1); ST.add(g); }
  const stall = new THREE.Group(); { const wd = M(0xb98450, 0.8); mesh(BX(0.9, 0.08, 2.0), wd, 0, 0.75, 0, stall); for (const sz of [-0.9, 0.9]) mesh(BX(0.7, 0.75, 0.08), wd, 0, 0.37, sz, stall); for (const sz of [-0.65, 0, 0.65]) { mesh(BX(0.8, 0.2, 0.06), wd, 0, 0.88, sz - 0.3, stall); mesh(BX(0.06, 0.2, 0.6), wd, 0.4, 0.88, sz, stall); mesh(BX(0.06, 0.2, 0.6), wd, -0.4, 0.88, sz, stall); } } S.add(stall);
  const NF = 110, FR = []; { const r = rng(5); for (let i = 0; i < NF; i++) { const b = i % 3; const layer = Math.floor(i / 60); FR.push({ o: [31.7 + (r() - 0.5) * 0.62, 0.95 + layer * 0.1 + r() * 0.06, 1.9 + (b - 1) * 0.65 + (r() - 0.5) * 0.46], vv: [0.6 + r() * 2.6, 1.0 + r() * 2.6, (r() - 0.5) * 2.4], c: [0xff8a1a, 0xe8303a, 0x9ad03a][b], s: 0.085 + r() * 0.02 }); } }
  const fruit = new THREE.InstancedMesh(SP(1, 12, 9), new THREE.MeshStandardMaterial({ roughness: 0.45 }), NF); FR.forEach((f, i) => fruit.setColorAt(i, new THREE.Color(f.c))); fruit.castShadow = true; fruit.frustumCulled = false; S.add(fruit);
  // bin truck
  const truck = new THREE.Group(); { const gr = M(0x3aa05a, 0.45, 0.1), wh = M(0xf6f6f0, 0.5); mesh(RB(1.9, 2.0, 2.2, 0.25), wh, 2.5, 1.65, 0, truck); mesh(BX(0.08, 0.9, 1.8), M(0x4a90b8, 0.1, 0.3), 3.44, 1.95, 0, truck); mesh(RB(4.6, 2.4, 2.3, 0.2), gr, -0.9, 1.95, 0, truck); for (let i = 0; i < 4; i++) for (const sz of [-1, 1]) mesh(BX(0.1, 2.1, 0.08), M(0x2a7a44, 0.5), -2.5 + i * 1.05, 1.95, sz * 1.17, truck); mesh(BX(0.5, 1.6, 2.0), M(0x2a2a30, 0.7), -3.2, 1.6, 0, truck); mesh(BX(6.6, 0.25, 2.0), M(0x2a2a30, 0.7), 0, 0.66, 0, truck); mesh(BX(0.1, 0.35, 2.2), M(0xffc83a, 0.5), 3.5, 0.75, 0, truck);
    for (const sx of [-2.0, -0.9, 2.4]) for (const sz of [-0.95, 0.95]) { const w = mesh(CY(0.5, 0.5, 0.32, 18), M(0x22242a, 0.7), sx, 0.5, sz, truck); w.rotation.x = Math.PI / 2; const hb = mesh(CY(0.2, 0.2, 0.34, 12), M(0xd0d0d0, 0.4, 0.4), sx, 0.5, sz, truck); hb.rotation.x = Math.PI / 2; } for (const sz of [-0.8, 0.8]) mesh(SP(0.17, 10, 8), M(0xfff6d0, 0.2), 3.46, 1.0, sz, truck); mesh(CY(0.12, 0.12, 0.16, 10), EM(0xffa01a, 0.8), 2.5, 2.75, 0, truck); } S.add(truck);
  const bags = []; { const r = rng(8); for (let i = 0; i < 9; i++) { const g = new THREE.Group(); const c = [0x3a3f4a, 0x3a3f4a, 0x4a90d8][i % 3]; mesh(SP(0.34, 14, 10), M(c, 0.35), 0, 0, 0, g).scale.set(1, 0.9, 1); mesh(new THREE.ConeGeometry(0.1, 0.22, 8), M(c, 0.35), 0, 0.36, 0, g); S.add(g); bags.push({ g, vv: [-1.5 - r() * 4, 1.6 + r() * 2.2, (r() - 0.5) * 2.2], d: r() * 0.9, sp: r() * 3 }); } }
  // trampoline
  const tramp = new THREE.Group(); { const fr = mesh(new THREE.TorusGeometry(2.1, 0.12, 10, 40), M(0x2f7ae0, 0.5), 0, 0.85, 0, tramp); fr.rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mesh(CY(0.05, 0.05, 0.85, 8), M(0x9aa3ad, 0.4, 0.5), Math.cos(a) * 2.1, 0.42, Math.sin(a) * 2.1, tramp); } } const bed = mesh(new THREE.SphereGeometry(2.05, 32, 8, 0, 6.3, 0, 0.0 + Math.PI / 2), M(0x23262e, 0.8), 0, 0.85, 0, tramp); bed.scale.set(1, -0.02, 1); bed.material.side = THREE.DoubleSide; tramp.position.set(0, 0, 6.7); S.add(tramp);

  // ---- bake the static world: merge by material ----
  { ST.updateMatrixWorld(true); const by = new Map(), keep = []; ST.traverse(o => { if (!o.isMesh) return; if (o.userData.keep) { keep.push(o); return; } let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
    for (const [m, gs] of by) { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = o.receiveShadow = true; o.name = 'building'; o.frustumCulled = false; S.add(o); }
    for (const o of keep) { const w = o.matrixWorld.clone(); S.add(o); o.matrixAutoUpdate = false; o.matrix.copy(w); } }

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xf0b020, pants: 0x34405e, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const NB = makePerson(THREE, { shirt: 0xff8fc0, pants: 0xff8fc0, hair: 0x8a4a2a, skin: 0xd8a07a, seed: 33, hairStyle: 'short', headScale: 1.2 }); S.add(NB.group); NB.legL.visible = NB.legR.visible = false; NB.group.children[1].visible = false; for (const [x, y, z] of [[-0.1, 0.33, 0], [0.1, 0.33, 0], [0, 0.35, 0.03], [-0.16, 0.24, -0.02], [0.16, 0.24, -0.02]]) { const c = mesh(CY(0.05, 0.05, 0.11, 10), M(0x8fe0d8, 0.5), x, y, z, NB.headPivot); c.rotation.z = Math.PI / 2; }
  const GM = makePerson(THREE, { shirt: 0x9a7ad8, pants: 0x6a4a9a, hair: 0xe4e4ea, skin: 0xf0c8a8, seed: 41, hairStyle: 'short', headScale: 1.2 }); S.add(GM.group); mesh(SP(0.09, 14, 10), M(0xe4e4ea, 0.85), 0, 0.38, -0.06, GM.headPivot); for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.056, 0.008, 8, 20), M(0x3a2a2a, 0.4), sx * 0.066, 0.175, 0.185, GM.headPivot); r.castShadow = false; } { const sk = mesh(CY(0.2, 0.34, 0.5, 18), M(0x6a4a9a, 0.8), 0, 0.66, 0, GM.group); }
  const SE = makePerson(THREE, { shirt: 0xf6f6f0, pants: 0x3a4a3a, hair: 0x1a1a1a, skin: 0xb5835a, seed: 52, hairStyle: 'short', headScale: 1.18 }); S.add(SE.group); mesh(RB(0.4, 0.62, 0.06, 0.03), M(0x2f7a5a, 0.7), 0, 1.02, 0.14, SE.group);
  const DR = makePerson(THREE, { shirt: 0x2a4a8a, pants: 0x1a2a4a, hair: 0x6a6a6a, skin: 0x8d5a3c, seed: 61, hairStyle: 'short', headScale: 1.18 }); S.add(DR.group);
  const BM = makePerson(THREE, { shirt: 0xff8a1a, pants: 0x2a3a4a, hair: 0x9a4a1a, skin: 0xf0c0a0, seed: 72, hairStyle: 'short', headScale: 1.18 }); S.add(BM.group); mesh(BX(0.46, 0.06, 0.3), M(0xe8f0a0, 0.5), 0, 1.1, 0, BM.group);
  const scooter = new THREE.Group(); { const c = M(0x3ac0b0, 0.3, 0.1), dk = M(0x22242a, 0.7); for (const x of [-0.6, 0.62]) { const w = mesh(CY(0.22, 0.22, 0.12, 18), dk, x, 0.22, 0, scooter); w.rotation.x = Math.PI / 2; const hb = mesh(CY(0.1, 0.1, 0.13, 12), M(0xe0e0e0, 0.3, 0.4), x, 0.22, 0, scooter); hb.rotation.x = Math.PI / 2; } mesh(RB(0.8, 0.42, 0.34, 0.15), c, -0.42, 0.48, 0, scooter); mesh(RB(0.7, 0.1, 0.32, 0.04), c, 0.1, 0.26, 0, scooter); const sh = mesh(RB(0.12, 0.72, 0.42, 0.06), c, 0.46, 0.6, 0, scooter); sh.rotation.z = 0.2; mesh(RB(0.62, 0.12, 0.28, 0.05), M(0x7a4a30, 0.6), -0.38, 0.74, 0, scooter); const st = mesh(CY(0.025, 0.025, 0.3, 8), M(0xd0d0d0, 0.3, 0.6), 0.36, 1.02, 0, scooter); st.rotation.z = 0.2; const hb = mesh(CY(0.022, 0.022, 0.56, 8), dk, 0.33, 1.14, 0, scooter); hb.rotation.x = Math.PI / 2; mesh(SP(0.09, 12, 10), M(0xfff6d0, 0.2), 0.45, 1.02, 0, scooter); } S.add(scooter);
  const handbag = new THREE.Group(); mesh(RB(0.24, 0.18, 0.09, 0.03), M(0xc8303a, 0.5), 0, 0, 0, handbag); const hh = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), M(0xc8303a, 0.5), 0, 0.12, 0, handbag); S.add(handbag);
  const mug = new THREE.Group(); mesh(CY(0.055, 0.045, 0.12, 16), M(0xffffff, 0.4), 0, 0, 0, mug); const mh = mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 14), M(0xffffff, 0.4), 0.065, 0, 0, mug); mesh(CY(0.048, 0.048, 0.01, 16), M(0x5a3018, 0.2), 0, 0.058, 0, mug); S.add(mug);
  const CF = []; { const r = rng(21); const cm = new THREE.MeshStandardMaterial({ color: 0x6a3a1a, roughness: 0.12 }); for (let i = 0; i < 14; i++) { const o = mesh(SP(i < 3 ? 0.06 : 0.025 + r() * 0.025, 14, 10), cm, 0, 0, 0); CF.push({ o, vv: [(r() - 0.5) * 0.45 + 0.12, 1.0 + r() * 0.75, (r() - 0.4) * 0.35], d: r() * 0.18 }); } }
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat; const cc = makeCatCam(THREE);
  // pigeons
  const pig = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const gy = M([0x8a94a8, 0xa4a8b4, 0x76809a][i], 0.7); const bd = mesh(SP(0.17, 16, 12), gy, 0, 0.2, 0, g); bd.scale.set(0.85, 0.85, 1.25); const hp = new THREE.Group(); hp.position.set(0, 0.36, 0.14); g.add(hp); mesh(SP(0.1, 16, 12), M(0x5a7a8a, 0.5), 0, 0.02, 0, hp); mesh(SP(0.105, 14, 10), M(0x5aa08a, 0.4, 0.2), 0, -0.09, -0.02, hp); const bk = mesh(new THREE.ConeGeometry(0.028, 0.09, 8), M(0xf0b040, 0.5), 0, 0.01, 0.12, hp); bk.rotation.x = Math.PI / 2; const eyes = []; for (const sx of [-1, 1]) { const e = mesh(SP(0.038, 12, 10), M(0xffffff, 0.3), sx * 0.06, 0.05, 0.06, hp); mesh(SP(0.016, 8, 6), M(0x111111, 0.3), sx * 0.012, 0, 0.03, e); eyes.push(e); } const tl = mesh(BX(0.14, 0.03, 0.2), gy, 0, 0.2, -0.26, g); tl.rotation.x = 0.2; for (const sx of [-1, 1]) mesh(CY(0.01, 0.01, 0.1, 6), M(0xe87a5a, 0.6), sx * 0.05, 0.05, 0.02, g); S.add(g); pig.push({ g, hp, eyes }); }

  // ---------------- helpers ----------------
  function stand(Q) { Q.group.visible = true; Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); }
  function run(Q, ph, a = 0.9) { Q.legL.rotation.x = Math.sin(ph) * a; Q.legR.rotation.x = -Math.sin(ph) * a; Q.armL.rotation.x = -Math.sin(ph) * a; Q.armR.rotation.x = Math.sin(ph) * a; }
  function swim(Q, t, k = 1) { Q.armL.rotation.set(-0.3, 0, -1.5 - 0.7 * k * Math.sin(t * 5)); Q.armR.rotation.set(-0.3, 0, 1.5 + 0.7 * k * Math.sin(t * 5 + 0.6)); Q.legL.rotation.set(0.35 * Math.sin(t * 4) * k - 0.2, 0, -0.25); Q.legR.rotation.set(-0.35 * Math.sin(t * 4) * k - 0.2, 0, 0.25); }
  const stZ = (t) => smooth(T.ST - 0.05, T.ST + 0.25, t) * (t < T.l8 ? 1 : 0);
  const C3 = (a) => new THREE.Color(a);
  // times of day: [t, zen, hor, sunCol, sunInt, sunDir, hemiInt, night]
  const DAY = [[T.l1, 0x3f93ee, 0xffe6b8, 0xffd8a0, 2.7, [-0.55, 0.6, 0.75], 0.95, 0], [T.l4, 0x3c96f2, 0xdcf0ff, 0xfff0d4, 2.7, [-0.4, 0.9, 0.7], 1.0, 0], [T.l5, 0x3090f4, 0xd4ecff, 0xfff6e6, 2.8, [0.35, 1.0, 0.55], 1.0, 0], [T.l6, 0x3a90ee, 0xffeccc, 0xffe8c0, 2.8, [0.6, 0.8, 0.5], 0.95, 0], [T.l7, 0x4a8ae0, 0xffd49a, 0xffc888, 2.9, [0.65, 0.5, 0.7], 0.95, 0], [T.l8, 0x14267a, 0x5a5ac0, 0xb8c8ff, 1.5, [-0.7, 0.7, 0.35], 0.95, 1]];
  const BUB = [];
  let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - tv0 * 0.3; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.49, RW, Math.pow(u, 0.55)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.35, exposure: 1.0, sat: 1.22, contrast: 1.05, voff: 1, bloom: 0.15, bloomThreshold: 0.96, bloomRadius: 0.4, vignette: 0.2, dof: 0, interior: false };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    let D = DAY[0]; for (const d of DAY) if (tt >= d[0]) D = d; const N = D[7];
    skyU.zen.value.set(D[1]); skyU.hor.value.set(D[2]); sun.color.set(D[3]); sun.intensity = D[4]; hemi.intensity = D[6]; hemi.color.set(N ? 0xa8b4ff : 0xfff4e4); hemi.groundColor.set(N ? 0x6a5a80 : 0xa89680);
    skyU.sunDir.value.set(N ? 0 : D[5][0], N ? -1 : D[5][1], N ? 0 : D[5][2]).normalize(); S.fog.color.set(N ? 0x5458b0 : D[2]); S.fog.near = 60; S.fog.far = N ? 520 : 420; starPts.visible = !!N; moonS.visible = moonG.visible = !!N;
    winLit.emissiveIntensity = N ? 1.0 : 0.02; townM.emissiveIntensity = N ? 0.8 : 0; lampM.emissiveIntensity = N ? 1.6 : 0.1; poolM.opacity = N ? 0.5 : 0; pools.forEach(p => p.visible = !!N); out.env = N ? 0.3 : 0.35; out.bloom = N ? 0.3 : 0.12;
    // ---- default placements ----
    for (const Q of [P, NB, GM, SE, DR, BM]) stand(Q);
    NB.group.visible = GM.group.visible = SE.group.visible = DR.group.visible = BM.group.visible = false; mug.visible = ball.visible = handbag.visible = truck.visible = false; scooter.visible = true; bus.visible = tt > T.l4 && tt < T.l6; tramp.visible = tt >= T.l8; stall.visible = tt < T.l8 && tt > T.l4; fruit.visible = stall.visible; bags.forEach(b => b.g.visible = false); CF.forEach(c => c.o.visible = false); pig.forEach(p => p.g.visible = tt > T.l7);
    scooter.rotation.set(0, 0, 0); scooter.position.set(8.9, 3.1, 0.75); scooter.visible = tt > T.l4; MC.headPivot.rotation.set(0, 0, 0); MC.legs.forEach(l => l.rotation.set(0, 0, 0));
    let f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, 0] }, mm = 'unimpressed', cp = V3(0.9, 0.1, 2.4), cr = [0, 0, 0], csc = 1.2; let pos, look, fov = 50; let focus = P.head;

    if (tt < T.l3) { // ---- 8 AM: coffee, hop ----
      const a = tt - HOP, air = a > 0 ? Math.max(0, HOPV * a - 0.5 * G * a * a) : 0; const cr0 = smooth(HOP - 0.35, HOP - 0.08, tt) * (1 - smooth(HOP - 0.08, HOP + 0.05, tt));
      P.group.position.set(-0.35, 0.1 + air - cr0 * 0.12, 2.0); P.legL.rotation.x = -cr0 * 0.5; P.legR.rotation.x = -cr0 * 0.5; P.torso.rotation.x = cr0 * 0.2;
      const sp = T.l1 + 0.85; P.armR.rotation.set(-1.25 - 0.35 * pulse(tt, sp, 0.4), 0, -0.1); f = tt < sp ? { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0, 0] } : { brows: 'up', eyes: 1.35, mouth: 'o', look: [0.3, 0.6] };
      if (a > 0) { const k = smooth(0, 0.5, a); P.armL.rotation.set(0, 0, -1.3 * k - 0.15 * Math.sin(tt * 4)); P.legL.rotation.x = 0.25 * Math.sin(tt * 3) * k - 0.2 * k; P.legR.rotation.x = -0.25 * Math.sin(tt * 3) * k + 0.15 * k; if (a > 1.0) { f = { brows: 'worried', eyes: 1.15, mouth: 'smile', look: [0.9, 0.1] }; P.headPivot.rotation.y = 0.75 * smooth(1.0, 1.4, a); } }
      setFace(P, f); life(P, tt, 0.4); P.group.updateMatrixWorld(true); mug.visible = true; P.armR.userData.end.getWorldPosition(tv); mug.position.copy(tv).add(v.set(0, 0.05, 0.07)); mug.rotation.z = -0.3 * pulse(tt, sp, 0.5);
      CF.forEach(c => { const u = tt - sp - c.d; c.o.visible = u > 0; if (u > 0) { c.o.position.set(0.02 + c.vv[0] * u, 1.42 + c.vv[1] * u - 0.5 * G * u * u, 2.6 + c.vv[2] * u); if (c.o.position.y < 0.14) { c.o.position.y = 0.11; c.o.scale.set(1.7, 0.2, 1.7); } else c.o.scale.set(1 + 0.15 * Math.sin(tt * 7 + c.d * 40), 1 - 0.15 * Math.sin(tt * 7 + c.d * 40), 1); } });
      NB.group.visible = true; NB.group.position.set(0.28, 3.06, 0.22); NB.group.rotation.y = -0.25; NB.headPivot.rotation.y = tt > HOP + 0.9 ? -0.6 : 0.2; setFace(NB, tt > HOP + 0.9 ? { brows: 'neutral', eyes: 0.75, mouth: 'flat', look: [-0.8, 0] } : { brows: 'neutral', eyes: 0.5, mouth: 'flat' }); NB.armR.rotation.set(-1.5, 0, -0.5); life(NB, tt, 0.4);
      B2(NB.head, 'MORNING.', HOP + 1.15, T.l3 - 0.05, 52, 0.5);
      cp = V3(0.75, 0.12, 2.3); cr = [0, -0.2, 0]; mm = tt < sp ? 'unimpressed' : 'shock'; if (tt > sp) MC.headPivot.rotation.x = -0.35;
      const up = easeInOut(clamp((tt - HOP) / 1.5)); pos = V3(0.35, lerp(1.55, 4.1, up), lerp(6.0, 6.3, up)); look = V3(0.05, lerp(1.45, 4.05, up), 1.2); fov = 46;
      if (tt > HOP + 0.4) { cc.update(VT, 'shock'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.8, y: 0.62, r: 0.14, show: smooth(HOP + 0.5, HOP + 0.75, tt) * (1 - smooth(T.l3 - 0.35, T.l3 - 0.1, tt)), ring: '#ffd23f' }; } }
    else if (tt < T.l4) { // ---- 9 AM: dunk, sit on the hoop ----
      const a = tt - DUNK; const sitY = 2.34; const tS = 2.35; let y, z;
      const vj = 2.97; if (a < 0) { y = 0.1; z = lerp(4.2, 3.4, (tt - T.l3) / 0.25); run(P, tt * 12); } else { y = 0.1 + Math.max(0, vj * a - 0.5 * G * a * a); z = lerp(3.4, 0.78, smooth(0, 1.7, a)); }
      const sit = smooth(1.75, tS, a); if (a > 1.75) y = lerp(y, sitY, sit);
      P.group.position.set(HX, y, z); P.group.rotation.y = a < 1.2 ? Math.PI * (1 - 0.18) : lerp(Math.PI * 0.82, 0.05, smooth(1.5, 2.2, a));
      if (a > 0) { const k = smooth(0, 0.5, a); P.armR.rotation.set(-2.9 * k + 1.2 * smooth(1.35, 1.6, a) * (1 - sit), 0, -0.1); P.legL.rotation.x = lerp(-0.5 * k, -1.25, sit); P.legR.rotation.x = lerp(0.4 * k, -1.25 - 0.1 * Math.sin(tt * 4), sit); if (sit > 0) { P.armR.rotation.set(lerp(-1.7, 0.1, sit), 0, 0.35 * sit); P.armL.rotation.set(0.1, 0, -0.35 * sit); } }
      setFace(P, a > 1.9 ? { brows: 'up', eyes: 1.15, mouth: 'smile', look: [0, 0] } : { brows: 'up', eyes: 1.3, mouth: 'open' }); life(P, tt, 0.4); P.group.updateMatrixWorld(true);
      ball.visible = true; const tb = 1.5; if (a < tb) { P.armR.userData.end.getWorldPosition(tv); ball.position.copy(tv).add(v.set(0, 0.14, -0.04)); if (a > 1.2) ball.position.lerp(tv.set(HX, 3.35, RZ), smooth(1.2, tb, a)); } else { const u = a - tb; let by = 3.35 - 0.5 * u - 0.5 * G * u * u; ball.position.set(HX + 0.15 * u, Math.max(0.23, by), RZ + 0.25 * u); } ball.rotation.x = tt * 3;
      cp = V3(HX + 0.55, 4.05, 0.3); cr = [0, -0.1, 0]; mm = a < 1.5 ? 'shock' : 'smug'; csc = 1.1; MC.headPivot.rotation.set(a < 1.5 ? 0.35 : 0, -0.2, 0);
      B2(P.head, 'COMFY.', DUNK + 2.35, T.l4 - 0.05, 52, 0.45);
      const u = easeInOut(clamp(a / 1.8)); pos = V3(HX + 1.5, lerp(1.7, 2.6, u), lerp(8.2, 6.2, u)); look = V3(HX + 0.05, lerp(1.9, 3.0, u), 0.8); fov = 47; }
    else if (tt < T.l5) { // ---- 10 AM: grandma, scooter, balcony ----
      const a = tt - T.l4; const u = clamp((a + 0.1) / 1.75), park = smooth(1.9, 2.4, a); const gx = lerp(4.5, 7.35, u) + 0.85 * smooth(1.6, 2.1, a); const gy = u < 1 ? 0.1 + 3.0 * u : 3.1;
      GM.group.visible = true; GM.group.position.set(gx, gy + (u < 1 ? Math.abs(Math.sin(a * 7)) * 0.12 : 0), 0.95); GM.group.rotation.y = lerp(1.15, 0.15, smooth(1.9, 2.4, a)); run(GM, a * 7, 0.45 * (1 - smooth(1.7, 1.9, a))); GM.armR.rotation.set(lerp(-3.0, -0.9, park), 0, -0.1); GM.armL.rotation.set(-0.2, 0, -0.5); setFace(GM, { brows: park > 0.5 ? 'up' : 'neutral', eyes: 1.0, mouth: 'smile', look: [0, 0] }); life(GM, tt, 0.4); GM.group.updateMatrixWorld(true);
      handbag.visible = true; GM.armL.userData.end.getWorldPosition(tv); handbag.position.copy(tv).add(v.set(0, -0.16, 0)); GM.armR.userData.end.getWorldPosition(tv); scooter.position.copy(tv).add(v.set(0.0, -0.1, 0)).lerp(tv2.set(9.25, 3.1, 1.0), park); scooter.rotation.set(0.08 * Math.sin(a * 7) * (1 - park), 0.15 * (1 - park), 0.12 * Math.sin(a * 5) * (1 - park));
      P.group.position.set(6.1, 0.1, 3.0); P.group.rotation.y = 0.35; P.headPivot.rotation.set(-0.45, 0.5, 0); f = { brows: 'up', eyes: 1.35, mouth: 'open', look: [0.4, 0.8] }; setFace(P, f); life(P, tt, 0.4);
      cp = V3(9.62, 4.08, 1.66); cr = [0, -0.1, 0]; mm = a < 1.6 ? 'shock' : 'annoyed'; B2(GM.head, 'ONE SMALL STEP.', T.l4 + 1.85, T.l5 - 0.05, 46, 0.6);
      const k = easeInOut(clamp(a / 2.6)); pos = V3(lerp(6.6, 8.3, k), lerp(2.3, 3.7, k), lerp(9.6, 8.0, k)); look = V3(lerp(6.4, 8.6, k), lerp(2.7, 3.75, k), 0.8); fov = 50; focus = GM.head; }
    else if (tt < T.l6) { // ---- noon: bus, slide, fruit ----
      const a = tt - T.l5, b = tt - BRAKE, c = tt - CRASH; let hx; const L = CRASH - BRAKE; if (b < 0) hx = 17.1 + 6.6 * b; else { const u = clamp(b / L); hx = 17.1 + 14.0 * (1.22 * u - 0.22 * u * u); } if (c > 0) hx = 31.1 + 1.0 * (1 - Math.exp(-2.5 * c));
      const cy = c > 0 ? Math.max(0, 1.1 * c - 0.5 * G * c * c) : 0; P.group.position.set(hx, 0.1 + cy, 1.95); P.group.rotation.y = Math.PI / 2 - 0.15;
      if (b < 0) { run(P, tt * 11); P.torso.rotation.x = 0.15; f = { brows: 'neutral', eyes: 1.1, mouth: 'open', look: [0, 0] }; } else { P.legL.rotation.x = -0.75; P.legR.rotation.x = -0.45; P.group.rotation.z = 0; P.group.rotation.order = 'YXZ'; P.group.rotation.x = -0.25; P.group.position.y += 0.02; P.armL.rotation.set(-0.5, 0, -1.5 + 0.6 * Math.sin(tt * 13)); P.armR.rotation.set(-0.5, 0, 1.5 + 0.6 * Math.sin(tt * 13)); f = { brows: 'worried', eyes: 1.45, mouth: 'open', open: 1.5, look: [0, 0] }; }
      if (c > 0) { P.group.rotation.x = 0.5 * smooth(0, 0.4, c); P.legL.rotation.x = 0.3; P.legR.rotation.x = 0.6; } setFace(P, f); life(P, tt, 0.2);
      DR.group.visible = true; DR.group.position.set(17.1, 0.45, 3.75); DR.group.rotation.y = Math.PI - 0.8; DR.armR.rotation.set(-2.6, 0, 0.3 * Math.sin(tt * 9)); DR.headPivot.rotation.y = b > 0.2 ? -0.6 : 0; setFace(DR, { brows: 'up', eyes: 0.8, mouth: 'flat' }); life(DR, tt, 0.3);
      SE.group.visible = true; SE.group.position.set(32.5, 0.1, 0.75); SE.group.rotation.y = 0.5; if (c > 0) { SE.armL.rotation.set(-2.6, 0, -0.4); SE.armR.rotation.set(-2.6, 0, 0.4); } setFace(SE, c > -0.6 ? { brows: 'worried', eyes: 1.4, mouth: 'open' } : { brows: 'neutral', eyes: 1, mouth: 'smile' }); life(SE, tt, 0.3);
      stall.position.set(31.7 + (c > 0 ? 0.5 * (1 - Math.exp(-3 * c)) : 0), 0.1, 1.9); stall.rotation.z = c > 0 ? -0.35 * smooth(0, 0.5, c) : 0;
      cp = V3(31.7, 1.2, 2.65); cr = [0, 1.2, 0]; mm = b < 0.6 ? 'unimpressed' : 'shock'; if (c > 0) { cp.set(31.7 + 1.1 * c, 1.2 + 2.1 * c - 0.5 * G * c * c, 2.75); cr = [-0.2, 1.2 + c, 0]; }
      B2(P.head, 'WAIT!', T.l5 + 0.2, BRAKE - 0.05, 52, 0.5); B2(P.head, 'STILL SLIDING!', BRAKE + 0.9, CRASH - 0.1, 48, 0.5);
      const k = smooth(-0.5, 0.3, c); pos = V3(lerp(hx + 5.0, 36.2, k), lerp(1.95, 2.2, k), lerp(1.15, 2.1, k)); look = V3(lerp(hx, 31.6, k), lerp(1.45, 1.75, k), 2.1); fov = 50; }
    else if (tt < T.l7) { // ---- 2 PM: the bin truck ----
      truck.visible = true; const u = (tt - BUMP) / (LANDT - BUMP); let tx = u < 0 ? -20 + (tt - BUMP) * 10.5 : -20 + 24 * u; if (u > 1) tx = 4 + (tt - LANDT) * 9; const yy = u > 0 && u < 1 ? 4 * 0.95 * u * (1 - u) : 0; const sq = pulse(tt, LANDT, 0.3);
      truck.position.set(tx - 0, yy - sq * 0.06, 6.2); truck.rotation.z = u > 0 && u < 1 ? lerp(0.1, -0.05, u) : 0;
      BM.group.visible = true; BM.group.position.set(tx - 3.5, yy + 0.75 + (u > 0 && u < 1 ? 0.5 * Math.sin(u * Math.PI) : 0), 4.95); BM.group.rotation.y = 0.9; BM.armL.rotation.set(-2.7, 0, 0.2); BM.armR.rotation.set(-2.6, 0, 0.5 + 0.3 * Math.sin(tt * 8)); if (u > 0 && u < 1) { BM.legL.rotation.x = 0.5; BM.legR.rotation.x = 0.8; } setFace(BM, { brows: 'up', eyes: 1.3, mouth: 'open', open: 1.5 }); life(BM, tt, 0.3);
      bags.forEach((b, i) => { const w = (tt - BUMP - 0.1 - b.d) * 0.75; b.g.visible = w > 0; if (w > 0) { const x0 = -20 + 24 * (b.d + 0.1) / (LANDT - BUMP) - 2.5; b.g.position.set(x0 + (10 + b.vv[0]) * Math.min(w, 2.4), Math.max(0.35, 2.8 + b.vv[1] * w - 0.5 * G * w * w), 6.2 + b.vv[2] * w); b.g.rotation.set(w * b.sp, w, w * 2); } });
      P.group.position.set(-2.6, 0.1, 3.0); P.group.rotation.y = 0.9; P.headPivot.rotation.y = clamp((tx + 2) * 0.12, -0.9, 0.7); P.armR.rotation.set(0.05, 0, 0.1); const near = tx > -13; if (near) { P.armL.rotation.set(-2.3, 0, 0.5); P.armR.rotation.set(-2.3, 0, -0.5); } f = near ? { brows: 'up', eyes: 1.45, mouth: 'open' } : { brows: 'neutral', eyes: 1, mouth: 'smile' }; setFace(P, f); life(P, tt, 0.4);
      cp = V3(-0.2, 0.1, 3.2); cr = [0, 0.9, 0]; mm = near ? 'scared' : 'sleepy'; csc = 1.3; B2(BM.head, 'WOOOO!', BUMP + 0.5, LANDT + 0.2, 56, 0.5);
      const k = smooth(T.l6, T.l7, tt); pos = V3(lerp(5.6, 6.6, k), 1.5, lerp(5.2, 4.2, k)); look = V3(lerp(-10, -4.5, k), lerp(2.0, 2.0, k), lerp(4.6, 4.4, k)); fov = 54; focus = truck; out.shake = 0.05 * sq + 0.03 * pulse(tt, BUMP, 0.25); }
    else if (tt < T.l8) { // ---- 4 PM: Mittens to the chimney ----
      const u = clamp((tt - CAT0) / (CAT1 - CAT0)); const y = 0.1 + 10.88 * (1 - (1 - u) * (1 - u)); cp = V3(lerp(1.4, 2.2, u), y, lerp(2.6, -1.45, smooth(0.45, 1, u))); const airb = u > 0 && u < 1; cr = [airb ? -0.9 * (1 - smooth(0.7, 1, u)) : 0, lerp(0.2, 0.0, u), 0]; csc = 1.35; const sq = smooth(CAT0 - 0.5, CAT0 - 0.1, tt) * (1 - smooth(CAT0 - 0.08, CAT0, tt)); mm = u <= 0 ? 'annoyed' : airb ? 'happy' : 'smug'; if (u <= 0) { MC.headPivot.rotation.x = -0.6; cp.y -= sq * 0.05; } if (airb) MC.legs.forEach((l, i) => l.rotation.x = (i % 2 ? -0.9 : 0.9)); if (tt > T.ST) mm = 'stare';
      const PP = [[1.25, 10.86, -0.9, 0.6], [3.15, 9.9, -0.6, -0.5], [0.45, 11.34, -1.1, 0.8]]; pig.forEach((p, i) => { const [x, yy, z, ry] = PP[i]; const sc = u > 0.75; p.g.scale.setScalar(1.25); p.g.position.set(x - (sc && i !== 1 ? 0.12 : 0) + (sc && i === 1 ? 0.12 : 0), yy + (sc ? Math.abs(Math.sin(tt * 14 + i)) * 0.03 : 0), z); p.g.rotation.y = sc ? ry : Math.sin(tt * 1.2 + i * 2) * 0.6; p.hp.rotation.y = sc ? ry * 0.8 : 0; p.hp.position.z = 0.14 + (sc ? 0 : 0.03 * Math.sin(tt * 8 + i)); p.eyes.forEach(e => e.scale.setScalar(sc ? 1.5 : 1)); });
      P.group.position.set(-0.1, 0.1, 2.4); P.headPivot.rotation.x = -0.6 * smooth(0, 0.3, u); P.group.rotation.y = 0.3; setFace(P, { brows: 'up', eyes: 1.4, mouth: u > 0 ? 'open' : 'smile', look: [0.4, 0.7] }); life(P, tt, 0.4);
      B2(pig[0].hp, 'SINCE WHEN?!', CAT1 + 0.1, T.ST - 0.05, 50, 0.3);
      const cu = easeInOut(clamp((tt - CAT0 + 0.15) / (CAT1 - CAT0))); const cy = 1 - (1 - u) ** 2; pos = V3(lerp(1.0, 2.6, cu), lerp(1.3, 11.9, cy), lerp(7.2, 4.2, cu)); look = V3(lerp(0.85, 1.75, cu), lerp(1.5, 11.35, cy), lerp(2, -1.2, cu)); fov = lerp(50, 45, cu); focus = mit; }
    else { // ---- 11:59 PM: trampoline, real time ----
      const a = tt - LAUNCH; const h = a < 0 ? 0 : flight(tt); const run0 = clamp((tt - T.l8) / (LAUNCH - T.l8)); const pb = a < 0 ? smooth(0.55, 0.8, run0) : 0; // steps on, sinks, launches
      const dip = a < 0 ? 0.55 * smooth(0.7, 0.98, run0) : 0; bed.scale.y = -0.02 - dip * 0.27 - 0.04 * Math.max(0, pulse(tt, LAUNCH, 0.6)) * Math.sin(a * 30);
      const bY = 0.95; P.group.position.set(0, (a < 0 ? bY + 0.5 * Math.sin(Math.min(1, run0 / 0.7) * Math.PI) : bY + h) - dip, 6.7); P.group.rotation.y = -Math.PI / 2 + 0.25;
      const panic = tt > T.l9 + 2.2; if (a >= 0) { if (panic) { swim(P, tt * 2.2, 1.1); f = { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.6, look: [0, -0.6] }; } else { P.armL.rotation.set(-2.7, 0, -0.35); P.armR.rotation.set(-2.7, 0, 0.35); P.legL.rotation.x = 0.2; P.legR.rotation.x = -0.15; f = { brows: 'up', eyes: 1.25, mouth: 'smile', look: [0, 0] }; } P.group.rotation.z = 0.12 * Math.sin(a * 0.9); } else { P.armL.rotation.set(0.5 - 2 * dip, 0, -0.5); P.armR.rotation.set(0.5 - 2 * dip, 0, 0.5); P.legL.rotation.x = P.legR.rotation.x = -dip * 0.5; f = { brows: 'up', eyes: 1.3, mouth: 'smile' }; } setFace(P, f); life(P, tt, 0.4);
      // others, each on their own true parabola (peak height, peak time, x, z)
      const par = (H0, A0) => H0 - 0.5 * G * (tt - A0) ** 2; const fl = (Q, H0, A0, x, z, ry, fc, sw = 0.5) => { const y = par(H0, A0); Q.group.visible = y > 0.9; Q.group.position.set(x, y, z); Q.group.rotation.set(0, -Math.PI / 2 + ry, 0.18 * Math.sin(tt * 0.8 + x)); swim(Q, tt * (panic ? 1.6 : 0.8) + x * 2, sw); setFace(Q, fc); life(Q, tt, 0.4); };
      const FC = panic ? { brows: 'worried', eyes: 1.4, mouth: 'open' } : { brows: 'up', eyes: 1.2, mouth: 'smile' };
      fl(GM, 22.6, 35.3, 1.5, 4.95, 0.1, { brows: 'neutral', eyes: 1.0, mouth: 'smile' }, 0.2); GM.armL.rotation.set(-0.5, 0, -0.5); GM.armR.rotation.set(-0.5, 0, 0.5); GM.group.updateMatrixWorld(true); handbag.visible = GM.group.visible; GM.armL.userData.end.getWorldPosition(tv); handbag.position.copy(tv).add(v.set(0, -0.14, 0));
      fl(SE, 25.0, 34.6, 3.4, 8.2, -0.3, FC, 0.8); fl(BM, 19.0, 35.9, 4.5, 7.0, 0.2, FC, 1); fl(DR, 18.6, 35.4, 9, 5.5, 0.2, FC, 0.7);
      cp = V3(-0.9, (a < 0 ? 0.95 - dip * 0.8 : 0.95 + h * 0.992 + 0.15), 7.75); if (a >= 0) { cr = [0, -Math.PI / 2 + 0.2 + 0.25 * Math.sin(a * 0.8), 0.15 * Math.sin(a)]; MC.legs.forEach((l, i) => l.rotation.x = (i % 2 ? -0.7 : 0.7)); mm = panic ? 'shock' : 'smug'; } else { cr = [0, -Math.PI / 2, 0]; mm = 'annoyed'; } csc = 1.35; if (panic && tt > T.l10 - 0.5) mm = 'unimpressed';
      pig.forEach((p, i) => { p.g.scale.setScalar(1.5); p.g.position.set([2.2, 1.35, -5.8][i], [10.98, 10.2, 10.98][i], [-1.5, -1.2, -1.5][i]); p.g.rotation.y = 0.6; p.hp.rotation.set(-0.3, 0, 0); p.eyes.forEach(e => e.scale.setScalar(1.4)); });
      B2(P.head, 'UH OH.', T.l9 + 2.35, T.l10 - 0.2, 60, 0.45);
      const hh2 = a < 0 ? 0 : h; const up = smooth(0, 9, hh2); const orb = 0.36 * Math.sin((tt - 33.2) * 0.95) * smooth(30.5, 33, tt); pos = V3(-7.0 + 0.6 * up, 1.9 + hh2 * 1.0 + 1.1 * up, 7.4 + orb * 6); look = V3(0, 1.75 + hh2 - 0.55 * up, 6.75); fov = lerp(52, 56, up);
      { const el = 0.10, az = 0.13; moonS.position.set(pos.x + 1500, pos.y + 1500 * 0.115, pos.z - 1500 * 0.2); moonG.position.copy(moonS.position).add(v.set(10, 0, 0)); } }

    // ---- cat ----
    mit.position.copy(cp); mit.rotation.set(cr[0], cr[1], cr[2]); mit.scale.setScalar(csc); setCatFace(mit, mm, 0.6); if (mm === 'stare') { mit.userData.catState.lid = 0.6; mit.userData.catState.pupil = 1.02; mit.userData.catState.lidTilt = 0; } const hr = MC.headPivot.rotation.x; catLife(mit, tt, mm === 'stare' ? 0.1 : 1); mit.updateMatrixWorld(true);
    // ---- fruit ----
    { const c = tt - CRASH; FR.forEach((fr, i) => { let [x, y, z] = fr.o; if (c > 0 && tt < T.l8) { x += fr.vv[0] * c * 0.9; y = Math.max(0.2, y + fr.vv[1] * c - 0.5 * G * c * c); z += fr.vv[2] * c * 0.6; } else y += 0.1; m4.compose(v.set(x, y, z), q.identity(), s3.setScalar(fr.s)); fruit.setMatrixAt(i, m4); }); fruit.instanceMatrix.needsUpdate = true; if (tt < T.l5) { stall.position.set(31.7, 0.1, 1.9); stall.rotation.z = 0; } if (tt > T.l6 && tt < T.l8) stall.visible = fruit.visible = false; if (tt >= T.l8) { fruit.visible = true; FR.forEach((fr, i) => { const a = (fr.vv[0] - 0.6) / 2.6, b = (fr.vv[1] - 1) / 2.6, c = (fr.vv[2] + 1.2) / 2.4; const y = 17 + 9 * b - 0.5 * G * (tt - 32.5 - 4 * c) ** 2; const x = -3 + 9 * a, side = i % 2 ? 1 : -1; m4.compose(v.set(x, y > 1.2 && i < 56 ? y : -50, 6.7 + side * (1.3 + 2.4 * ((i * 0.37) % 1)) + 0.25 * side * (tt - 33)), q.identity(), s3.setScalar(0.11)); fruit.setMatrixAt(i, m4); }); fruit.instanceMatrix.needsUpdate = true; } }
    // ---- camera ----
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look); const zs = stZ(tt);
    if (zs > 0) { mit.getWorldPosition(tv); tv.y += 0.5; const u = smooth(T.ST, T.l8, tt), dd = lerp(3.5, 2.4, u); const fp = tv.clone().add(v.set(0.1 * dd, 0.12, dd)); cam.position.lerp(fp, zs); cam.lookAt(look.clone().lerp(tv, zs)); cam.fov = lerp(fov, 34, zs); }
    cam.updateProjectionMatrix();
    sun.target.position.copy(look); sun.target.updateMatrixWorld(); sun.position.copy(look).add(v.set(...D[5]).normalize().multiplyScalar(60));
    P.head.getWorldPosition(tv); if (tt > T.l7 + 1.5 && tt < T.l8) mit.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(cam.position).sub(tv).normalize().multiplyScalar(1.7)).add(v.set(0, 0.35, 0)); faceL.intensity = N ? 5.0 : 1.2; faceL.distance = N ? 14 : 7;
    out.scene = S; out.camera = cam; out.zoom = zs; out.focus = zs > 0.5 ? mit : focus; if (tt > T.ST - 0.05 && tt < T.ST + 0.1) out.shake = 0.03;
    return out;
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const m1 = (x) => x.toFixed(1) + ' m';
  const STEP = [ // [from, clock, value(t), label(t)]
    [T.l1, '8 AM', t => t < HOP ? 'GRAVITY ÷ 6' : 'HOP: ' + m1(clamp(HOPV * Math.min(t - HOP, HOPV / G) - 0.5 * G * Math.min(t - HOP, HOPV / G) ** 2, 0, 2.7)), t => t < HOP ? '70 kg FEELS LIKE 12 kg' : 'NORMAL HOP: 45 cm'],
    [T.l3, '9 AM', t => 'HOOP: 3.05 m', t => 'JUMPS ARE 6x HIGHER'],
    [T.l4, '10 AM', t => '118 kg SCOOTER', t => 'FEELS LIKE 19 kg'],
    [T.l5, '12 PM', t => t < BRAKE ? 'BUS!' : `STOPPING: ${Math.min(14, Math.round(14 * clamp((t - BRAKE) / (CRASH - BRAKE))))} m`, t => t < BRAKE ? '22 km/h' : 'NORMAL STOP: 2.6 m'],
    [T.l6, '2 PM', t => t < BUMP ? 'BIN TRUCK' : `FLIGHT: ${Math.round(24 * clamp((t - BUMP) / (LANDT - BUMP)))} m`, t => t < BUMP ? '50 km/h' : 'NORMAL: 4 m'],
    [T.l7, '4 PM', t => `MITTENS: ${Math.round(11 * (1 - (1 - clamp((t - CAT0) / (CAT1 - CAT0))) ** 2))} m`, t => 'NORMAL CAT JUMP: 1.8 m'],
    [T.l8, '', t => `HEIGHT: ${t < LAUNCH ? 0 : Math.round(flight(t))} m`, t => t < T.l9 ? 'SAME BOUNCE, 6x HIGHER' : t < T.l9 + 2.2 ? 'HIGHER THAN THE ROOFS' : 'GRAVITY BACK AT MIDNIGHT']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOUR STREET HAD', size: 88 }, { text: 'MOON GRAVITY FOR ONE DAY?', size: 88, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.75, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.translate(0, 300); ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '◀◀ REWIND', 540, 20, '#ffffff', 14); ctx.restore(); }
    const titleOn = t < 3.0; let st = null; for (const x of STEP) if (tt >= x[0]) st = x;
    if (s.zoom < 0.3 && !(s.rw > 0) && st) { const y0 = titleOn ? 245 : 40; const bump = pulse(tt, st[0], 0.4);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; ctx.save(); ctx.translate(540, y0 + 125); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 150px ${FONT}`;
      let ck = st[1]; if (!ck) { const left = clamp(TOT - tt, 0, 59); const sec = 59 - Math.floor(left); ck = `11:59:${String(sec).padStart(2, '0')}`; if (tt > T.l9 + 2.2) { const p2 = 1 - ((TOT - tt) % 1 + 1) % 1; } }
      strokeT(ctx, ck, 0, 0, st[0] === T.l8 && tt > T.l9 + 2.2 ? '#ff6a5a' : '#ffd23f', 18); ctx.restore();
      if (!titleOn) { ctx.font = `900 76px ${FONT}`; strokeT(ctx, st[2](tt), 540, y0 + 222, '#ffffff', 12); const lab = st[3](tt); ctx.shadowBlur = 0; ctx.font = `900 40px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.fillStyle = 'rgba(60,70,170,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 252, w, 62, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 284); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 480, 1500), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
