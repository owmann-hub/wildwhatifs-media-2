import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawBubble, drawSideCounter, drawTeaser, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 3 episode: "What if your hair grew one metre every minute?"  TYPE RACE (plan_december 'hair-grow', owner moved it to Dec 3).
// ★★ opening: frame 0 = the END STATE (one month later: the street is full of hair, chest deep; only your bald friend's shiny head is clear),
// title on screen + spoken, ~1.3 s hold, then ◀◀ REWIND to the sidewalk barber ('You just paid for a haircut.'), first reward (WHOOMP) at ~4.2 s.
// Steps: minute 1 (floor) -> a haircut takes 30 min = 30 more metres (barber snips, hair pours down the gutter) -> hour 1, 60 m, down the street
// -> 10 tonnes: a parked car drives off with it and TOWS YOU (Mittens rides on your chest) -> TWIST: everyone's hair (barber, salesman, people,
// Mittens' fur = giant fluffball) -> COMMENT MOMENT: silent awkward Mittens stare + boom zoom -> except your bald friend (1 m/min x 0 = 0)
// -> one month, 43 km each, the streets are full -> the only head on Earth that doesn't need a haircut. Send this to your bald friend.
// Place: a sidewalk barber ('BARBIERE LUCA') on a warm European town street (new: no barber before). Cast: THE BALD FRIEND (new, owner), THE SALESMAN (combs).
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const T = { w0: 0.05, w1: 2.6, w2: 4.25, w3: 6.8, w4: 9.2, w5: 12.3, w6: 15.5, w7: 17.85, w8: 20.5, stare: 22.35, w9: 23.7, w10: 25.85, w11: 28.8, w12: 32.2, w13: 34.75 };
const TOT = 37.5;   // v2 (owner Dec 3 16:07): 8 clear upgrades; the old v1 timeline is reused through a time map, then day 1 / month / year
const NV = { w2: 4.15, w3: 6.72, w4: 9.74, w5: 12.76, w6: 15.6, stare: 17.9, w7: 19.15, w8: 22.55, w9: 25.8, w10: 28.8, w11: 32.5, w12: 35.05 };
const OMAP = [[0, 0], [4.15, 4.15], [6.7, 9.2], [9.7, 12.5], [14.1, 18.4], [15.6, 20.5], [17.9, 22.35], [19.15, 23.7], [22.45, 28.55], [22.55, 29.05]];
function oldT(n) { for (let i = 1; i < OMAP.length; i++) if (n <= OMAP[i][0]) { const [a, oa] = OMAP[i - 1], [b, ob] = OMAP[i]; return oa + (ob - oa) * (n - a) / (b - a); } return 29.05 + (n - 22.55) * 0.7; }
let NT = 0;  // current new story time (set in update)
const HOLD = 1.3, RW = 2.5;   // 0-1.3 s: end state (title spoken), 1.3-2.5 s: rewind
const SEA0 = 29.0;            // the hair sea starts rising
export { TOT };
// story minutes vs scene time (the counter = hair length in metres = minutes)
const MK = [[0, 0.02], [4.15, 0.02], [4.5, 0.6], [5.6, 1.0], [6.7, 1.3], [9.4, 30], [11.8, 60], [15.6, 70], [22.45, 90], [23.2, 1440], [25.75, 1700], [26.5, 43200], [28.75, 46000], [29.75, 525600], [TOT, 545000]];
function minAt(t) { if (t <= MK[0][0]) return MK[0][1]; for (let i = 1; i < MK.length; i++) if (t <= MK[i][0]) { const [a, la] = MK[i - 1], [b, lb] = MK[i]; const u = smooth(0, 1, (t - a) / (b - a)); return lb / la > 50 ? Math.exp(lerp(Math.log(la), Math.log(lb), u)) : lerp(la, lb, (lb - la) > 5 ? u : (t - a) / (b - a)); } return MK[MK.length - 1][1]; }

