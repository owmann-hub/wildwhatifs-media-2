import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeCat, makeCatCam, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, softTex, makeSkyDome, RoundedBoxGeometry } from './lib.js';

// Dec 15 episode: "What if you never cut your nails again?"  TYPE TIME-LAPSE (one place: your front steps; the years jump, seasons change).
// Own counter: MONTH n / YEAR n (big, top centre) + one nail's length. Real rate: 3.47 mm a month (Yaemsiri et al. 2010).
// ★★ opening: frame 0 = the END STATE (year 60+): you, old and grey, on your front steps; ten 2.5 m nails curl across the sidewalk into
// the road, the bus waits, Mittens sits on a curl, a pigeon on another; title on screen + spoken; ◀◀ REWIND to day 1 (young you, spring).
// Steps: month 3 (1 cm, the phone ignores nails) -> nose typing -> year 1 winter, gloves with holes -> year 3 the curl -> year 5 Mittens'
// toys (twist) -> whisper 'you can't scratch your nose' (boom zoom) -> year 10 the neighbour feeds you -> year 32 world record (+1000 AURA)
// -> year 60 the bus waits -> 'All that, to save five minutes.'
// Cast (new mix): THE NEIGHBOUR (new: feeds you a sandwich, 'SAY AAH.') + THE TEEN FILMER ('+1000 AURA' = trend nod) + THE PIGEON.
// Place (new): your front steps (stoop) on a town street with a nail salon across the road ('WE MISS YOU' banner later).
const FONT = '"Inter Display", Inter, sans-serif';
const T = { c1: 2.7, c2: 5.75, PHONE: 7.2, c3: 9.0, NOSE: 9.75, c4: 10.5, c5: 13.45, c6: 16.15, SWIPE: 17.4, c7: 19.8, ZIN: 20.0, ZOUT: 22.7,
  c8: 23.1, FEED: 24.4, c9: 26.4, REC: 27.1, c10: 29.2, BUS: 30.6, c11: 32.6, c12: 34.5 };
const TOT = 37.0; export { TOT };
const HOLD = 1.4, RW = 2.6;
const RATE = 0.00347; // m per month
// months without cutting, against story time
const MK = [[0, 0], [T.c1 + 0.2, 0], [T.c2, 3], [T.c4, 3], [T.c4 + 0.7, 12], [T.c5, 12], [T.c5 + 0.7, 36], [T.c6, 36], [T.c6 + 0.7, 60], [T.c8, 66],
  [T.c8 + 0.7, 120], [T.c9, 126], [T.c9 + 0.7, 384], [T.c10, 396], [T.c10 + 0.7, 720], [TOT, 790]];
