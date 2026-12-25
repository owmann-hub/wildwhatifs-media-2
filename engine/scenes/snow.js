import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, RoundedBoxGeometry } from './lib.js';
// Dec 25 episode: "What if it snowed inside your house for one day?"  TYPE RULE CHANGE, counter = the CLOCK of the snowy day + snow depth.
// Rule: it snows indoors at the US 24-hour record's average rate (192.5 cm / 24 h = 8 cm per hour), from 7 AM to 7 AM.
// Places: kitchen (7 AM cereal, 9 AM Mittens' food, 11 AM snowman) -> hallway stairs (noon sledge) -> living room (3 PM presents + Dad 'IT'S FINE')
// -> the street outside your front door (6 PM AVALANCHE, kid filming) -> kitchen at midnight (tunnel to the fridge) -> living room 7 AM (192 cm, Mittens on top).
// Frame 0 = the 7 AM end state, then REWIND to 6:59 AM at the kitchen table.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.75, l2: 5.4, l3: 8.6, l4: 12.0, l5: 15.15, l6: 17.5, l7: 21.1, l7b: 23.35, l8: 25.7, l9: 28.1, ST: 31.35, l10: 33.0 };
const TOT = 35.3; export { TOT, T };
const HOLD = 1.5, RW = 2.7, VAN = 4.0, STE = 32.85;
const sB = 15.0, sC = 17.35, sD = 20.95, sE = 25.55, sF = 27.95, DOOR = 23.2;
const CK = [[RW, 419], [VAN, 420], [T.l2, 420], [T.l3, 540], [T.l4, 660], [T.l5, 720], [T.l6, 900], [T.l7, 1080], [T.l8, 1440], [T.l9, 1860], [TOT + 0.01, 1862]];
function clock(t) { if (t < RW) return 1861; for (let i = 0; i < CK.length - 1; i++) { const [k0, m0] = CK[i], [k1, m1] = CK[i + 1]; if (t < k1) { if (i === 0) return lerp(m0, m1, clamp((t - k0) / (k1 - k0))); const prev = CK[i - 1][1]; const roll = easeOut(clamp((t - k0) / 0.6)); return lerp(prev, m0, roll) + (i === CK.length - 2 ? (m1 - m0) : Math.min(5, (m1 - m0) * 0.04)) * clamp((t - k0) / (k1 - k0)); } } return 1862; }
const depth = m => Math.max(0, (m - 420) / 60 * 0.08); // metres of snow: 8 cm per hour since 7 AM
export { clock, depth };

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
  const fridgeL = new THREE.PointLight(0xd8f0ff, 0, 6, 1.4); S.add(fridgeL);
  const white = M(0xfffaf0, 0.65), dk = M(0x22242a, 0.7), glass = M(0x9fd0ee, 0.12, 0.25), wood = M(0x9a6a40, 0.8), metal = M(0xc8ccd4, 0.3, 0.6);
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.95, emissive: 0x8aa8d8, emissiveIntensity: 0.12 });

  // snow piece: a box from the floor + a bumpy top surface, covering a rectangle [x0,x1]x[z0,z1]
  function bumpyTop(seed) { const g = new THREE.PlaneGeometry(1, 1, 28, 28); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const r = rng(seed); const ph = [r() * 6, r() * 6, r() * 6];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const edge = Math.min(0.5 - Math.abs(x), 0.5 - Math.abs(z)); p.setY(i, (0.018 * Math.sin(x * 23 + ph[0]) * Math.sin(z * 19 + ph[1]) + 0.012 * Math.sin(x * 51 + z * 37 + ph[2])) * smooth(0, 0.06, edge) + 0.02 * (1 - smooth(0, 0.05, edge))); }
    g.computeVertexNormals(); return g; }
  const SNOW = [];
  function snowPiece(x0, x1, z0, z1, seed = 1) { const g = new THREE.Group(); S.add(g); const b = mesh(BX(1, 1, 1).translate(0, 0.5, 0), snowM, 0, 0, 0, g); b.name = 'snow'; const tp = mesh(bumpyTop(seed), snowM, 0, 0, 0, g); tp.name = 'snow';
    const o = { g, b, tp, set(h) { g.visible = h > 0.004; b.scale.set(x1 - x0, Math.max(0.001, h - 0.01), z1 - z0); b.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); tp.scale.set(x1 - x0, 1, z1 - z0); tp.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); } }; SNOW.push(o); o.set(0); return o; }

  // indoor snow cloud (under the ceiling) + falling flakes
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xc8d8f0, emissiveIntensity: 0.25, transparent: true, opacity: 0.92 });
  const cloud = new THREE.Group(); S.add(cloud); const CL = []; { const r = rng(9); for (let i = 0; i < 26; i++) { const s = mesh(SP(0.32 + r() * 0.3, 16, 12), cloudM, (r() - 0.5) * 5.2, 0, (r() - 0.5) * 4.4, cloud); s.castShadow = false; s.scale.y = 0.55; CL.push([s, s.position.x, s.position.z, r() * 6.28, 0.32 + r() * 0.3]); } }
  const NF = 1100; const flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.016, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NF); flakes.frustumCulled = false; flakes.castShadow = false; S.add(flakes); const FD = []; { const r = rng(17); for (let i = 0; i < NF; i++) FD.push([r(), r(), r(), r()]); }
  const NP = 120; const puffs = new THREE.InstancedMesh(SP(0.05, 8, 6), snowM, NP); puffs.frustumCulled = false; S.add(puffs); const PD = []; { const r = rng(5); for (let i = 0; i < NP; i++) PD.push([r(), r(), r(), r()]); }

  // ---------- room builder ----------
  function room(cx, w, d, h, wallC, floorC) { const g = new THREE.Group(); g.position.set(cx, 0, 0); S.add(g); const wm = M(wallC, 0.88);
    const f = mesh(new THREE.PlaneGeometry(w, d), M(floorC, 0.75), 0, 0.005, 0, g); f.rotation.x = -Math.PI / 2; f.castShadow = false; f.name = 'floor';
    const ce = mesh(BX(w + 0.4, 0.2, d + 0.4), M(0xfaf6ee, 0.9), 0, h + 0.1, 0, g); ce.name = 'ceiling';
    for (const [x, z, ww, dd] of [[0, -d / 2 - 0.1, w + 0.4, 0.2], [0, d / 2 + 0.1, w + 0.4, 0.2], [-w / 2 - 0.1, 0, 0.2, d], [w / 2 + 0.1, 0, 0.2, d]]) { const wl = mesh(BX(ww, h, dd), wm, x, h / 2, z, g); wl.name = 'wall'; }
    const sk = M(0xffffff, 0.6); mesh(BX(w, 0.1, 0.03), sk, 0, 0.05, -d / 2 + 0.01, g); mesh(BX(0.03, 0.1, d), sk, -w / 2 + 0.01, 0.05, 0, g); mesh(BX(0.03, 0.1, d), sk, w / 2 - 0.01, 0.05, 0, g);
    return g; }
  function windowOn(g, x, y, z, w, h, night = false) { const wn = mesh(BX(w, h, 0.04), new THREE.MeshBasicMaterial({ color: night ? 0x1a2a5a : 0xbfe8ff }), x, y, z, g); wn.castShadow = false; for (const dy of [-h / 2, h / 2]) mesh(BX(w + 0.1, 0.07, 0.1), white, x, y + dy, z + 0.02, g); mesh(BX(0.06, h, 0.1), white, x, y, z + 0.02, g); return wn; }
  function frame(g, x, y, z, w, h, c, ry = 0) { const fr = mesh(BX(w + 0.08, h + 0.08, 0.03), M(0x6a4a2a, 0.6), x, y, z, g); fr.rotation.y = ry; const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c2, ww, hh) => { const gr = c2.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); c2.fillStyle = gr; c2.fillRect(0, 0, ww, hh); c2.fillStyle = c[2]; c2.beginPath(); c2.arc(ww * 0.65, hh * 0.35, ww * 0.14, 0, 7); c2.fill(); c2.fillStyle = c[3]; c2.beginPath(); c2.moveTo(0, hh); c2.lineTo(ww * 0.4, hh * 0.45); c2.lineTo(ww * 0.8, hh); c2.fill(); }) }), 0, 0, 0, g); p.castShadow = false; p.position.set(x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02); p.rotation.y = ry; }

  // ---------- KITCHEN (x = 300) ----------
  const KX = 300; const KG = room(KX, 6, 5, 2.6, 0xffe9a8, 0xc89a6a);
  windowOn(KG, -1.0, 1.6, -2.48, 1.3, 1.0); const kNight = windowOn(KG, -1.0, 1.6, -2.47, 1.3, 1.0, true);
  mesh(RB(2.6, 0.9, 0.6, 0.03), M(0x3a9a7a, 0.6), -1.3, 0.45, -2.2, KG); mesh(BX(2.6, 0.05, 0.62), M(0xeeeeee, 0.4), -1.3, 0.92, -2.2, KG);
  const fridge = new THREE.Group(); fridge.position.set(2.2, 0, -2.1); KG.add(fridge); mesh(RB(0.85, 1.95, 0.7, 0.07), M(0xf4f6fa, 0.35, 0.1), 0, 0.975, 0, fridge);
  const fDoor = new THREE.Group(); fDoor.position.set(-0.43, 0, 0.36); fridge.add(fDoor); mesh(RB(0.85, 1.93, 0.07, 0.04), M(0xe8ecf2, 0.35, 0.1), 0.425, 0.975, 0.03, fDoor); mesh(BX(0.04, 0.5, 0.05), metal, 0.78, 1.2, 0.08, fDoor);
  const fIn = mesh(BX(0.75, 1.8, 0.02), new THREE.MeshBasicMaterial({ color: 0xeaf6ff }), 0, 0.98, 0.355, fridge); fIn.castShadow = false;
  for (const [x, y, c] of [[-0.2, 1.4, 0xffd23f], [0.15, 1.42, 0xe23a3a], [0, 0.9, 0x5ab84a]]) mesh(RB(0.16, 0.2, 0.14, 0.03), M(c, 0.5), x, y, 0.28, fridge);
  const TBX = -0.6, TBZ = -0.4; mesh(RB(1.4, 0.06, 0.9, 0.02), M(0xffffff, 0.6), TBX, 0.75, TBZ, KG); for (const [x, z] of [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]]) mesh(CY(0.03, 0.03, 0.75, 8), wood, TBX + x, 0.37, TBZ + z, KG);
  mesh(RB(0.45, 0.06, 0.45, 0.02), wood, TBX, 0.46, TBZ - 0.75, KG); mesh(RB(0.45, 0.6, 0.06, 0.02), wood, TBX, 0.8, TBZ - 0.98, KG);
  frame(KG, 1.0, 1.7, -2.48, 0.5, 0.6, ['#7ac8ff', '#c8f0ff', '#ffd23f', '#4a9a5a']); { const cal = mesh(new THREE.PlaneGeometry(0.45, 0.55), signM('DEC 25', '#c8102e', '#fff', 256, 300, 64), -2.98, 1.6, 0.4, KG); cal.rotation.y = Math.PI / 2; cal.castShadow = false; }
  const bowl = new THREE.Group(); { const bm = new THREE.MeshStandardMaterial({ color: 0x3a7bd5, roughness: 0.5, side: THREE.DoubleSide }); mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.1, 24, 1, true), bm, 0, 0.05, 0, bowl); mesh(CY(0.09, 0.09, 0.01, 20), bm, 0, 0.0, 0, bowl); mesh(CY(0.135, 0.135, 0.01, 20), M(0xfffaf0, 0.4), 0, 0.075, 0, bowl);
    for (let i = 0; i < 12; i++) { const a = i * 2.3, rr = 0.03 + (i % 4) * 0.022; mesh(new THREE.TorusGeometry(0.026, 0.012, 6, 10), M(0xf2b040, 0.6), Math.cos(a) * rr, 0.088, Math.sin(a) * rr, bowl).rotation.set(1.3, a, 0); } }
  bowl.position.set(KX + TBX, 0.78, TBZ - 0.12); S.add(bowl); const heap = mesh(SP(0.13, 18, 10, 0, 6.3, 0, 1.4), snowM, 0, 0.07, 0, bowl); heap.scale.set(1, 0.01, 1);
  const spoon = new THREE.Group(); mesh(BX(0.015, 0.008, 0.16), metal, 0, 0, -0.08, spoon); mesh(SP(0.025, 10, 6).scale(1, 0.4, 1.3), metal, 0, 0, 0.02, spoon); S.add(spoon);
  const catBowl = new THREE.Group(); mesh(CY(0.12, 0.14, 0.06, 20), M(0xe23a3a, 0.5), 0, 0.03, 0, catBowl); mesh(CY(0.1, 0.1, 0.01, 18), M(0x8a5a3a, 0.8), 0, 0.062, 0, catBowl); { const nm = mesh(new THREE.PlaneGeometry(0.16, 0.04), signM('MITTENS', '#e23a3a', '#fff', 256, 64, 46), 0, 0.03, 0.141, catBowl); nm.castShadow = false; } catBowl.position.set(KX + 0.7, 0, 0.6); S.add(catBowl);
  const snowman = new THREE.Group(); { mesh(SP(0.26, 22, 16), snowM, 0, 0.22, 0, snowman); mesh(SP(0.19, 22, 16), snowM, 0, 0.6, 0, snowman); mesh(SP(0.14, 22, 16), snowM, 0, 0.9, 0, snowman);
    for (const sx of [-1, 1]) mesh(SP(0.022, 8, 6), dk, sx * 0.05, 0.95, 0.125, snowman); for (const y of [0.5, 0.62, 0.74]) mesh(SP(0.022, 8, 6), dk, 0, y, 0.18, snowman);
    const sfm = M(0xe23a3a, 0.7); mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 20), sfm, 0, 0.78, 0, snowman).rotation.x = Math.PI / 2; mesh(BX(0.08, 0.22, 0.03), sfm, 0.08, 0.68, 0.15, snowman).rotation.z = 0.2;
    const pot = mesh(CY(0.11, 0.09, 0.13, 16), M(0x8a8f9a, 0.4, 0.5), 0, 1.07, 0, snowman); pot.rotation.z = 0.15; for (const sx of [-1, 1]) { const arm = mesh(CY(0.012, 0.015, 0.4, 6), M(0x5a3a1a, 0.9), sx * 0.3, 0.68, 0, snowman); arm.rotation.z = -sx * 1.0; } }
  snowman.position.set(KX + 1.1, 0, -1.0); S.add(snowman);
  const carrot = mesh(new THREE.ConeGeometry(0.025, 0.14, 10), M(0xff7a1a, 0.6), 0, 0, 0); carrot.geometry.rotateX(Math.PI / 2);
  const shovel = new THREE.Group(); mesh(CY(0.018, 0.018, 1.0, 8), wood, 0, 0.5, 0, shovel); mesh(RB(0.28, 0.36, 0.03, 0.03), M(0x2a6fd6, 0.5), 0, -0.05, 0.04, shovel); S.add(shovel);
  // kitchen snow: left part, trench (to the fridge), right part
  const kL = snowPiece(KX - 3, KX + 1.75, -2.5, 2.5, 3), kT = snowPiece(KX + 1.75, KX + 2.65, -1.7, 2.5, 4), kR = snowPiece(KX + 2.65, KX + 3, -2.5, 2.5, 5), kB = snowPiece(KX + 1.75, KX + 2.65, -2.5, -1.7, 6);

  // ---------- HALLWAY STAIRS (x = 320) ----------
  const HX = 320; const HG = room(HX, 6, 7, 5.0, 0xa8d8f0, 0xb08058);
  const stepM = M(0xc89a6a, 0.7), riserM = M(0xfffaf0, 0.7); const NS = 12;
  for (let i = 0; i < NS; i++) { const h = (i + 1) * 0.2, z = 1.5 - i * 0.28; mesh(BX(1.2, h, 0.28), riserM, -2.2, h / 2, z, HG); mesh(BX(1.24, 0.03, 0.3), stepM, -2.2, h + 0.015, z + 0.01, HG); }
  mesh(BX(1.4, 2.4, 1.6), riserM, -2.2, 1.2, -2.7, HG); mesh(BX(1.44, 0.04, 1.62), stepM, -2.2, 2.42, -2.7, HG);
  for (let i = 0; i <= NS; i += 2) mesh(CY(0.02, 0.02, 0.9, 6), wood, -1.6, (i + 1) * 0.2 + 0.45, 1.5 - i * 0.28, HG);
  { const L = Math.hypot(NS * 0.28, NS * 0.2); const rail = mesh(BX(0.06, 0.06, L + 0.3), wood, -1.6, 0.2 + 0.9 + NS * 0.1, 1.5 - (NS - 1) * 0.14, HG); rail.rotation.x = Math.atan2(0.2, 0.28); }
  frame(HG, -2.98, 3.2, -1.0, 0.6, 0.45, ['#ff9d7e', '#ffd47a', '#fff6c0', '#b5483a'], Math.PI / 2); frame(HG, -2.98, 2.2, 1.2, 0.5, 0.6, ['#9cc4ee', '#e8f4ff', '#ffffff', '#5a8ac8'], Math.PI / 2);
  { const d = mesh(BX(1.1, 2.2, 0.08), M(0xb5483a, 0.6), 1.2, 1.1, -3.46, HG); d.name = 'wall'; mesh(SP(0.04, 8, 6), metal, 1.65, 1.05, -3.4, HG); const wr = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 20), M(0x2f7a3a, 0.8), 1.2, 1.7, -3.38, HG); mesh(SP(0.05, 8, 6), M(0xe23a3a, 0.5), 1.2, 1.5, -3.33, HG); }
  const hFloor = snowPiece(HX - 3, HX + 3, -3.5, 3.5, 7); const ANG = Math.atan2(0.2, 0.28);
  const ramp = mesh(BX(1.2, 0.8, Math.hypot(NS * 0.28, NS * 0.2) + 0.6), snowM, 0, 0, 0); ramp.name = 'snow'; ramp.rotation.x = ANG; // positioned in update
  const sled = new THREE.Group(); mesh(RB(0.55, 0.08, 1.0, 0.04), M(0xe23a3a, 0.5), 0, 0.06, 0, sled); for (const sx of [-1, 1]) { mesh(BX(0.03, 0.03, 1.05), metal, sx * 0.24, 0.0, 0.02, sled); mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 10, Math.PI), metal, sx * 0.24, 0.06, 0.5, sled).rotation.y = Math.PI / 2; } S.add(sled);

  // ---------- LIVING ROOM (x = 340) ----------
  const LX = 340; const LG = room(LX, 6.4, 5.6, 3.0, 0xf2a090, 0x9a6a48);
  windowOn(LG, 1.9, 1.55, -2.78, 1.2, 1.1);
  frame(LG, -0.2, 1.85, -2.78, 0.7, 0.5, ['#ffb070', '#ffe0a0', '#fff6c0', '#7a4a3a']); frame(LG, 3.18, 1.7, 0.5, 0.6, 0.8, ['#7ac8ff', '#c8f0ff', '#ffd23f', '#4a9a5a'], -Math.PI / 2);
  const couch = new THREE.Group(); couch.position.set(0.6, 0, -2.0); LG.add(couch); const cm2 = M(0x3a6ab8, 0.85); mesh(RB(2.2, 0.45, 0.9, 0.1), cm2, 0, 0.23, 0, couch); mesh(RB(2.2, 0.55, 0.25, 0.1), cm2, 0, 0.68, -0.33, couch); for (const sx of [-1, 1]) mesh(RB(0.25, 0.65, 0.9, 0.1), cm2, sx * 1.1, 0.33, 0, couch); for (const sx of [-1, 1]) mesh(RB(0.95, 0.14, 0.7, 0.07), M(0x4a7ac8, 0.85), sx * 0.5, 0.5, 0.08, couch);
  const tree = new THREE.Group(); tree.position.set(-2.3, 0, -1.9); LG.add(tree); mesh(CY(0.26, 0.3, 0.3, 16), M(0xb5483a, 0.6), 0, 0.15, 0, tree); mesh(CY(0.06, 0.08, 0.5, 8), M(0x6a4a2a, 0.9), 0, 0.45, 0, tree);
  const leafM = M(0x2f8a4a, 0.85); [[0.75, 0.8, 0.55], [0.62, 0.7, 0.95], [0.48, 0.6, 1.35], [0.34, 0.5, 1.7], [0.2, 0.4, 2.0]].forEach(([r, h, y]) => mesh(new THREE.ConeGeometry(r, h, 18), leafM, 0, y, 0, tree));
  const star = mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb020, emissiveIntensity: 1.2 }), 0, 2.32, 0, tree); star.scale.set(1, 1.3, 0.5);
  const baubles = []; { const r = rng(21); const BC = [0xe23a3a, 0xffd23f, 0x3a7bd5, 0xff7ac8, 0xffffff]; for (let i = 0; i < 26; i++) { const y = 0.45 + r() * 1.6, rad = (2.2 - y) * 0.36 + 0.04, a = r() * 6.28; const b = mesh(SP(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: BC[i % 5], roughness: 0.25, metalness: 0.3, emissive: BC[i % 5], emissiveIntensity: 0.3 }), Math.cos(a) * rad, y, Math.sin(a) * rad, tree); baubles.push(b); } }
  const presents = []; [[0.6, 0.0, 0.5, 0.34, 0xe23a3a, 0xffd23f], [0.2, 0.55, 0.4, 0.26, 0x3a7bd5, 0xffffff], [-0.4, 0.6, 0.32, 0.4, 0x2fa86a, 0xe23a3a], [0.75, 0.55, 0.3, 0.22, 0xffd23f, 0xe23a3a], [-0.65, 0.05, 0.36, 0.3, 0xff7ac8, 0xffffff]].forEach(([x, z, s, h, c, rb]) => { const g = new THREE.Group(); g.position.set(x, 0, z); tree.add(g); mesh(RB(s, h, s, 0.02), M(c, 0.6), 0, h / 2, 0, g); mesh(BX(s + 0.01, h + 0.01, 0.06), M(rb, 0.5), 0, h / 2, 0, g); mesh(BX(0.06, h + 0.01, s + 0.01), M(rb, 0.5), 0, h / 2, 0, g); mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), M(rb, 0.5), 0, h + 0.02, 0, g).rotation.x = Math.PI / 2; presents.push(g); });
  const lampG = new THREE.Group(); lampG.position.set(1.5, 3.0, -1.5); LG.add(lampG); mesh(CY(0.01, 0.01, 0.45, 6), dk, 0, -0.22, 0, lampG); const shade = mesh(CY(0.12, 0.3, 0.25, 20, 1), M(0xffd8a0, 0.7), 0, -0.55, 0, lampG); mesh(SP(0.08, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 2 }), 0, -0.66, 0, lampG);
  const tvGlow = new THREE.PointLight(0x9fd0ff, 0, 5, 1.5); S.add(tvGlow);
  const mug = new THREE.Group(); mesh(CY(0.05, 0.045, 0.1, 14), M(0xe23a3a, 0.5), 0, 0, 0, mug); mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 10), M(0xe23a3a, 0.5), 0.055, 0, 0, mug); S.add(mug);
  const remote = mesh(RB(0.05, 0.02, 0.16, 0.01), dk, 0, 0, 0);
  const lvS = snowPiece(LX - 3.2, LX + 3.2, -2.8, 2.8, 8);
  // string lights along the top of the walls
  const NL = 40; const sl = new THREE.InstancedMesh(SP(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NL); { const col = new THREE.Color(); const LC = [0xff5a5a, 0xffd23f, 0x5ad0ff, 0x7aff8a]; for (let i = 0; i < NL; i++) { const x = -3.1 + i / (NL - 1) * 6.2; m4.compose(v.set(LX + x, 2.82 - 0.06 * Math.abs(Math.sin(i * 0.8)), -2.72), q.identity(), s3.set(1, 1, 1)); sl.setMatrixAt(i, m4); sl.setColorAt(i, col.set(LC[i % 4])); } } S.add(sl);

  // ---------- EXTERIOR: your street at 6 PM (z = 0 house fronts, road at z = 13) ----------
  const grass = mesh(new THREE.PlaneGeometry(4000, 4000), M(0x86b25e, 0.95), 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false; grass.name = 'ground';
  const roadM = M(0x5d606a, 0.92), walkM = M(0xd2c6b4, 0.95);
  { const r = mesh(new THREE.PlaneGeometry(400, 7), roadM, 0, 0.0, 13); r.rotation.x = -Math.PI / 2; r.castShadow = false; r.name = 'road';
    const w1 = mesh(new THREE.PlaneGeometry(400, 4.0), walkM, 0, 0.01, 7.5); w1.rotation.x = -Math.PI / 2; w1.castShadow = false; const w2 = mesh(new THREE.PlaneGeometry(400, 2.2), walkM, 0, 0.01, 17.6); w2.rotation.x = -Math.PI / 2; w2.castShadow = false; }
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.2), new THREE.MeshBasicMaterial({ color: 0xf0e0a0 }), 30); for (let i = 0; i < 30; i++) { m4.compose(v.set(-90 + i * 6, 0.012, 13), q.setFromEuler(eu.set(-Math.PI / 2, 0, 0)), s3.set(1, 1, 1)); dash.setMatrixAt(i, m4); } S.add(dash);
  const WALL = [0xff9d7e, 0xffd47a, 0x8fd0c4, 0xf6efe0, 0xf7a8b8, 0x9cc4ee, 0xe9c39a, 0xb9dc9a], TRIM = [0x2f6f8f, 0xb5483a, 0x3a5a9a, 0x2f7a5a, 0x6a4a8a];
  function gable(w, h, d, m, parent, y) { const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return mesh(g, m, 0, y, 0, parent); }
  function roof(w, d, h, y0, m, parent) { const L = Math.hypot(d / 2 + 0.4, h + 0.25), a = Math.atan2(h + 0.25, d / 2 + 0.4); for (const s of [-1, 1]) { const r = mesh(BX(w + 0.8, 0.22, L), m, 0, y0 + (h + 0.25) / 2 - 0.12, s * (d / 2 + 0.4) / 2, parent); r.rotation.x = s * a; } }
  const winLit = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc070, emissiveIntensity: 0.8 });
  function townHouse(x, z, ry, k, floors = 2, mine = false) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); const wm = M(WALL[k % WALL.length], 0.85), tc = M(TRIM[k % TRIM.length], 0.6); const hh = floors * 2.6;
    mesh(BX(8, hh, 8), wm, 0, hh / 2, 0, g); gable(8, 2.8, 8, wm, g, hh); roof(8, 8, 2.8, hh, M([0xb5503a, 0x7a4a5a, 0x5a5a72, 0x9a4436][k % 4], 0.8), g);
    for (let f = 0; f < floors; f++) for (const dx of [-2.2, 2.2]) { const y = 1.5 + f * 2.5; mesh(BX(1.5, 1.6, 0.1), white, dx, y, 4.02, g); mesh(BX(1.2, 1.3, 0.1), (k + f) % 3 ? winLit : glass, dx, y, 4.06, g); if (mine) { const sn = mesh(BX(1.2, f === 0 ? 0.55 : 0.5, 0.02), snowM, dx, y - 0.65 + (f === 0 ? 0.27 : 0.25), 4.12, g); sn.castShadow = false; } for (const s of [-1, 1]) mesh(BX(0.4, 1.5, 0.08), tc, dx + s * 0.98, y, 4.05, g); }
    // string lights on the gutter
    const lc = [0xff5a5a, 0xffd23f, 0x5ad0ff, 0x7aff8a]; for (let i = 0; i < 16; i++) mesh(SP(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: lc[(i + k) % 4] }), -3.75 + i * 0.5, hh - 0.1 - 0.08 * Math.abs(Math.sin(i * 1.1)), 4.15, g).castShadow = false;
    if (!mine) mesh(BX(1.2, 2.2, 0.12), tc, 0, 1.1, 4.04, g); return g; }
  [-22, -11, 11, 22, 33].forEach((x, i) => townHouse(x, 0, 0, i * 3 + 1, 2 + (i % 2)));
  [-22, -11, 0, 11, 22].forEach((x, i) => townHouse(x, 26, Math.PI, i * 5 + 2, 2 + ((i + 1) % 2)));
  townHouse(0, 0, 0, 6, 2, true);
  const fDoorG = new THREE.Group(); fDoorG.position.set(-0.6, 0, 4.12); S.add(fDoorG); mesh(BX(1.2, 2.2, 0.1), M(0x2f7a5a, 0.6), 0.6, 1.1, 0, fDoorG); mesh(SP(0.05, 8, 6), metal, 1.05, 1.05, 0.08, fDoorG); { const wr = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 20), M(0x2f8a3a, 0.8), 0.6, 1.65, 0.08, fDoorG); mesh(SP(0.05, 8, 6), M(0xe23a3a, 0.5), 0.6, 1.45, 0.13, fDoorG); }
  const doorIn = mesh(BX(1.2, 2.2, 0.04), M(0x3a2a20, 0.9), 0, 1.1, 4.04); doorIn.castShadow = false; const doorSnow = mesh(BX(1.2, 0.88, 0.1), snowM, 0, 0.44, 4.04);
  for (const x of [-16.5, -5.5, 5.5, 16.5]) { mesh(CY(0.12, 0.16, 2.4, 8), M(0x7a5a3a, 0.9), x, 1.2, 9.9); mesh(SP(1.3, 12, 10), M(0x4f9a4a, 0.85), x, 3.2, 9.9).scale.set(1, 1.15, 1); }
  for (const x of [-10, 8]) { mesh(CY(0.06, 0.08, 4.2, 8), dk, x, 2.1, 9.7); mesh(SP(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc070, emissiveIntensity: 1.2 }), x, 4.3, 9.7); }
  // the avalanche: a deforming snow tongue from the door to the road
  const AVG = new THREE.PlaneGeometry(12, 12, 48, 48); AVG.rotateX(-Math.PI / 2); const ava = mesh(AVG, snowM, 0, 0, 10); ava.name = 'snow'; ava.castShadow = false; const avaBase = AVG.attributes.position.array.slice();
  function avaH(x, z, front) { const zz = z - 4.1; if (zz < 0 || z > front) return 0; const w = 0.62 + zz * 0.55; if (Math.abs(x) > w) return 0; const along = clamp(1 - zz / Math.max(0.5, front - 4.1)); const tip = smooth(front, front - 1.2, z); return (0.15 + 0.72 * Math.pow(along, 0.7)) * Math.cos(x / w * Math.PI / 2) * tip + 0.03 * Math.sin(x * 7 + z * 5); }
  function setAva(front) { const p = AVG.attributes.position; for (let i = 0; i < p.count; i++) { const x = avaBase[i * 3], z = avaBase[i * 3 + 2] + 10; { const hh = avaH(x, z, front); p.setY(i, hh > 0.001 ? hh : -0.4); } } p.needsUpdate = true; AVG.computeVertexNormals(); }
  const phoneK = mesh(RB(0.08, 0.15, 0.015, 0.01), new THREE.MeshStandardMaterial({ color: 0x111318, emissive: 0x8fc8ff, emissiveIntensity: 0.4, roughness: 0.3 }), 0, 0, 0);

  // ---------- characters ----------
  const P = makePerson(THREE, { shirt: 0x2bb3b1, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const hat = new THREE.Group(); { const hm = M(0xe23a3a, 0.7); mesh(new THREE.ConeGeometry(0.19, 0.34, 18), hm, 0, 0.17, 0, hat); mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 20), M(0xffffff, 0.9), 0, 0.0, 0, hat).rotation.x = Math.PI / 2; mesh(SP(0.05, 8, 6), M(0xffffff, 0.9), 0.05, 0.34, -0.03, hat); hat.rotation.set(-0.35, 0, 0.12); hat.position.set(0, 0.27, -0.02); P.headPivot.add(hat); }
  const DAD = makePerson(THREE, { shirt: 0xc8102e, pants: 0x3a3a48, hair: 0x9a9aa0, skin: 0xe8b890, seed: 33, hairStyle: 'bald', headScale: 1.24 }); S.add(DAD.group);
  { const gm = dk; for (const sx of [-1, 1]) { const gl = mesh(new THREE.TorusGeometry(0.035, 0.007, 6, 14), gm, sx * 0.066, 0.175, 0.17, DAD.headPivot); } mesh(BX(0.04, 0.007, 0.007), gm, 0, 0.18, 0.17, DAD.headPivot); const jm = M(0xffffff, 0.8); for (const [x, y] of [[-0.1, 1.3], [0.1, 1.12], [0, 1.0], [-0.12, 0.98], [0.12, 1.32]]) mesh(SP(0.025, 8, 6), jm, x, y, 0.145, DAD.group); }
  const KID = makePerson(THREE, { shirt: 0xffc83a, pants: 0x2a4a7a, hair: 0x2a1a10, skin: 0x8d5a3b, seed: 61, hairStyle: 'short', headScale: 1.34 }); S.add(KID.group); { const bn = mesh(SP(0.185, 16, 10, 0, 6.3, 0, 1.25), M(0x2fa86a, 0.8), 0, 0.2, -0.01, KID.headPivot); bn.rotation.x = -0.35; mesh(SP(0.06, 8, 6), M(0xffffff, 0.9), 0, 0.4, -0.06, KID.headPivot); }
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

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.25; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.43, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; out.inset = null; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.12, bloomThreshold: 0.95, bloomRadius: 0.4, vignette: 0.2, dof: 0, interior: true };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 46, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sB ? 'A' : tt < sC ? 'B' : tt < sD ? 'C' : tt < sE ? 'D' : tt < sF ? 'E' : 'F';
    const lev = depth(clock(tt));
    for (const Q of [P, DAD, KID]) stand(Q); DAD.group.visible = KID.group.visible = false;
    spoon.visible = shovel.visible = sled.visible = mug.visible = remote.visible = carrot.visible = phoneK.visible = false; snowman.visible = false; heap.scale.y = 0.01;
    SNOW.forEach(s => s.set(0)); ramp.visible = false; ava.visible = false; puffs.count = 0; flakes.count = 0; cloud.visible = false;
    mit.visible = true; mit.position.set(0, 0, 0); mit.rotation.set(0, 0, 0); MC.headPivot.rotation.set(0, 0, 0); MC.body.rotation.set(0, 0, 0); mit.scale.setScalar(1.15);
    fridgeL.intensity = 0; tvGlow.intensity = 0; kNight.visible = false; fDoor.rotation.y = 0; fDoorG.rotation.y = 0;
    let cloudY = null, cloudSY = 0.55, mm = 'neutral', pos, look, fov = 50, focus = P.head, snowing = 0, cloudK = 0, roomCx = KX, roomTop = 2.6, roomW = 5.6, roomD = 4.6;
    shadowBox(10, 60); roomL.intensity = 0;
    const night = loc === 'E', ext = loc === 'D';
    const D = ext ? { zen: 0x3a5ab8, hor: 0xffa070, sun: 0xffa060, si: 1.9, hi: 0.9, fog: 0xe8a888, el: 0.16, fn: 50, ff: 300 }
      : night ? { zen: 0x10183a, hor: 0x2a3a6a, sun: 0x8aa0e0, si: 0.25, hi: 0.55, fog: 0x1a2448, el: 0.6, fn: 50, ff: 300 }
      : { zen: 0x4f9ae8, hor: 0xffe8c8, sun: 0xffe0b8, si: 1.4, hi: 1.05, fog: 0xffead8, el: 0.45, fn: 90, ff: 700 };
    hemi.color.set(night ? 0x8a9ae0 : 0xf4f6ff); hemi.groundColor.set(night ? 0x3a4060 : 0xb8a890); skyU.zen.value.set(D.zen); skyU.hor.value.set(D.hor); sun.color.set(D.sun); sun.intensity = D.si; hemi.intensity = D.hi; S.fog.color.set(D.fog); S.fog.near = D.fn; S.fog.far = D.ff;

    if (loc === 'A') { // ---- kitchen: 6:59 cereal -> 7 AM snow starts -> 9 AM Mittens' food -> 11 AM snowman ----
      roomL.intensity = 7; roomL.position.set(KX - 0.3, 2.3, 0.6); cloudK = smooth(VAN, VAN + 0.7, tt); snowing = smooth(VAN + 0.5, VAN + 1.2, tt);
      [kL, kT, kR, kB].forEach(s => s.set(lev));
      if (tt < T.l3) { // at the table
        place(P, KX + TBX, TBZ - 0.75, 0); sit(P, 0.5); const k = (tt * 1.1) % 1; const eat = tt < VAN + 0.4 ? Math.max(0, Math.sin(Math.PI * clamp(k * 1.6))) : 0;
        P.armR.rotation.set(-0.6 - 1.3 * eat, 0, 0.3 - 0.15 * eat); P.armL.rotation.set(-0.7, 0, -0.2); if (tt > VAN + 0.4) { P.armR.rotation.set(-0.7, 0, 0.3); }
        spoon.visible = true; spoon.position.copy(handPos(P, 'armR')); spoon.rotation.set(0, Math.PI, 0);
        heap.scale.y = 0.01 + 0.55 * smooth(T.l2 + 0.3, T.l3 - 0.3, tt); heap.scale.x = heap.scale.z = 0.5 + 0.5 * smooth(T.l2, T.l3 - 0.6, tt);
        const up = smooth(VAN + 0.2, VAN + 0.6, tt); P.headPivot.rotation.x = -0.55 * up * (1 - smooth(T.l2 + 0.6, T.l2 + 1.2, tt)) + 0.25 * smooth(T.l2 + 0.6, T.l2 + 1.2, tt);
        setFace(P, tt < VAN ? { brows: 'neutral', eyes: 0.7, mouth: 'flat' } : tt < T.l2 + 0.6 ? { brows: 'up', eyes: 1.4, mouth: 'o' } : { brows: 'worried', eyes: 1.2, mouth: 'open', open: 1.0, look: [0, -1] });
        mit.position.set(KX + TBX - 0.5, 0.78, TBZ - 0.05); mit.rotation.y = 0.6; mit.scale.setScalar(1.0); mm = tt < VAN ? 'sleepy' : tt < T.l2 + 1 ? 'shock' : 'unimpressed'; if (tt > VAN) MC.headPivot.rotation.x = -0.5 * (1 - smooth(T.l2, T.l2 + 1, tt));
        const u = clamp((tt - RW) / (T.l3 - RW)); pos = V3(KX + TBX + lerp(0.45, 0.3, u), lerp(1.55, 1.6, u), TBZ + lerp(2.0, 1.7, u)); look = V3(KX + TBX + 0.05, lerp(1.05, 1.15, u) + 0.3 * smooth(VAN, VAN + 0.6, tt) * (1 - smooth(T.l2 - 0.2, T.l2 + 0.6, tt)), TBZ - 0.3); fov = 56; focus = tt > T.l2 ? bowl : P.head;
        B2(mit, '?!', VAN + 0.5, VAN + 1.6, 52, 0.55); }
      else if (tt < T.l4) { // 9 AM: 16 cm, Mittens digs for his food
        place(P, KX + TBX - 0.3, TBZ + 0.2, 0.9); P.headPivot.rotation.x = 0.35; P.armL.rotation.set(-0.4, 0, -0.5); P.armR.rotation.set(-0.4, 0, 0.5); setFace(P, { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.5, -1] });
        catBowl.visible = true; const by = catBowl.position; mit.position.set(by.x - 0.05, lev - 0.06, by.z - 0.1); mit.rotation.y = 0.25; MC.body.rotation.x = 0.12; MC.headPivot.rotation.x = 0.28 + 0.08 * Math.sin(tt * 11); mit.scale.setScalar(1.05); mm = tt < T.l3 + 1.2 ? 'shock' : 'annoyed';
        const dig = Math.sin(tt * 22); MC.legs[1].rotation.x = 0.8 * dig; MC.legs[3].rotation.x = -0.8 * dig;
        puffs.count = NP; for (let i = 0; i < NP; i++) { const [a, b, c, d] = PD[i]; const ph = ((tt * 1.6 + d) % 1); const on = tt > T.l3 + 0.5 ? 1 : 0; m4.compose(v.set(by.x + (a - 0.5) * 0.3 * ph * 2, lev + 0.05 + Math.sin(Math.PI * ph) * (0.25 + b * 0.25), by.z + 0.1 - ph * (0.25 + c * 0.4)), q.identity(), s3.setScalar(on * (0.4 + c * 0.6) * (1 - ph))); puffs.setMatrixAt(i, m4); } puffs.instanceMatrix.needsUpdate = true;
        const u = clamp((tt - T.l3) / (T.l4 - T.l3)); pos = V3(by.x + lerp(0.2, 0.3, u), lev + lerp(0.55, 0.6, u), by.z + lerp(1.45, 1.3, u)); look = V3(by.x - 0.2, lev + 0.35, by.z - 0.4); fov = 54; focus = mit;
        B2(mit, '...MY FOOD?', T.l3 + 1.3, T.l4 - 0.2, 46, 0.6); }
      else { // 11 AM: 32 cm, a snowman in the kitchen
        snowman.visible = true; snowman.position.y = lev - 0.05; place(P, KX + 0.45, -0.85, Math.PI / 2, lev - 0.12); P.armL.rotation.set(-1.45, 0, -0.1); P.armR.rotation.set(-0.3, 0, 0.3); P.headPivot.rotation.x = 0.1;
        const push = smooth(T.l4 + 0.9, T.l4 + 1.4, tt); carrot.visible = true; const cpos = V3(KX + 1.1 - 0.12 * (1 - push), lev - 0.05 + 0.92, -1.0 + 0.13); carrot.position.copy(cpos); carrot.rotation.set(0, -0.9 * (1 - push), 0);
        setFace(P, tt < T.l4 + 1.4 ? { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [-0.5, 0] } : { brows: 'up', eyes: 1.1, mouth: 'smile' });
        mit.position.set(KX + TBX + 0.45, 0.78, TBZ + 0.1); mit.rotation.y = 0.9; mit.scale.setScalar(1.0); mm = 'shock'; MC.headPivot.rotation.y = 0.3;
        const u = clamp((tt - T.l4) / (sB - T.l4)); pos = V3(KX + lerp(0.95, 1.05, u), lerp(1.6, 1.65, u), lerp(2.0, 1.8, u)); look = V3(KX + 0.8, lev + 0.75, -0.95); fov = 56; focus = snowman;
        cc.update(VT, 'shock'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.22, y: 0.72, r: 0.12, show: smooth(T.l4 + 1.5, T.l4 + 1.8, tt) * (1 - smooth(sB - 0.35, sB - 0.1, tt)), ring: '#e23a3a' }; }
      roomCx = KX; roomW = 5.6; roomD = 4.6; }
    else if (loc === 'B') { // ---- noon: 40 cm, the stairs are a sledge run ----
      roomL.intensity = 9; roomL.position.set(HX - 0.5, 4.2, 0); cloudK = 1; snowing = 1; roomTop = 5.0; hFloor.set(lev);
      ramp.visible = true; const L = ramp.geometry.parameters.depth; const midZ = 1.5 - (NS - 1) * 0.14, midY = 0.2 + (NS - 1) * 0.1; const nrm = V3(0, Math.cos(ANG), Math.sin(ANG)); const off = lev - 0.4 * 0.5 / Math.cos(ANG) + 0.1;
      ramp.position.set(HX - 2.2, midY + 0.1 + off, midZ + 0.05); // top of the ramp ~lev above the step nosings
      const k = clamp((tt - (T.l5 + 0.1)) / 1.7); const kk = Math.pow(k, 1.5); const zTop = -1.55, zBot = 1.85; let sz, sy, pitch;
      const rampY = z => 0.2 + (1.64 - z) / 0.28 * 0.2 + lev + 0.08;
      if (kk < 0.78) { const u = kk / 0.78; sz = lerp(zTop, zBot, u); sy = rampY(sz); pitch = ANG; } else { const u = (kk - 0.78) / 0.22; sz = zBot + easeOut(u) * 1.2; sy = Math.max(lev, rampY(zBot) * (1 - easeOut(u * 1.8))); pitch = ANG * (1 - smooth(0, 0.5, u)); }
      sled.visible = true; sled.position.set(HX - 2.2, sy + 0.02, sz); sled.rotation.set(pitch, 0, 0);
      place(P, HX - 2.2, sz - 0.05, 0, sy - 0.32); sit(P, sy + 0.45 - 0.3 * (1 - pitch / ANG)); P.group.rotation.x = pitch; P.armL.rotation.set(-0.9, 0, -0.9); P.armR.rotation.set(-0.9, 0, 0.9); P.legL.rotation.x = P.legR.rotation.x = -1.35;
      setFace(P, tt < T.l5 + 0.4 ? { brows: 'up', eyes: 1.2, mouth: 'smile' } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.8 });
      puffs.count = NP; for (let i = 0; i < NP; i++) { const [a, b, c, d] = PD[i]; const ph = ((tt * 2.2 + d) % 1); const on = k > 0.02 && k < 0.98 ? 1 : 0; m4.compose(v.set(sled.position.x + (a - 0.5) * 0.9 * ph, sy + 0.05 + Math.sin(Math.PI * ph) * 0.4 * b, sz - 0.5 - ph * (0.6 + c)), q.identity(), s3.setScalar(on * (0.5 + c) * (1 - ph))); puffs.setMatrixAt(i, m4); } puffs.instanceMatrix.needsUpdate = true;
      mit.position.set(HX - 1.4, lev - 0.04, 2.1); mit.rotation.y = -2.4; mit.scale.setScalar(1.1); mm = k < 0.55 ? 'neutral' : 'scared'; if (k > 0.55) mit.position.x += 0.4 * smooth(0.55, 0.75, k);
      pos = V3(HX + 1.9, lerp(2.6, 1.6, smooth(0, 1, k)), lerp(1.4, 2.6, k)); look = V3(HX - 2.2, sy + 0.4, sz); fov = 58; focus = P.head;
      B2(P.head, 'WHEEE!', T.l5 + 0.5, sC - 0.15, 52, 0.55);
      roomCx = HX - 0.5; roomW = 5.6; roomD = 6.4; }
    else if (loc === 'C') { // ---- 3 PM: 64 cm in the living room, presents buried, Dad says it's fine ----
      roomL.intensity = 8; roomL.position.set(LX + 0.3, 1.9, 0.4); cloudK = 1; snowing = 1; lvS.set(lev); tvGlow.intensity = 3.5; tvGlow.position.set(LX + 0.6, 1.0, 1.6);
      DAD.group.visible = true; place(DAD, LX + 0.6, -2.0 + 0.12, 0); sit(DAD, 0.52); DAD.armR.rotation.set(-1.25, 0, 0.25); DAD.armL.rotation.set(-0.9, 0, -0.35); mug.visible = true; mug.position.copy(handPos(DAD, 'armR', [0, 0.05, 0])); remote.visible = true; remote.position.copy(handPos(DAD, 'armL', [0, 0.01, 0.02]));
      const fine = tt > T.l6 + 1.9; setFace(DAD, fine ? { brows: 'neutral', eyes: 0.75, mouth: 'smile' } : { brows: 'neutral', eyes: 0.8, mouth: 'flat', look: [0, -0.2] }); life(DAD, tt, 0.3); if (fine) DAD.headPivot.rotation.y = 0.15;
      place(P, LX - 0.6, 0.0, 0.5); P.headPivot.rotation.y = 0.25; P.armL.rotation.set(-0.3, 0, -0.6); P.armR.rotation.set(-0.3, 0, 0.6); setFace(P, { brows: 'worried', eyes: 1.2, mouth: 'o', look: [0.7, 0] });
      mit.position.set(LX + 1.35, lev - 0.04, -1.55); mit.rotation.y = -0.4; mit.scale.setScalar(1.05); mm = 'annoyed'; MC.headPivot.rotation.y = -0.5;
      const u = clamp((tt - sC) / (sD - sC)); pos = V3(LX + lerp(-0.4, 0.1, u), lerp(1.55, 1.45, u), lerp(2.35, 2.1, u)); look = V3(LX + lerp(-0.7, 0.3, smooth(0, 0.55, u)), 0.85, -1.8); fov = 60; focus = smooth(0, 0.55, u) > 0.5 ? DAD.head : tree;
      B2(DAD.head, "IT'S FINE.", T.l6 + 1.9, sD - 0.1, 54, 0.55);
      cc.update(VT, 'unimpressed'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.74, r: 0.12, show: smooth(T.l6 + 2.4, T.l6 + 2.7, tt), ring: '#3a6ab8' };
      roomCx = LX; roomW = 6.0; roomD = 5.2; roomTop = 3.0; }
    else if (loc === 'D') { // ---- 6 PM outside: you open the front door... AVALANCHE ----
      out.interior = false; shadowBox(18, 120); const open = smooth(DOOR, DOOR + 0.35, tt); fDoorG.rotation.y = -1.75 * open;
      const front = lerp(4.0, 11.8, easeOut(clamp((tt - DOOR - 0.15) / 1.6))); ava.visible = tt > DOOR + 0.1; if (ava.visible) setAva(front);
      KID.group.visible = true; place(KID, 3.6, 8.2, -2.4); KID.group.scale.setScalar(0.72); KID.armR.rotation.set(-1.7, 0, 0.15); KID.armL.rotation.set(-1.6, 0, -0.2); phoneK.visible = true; phoneK.position.copy(handPos(KID, 'armR', [-0.05, 0.08, 0.02])); phoneK.rotation.set(0, KID.group.rotation.y, 0);
      setFace(KID, tt < DOOR + 0.3 ? { brows: 'neutral', eyes: 1.0, mouth: 'flat' } : { brows: 'up', eyes: 1.6, mouth: 'open', open: 1.8 }); life(KID, tt, 0.3);
      if (tt < DOOR + 0.2) { P.group.visible = false; mit.visible = false; }
      else { const fz = Math.max(4.6, front - 1.6); place(P, 0.1, fz, 0.1, avaH(0.1, fz, front) - 0.35); sit(P, avaH(0.1, fz, front) + 0.35); P.group.position.y = avaH(0.1, fz, front) - 0.3; P.armL.rotation.set(-2.6, 0, -0.6); P.armR.rotation.set(-2.6, 0, 0.6); setFace(P, { brows: 'up', eyes: 1.5, mouth: 'open', open: 2.0 });
        const mz = Math.max(4.5, front - 1.0); mit.position.set(-0.6, avaH(-0.6, mz, front) - 0.03, mz); mit.rotation.y = 0.2; mit.scale.setScalar(1.15); mm = 'scared'; }
      puffs.count = tt > DOOR + 0.1 ? NP : 0; for (let i = 0; i < puffs.count; i++) { const [a, b, c, d] = PD[i]; const ph = ((tt * 1.3 + d) % 1); const z = lerp(4.3, front, (c + ph * 0.3) % 1); m4.compose(v.set((a - 0.5) * (0.8 + (z - 4) * 0.9), avaH(0, z, front) * 0.8 + Math.sin(Math.PI * ph) * (0.4 + b * 0.6), z), q.identity(), s3.setScalar((0.8 + b * 1.6) * (1 - ph * 0.5))); puffs.setMatrixAt(i, m4); } if (puffs.count) puffs.instanceMatrix.needsUpdate = true;
      const u = clamp((tt - sD) / (sE - sD)); const fol = smooth(DOOR, DOOR + 1.2, tt); pos = V3(lerp(5.2, 6.8, u), lerp(2.6, 3.2, u), lerp(14.5, 16.5, u)); look = V3(lerp(0.4, 0.6, fol), lerp(1.4, 1.1, fol), lerp(4.2, Math.max(4.6, front - 1.4), fol)); fov = 50; focus = tt < DOOR + 0.2 ? fDoorG : P.head;
      if (tt < DOOR + 0.2) youObj.position.set(0, 1.1, 4.1);
      // boom zoom on the kid filming
      const ZA = T.l7b + 1.2; const zz = smooth(ZA, ZA + 0.15, tt) * (1 - smooth(ZA + 0.7, ZA + 0.9, tt)); out.zoom = zz;
      if (zz > 0) { KID.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(-0.95, 0.15, -1.1)), zz); look.lerp(tv, zz); fov = lerp(fov, 30, zz); }
      B2(KID.head, 'POV: YOUR HOUSE IS A SNOW GLOBE', T.l7b + 0.4, sE - 0.1, 34, 0.45);
      roomCx = null; }
    else if (loc === 'E') { // ---- midnight: 136 cm, you dig a tunnel to the fridge ----
      roomL.intensity = 5; roomL.position.set(KX + 1.2, 2.4, 0.8); kNight.visible = true; cloudK = 1; snowing = 0.8; out.exposure = 1.05;
      kL.set(lev); kR.set(lev); kB.set(lev); kT.set(0.03); const dug = smooth(sE, T.l8 + 1.6, tt);
      // the trench: dug from the front of the room to the fridge
      kT.b.scale.z = (4.2) * (1 - 0); const zFront = lerp(-1.0, -1.7, dug); kB.set(lev);
      const open = smooth(T.l8 + 1.3, T.l8 + 1.8, tt); fDoor.rotation.y = -1.6 * open; fridgeL.intensity = 4.5 * open; fridgeL.position.set(KX + 2.2, 1.2, -1.4);
      const pz = lerp(0.5, -0.9, easeInOut(dug)); place(P, KX + 2.2, pz, Math.PI); walk(P, tt, 0.6 * (1 - smooth(T.l8 + 1.4, T.l8 + 1.7, tt))); shovel.visible = true; P.armR.rotation.set(-1.2 + 0.4 * Math.sin(tt * 8), 0, 0.2); P.armL.rotation.set(-1.0 + 0.4 * Math.sin(tt * 8), 0, -0.2); shovel.position.copy(handPos(P, 'armR', [0.05, -0.55, -0.3])); shovel.rotation.set(-0.7 + 0.3 * Math.sin(tt * 8), Math.PI, 0);
      setFace(P, { brows: 'neutral', eyes: 1.0, mouth: 'flat' });
      puffs.count = NP; for (let i = 0; i < NP; i++) { const [a, b, c, d] = PD[i]; const ph = ((tt * 1.5 + d) % 1); const on = dug < 0.98 ? 1 : 0; m4.compose(v.set(KX + 2.2 + (a < 0.5 ? -1 : 1) * (0.2 + ph * 0.5), 0.8 + Math.sin(Math.PI * ph) * 0.9, pz - 0.5 - c * 0.3), q.identity(), s3.setScalar(on * (0.5 + c) * (1 - ph))); puffs.setMatrixAt(i, m4); } puffs.instanceMatrix.needsUpdate = true;
      mit.position.set(KX + 1.45, lev - 0.04, -0.7); mit.rotation.y = 1.2; mit.scale.setScalar(1.1); mm = 'unimpressed'; MC.headPivot.rotation.y = 0.2; MC.headPivot.rotation.x = 0.25;
      const u = clamp((tt - sE) / (sF - sE)); pos = V3(KX + lerp(2.05, 2.1, u), lerp(2.4, 2.35, u), lerp(2.3, 2.2, u)); look = V3(KX + 2.1, 1.0, lerp(-0.4, -1.5, u)); fov = 64; focus = P.head;
      roomCx = KX; roomW = 5.6; roomD = 4.6; }
    else { // ---- F: 7 AM next day, 192 cm: only Mittens is on top ----
      roomL.intensity = 6; roomL.position.set(LX - 0.6, 2.8, 1.4); cloudK = 1; snowing = 1; lvS.set(lev); cloudY = 2.96; cloudSY = 0.3; out.contrast = 1.12; out.sat = 1.25; out.exposure = 0.95;
      place(P, LX - 0.55, 0.15, 0.45, lev - 1.4); P.headPivot.rotation.x = -0.12; setFace(P, { brows: 'worried', eyes: 1.25, mouth: 'flat', look: [0.6, 0.3] });
      DAD.group.visible = true; place(DAD, LX + 0.6, -1.88, 0, lev - 1.62); DAD.armR.rotation.set(-3.0, 0, 0.12); DAD.armL.rotation.set(0.05, 0, -0.1); mug.visible = true; mug.position.copy(handPos(DAD, 'armR', [0, 0.06, 0]));
      mit.position.set(LX + 0.2, lev - 0.03, -0.2); mit.rotation.y = 0.4; mit.scale.setScalar(1.3); mm = tt < T.ST ? 'smug' : tt < STE ? 'stare' : 'smug'; MC.headPivot.rotation.x = tt < T.ST ? -0.15 : 0;
      const k = easeInOut(clamp((tt - sF) / (TOT - sF))); pos = V3(LX + lerp(1.2, 1.4, k), lerp(2.55, 2.58, k), lerp(1.6, 1.85, k)); look = V3(LX + lerp(-0.75, -0.85, k), lerp(1.95, 2.0, k), lerp(-1.0, -1.2, k)); fov = 64; focus = P.head;
      cc.update(VT, mm === 'stare' ? 'unimpressed' : 'smug'); out.inset = { scene: cc.scene, camera: cc.camera, x: 0.78, y: 0.74, r: 0.12, show: smooth(T.l10 + 0.4, T.l10 + 0.7, tt), ring: '#ffd23f' };
      roomCx = LX; roomW = 6.0; roomD = 5.2; roomTop = 3.0; }

    // the indoor cloud + snowfall
    if (roomCx !== null && cloudK > 0) { cloud.visible = true; cloud.position.set(roomCx, cloudY ?? roomTop - 0.25, 0); cloud.scale.set(roomW / 5.6, 1, roomD / 4.6);
      CL.forEach(([s, x, z, ph, r]) => { s.scale.setScalar(Math.max(0.001, cloudK * (1 + 0.05 * Math.sin(tt * 1.2 + ph)))); s.scale.y *= cloudSY; s.position.y = 0.04 * Math.sin(tt * 0.8 + ph); s.getWorldPosition(tv); if (tv.distanceTo(pos) < r * 1.6 + 0.45) s.scale.setScalar(0.0001); }); }
    if (snowing > 0 && roomCx !== null) { const n = Math.round(NF * snowing); flakes.count = n; const top = roomTop - 0.35;
      for (let i = 0; i < n; i++) { const [a, b, c, d] = FD[i]; const span = Math.max(0.3, top - lev); const y = top - ((tt * (0.45 + d * 0.3) + b * span) % span); v.set(roomCx + (a - 0.5) * roomW + 0.08 * Math.sin(tt * 1.5 + i), y, (c - 0.5) * roomD + 0.08 * Math.cos(tt * 1.3 + i)); const near = v.distanceTo(pos) < 0.5 ? 0.0001 : 1; m4.compose(v, q.identity(), s3.setScalar(near * (0.7 + d * 0.8))); flakes.setMatrixAt(i, m4); } flakes.instanceMatrix.needsUpdate = true; }
    life(P, tt, 0.35);
    setCatFace(mit, mm, 0.6); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    // camera + Mittens' stare (F only)
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look); const zs = loc === 'F' && tt > T.ST - 0.05 && tt < STE + 0.1 ? smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(STE - 0.1, STE + 0.1, tt)) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); mit.getWorldPosition(tv); tv.y += 0.6; const u = smooth(T.ST, STE, tt), dd = lerp(2.5, 2.0, u); const dir = V3(0.39, 0.18, 0.92).normalize(); cam.position.lerp(tv.clone().add(dir.multiplyScalar(dd)), zs); cam.lookAt(look.clone().lerp(tv, zs)); cam.fov = lerp(fov, 34, zs); out.shake = 0;
      mit.rotation.y = lerp(0.35, 0.45, zs); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    sun.target.position.set(look.x, 0, look.z); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).add(v.set(0.5, D.el + 0.25, 0.75).normalize().multiplyScalar(60));
    (zs > 0.5 ? mit : P.head).getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(cam.position).sub(tv).normalize().multiplyScalar(1.4)).add(v.set(0, 0.3, 0)); faceL.intensity = zs > 0.5 ? 0.5 : ext ? 2.0 : night ? 1.8 : 1.2;
    out.scene = S; out.camera = cam; if (out.zoom === undefined) out.zoom = zs; else out.zoom = Math.max(out.zoom, zs); out.focus = zs > 0.5 ? mit : focus; out.loc = loc; out.lev = lev; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function clockText(m) { m = Math.floor(m) % 1440; let h = Math.floor(m / 60), mi = m % 60; const ap = h < 12 ? 'AM' : 'PM'; h = h % 12; if (h === 0) h = 12; return [h + ':' + String(mi).padStart(2, '0'), ap]; }
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF IT SNOWED', size: 100 }, { text: 'INSIDE YOUR HOUSE?', size: 104, accent: true }, { text: 'FOR ONE DAY', size: 70 }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.65, y: 0.06 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 420, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) { if (!s.hold) for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1460), txt, tt - a0, { dur: b - a0, size }); } return; }
    const titleOn = t < 2.9; const y0 = titleOn ? 470 : 40; const m = clock(tt); const [ct, ap] = clockText(m); const bump = Math.abs(clock(tt) - clock(Math.max(RW, tt - 0.12))) > 3 ? 1 : 0;
    ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
    ctx.save(); ctx.translate(540, y0 + 125); const fsz = 150; ctx.scale(1 + 0.08 * bump, 1 + 0.08 * bump); ctx.font = `900 56px ${FONT}`; strokeT(ctx, tt < VAN ? 'NORMAL DAY' : m >= 1440 ? 'SNOW DAY \u2022 DAY 2' : 'SNOW DAY', 0, -fsz * 0.72, '#ffffff', 12);
    ctx.font = `900 ${fsz}px ${FONT}`; const wct = ctx.measureText(ct).width; ctx.font = `900 70px ${FONT}`; const wap = ctx.measureText(' ' + ap).width; const x0 = -(wct + wap) / 2;
    ctx.textAlign = 'left'; ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, ct, x0, 28, '#ffd23f', 18); ctx.font = `900 70px ${FONT}`; strokeT(ctx, ' ' + ap, x0 + wct, 28, '#ffd23f', 12); ctx.restore();
    const cm = Math.round(depth(m) * 100); const lab = tt < T.l2 && !s.hold ? 'US RECORD: 193 cm IN ONE DAY' : `\u2744 SNOW INSIDE: ${cm} cm`;
    ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.font = `900 50px ${FONT}`; const w = ctx.measureText(lab).width + 52; ctx.fillStyle = 'rgba(40,110,200,0.94)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 196, w, 74, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 235);
    ctx.restore();
    if (s.hold) return;
    for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1460), txt, tt - a0, { dur: b - a0, size }); } }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