export async function create({ THREE, W, H }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const glowT = softTex(THREE, 128);
  const ADD = (c, o = 1) => new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o, fog: false });
  await document.fonts.ready;

  // ---------------- scene, light ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 3000);
  const sky = makeSkyDome(THREE, 0x4a8ad8, 0xffcf9a, [-0.6, 0.35, 0.65]); S.add(sky);
  S.add(new THREE.HemisphereLight(0xdfeaff, 0x8a7060, 1.0));
  const sunDir = new THREE.Vector3(-0.55, 0.5, 0.68).normalize();
  const sunL = new THREE.DirectionalLight(0xffd29a, 2.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 4, 6, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0xffcf9a, 50, 320);
  const SW = 0.15;
  // hair texture (strand streaks) used for the cloaks, piles, Mittens' fur and the hair sea
  const hairTex = (base, lite, dark, seed) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, L = 30 + r() * 90; c.strokeStyle = r() > 0.5 ? lite : dark; c.globalAlpha = 0.35 + r() * 0.5; c.lineWidth = 1 + r() * 2.2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + (r() - 0.5) * 20, y + L * 0.3, x + (r() - 0.5) * 20, y + L * 0.6, x + (r() - 0.5) * 16, y + L); c.stroke(); } });
  const hairBrownT = hairTex('#5a3a20', '#9a6a3a', '#3a2412', 11); hairBrownT.wrapS = hairBrownT.wrapT = THREE.RepeatWrapping;
  const hairM = new THREE.MeshStandardMaterial({ map: hairBrownT, roughness: 0.55, color: 0xffffff });
  const furT = hairTex('#f0a040', '#ffd08a', '#c8782a', 12); furT.wrapS = furT.wrapT = THREE.RepeatWrapping;

  // ---------------- ground: cobbled road + sidewalks ----------------
  const cobT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#8a7a6a'; c.fillRect(0, 0, w, h); const r = rng(9); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const x = i * 32 + (j % 2) * 16 - 16, y = j * 32; const k = 150 + r() * 50; c.fillStyle = `rgb(${k},${k * 0.9},${k * 0.78})`; c.beginPath(); c.roundRect(x + 2, y + 2, 28, 28, 8); c.fill(); } });
  cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(100, 50);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ map: cobT, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'street'; S.add(ground);
  const swT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8ccb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8aa94'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(200, 2);
  for (const zc of [-4.0, 10.0]) { const sw = new THREE.Mesh(BX(400, SW, 4.0), [M(0xc8bca8, 0.9), M(0xc8bca8, 0.9), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.85 }), M(0xc8bca8, 0.9), M(0xb8ac98, 0.9), M(0xb8ac98, 0.9)]); sw.position.set(0, SW / 2, zc); sw.receiveShadow = true; sw.name = 'sidewalk'; S.add(sw); }

  // ---------------- town houses: near row (fronts at z = -6, facing +z) + mirrored far row (fronts at z = 12) ----------------
  const shopNames = ['LIBRERIA', 'FIORI', 'GELATO', 'OTTICA', 'BICI', 'VINI', 'SARTO', 'FOTO', 'DOLCI', 'CASA', 'PANE', 'MODA'];
  const signTex = (txt, bg, fg = '#fff8e8', w0 = 256) => canvasTex(w0, 48, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `800 30px ${FS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 2); });
  function row(seed, skipSlot, terr = null) { const G = new THREE.Group(); const B = Builder(); const R = rng(seed);
    const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8].map(c => M(c, 0.85)), roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75));
    const glass = M(0x3a4a5a, 0.15, 0.3), frame = M(0xf8f4ec, 0.6), shut = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a, 0x5a8a8a].map(c => M(c, 0.7)), corn = M(0xfff4e0, 0.7), iron = M(0x2a2a30, 0.5, 0.4);
    const xs = []; let x = -150; while (x < 150) { const w = 4.5 + R() * 4; xs.push([x, x + w]); x += w; }
    const shops = [];
    xs.forEach(([x0, x1], hi) => { const w = x1 - x0, cx = (x0 + x1) / 2; let fl = 3 + Math.floor(R() * 3); const isT = terr && x0 < 0.3 && x1 > 0.3; if (isT) fl = 5; const fh = 3.1, h = fl * fh + 0.6; const wm = walls[Math.floor(R() * walls.length)]; const zf = -6 - (hi % 3 === 1 ? 0.25 : 0);
      B.add(BX(w - 0.05, h, 8), wm, cx, h / 2, zf - 4); B.add(BX(w + 0.1, 0.35, 0.5), corn, cx, h - 0.1, zf + 0.1); B.add(BX(w + 0.1, 0.18, 0.25), corn, cx, fh + 0.2, zf + 0.05);
      if (isT) { terr.cx = cx; terr.w = w; terr.y = h; terr.zf = zf; B.add(BX(w + 0.1, 0.12, 8.1), M(0xd8c8b0, 0.85), cx, h + 0.06, zf - 4); for (let k = 0; k <= Math.floor(w / 0.3); k++) B.add(BX(0.04, 0.9, 0.04), iron, x0 + 0.1 + k * 0.3 * (w - 0.2) / w, h + 0.55, zf - 0.12); B.add(BX(w, 0.06, 0.06), iron, cx, h + 1.0, zf - 0.12);
         }
      else B.add(BX(w, 1.6, 7), roofs[hi % 3], cx, h + 0.55, zf - 3.6, -0.32, 0, 0);
      const nw = Math.max(1, Math.floor(w / 2.1)); for (let f = 1; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = x0 + (i + 0.5) * w / nw, wy = f * fh + 1.5; B.add(BX(0.85, 1.4, 0.06), glass, wx, wy, zf + 0.02); B.add(BX(1.0, 0.1, 0.14), frame, wx, wy - 0.75, zf + 0.07); const sm = shut[(hi + f) % shut.length]; B.add(BX(0.42, 1.4, 0.05), sm, wx - 0.66, wy, zf + 0.04); B.add(BX(0.42, 1.4, 0.05), sm, wx + 0.66, wy, zf + 0.04);
        if ((hi + f + i) % 3 === 0) { B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.8, zf + 0.3); B.add(BX(1.3, 0.04, 0.04), iron, wx, wy - 0.1, zf + 0.58); for (let k = 0; k < 6; k++) B.add(BX(0.025, 0.7, 0.025), iron, wx - 0.6 + k * 0.24, wy - 0.42, zf + 0.58); B.add(SP(0.16, 8, 6), M(0x4a8a3a, 0.8), wx - 0.45, wy - 0.6, zf + 0.35); B.add(SP(0.08, 8, 6), M(0xe04a6a, 0.7), wx - 0.4, wy - 0.48, zf + 0.42); } }
      if (!skipSlot(x0, x1)) { B.add(BX(Math.min(2.4, w * 0.45), 1.9, 0.06), glass, cx - w * 0.18, 1.35, zf + 0.02); B.add(BX(1.0, 2.2, 0.06), M(0x6a3a2a, 0.6), cx + w * 0.28, 1.1, zf + 0.02); shops.push([cx, w, zf, hi]); } });
    B.build(G);
    shops.forEach(([cx, w, zf, hi]) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6, w * 0.5), 0.46), new THREE.MeshStandardMaterial({ map: signTex(shopNames[(hi + seed) % shopNames.length], ['#2f5a4a', '#7a2a2a', '#2a3a6a', '#5a3a6a'][hi % 4]), roughness: 0.6 })); s.position.set(cx - w * 0.18, 2.6, zf + 0.05); G.add(s);
      const aw = new THREE.Mesh(BX(Math.min(2.8, w * 0.5), 0.06, 1.1), M([0xd8463a, 0x2f7a5a, 0x2f5aa0, 0xe8a02a][hi % 4], 0.8)); aw.position.set(cx - w * 0.18, 2.35, zf + 0.55); aw.rotation.x = 0.28; aw.castShadow = true; G.add(aw); });
    return G; }
  const TER = {}; S.add(row(3, (x0, x1) => x1 > -3.2 && x0 < 3.2, TER));
  { const far = row(8, () => false); far.rotation.y = Math.PI; far.position.z = 6; S.add(far); }
  // street trees + lamps (near sidewalk, kept away from the barber)
  { const B = Builder(); for (const x of [-16, -26, 9, 18, 30, -40]) { B.add(BX(1.0, 0.6, 1.0), M(0xc8b8a0, 0.8), x, SW + 0.3, -2.6); B.add(CY(0.07, 0.1, 1.6, 8), M(0x6a4a2a, 0.8), x, 1.4, -2.6); B.add(SP(0.8, 12, 10), M(0x5a9a3a, 0.8), x, 2.6, -2.6); B.add(SP(0.55, 12, 10), M(0x6aaa44, 0.8), x + 0.4, 2.9, -2.4); }
    for (const x of [-20, 4.5, 22, -35]) { B.add(CY(0.05, 0.06, 3.6, 8), M(0x2a2a30, 0.5, 0.4), x, 1.8, 8.6); B.add(SP(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffd080, emissiveIntensity: 0.6 }), x, 3.65, 8.6); }
    B.build(S); }

  // ---------------- the barber shop 'BARBIERE LUCA' (x -3.1..2.9) ----------------
  const poleT = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = -4; i < 8; i++) { c.fillStyle = i % 2 ? '#d8303a' : '#2f5ab0'; c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32 + 40); c.lineTo(w, i * 32 + 56); c.lineTo(0, i * 32 + 16); c.fill(); } });
  poleT.wrapS = poleT.wrapT = THREE.RepeatWrapping;
  const pole = new THREE.Mesh(CY(0.09, 0.09, 0.9, 20), new THREE.MeshStandardMaterial({ map: poleT, roughness: 0.3 }));
  { const B = Builder(); const glass = M(0x4a5a68, 0.12, 0.3), wood = M(0x1f3a5a, 0.6), gold = M(0xd8b060, 0.4, 0.5);
    B.add(BX(3.2, 2.1, 0.08), glass, -1.2, 1.3, -5.97); B.add(BX(3.4, 0.14, 0.14), wood, -1.2, 0.22, -5.93); B.add(BX(3.4, 0.14, 0.14), wood, -1.2, 2.4, -5.93); for (const x of [-2.9, 0.5]) B.add(BX(0.14, 2.3, 0.14), wood, x, 1.3, -5.93);
    B.add(BX(1.1, 2.3, 0.08), wood, 1.5, 1.3, -5.97); B.add(BX(0.8, 1.4, 0.06), glass, 1.5, 1.5, -5.92); B.add(SP(0.04, 8, 6), gold, 1.85, 1.2, -5.9);
    B.add(CY(0.11, 0.11, 0.08, 16), gold, 2.45, 2.1, -5.75); B.add(CY(0.11, 0.11, 0.08, 16), gold, 2.45, 1.2, -5.75); B.add(BX(0.06, 0.06, 0.3), gold, 2.45, 1.65, -5.88);
    // inside: mirror + shelf glimpsed through the window
    B.add(BX(2.6, 1.0, 0.04), M(0xcfe0ea, 0.05, 0.8), -1.2, 1.7, -7.5); B.add(BX(2.8, 0.06, 0.3), M(0xf2ead8, 0.6), -1.2, 1.1, -7.4);
    B.build(S); }
  pole.position.set(2.45, 1.65, -5.75); S.add(pole);
  const awn = new THREE.Mesh(BX(5.8, 0.06, 2.2), [M(0x1f3a5a), M(0x1f3a5a), new THREE.MeshStandardMaterial({ map: canvasTex(128, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6efe2' : '#1f3a5a'; c.fillRect(i * 16, 0, 16, h); } }), roughness: 0.8 }), M(0x1f3a5a), M(0x1f3a5a), M(0x1f3a5a)]);
  awn.position.set(-0.1, 3.0, -5.0); awn.rotation.x = 0.3; awn.castShadow = true; S.add(awn);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.5), new THREE.MeshStandardMaterial({ map: signTex('BARBIERE LUCA', '#1f3a5a', '#ffe8b0'), roughness: 0.5 })); s.position.set(-0.1, 3.5, -5.94); S.add(s); }
  // the two barber chairs on the sidewalk (you at x 0, your bald friend at x 1.5), facing the street (+z)
  const CHZ = -3.7, SEAT = SW + 0.52;
  function chair(B, x) { const red = M(0xb8303a, 0.45), chrome = M(0xd8dce0, 0.2, 0.9);
    B.add(CY(0.28, 0.32, 0.06, 20), chrome, x, SW + 0.03, CHZ); B.add(CY(0.06, 0.06, 0.34, 10), chrome, x, SW + 0.22, CHZ); B.add(RB(0.56, 0.12, 0.52, 0.05), red, x, SEAT - 0.06, CHZ);
    B.add(RB(0.56, 0.72, 0.1, 0.05), red, x, SEAT + 0.36, CHZ - 0.27, -0.1); B.add(RB(0.28, 0.16, 0.08, 0.04), red, x, SEAT + 0.82, CHZ - 0.32, -0.1);
    for (const s of [-1, 1]) { B.add(RB(0.08, 0.06, 0.46, 0.03), chrome, x + s * 0.32, SEAT + 0.2, CHZ + 0.02); B.add(BX(0.03, 0.2, 0.03), chrome, x + s * 0.32, SEAT + 0.08, CHZ + 0.2); }
    B.add(RB(0.44, 0.04, 0.2, 0.02), chrome, x, SW + 0.12, CHZ + 0.72); B.add(BX(0.04, 0.3, 0.04), chrome, x, SW + 0.25, CHZ + 0.55, 0.9); }
  { const B = Builder(); chair(B, 0); chair(B, 1.5);
    // small trolley with tools + the bench where Mittens waits later
    B.add(BX(0.45, 0.7, 0.4), M(0xe8e2d6, 0.5), -1.25, SW + 0.35, -4.9); B.add(CY(0.05, 0.05, 0.16, 10), M(0x2a8ab0, 0.3), -1.35, SW + 0.78, -4.9); B.add(CY(0.04, 0.04, 0.12, 10), M(0xe8a02a, 0.3), -1.15, SW + 0.76, -4.85);
    B.build(S); }
  // the Salesman's stand: COMBS €5
  const combT = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff4d8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8303a'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#d8303a'; c.font = `900 50px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('COMBS €5', w / 2, h / 2 + 2); });
  const stand = new THREE.Group(); { const B = Builder(); B.add(BX(1.0, 0.8, 0.5), M(0xb8843a, 0.7), 0, 0.4, 0); B.add(BX(0.05, 1.6, 0.05), M(0x6a4a2a), -0.45, 1.2, -0.2); B.add(BX(0.05, 1.6, 0.05), M(0x6a4a2a), 0.45, 1.2, -0.2);
    for (let i = 0; i < 8; i++) B.add(BX(0.18, 0.03, 0.05), M([0xe04a6a, 0x2a8ab0, 0xe8a02a, 0x3aa05a][i % 4], 0.4), -0.35 + (i % 4) * 0.23, 0.82, -0.12 + Math.floor(i / 4) * 0.2); B.build(stand);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshStandardMaterial({ map: combT, roughness: 0.7 })); sg.position.set(0, 1.75, -0.18); stand.add(sg); }
  stand.position.set(-4.2, SW, -4.4); stand.rotation.y = 0.2; S.add(stand);
  // the parked car (faces -x, right wheels by the kerb), it drives off at 18.4 with your hair under its rear wheel
  const car = new THREE.Group(); { const B = Builder(); const body = M(0x2f8ad8, 0.3, 0.2), glass = M(0x2a3a4a, 0.1, 0.4), tyre = M(0x1a1a1a, 0.8), chrome = M(0xdadada, 0.25, 0.8);
    B.add(RB(4.0, 0.75, 1.75, 0.3), body, 0, 0.68, 0); B.add(RB(2.2, 0.7, 1.6, 0.3), body, 0.2, 1.3, 0); B.add(BX(2.0, 0.5, 1.62), glass, 0.2, 1.33, 0);
    for (const x of [-1.3, 1.3]) for (const z of [-0.82, 0.82]) { B.add(CY(0.34, 0.34, 0.24, 18), tyre, x, 0.34, z, Math.PI / 2); B.add(CY(0.18, 0.18, 0.26, 12), chrome, x, 0.34, z, Math.PI / 2); }
    B.add(BX(0.08, 0.14, 0.4), M(0xfff2c4), -2.0, 0.78, -0.55); B.add(BX(0.08, 0.14, 0.4), M(0xfff2c4), -2.0, 0.78, 0.55); B.add(BX(0.08, 0.12, 0.35), M(0xd02a2a), 2.0, 0.8, -0.6); B.add(BX(0.08, 0.12, 0.35), M(0xd02a2a), 2.0, 0.8, 0.6);
    B.build(car); }
  car.rotation.y = Math.PI; S.add(car); // local +x -> world -x (front)
  const CAR0 = -8.0, CARZ = -0.85, CAR_GO = 18.4, CAR_STOP = 20.9;
  function carX(t) { if (t < CAR_GO) return CAR0; const u = Math.min(t, CAR_STOP) - CAR_GO; let x = CAR0 - 1.7 * u * u; if (t > CAR_STOP) { const vs = 3.4 * (CAR_STOP - CAR_GO); const d = Math.min(t - CAR_STOP, 0.7); x -= vs * d - vs / 1.4 * d * d; } return x; }
  const hitchOf = (t) => new THREE.Vector3(carX(t) + 1.3, 0.05, CARZ - 0.82); // right-rear wheel (world)

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xe8783a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; S.add(P.group);
  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf4f4f8, roughness: 0.6, side: THREE.DoubleSide })); cape.position.set(0, 1.08, 0.02); P.group.add(cape);
  const bf = makePerson(THREE, { shirt: 0x2f9a6a, pants: 0x3a3a48, hair: 0x2a1a10, skin: 0xd8a47e, shoe: 0x3a2a1e, seed: 21, hairStyle: 'bald' }); bf.group.rotation.order = 'YXZ'; S.add(bf.group);
  bf.mats.skin.roughness = 0.16; bf.mats.skin.metalness = 0.05;   // the shine
  { const sg = new THREE.Group(); const lm = M(0x111111, 0.15, 0.4); for (const sx of [-1, 1]) { const l = new THREE.Mesh(RB(0.11, 0.07, 0.02, 0.02), lm); l.position.set(sx * 0.066, 0.178, 0.165); sg.add(l); } const br = new THREE.Mesh(BX(0.05, 0.012, 0.012), lm); br.position.set(0, 0.19, 0.17); sg.add(br); bf.headPivot.add(sg); bf.glasses = sg; }
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({ map: canvasTex(256, 180, (c, w, h) => { c.fillStyle = '#f2eee4'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = `900 30px ${FS}`; c.fillText('LA GAZZETTA', 22, 34); c.fillStyle = '#888'; for (let i = 0; i < 9; i++) c.fillRect(16 + (i % 2) * 120, 56 + Math.floor(i / 2) * 24, 104, 8); }), roughness: 0.9, side: THREE.DoubleSide })); S.add(paper);
  const cloth = new THREE.Mesh(RB(0.16, 0.04, 0.12, 0.02), M(0xffd23f, 0.8)); S.add(cloth);
  const barber = makePerson(THREE, { shirt: 0xf6f6f6, pants: 0x2a2a30, hair: 0x1a1a1a, skin: 0xe8b890, shoe: 0x2a2a2a, seed: 9, hairStyle: 'short' }); barber.group.rotation.order = 'YXZ'; S.add(barber.group);
  { const mu = new THREE.Mesh(RB(0.12, 0.03, 0.03, 0.012), M(0x1a1a1a, 0.8)); mu.position.set(0, 0.085, 0.16); barber.headPivot.add(mu); }
  const scissors = new THREE.Group(); { const a = new THREE.Mesh(BX(0.012, 0.13, 0.008), M(0xdadada, 0.2, 0.9)); a.position.y = 0.06; const b = a.clone(); scissors.add(a, b); scissors.userData = { a, b }; const rg = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), M(0xd02a2a, 0.5)); rg.position.y = -0.02; scissors.add(rg); } S.add(scissors);
  const sal = makePerson(THREE, { shirt: 0xf2c14e, pants: 0x4a3a2a, hair: 0xc8a070, skin: 0xd8a47e, shoe: 0x3a2a1e, seed: 14, hairStyle: 'short' }); S.add(sal.group);
  const pedA = makePerson(THREE, { shirt: 0x8e5bb5, pants: 0x2b2f3a, hair: 0xe0c070, skin: 0xf1c6a5, seed: 31, hairStyle: 'long' }); S.add(pedA.group);
  const pedB = makePerson(THREE, { shirt: 0x3aa05a, pants: 0x30304a, hair: 0x2a1a10, skin: 0x8d5a3b, seed: 33, hairStyle: 'short' }); S.add(pedB.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit); const MS = 0.72;
  const fluff = new THREE.Mesh(SP(1, 32, 24), new THREE.MeshStandardMaterial({ map: furT, roughness: 0.8 })); fluff.visible = false; S.add(fluff);
  // sparkle on the bald head
  const starT = canvasTex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,250,220,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(64, 0); c.lineTo(70, 58); c.lineTo(128, 64); c.lineTo(70, 70); c.lineTo(64, 128); c.lineTo(58, 70); c.lineTo(0, 64); c.lineTo(58, 58); c.fill(); });
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); S.add(spark);

  // ---------------- YOUR HAIR: locks rebuilt every frame along a centreline ----------------
  const NL = 40, lockR = rng(77); const LOCKS = [];
  const lockMats = [0x5a3a20, 0x6a4426, 0x4e321b, 0x7a5030].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
  for (let i = 0; i < NL; i++) { const a = Math.PI + (lockR() - 0.5) * 3.9, el = lockR() * 0.95; const mesh = new THREE.Mesh(new THREE.BufferGeometry(), lockMats[i % 4]); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; S.add(mesh);
    LOCKS.push({ root: new THREE.Vector3(Math.sin(a) * Math.cos(el) * 0.185, 0.14 + Math.sin(el) * 0.19, Math.cos(a) * Math.cos(el) * 0.185), lat: (lockR() - 0.5) * 2, lk: 0.9 + lockR() * 0.2, lift: 0.012 + lockR() * 0.05, mesh, ph: lockR() * 6 }); }
  const headC = new THREE.Vector3();
  function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]); return L; }
  function samplePoly(pts, s) { for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); if (s <= d || i === pts.length - 1) { const u = d > 0 ? Math.min(1, s / d) : 0; const p = pts[i - 1].clone().lerp(pts[i], u); const dir = pts[i].clone().sub(pts[i - 1]).normalize(); return { p, dir }; } s -= d; } return { p: pts[pts.length - 1].clone(), dir: new THREE.Vector3(1, 0, 0) }; }
  // hang: (person) -> head roots; ground: centreline points (starting where the hair touches the ground); L: hair length (m); taut: straight from head to ground[0]
  function buildLocks(person, ground, L, t, o = {}) {
    person.headPivot.updateMatrixWorld(true); person.head.getWorldPosition(headC);
    const Lr = Math.min(L, 95); const show = L > 0.03;
    const gl = polyLen(ground);
    for (const k of LOCKS) { const old = k.mesh.geometry; k.mesh.visible = show; if (!show) continue;
      const r0 = person.headPivot.localToWorld(k.root.clone()); const out = r0.clone().sub(headC).normalize();
      const pts = [r0, r0.clone().addScaledVector(out, 0.07)]; const Li = Lr * k.lk; let used = 0.07;
      const g0 = ground[0]; const perp0 = new THREE.Vector3(); { const d = ground.length > 1 ? ground[1].clone().sub(g0) : new THREE.Vector3(1, 0, 0); perp0.set(-d.z, 0, d.x).normalize(); }
      const hangEnd = g0.clone().addScaledVector(perp0, k.lat * 0.16); hangEnd.y += k.lift * 0.5;
      const seg = (a, b) => { const d = a.distanceTo(b); if (used + d >= Li) { pts.push(a.clone().lerp(b, d > 0 ? (Li - used) / d : 0)); used = Li; return false; } pts.push(b); used += d; return true; };
      let ok = Li > 0.07; if (!ok) pts[1] = r0.clone().addScaledVector(out, Math.max(0.02, Li));
      if (ok && !o.taut) { const mid = headC.clone().add(v.set(out.x, 0, out.z).normalize().multiplyScalar(0.27)); mid.y = headC.y - 0.5; mid.lerp(hangEnd, 0.15); ok = seg(pts[1], mid); }
      if (ok) ok = seg(pts[pts.length - 1], hangEnd);
      // ground part
      if (ok) { const ds = 0.35; let s = 0; const rem = Li - used;
        while (s < Math.min(rem, gl)) { s = Math.min(s + ds, rem, gl); const { p, dir } = samplePoly(ground, s); const pp = new THREE.Vector3(-dir.z, 0, dir.x); const w = 0.16 + Math.min(0.45, s * 0.04);
          const wav = Math.sin(s * 0.9 + k.ph) * 0.06; pts.push(p.addScaledVector(pp, k.lat * w + wav).add(v.set(0, k.lift + 0.01, 0))); } }
      if (pts.length < 2) { k.mesh.visible = false; continue; }
      // collapse near-duplicate points
      const P2 = [pts[0]]; for (let j = 1; j < pts.length; j++) if (pts[j].distanceTo(P2[P2.length - 1]) > 0.01) P2.push(pts[j]); if (P2.length < 2) { k.mesh.visible = false; continue; }
      const curve = new THREE.CatmullRomCurve3(P2, false, 'centripetal'); const segs = clamp(Math.round(P2.length * 2.2), 6, 260);
      k.mesh.geometry = new THREE.TubeGeometry(curve, segs, 0.026, 5, false); old.dispose(); }
  }
  function hideLocks() { for (const k of LOCKS) k.mesh.visible = false; }

  // ---------------- other people's hair (after the twist): a cloak hanging from the head + a pile at the feet ----------------
  const cloakG = new THREE.CylinderGeometry(0.21, 0.5, 1, 24, 1, true, Math.PI * 0.25, Math.PI * 1.5).translate(0, -0.5, 0);
  const pileG = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const hairCols = { barber: 0x1a1a1a, sal: 0xc8a070, pedA: 0xe0c070, pedB: 0x2a1a10, hero: 0x5a3a20 };
  function mkHairSet(col) { const m = new THREE.MeshStandardMaterial({ map: hairBrownT, color: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.0).multiplyScalar(col === 0x5a3a20 ? 1 : 1.9), roughness: 0.6, side: THREE.DoubleSide });
    const cl = new THREE.Mesh(cloakG, m), pl = new THREE.Mesh(pileG, m), top = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); [cl, pl, top].forEach(x => { x.castShadow = true; x.receiveShadow = true; S.add(x); x.visible = false; }); return { cl, pl, top }; }
  const HS = { barber: mkHairSet(hairCols.barber), sal: mkHairSet(hairCols.sal), pedA: mkHairSet(hairCols.pedA), pedB: mkHairSet(hairCols.pedB), hero: mkHairSet(hairCols.hero) };
  function setHair(hs, person, amt, ry, floorY, pile, tower = 0) { const on = amt > 0.001; hs.cl.visible = hs.pl.visible = on; hs.top.visible = on && tower > 0; if (!on) return;
    person.headPivot.updateMatrixWorld(true); person.head.getWorldPosition(tv); const hh = Math.max(0.05, (tv.y + 0.12 - floorY) * clamp(amt));
    hs.cl.position.set(tv.x, tv.y + 0.14, tv.z); hs.cl.scale.set(1 + 0.4 * amt, hh, 1 + 0.4 * amt); hs.cl.rotation.set(0, ry, 0);
    hs.pl.position.set(tv.x - Math.sin(ry) * 0.25, floorY, tv.z - Math.cos(ry) * 0.25); hs.pl.scale.set(pile, pile * 0.45, pile);
    if (tower > 0) { hs.top.position.set(tv.x, tv.y + 0.1, tv.z - 0.03); hs.top.scale.set(0.32 + 0.25 * tower, 1.6 * tower, 0.32 + 0.25 * tower); } }

  // ---------------- the hair sea (one month) + heads of everyone else poking out ----------------
  const seaGeo = new THREE.PlaneGeometry(400, 200, 200, 60); seaGeo.rotateX(-Math.PI / 2); const seaBase = seaGeo.attributes.position.array.slice();
  const seaT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#6a4428'; c.fillRect(0, 0, w, h); const r = rng(21); for (let i = 0; i < 1400; i++) { const x = r() * w, y = r() * h, rr = 8 + r() * 26, a0 = r() * 6.28; c.strokeStyle = ['#a8743e', '#3e2614', '#8a5a30', '#c08a50', '#4e3018'][Math.floor(r() * 5)]; c.globalAlpha = 0.4 + r() * 0.5; c.lineWidth = 1.2 + r() * 2.5; c.beginPath(); c.arc(x, y, rr, a0, a0 + 1.5 + r() * 2.5); c.stroke(); } }); seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(137, 67);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ map: seaT, roughness: 0.6 })); sea.position.set(0, 0, 0); sea.receiveShadow = true; sea.name = 'hairsea'; S.add(sea);
  const greyT = hairTex('#8a8a8a', '#d8d8d8', '#4a4a4a', 13); greyT.wrapS = greyT.wrapT = THREE.RepeatWrapping; const NH = 110; const headsG = new THREE.InstancedMesh(SP(0.19, 16, 12), new THREE.MeshStandardMaterial({ roughness: 0.6 }), NH), domesG = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.21, 0.4, 1, 18, 1, true, Math.PI * 0.3, Math.PI * 1.4).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ map: greyT, roughness: 0.6, side: THREE.DoubleSide }), NH);
  const HEADS = []; { const r = rng(55); const skins = [0xf1c6a5, 0xd8a47e, 0xb5835a, 0x8d5a3b, 0xe8b890], hc = [0x5a3a20, 0x1a1a1a, 0xe0c070, 0xa04a2a, 0x3a2412, 0xc8a070];
    for (let i = 0; i < NH; i++) { let x, z; do { x = -70 + r() * 85; z = -5 + r() * 15.5; } while ((Math.abs(x - 1) < 3 && z < 0) || (Math.abs(x + 10) < 2.2 && Math.abs(z + 1) < 2)); HEADS.push({ x, z, s: 0.9 + r() * 0.25, ph: r() * 6, tw: 0.8 + r() * 1.6 }); headsG.setColorAt(i, new THREE.Color(skins[i % 5])); domesG.setColorAt(i, new THREE.Color(hc[i % 6]).multiplyScalar(1.6)); } }
  const eyeGeo = mergeGeometries([SP(0.035, 8, 6).translate(0.15, 0.04, -0.06), SP(0.035, 8, 6).translate(0.15, 0.04, 0.06)]); const eyesG = new THREE.InstancedMesh(eyeGeo, new THREE.MeshBasicMaterial({ color: 0x111111 }), NH); eyesG.visible = false; S.add(eyesG);
  headsG.castShadow = domesG.castShadow = true; S.add(headsG, domesG);

  // ---------------- helpers ----------------
  function walkPose(Q, t, on, sp = 7) { const s = Math.sin(t * sp) * on; Q.legL.rotation.set(0.6 * s, 0, 0); Q.legR.rotation.set(-0.6 * s, 0, 0); Q.armL.rotation.set(-0.5 * s, 0, -0.08); Q.armR.rotation.set(0.5 * s, 0, 0.08); Q.group.position.y += Math.abs(Math.sin(t * sp)) * 0.05 * on; }
  function sit(Q, x, z, ry = 0) { Q.group.position.set(x, SEAT - 0.805, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.12); Q.armR.rotation.set(-0.5, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); }
  function stand0(Q, x, z, ry = 0, y = SW) { Q.group.position.set(x, y, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); }
  const seaNew = (n) => n < 22.5 ? 0 : 0.2 * smooth(22.55, 23.3, n) + 1.12 * smooth(25.8, 26.6, n) + 13.0 * smooth(29.5, 32.0, n) + 0.25 * smooth(32.0, TOT, n);
  const seaLevel = (t) => t < SEA0 ? 0 : lerp(0, 1.32, smooth(SEA0, SEA0 + 2.2, t)) + 0.04 * smooth(SEA0 + 2.2, TOT, t);
  const zoomAt = (t) => smooth(T.stare - 0.05, T.stare + 0.12, t) * (1 - smooth(T.w9 - 0.25, T.w9 - 0.05, t)); // silent Mittens stare (comment moment)
  const fluffR = (t) => t < 20.75 ? 0 : lerp(0.15, 0.95, easeOut(clamp((t - 20.75) / 0.6))) + 0.12 * smooth(21.4, 30, t);

  // ---------------- update ----------------
  function update(tv0) {
    // ★★ opening: hold the end state, then rewind
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.25; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    NT = tt; const out = updateS(oldT(tt)); out.tn = tt; out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.24, contrast: 1.05, voff: 0, bloom: 0.25, bloomThreshold: 0.9, vignette: 0.34, dof: 0 };
    const L = minAt(NT); out.L = L;
    const sl = seaNew(NT); const inSea = NT >= 22.5; const YEAR = NT >= 29.5; const lift = Math.max(0, sl - 1.32);
    // ---------- you ----------
    const stage = tt < 12.5 ? 'sit' : tt < 18.9 ? 'walk' : 'tow';
    let hx = 0, hz = CHZ, hy = 0; let ground;
    const spill = [new THREE.Vector3(-0.55, SW + 0.01, -4.25), new THREE.Vector3(-1.0, SW + 0.01, -3.0), new THREE.Vector3(-1.3, SW + 0.01, -2.15), new THREE.Vector3(-1.6, 0.01, -1.65), new THREE.Vector3(-4, 0.01, -1.6), new THREE.Vector3(-30, 0.01, -1.62), new THREE.Vector3(-120, 0.01, -1.6)];
    if (stage === 'sit') {
      sit(P, 0, CHZ, 0); P.armL.rotation.set(-0.9, 0, -0.35); P.armR.rotation.set(-0.9, 0, 0.35);
      const sh = tt < 4.15 ? { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0, 0.3] } : tt < 4.9 ? { brows: 'up', eyes: 1.45, mouth: 'o', look: [0, 0.6] } : tt < 9.2 ? { brows: 'worried', eyes: 1.3, mouth: 'open', open: 1.1, look: [-0.4, 0.4] } : { brows: 'worried', eyes: 1.2, mouth: 'grit', look: [-0.8, 0] };
      if (tt > 4.15 && tt < 9.2) { P.headPivot.rotation.set(-0.15, 0, 0); P.armL.rotation.set(-2.4, 0, -0.5); P.armR.rotation.set(-2.4, 0, 0.5); }
      setFace(P, sh); life(P, tt, 0.6);
      ground = [new THREE.Vector3(0, SW + 0.02, CHZ - 0.55), ...spill];
    } else if (stage === 'walk') {
      const u = smooth(12.5, 13.2, tt); hx = lerp(0, 0.9, u) + Math.max(0, tt - 13.2) * 0.95; hz = lerp(CHZ, -3.0, u);
      stand0(P, hx, hz, Math.PI / 2); walkPose(P, tt, smooth(12.9, 13.3, tt) * (1 - smooth(17.6, 18.0, tt)), 6.5);
      if (tt > 17.9) { P.headPivot.rotation.set(0, -0.8, 0); }
      setFace(P, tt < 15.5 ? { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.3, 0] } : tt < 17.9 ? { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [0, 0] } : { brows: 'up', eyes: 1.4, mouth: 'o', look: [-0.6, 0] }); life(P, tt, 0.5);
      cape.visible = tt < 13; ground = [new THREE.Vector3(hx - 0.32, SW + 0.02, hz), new THREE.Vector3(0.5, SW + 0.02, -3.05), ...spill.slice(1)];
    } else {
      // towed: yanked over backwards (head toward the car), then slides along the road
      const hit = hitchOf(tt); const xs = 5.03 + 0.0; const fall = smooth(18.9, 19.3, tt);
      const D0 = 12.0; let headX = Math.min(xs - 0.25, hit.x + D0 - 1.2 * smooth(18.9, 20.9, tt)); const hzz = lerp(-3.0, -1.35, smooth(18.9, 19.6, tt));
      hx = headX + 1.7 * fall; hz = hzz; hy = lerp(SW, hzz > -2 ? 0.17 : SW + 0.17, fall);
      if (tt > 28.6) { // stands up for the month shot
        stand0(P, -10.5, -1.2, 0, 0); hx = -10.5; hz = -1.2; P.armL.rotation.set(-0.3, 0, -0.6); P.armR.rotation.set(-0.3, 0, 0.6); setFace(P, { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.5, 0] }); life(P, tt, 0.5);
      } else {
        P.group.position.set(hx, hy, hz); P.group.rotation.set(-Math.PI / 2 * fall, Math.PI / 2, 0); P.legL.rotation.set(0.1, 0, -0.15); P.legR.rotation.set(0.1, 0, 0.15); P.armL.rotation.set(-2.6 * fall, 0, -0.4); P.armR.rotation.set(-2.6 * fall, 0, 0.4); P.headPivot.rotation.set(0.3 * fall, 0, 0);
        setFace(P, tt < 21 ? { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0, 0.5] } : { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.6, 0.3] }); life(P, tt, 0.4);
      }
      cape.visible = false;
      ground = tt < 18.9 ? null : [hit, hit.clone().add(v.set(-0.5, 0, 0.05)), new THREE.Vector3(-120, 0.01, CARZ - 0.82)];
    }
    if (stage === 'sit') cape.visible = true;
    P.group.updateMatrixWorld(true);
    if (stage === 'tow' && tt < 28.6) { // hair: straight from the head to the car wheel, then along the road ahead of it
      if (tt < 22.5 || true) buildLocks(P, ground, Math.min(L, 95), tt, { taut: true }); }
    else if (inSea) hideLocks();
    else buildLocks(P, ground, L, tt);
    if (inSea) hideLocks();
    // your own hair cloak/tower in the month shot
    setHair(HS.hero, P, inSea ? 1 : 0, 0, 0, inSea ? 1.2 : 0, inSea ? 1.0 : 0);
    // ---------- the car ----------
    car.position.set(carX(tt), 0, CARZ); car.rotation.set(0, Math.PI, 0);
    // ---------- Mittens ----------
    let mm = 'neutral'; let mp, mry = 0, mrx = 0, ms = MS;
    if (tt < 12.5) { mp = new THREE.Vector3(0.02, SEAT + 0.2, CHZ + 0.32); mry = 0.25;
      if (tt > 4.15 && tt < 5.2) { const u = (tt - 4.15) / 1.05; mp.y += Math.sin(u * Math.PI) * 0.35; } // jumps when the hair falls on him
      mm = tt < 4.15 ? 'sleepy' : tt < 5.2 ? 'shock' : tt < 9.2 ? 'annoyed' : 'unimpressed'; }
    else if (tt < 19.3) { const u = smooth(12.4, 13.1, tt); mp = new THREE.Vector3(lerp(0.02, hx + 0.55, u), lerp(SEAT + 0.2, SW, u), lerp(CHZ + 0.32, -2.55, u)); mp.y += Math.sin(u * Math.PI) * 0.4; mry = Math.PI / 2; if (tt > 13.1) mp.x = hx + 0.55;
      MC.legs.forEach((l, i) => l.rotation.x = Math.sin(tt * 11 + i * 1.6) * 0.5 * (tt > 13.1 && tt < 17.9 ? 1 : 0)); mm = tt < 15.5 ? 'unimpressed' : tt < 17.9 ? 'smug' : 'shock';
      if (tt > 18.9) { const u2 = smooth(18.95, 19.3, tt); P.torso.getWorldPosition(tv); mp.lerp(tv.clone().add(v.set(0, 0.15, 0)), u2); mp.y += Math.sin(u2 * Math.PI) * 0.6; } }
    else { P.torso.getWorldPosition(tv); mp = tv.clone().add(v.set(0, 0.15, 0)); mry = Math.PI * 0.15; mm = tt < 20.75 ? 'happy' : tt < T.stare ? 'shock' : tt < T.w9 ? 'unimpressed' : tt < 28.8 ? 'annoyed' : 'smug';
      if (tt > 28.6) { mp = new THREE.Vector3(-7.6, 0, -3.6); } }
    MC.legs.forEach(l => { if (tt >= 19.3) l.rotation.x = 0; });
    // Mittens' fur: giant fluffball after the twist (his face stays in front)
    const fr = fluffR(tt); const fb = fr > 0.01; fluff.visible = fb;
    let fy = 0; if (fb) { const R = fr; fy = R * 0.95; fluff.scale.setScalar(R); fluff.scale.y = R * 0.92; }
    if (inSea) { mp.y = sl - 0.2; }
    mit.position.copy(mp).add(v.set(0, fb ? fy * 0.55 : 0, 0)); mit.rotation.set(mrx, mry, 0); mit.scale.setScalar(ms * (fb ? 1.25 : 1));
    if (fb) { fluff.position.copy(mp).add(v.set(-Math.sin(mry) * fr * 0.8, fy * 0.95, -Math.cos(mry) * fr * 0.8)); MC.body.visible = false; MC.tail.visible = false; MC.legs.forEach(l => l.visible = false); } else { MC.body.visible = true; MC.tail.visible = true; MC.legs.forEach(l => l.visible = true); }
    const z = zoomAt(tt); setCatFace(mit, z > 0 ? 'unimpressed' : mm, 0.3); catLife(mit, tt, z > 0 ? 0.2 : 1.1); MC.headPivot.rotation.set(0, z > 0 ? 0.15 : 0.2 * Math.sin(tt * 0.8), 0);
    // ---------- your bald friend ----------
    { const up = smooth(T.w9 + 0.05, T.w9 + 0.7, tt);
      if (up < 0.01 && !inSea) { sit(bf, 1.5, CHZ, 0); bf.armL.rotation.set(-1.1, 0.2, -0.25); bf.armR.rotation.set(-1.1, -0.2, 0.25); bf.headPivot.rotation.set(0.05, tt > 4.2 && tt < 12 ? -0.5 : 0, 0); }
      else { const tu = smooth(SEA0, SEA0 + 2.2, tt); stand0(bf, 1.5, lerp(lerp(CHZ + 0.1, CHZ + 0.55, up), -2.6, tu), Math.PI / 2 * tu); bf.headPivot.rotation.set(0, 0, 0);
        if (tt > T.w10 && !inSea) { const p = (tt - T.w10); bf.armR.rotation.set(-2.9, 0, 0.35 + 0.25 * Math.sin(p * 9)); bf.armL.rotation.set(0.05, 0, -0.1); bf.headPivot.rotation.set(-0.12, 0, 0); } else if (inSea) { bf.armL.rotation.set(-0.3, 0, -0.2); bf.armR.rotation.set(-2.8, 0, 0.3 + 0.3 * Math.sin(tt * 5)); } }
      setFace(bf, tt < 4.2 ? { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0, -0.4] } : tt < T.w9 ? { brows: 'squint', eyes: 0.8, mouth: 'smile', look: [-0.6, -0.2] } : { brows: 'up', eyes: 0.9, mouth: 'smile', look: [0.2, 0] }); life(bf, tt, 0.5);
      bf.group.updateMatrixWorld(true);
      paper.visible = up < 0.5 && !inSea; if (paper.visible) { bf.armL.userData.end.getWorldPosition(tv); bf.armR.userData.end.getWorldPosition(tv2); paper.position.copy(tv).lerp(tv2, 0.5).add(v.set(0, 0.12, 0.05)); paper.rotation.set(-0.15, 0, 0); }
      cloth.visible = tt > T.w10 && !inSea; if (cloth.visible) { bf.armR.userData.end.getWorldPosition(tv); cloth.position.copy(tv); }
      bf.head.getWorldPosition(tv); const tw = Math.pow(Math.max(0, Math.sin(tt * 2.6)), 6); const big = (tt > T.w9 + 0.6 || inSea || tt < 4.2) ? 1 : 0.4; spark.position.copy(tv).add(v.set(0.09, 0.22, 0.12)); spark.scale.setScalar((0.16 + 0.34 * tw) * big); spark.material.opacity = 0.6 + 0.4 * tw; spark.material.rotation = tt * 0.8; }
    // ---------- the barber ----------
    { const ry = tt < 20.5 ? Math.PI / 2 - 0.2 : 0.35; stand0(barber, -0.75, CHZ + 0.1, ry); if (inSea) stand0(barber, -3.2, -4.9, 0.6, SW + lift);
      const snip = tt > 9.2 && tt < 12.5 ? 1 : tt > 2.5 && tt < 4.1 ? 0.3 : 0; barber.armR.rotation.set(-1.5 - 0.25 * Math.sin(tt * 14) * snip, 0, 0.3); barber.armL.rotation.set(-1.0, 0, -0.3 - 0.2 * Math.sin(tt * 9) * snip);
      if (tt > 20.6) { barber.armR.rotation.set(-2.7, 0, 0.5); barber.armL.rotation.set(-2.7, 0, -0.5); }
      setFace(barber, tt < 4.2 ? { brows: 'neutral', eyes: 1.0, mouth: 'smile' } : tt < 9.2 ? { brows: 'up', eyes: 1.4, mouth: 'o' } : tt < 20.6 ? { brows: 'angry', eyes: 1.1, mouth: 'grit', look: [0.5, -0.3] } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.4 }); life(barber, tt, 0.6); barber.group.updateMatrixWorld(true);
      barber.armR.userData.end.getWorldPosition(tv); scissors.position.copy(tv); scissors.rotation.set(0.3, 0, 0.6); const op = 0.35 * Math.abs(Math.sin(tt * 14)) * (snip > 0.5 ? 1 : 0.2); scissors.userData.a.rotation.z = op; scissors.userData.b.rotation.z = -op; scissors.visible = !inSea; }
    // ---------- the salesman + people ----------
    stand0(sal, -4.2, -3.75, 0.25); sal.armR.rotation.set(tt > 21.2 ? -2.6 : -0.4, 0, 0.3); setFace(sal, tt < 20.6 ? { brows: 'neutral', eyes: 1, mouth: 'smile' } : { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.2 }); life(sal, tt, 0.6);
    stand0(pedA, -6.6, -4.6, 0.6); pedA.armR.rotation.set(-1.3, 0, 0.2); setFace(pedA, tt < 20.6 ? { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0, -0.6] } : { brows: 'worried', eyes: 1.4, mouth: 'o' }); life(pedA, tt, 0.6);
    stand0(pedB, 3.6, -4.7, -0.5); setFace(pedB, tt < 20.6 ? { brows: 'neutral', eyes: 1, mouth: 'flat', look: [-0.6, 0] } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.3 }); life(pedB, tt, 0.6);
    if (inSea) { stand0(sal, -4.2, -3.2, 0.25, SW + lift); stand0(pedA, -6.6, -3.4, 0.4, lift); stand0(pedB, -1.6, -4.7, -0.4, SW + lift); }
    [sal, pedA, pedB].forEach(p => p.group.updateMatrixWorld(true));
    { const g = (t0) => clamp((tt - t0) / 0.5); const pile = (t0) => tt < t0 ? 0 : 0.3 + 0.8 * smooth(t0, t0 + 6, tt);
      setHair(HS.barber, barber, g(21.1), barber.group.rotation.y, SW, pile(21.1), inSea ? 0.8 : 0.35 * g(21.1)); setHair(HS.sal, sal, g(21.25), 0.25, SW, pile(21.25), inSea ? 0.9 : 0.4 * g(21.25));
      setHair(HS.pedA, pedA, g(21.4), 0.6, SW, pile(21.4), inSea ? 0.7 : 0.3 * g(21.4)); setHair(HS.pedB, pedB, g(21.5), -0.5, SW, pile(21.5), inSea ? 1.0 : 0.3 * g(21.5)); }
    // ---------- one year: everyone you know on the barber's roof terrace, the town buried ----------
    if (YEAR) { const TY = TER.y + 0.12, tz = TER.zf - 1.1, cx = TER.cx; const kk = Math.max(0, NT - 32.3), fa = -0.8 * (0.15 * kk + 0.012 * kk * kk);
      stand0(P, cx - 0.95, tz - 0.15, Math.PI - 0.25 + fa, TY); P.armL.rotation.set(-0.3, 0, -0.5); P.armR.rotation.set(-0.3, 0, 0.5); setFace(P, { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.6, 0.1] }); life(P, NT, 0.5);
      stand0(bf, cx + 0.35, tz - 0.45, Math.PI + 0.1 + fa, TY); bf.armL.rotation.set(-0.2, 0, -0.2); bf.group.position.y += 0.16 * Math.abs(Math.sin(NT * 7)) * smooth(32, 33, NT); bf.armR.rotation.set(-2.8, 0, 0.3 + 0.5 * Math.sin(NT * 9)); setFace(bf, { brows: 'up', eyes: 0.9, mouth: 'smile', look: [0, 0] }); life(bf, NT, 0.5);
      [P, bf].forEach(p => p.group.updateMatrixWorld(true));
      setHair(HS.hero, P, 1, Math.PI - 0.25 + fa, TY, 0.8, 0.45);
      const mp2 = new THREE.Vector3(cx + 1.15, TY, tz - 0.35); const R2 = 0.62; fluff.visible = true; fluff.scale.set(R2, R2 * 0.92, R2); fluff.position.copy(mp2).add(v.set(0, R2 * 0.9, R2 * 0.55)); mit.position.copy(mp2).add(v.set(0, R2 * 0.5, -0.1)); mit.rotation.set(0, Math.PI - 0.2 + fa, 0); mit.scale.setScalar(MS * 1.1); setCatFace(mit, NT > NV.w11 ? 'smug' : 'unimpressed', 0.3); catLife(mit, NT, 1.1);
      paper.visible = false; cloth.visible = true; bf.armR.userData.end.getWorldPosition(tv); cloth.position.copy(tv);
      bf.head.getWorldPosition(tv); const tw = Math.pow(Math.max(0, Math.sin(NT * 2.6)), 6); spark.position.copy(tv).add(v.set(0.09, 0.22, -0.12)); spark.scale.setScalar(0.22 + 0.42 * tw); spark.material.opacity = 0.6 + 0.4 * tw;
    }
    // ---------- the sea ----------
    sea.visible = inSea; headsG.visible = domesG.visible = inSea && sl > 0.9; eyesG.visible = false;
    if (inSea) { sea.position.y = sl; seaT.offset.set(tt * 0.35 + Math.max(0, tt - 31) * 0.6 + Math.max(0, NT - 31) * 1.2, tt * 0.05 + Math.max(0, NT - 31) * 0.3); const a = seaGeo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = seaBase[i], zz = seaBase[i + 2]; const wa = 1 + 2.5 * smooth(31, 33, NT); a[i + 1] = wa * (0.18 * Math.sin(x * 0.35 + tt * 2.2 * wa) * Math.cos(zz * 0.6 + tt * 1.6) + 0.08 * Math.sin(x * 1.3 - tt * 3 * wa)); } seaGeo.attributes.position.needsUpdate = true; seaGeo.computeVertexNormals();
      for (let i = 0; i < NH; i++) { const h = HEADS[i]; const y = sl + 0.12 + (0.08 + 0.3 * smooth(31, 33, NT)) * Math.sin(tt * (3 + 3 * smooth(31, 33, NT)) + h.ph); m4.compose(v.set(h.x, y, h.z), q.setFromEuler(e.set(0, h.ph, 0)), sc.set(h.s, h.s, h.s)); headsG.setMatrixAt(i, m4); m4.compose(v.set(h.x, y, h.z), q.setFromEuler(e.set(0, 0.25, 0)), sc.set(h.s, h.s, h.s)); eyesG.setMatrixAt(i, m4); q.setFromEuler(e.set(0, Math.PI / 2 + (h.ph - 3) * 0.08, 0)); m4.compose(v.set(h.x, y + 0.2 * h.s, h.z), q, sc.set(h.s, 0.5 * h.s, h.s)); domesG.setMatrixAt(i, m4); }
      headsG.instanceMatrix.needsUpdate = domesG.instanceMatrix.needsUpdate = eyesG.instanceMatrix.needsUpdate = true; }
    // ---------- camera ----------
    const C = NT >= 22.5 ? camNew(NT) : camAt(tt, hx, hz); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (z > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(Math.sin(mry) * 1.5, 0.05, Math.cos(mry) * 1.5)); cam.position.lerp(fpos, z); cam.lookAt(C.look.clone().lerp(tv, z)); cam.fov = lerp(C.fov, 30, z); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    const look = C.look; const dd = cam.position.distanceTo(look);
    const shy = Math.max(8, dd * 1.4); sunL.position.copy(look).addScaledVector(sunDir, shy * 3); sunL.target.position.copy(look); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    sky.scale.setScalar(1500); sky.position.copy(cam.position);
    faceL.position.copy(cam.position).lerp(look, 0.35).add(v.set(0, 0.6, 0)); faceL.intensity = dd < 8 ? 3.2 : 1.5;
    out.scene = S; out.camera = cam; out.zoom = z;
    out.focus = YEAR ? bf.group : inSea ? P.group : z > 0.5 ? mit : (tt > 21.3 && tt < 22.3) ? sal.group : (tt > T.w9 - 0.1 && tt < SEA0) ? bf.group : inSea ? bf.group : P.group;
    out.shake = 0.05 * pulse(tt, 4.15, 0.5) + 0.06 * pulse(tt, 18.9, 0.5) + 0.03 * pulse(tt, 20.6, 0.6) + 0.02 * pulse(tt, SEA0, 1.5);
    return out;
  }
  // camera keys per shot (pos, look, fov), blended
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function camNew(n) { const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
    const d1 = { pos: V3(-9.6, 2.4, 6.2), look: V3(-9.4, 0.7, -2.4), fov: 50 }, d2 = { pos: V3(-9.2, 3.0, 7.0), look: V3(-9.0, 1.3, -2.4), fov: 50 }, d3 = { pos: V3(-8.4, 3.4, 7.6), look: V3(-8.4, 1.6, -2.4), fov: 50 };
    const cx = TER.cx, ty = TER.y, tz = TER.zf - 1.1;
    const up1 = { pos: V3(-2.5, 6.5, 9.8), look: V3(-2.0, 7.5, -6), fov: 52 }, up2 = { pos: V3(cx - 0.5, ty + 5.0, 2.0), look: V3(cx, ty + 0.5, tz), fov: 50 };
    const y1 = { pos: V3(cx - 0.2, ty + 1.75, tz - 5.0), look: V3(cx + 0.15, ty + 1.1, tz + 3), fov: 48 };
    let r = n < 25.8 ? mix(d1, d2, smooth(22.5, 25.8, n)) : n < 28.8 ? mix(d2, d3, smooth(25.8, 28.8, n)) : n < 29.6 ? mix(d3, up1, smooth(28.8, 29.45, n)) : n < 31.0 ? mix(up1, up2, smooth(29.6, 31.0, n)) : mix(up2, y1, smooth(31.0, 32.3, n));
    const k = Math.max(0, n - 32.3); if (k > 0) { const P0 = V3(cx + 0.15, ty + 1.0, tz - 0.3); r.look.lerp(P0, smooth(0, 1.2, k)); const ang = (0.15 * k + 0.012 * k * k), dx = r.pos.x - P0.x, dz = r.pos.z - P0.z; const rs = 1 - 0.2 * Math.sin(k * 1.9); r.pos.x = P0.x + rs * (dx * Math.cos(ang) - dz * Math.sin(ang)); r.pos.z = P0.z + rs * (dx * Math.sin(ang) + dz * Math.cos(ang)); r.pos.y += 0.22 * k + 0.25 * Math.sin(k * 2.2); }
    return r; }
  function camAt(tt, hx, hz) {
    const shots = [];
    // S1: the barber chair (you + Mittens on your lap; your bald friend beside you)
    const s1 = { pos: V3(0.65, 1.55, -0.2), look: V3(0.6, 1.15, CHZ), fov: 46 };
    const s1b = { pos: V3(0.9, 1.75, 0.6), look: V3(0.3, 1.0, CHZ), fov: 46 };      // reward: a bit wider to see the hair fall
    const s2 = { pos: V3(2.6, 2.6, 2.4), look: V3(-0.9, 0.8, -3.1), fov: 48 };      // the 30-m spill down the gutter, barber snipping
    const walk = { pos: V3(hx + 2.3, 1.8, -0.2), look: V3(hx + 0.15, 1.0, -3.0), fov: 46 };
    const walkWide = { pos: V3(hx + 3.6, 2.5, -1.7), look: V3(hx - 3, 0.7, -3.0), fov: 50 };
    const tow = { pos: V3(hx + 2.6, 2.2, -0.5), look: V3(hx - 7.5, 0.3, -1.1), fov: 48 };
    const twist = { pos: V3(hx - 0.4, 1.9, 2.9), look: V3(hx - 2.2, 0.6, -1.4), fov: 48 }; const twistB = { pos: V3(-4.6, 1.95, 0.9), look: V3(-5.0, 1.15, -4.2), fov: 48 };
    const bald = { pos: V3(2.2, 1.95, -0.3), look: V3(1.3, 1.3, CHZ + 0.3), fov: 46 };
    const end1 = { pos: V3(3.6, 2.4, -0.6), look: V3(0.0, 1.4, -3.0), fov: 48 };
    const end2 = { pos: V3(4.1, 2.55, -1.8), look: V3(-4.5, 2.3, -4.8), fov: 50 };
    const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
    if (tt < 9.2) return mix(s1, s1b, smooth(3.9, 4.6, tt));
    if (tt < 12.4) return mix(s1b, s2, smooth(9.2, 10.4, tt));
    if (tt < 15.4) return mix(s2, walk, smooth(12.3, 13.4, tt));
    if (tt < 18.9) return mix(walk, walkWide, smooth(15.5, 16.6, tt) * (1 - smooth(18.2, 18.9, tt)));
    if (tt < 20.5) return mix(walk, tow, smooth(18.85, 19.3, tt));
    if (tt < 22.3) return mix(mix(tow, twist, smooth(20.45, 20.75, tt)), twistB, smooth(21.15, 21.55, tt)); if (tt < T.w9) return mix(twistB, twist, smooth(22.2, 22.4, tt));
    if (tt < SEA0 - 0.2) return mix(twist, bald, smooth(T.w9 - 0.05, T.w9 + 0.12, tt));
    const u = smooth(SEA0 - 0.2, SEA0 + 2.4, tt); const a = mix(bald, end1, u); const r = mix(a, end2, smooth(SEA0 + 2.4, 33.5, tt)); const k = Math.max(0, tt - 32.0); r.pos.add(V3(0.62 * k, 0.32 * k, 0.2 * k)); r.look.add(V3(0, -0.06 * k, 0)); return r;
  }

  // ---------------- HUD: title, rewind tag, counter, bubbles (captions are burned in as big word-by-word ASS) ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 700) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0], clamp(p[1], minY, 1650), txt, t - a, { dur: b - a, size }); };
  const fmtL = (x) => x < 1 ? `${Math.round(x * 100)} cm` : x < 1000 ? `${Math.round(x)} m` : `${(x / 1000).toFixed(1)} km`;
  const fmtT = (m) => m < 60 ? `MINUTE ${Math.max(0, Math.floor(m + 1e-6))}` : m < 1440 ? `HOUR ${Math.floor(m / 60)}` : `DAY ${Math.floor(m / 1440)}`;
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF YOUR HAIR GREW', size: 80 }, { text: 'ONE METRE EVERY MINUTE?', size: 84, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.55, y: 0.1 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    if (t > 2.6 && st.zoom < 0.3) { const L = st.L; drawSideCounter(ctx, W, 1920, { label: 'YOUR HAIR', value: fmtL(L), note: fmtT(L), y: 1920 * 0.25 }); }
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera; if (st.tn >= 22.5) return;
    bubAt(ctx, barber.head, camO, 'SIT STILL!', tt, 10.0, 11.6, 40, 0.35);
    bubAt(ctx, sal.head, camO, 'COMBS! €5!', tt, 21.3, 22.3, 38, 0.4);
    bubAt(ctx, bf.head, camO, 'NOT MY PROBLEM.', tt, 6.9, 8.6, 34, 0.35);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