const monthsAt = (t) => { for (let i = 1; i < MK.length; i++) if (t < MK[i][0]) { const [a, A] = MK[i - 1], [b, B] = MK[i]; return A + (B - A) * clamp((t - a) / (b - a)); } return MK[MK.length - 1][1]; };
const SEASON = [[0, 'spring'], [T.c4, 'winter'], [T.c5, 'summer'], [T.c6, 'autumn'], [T.c8, 'spring'], [T.c9, 'summer'], [T.c10, 'autumn']];
const seasonAt = (t) => { let s = 'spring'; for (const [a, n] of SEASON) if (t >= a) s = n; return s; };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), q = new THREE.Quaternion();
  const matCache = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  let S = null; const mesh = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (parent || S).add(o); return o; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  await document.fonts.ready;

  // ---------------- scene + light: golden afternoon ----------------
  S = new THREE.Scene();
  const sky = makeSkyDome(THREE, 0x3f86e6, 0xffdcae, [-0.5, 0.35, 0.8]); sky.scale.setScalar(2500); S.add(sky);
  S.fog = new THREE.Fog(0xffe0b8, 40, 260);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.03, 3000);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x8a7a6a, 0.95); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd2a0, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01; S.add(sun); S.add(sun.target);
  const faceL = new THREE.PointLight(0xffe2c4, 1.4, 4, 1.4); S.add(faceL);

  // ---------------- ground: building wall at z=0, stoop, sidewalk z 0..2.6 (y 0), curb, road z 2.6..9 (y -0.12), far sidewalk ----------------
  const ground = mesh(new THREE.PlaneGeometry(2000, 2000), M(0x6a6a70, 0.95), 0, -0.12, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; ground.name = 'ground';
  const swT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7d7a78'; c.fillRect(0, 0, w, h); c.strokeStyle = '#66625f'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } const r = rng(3); for (let i = 0; i < 500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; c.fillRect(r() * w, r() * h, 3, 3); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(60, 1);
  const sw = mesh(BX(240, 0.12, 2.6), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.9 }), 0, -0.06, 1.3); sw.castShadow = false;
  mesh(BX(240, 0.14, 0.14), M(0xcac3b8, 0.8), 0, -0.05, 2.6).castShadow = false;
  const roadT = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#4e5058'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4ecd0'; for (let x = 0; x < w; x += 64) c.fillRect(x, h / 2 - 3, 36, 6); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(40, 1);
  const road = mesh(new THREE.PlaneGeometry(240, 6.4), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 }), 0, -0.115, 5.8); road.rotation.x = -Math.PI / 2; road.castShadow = false;
  const sw2 = mesh(BX(240, 0.12, 3), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.9 }), 0, -0.06, 10.5); sw2.castShadow = false;
  // ground height under the nails (stoop steps, sidewalk, road)
  const STW = 1.35;
  const gh = (x, z) => { if (z < 0.02) return 0.54; if (Math.abs(x) < STW) { if (z < 0.65) return 0.54; if (z < 1.0) return 0.36; if (z < 1.35) return 0.18; } return z < 2.6 ? 0.0 : -0.115; };

  // ---------------- buildings: your house (stoop, green door) + neighbours, all on z<0; across the street at z>12 ----------------
  const facade = (wall, acc, seed, door, shop) => canvasTex(512, 512, (c, w, h) => { const r = rng(seed); c.fillStyle = wall; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 0; y < h; y += 22) c.fillRect(0, y, w, 2);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(0, 168, w, 10); c.fillRect(0, 338, w, 10);
    for (const y of [30, 200]) for (const x of [50, 200, 350]) { c.fillStyle = '#ffffff'; c.fillRect(x - 8, y - 8, 106, 128); c.fillStyle = r() < 0.4 ? '#ffd68a' : '#86bfe8'; c.fillRect(x, y, 90, 112); c.fillStyle = '#fff'; c.fillRect(x + 42, y, 6, 112); c.fillStyle = acc; c.fillRect(x - 30, y - 8, 20, 128); c.fillRect(x + 100, y - 8, 20, 128);
      if (r() < 0.6) { c.fillStyle = '#3a3a3a'; c.fillRect(x - 12, y + 118, 114, 6); c.fillStyle = '#d0503a'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 4 + k * 22, y + 112, 9, 0, 7); c.fill(); } } }
    if (door) { c.fillStyle = '#ffffff'; c.fillRect(196, 376, 120, 136); c.fillStyle = door; c.fillRect(206, 386, 100, 126); c.fillStyle = '#ffd25a'; c.beginPath(); c.arc(290, 452, 6, 0, 7); c.fill(); c.fillStyle = '#bfe0f0'; c.fillRect(214, 394, 84, 24); }
    if (shop) { c.fillStyle = shop[0]; c.fillRect(20, 370, 472, 142); c.fillStyle = '#ffffff'; c.fillRect(40, 410, 200, 102); c.fillRect(272, 410, 200, 102); c.fillStyle = '#9fd0f0'; c.fillRect(48, 418, 184, 94); c.fillRect(280, 418, 184, 94); }
  });
  const houses = [];
  const mkHouse = (x, z, w, h, wall, acc, roofC, seed, door, shop, rotY) => { const g = new THREE.Group(); const side = M(new THREE.Color(wall).getHex(), 0.85);
    mesh(BX(w, h, 8), [side, side, side, side, new THREE.MeshStandardMaterial({ map: facade(wall, acc, seed, door, shop), roughness: 0.85 }), side], 0, h / 2, -4, g);
    mesh(BX(w + 0.3, 0.35, 0.5), M(0xfff6ea, 0.7), 0, h + 0.1, 0.05, g); const rg = new THREE.CylinderGeometry(4.6, 4.6, w + 0.2, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const rf = mesh(rg, M(roofC, 0.7), 0, h + 1.2, -4, g); rf.scale.set(1, 0.5, 1);
    g.position.set(x, -0.12, z); g.rotation.y = rotY; S.add(g); houses.push(g); return g; };
  mkHouse(0, 0, 6.2, 7.2, '#f3d9b0', '#2f7a5a', 0xb5503a, 11, '#2f7a5a', null, 0);
  mkHouse(-6.6, 0, 6.8, 8.2, '#e8b4a8', '#3a5a9a', 0x8a3a3a, 12, null, null, 0);
  mkHouse(6.4, 0, 6.4, 6.6, '#c8dcea', '#a85a3a', 0x6a4a3a, 13, null, null, 0);
  mkHouse(-13.2, 0, 6.2, 7.6, '#fff0c8', '#7a4ab0', 0xb5503a, 14, null, null, 0);
  mkHouse(12.8, 0, 6.2, 8.0, '#d8e8b8', '#c0703a', 0x8a3a3a, 15, null, null, 0);
  for (let i = 0; i < 7; i++) { const x = -18 + i * 6.3; const cols = [['#f6d0a0', '#2f7a8a', 0x8a3a3a], ['#bfe0e8', '#3a6aa8', 0x3a4a6a], ['#f2b8b0', '#5a8a4a', 0xb5473a], ['#fff0c8', '#8a4ab0', 0x4a6a8a]][i % 4];
    mkHouse(x, 12.0, 6.0, 6.5 + (i % 3) * 0.8, cols[0], cols[1], cols[2], 30 + i, null, i === 3 ? ['#ff8fc0'] : null, Math.PI); }
  // nail salon sign across the street (x ~ 0.9) + 'WE MISS YOU' banner (year 10+)
  const salonSign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.9), new THREE.MeshBasicMaterial({ map: canvasTex(512, 100, (c, w, h) => { c.fillStyle = '#ff5fa2'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NAIL SALON  €15', w / 2, h / 2 + 3); }) }));
  salonSign.position.set(0.9, 2.55, 11.93); salonSign.rotation.y = Math.PI; S.add(salonSign);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.75), new THREE.MeshBasicMaterial({ map: canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#fff4a8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff3f86'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#e0246e'; c.font = '900 58px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WE MISS YOU ♥', w / 2, h / 2 + 3); }) }));
  banner.position.set(0.9, 3.7, 11.9); banner.rotation.y = Math.PI; S.add(banner);
  // the stoop: landing + 3 steps, railings
  const stoneM = M(0x9a6050, 0.85);
  mesh(BX(2 * STW, 0.54, 0.65), stoneM, 0, 0.27, 0.325); mesh(BX(2 * STW, 0.36, 0.35), stoneM, 0, 0.18, 0.825); mesh(BX(2 * STW, 0.18, 0.35), stoneM, 0, 0.09, 1.175);
  for (const sx of [-1, 1]) { const rm = M(0x2a2a30, 0.4, 0.6); mesh(CY(0.025, 0.025, 1.0, 8), rm, sx * (STW - 0.06), 1.0, 0.1); mesh(CY(0.025, 0.025, 0.9, 8), rm, sx * (STW - 0.06), 0.65, 1.3);
    const rl = mesh(CY(0.02, 0.02, 1.45, 8), rm, sx * (STW - 0.06), 1.15, 0.7); rl.rotation.x = 0.88; }
  // trees (seasonal leaves) + lamps on the sidewalk
  const leafM = new THREE.MeshStandardMaterial({ color: 0x5aaa48, roughness: 0.8 }), leafM2 = new THREE.MeshStandardMaterial({ color: 0x4a9a3e, roughness: 0.8 });
  const trees = []; for (const x of [-5.2, 5.0, 11.5, -11.2]) { const g = new THREE.Group(); mesh(CY(0.12, 0.18, 2.6, 10), M(0x6a4a30, 0.9), 0, 1.3, 0, g); const crown = new THREE.Group(); g.add(crown);
    mesh(SP(1.1), leafM, 0, 3.1, 0, crown); mesh(SP(0.85), leafM2, 0.6, 3.6, 0.2, crown); mesh(SP(0.8), leafM, -0.55, 3.5, -0.2, crown); g.position.set(x, 0, 2.05); S.add(g); trees.push({ g, crown }); }
  const lamp = new THREE.Group(); { const lm = M(0x2a3a4a, 0.5, 0.5); mesh(CY(0.06, 0.09, 3.8, 10), lm, 0, 1.9, 0, lamp); mesh(BX(0.6, 0.07, 0.08), lm, 0, 3.75, 0.25, lamp).rotation.y = Math.PI / 2; mesh(SP(0.15), EM(0xfff0c0, 0.5), 0, 3.6, 0.5, lamp); } lamp.position.set(2.3, 0, 2.35); S.add(lamp);
  // snow (winter): white caps on the ground, stoop and roofs + falling flakes
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf6f8ff, roughness: 0.9 });
  const snowG = new THREE.Group(); S.add(snowG);
  mesh(BX(240, 0.03, 2.6), snowM, 0, 0.015, 1.3, snowG); mesh(BX(240, 0.03, 3), snowM, 0, 0.015, 10.5, snowG); mesh(BX(2 * STW, 0.02, 0.65), snowM, 0, 0.55, 0.325, snowG); mesh(BX(2 * STW, 0.02, 0.35), snowM, 0, 0.37, 0.825, snowG); mesh(BX(2 * STW, 0.02, 0.35), snowM, 0, 0.19, 1.175, snowG);
  snowG.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const sTex = softTex(THREE, 64); const NF = 900; const fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
  const flakes = new THREE.Points(fG, new THREE.PointsMaterial({ map: sTex, size: 0.06, color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false })); flakes.frustumCulled = false; S.add(flakes);
  const fR = rng(9); const FD = Array.from({ length: NF }, () => [fR() * 8 - 4, fR() * 4, fR() * 6 - 1, fR() * 6.28]);
  // falling autumn leaves
  const NL = 120; const lG = new THREE.BufferGeometry(); lG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NL * 3), 3));
  const leaves = new THREE.Points(lG, new THREE.PointsMaterial({ map: sTex, size: 0.09, color: 0xe8862a, transparent: true, depthWrite: false })); leaves.frustumCulled = false; S.add(leaves);
  const LD = Array.from({ length: NL }, () => [fR() * 12 - 6, fR() * 4, fR() * 3 + 0.5, fR() * 6.28]);
  // confetti (world record)
  const NC = 260; const cG = new THREE.BufferGeometry(); cG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NC * 3), 3)); const ccol = new Float32Array(NC * 3); const CP = [[1, 0.3, 0.4], [1, 0.85, 0.2], [0.3, 0.7, 1], [0.4, 0.9, 0.4], [1, 1, 1]];
  for (let i = 0; i < NC; i++) ccol.set(CP[i % 5], i * 3); cG.setAttribute('color', new THREE.BufferAttribute(ccol, 3));
  const confetti = new THREE.Points(cG, new THREE.PointsMaterial({ map: sTex, size: 0.07, vertexColors: true, transparent: true, depthWrite: false })); confetti.frustumCulled = false; S.add(confetti);
  const CD = Array.from({ length: NC }, () => [fR() * 6.28, 0.5 + fR() * 1.6, 1.5 + fR() * 2.5, fR()]);

  // ---------------- the bus (year 60) ----------------
  const bus = new THREE.Group(); { const bm = M(0xf2b21f, 0.45, 0.1); mesh(RB(11.5, 2.6, 2.5, 0.35), bm, 0, 1.75, 0, bus); mesh(BX(11.2, 0.8, 2.52), M(0x4a6a88, 0.15, 0.4), 0, 2.35, 0, bus);
    mesh(BX(0.06, 1.0, 2.1), M(0x4a6a88, 0.15, 0.4), 5.77, 2.25, 0, bus); for (const x of [-3.8, 3.6]) for (const z of [-1.15, 1.15]) { const w = mesh(CY(0.5, 0.5, 0.35, 18), M(0x1a1a1a, 0.6), x, 0.5, z, bus); w.rotation.x = Math.PI / 2; }
    mesh(BX(0.06, 0.25, 0.5), EM(0xfff2c4, 1), 5.78, 0.95, 0.8, bus); mesh(BX(0.06, 0.25, 0.5), EM(0xfff2c4, 1), 5.78, 0.95, -0.8, bus);
    const sgn = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.35), new THREE.MeshBasicMaterial({ map: canvasTex(256, 50, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb02e'; c.font = '900 36px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12  CENTRO', w / 2, h / 2 + 2); }) })); sgn.position.set(5.8, 2.85, 0); sgn.rotation.y = Math.PI / 2; bus.add(sgn); }
  bus.position.set(-40, -0.12, 4.2); S.add(bus);
  // pigeon
  const pig = new THREE.Group(); { const pm = M(0x8a90a0, 0.7); mesh(SP(0.09), pm, 0, 0.1, 0, pig).scale.set(1, 0.85, 1.4); mesh(SP(0.055), M(0x6a7088, 0.6), 0, 0.2, 0.09, pig); mesh(CY(0.0, 0.015, 0.04, 8), M(0xe0a040, 0.6), 0, 0.2, 0.15, pig).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) { mesh(SP(0.012), M(0xff8a2a, 0.3), sx * 0.03, 0.21, 0.135, pig); mesh(CY(0.006, 0.006, 0.07, 6), M(0xe06a6a, 0.6), sx * 0.03, 0.02, 0, pig); } mesh(BX(0.1, 0.02, 0.12), M(0x5a6070, 0.7), 0, 0.1, -0.15, pig).rotation.x = 0.4; }
  S.add(pig);

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0x2f9ad8, pants: 0x34405e, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const NB = makePerson(THREE, { shirt: 0xe8a33a, pants: 0x4a3a2a, hair: 0x1a1a1a, skin: 0x8d5a3c, seed: 61, hairStyle: 'short', headScale: 1.15 }); S.add(NB.group);
  const TN = makePerson(THREE, { shirt: 0x9a5ad8, pants: 0x2a2a3a, hair: 0xe0b040, skin: 0xf0c8a8, seed: 73, hairStyle: 'long', headScale: 1.18 }); S.add(TN.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  const mc = makeCatCam(THREE, 0xf0a040, 0xffe0c8);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 24), M(0xd8343a, 0.8)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.47; P.group.add(scarf);
  const hairY = new THREE.Color(0x5a3a20), hairO = new THREE.Color(0xdedad4);
  // custom hands with five fingers (so the nails read as nails); fingers point along the arm (-y), nails on the back of the hand (+z)
  const skinM = P.mats.skin, gloveM = new THREE.MeshStandardMaterial({ color: 0xd8343a, roughness: 0.9 });
  const plateM = new THREE.MeshStandardMaterial({ color: 0xf6c6bc, roughness: 0.25 });
  const nailM = new THREE.MeshPhysicalMaterial({ color: 0xf1e3c4, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const hands = [];
  for (const [arm, sx] of [[P.armL, -1], [P.armR, 1]]) {
    arm.userData.end.visible = false;
    const hg = new THREE.Group(); hg.position.set(0, -0.6, 0); arm.add(hg);
    const parts = []; const palm = mesh(RB(0.085, 0.085, 0.032, 0.014), skinM, 0, -0.04, 0, hg); parts.push(palm);
    const tips = [];
    // fingers: index..pinky from thumb side; thumb on the inner side (toward the body centre: -sx)
    for (let i = 0; i < 4; i++) { const fx = -sx * (0.03 - i * 0.02), len = [0.07, 0.078, 0.072, 0.058][i]; const f = mesh(new THREE.CapsuleGeometry(0.0105, len - 0.02, 4, 10), skinM, fx, -0.085 - len / 2 + 0.01, 0.002, hg); parts.push(f);
      const pl = mesh(RB(0.017, 0.022, 0.004, 0.002), plateM, fx, -0.085 - len + 0.018, 0.0115, hg); tips.push({ obj: new THREE.Object3D(), plate: pl }); tips[i].obj.position.set(fx, -0.085 - len + 0.008, 0.011); hg.add(tips[i].obj); }
    { const th = new THREE.Group(); th.position.set(-sx * 0.045, -0.035, 0.004); th.rotation.z = -sx * 0.55; hg.add(th); const f = mesh(new THREE.CapsuleGeometry(0.012, 0.04, 4, 10), skinM, 0, -0.03, 0, th); parts.push(f);
      const pl = mesh(RB(0.018, 0.02, 0.004, 0.002), plateM, 0, -0.052, 0.0115, th); const o = new THREE.Object3D(); o.position.set(0, -0.062, 0.011); th.add(o); tips.push({ obj: o, plate: pl }); }
    hands.push({ hg, parts, tips, sx });
  }
  // ---------------- the nails: flat ribbons rebuilt every frame from the fingertips ----------------
  const NS = 72, RING = 8; const nails = [];
  for (let k = 0; k < 10; k++) { const g = new THREE.BufferGeometry(); const pos = new Float32Array((NS + 1) * RING * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const idx = []; for (let i = 0; i < NS; i++) for (let j = 0; j < RING; j++) { const a = i * RING + j, b = i * RING + (j + 1) % RING, c = (i + 1) * RING + j, d = (i + 1) * RING + (j + 1) % RING; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx); const m = new THREE.Mesh(g, nailM); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; S.add(m); nails.push({ g, m, pos }); }
  const pts = Array.from({ length: NS + 1 }, () => new THREE.Vector3()), tang = new THREE.Vector3(), wdir = new THREE.Vector3(), tdir = new THREE.Vector3(), up = V3(0, 1, 0);
  const d0 = new THREE.Vector3(), n0 = new THREE.Vector3(), hz = new THREE.Vector3(), c0 = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
  function buildNail(nl, tipObj, L, k, fan) {
    tipObj.getWorldPosition(c0); tipObj.getWorldQuaternion(q); d0.set(0, -1, 0).applyQuaternion(q); n0.set(0, 0, 1).applyQuaternion(q);
    const Lm = Math.max(L, 0.0008); hz.set(d0.x, 0, d0.z); if (hz.lengthSq() < 1e-4) hz.set(0, 0, 1); hz.normalize(); hz.applyAxisAngle(up, fan);
    const rMax = 0.075 + 0.02 * (k % 3), om = (Math.PI * 2) / (0.42 + 0.08 * (k % 4)), ph = k * 1.7;
    for (let i = 0; i <= NS; i++) { const s = Lm * i / NS;
      // axis: straight out of the finger at first, then sagging under its weight and running along the ground, fanned out
      const sag = 1.6 * s * s; const hor = Math.min(s, 0.12) * 0 + s * 0.8;
      const wS = smooth(0.0, 0.25, s); // blend from finger direction to the fanned horizontal heading
      const ax = c0.x + (d0.x * (1 - wS) + hz.x * wS) * hor, az = c0.z + (d0.z * (1 - wS) + hz.z * wS) * hor;
      let ay = c0.y + d0.y * s * (1 - wS) - sag + (n0.y * 0.15 * s) * (1 - wS);
      const g0 = gh(ax, az) + 0.004; let p = pts[i].set(ax, Math.max(ay, g0), az);
      // corkscrew curl around the axis, growing with length
      const r = rMax * smooth(0.06, 0.6, s) + 0.014 * smooth(0.05, 0.13, s);
      if (r > 1e-5) { tang.set(hz.x, 0, hz.z); n1.crossVectors(tang, up).normalize(); n2.copy(up); const a = s * om + ph; p.addScaledVector(n1, Math.cos(a) * r).addScaledVector(n2, Math.sin(a) * r * (ay > g0 + 0.05 ? 1 : 0.35)); }
      // gentle downward hook of a short nail (natural curve)
      p.addScaledVector(n0, -0.08 * s * s / Math.max(0.05, Lm) * smooth(0.0, 0.03, Lm) * 0.2);
      const gy = gh(p.x, p.z) + 0.004; if (p.y < gy) p.y = gy; }
    const pos = nl.pos; const Wn = 0.0125 + 0.014 * smooth(0.2, 1.6, L), Th = 0.0018 + 0.002 * smooth(0.2, 1.6, L);
    for (let i = 0; i <= NS; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(NS, i + 1)]; tdir.subVectors(b, a); if (tdir.lengthSq() < 1e-12) tdir.copy(d0); tdir.normalize();
      wdir.crossVectors(tdir, i < 4 ? n0 : up); if (wdir.lengthSq() < 1e-6) wdir.crossVectors(tdir, d0.x > 0.5 ? up : V3(1, 0, 0)); wdir.normalize(); n1.crossVectors(wdir, tdir).normalize();
      const u = i / NS; const taper = u > 0.96 ? Math.max(0.25, (1 - u) / 0.04) : 1; const w = Wn * taper * (L < 0.004 ? 0.9 : 1);
      for (let j = 0; j < RING; j++) { const an = j / RING * Math.PI * 2; const ex = Math.cos(an) * w * 0.5, ey = Math.sin(an) * Th * (1 + 2.5 * Math.max(0, Math.cos(an * 2) * 0)) + Math.sin(an) * 0.0012 * Math.abs(Math.cos(an));
        const o = (i * RING + j) * 3; pos[o] = pts[i].x + wdir.x * ex + n1.x * (ey + Math.abs(ex) * -0.12); pos[o + 1] = pts[i].y + wdir.y * ex + n1.y * (ey + Math.abs(ex) * -0.12); pos[o + 2] = pts[i].z + wdir.z * ex + n1.z * (ey + Math.abs(ex) * -0.12); } }
    nl.g.attributes.position.needsUpdate = true; nl.g.computeVertexNormals(); nl.g.computeBoundingSphere();
  }

  // ---------------- props: phone, sandwich, teen's phone ----------------
  const scrT = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#eef4ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a7af0'; c.fillRect(0, 0, w, 34); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#2a7af0' : '#d8dde8'; c.beginPath(); c.roundRect(i % 2 ? 46 : 10, 50 + i * 36, 72, 24, 10); c.fill(); } c.fillStyle = '#c8ccd8'; c.fillRect(0, 214, w, 42); });
  const phone = new THREE.Group(); mesh(RB(0.075, 0.15, 0.012, 0.012), M(0x1a1a1a, 0.3, 0.3), 0, 0, 0, phone); const scr = mesh(new THREE.PlaneGeometry(0.066, 0.138), new THREE.MeshBasicMaterial({ map: scrT }), 0, 0, 0.0065, phone); hands[0].hg.add(phone); phone.position.set(0, -0.075, -0.026); phone.rotation.set(0, Math.PI, 0); const phone2 = phone.clone(); S.add(phone2);
  const sandwich = new THREE.Group(); mesh(RB(0.14, 0.03, 0.1, 0.012), M(0xe8c080, 0.8), 0, 0, 0, sandwich); mesh(BX(0.145, 0.012, 0.105), M(0x5aaa3a, 0.7), 0, 0.02, 0, sandwich); mesh(BX(0.14, 0.012, 0.1), M(0xd84a3a, 0.7), 0, 0.03, 0, sandwich); mesh(RB(0.14, 0.03, 0.1, 0.012), M(0xe8c080, 0.8), 0, 0.05, 0, sandwich); S.add(sandwich);
  const tphone = new THREE.Group(); mesh(RB(0.075, 0.15, 0.012, 0.012), M(0x6a3ac8, 0.3, 0.2), 0, 0, 0, tphone); S.add(tphone);

  // ---------------- poses ----------------
  function standPose(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.group.position.y = 0; }
  const walkPose = (Q, t, k = 1) => { const s = Math.sin(t * 9) * 0.6 * k; Q.legL.rotation.x = s; Q.legR.rotation.x = -s; Q.armL.rotation.x = -s * 0.8; Q.armR.rotation.x = s * 0.8; };
  const zoomM = (t) => smooth(T.ZIN - 0.05, T.ZIN + 0.1, t) * (1 - smooth(T.ZOUT - 0.15, T.ZOUT + 0.05, t));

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
    const out = { tt, env: 0.4, exposure: 1.02, sat: 1.28, contrast: 1.06, voff: 0, bloom: 0.12, bloomThreshold: 0.97, vignette: 0.24, dof: 0, interior: false };
    BUB.length = 0;
    const Mo = monthsAt(tt); out.months = Mo; const L = RATE * Mo; out.L = L;
    const season = seasonAt(tt); out.season = season;
    // ---- seasons ----
    const winter = season === 'winter'; snowG.visible = winter; flakes.visible = winter; leaves.visible = season === 'autumn';
    const LC = { spring: [0x6cc050, 0x5ab040], summer: [0x3f9a3a, 0x358a32], autumn: [0xe8902a, 0xd8602a], winter: [0xe8eef4, 0xd8e0ea] }[season];
    leafM.color.setHex(LC[0]); leafM2.color.setHex(LC[1]); trees.forEach(tr => tr.crown.scale.setScalar(winter ? 0.75 : 1));
    if (winter) { const a = fG.attributes.position; for (let i = 0; i < NF; i++) { const d = FD[i]; const y = 4 - ((d[1] + tt * 0.6) % 4); a.setXYZ(i, d[0] + Math.sin(tt + d[3]) * 0.2, y - 0.1, d[2]); } a.needsUpdate = true; }
    if (season === 'autumn') { const a = lG.attributes.position; for (let i = 0; i < NL; i++) { const d = LD[i]; const y = 4.5 - ((d[1] + tt * 0.5) % 4.5); a.setXYZ(i, d[0] + Math.sin(tt * 1.3 + d[3]) * 0.4, y, d[2]); } a.needsUpdate = true; }
    banner.visible = tt > T.c8;
    // ---- you: sitting on the landing of your stoop ----
    hands.forEach(hd => hd.hg.rotation.set(0, 0, 0)); standPose(P); P.group.position.set(0, -0.21, 0.42); P.group.rotation.set(0, 0, 0);
    P.legL.rotation.set(-1.05, 0, 0.06); P.legR.rotation.set(-1.05, 0, -0.06);
    const yrs = Mo / 12; const age = smooth(8, 60, yrs); P.mats.hair.color.copy(hairY).lerp(hairO, age);
    scarf.visible = winter; hands.forEach(hd => hd.parts.forEach(p => p.material = winter ? gloveM : skinM)); hands.forEach(hd => hd.tips.forEach(t => t.plate.visible = !winter));
    let f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, -0.3] };
    const rest = (k = 1) => { P.armL.rotation.set(-1.05 * k, 0, 0.16); P.armR.rotation.set(-1.05 * k, 0, -0.16); };
    rest(); phone.position.y = -0.075;
    if (tt < T.c2) { // day 1 -> month 3: you look at your hands, nails growing
      P.armL.rotation.set(-1.32, 0, 0.12); P.armR.rotation.set(-1.32, 0, -0.12); P.headPivot.rotation.x = 0.3; f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, -0.8] }; }
    else if (tt < T.c4) { // phone on the left palm, right index taps; then nose typing
      P.armL.rotation.set(-1.45, 0, 0.25); hands[0].hg.rotation.y = Math.PI; P.armR.rotation.set(-1.4, 0, -0.42);
      const tap = tt < T.c3 ? Math.max(0, Math.sin((tt - T.c2) * 9)) * 0.07 : 0; P.armR.rotation.x -= tap;
      if (tt < T.c3) { P.headPivot.rotation.x = 0.35; f = tt < T.PHONE ? { brows: 'neutral', eyes: 1.1, mouth: 'flat', look: [0, -0.8] } : { brows: 'worried', eyes: 1.35, mouth: 'open', open: 1.1, look: [0, -0.8] }; }
      else { const u = smooth(T.c3, T.NOSE, tt); P.armL.rotation.set(lerp(-1.45, -1.8, u), 0, lerp(0.25, 0.15, u)); P.armR.rotation.set(-0.9, 0, -0.2); P.headPivot.rotation.x = lerp(0.35, 0.3, u); P.group.rotation.x = 0.2 * u;  P.group.position.z = 0.42 - 0.12 * u;
        f = { brows: 'up', eyes: 1.0, mouth: 'flat', look: [0, -0.9] }; } }
    else if (tt < T.c5) { P.armL.rotation.set(-1.3, 0, 0.2); P.armR.rotation.set(-1.3, 0, -0.2); f = { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0, -0.6] }; P.headPivot.rotation.x = 0.25; }
    else if (tt < T.c6) { const u = smooth(T.c5, T.c5 + 0.5, tt); P.armL.rotation.set(-1.4, 0, 0.1); P.armR.rotation.set(-1.4, 0, -0.1); P.headPivot.rotation.x = 0.3; f = { brows: 'up', eyes: 1.5, mouth: 'o', look: [0, -0.7] }; }
    else if (tt < T.c7) { rest(1.05); f = tt < T.SWIPE ? { brows: 'neutral', eyes: 1.15, mouth: 'flat', look: [0, -0.8] } : { brows: 'up', eyes: 1.45, mouth: 'open', open: 1.2, look: [0.2, -0.9] }; P.headPivot.rotation.x = 0.3; }
    else if (tt < T.c8) { // itchy nose: the hand comes up but the nails hit first
      const u = smooth(T.c7, T.c7 + 0.6, tt); P.armR.rotation.set(lerp(-1.05, -1.5, u), 0, lerp(-0.16, -0.05, u)); P.armL.rotation.set(lerp(-1.05, -1.5, u), 0, lerp(0.16, 0.05, u)); 
      P.headPivot.rotation.x = -0.12 * u; P.headPivot.rotation.y = 0.15 * Math.sin(tt * 3) * u; f = { brows: 'worried', eyes: 0.85, mouth: 'grit', look: [0, 0.2] }; }
    else if (tt < T.c9) { rest(0.95); const u = smooth(T.FEED - 0.4, T.FEED, tt); P.headPivot.rotation.x = -0.1 * u; P.headPivot.rotation.y = -0.35 * u; f = u > 0.5 ? { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.5, look: [-0.6, 0] } : { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [-0.5, 0] }; }
    else if (tt < T.c10) { const u = smooth(T.REC - 0.2, T.REC + 0.4, tt); rest(1); P.armL.rotation.x -= 0.5 * u; P.armR.rotation.x -= 0.5 * u; f = { brows: 'up', eyes: 1.4, mouth: 'smile', look: [0.4, 0] }; }
    else { rest(1); f = tt < T.c11 ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [-0.6, 0] } : { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0, 0] }; P.headPivot.rotation.y = tt < T.c11 ? -0.3 : 0; }
    setFace(P, f); life(P, tt, 0.4); P.group.updateMatrixWorld(true);
    // ---- the nails ----
    hands.forEach((hd, hi) => hd.tips.forEach((tp, i) => { const k = hi * 5 + i; const fan = (hi ? -1 : 1) * (0.38 - i * 0.16) + (i === 4 ? (hi ? 0.25 : -0.25) : 0); buildNail(nails[k], tp.obj, L, k, fan); }));
    // ---- phone ----
    phone.visible = tt > T.c2 - 0.1 && tt < T.c3 + 0.25; phone2.visible = tt >= T.c3 + 0.25 && tt < T.c4 - 0.05;
    if (phone2.visible) { const u = smooth(T.c3 + 0.25, T.NOSE, tt); P.head.getWorldPosition(tv); hands[0].hg.getWorldPosition(tv2); phone2.position.copy(tv2).lerp(tv.clone().add(v.set(0.0, -0.03, 0.25)), u); phone2.rotation.set(-0.2, 0, 0); }
    
    // ---- Mittens ----
    let mm = 'neutral', cp = V3(-0.78, 0.54, 0.22), cry = 0.5; MC.headPivot.rotation.set(0, 0, 0); MC.legs.forEach(l => { l.rotation.set(0, 0, 0); });
    if (tt < T.c2) mm = tt < T.c1 + 1.5 ? 'sleepy' : 'unimpressed';
    else if (tt < T.c4) { mm = tt < T.PHONE ? 'neutral' : tt < T.c3 ? 'unimpressed' : 'stare'; MC.headPivot.rotation.set(0.1, -0.5, 0); }
    else if (tt < T.c5) { mm = 'annoyed'; }
    else if (tt < T.c6) { mm = 'shock'; MC.headPivot.rotation.set(0.15, -0.4, 0); }
    else if (tt < T.c7) { // on the steps below, batting the curls
      const u = smooth(T.c6, T.c6 + 0.6, tt); cp = V3(lerp(-0.78, 0.12, u), lerp(0.54, 0.18, u), lerp(0.22, 1.22, u)); cry = lerp(0.5, 2.3, u);
      mm = tt < T.SWIPE ? 'happy' : 'shock'; const sw = tt > T.c6 + 0.6 ? Math.max(0, Math.sin(tt * 11)) : 0; MC.legs[1].rotation.x = -1.3 * sw; MC.legs[1].position.y = 0.07 + 0.1 * sw; MC.headPivot.rotation.set(-0.35, 0, 0); }
    else if (tt < T.c8) { cp = V3(0.12, 0.18, 1.22); cry = Math.PI; mm = 'stare'; cry = 2.3; MC.headPivot.rotation.set(-0.3, 0, 0); }
    else if (tt < T.c9) { cp = V3(-0.78, 0.54, 0.22); cry = 0.5; mm = tt < T.FEED ? 'unimpressed' : 'annoyed'; MC.headPivot.rotation.set(0, -0.6, 0); }
    else if (tt < T.c10) { cp = V3(-0.5, 0.18, 1.2); cry = 0.4; mm = tt < T.REC ? 'neutral' : 'smug'; }
    else { cp = V3(-0.85, 0.03, 2.1); cry = 0.6; mm = tt < T.BUS ? 'neutral' : tt < T.c12 ? 'unimpressed' : 'smug'; }
    if (!(tt >= T.c6 && tt < T.c7)) MC.legs.forEach(l => l.position.y = 0.07);
    mit.position.copy(cp); mit.rotation.set(0, cry, 0); mit.scale.setScalar(1.05);
    out.mood = mm; setCatFace(mit, mm, 0.35); catLife(mit, tt, 1.0); mit.updateMatrixWorld(true);
    // ---- the neighbour feeds you (year 10) ----
    standPose(NB); { const on = tt > T.c8 && tt < T.c9; NB.group.visible = on; sandwich.visible = on;
      if (on) { const u = smooth(T.c8, T.c8 + 1.0, tt); NB.group.position.set(lerp(-3.0, -0.75, u), 0, lerp(2.0, 1.55, u)); NB.group.rotation.set(0, lerp(1.57, 2.45, u), 0); if (u < 1) walkPose(NB, tt);
        const fd = smooth(T.FEED - 0.6, T.FEED, tt); NB.armR.rotation.set(-1.2 - 0.6 * fd, 0, 0.2); setFace(NB, { brows: 'neutral', eyes: 1.0, mouth: tt > T.FEED ? 'open' : 'smile', open: 1.0, look: [0, 0.2] }); life(NB, tt + 2, 0.5); NB.group.updateMatrixWorld(true);
        NB.armR.userData.end.getWorldPosition(tv); sandwich.position.copy(tv).add(v.set(0, 0.06, 0)); sandwich.rotation.set(0, 0.6, 0.3); } }
    // ---- the teen filming the record ----
    standPose(TN); { const on = tt > T.c9 && tt < T.c10 + 0.6; TN.group.visible = on; tphone.visible = on;
      if (on) { const u = smooth(T.c9, T.c9 + 0.8, tt); TN.group.position.set(lerp(-3.0, -0.85, u), 0, 2.45); TN.group.rotation.set(0, 2.74, 0); if (u < 1) walkPose(TN, tt);
        TN.armR.rotation.set(-1.75, 0, -0.25); TN.armL.rotation.set(-1.6, 0, 0.35); setFace(TN, { brows: 'up', eyes: 1.4, mouth: tt > T.REC ? 'open' : 'smile', open: 1.3, look: [0, 0] }); life(TN, tt + 4, 0.5); TN.group.updateMatrixWorld(true);
        TN.armR.userData.end.getWorldPosition(tv); tphone.position.copy(tv).add(v.set(0, 0.07, 0)); TN.group.getWorldQuaternion(q); tphone.quaternion.copy(q); } }
    // ---- confetti ----
    { const a = cG.attributes.position; const u = tt - T.REC; const on = u > 0 && u < 2.2; confetti.visible = on;
      if (on) for (let i = 0; i < NC; i++) { const d = CD[i]; const r = d[1] * Math.min(1, u * 3); a.setXYZ(i, Math.cos(d[0]) * r * 1.4, 1.2 + d[2] * Math.min(u, 0.35) * 2 - u * u * 0.9 + 0.1 * Math.sin(u * 8 + i), 1.2 + Math.sin(d[0]) * r * 0.8); } a.needsUpdate = true; }
    // ---- the bus: drives in and waits in front of your nails ----
    { const on = tt > T.c10 - 0.5; bus.visible = on; const bx = tt < T.BUS ? lerp(-30, -7.35, easeInOut(smooth(T.c10 - 0.5, T.BUS, tt) ** 0.6)) : -7.35; bus.position.set(bx, -0.12, 4.25); }
    // ---- pigeon: on the lamp, then on a curl ----
    if (tt > T.c10 + 0.6) { pig.position.set(-0.55, 0.0, 2.25); pig.rotation.set(0, 0.5 + 0.2 * Math.sin(tt * 0.8), 0); }
    else { pig.position.set(2.3, 3.82, 2.1); pig.rotation.set(0, -0.9, 0); }
    pig.children[1].rotation.x = 0.2 * Math.sin(tt * 4);
    // ---- bubbles ----
    const B2 = (o, txt, a, b, size = 40, dy = 0.45) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(P.head, 'HELLO?!', T.PHONE + 0.1, T.c3 - 0.05, 44, 0.42);
    B2(NB.head, 'SAY AAH.', T.FEED - 0.5, T.c9 - 0.1, 42, 0.45);
    B2(TN.head, '+1000 AURA', T.REC, T.c10 - 0.1, 44, 0.45);
    B2(bus, 'HONK!', T.BUS - 0.2, T.c11 - 0.2, 46, 3.3);
    // ---- light ----
    const wide = tt > T.c9 - 0.01; const span = wide ? 9 : 4; const fc = V3(0, 0.5, 1.4);
    sun.position.copy(fc).add(v.set(-0.55, 0.62, 0.75).normalize().multiplyScalar(span * 3)); sun.target.position.copy(fc); sun.target.updateMatrixWorld();
    const sc2 = sun.shadow.camera; sc2.left = -span; sc2.right = span; sc2.top = span; sc2.bottom = -span; sc2.near = 0.1; sc2.far = span * 7; sc2.updateProjectionMatrix();
    sun.color.setHex(winter ? 0xe8eeff : 0xffd2a0); hemi.color.setHex(winter ? 0xe8f0ff : 0xfff0dc);
    // ---- camera ----
    const C = camAt(tt); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zm = zoomM(tt); if (zm > 0) { P.head.getWorldPosition(tv); const fp = tv.clone().add(v.set(0.4, -0.12, 1.55)); cam.position.lerp(fp, zm); cam.lookAt(C.look.clone().lerp(tv.clone().add(v.set(0, -0.2, 0)), zm)); cam.fov = lerp(C.fov, 46, zm); }
    cam.near = 0.03; cam.updateProjectionMatrix();
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.6).add(v.set(0, 0.25, 0)); faceL.intensity = wide ? 0.8 : 1.4;
    out.scene = S; out.camera = cam; out.zoom = zm;
    const inset = (a, b, mood) => { if (tt > a && tt < b) { mc.update(tt, mood); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.8, y: 0.38, r: 0.13, show: smooth(a, a + 0.25, tt) * (1 - smooth(b - 0.25, b, tt)) }; } };
    inset(T.NOSE, T.c4 - 0.1, 'stare'); inset(T.c6 + 0.7, T.c7 - 0.1, tt < T.SWIPE ? 'happy' : 'shock'); if (tt > T.c12 - 0.1) { mc.update(tt, 'smug'); out.inset = { scene: mc.scene, camera: mc.camera, x: 0.2, y: 0.42, r: 0.12, show: smooth(T.c12 - 0.1, T.c12 + 0.15, tt) }; }
    out.focus = zm > 0.5 || (tt >= T.c3 && tt < T.c4) ? P.head : tt < T.c4 ? hands[1].hg : P.group;
    out.shake = 0.02 * pulse(tt, T.c4, 0.3) + 0.02 * pulse(tt, T.c5, 0.3) + 0.03 * pulse(tt, T.REC, 0.4) + 0.03 * pulse(tt, T.BUS, 0.4) + 0.03 * pulse(tt, T.ZIN, 0.4);
    out.flash = 0.12 * pulse(tt, T.REC, 0.25);
    return out;
  }
  // ---------------- camera ----------------
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const MED = { pos: V3(1.1, 1.45, 3.3), look: V3(0.1, 0.85, 0.7), fov: 45 };
  const HANDS = { pos: V3(0.55, 1.35, 2.05), look: V3(0.0, 1.0, 0.9), fov: 40 };
  const PHN = { pos: V3(0.2, 1.42, 1.62), look: V3(-0.2, 1.12, 0.9), fov: 44 };
  const NOSEC = { pos: V3(0.75, 1.5, 2.05), look: V3(-0.15, 1.38, 0.75), fov: 44 };
  const WINT = { pos: V3(1.0, 1.45, 2.9), look: V3(0.05, 1.0, 0.8), fov: 44 };
  const CURL = { pos: V3(0.7, 1.3, 2.2), look: V3(0.0, 1.0, 0.95), fov: 42 };
  const TOYS = { pos: V3(1.4, 1.2, 3.4), look: V3(0.1, 0.6, 1.0), fov: 46 };
  const ITCH = { pos: V3(0.9, 1.55, 2.8), look: V3(0.0, 1.25, 0.6), fov: 44 };
  const FEEDC = { pos: V3(1.8, 1.7, 4.2), look: V3(-0.3, 0.9, 1.0), fov: 46 };
  const REC = { pos: V3(1.6, 2.1, 5.6), look: V3(-0.4, 0.75, 1.5), fov: 52 };
  const BUSC = { pos: V3(0.6, 2.4, 8.5), look: V3(-0.7, 0.8, 2.0), fov: 58 };
  const END = { pos: V3(1.0, 1.6, 3.7), look: V3(-0.15, 0.62, 1.3), fov: 50 };
  function camAt(tt) {
    if (tt < T.c1) return END;
    if (tt < T.c2) return mixC(MED, HANDS, smooth(T.c1 + 0.6, T.c2 - 0.6, tt));
    if (tt < T.c3) return mixC(HANDS, PHN, smooth(T.c2 - 0.3, T.c2 + 0.4, tt));
    if (tt < T.c4) return mixC(PHN, NOSEC, smooth(T.c3, T.c3 + 0.6, tt));
    if (tt < T.c5) return mixC(NOSEC, WINT, smooth(T.c4 - 0.1, T.c4 + 0.5, tt));
    if (tt < T.c6) return mixC(WINT, CURL, smooth(T.c5, T.c5 + 0.6, tt));
    if (tt < T.c7) return mixC(CURL, TOYS, smooth(T.c6, T.c6 + 0.7, tt));
    if (tt < T.c8) return mixC(TOYS, ITCH, smooth(T.c7, T.c7 + 0.5, tt));
    if (tt < T.c9) return mixC(ITCH, FEEDC, smooth(T.c8, T.c8 + 0.8, tt));
    if (tt < T.c10) return mixC(FEEDC, REC, smooth(T.c9, T.c9 + 0.9, tt));
    if (tt < T.c11) return mixC(REC, BUSC, smooth(T.c10, T.c10 + 1.2, tt));
    return mixC(BUSC, END, smooth(T.c11, TOT - 0.3, tt));
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const fmtLen = (m) => m < 0.001 ? '0 mm' : m < 0.01 ? `${(m * 1000).toFixed(1)} mm` : m < 1 ? `${(m * 100).toFixed(m < 0.1 ? 1 : 0)} cm` : `${m.toFixed(2)} m`;
  const fmtTot = (m) => m < 1 ? `${(m * 100).toFixed(0)} cm` : `${m.toFixed(1)} m`;
  const LAB = [[0, () => 'DAY 1: NO MORE CUTTING'], [T.c1, () => '+3.47 mm A MONTH'], [T.PHONE, () => 'TOUCHSCREENS NEED SKIN'], [T.c4, () => 'GLOVES: HOLES'], [T.c5, () => 'LONG NAILS CURL'], [T.c6, () => 'MITTENS: NEW TOYS'],
    [T.c7, () => 'ITCHY NOSE'], [T.c8, (s) => `ALL 10 NAILS: ${fmtTot(s.L * 10)}`], [T.c9, (s) => `ALL 10: ${fmtTot(s.L * 10)} · RECORD 13.07 m`], [T.c10, (s) => `ALL 10: ${fmtTot(s.L * 10)} = 2 BUSES`], [T.c11, () => 'TIME SAVED: 5 MINUTES']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOU NEVER', size: 92 }, { text: 'CUT YOUR NAILS AGAIN?', size: 92, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.6, y: 0.07 });
    if (s.rw > 0) drawTeaser(ctx, 1080, 1920, 'rewind', s.rw);
    const titleOn = t < 2.7;
    if (s.zoom < 0.3 && !(s.rw > 0)) {
      const m = s.months; const big = m < 1 ? `DAY ${Math.max(1, Math.round(m * 30))}` : m < 12 ? `MONTH ${Math.floor(m + 1e-6)}` : `YEAR ${Math.floor(m / 12 + 1e-6)}`;
      const y0 = titleOn ? 330 : 50; let last = -9; for (const [a] of MK) if (tt >= a) last = a; const bump = pulse(tt, last - 0.7, 0.4);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      ctx.save(); ctx.translate(540, y0 + 125); ctx.scale(1 + 0.15 * bump, 1 + 0.15 * bump); ctx.font = `900 150px ${FONT}`; strokeT(ctx, big, 0, 0, '#ffd23f', 18); ctx.restore();
      ctx.font = `900 64px ${FONT}`; strokeT(ctx, `1 NAIL: ${fmtLen(s.L)}`, 540, y0 + 212, '#ffffff', 12);
      let lab = null; for (const [a, l] of LAB) if (tt >= a) lab = l(s);
      if (lab && !titleOn) { ctx.shadowBlur = 0; ctx.font = `900 42px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.fillStyle = 'rgba(200,60,110,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 252, w, 64, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 285); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1300), txt, tt - a, { dur: b - a, size }); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
