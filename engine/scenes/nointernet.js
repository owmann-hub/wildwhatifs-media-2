import { clamp, lerp, smooth, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, makeCatCam, softTex, setFace, life, drawTitleTimed, drawBubble, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 1 episode: "What if the internet disappeared for one day?"  TYPE RULE CHANGE (plan_december): one rule changes for a day,
// the big number is the clock. One place: a café terrace on a cobbled pedestrian street in an old European town.
// 0.5 s the café's FREE WI-FI neon dies, every phone on the street stops. Your 'running late' message to the boss won't send.
// 9 AM the card machine needs the internet -> CASH ONLY (you have no cash). No search engines -> a man shouts his question
// across the street and the baker shouts the answer. Noon: no map apps -> the delivery guy with a giant paper map passes a third time.
// TWIST: the street looks up from its phones. No cat videos -> everyone comes to see Mittens. 8 PM: antenna TV still works,
// the whole street watches one screen. Midnight: it's back, every phone buzzes at once (boom zoom on Mittens, abandoned).
// Payoff: your message finally sends, sixteen hours late. The clock runs on to 8 AM and the shot returns to the opening (loop).
// Cast: THE SALESMAN (paper maps €5) + THE FILMER (films Mittens with no internet: 'I'LL POST IT TOMORROW!').
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 38.6;
// clock (hours since midnight of day 1) vs video time
const CLK = [[0, 8.0], [5.3, 8.05], [8.55, 9.0], [12.5, 10.5], [16.2, 12.0], [19.95, 13.5], [22.35, 15.0], [25.5, 20.0], [29.65, 24.0], [32.6, 24.3], [35.7, 27.0], [38.6, 32.0]];
function clockH(t) { if (t <= 0) return CLK[0][1]; for (let i = 1; i < CLK.length; i++) if (t <= CLK[i][0]) { const [a, la] = CLK[i - 1], [b, lb] = CLK[i]; return lerp(la, lb, (t - a) / (b - a)); } const n = CLK.length; return CLK[n - 1][1] + (t - CLK[n - 1][0]) * (CLK[n - 1][1] - CLK[n - 2][1]) / (CLK[n - 1][0] - CLK[n - 2][0]); }
// light keys by hour: [h, sunI, sunEl(deg), sunColor, zen, hor, hemi, lamps]
const LK = [[8, 2.7, 16, 0xffcf90, 0x4a8ad8, 0xffcf9a, 0.95, 0], [12, 3.0, 55, 0xfff2dd, 0x2f7ae0, 0xbfe0ff, 1.05, 0], [15, 2.8, 38, 0xffe2b8, 0x3a82dc, 0xffe0b8, 1.0, 0], [18.5, 2.3, 9, 0xff9a5a, 0x5a6ab8, 0xff9a6a, 0.85, 0.3],
  [20, 0.2, -3, 0xff8a60, 0x24347e, 0x7a5494, 0.42, 1], [24, 0, -30, 0xff8a60, 0x0c1844, 0x24366e, 0.3, 1], [29, 0, -12, 0xff8a60, 0x162658, 0x4a3e70, 0.34, 1], [31, 1.9, 8, 0xffb070, 0x4a7ac8, 0xffb88a, 0.85, 0.2], [32, 2.7, 16, 0xffcf90, 0x4a8ad8, 0xffcf9a, 0.95, 0]];
export { TOT };

export async function create({ THREE, W, H }) {
  const R = rng(1201);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), col = new THREE.Color(), col2 = new THREE.Color();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.5 });
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c }; return t; }
  const glowT = softTex(THREE, 128);
  const ADD = (c, o = 1) => new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o, fog: false });
  await document.fonts.ready;

  // =====================================================================================================
  // Layout: street along x. Façades' front faces at z = -6. Sidewalk (y 0.15) z -6..-2, cobbled pedestrian street z -2..8.
  // Café 'CAFFÈ ALBA' x -3..2.8, bakery 'PANIFICIO ROSA' x 3..6.5. Your table at (0, -3.6); you sit at z -4.25 facing +z.
  // =====================================================================================================
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 20000);
  const sky = makeSkyDome(THREE, 0x4a8ad8, 0xffcf9a, [-0.6, 0.3, 0.6]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x8a7060, 0.95); S.add(hemi);
  const sunL = new THREE.DirectionalLight(0xffcf90, 2.7); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  { const c = sunL.shadow.camera; c.left = -12; c.right = 12; c.top = 12; c.bottom = -12; c.near = 1; c.far = 200; }
  const faceL = new THREE.PointLight(0xffe0c0, 4, 7, 1.4); S.add(faceL);
  const lampL = [new THREE.PointLight(0xffb060, 0, 9, 1.3), new THREE.PointLight(0xffb060, 0, 9, 1.3)]; lampL[0].position.set(-2.4, 3.2, -5.3); lampL[1].position.set(2.6, 3.2, -5.3); S.add(...lampL);
  const moonL = new THREE.DirectionalLight(0x7a9aff, 0); moonL.position.set(-20, 40, 30); S.add(moonL);
  const tvL = new THREE.PointLight(0x9fd0ff, 0, 5, 1.5); S.add(tvL);
  S.fog = new THREE.Fog(0xffcf9a, 40, 260);
  const SW = 0.15; // sidewalk height
  // ground: cobbles + sidewalk
  const cobT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#8a7a6a'; c.fillRect(0, 0, w, h); const r = rng(9); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 32 + (j % 2) * 16, y = j * 32; const k = 150 + r() * 50; c.fillStyle = `rgb(${k},${k * 0.9},${k * 0.78})`; c.beginPath(); c.roundRect(x + 2, y + 2, 28, 28, 8); c.fill(); c.fillStyle = `rgb(${k},${k * 0.9},${k * 0.78})`; c.beginPath(); c.roundRect(x - 254, y + 2, 28, 28, 8); c.fill(); } });
  cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(80, 40);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 160), new THREE.MeshStandardMaterial({ map: cobT, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.position.z = 0; ground.receiveShadow = true; ground.name = 'street'; S.add(ground);
  const swT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8ccb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8aa94'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(160, 2);
  { const sw = new THREE.Mesh(BX(320, SW, 4.2), [M(0xc8bca8, 0.9), M(0xc8bca8, 0.9), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.85 }), M(0xc8bca8, 0.9), M(0xb8ac98, 0.9), M(0xb8ac98, 0.9)]); sw.position.set(0, SW / 2, -4.0); sw.receiveShadow = true; sw.name = 'sidewalk'; S.add(sw); }
  // ---------------- town houses (varied, warm European) ----------------
  const shopNames = ['LIBRERIA', 'FIORI', 'GELATO', 'OTTICA', 'BICI', 'VINI', 'SARTO', 'FOTO', 'DOLCI', 'CASA'];
  const signTex = (txt, bg, fg = '#fff8e8') => canvasTex(256, 48, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `800 30px ${FS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 2); });
  { const B = Builder(); const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8].map(c => M(c, 0.85)), roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75));
    const glass = M(0x3a4a5a, 0.15, 0.3), frame = M(0xf8f4ec, 0.6), shut = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a, 0x5a8a8a].map(c => M(c, 0.7)), corn = M(0xfff4e0, 0.7), iron = M(0x2a2a30, 0.5, 0.4);
    const houses = [[-40, -33.5], [-33.5, -26], [-26, -19], [-19, -12.5], [-12.5, -7.5], [-7.5, -3.1], [-3.1, 2.9], [2.9, 6.6], [6.6, 11.5], [11.5, 17.5], [17.5, 24], [24, 31], [31, 38]];
    houses.forEach(([x0, x1], hi) => { const w = x1 - x0, cx = (x0 + x1) / 2; const fl = 3 + ((hi * 7) % 3); const fh = 3.1, h = fl * fh + 0.6; const wm = walls[(hi * 5) % walls.length]; const zf = -6 - (hi % 3 === 1 ? 0.25 : 0);
      B.add(BX(w - 0.05, h, 8), wm, cx, h / 2, zf - 4); B.add(BX(w + 0.1, 0.35, 0.5), corn, cx, h - 0.1, zf + 0.1); B.add(BX(w + 0.1, 0.18, 0.25), corn, cx, fh + 0.2, zf + 0.05);
      B.add(BX(w, 1.6, 7), roofs[hi % 3], cx, h + 0.55, zf - 3.6, -0.32, 0, 0);
      const nw = Math.max(1, Math.floor(w / 2.1)); for (let f = 1; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = x0 + (i + 0.5) * w / nw, wy = f * fh + 1.5; B.add(BX(0.85, 1.4, 0.06), glass, wx, wy, zf + 0.02); B.add(BX(1.0, 0.1, 0.14), frame, wx, wy - 0.75, zf + 0.07); const sm = shut[(hi + f) % shut.length]; B.add(BX(0.42, 1.4, 0.05), sm, wx - 0.66, wy, zf + 0.04); B.add(BX(0.42, 1.4, 0.05), sm, wx + 0.66, wy, zf + 0.04);
        if ((hi + f + i) % 3 === 0) { B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.8, zf + 0.3); B.add(BX(1.3, 0.04, 0.04), iron, wx, wy - 0.1, zf + 0.58); for (let k = 0; k < 6; k++) B.add(BX(0.025, 0.7, 0.025), iron, wx - 0.6 + k * 0.24, wy - 0.42, zf + 0.58); B.add(SP(0.16, 8, 6), M(0x4a8a3a, 0.8), wx - 0.45, wy - 0.6, zf + 0.35); B.add(SP(0.08, 8, 6), M(0xe04a6a, 0.7), wx - 0.4, wy - 0.48, zf + 0.42); } }
      if (hi !== 6 && hi !== 7) { B.add(BX(Math.min(2.4, w * 0.45), 1.9, 0.06), glass, cx - w * 0.18, 1.35, zf + 0.02); B.add(BX(1.0, 2.2, 0.06), M(0x6a3a2a, 0.6), cx + w * 0.28, 1.1, zf + 0.02); } });
    B.build(S); houses.forEach(([x0, x1], hi) => { if (hi === 6 || hi === 7) return; const cx = (x0 + x1) / 2, w = x1 - x0; const zf = -6 - (hi % 3 === 1 ? 0.25 : 0); const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6, w * 0.5), 0.46), new THREE.MeshStandardMaterial({ map: signTex(shopNames[hi % shopNames.length], ['#2f5a4a', '#7a2a2a', '#2a3a6a', '#5a3a6a'][hi % 4]), roughness: 0.6 })); s.position.set(cx - w * 0.18, 2.6, zf + 0.05); S.add(s);
      const aw = new THREE.Mesh(BX(Math.min(2.8, w * 0.5), 0.06, 1.1), M([0xd8463a, 0x2f7a5a, 0x2f5aa0, 0xe8a02a][hi % 4], 0.8)); aw.position.set(cx - w * 0.18, 2.35, zf + 0.55); aw.rotation.x = 0.28; aw.castShadow = true; S.add(aw); }); }
  // café shopfront: big window, door, striped awning, name sign; bakery next door
  const stripeT = canvasTex(128, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6efe2' : '#2f7a6a'; c.fillRect(i * 16, 0, 16, h); } });
  { const B = Builder(); const glass = M(0x4a5a68, 0.12, 0.3), wood = M(0x2f5a4a, 0.6), gold = M(0xd8b060, 0.4, 0.5);
    B.add(BX(2.6, 2.0, 0.08), glass, -1.35, 1.25, -5.97); B.add(BX(2.8, 0.14, 0.14), wood, -1.35, 0.2, -5.93); B.add(BX(2.8, 0.14, 0.14), wood, -1.35, 2.3, -5.93); for (const x of [-2.7, 0.0]) B.add(BX(0.14, 2.2, 0.14), wood, x, 1.25, -5.93);
    B.add(BX(1.1, 2.3, 0.08), M(0x2f5a4a, 0.55), 1.05, 1.3, -5.97); B.add(BX(0.8, 1.4, 0.06), glass, 1.05, 1.5, -5.92); B.add(SP(0.04, 8, 6), gold, 1.4, 1.2, -5.9);
    B.add(BX(2.2, 1.9, 0.08), glass, 4.2, 1.25, -5.97); B.add(BX(1.0, 2.3, 0.08), M(0x8a4a2a, 0.55), 5.85, 1.3, -5.97);
    for (let k = 0; k < 5; k++) B.add(SP(0.12, 10, 8), M(0xd89a4a, 0.7), 3.5 + k * 0.32, 0.55, -5.85, 0, 0, 0, [1.4, 0.8, 1]);
    B.build(S); }
  const awn = new THREE.Mesh(BX(5.6, 0.06, 2.0), [M(0x2f7a6a), M(0x2f7a6a), new THREE.MeshStandardMaterial({ map: stripeT, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: stripeT, roughness: 0.8 }), M(0x2f7a6a), M(0x2f7a6a)]);
  awn.position.set(-0.1, 2.95, -5.0); awn.rotation.x = 0.3; awn.castShadow = true; S.add(awn);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshStandardMaterial({ map: signTex('CAFFÈ ALBA', '#2f5a4a', '#ffe8b0'), roughness: 0.5 })); s.position.set(-0.1, 3.45, -5.94); S.add(s);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshStandardMaterial({ map: signTex('PANIFICIO ROSA', '#8a3a3a', '#fff0d8'), roughness: 0.5 })); s2.position.set(4.75, 2.65, -5.94); S.add(s2);
    const a2 = new THREE.Mesh(BX(3.4, 0.06, 1.0), M(0xd8463a, 0.8)); a2.position.set(4.75, 2.4, -5.5); a2.rotation.x = 0.3; a2.castShadow = true; S.add(a2); }
  // the FREE WI-FI neon in the café window (dies at 0.5-1.0 s, comes back at midnight)
  const neonT = canvasTex(512, 200, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 12; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(90, 150, 28 + i * 30, -Math.PI * 0.78, -Math.PI * 0.22); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(90, 150, 12, 0, 7); c.fill();
    c.font = `900 70px ${FONT}`; c.textBaseline = 'middle'; c.lineWidth = 9; c.strokeText('FREE', 190, 62); c.strokeText('WI-FI', 190, 140); });
  const neonM = new THREE.MeshBasicMaterial({ map: neonT, transparent: true, toneMapped: false, color: new THREE.Color(0xff5ac8), depthWrite: false });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.49), neonM); neon.position.set(-0.62, 2.05, -5.9); S.add(neon);
  const neonGlow = new THREE.Sprite(ADD(0xff5ac8, 0.6)); neonGlow.position.set(-0.62, 2.05, -5.8); neonGlow.scale.set(2.4, 1.2, 1); S.add(neonGlow);
  // wall lamps
  const lampG = []; { const B = Builder(); for (const x of [-9, -2.4, 2.6, 9, 16, -16]) { B.add(BX(0.06, 0.06, 0.5), M(0x2a2a30, 0.5, 0.4), x, 3.4, -5.7); B.add(CY(0.12, 0.08, 0.3, 8), EM(0xffd090, 0.4), x, 3.25, -5.45); const s = new THREE.Sprite(ADD(0xffb060, 0)); s.position.set(x, 3.25, -5.4); s.scale.setScalar(1.3); S.add(s); lampG.push(s); } B.build(S); }
  // trees in planters + benches + bikes along the street
  { const B = Builder(); for (const x of [-12, -6.5, 8.5, 14]) { B.add(BX(1.0, 0.6, 1.0), M(0xc8b8a0, 0.8), x, SW + 0.3, -2.6); B.add(CY(0.07, 0.1, 1.6, 8), M(0x6a4a2a, 0.8), x, 1.4, -2.6); B.add(SP(0.8, 12, 10), M(0x5a9a3a, 0.8), x, 2.6, -2.6); B.add(SP(0.55, 12, 10), M(0x6aaa44, 0.8), x + 0.4, 2.9, -2.4); }
    B.add(BX(1.6, 0.08, 0.45), M(0x8a5a3a, 0.7), -9.5, 0.6, -2.5); B.add(BX(1.6, 0.4, 0.06), M(0x8a5a3a, 0.7), -9.5, 0.85, -2.72); B.build(S); }
  // terrace: your table + chairs + other tables
  const tableTop = SW + 0.74; const TZ = -3.6;
  const mkTable = (B, x, z) => { B.add(CY(0.42, 0.42, 0.04, 28), M(0xf4f0e8, 0.4), x, tableTop - 0.02, z); B.add(CY(0.04, 0.04, 0.72, 10), M(0x2a2a30, 0.4, 0.5), x, SW + 0.37, z); B.add(CY(0.22, 0.25, 0.03, 16), M(0x2a2a30, 0.4, 0.5), x, SW + 0.015, z); };
  const mkChair = (B, x, z, ry) => { const cs = Math.cos(ry), sn = Math.sin(ry); B.add(BX(0.42, 0.04, 0.42), M(0x2f7a6a, 0.6), x, SW + 0.47, z, 0, ry); B.add(BX(0.42, 0.45, 0.04), M(0x2f7a6a, 0.6), x - sn * 0.2, SW + 0.72, z - cs * 0.2, 0, ry); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) B.add(CY(0.015, 0.015, 0.47, 6), M(0x2a2a30, 0.4, 0.5), x + a * cs + b * sn, SW + 0.235, z - a * sn + b * cs); };
  { const B = Builder(); mkTable(B, 0, TZ); mkChair(B, 0, -4.25, 0); mkTable(B, -2.0, -3.3); mkChair(B, -2.0, -3.95, 0); mkChair(B, -2.6, -3.0, Math.PI / 2); mkTable(B, 2.2, -4.4); mkChair(B, 2.8, -4.4, -Math.PI / 2);
    B.add(CY(0.045, 0.035, 0.08, 14), M(0xffffff, 0.3), -0.18, tableTop + 0.04, TZ + 0.12); B.add(CY(0.075, 0.075, 0.01, 18), M(0xffffff, 0.3), -0.18, tableTop + 0.005, TZ + 0.12); B.add(CY(0.04, 0.04, 0.005, 12), M(0x4a2a18, 0.4), -0.18, tableTop + 0.081, TZ + 0.12);
    B.add(new THREE.TorusGeometry(0.06, 0.03, 8, 14, Math.PI), M(0xd8963a, 0.6), -0.32, tableTop + 0.03, TZ - 0.05, -Math.PI / 2, 0, 0.4); B.build(S); }
  // easel sign: WE TAKE CARDS -> CASH ONLY
  const boardTex = (l1, l2, col) => canvasTex(256, 300, (c, w, h) => { c.fillStyle = '#1e2a26'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a6a3a'; c.lineWidth = 14; c.strokeRect(0, 0, w, h); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 64px ${FONT}`; c.fillText(l1, w / 2, h * 0.36); c.fillText(l2, w / 2, h * 0.62); });
  const tCards = boardTex('CARDS', 'OK ✓', '#bff0c0'), tCash = boardTex('CASH', 'ONLY', '#ffd23f');
  const boardM = new THREE.MeshStandardMaterial({ map: tCards, roughness: 0.8 });
  const easel = new THREE.Group(); { const b = new THREE.Mesh(BX(0.56, 0.66, 0.03), [M(0x8a6a3a), M(0x8a6a3a), M(0x8a6a3a), M(0x8a6a3a), boardM, M(0x8a6a3a)]); b.position.y = 0.62; b.rotation.x = -0.18; b.castShadow = true; easel.add(b); const l = new THREE.Mesh(BX(0.04, 0.9, 0.04), M(0x8a6a3a)); l.position.set(0, 0.45, -0.2); l.rotation.x = 0.35; easel.add(l); easel.userData.b = b; }
  easel.position.set(-0.95, SW, -2.45); easel.rotation.y = 0.15; S.add(easel);
  // the paper-map stand (THE SALESMAN)
  const mapT = canvasTex(256, 200, (c, w, h) => { c.fillStyle = '#f4ecd0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7ab0d8'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 120); c.bezierCurveTo(80, 90, 150, 170, 256, 130); c.stroke(); c.strokeStyle = '#e8a04a'; c.lineWidth = 5; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(i * 50, 0); c.lineTo(i * 40 + 30, h); c.stroke(); } c.strokeStyle = '#d0c090'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, i * 24); c.lineTo(w, i * 22 + 10); c.stroke(); } c.fillStyle = '#7ac070'; c.fillRect(150, 20, 60, 40); c.fillStyle = '#d84a3a'; c.beginPath(); c.arc(100, 70, 8, 0, 7); c.fill(); });
  const mapM = new THREE.MeshStandardMaterial({ map: mapT, roughness: 0.9, side: THREE.DoubleSide });
  const stand = new THREE.Group(); { const B = Builder(); B.add(BX(0.9, 0.8, 0.5), M(0xb8843a, 0.7), 0, 0.4, 0); B.add(BX(0.05, 1.5, 0.05), M(0x6a4a2a), -0.4, 1.1, -0.2); B.add(BX(0.05, 1.5, 0.05), M(0x6a4a2a), 0.4, 1.1, -0.2); B.build(stand);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.27), mapM); m.position.set(-0.2 + (i % 2) * 0.4, 1.25 + Math.floor(i / 2) * 0.32, -0.17); stand.add(m); } }
  stand.position.set(-1.75, SW, -2.55); stand.rotation.y = 0.35; S.add(stand);
  // the old café TV (rolled out in the evening): screen faces the crowd and the camera
  const tvC = document.createElement('canvas'); tvC.width = 256; tvC.height = 160; const tvX = tvC.getContext('2d'); const tvT = new THREE.CanvasTexture(tvC); tvT.colorSpace = THREE.SRGBColorSpace;
  const tvSet = new THREE.Group(); { const B = Builder(); B.add(RB(0.95, 0.66, 0.45, 0.06), M(0x2a2a2e, 0.4), 0, 1.25, 0); B.add(BX(0.7, 0.5, 0.6), M(0x8a6a4a, 0.7), 0, 0.6, 0); B.add(BX(0.05, 0.4, 0.05), M(0x9a9aa0, 0.3, 0.8), -0.2, 1.75, -0.05, 0, 0, 0.4); B.add(BX(0.05, 0.4, 0.05), M(0x9a9aa0, 0.3, 0.8), 0.2, 1.75, -0.05, 0, 0, -0.4); B.build(tvSet);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.52), new THREE.MeshBasicMaterial({ map: tvT, toneMapped: false })); scr.position.set(0, 1.25, 0.231); tvSet.add(scr); tvSet.userData.scr = scr; }
  tvSet.position.set(1.75, SW, -2.9); tvSet.rotation.y = -0.75; S.add(tvSet);
  const tvGlow = new THREE.Sprite(ADD(0x9fd0ff, 0)); tvGlow.scale.setScalar(1.6); S.add(tvGlow);
  function drawTV(t) { const c = tvX; c.fillStyle = '#2f9a3a'; c.fillRect(0, 0, 256, 160); c.fillStyle = '#3aaa44'; for (let i = 0; i < 8; i += 2) c.fillRect(i * 32, 0, 32, 160); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(10, 10, 236, 140); c.beginPath(); c.moveTo(128, 10); c.lineTo(128, 150); c.stroke(); c.beginPath(); c.arc(128, 80, 22, 0, 7); c.stroke();
    for (let i = 0; i < 10; i++) { const x = 128 + 90 * Math.sin(t * 0.9 + i * 1.7), y = 80 + 50 * Math.sin(t * 1.3 + i * 2.3); c.fillStyle = i % 2 ? '#e8303a' : '#f4f4f4'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(128 + 100 * Math.sin(t * 1.1), 80 + 40 * Math.cos(t * 1.7), 3, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(8, 8, 74, 20); c.fillStyle = '#fff'; c.font = '700 14px sans-serif'; c.fillText('1 - 1', 24, 23); tvT.needsUpdate = true; }

  // ---------------- characters ----------------
  const heroOpts = { shirt: 0x3a7ad8, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' };
  const P = makePerson(THREE, heroOpts); P.group.rotation.order = 'YXZ'; S.add(P.group);
  // phone screens: a chat with your boss
  const mkPhone = (scrTex, w = 0.085, h = 0.165) => { const g = new THREE.Group(); const body = new THREE.Mesh(RB(w, h, 0.012, 0.012), M(0x1a1a1e, 0.3, 0.4)); g.add(body); const sm = new THREE.MeshBasicMaterial({ color: 0x9ab4d8, toneMapped: false, map: scrTex || null }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.9), sm); scr.position.z = 0.007; g.add(scr); g.userData.sm = sm; return g; };
  const chatC = document.createElement('canvas'); chatC.width = 200; chatC.height = 380; const chatX = chatC.getContext('2d'); const chatT = new THREE.CanvasTexture(chatC); chatT.colorSpace = THREE.SRGBColorSpace;
  let chatState = '';
  function drawChat(st) { if (st === chatState) return; chatState = st; const c = chatX; c.fillStyle = '#eef2f6'; c.fillRect(0, 0, 200, 380); c.fillStyle = '#2f7a6a'; c.fillRect(0, 0, 200, 64); c.fillStyle = '#fff'; c.font = '800 26px sans-serif'; c.textBaseline = 'middle'; c.fillText('BOSS', 62, 34); c.beginPath(); c.arc(32, 34, 18, 0, 7); c.fillStyle = '#d8e8f0'; c.fill();
    if (st === 'none') return chatT.needsUpdate = true;
    c.fillStyle = st === 'sent' ? '#c8f0b0' : '#dde8d8'; c.beginPath(); c.roundRect(30, 190, 158, 74, 18); c.fill(); c.fillStyle = '#1a1a1a'; c.font = '700 25px sans-serif'; c.fillText('Running late', 42, 218);
    c.font = '700 20px sans-serif'; if (st === 'sending') { c.fillStyle = '#7a8a9a'; c.fillText('08:00  🕓', 92, 246); } else if (st === 'failed') { c.fillStyle = '#d8303a'; c.fillText('Not sent  !', 74, 246); c.beginPath(); c.arc(14, 228, 11, 0, 7); c.fill(); } else { c.fillStyle = '#2f8ae8'; c.fillText('00:00  ✓✓', 86, 246); }
    if (st === 'sent') { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(12, 290, 150, 56, 16); c.fill(); c.fillStyle = '#1a1a1a'; c.font = '700 24px sans-serif'; c.fillText('???', 26, 318); }
    if (st !== 'sent') { c.fillStyle = st === 'failed' ? '#d8303a' : '#7a8a9a'; c.font = '700 18px sans-serif'; c.fillText(st === 'failed' ? 'No internet connection' : 'Connecting…', 20, 96); }
    chatT.needsUpdate = true; }
  drawChat('none');
  const phone = mkPhone(chatT); phone.userData.sm.color.set(0xffffff); S.add(phone);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  // café owner (apron), baker, the shouting man, the delivery rider, THE SALESMAN, THE FILMER, extras with phones
  const own = makePerson(THREE, { shirt: 0xf4f4f4, pants: 0x2a2a34, hair: 0x2a2a2a, skin: 0xd8a47e, shoe: 0x3a2a1a, seed: 21, hairStyle: 'side' }); S.add(own.group);
  { const ap = new THREE.Mesh(RB(0.42, 0.62, 0.05, 0.03), M(0x2f5a4a, 0.8)); ap.position.set(0, 1.0, 0.15); own.group.add(ap); }
  const term = new THREE.Group(); { const b = new THREE.Mesh(RB(0.09, 0.16, 0.04, 0.012), M(0x2a2a30, 0.4)); term.add(b); const sm = new THREE.MeshBasicMaterial({ color: 0x40d070, toneMapped: false }); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.05), sm); s.position.set(0, 0.04, 0.021); term.add(s); term.userData.sm = sm; } S.add(term);
  const bak = makePerson(THREE, { shirt: 0xffffff, pants: 0x8a3a3a, hair: 0xc8762a, skin: 0xf0c09a, shoe: 0xffffff, seed: 23, hairStyle: 'long' }); S.add(bak.group);
  const sho = makePerson(THREE, { shirt: 0x3a6ad8, pants: 0x4a4a3a, hair: 0x1a1a1a, skin: 0xc89070, shoe: 0x2a2a2a, seed: 25, hairStyle: 'short' }); S.add(sho.group);
  const rid = makePerson(THREE, { shirt: 0x2ab8a8, pants: 0x2a2a34, hair: 0x6a4a2a, skin: 0xe8b890, shoe: 0x1a1a1a, seed: 27, hairStyle: 'short' }); S.add(rid.group);
  const bike = new THREE.Group(); { const B = Builder(); const fr = M(0xe84a3a, 0.4, 0.3), tyre = M(0x1a1a1a, 0.7); for (const x of [-0.52, 0.52]) B.add(new THREE.TorusGeometry(0.33, 0.035, 8, 24), tyre, x, 0.36, 0); B.add(CY(0.025, 0.025, 1.0, 6), fr, 0, 0.6, 0, 0, 0, Math.PI / 2 - 0.2); B.add(CY(0.025, 0.025, 0.6, 6), fr, -0.25, 0.5, 0, 0, 0, 0.6); B.add(CY(0.025, 0.025, 0.6, 6), fr, 0.45, 0.6, 0, 0, 0, -0.3);
    B.add(BX(0.25, 0.06, 0.12), M(0x1a1a1a, 0.6), -0.3, 0.88, 0); B.add(CY(0.02, 0.02, 0.55, 6), M(0x9a9aa0, 0.3, 0.8), 0.5, 1.0, 0, Math.PI / 2, 0, 0); B.add(RB(0.5, 0.45, 0.45, 0.05), M(0x2ab8a8, 0.6), -0.72, 1.05, 0); B.build(bike); } S.add(bike);
  const bigMap = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.62, 8, 4), mapM); S.add(bigMap);
  const sal = makePerson(THREE, { shirt: 0x8a4ad0, pants: 0x2a2a34, hair: 0xd8d0c0, skin: 0xe8b890, shoe: 0x2a2a2a, seed: 31, hairStyle: 'side' }); S.add(sal.group);
  const fil = makePerson(THREE, { shirt: 0x2a2a2a, pants: 0x3a4a6a, hair: 0xc83a1a, skin: 0xf0c8a8, shoe: 0xffffff, seed: 33, hairStyle: 'short' }); S.add(fil.group);
  const filPhone = mkPhone(null); S.add(filPhone);
  const EXO = [[0xd84a6a, 0x2a3a5a, 0x3a2a1a, 0xf0c09a, 'long'], [0x4aa04a, 0x5a4a3a, 0xe8c870, 0xe8b890, 'short'], [0xf0d040, 0x2a2a34, 0x2a1a10, 0x9a6a4a, 'side'], [0x6a8ad8, 0x4a3a3a, 0x8a5a3a, 0xf0c8a8, 'long']];
  const ex = EXO.map((o, i) => { const Q = makePerson(THREE, { shirt: o[0], pants: o[1], hair: o[2], skin: o[3], shoe: 0xeeeeee, seed: 41 + i * 2, hairStyle: o[4] }); S.add(Q.group); const ph = mkPhone(null); S.add(ph); const gl = new THREE.Sprite(ADD(0xbfe0ff, 0)); gl.scale.setScalar(0.5); S.add(gl); return { Q, ph, gl }; });
  const heroGlow = new THREE.Sprite(ADD(0xbfe0ff, 0)); heroGlow.scale.setScalar(0.45); S.add(heroGlow);
  const mcam = makeCatCam(THREE, 0xf0a040, 0xffe2b0);

  // ---------------- helpers ----------------
  const camKey = (K, t) => { let i = 0; while (i + 1 < K.length && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; const u = b === a ? 0 : smooth(0, 1, (t - a[0]) / (b[0] - a[0])); return a.map((x, j) => lerp(x, b[j], u)); };
  const path = (K, t) => { let i = 0; while (i + 1 < K.length && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; const u = b === a ? 0 : clamp((t - a[0]) / (b[0] - a[0])); const x = lerp(a[1], b[1], u), z = lerp(a[2], b[2], u); const moving = b !== a && t < b[0] && (Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2])) > 0.05; return { x, z, moving, dx: b[1] - a[1], dz: b[2] - a[2], face: a[3] }; };
  function walkPose(Q, t, on, sp = 7) { const s = Math.sin(t * sp) * on; Q.legL.rotation.set(0.5 * s, 0, 0); Q.legR.rotation.set(-0.5 * s, 0, 0); Q.armL.rotation.set(-0.4 * s, 0, -0.08); Q.armR.rotation.set(0.4 * s, 0, 0.08); Q.group.position.y += Math.abs(Math.sin(t * sp)) * 0.04 * on; }
  function sitChair(Q, x, z, ry) { Q.group.position.set(x, SW + 0.47 - 0.78, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.15); Q.armR.rotation.set(-0.5, 0, 0.15); }
  const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  function holdPhone(Q, ph, up = 1, glow) { Q.group.updateMatrixWorld(true); Q.armR.rotation.set(-1.25 * up, 0, -0.35 * up); Q.group.updateMatrixWorld(true); Q.armR.userData.end.getWorldPosition(tv); ph.position.copy(tv).add(v.set(0, 0.06, 0)); ph.quaternion.copy(Q.group.quaternion); ph.rotateX(-0.9); ph.rotateY(Math.PI); ph.visible = up > 0.3; if (glow) { glow.position.copy(ph.position); } }
  // scene beats
  const T = { off: 0.5, n1: 2.55, n2: 5.3, n3: 8.55, n4: 12.5, n5: 16.2, n6: 19.95, n7: 22.35, n8: 25.5, n9: 29.65, n10: 32.6, n11: 35.7 };
  const zoomAt = (t) => smooth(30.65, 30.8, t) * (1 - smooth(31.35, 31.55, t)); // the one boom zoom: Mittens, abandoned for the phones
  const moodAt = (t) => t < 0.9 ? 'happy' : t < 5.3 ? 'shock' : t < 8.55 ? 'unimpressed' : t < 12.5 ? 'annoyed' : t < 16.2 ? 'shock' : t < 19.95 ? 'unimpressed' : t < 25.5 ? 'happy' : t < 29.65 ? 'smug' : t < 32.6 ? 'unimpressed' : t < 35.7 ? 'annoyed' : 'sleepy';
  const heroFace = (t) => t < 0.9 ? { brows: 'up', eyes: 1.05, mouth: 'smile', look: [0, -0.3] } : t < 5.3 ? { brows: 'worried', eyes: 1.2, mouth: 'o', look: [0, -0.5] } : t < 8.55 ? { brows: 'worried', eyes: 1.25, mouth: 'flat', look: [0, -0.4] }
    : t < 12.5 ? { brows: 'worried', eyes: 1.35, mouth: 'open', open: 0.9, look: [0.5, 0] } : t < 16.2 ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.6, 0] } : t < 19.95 ? { brows: 'up', eyes: 1.2, mouth: 'flat', look: [-0.6, 0] }
    : t < 25.5 ? { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.3, 0] } : t < 29.65 ? { brows: 'up', eyes: 1.15, mouth: 'smile', look: [0.7, 0] } : t < 32.6 ? { brows: 'up', eyes: 1.4, mouth: 'o', look: [0, -0.4] } : t < 35.7 ? { brows: 'worried', eyes: 1.0, mouth: 'grit', look: [0, 0] } : { brows: 'up', eyes: 1.05, mouth: 'smile', look: [0, -0.3] };
  // camera keys: [t, cam xyz, look xyz, fov]
  const CK = [[0, 0.35, 1.45, -0.6, 0.0, 1.05, -4.2, 46], [2.4, 0.35, 1.45, -0.6, 0.0, 1.05, -4.2, 46], [3.2, 0.1, 1.35, -1.8, 0.0, 1.1, -4.0, 42], [7.8, 0.1, 1.33, -1.75, 0.0, 1.1, -4.0, 42],
    [8.8, 0.0, 1.9, 2.2, 0.0, 1.0, -3.5, 46], [12.0, 0.1, 1.9, 2.0, 0.0, 1.0, -3.5, 46], [12.9, 1.3, 2.2, 7.2, 1.3, 1.4, -4.0, 48], [15.8, 1.3, 2.2, 7.0, 1.3, 1.4, -4.0, 48],
    [16.6, 0.3, 1.7, 5.2, 0.1, 1.05, -3.2, 46], [19.6, 0.3, 1.7, 5.0, 0.1, 1.05, -3.2, 46], [20.6, 0.5, 1.6, 0.2, 0.15, 1.2, -4.2, 48], [25.0, 0.5, 1.6, 0.0, 0.15, 1.2, -4.2, 48],
    [26.0, -1.2, 1.8, 1.8, 0.7, 1.15, -3.6, 48], [29.4, -1.2, 1.8, 1.6, 0.7, 1.15, -3.6, 48], [30.2, -0.6, 1.7, 1.2, 0.4, 1.15, -3.8, 48], [32.3, -0.6, 1.7, 1.1, 0.4, 1.15, -3.8, 48],
    [32.9, 0.1, 1.35, -1.8, 0.0, 1.1, -4.0, 42], [35.3, 0.1, 1.35, -1.85, 0.0, 1.1, -4.0, 42], [37.4, 0.35, 1.45, -0.6, 0.0, 1.05, -4.2, 46], [38.6, 0.35, 1.45, -0.6, 0.0, 1.05, -4.2, 46]];
  // extras' paths: [t, x, z, faceAngle when standing]. Phone walkers -> crowd round Mittens -> TV audience -> phones again -> walking (loop)
  const tbl = (x, z) => faceTo(x, z, 0.2, TZ); const tvf = (x, z) => faceTo(x, z, 1.75, -2.9);
  const EXP = [
    [[0, -2.5, 1.2, Math.PI / 2], [6.0, 2.5, 1.2, Math.PI / 2], [6.01, -6, 3.0], [11.5, 2, 3.0], [11.51, 4, 8], [19.95, 4, 8], [20.5, 3.0, -1.5], [21.0, 0.75, -4.75, tbl(0.75, -4.75)], [25.5, 0.75, -4.75, tbl(0.75, -4.75)], [26.0, 0.7, -4.9, tvf(0.7, -4.9)], [35.6, 0.7, -4.9, tvf(0.7, -4.9)], [38.0, 6, -5.3], [38.6, 6, -5.3]],
    [[0, 3.2, 2.2, -Math.PI / 2], [7.0, -1.5, 2.2], [7.01, 8, 8], [19.95, -4, 8], [20.6, -3.0, -1.5], [21.2, -0.7, -4.85, tbl(-0.7, -4.85)], [25.5, -0.7, -4.85, tbl(-0.7, -4.85)], [26.0, -0.35, -5.2, tvf(-0.35, -5.2)], [35.6, -0.35, -5.2, tvf(-0.35, -5.2)], [38.0, -6, -5.3], [38.6, -6, -5.3]],
    [[0, -6, 3.6], [11.5, 0, 3.6], [11.51, -6, 8], [19.95, -6, 8], [20.6, -2.8, -1.6], [21.3, -1.05, -3.75, tbl(-1.05, -3.75)], [25.5, -1.05, -3.75, tbl(-1.05, -3.75)], [26.0, 1.3, -5.0, tvf(1.3, -5.0)], [35.6, 1.3, -5.0, tvf(1.3, -5.0)], [38.0, 7, -5.4], [38.6, 7, -5.4]],
    [[0, 7, 4.6], [11.5, 2, 4.6], [11.51, 7, 8], [19.95, 6, 8], [20.7, 3.0, -1.6], [21.4, 1.2, -4.65, tbl(1.2, -4.65)], [25.5, 1.2, -4.65, tbl(1.2, -4.65)], [26.0, 2.55, -4.2, tvf(2.55, -4.2)], [35.6, 2.55, -4.2, tvf(2.55, -4.2)], [38.0, 7.5, -4.6], [38.6, 7.5, -4.6]],
  ];
  const DAY = (h) => { let i = 0; while (i + 1 < LK.length && LK[i + 1][0] <= h) i++; const a = LK[i], b = LK[Math.min(i + 1, LK.length - 1)]; const u = b === a ? 0 : clamp((h - a[0]) / (b[0] - a[0])); return { sunI: lerp(a[1], b[1], u), el: lerp(a[2], b[2], u), sc: col.set(a[3]).lerp(col2.set(b[3]), u).getHex(), zen: new THREE.Color(a[4]).lerp(new THREE.Color(b[4]), u), hor: new THREE.Color(a[5]).lerp(new THREE.Color(b[5]), u), hemi: lerp(a[6], b[6], u), lamps: lerp(a[7], b[7], u) }; };

  function update(tt) {
    const h = clockH(tt), L = DAY(h), mood = moodAt(tt);
    const online = tt < T.off ? 1 : tt < T.off + 0.35 ? (Math.sin(tt * 90) > 0.2 ? 0.8 : 0.1) * (1 - (tt - T.off) / 0.35) : tt > 30.2 ? (tt < 30.6 ? (Math.sin(tt * 80) > 0 ? 1 : 0.2) : 1) : 0;
    const out = { tt, h, mood, online, env: 0.4, exposure: 1.0, sat: 1.22, contrast: 1.04, voff: 1.4, bloom: 0.3, bloomThreshold: 0.92, vignette: 0.4 };
    // ---- sky + light ----
    sky.material.uniforms.zen.value.copy(L.zen); sky.material.uniforms.hor.value.copy(L.hor); S.fog.color.copy(L.hor);
    const el = THREE.MathUtils.degToRad(L.el); const hx = lerp(-0.9, 0.9, clamp(((h > 26 ? h - 24 : h) - 6) / 13)); const sd = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), 0.5 * Math.cos(el) + 0.25).normalize();
    sky.material.uniforms.sunDir.value.copy(sd); sunL.intensity = L.sunI; sunL.color.setHex(L.sc); sunL.position.set(0, 0, -3.5).addScaledVector(sd, 60); sunL.target.position.set(0, 0, -3.5);
    hemi.intensity = L.hemi; hemi.color.set(0xdfeaff).lerp(col2.set(0x8aa0ff), L.lamps); hemi.groundColor.set(0x8a7060).lerp(col2.set(0x3a3050), L.lamps);
    lampL.forEach(l => l.intensity = 4 * L.lamps); moonL.intensity = 0.9 * L.lamps; lampG.forEach(s => s.material.opacity = 0.95 * L.lamps);
    // neon: on, flickers out at 0.5 s, back at midnight
    neonM.color.set(0xff5ac8).multiplyScalar(lerp(0.05, 1.8, online)); neonGlow.material.opacity = 0.6 * online * (0.5 + 0.5 * L.lamps + 0.3);
    // ---- the hero: sits at the table facing the street ----
    sitChair(P, 0, -4.25, 0); setFace(P, heroFace(tt)); P.headPivot.rotation.set(0, 0, 0);
    const lookPhone = tt < 8.55 || (tt > 29.9 && tt < 35.9);
    if (tt > 8.8 && tt < 12.3) { P.armL.rotation.set(0.15, 0, -0.35 + 0.1 * Math.sin(tt * 9)); P.armR.rotation.set(0.15, 0, 0.35 - 0.1 * Math.sin(tt * 9)); P.headPivot.rotation.set(0.45, 0, 0); } // patting empty pockets
    if (tt > 12.5 && tt < 16.2) P.headPivot.rotation.y = tt < 14.2 ? -0.5 : 0.7; // looks from the shouting man to the baker
    if (tt > 16.4 && tt < 19.9) P.headPivot.rotation.y = lerp(-0.7, 0.8, smooth(16.8, 19.3, tt));
    if (tt > 19.95 && tt < 25.5) { P.headPivot.rotation.set(-0.15, 0.25 * Math.sin(tt * 0.8), 0); P.armL.rotation.set(-0.9, 0, 0.5); }
    if (tt > 25.8 && tt < 29.9) P.headPivot.rotation.y = 0.9;
    // phone: in hand while offline-checking (0-8.55), raised again at midnight, shown to the camera for the payoff
    const show = Math.max(smooth(2.9, 3.3, tt) * (1 - smooth(7.9, 8.3, tt)), smooth(32.6, 33.1, tt) * (1 - smooth(35.4, 35.9, tt))); const up = tt < 8.4 ? 1 : (tt > 29.9 && tt < 35.9) ? 1 : 0;
    if (up) { P.armR.rotation.set(-1.15 - 0.2 * show, 0, -0.45 + 0.2 * show); P.armL.rotation.set(-0.7, 0, 0.3); if (show < 0.5) P.headPivot.rotation.x = 0.35; else P.headPivot.rotation.x = 0.05; }
    life(P, tt, 0.6); P.group.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv);
    phone.visible = !!up; phone.position.copy(tv).add(v.set(-0.03, 0.08, show > 0.5 ? 0.06 : 0.02)); phone.rotation.order = 'YXZ'; if (show > 0.5) phone.rotation.set(-0.05, 0, 0); else phone.rotation.set(0.7, Math.PI, 0);
    phone.scale.setScalar(show > 0.5 ? 1.25 : 1);
    drawChat(tt < 2.6 ? 'none' : tt < 5.3 ? 'sending' : tt < 30.9 ? 'failed' : 'sent');
    heroGlow.position.copy(phone.position); heroGlow.material.opacity = phone.visible ? 0.35 * L.lamps + 0.6 * pulse(tt, 30.6, 0.8) : 0;
    // ---- Mittens: on the table, next to your coffee ----
    const mx = 0.36, mz = TZ + 0.12; mit.position.set(mx, tableTop + 0.005, mz); mit.scale.setScalar(0.85);
    let mry = -0.15 + 0.1 * Math.sin(tt * 0.5); if (tt > 12.5 && tt < 16.2) mry = tt < 14.2 ? -0.7 : 0.7; if (tt > 16.4 && tt < 19.9) mry = lerp(-1.0, 1.0, smooth(16.8, 19.3, tt)); if (tt > 25.8 && tt < 29.9) mry = 0.9; if (tt > 22.0 && tt < 25.5) mry = 0.25 * Math.sin(tt * 1.5);
    mit.rotation.set(0, mry, 0);
    setCatFace(mit, zoomAt(tt) > 0 ? 'unimpressed' : mood, 0.3); catLife(mit, tt, 1.2); MC.headPivot.rotation.set(tt > 22.4 && tt < 25.5 ? -0.25 : 0.05, 0.2 * Math.sin(tt * 0.7), 0);
    if (tt > 0.6 && tt < 1.4) MC.headPivot.rotation.x = -0.4; // jumps at the neon dying
    // ---- café owner: brings the card machine at 9 AM, then in the doorway ----
    { const O = own.group; const near = tt > 8.0 && tt < 12.6; const ox = near ? 0.85 : 1.05, oz = near ? -3.35 : -5.6; O.position.set(ox, SW, oz); O.rotation.set(0, near ? faceTo(ox, oz, 0, -4.1) : 0.2, 0); own.legL.rotation.set(0, 0, 0); own.legR.rotation.set(0, 0, 0); own.armL.rotation.set(-0.15, 0, -0.1); own.armR.rotation.set(-0.15, 0, 0.1);
      if (near) { own.armR.rotation.set(-1.1, 0, 0.1); if (tt > 10.2) own.armL.rotation.set(-0.2, 0, -0.7 - 0.2 * Math.sin(tt * 5)); }
      if (tt > 25.0 && tt < 29.6) { O.position.set(2.3, SW, -3.4); O.rotation.set(0, tvf(2.3, -3.4), 0); own.armL.rotation.set(-0.4, 0, -0.2); }
      setFace(own, near ? { brows: 'worried', eyes: 1.0, mouth: tt > 9.2 ? 'flat' : 'smile', look: [0, -0.2] } : { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, 0] }); life(own, tt, 0.5); O.updateMatrixWorld(true);
      own.armR.userData.end.getWorldPosition(tv); term.visible = near; term.position.copy(tv).add(v.set(0, 0.07, 0)); term.rotation.set(-0.5, O.rotation.y, 0); term.userData.sm.color.set(tt < 9.0 ? 0x40d070 : (Math.sin(tt * 8) > 0 ? 0xe83a3a : 0x5a1010)); }
    easel.userData.b.material[4].map = tt < 9.1 ? tCards : tCash; easel.rotation.y = 0.15 + (tt > 9.0 && tt < 9.3 ? Math.sin((tt - 9.0) / 0.3 * Math.PI) * 1.2 : 0);
    // ---- baker in her doorway; shouts the answer ----
    { const G = bak.group; G.position.set(3.3, SW, -4.9); G.rotation.set(0, faceTo(3.3, -4.9, 0, 2.5) * 0.6, 0); bak.legL.rotation.set(0, 0, 0); bak.legR.rotation.set(0, 0, 0); bak.armL.rotation.set(-0.15, 0, -0.1); bak.armR.rotation.set(-0.15, 0, 0.1);
      const sh = tt > 14.2 && tt < 16.2; if (sh) { bak.armL.rotation.set(-2.0, 0, 0.5); bak.armR.rotation.set(-2.0, 0, -0.5); G.rotation.y = faceTo(3.3, -4.9, 0.3, 2.4); }
      setFace(bak, sh ? { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.4, look: [0, 0] } : { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, 0] }); life(bak, tt, 0.5); }
    // ---- the shouting man (12.5-16.2), otherwise strolling far away ----
    { const G = sho.group; const act = tt > 12.75 && tt < 16.4; G.visible = act || tt < 12.0; const sx = act ? 0.9 : -9 + tt * 0.6, sz = act ? 2.6 : 9.5; G.position.set(sx, 0, sz); G.rotation.set(0, act ? faceTo(sx, sz, 3.3, -4.9) : Math.PI / 2, 0); walkPose(sho, tt, act ? 0 : 1);
      const yell = tt > 12.8 && tt < 14.4; if (yell) { sho.armL.rotation.set(-2.3, 0, 0.6); sho.armR.rotation.set(-2.3, 0, -0.6); } if (act && tt > 14.6) { sho.armR.rotation.set(-2.6, 0, 0.1); }
      setFace(sho, yell ? { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.5, look: [0, 0] } : act ? { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0, 0] } : { brows: 'neutral', eyes: 1, mouth: 'flat', look: [0, -0.5] }); life(sho, tt, 0.5); }
    // ---- the delivery rider with the giant paper map: passes at 10.6, 13.6 and (third time, slowly, close) 17.0 ----
    { let bx = -99, bz = 1.0, on = false; const passes = [[10.4, 12.4, -5.2, -4.5, 4.5], [13.6, 15.6, 1.0, -6, 7], [16.6, 19.9, -0.7, -4.5, 4.5]];
      for (const [a, b, z, x0, x1] of passes) if (tt >= a && tt <= b) { on = true; bx = lerp(x0, x1, (tt - a) / (b - a)); bz = z; }
      bike.visible = rid.group.visible = bigMap.visible = on; if (on) { const wob = 0.05 * Math.sin(tt * 3.1); bike.position.set(bx, 0, bz); bike.rotation.set(wob, 0, 0); rid.group.position.set(bx - 0.25, 0.18, bz); rid.group.rotation.set(wob, Math.PI / 2, 0);
        rid.legL.rotation.set(-1.1 + 0.5 * Math.sin(tt * 6), 0, 0); rid.legR.rotation.set(-1.1 - 0.5 * Math.sin(tt * 6), 0, 0); rid.armL.rotation.set(-1.4, 0, -0.35); rid.armR.rotation.set(-1.4, 0, 0.35); rid.headPivot.rotation.set(0.35, tt > 16.6 ? -0.5 * Math.sin(tt * 1.2) : 0, 0);
        setFace(rid, { brows: 'worried', eyes: 1.1, mouth: 'grit', look: [0, -0.4] }); life(rid, tt, 0.3); rid.group.updateMatrixWorld(true); rid.armR.userData.end.getWorldPosition(tv);
        bigMap.position.set(bx + 0.55, 1.75, bz + 0.05); bigMap.rotation.set(0.15 * Math.sin(tt * 7), Math.PI / 2 - 0.25, 0.08 * Math.sin(tt * 5)); const pa = bigMap.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = (i % 9) / 8; pa.setZ(i, 0.12 * Math.sin(tt * 9 + x * 5) * x); } pa.needsUpdate = true; } }
    // ---- THE SALESMAN: paper maps (from 15.8), joins the TV audience later ----
    { const G = sal.group; G.visible = tt > 15.6 && tt < 29.6; G.position.set(-1.55, SW, -2.0); G.rotation.set(0, 0.5, 0); stand.visible = tt > 15.6 && tt < 29.6; sal.legL.rotation.set(0, 0, 0); sal.legR.rotation.set(0, 0, 0); sal.armL.rotation.set(-0.15, 0, -0.1); sal.armR.rotation.set(-0.15, 0, 0.1);
      if (tt > 16.6 && tt < 19.6) { sal.armR.rotation.set(-2.5, 0, -0.2 + 0.3 * Math.sin(tt * 6)); } if (tt > 25.5) { G.rotation.y = tvf(-1.55, -2.0); }
      setFace(sal, tt > 16.6 && tt < 19.6 ? { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.2, look: [0, 0] } : { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, 0] }); life(sal, tt, 0.5); }
    // ---- THE FILMER: films Mittens with no internet ----
    { const G = fil.group; const on = tt > 20.4 && tt < 32.6; G.visible = filPhone.visible = on; const fx = tt < 25.5 ? 1.0 : 2.8, fz = tt < 25.5 ? -2.85 : -3.75; G.position.set(fx, SW, fz); G.rotation.set(0, tt < 25.5 ? faceTo(fx, fz, 0.2, TZ) : tvf(fx, fz), 0); fil.legL.rotation.set(0, 0, 0); fil.legR.rotation.set(0, 0, 0); fil.armL.rotation.set(-0.15, 0, -0.1);
      setFace(fil, { brows: 'up', eyes: 1.1, mouth: tt > 22.6 && tt < 24.8 ? 'open' : 'smile', open: 1.0, look: [0, 0] }); life(fil, tt, 0.5); if (on) { holdPhone(fil, filPhone, tt < 25.5 ? 1 : 0.2); fil.armR.rotation.set(tt < 25.5 ? -1.6 : -0.2, 0, tt < 25.5 ? -0.3 : 0.1); fil.group.updateMatrixWorld(true); fil.armR.userData.end.getWorldPosition(tv); filPhone.position.copy(tv).add(v.set(0, 0.1, 0)); } }
    // ---- extras: phone walkers -> crowd round Mittens -> TV -> phones buzz at midnight ----
    ex.forEach(({ Q, ph, gl }, i) => { const p = path(EXP[i], tt); const G = Q.group; G.position.set(p.x, p.z > -2 ? 0 : SW, p.z); const ang = p.moving ? Math.atan2(p.dx, p.dz) : (p.face ?? 0); G.rotation.set(0, ang, 0); walkPose(Q, tt + i, p.moving ? 1 : 0);
      const phoneTime = tt < 19.95 || tt > 30.0; const lookDown = phoneTime ? 0.45 : tt > 22.0 && tt < 25.5 ? 0.3 : -0.05;
      Q.headPivot.rotation.set(lookDown, 0, 0); if (phoneTime) { Q.armR.rotation.set(-1.25, 0, -0.35); }
      if (!phoneTime && tt > 21.5 && tt < 25.5 && i % 2 === 0) { Q.armL.rotation.set(-1.3, 0, 0.2); }
      setFace(Q, phoneTime ? { brows: tt > 0.6 && tt < 19.95 ? 'worried' : 'neutral', eyes: 1, mouth: 'flat', look: [0, -0.6] } : { brows: 'up', eyes: 1.15, mouth: 'smile', look: [0, 0] }); life(Q, tt + i, 0.5, { noDart: phoneTime });
      if (tt > 0.6 && tt < 3.0 && phoneTime && i < 2) { Q.armR.rotation.x = -1.25 + 0.25 * Math.sin(tt * 18); } // shaking a dead phone
      G.updateMatrixWorld(true); Q.armR.userData.end.getWorldPosition(tv); ph.visible = phoneTime; ph.position.copy(tv).add(v.set(0, 0.07, 0)); ph.rotation.set(-0.9, ang + Math.PI, 0, 'YXZ'); ph.rotation.order = 'YXZ'; ph.rotation.set(-0.95, ang + Math.PI, 0);
      ph.userData.sm.color.set(online > 0.5 ? 0xcfe4ff : 0x3a4250); gl.position.copy(ph.position); gl.material.opacity = phoneTime ? (online > 0.5 ? 0.25 + 0.5 * L.lamps : 0.05) + 0.6 * pulse(tt, 30.6 + i * 0.07, 0.6) : 0;
      if (tt > 30.6 && tt < 31.6) G.position.x += 0.01 * Math.sin(tt * 70 + i); });
    // ---- the TV (8 PM -> midnight) ----
    { const on = tt > 25.2 && tt < 30.3; tvSet.visible = tt > 24.8 && tt < 32.6; drawTV(tt); tvSet.userData.scr.material.color.set(on ? 0xffffff : 0x1a1a1a); tvSet.updateMatrixWorld(true); tvSet.userData.scr.getWorldPosition(tv2); tvGlow.position.copy(tv2); tvGlow.material.opacity = on ? 0.5 : 0; tvL.position.copy(tv2).add(v.set(-0.4, 0, 0.4)); tvL.intensity = on ? 6 * L.lamps + 1 : 0; }
    // ---- camera ----
    const ck = camKey(CK, tt); const c0 = new THREE.Vector3(ck[0 + 1], ck[2], ck[3]); const l0 = new THREE.Vector3(ck[4], ck[5], ck[6]);
    c0.x += 0.04 * Math.sin(tt * 0.35); c0.y += 0.025 * Math.sin(tt * 0.5); cam.position.copy(c0); cam.lookAt(l0); cam.fov = ck[7];
    const z = zoomAt(tt); if (z > 0) { MC.head.getWorldPosition(tv); cam.lookAt(l0.clone().lerp(tv, z)); cam.fov = lerp(ck[7], 9, z); }
    cam.updateProjectionMatrix();
    faceL.position.copy(cam.position).lerp(new THREE.Vector3(0, 1.4, -4.0), 0.55); faceL.position.y += 0.5; faceL.intensity = 1.6 + 2.5 * L.lamps;
    out.env = 0.4 * (1 - 0.7 * L.lamps); out.scene = S; out.camera = cam; out.focus = z > 0.5 ? mit : P.group; out.dof = 0.06; out.focusY = 0.6; out.focusH = 0.25;
    out.exposure = 0.92 - 0.12 * L.lamps; out.flash = 0.25 * pulse(tt, 30.6, 0.3); out.shake = 0.05 * pulse(tt, 30.6, 0.5) + 0.03 * pulse(tt, T.off, 0.3);
    const showMC = Math.max(smooth(10.6, 10.9, tt) * (1 - smooth(12.0, 12.3, tt)), smooth(23.5, 23.8, tt) * (1 - smooth(25.1, 25.4, tt)));
    if (showMC > 0.01) { mcam.update(tt, tt < 20 ? 'annoyed' : 'happy'); out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.79, y: 0.8, r: 0.15, show: showMC, ring: '#ffd23f' }; }
    return out;
  }
  const tv2 = new THREE.Vector3();

  // ---------------- on-screen text: title, one caption line, one big number with a small label ----------------
  const VO = [['n1', T.n1], ['n2', T.n2], ['n3', T.n3], ['n4', T.n4], ['n5', T.n5], ['n6', T.n6], ['n7', T.n7], ['n8', T.n8], ['n9', T.n9], ['n10', T.n10], ['n11', T.n11]];
  const TXT = { n1: 'You just wanted to message your boss: running late.', n2: 'Not sent. Six billion people just went offline.', n3: 'Nine a.m. The card machine needs the internet. Cash only.', n4: 'No search engines. So people shout their questions instead.',
    n5: 'Noon. No map apps. The delivery guy passes a third time.', n6: 'Then the whole street looks up from its phones.', n7: 'No cat videos. So everyone comes to see Mittens.', n8: 'Eight p.m. Antenna TV still works. The whole street watches.',
    n9: "Midnight. It's back. Every phone buzzes at once.", n10: 'Your message finally sends. Sixteen hours late.', n11: 'What would you do first without the internet?' };
  let DUR = {}; try { DUR = await (await fetch('audio/nointernet_dur.json')).json(); } catch (_) {}
  const CAP = VO.map(([id, t], i) => [t, i + 1 < VO.length ? Math.min(t + (DUR[id] ?? 2.2) + 0.5, VO[i + 1][1] - 0.05) : 1e9, TXT[id]]);
  function wrapText(ctx, text, maxW) { const ws = text.split(' '); const ls = []; let cur = ''; for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { ls.push(cur); cur = w; } else cur = n; } ls.push(cur); return ls; }
  function topText(ctx, W, t, a, b, txt, size = 56, y = 255) { if (t < a || t > b) return; const al = clamp(Math.min((t - a) / 0.15, (b - t) / 0.15));
    ctx.save(); ctx.globalAlpha = al; ctx.font = `italic 700 ${size}px ${FS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 16; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.fillStyle = '#fff';
    wrapText(ctx, txt, W * 0.86).forEach((l, i) => { ctx.strokeText(l, W / 2, y + i * size * 1.22); ctx.fillText(l, W / 2, y + i * size * 1.22); }); ctx.restore(); }
  function proj(p3, camO) { tv.copy(p3); camO.updateMatrixWorld(); tv.project(camO); if (tv.z > 1) return null; return [(tv.x * 0.5 + 0.5) * 1080, (1 - (tv.y * 0.5 + 0.5)) * 1920]; }
  function fmtClock(hh) { const m = Math.floor(((hh % 24) + 24) % 24 * 60); const H24 = Math.floor(m / 60), mm = m % 60; const ap = H24 < 12 ? 'AM' : 'PM'; const h12 = H24 % 12 === 0 ? 12 : H24 % 12; return `${h12}:${String(mm).padStart(2, '0')} ${ap}`; }
  let lastS = '', tN = -9;
  function counter(ctx, tt, st) { if (tt < T.n2) return; const num = fmtClock(st.h); if (tt < tN) tN = -9; if (num.split(':')[0] !== lastS) { if (tt - tN > 0.3) tN = tt; lastS = num.split(':')[0]; } const bump = Math.max(0, 1 - (tt - tN) / 0.3) * 0.5;
    const a = smooth(T.n2, T.n2 + 0.3, tt); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(540, 470); ctx.scale(1 + bump * 0.1, 1 + bump * 0.1); ctx.font = `900 112px ${FONT}`;
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(num, 0, 0); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(255,220,160,0.7)'; ctx.shadowBlur = 10 + bump * 30; ctx.fillText(num, 0, 0); ctx.restore();
    const back = tt > 30.2; const lab = back ? 'BACK ONLINE' : 'NO INTERNET'; ctx.font = `800 38px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = back ? '#9ff0a0' : '#ff9a9a'; ctx.strokeText(lab, 540, 530); ctx.fillText(lab, 540, 530); ctx.restore(); }
  const bub = (ctx, Q, camO, txt, a, b, size = 40, dy = 0.45, minY = 700) => { if (st_tt < a || st_tt > b) return; Q.group.updateMatrixWorld(true); Q.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(minY, p[1]), txt, st_tt - a, { dur: b - a, size }); };
  let st_tt = 0;
  function hud(ctx, tt0, st) { const W = 1080; const tt = st.tt; st_tt = tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF THE INTERNET', size: 84 }, { text: 'DISAPPEARED FOR ONE DAY?', size: 76, accent: true }], tt, '#ffd23f', { start: 0, wps: 1000, outAt: 2.3, y: 0.12 });
    const z = zoomAt(tt); const camO = st.camera;
    if (z < 0.5) { for (const [a, b, txt] of CAP) if (txt !== TXT.n11) topText(ctx, W, tt, a, b, txt); counter(ctx, tt, st);
      bub(ctx, sho, camO, 'HOW TALL IS THE EIFFEL TOWER?', 12.9, 14.6, 34);
      bub(ctx, bak, camO, '330 METRES!', 14.5, 16.1, 40);
      bub(ctx, sal, camO, 'PAPER MAPS! €5!', 17.2, 19.6, 38);
      bub(ctx, fil, camO, "I'LL POST IT TOMORROW!", 21.6, 23.4, 36);
    }
    if (tt >= T.n11) topText(ctx, W, tt, T.n11, 1e9, 'What would you do first without the internet? 👇', 56, 255);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
