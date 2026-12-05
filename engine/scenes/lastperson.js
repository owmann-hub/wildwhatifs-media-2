import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, softTex, setFace, life, drawTitleTimed, drawBubble, drawSideCounter, drawTeaser, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Dec 5 episode: "What if you were the last person on Earth?"  TYPE TIME-LAPSE (plan_december 'last-person').
// One place: YOUR STREET (a couch dragged into the middle of the road, the pizzeria next to your front door). Counter = time alone.
// ★★ opening: frame 0 = the END STATE (year 20: the street is a forest, you on the couch with a beard to your belly, Mittens on the
// backrest, a deer at the pizzeria), title on screen + spoken, 1.4 s hold, then ◀◀ REWIND to the morning everyone vanished.
// Steps: hour 1 free pizza (tower of boxes, LIVE 0 viewers) -> day 2 lights out -> day 3 freezers stop: all the ice cream ->
// day 5 TWIST a phone rings: SHOUT 'SOMEONE'S ALIVE!' -> it's your alarm for work (Mittens stare) -> month 2 grass to your knees
// -> year 1 wild boars eat your pizza boxes -> year 5 trees through the road -> year 20 the street is a forest -> 'twenty years late for work'.
// Cast (new): THE BOARS (a mother + two piglets), THE DEER. Mittens in every shot.
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 38.6; export { TOT };
const HOLD = 1.4, RW = 2.6;
// narration starts (match the cue)
const V = { w1: 2.7, w2: 5.3, w3: 8.6, w4: 12.4, w5: 16.3, w5s: 18.0, w6: 19.3, stare: 20.95, w7: 22.2, w8: 25.2, w9: 28.6, w10: 31.6, w11: 34.4, w12: 36.6 };
const LOFF = 11.0; // "Lights out."
// story time in days, keyed to video time (log-interpolated in the jumps so the counter rolls)
const DK = [[2.6, 0.001], [5.0, 0.012], [5.25, 0.02], [8.3, 0.04], [8.6, 1.70], [12.1, 1.80], [12.4, 2.4], [16.0, 2.6], [16.3, 4.3], [21.95, 4.5], [22.25, 44], [24.9, 52], [25.2, 372], [28.3, 420], [28.6, 1830], [31.3, 1900], [31.6, 7310], [TOT, 8150]];
function daysAt(t) { if (t <= DK[0][0]) return DK[0][1]; for (let i = 1; i < DK.length; i++) if (t <= DK[i][0]) { const [a, la] = DK[i - 1], [b, lb] = DK[i]; const u = (t - a) / (b - a); return Math.exp(lerp(Math.log(la), Math.log(lb), u)); } return DK[DK.length - 1][1]; }
function fmtD(d) { if (d < 1) return `HOUR ${Math.floor(d * 24) + 1}`; if (d < 30.4) return `DAY ${Math.floor(d) + 1}`; if (d < 365) return `MONTH ${Math.floor(d / 30.4) + 1}`; const y = Math.floor(d / 365); return `YEAR ${y}`; }
// phases (video time)
const PH = [2.6, 5.3, 8.45, 12.25, 16.15, 22.1, 25.05, 28.45, 31.45];
function path1(t) { const u = easeOut(clamp((t - 5.3) / 2.25)); if (u < 0.75) { const k = u / 0.75; return [lerp(3.0 - 0.4, 1.55, k), lerp(-5.3, 2.5 + 0.9, k)]; } const k = (u - 0.75) / 0.25; return [lerp(1.55, -0.42, k), 2.5 + 0.9]; }
const phaseOf = (t) => { let p = 0; for (let i = 0; i < PH.length; i++) if (t >= PH[i]) p = i; return p; };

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
  await document.fonts.ready;

  // ---------------- scene, light ----------------
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 3000);
  const sky = makeSkyDome(THREE, 0x4a8ad8, 0xffcf9a, [-0.5, 0.3, 0.8]); S.add(sky);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x8a7060, 1.0); S.add(hemi);
  const sunDir = new THREE.Vector3(-0.5, 0.48, 0.72).normalize();
  const sunL = new THREE.DirectionalLight(0xffd29a, 2.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; sunL.shadow.radius = 3; S.add(sunL, sunL.target);
  const faceL = new THREE.PointLight(0xffe0c0, 3.5, 7, 1.4); S.add(faceL);
  const lanternL = new THREE.PointLight(0xffb060, 0, 9, 1.3); S.add(lanternL);
  S.fog = new THREE.Fog(0xffcf9a, 40, 260);
  const SW = 0.15;

  // ---------------- ground: cobbled road + sidewalks ----------------
  const cobT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7d7064'; c.fillRect(0, 0, w, h); const r = rng(19); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const x = i * 32 + (j % 2) * 16 - 16, y = j * 32; const k = 140 + r() * 55; c.fillStyle = `rgb(${k},${k * 0.92},${k * 0.82})`; c.beginPath(); c.roundRect(x + 2, y + 2, 28, 28, 8); c.fill(); } });
  cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(100, 50);
  const roadM = new THREE.MeshStandardMaterial({ map: cobT, roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), roadM); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'street'; S.add(ground);
  // the green that takes over the road (a large mossy plane whose opacity grows)
  const mossT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4f7a30'; c.fillRect(0, 0, w, h); const r = rng(23); for (let i = 0; i < 1800; i++) { c.fillStyle = r() > 0.5 ? '#6a9a3a' : '#3f6a28'; c.globalAlpha = 0.6; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); c.fill(); } });
  mossT.wrapS = mossT.wrapT = THREE.RepeatWrapping; mossT.repeat.set(60, 30);
  const moss = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ map: mossT, roughness: 1, transparent: true, opacity: 0, depthWrite: false })); moss.rotation.x = -Math.PI / 2; moss.position.y = SW + 0.012; moss.receiveShadow = true; S.add(moss);
  const swT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d8ccb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8aa94'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  swT.wrapS = swT.wrapT = THREE.RepeatWrapping; swT.repeat.set(200, 2);
  for (const zc of [-4.0, 10.0]) { const sw = new THREE.Mesh(BX(400, SW, 4.0), [M(0xc8bca8, 0.9), M(0xc8bca8, 0.9), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.85 }), M(0xc8bca8, 0.9), M(0xb8ac98, 0.9), M(0xb8ac98, 0.9)]); sw.position.set(0, SW / 2, zc); sw.receiveShadow = true; sw.name = 'sidewalk'; S.add(sw); }

  // ---------------- town houses: near row (fronts at z = -6, facing +z) + far row (fronts at z = 12) ----------------
  const shopNames = ['LIBRERIA', 'FIORI', 'FERRAMENTA', 'OTTICA', 'BICI', 'VINI', 'SARTO', 'FOTO', 'DOLCI', 'TABACCHI', 'PANE', 'MODA'];
  const signTex = (txt, bg, fg = '#fff8e8', w0 = 256) => canvasTex(w0, 48, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `800 30px ${FS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 2); });
  const litWin = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.2, metalness: 0.2, emissive: 0xffc070, emissiveIntensity: 0 });
  const signs = []; // emissive shop signs
  const ivyT = canvasTex(256, 512, (c, w, h) => { const r = rng(31); for (let i = 0; i < 1500; i++) { const x = r() * w, y = h * (1 - Math.pow(r(), 0.7)), rr = 5 + r() * 12; c.fillStyle = ['#3f7a2a', '#4f8f34', '#2f6420', '#5fa040'][Math.floor(r() * 4)]; c.globalAlpha = 0.95; c.beginPath(); c.ellipse(x, y, rr, rr * 0.7, r() * 3, 0, 7); c.fill(); } });
  const ivyM = new THREE.MeshStandardMaterial({ map: ivyT, transparent: true, alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide });
  const IVY = []; const BROKEN = [];
  const brokenM = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9 });
  function row(seed, skip, far = false) { const G = new THREE.Group(); const B = Builder(); const R = rng(seed);
    const walls = [0xf2d6a8, 0xe9b48e, 0xf6cfc0, 0xdfe3c8, 0xf8ead0, 0xe8a47a, 0xf0c27a, 0xcfe0e8].map(c => M(c, 0.85)), roofs = [0xb5523a, 0xa85a40, 0x9a4a36].map(c => M(c, 0.75));
    const glass = M(0x3a4a5a, 0.15, 0.3), frame = M(0xf8f4ec, 0.6), shut = [0x3f7a5a, 0x2f6a9a, 0x8a5a3a, 0x5a8a8a].map(c => M(c, 0.7)), corn = M(0xfff4e0, 0.7), iron = M(0x2a2a30, 0.5, 0.4);
    const xs = []; let x = -90; while (x < 90) { const w = 4.5 + R() * 4; xs.push([x, x + w]); x += w; }
    const shops = [];
    xs.forEach(([x0, x1], hi) => { const w = x1 - x0, cx = (x0 + x1) / 2; const fl = 3 + Math.floor(R() * 3); const fh = 3.1, h = fl * fh + 0.6; const wm = walls[Math.floor(R() * walls.length)]; const zf = -6 - (hi % 3 === 1 ? 0.25 : 0);
      B.add(BX(w - 0.05, h, 8), wm, cx, h / 2, zf - 4); B.add(BX(w + 0.1, 0.35, 0.5), corn, cx, h - 0.1, zf + 0.1); B.add(BX(w + 0.1, 0.18, 0.25), corn, cx, fh + 0.2, zf + 0.05);
      B.add(BX(w, 1.6, 7), roofs[hi % 3], cx, h + 0.55, zf - 3.6, -0.32, 0, 0);
      const nw = Math.max(1, Math.floor(w / 2.1)); for (let f = 1; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = x0 + (i + 0.5) * w / nw, wy = f * fh + 1.5; const lit = (hi * 7 + f * 3 + i) % 3 === 0;
        B.add(BX(0.85, 1.4, 0.06), lit ? litWin : glass, wx, wy, zf + 0.02); B.add(BX(1.0, 0.1, 0.14), frame, wx, wy - 0.75, zf + 0.07); const sm = shut[(hi + f) % shut.length]; B.add(BX(0.42, 1.4, 0.05), sm, wx - 0.66, wy, zf + 0.04); B.add(BX(0.42, 1.4, 0.05), sm, wx + 0.66, wy, zf + 0.04);
        if ((hi + f + i) % 4 === 1 && Math.abs(cx) < 30) BROKEN.push([far, wx, wy, zf]);
        if ((hi + f + i) % 3 === 0) { B.add(BX(1.3, 0.1, 0.6), corn, wx, wy - 0.8, zf + 0.3); B.add(BX(1.3, 0.04, 0.04), iron, wx, wy - 0.1, zf + 0.58); for (let k = 0; k < 6; k++) B.add(BX(0.025, 0.7, 0.025), iron, wx - 0.6 + k * 0.24, wy - 0.42, zf + 0.58); B.add(SP(0.16, 8, 6), M(0x4a8a3a, 0.8), wx - 0.45, wy - 0.6, zf + 0.35); B.add(SP(0.08, 8, 6), M(0xe04a6a, 0.7), wx - 0.4, wy - 0.48, zf + 0.42); } }
      if (!skip(x0, x1)) { B.add(BX(Math.min(2.4, w * 0.45), 1.9, 0.06), litWin, cx - w * 0.18, 1.35, zf + 0.02); B.add(BX(1.0, 2.2, 0.06), M(0x6a3a2a, 0.6), cx + w * 0.28, 1.1, zf + 0.02); shops.push([cx, w, zf, hi]); }
      if (Math.abs(cx) < 40) IVY.push([far, cx, w, h, zf, R()]); });
    B.build(G);
    shops.forEach(([cx, w, zf, hi]) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6, w * 0.5), 0.46), new THREE.MeshStandardMaterial({ map: signTex(shopNames[(hi + seed) % shopNames.length], ['#2f5a4a', '#7a2a2a', '#2a3a6a', '#5a3a6a'][hi % 4]), roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0 })); s.material.emissiveMap = s.material.map; s.position.set(cx - w * 0.18, 2.6, zf + 0.05); G.add(s); signs.push(s.material);
      const aw = new THREE.Mesh(BX(Math.min(2.8, w * 0.5), 0.06, 1.1), M([0xd8463a, 0x2f7a5a, 0x2f5aa0, 0xe8a02a][hi % 4], 0.8)); aw.position.set(cx - w * 0.18, 2.35, zf + 0.55); aw.rotation.x = 0.28; aw.castShadow = true; G.add(aw); });
    return G; }
  // near row: leave room for your door (x -3.6..-1.4) and the pizzeria (x 1.0..5.0)
  S.add(row(5, (x0, x1) => x1 > -4.2 && x0 < 5.6));
  { const far = row(12, () => false, true); far.rotation.y = Math.PI; far.position.z = 6; S.add(far); }
  // your front door + the pizzeria
  const PZX = 3.0, DOORX = -2.5;
  { const B = Builder(); const door = M(0x2f5ab0, 0.5), frame = M(0xf8f4ec, 0.6), gold = M(0xd8b060, 0.35, 0.6), glass = litWin, wood = M(0x5a2a1a, 0.6);
    B.add(BX(1.2, 2.3, 0.08), door, DOORX, 1.15 + SW * 0, -5.97); B.add(BX(1.4, 0.12, 0.14), frame, DOORX, 2.36, -5.93); B.add(SP(0.04, 8, 6), gold, DOORX + 0.42, 1.15, -5.9); B.add(BX(0.6, 0.12, 0.3), M(0xc8bca8, 0.9), DOORX, 0.06, -5.8);
    B.add(BX(3.0, 2.0, 0.06), glass, PZX - 0.4, 1.3, -5.97); B.add(BX(3.2, 0.14, 0.14), wood, PZX - 0.4, 0.25, -5.93); B.add(BX(3.2, 0.14, 0.14), wood, PZX - 0.4, 2.36, -5.93); B.add(BX(1.0, 2.3, 0.08), wood, PZX + 1.6, 1.15, -5.97);
    // oven glow + counter inside
    B.add(BX(2.6, 0.9, 0.5), M(0xe8dcc8, 0.6), PZX - 0.4, 0.45, -7.0); B.add(RB(1.2, 1.0, 0.6, 0.3), M(0xb8603a, 0.8), PZX - 0.9, 1.6, -7.6);
    B.build(S); }
  const ovenM = new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: 0xff6a20, emissiveIntensity: 1.5 }); { const o = new THREE.Mesh(CY(0.3, 0.3, 0.05, 20), ovenM); o.rotation.x = Math.PI / 2; o.position.set(PZX - 0.9, 1.5, -7.28); S.add(o); }
  const pzSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.62), new THREE.MeshStandardMaterial({ map: signTex('PIZZERIA NINO', '#b8302a', '#fff4d8', 320), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 })); pzSign.material.emissiveMap = pzSign.material.map; pzSign.position.set(PZX, 2.75, -5.93); S.add(pzSign); signs.push(pzSign.material);
  const pzAwn = new THREE.Mesh(BX(3.6, 0.06, 1.3), M(0x2f7a4a, 0.8)); pzAwn.position.set(PZX, 2.45, -5.35); pzAwn.rotation.x = 0.28; pzAwn.castShadow = true; S.add(pzAwn);
  // broken windows (overlay planes) + ivy planes
  const brokenG = new THREE.Group(); S.add(brokenG);
  const crackT = canvasTex(128, 192, (c, w, h) => { c.fillStyle = '#4a5a68'; c.fillRect(0, 0, w, h); c.fillStyle = '#121418'; c.beginPath(); c.moveTo(10, 20); c.lineTo(70, 60); c.lineTo(120, 30); c.lineTo(100, 120); c.lineTo(118, 180); c.lineTo(40, 150); c.lineTo(8, 170); c.lineTo(30, 90); c.closePath(); c.fill(); });
  const crackM = new THREE.MeshStandardMaterial({ map: crackT, roughness: 0.8 });
  for (const [far, wx, wy, zf] of BROKEN) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.41), crackM); if (far) { p.position.set(-wx, wy, 6 - (zf + 0.06)); p.rotation.y = Math.PI; } else p.position.set(wx, wy, zf + 0.06); brokenG.add(p); }
  const ivyG = new THREE.Group(); S.add(ivyG); const ivyList = [];
  for (const [far, cx, w, h, zf, r] of IVY) { const n = 2; for (let k = 0; k < n; k++) { const pw = w * (0.35 + r * 0.3), ph = h * (0.6 + 0.4 * ((r * 7 + k) % 1)); const p = new THREE.Mesh(new THREE.PlaneGeometry(pw, 1), ivyM); const x = cx + (k ? 0.28 : -0.25) * w; const z = zf + 0.16 + k * 0.01;
      if (far) { p.position.set(-x, 0, 6 - z); p.rotation.y = Math.PI; } else p.position.set(x, 0, z); p.userData.h = ph; p.userData.d0 = 900 + r * 1500 + k * 400; ivyG.add(p); ivyList.push(p); } }

  // ---------------- street lamps (lit on the evening of day 2 until the power goes) ----------------
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffd080, emissiveIntensity: 0 });
  const LAMPS = [[-8, -2.5], [6.5, -2.5], [-20, -2.5], [19, -2.5], [-9, 8.5], [12, 8.5], [-1.3, -2.5]];
  const glows = [];
  { const B = Builder(); for (const [x, z] of LAMPS) { B.add(CY(0.06, 0.08, 3.8, 8), M(0x2a2a30, 0.5, 0.4), x, 1.9, z); B.add(BX(0.5, 0.06, 0.06), M(0x2a2a30, 0.5, 0.4), x, 3.8, z + (z < 0 ? 0.22 : -0.22)); B.add(CY(0.18, 0.12, 0.2, 10), M(0x2a2a30, 0.5, 0.4), x, 3.72, z + (z < 0 ? 0.45 : -0.45)); } B.build(S); }
  for (const [x, z] of LAMPS) { const b = new THREE.Mesh(SP(0.11, 10, 8), bulbM); b.position.set(x, 3.6, z + (z < 0 ? 0.45 : -0.45)); S.add(b); const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); g.scale.setScalar(2.4); g.position.copy(b.position); S.add(g); glows.push([g, x]); }

  // ---------------- parked cars (doors left open), a bike on the road ----------------
  const cars = [];
  function mkCar(col) { const g = new THREE.Group(); const body = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.2 }); const B = Builder(); const glass = M(0x2a3a4a, 0.1, 0.4), chrome = M(0xdadada, 0.25, 0.8);
    B.add(RB(4.0, 0.75, 1.75, 0.3), body, 0, 0.68, 0); B.add(RB(2.2, 0.7, 1.6, 0.3), body, 0.2, 1.3, 0); B.add(BX(2.0, 0.5, 1.62), glass, 0.2, 1.33, 0);
    B.add(BX(0.08, 0.14, 0.4), M(0xfff2c4), -2.0, 0.78, -0.55); B.add(BX(0.08, 0.14, 0.4), M(0xfff2c4), -2.0, 0.78, 0.55); B.add(BX(0.08, 0.12, 0.35), M(0xd02a2a), 2.0, 0.8, -0.6); B.add(BX(0.08, 0.12, 0.35), M(0xd02a2a), 2.0, 0.8, 0.6); B.build(g);
    const door = new THREE.Group(); const dm = new THREE.Mesh(RB(1.1, 0.95, 0.08, 0.04), body); dm.position.set(-0.55, 0, 0); door.add(dm); door.position.set(0.85, 0.85, 0.88); door.rotation.y = 0.9; g.add(door);
    const wheels = []; for (const x of [-1.3, 1.3]) for (const z of [-0.82, 0.82]) { const w = new THREE.Group(); const ty = new THREE.Mesh(CY(0.34, 0.34, 0.24, 18), M(0x1a1a1a, 0.8)); ty.rotation.x = Math.PI / 2; const hb = new THREE.Mesh(CY(0.18, 0.18, 0.26, 12), chrome); hb.rotation.x = Math.PI / 2; w.add(ty, hb); w.position.set(x, 0.34, z); g.add(w); wheels.push(w); }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.userData = { body, wheels, col: new THREE.Color(col) }; return g; }
  { const c1 = mkCar(0xd8342c); c1.position.set(-7.5, 0, -1.0); S.add(c1); cars.push(c1); const c2 = mkCar(0x2d6fd6); c2.position.set(7.8, 0, -1.0); c2.rotation.y = Math.PI; S.add(c2); cars.push(c2); const c3 = mkCar(0xe0b84a); c3.position.set(-4.0, 0, 7.0); c3.rotation.y = Math.PI; S.add(c3); cars.push(c3); }
  const rustC = new THREE.Color(0x8a4a2a);
  { const B = Builder(); const fr = M(0x2a8ab0, 0.4, 0.3), tyre = M(0x1a1a1a, 0.8); const tor = new THREE.TorusGeometry(0.33, 0.035, 8, 24); B.add(tor, tyre, -0.55, 0.035, 0, Math.PI / 2); B.add(tor, tyre, 0.55, 0.035, 0, Math.PI / 2); B.add(BX(1.1, 0.04, 0.05), fr, 0, 0.04, 0, 0, 0.0); B.add(BX(0.05, 0.04, 0.5), fr, 0.5, 0.04, 0); const bk = new THREE.Group(); B.build(bk); bk.position.set(-3.2, 0, 4.6); bk.rotation.y = 0.5; S.add(bk); }

  // ---------------- the couch in the middle of the road (faces +z) ----------------
  const CZ = 2.5, SEAT = 0.46;
  const couchM = new THREE.MeshStandardMaterial({ color: 0x2f8a8a, roughness: 0.8 }); const couchC0 = new THREE.Color(0x2f8a8a), couchC1 = new THREE.Color(0x6a7a5a);
  const couch = new THREE.Group(); { const B = Builder(); B.add(RB(2.2, 0.28, 0.95, 0.1), couchM, 0, 0.24, CZ); B.add(RB(0.98, 0.14, 0.8, 0.07), couchM, -0.52, SEAT - 0.07, CZ + 0.05); B.add(RB(0.98, 0.14, 0.8, 0.07), couchM, 0.52, SEAT - 0.07, CZ + 0.05);
    B.add(RB(2.2, 0.62, 0.26, 0.11), couchM, 0, 0.62, CZ - 0.36); for (const s of [-1, 1]) B.add(RB(0.24, 0.55, 0.95, 0.1), couchM, s * 1.0, 0.4, CZ);
    for (const x of [-0.95, 0.95]) for (const z of [CZ - 0.38, CZ + 0.38]) B.add(CY(0.04, 0.03, 0.1, 8), M(0x3a2a1a, 0.6), x, 0.05, z); B.build(couch); } S.add(couch);
  couch.traverse(o => { if (o.isMesh) o.name = 'couch'; });
  // lantern (night of day 2), on the ground right of the couch
  const lantern = new THREE.Group(); { const B = Builder(); B.add(CY(0.12, 0.14, 0.05, 12), M(0x2a2a30, 0.5, 0.4), 0, 0.025, 0); B.add(CY(0.1, 0.12, 0.04, 12), M(0x2a2a30, 0.5, 0.4), 0, 0.34, 0); B.add(new THREE.TorusGeometry(0.07, 0.01, 6, 12, Math.PI), M(0x2a2a30, 0.5, 0.4), 0, 0.37, 0); B.build(lantern);
    const gl = new THREE.Mesh(CY(0.09, 0.09, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffb050, emissiveIntensity: 2.0, transparent: true, opacity: 0.9 })); gl.position.y = 0.19; lantern.add(gl);
    const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, fog: false })); lg.scale.setScalar(0.7); lg.position.y = 0.2; lantern.add(lg); }
  lantern.position.set(-1.5, 0, CZ + 0.6); S.add(lantern);

  // ---------------- pizza boxes ----------------
  const boxT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e8d2a8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8302a'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 38, 0, 7); c.stroke(); c.fillStyle = '#b8302a'; c.font = `900 22px ${FONT}`; c.textAlign = 'center'; c.fillText('NINO', 64, 72); });
  const boxM = [M(0xd8c098, 0.85), M(0xd8c098, 0.85), new THREE.MeshStandardMaterial({ map: boxT, roughness: 0.85 }), M(0xd8c098, 0.85), M(0xd8c098, 0.85), M(0xd8c098, 0.85)];
  const NB = 9; const boxes = []; for (let i = 0; i < NB; i++) { const b = new THREE.Mesh(BX(0.42, 0.055, 0.42), boxM); b.castShadow = true; S.add(b); boxes.push(b); }
  const PILE = new THREE.Vector3(1.9, 0, CZ + 1.0);
  // ---------------- ice-cream tubs ----------------
  const tubCols = [0xf4b8c8, 0xfff0c8, 0x8a5a3a, 0xb8e0a0, 0xf8d878];
  const tubs = []; { const R = rng(55); const spots = [[0.1, SEAT, CZ + 0.15], [0.28, SEAT, CZ - 0.05], [0.05, SEAT + 0.16, CZ + 0.08], [-0.95, 0.68, CZ + 0.2], [1.0, 0.68, CZ + 0.1], [1.35, 0, CZ + 0.3], [1.55, 0, CZ + 0.05], [1.45, 0.16, CZ + 0.18], [-1.4, 0, CZ + 0.35], [-1.6, 0, CZ + 0.1], [0.75, 0, CZ + 0.75], [1.2, 0, CZ + 0.9]];
    spots.forEach(([x, y, z], i) => { const g = new THREE.Group(); const b = new THREE.Mesh(CY(0.085, 0.07, 0.16, 16), M(0xf8f4ec, 0.5)); b.position.y = 0.08; const l = new THREE.Mesh(CY(0.09, 0.09, 0.025, 16), M(tubCols[i % 5], 0.5)); l.position.y = 0.17; const st = new THREE.Mesh(CY(0.086, 0.071, 0.06, 16), M(tubCols[(i + 2) % 5], 0.5)); st.position.y = 0.08; g.add(b, st, l); g.position.set(x, y, z); g.rotation.set(0, R() * 3, i > 9 ? 1.4 : 0); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); S.add(g); tubs.push(g); }); }
  const held = new THREE.Group(); { const b = new THREE.Mesh(CY(0.085, 0.07, 0.16, 16), M(0xf8f4ec, 0.5)); const i1 = new THREE.Mesh(SP(0.08, 14, 10), M(0xf4b8c8, 0.6)); i1.position.y = 0.09; i1.scale.y = 0.6; const sp = new THREE.Mesh(BX(0.02, 0.22, 0.01), M(0xd8dce0, 0.2, 0.8)); sp.position.set(0.03, 0.15, 0); sp.rotation.z = -0.3; held.add(b, i1, sp); } S.add(held);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshStandardMaterial({ color: 0xf8d0d8, roughness: 0.15, transparent: true, opacity: 0 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(1.3, 0.01, CZ + 0.45); puddle.scale.set(1.4, 0.8, 1); S.add(puddle);
  // phone
  const phoneScrM = new THREE.MeshStandardMaterial({ color: 0x223, emissive: 0x8ad0ff, emissiveIntensity: 0.6 });
  const phone = new THREE.Group(); { const b = new THREE.Mesh(RB(0.075, 0.15, 0.012, 0.012), M(0x1a1a1a, 0.3)); const s = new THREE.Mesh(BX(0.064, 0.13, 0.002), phoneScrM); s.position.z = 0.007; phone.add(b, s); } S.add(phone);

  // ---------------- grass (instanced clumps) ----------------
  const bladeG = (() => { const gs = []; const R = rng(3); for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(0.035, 1, 4); g.translate(0, 0.5, 0); g.rotateZ((R() - 0.5) * 0.5); g.rotateX((R() - 0.5) * 0.5); g.translate((R() - 0.5) * 0.18, 0, (R() - 0.5) * 0.18); gs.push(g.toNonIndexed()); } return mergeGeometries(gs); })();
  const NG = 2000; const grass = new THREE.InstancedMesh(bladeG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), NG); grass.castShadow = false; grass.receiveShadow = true; grass.frustumCulled = false; S.add(grass);
  const GP = []; { const R = rng(71); const col = new THREE.Color(); let n = 0; while (n < NG) { const x = (R() - 0.5) * 24, z = -5.8 + R() * 17.5; if (Math.abs(x) < 1.35 && z > CZ - 0.6 && z < CZ + 0.55) continue; if (Math.abs(x - 0.8) < 1.2 && z > 5.4) continue; if (z > -5.8 && z < -5.0 && Math.abs(x - DOORX) < 0.8) continue;
      GP.push([x, z, 0.7 + R() * 0.6, R() * 6.28, R()]); grass.setColorAt(n, col.setHSL(0.24 + R() * 0.06, 0.55, 0.3 + R() * 0.12)); n++; } }
  // ---------------- trees (grow from year 1) ----------------
  const TREES = [[-5.6, -3.1, 1.1], [4.9, -3.3, 1.0], [-2.3, 0.4, 0.95], [2.9, 0.6, 1.15], [-7.2, 4.6, 1.05], [6.8, 4.2, 0.9], [-7.5, 10.3, 1.2], [8.0, 10.0, 1.1], [-10.5, -1.0, 1.2], [10.5, 1.2, 1.0], [0.4, -1.4, 0.8], [-12, 7, 1.1], [12.5, 8.5, 1.2], [-4.6, 6.4, 0.9], [8.8, -3.2, 1.1], [-9.0, -3.5, 0.9]];
  const treeObjs = TREES.map(([x, z, s], i) => { const g = new THREE.Group(); const B = Builder(); const bark = M(0x6a4a2e, 0.85); const lf = [M(0x4f9a3a, 0.85), M(0x3f8a32, 0.85), M(0x62aa44, 0.85)];
    B.add(CY(0.06, 0.1, 1, 8), bark, 0, 0.5, 0); B.add(SP(0.34, 14, 10), lf[i % 3], 0, 1.0, 0); B.add(SP(0.26, 12, 10), lf[(i + 1) % 3], 0.17, 0.88, 0.1); B.add(SP(0.24, 12, 10), lf[(i + 2) % 3], -0.15, 0.85, -0.08); B.add(SP(0.22, 12, 10), lf[i % 3], 0.02, 1.2, 0.05);
    B.build(g); g.position.set(x, 0, z); g.rotation.y = i * 1.3; g.userData.s = s; g.traverse(o => { if (o.isMesh) o.name = 'tree'; }); S.add(g); return g; });
  // cracks in the road (dark lines that widen)
  const crackRoadT = canvasTex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#2a2520'; c.lineCap = 'round'; const r = rng(91); for (let k = 0; k < 14; k++) { let x = r() * w, y = r() * h; c.lineWidth = 2 + r() * 4; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } });
  const cracks = new THREE.Mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshStandardMaterial({ map: crackRoadT, transparent: true, opacity: 0, depthWrite: false, roughness: 1 })); cracks.rotation.x = -Math.PI / 2; cracks.position.set(0, 0.006, 3); S.add(cracks);

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0x5a8ad8, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' }); P.group.rotation.order = 'YXZ'; S.add(P.group);
  // pyjama stripes on your shirt
  P.mats.shirt.map = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#6a9ae0'; c.fillRect(0, 0, w, h); c.fillStyle = '#dfe9fa'; for (let i = 0; i < 4; i++) c.fillRect(i * 16, 0, 6, h); }); P.mats.shirt.color.set(0xffffff); P.mats.shirt.needsUpdate = true;
  const beardM = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.85 });
  const beard = new THREE.Group(); { const b = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1, 18, 1, false), beardM); b.rotation.x = Math.PI; b.position.y = -0.5; b.scale.z = 0.55; beard.add(b); const jaw = new THREE.Mesh(SP(0.16, 20, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), beardM); jaw.scale.set(1.02, 0.7, 1.0); jaw.position.set(0, 0.11, -0.01); beard.userData.jaw = jaw; beard.userData.cone = b; }
  const beardRoot = new THREE.Group(); beardRoot.position.set(0, 0.05, 0.12); P.headPivot.add(beardRoot); beardRoot.add(beard.userData.cone); P.headPivot.add(beard.userData.jaw); beard.userData.jaw.position.set(0, 0.12, 0.012);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; const MC = mit.userData.cat; S.add(mit); const MS = 0.8;
  // THE BOARS: a mother and two striped piglets
  function mkBoar(s, striped) { const g = new THREE.Group(); const fur = M(striped ? 0x8a6040 : 0x4a3a2e, 0.95); const dark = M(0x2a1e16, 0.9);
    const body = new THREE.Mesh(SP(0.4, 20, 14), fur); body.scale.set(0.75, 0.72, 1.25); body.position.y = 0.55; g.add(body);
    const head = new THREE.Group(); head.position.set(0, 0.6, 0.48); g.add(head); const hm = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 16), fur); hm.rotation.x = Math.PI / 2 + 0.25; hm.position.z = 0.2; head.add(hm);
    const sn = new THREE.Mesh(CY(0.07, 0.07, 0.05, 14), M(0x8a5a4a, 0.7)); sn.rotation.x = Math.PI / 2 + 0.25; sn.position.set(0, -0.06, 0.45); head.add(sn);
    for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), dark); ear.position.set(sx * 0.12, 0.14, 0.05); ear.rotation.z = -sx * 0.4; head.add(ear); const ey = new THREE.Mesh(SP(0.025, 8, 6), M(0x111111, 0.3)); ey.position.set(sx * 0.1, 0.06, 0.22); head.add(ey); if (!striped) { const tk = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.08, 6), M(0xf4efe0, 0.4)); tk.position.set(sx * 0.07, -0.08, 0.4); tk.rotation.x = -0.6; head.add(tk); } }
    if (striped) for (let k = -1; k <= 1; k++) { const st = new THREE.Mesh(BX(0.04, 0.02, 0.7), M(0xe8d2a0, 0.9)); st.position.set(k * 0.12, 0.83, 0); g.add(st); }
    const mane = new THREE.Mesh(BX(0.06, 0.12, 0.6), dark); mane.position.set(0, 0.85, 0.05); if (!striped) g.add(mane);
    const legs = []; for (const x of [-0.17, 0.17]) for (const z of [-0.3, 0.3]) { const l = new THREE.Group(); const lm = new THREE.Mesh(CY(0.05, 0.04, 0.32, 8), dark); lm.position.y = -0.16; l.add(lm); l.position.set(x, 0.33, z); g.add(l); legs.push(l); }
    g.scale.setScalar(s); g.userData = { head, legs }; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'boar'; } }); return g; }
  const boars = [mkBoar(1.0, false), mkBoar(0.45, true), mkBoar(0.42, true)]; boars.forEach(b => S.add(b));
  // THE DEER (year 20)
  const deer = new THREE.Group(); { const f = M(0xa8703e, 0.85), wh = M(0xf4ead8, 0.85), dk = M(0x2a1e16, 0.8);
    const b = new THREE.Mesh(SP(0.4, 20, 14), f); b.scale.set(0.62, 0.62, 1.3); b.position.y = 1.0; deer.add(b);
    const nk = new THREE.Mesh(CY(0.09, 0.13, 0.6, 10), f); nk.position.set(0, 1.35, 0.42); nk.rotation.x = 0.6; deer.add(nk);
    const hd = new THREE.Group(); hd.position.set(0, 1.62, 0.62); deer.add(hd); const hm = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 14), f); hm.rotation.x = Math.PI / 2 + 0.4; hm.position.z = 0.12; hd.add(hm);
    for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), f); ear.position.set(sx * 0.1, 0.1, -0.02); ear.rotation.z = -sx * 0.9; hd.add(ear); const ey = new THREE.Mesh(SP(0.025, 8, 6), M(0x111111, 0.3)); ey.position.set(sx * 0.07, 0.04, 0.1); hd.add(ey); }
    const nose = new THREE.Mesh(SP(0.03, 8, 6), dk); nose.position.set(0, -0.07, 0.3); hd.add(nose); const tl = new THREE.Mesh(SP(0.07, 8, 6), wh); tl.position.set(0, 1.1, -0.52); deer.add(tl);
    const legs = []; for (const x of [-0.13, 0.13]) for (const z of [-0.36, 0.36]) { const l = new THREE.Group(); const lm = new THREE.Mesh(CY(0.035, 0.03, 0.8, 8), f); lm.position.y = -0.4; l.add(lm); l.position.set(x, 0.82, z); deer.add(l); legs.push(l); }
    deer.userData = { hd, legs }; deer.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'deer'; } }); } S.add(deer);

  // ---------------- poses ----------------
  function sitPose(Q, x, z, ry = 0) { Q.group.position.set(x, SEAT - 0.805, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.06); Q.legR.rotation.set(-1.45, 0, 0.06); Q.armL.rotation.set(-0.5, 0, -0.12); Q.armR.rotation.set(-0.5, 0, 0.12); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function standPose(Q, x, z, ry = 0, y = 0) { Q.group.position.set(x, y, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); }
  function walkPose(Q, t, on, sp = 7) { const s = Math.sin(t * sp) * on; Q.legL.rotation.set(0.6 * s, 0, 0); Q.legR.rotation.set(-0.6 * s, 0, 0); Q.armL.rotation.set(-0.5 * s, 0, -0.08); Q.armR.rotation.set(0.5 * s, 0, 0.08); Q.group.position.y += Math.abs(Math.sin(t * sp)) * 0.05 * on; }
  const zoomM = (t) => smooth(V.stare - 0.05, V.stare + 0.12, t) * (1 - smooth(V.w7 - 0.3, V.w7 - 0.1, t));       // silent Mittens stare
  const zoomH = (t) => smooth(V.w5s - 0.05, V.w5s + 0.08, t) * (1 - smooth(V.w5s + 0.85, V.w5s + 1.05, t));     // boom zoom on your shout
  const RING0 = 16.95;

  function update(tv0) {
    let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.22, contrast: 1.05, voff: 0, bloom: 0.25, bloomThreshold: 0.9, vignette: 0.3, dof: 0 };
    const d = daysAt(tt), ph = phaseOf(tt); out.d = d; out.ph = ph; const yrs = d / 365;
    // ---------- light: golden day, except the evening of day 2 ----------
    const night = (ph === 2) ? smooth(8.45, 9.0, tt) : 0;
    const power = ph < 2 || (ph === 2 && tt < LOFF);
    const zen = new THREE.Color(0x4a8ad8).lerp(new THREE.Color(0x1a2a5a), night), hor = new THREE.Color(0xffcf9a).lerp(new THREE.Color(0xe08a6a), night * 0.8);
    if (ph === 2 && tt >= LOFF) { zen.lerp(new THREE.Color(0x101a3e), smooth(LOFF, LOFF + 0.4, tt)); hor.lerp(new THREE.Color(0x5a4a7a), smooth(LOFF, LOFF + 0.4, tt)); }
    sky.material.uniforms.zen.value.copy(zen); sky.material.uniforms.hor.value.copy(hor); S.fog.color.copy(hor);
    hemi.intensity = lerp(1.0, 0.32, night); hemi.color.set(night > 0.5 ? 0xa8b8ff : 0xdfeaff); sunL.intensity = lerp(2.8, 0.35, night) * (ph === 2 && tt > LOFF ? 1 - 0.6 * smooth(LOFF, LOFF + 0.4, tt) : 1); sunL.color.set(night > 0.5 ? 0xff9a6a : 0xffd29a);
    // time-lapse flicker in the jumps (the sun sweeping over)
    let jump = 0; for (const p of PH.slice(1)) jump = Math.max(jump, 1 - Math.abs(tt - (p - 0.12)) / 0.22); jump = clamp(jump);
    sunL.intensity *= 1 - 0.5 * jump; out.flash = 0.18 * jump;
    // lamps + signs + windows: on in the evening of day 2 until the power goes (a cascade from the far end)
    const lampOn = (x) => (ph === 2 && power ? smooth(8.6, 9.2, tt) : 0) * (ph === 2 && tt > LOFF - 0.4 ? 1 - smooth(LOFF - 0.4 + Math.abs(x + 20) * 0.012, LOFF - 0.33 + Math.abs(x + 20) * 0.012, tt) : 1);
    bulbM.emissiveIntensity = 2.2 * lampOn(0); for (const [g, x] of glows) g.material.opacity = 0.75 * lampOn(x);
    const winOn = ph < 2 ? 0.25 : ph === 2 ? lampOn(0) * 1.4 : 0; litWin.emissiveIntensity = winOn; for (const s of signs) s.emissiveIntensity = ph < 2 ? 0.15 : ph === 2 ? lampOn(0) * 0.9 : 0;
    ovenM.emissiveIntensity = ph < 2 ? 1.5 : ph === 2 ? 1.5 * lampOn(0) : 0;
    const lanternOn = ph === 2 ? smooth(9.0, 9.4, tt) : 0; lantern.visible = ph === 2; lanternL.intensity = 2.5 * lanternOn * (1 + 0.6 * smooth(LOFF, LOFF + 0.3, tt)); lanternL.position.set(-1.2, 1.0, CZ + 1.0);
    // ---------- decay ----------
    const gH = d < 6 ? 0 : Math.min(0.55, 0.52 * Math.pow((d - 6) / 46, 1.0)) + (d > 365 ? 0.1 * smooth(365, 3000, d) : 0); // m
    for (let i = 0; i < NG; i++) { const [x, z, s, r, k] = GP[i]; const h = gH * s * (z < -1.9 || z > 7.9 ? 1.15 : 1) * (d < 60 && Math.abs(x) < 6 && z > -1.9 && z < 7.9 ? (k > 0.4 ? 1 : 0.5) : 1); m4.compose(v.set(x, h > 0.002 ? 0 : -5, z), q.setFromEuler(e.set(0.05 * Math.sin(tt * 1.5 + r), r, 0)), sc.set(Math.max(0.3, h * 2.2), Math.max(h, 0.0001), Math.max(0.3, h * 2.2))); grass.setMatrixAt(i, m4); }
    grass.instanceMatrix.needsUpdate = true;
    moss.material.opacity = 0.85 * smooth(200, 4500, d); cracks.material.opacity = smooth(25, 700, d);
    treeObjs.forEach((g, i) => { const s = g.userData.s; const age = yrs - 0.6 - (i % 4) * 0.15; const hgt = age <= 0 ? 0 : (age < 4.4 ? 0.25 + 2.9 * (age / 4.4) : 3.15 + (age - 4.4) * 0.58) * s; g.visible = hgt > 0.01; g.scale.set(Math.max(0.6, 0.5 + hgt * 0.42), hgt, Math.max(0.6, 0.5 + hgt * 0.42)); g.rotation.z = 0.02 * Math.sin(tt * 1.1 + i); });
    const ivyK = (p) => smooth(p.userData.d0, p.userData.d0 + 4000, d); for (const p of ivyList) { const k = ivyK(p); p.visible = k > 0.01; const h = p.userData.h * k; p.scale.y = Math.max(h, 0.001); p.position.y = h / 2; }
    brokenG.visible = d > 3200;
    const rust = smooth(500, 4000, d), flat = smooth(700, 1900, d);
    for (const c of cars) { c.userData.body.color.copy(c.userData.col).lerp(rustC, rust * 0.75); c.userData.wheels.forEach(w => { w.scale.set(1, 1, 1); w.position.y = 0.34 - 0.12 * flat; }); c.position.y = -0.12 * flat; c.rotation.z = 0.02 * flat; }
    couch.visible = ph >= 1;
    couchM.color.copy(couchC0).lerp(couchC1, smooth(400, 6000, d));
    puddle.material.opacity = ph === 3 ? 0.85 * smooth(12.5, 14.5, tt) : 0;
    // ---------- you ----------
    let face = { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, 0] }; let hx = -0.42, hz = CZ + 0.06, sitting = true;
    held.visible = false; phone.visible = false;
    if (ph === 0) { // wake up: out of your front door into the empty street
      const u = clamp((tt - 2.6) / 2.6); sitting = false; const x = lerp(DOORX, -0.6, easeOut(u)), z = lerp(-5.5, 1.0, easeOut(u)); standPose(P, x, z, lerp(0.1, -0.4, u) + 0.5 * Math.sin(tt * 1.6) * smooth(3.5, 4.2, tt)); walkPose(P, tt, 1 - smooth(4.6, 5.1, tt));
      P.armL.rotation.z -= 0.6 * smooth(4.2, 4.8, tt); P.armR.rotation.z += 0.6 * smooth(4.2, 4.8, tt); face = { brows: 'up', eyes: 1.3, mouth: tt < 4.0 ? 'flat' : 'o', look: [Math.sin(tt * 2) * 0.8, 0.2] };
    } else if (ph === 1) { // hour one: a tower of free pizza, going LIVE
      const u = clamp((tt - 5.3) / 2.25); if (tt < 7.6) { sitting = false; const [x, z] = path1(tt); const [x2, z2] = path1(tt + 0.05); standPose(P, x, z, Math.abs(x2 - x) + Math.abs(z2 - z) > 1e-4 ? Math.atan2(x2 - x, z2 - z) * 0.7 : 0); walkPose(P, tt, u < 1 ? 1 : 0, 6); P.armL.rotation.set(-1.2, 0, 0.25); P.armR.rotation.set(-1.2, 0, -0.25); }
      else { sitPose(P, -0.42, CZ + 0.06); P.armR.rotation.set(-1.9, 0, 0.25); P.armL.rotation.set(-0.6, 0, -0.1); phone.visible = true; }
      face = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0.2, 0.3] };
    } else if (ph === 2) { sitPose(P, hx, hz); P.armR.rotation.set(-1.25, 0, 0.12); face = tt < LOFF ? { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.3, 0.2] } : { brows: 'worried', eyes: 1.35, mouth: 'o', look: [-0.6, 0.6] }; if (tt > LOFF) P.headPivot.rotation.y = -0.35 * smooth(LOFF, LOFF + 0.4, tt); }
    else if (ph === 3) { sitPose(P, hx, hz); held.visible = true; P.armR.rotation.set(-1.1, 0, 0.35); P.armL.rotation.set(-1.4 - 0.35 * Math.max(0, Math.sin(tt * 7)), 0, -0.45); face = { brows: 'up', eyes: 1.1, mouth: Math.sin(tt * 7) > 0 ? 'o' : 'smile', look: [0, -0.3] }; }
    else if (ph === 4) { // day 5: the phone rings -> you leap up -> it's your alarm
      if (tt < V.w5s - 0.25) { sitPose(P, hx, hz); P.headPivot.rotation.y = 0.4 * smooth(RING0, RING0 + 0.3, tt); face = { brows: 'up', eyes: tt > RING0 ? 1.4 : 1, mouth: tt > RING0 ? 'o' : 'flat', look: [0.8, -0.4] }; }
      else { sitting = false; standPose(P, -0.3, CZ + 0.75, 0); const j = Math.sin(clamp((tt - (V.w5s - 0.25)) / 0.55) * Math.PI); P.group.position.y += 0.25 * j; if (tt < V.w6) { P.armL.rotation.set(-2.9, 0, -0.35); P.armR.rotation.set(-2.6, 0, 0.3); face = { brows: 'up', eyes: 1.55, mouth: 'open', open: 1.6, look: [0, 0] }; } else { P.armR.rotation.set(-1.35, 0, -0.15); P.headPivot.rotation.x = 0.35; face = { brows: 'worried', eyes: 0.8, mouth: 'flat', look: [0, -0.8] }; } phone.visible = true; }
      if (tt < V.w5s - 0.25) phone.visible = true;
    } else if (ph === 5) { // month two: standing in knee-high grass
      sitting = false; standPose(P, -0.35, CZ + 0.85, 0.2); P.armL.rotation.set(-0.3, 0, -0.5); P.armR.rotation.set(-0.3, 0, 0.5); P.headPivot.rotation.x = 0.3 * (1 - smooth(23.6, 24.2, tt)); face = { brows: 'up', eyes: 1.25, mouth: 'o', look: [0, -0.6] };
    } else if (ph === 6) { sitPose(P, hx, hz); const sc = smooth(26.2, 26.6, tt); P.legL.rotation.x = -1.45 - 0.9 * sc; P.legR.rotation.x = -1.45 - 0.9 * sc; P.group.position.y += 0.08 * sc; P.headPivot.rotation.y = 0.5; face = { brows: 'worried', eyes: 1.4, mouth: 'o', look: [0.8, -0.2] }; }
    else if (ph === 7) { sitPose(P, hx, hz); P.headPivot.rotation.x = -0.25; P.headPivot.rotation.y = -0.2; face = { brows: 'up', eyes: 1.25, mouth: 'o', look: [-0.2, 0.8] }; }
    else { sitPose(P, hx, hz); P.armL.rotation.set(-0.35, 0, -0.1); P.armR.rotation.set(-0.35, 0, 0.1); face = { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0.1, 0.0] }; if (tt > V.w11) face = { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.5, 0.1] }; }
    setFace(P, face); life(P, tt, sitting ? 0.6 : 0.4);
    // beard: grows ~1.2 cm a month, shown up to your belly
    const bl = clamp(0.0004 * (d - 2), 0, 0.62); beard.userData.cone.visible = bl > 0.02; beard.userData.cone.scale.set(0.6 + bl * 1.3, Math.max(bl, 0.001) / 1.16, 0.55 + bl * 0.6); beard.userData.cone.position.y = -bl / 1.16 / 2; beard.userData.jaw.visible = d > 20; beardRoot.rotation.x = sitting ? 0.1 : 0.05;
    P.group.updateMatrixWorld(true);
    // held things
    if (held.visible) { P.armL.userData.end.getWorldPosition(tv); held.position.copy(tv).add(v.set(0.04, 0.0, 0.08)); held.rotation.set(0.2, 0, 0); }
    if (phone.visible) { if (ph === 4 && tt < V.w5s - 0.25) { phone.position.set(-0.98, 0.72 + 0.01 * Math.sin(tt * 90) * (tt > RING0 ? 1 : 0), CZ + 0.2); phone.rotation.set(-Math.PI / 2, 0, 0.3 + (tt > RING0 ? 0.08 * Math.sin(tt * 70) : 0)); phoneScrM.emissiveIntensity = tt > RING0 ? 1.4 : 0.2; }
      else { P.armR.userData.end.getWorldPosition(tv); phone.position.copy(tv).add(v.set(-0.02, 0.06, 0.05)); phone.rotation.set(ph === 4 ? -0.5 : 0.25, ph === 4 ? 0 : -0.3, 0); phoneScrM.emissiveIntensity = 1.2; } }
    // ---------- pizza boxes: carried (hour 1) -> pile by the couch -> eaten by the boars (year 1) ----------
    const carried = ph === 1 && tt < 7.6;
    const eaten = ph >= 6 ? Math.floor(5 * smooth(26.2, 28.2, tt)) + (ph >= 7 ? 5 : 0) : 0;
    boxes.forEach((b, i) => { b.visible = ph >= 1; if (carried) { P.armL.userData.end.getWorldPosition(tv); P.armR.userData.end.getWorldPosition(tv2); tv.add(tv2).multiplyScalar(0.5); b.position.set(tv.x + 0.3 + 0.02 * Math.sin(tt * 6 + i * 0.7) * i * 0.3, tv.y - 0.1 + i * 0.06, tv.z + 0.12); b.rotation.set(0, 0.06 * Math.sin(i * 2.1), 0.04 * Math.sin(tt * 6 + i) * i * 0.15); }
      else { const pi = i % 5, layer = Math.floor(i / 5); b.position.set(PILE.x + (pi % 2) * 0.12 + layer * 0.3 - 0.1, 0.03 + (i < 5 ? i : i - 5) * 0.058, PILE.z + layer * 0.3 - 0.1); b.rotation.set(0, i * 0.35, 0); if (i < eaten) { b.position.y = 0.01; b.position.x += 0.4 + (i % 3) * 0.3; b.position.z += 0.35 * ((i % 2) ? 1 : -0.6); b.rotation.set(0, i, 0.0); b.scale.set(0.9, 0.5, 0.6); } else b.scale.set(1, 1, 1); if (ph >= 7) b.visible = i < 3; } });
    tubs.forEach((g, i) => { g.visible = ph === 3 || (ph >= 4 && ph <= 5 && i > 7 && i < 11); });
    // ---------- Mittens ----------
    let mp = new THREE.Vector3(0.45, SEAT, CZ + 0.05), mry = -0.3, mm = 'neutral';
    if (ph === 0) { const u = clamp((tt - 3.0) / 2.2); mp.set(lerp(DOORX + 0.5, 0.2, easeOut(u)), 0.0, lerp(-5.4, 0.9, easeOut(u))); mry = 0.2; mm = tt < 4.2 ? 'sleepy' : 'unimpressed'; MC.legs.forEach((l, i) => l.rotation.x = u < 1 ? 0.5 * Math.sin(tt * 10 + i * 1.6) : 0); }
    else if (ph === 1) { mp.set(0.45, SEAT, CZ + 0.05); mm = tt < 6.5 ? 'shock' : 'happy'; mry = -0.6; }
    else if (ph === 2) { mp.set(0.5, SEAT, CZ + 0.05); mry = -0.2; mm = tt < LOFF ? 'happy' : 'scared'; }
    else if (ph === 3) { mp.set(0.55, SEAT, CZ + 0.12); mry = -0.9; mm = 'happy'; MC.headPivot.rotation.x = 0.4; }
    else if (ph === 4) { mp.set(0.5, SEAT, CZ + 0.05); mry = -0.25; mm = tt < RING0 ? 'sleepy' : tt < V.w5s ? 'shock' : tt < V.w6 ? 'scared' : 'unimpressed'; }
    else if (ph === 5) { mp.set(0.45, 0.0, CZ + 1.2); mry = -0.4; mm = 'annoyed'; }
    else if (ph === 6) { mp.set(0.5, 0.95, CZ - 0.36); mry = 0.25; mm = tt < 26.0 ? 'unimpressed' : 'scared'; }
    else if (ph === 7) { mp.set(0.45, SEAT, CZ + 0.05); mry = -0.3; mm = 'annoyed'; }
    else { mp.set(0.4, 0.95, CZ - 0.36); mry = -0.15; mm = tt > V.w11 ? 'smug' : 'unimpressed'; }
    const zm = zoomM(tt), zh = zoomH(tt);
    if (ph !== 3) MC.headPivot.rotation.x = 0;
    mit.position.copy(mp); mit.rotation.set(0, mry, 0); mit.scale.setScalar(MS);
    if (ph === 5) mit.position.y += 0.12 + 0.18 * Math.max(0, Math.sin(tt * 3.2)); // hops to see over the grass
    setCatFace(mit, zm > 0 ? 'unimpressed' : mm, 0.3); catLife(mit, tt, zm > 0 ? 0.1 : 1.1); MC.headPivot.rotation.y = zm > 0 ? 0.3 : 0.2 * Math.sin(tt * 0.8);
    if (ph !== 0) MC.legs.forEach(l => l.rotation.x = 0);
    mit.updateMatrixWorld(true);
    // ---------- boars (year 1) ----------
    const bOn = ph === 6 || ph === 7; boars.forEach((b, i) => { b.visible = bOn; if (!bOn) return; const t0 = 25.05 + i * 0.25; const u = clamp((tt - t0) / 1.4); let x, z, ry;
      if (ph === 6) { const L = i === 0; const tx = L ? PILE.x - 0.8 : PILE.x + 0.55 + i * 0.25, tz = PILE.z + (L ? 0.05 : (i === 1 ? -0.3 : 0.45)); x = lerp(L ? -9 : 9 + i, tx, easeOut(u)); z = lerp(4.6, tz, easeOut(u)); ry = (L ? Math.PI / 2 : -Math.PI / 2) + (u >= 1 ? 0.2 * Math.sin(tt * 2 + i) : 0); }
      else { x = 2.6 + i * 0.7 + (tt - 28.45) * 0.25; z = 4.2 + i * 0.4; ry = Math.PI / 2 + 0.2; }
      b.position.set(x, 0, z); b.rotation.y = ry; const walk = (ph === 6 && u < 1) || ph === 7 ? 1 : 0; b.userData.legs.forEach((l, k) => l.rotation.x = walk * 0.6 * Math.sin(tt * 12 + k * Math.PI * 0.5 + i)); b.userData.head.rotation.x = (ph === 6 && u >= 1) ? 0.45 + 0.15 * Math.sin(tt * 9 + i) : 0; b.position.y = walk * 0.02 * Math.abs(Math.sin(tt * 12 + i)); });
    // ---------- the deer (year 20) ----------
    deer.visible = ph === 8; if (ph === 8) { deer.position.set(-2.1, 0, 1.0); deer.rotation.y = 0.9; deer.userData.hd.rotation.x = 0.5 + 0.35 * Math.sin(tt * 0.9); deer.userData.hd.rotation.y = 0.2 * Math.sin(tt * 0.6); }
    // ---------- camera ----------
    const C = camAt(tt, ph);
    cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    if (zm > 0) { MC.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(Math.sin(mry) * 1.25, 0.1, Math.cos(mry) * 1.25)); cam.position.lerp(fpos, zm); cam.lookAt(C.look.clone().lerp(tv, zm)); cam.fov = lerp(C.fov, 30, zm); }
    if (zh > 0) { P.head.getWorldPosition(tv); const fpos = tv.clone().add(v.set(0.25, 0.05, 1.45)); cam.position.lerp(fpos, zh); cam.lookAt(C.look.clone().lerp(tv, zh)); cam.fov = lerp(C.fov, 32, zh); }
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    sky.scale.setScalar(2500); sky.position.copy(cam.position);
    const look = C.look; const dd = cam.position.distanceTo(look);
    const shy = Math.max(8, Math.min(dd * 1.6, 30)); sunL.position.copy(look).addScaledVector(sunDir, shy * 3); sunL.target.position.copy(look); { const c = sunL.shadow.camera; c.left = -shy; c.right = shy; c.top = shy; c.bottom = -shy; c.near = shy * 0.5; c.far = shy * 6; c.updateProjectionMatrix(); }
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.55).add(v.set(0, 0.4, 0)); faceL.intensity = ph === 2 ? 2.2 : 3.0;
    out.scene = S; out.camera = cam; out.zoom = Math.max(zm, zh); out.zoomM = zm; out.zoomH = zh; out.focus = zm > 0.5 ? mit : P.group;
    out.shake = 0.05 * pulse(tt, V.w5s, 0.5) + 0.03 * pulse(tt, RING0, 0.4) + 0.03 * pulse(tt, LOFF, 0.3) + 0.03 * jump;
    if (ph === 2) { out.env = lerp(0.45, 0.08, night); out.exposure = lerp(1.0, 0.85, night); out.bloom = 0.45; out.bloomThreshold = 0.8; out.sat = 1.3; }
    return out;
  }
  // ---------------- camera per phase (one place: your street) ----------------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u) });
  const base = { pos: V3(0.7, 1.55, 6.9), look: V3(-0.05, 1.0, 2.3), fov: 46 };
  function camAt(tt, ph) {
    let r;
    if (ph === 0) { const a = { pos: V3(-0.4, 1.7, 5.2), look: V3(-1.6, 1.2, -3.5), fov: 48 }, b = { pos: V3(0.6, 1.6, 5.6), look: V3(-0.6, 1.15, 0.6), fov: 46 }; r = mix(a, b, smooth(3.4, 5.2, tt)); }
    else if (ph === 1) { const [hx, hz] = path1(Math.min(tt, 7.55)); const a = { pos: V3(hx * 0.4 + 1.0, 1.85, Math.max(hz + 5.6, 6.6)), look: V3(hx * 0.8, 1.15, hz), fov: 50 }; r = mix(a, base, smooth(7.3, 8.1, tt)); }
    else if (ph === 2) { const a = { pos: V3(0.9, 1.45, 5.6), look: V3(-0.1, 1.2, 2.0), fov: 50 }; r = mix(base, a, smooth(8.5, 9.4, tt)); r.pos.x -= 0.08 * (tt - 8.5); }
    else if (ph === 3) { const a = { pos: V3(0.9, 1.6, 6.3), look: V3(0.25, 0.95, 2.5), fov: 46 }; r = mix(a, base, 0.2 * smooth(12.3, 16, tt)); }
    else if (ph === 4) { const a = { pos: V3(0.5, 1.45, 5.6), look: V3(-0.2, 1.05, 2.4), fov: 46 }; r = a; if (tt > V.w6) r = mix(a, { pos: V3(0.2, 1.75, 4.9), look: V3(-0.3, 1.3, 2.6), fov: 46 }, smooth(V.w6, V.w6 + 0.5, tt)); }
    else if (ph === 5) { const a = { pos: V3(0.8, 1.45, 7.1), look: V3(-0.2, 1.1, 2.8), fov: 48 }; r = mix(a, { pos: V3(0.6, 1.6, 7.5), look: V3(-0.2, 1.15, 2.8), fov: 48 }, smooth(22.2, 25, tt)); }
    else if (ph === 6) { const a = { pos: V3(1.0, 1.9, 8.3), look: V3(0.7, 0.8, 3.0), fov: 50 }; r = mix(a, { pos: V3(0.8, 2.0, 8.8), look: V3(0.7, 0.85, 3.0), fov: 50 }, smooth(25, 28.4, tt)); }
    else if (ph === 7) { const a = { pos: V3(0.8, 2.0, 8.6), look: V3(0.0, 1.6, 1.6), fov: 52 }; r = mix(a, { pos: V3(0.6, 2.3, 9.4), look: V3(0.0, 1.9, 1.4), fov: 52 }, smooth(28.5, 31.4, tt)); }
    else { const k = Math.max(0, tt - 31.45); const P0 = V3(-0.1, 1.1, 2.4); const ang = -(0.06 * k + 0.004 * k * k), rad = 5.0 + 0.3 * k, hgt = 1.7 + 0.26 * k; r = { pos: V3(P0.x + Math.sin(ang + 0.12) * rad, hgt, P0.z + Math.cos(ang + 0.12) * rad), look: V3(-0.1, 0.55 + 0.05 * k, 2.3), fov: 50 }; }
    return { pos: r.pos.clone(), look: r.look.clone(), fov: r.fov };
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  const bubAt = (ctx, obj, camO, txt, t, a, b, size = 40, dy = 0.3, minY = 640) => { if (t < a || t > b) return; obj.updateMatrixWorld(true); obj.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), camO); if (p) drawBubble(ctx, p[0], clamp(p[1], minY, 1650), txt, t - a, { dur: b - a, size }); };
  function hud(ctx, t, st) { const W = 1080, tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF YOU WERE THE', size: 78 }, { text: 'LAST PERSON ON EARTH?', size: 88, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.6, y: 0.1 });
    if (st.rw > 0) drawTeaser(ctx, W, 1920, 'rewind', st.rw);
    if (t > 2.65 && st.zoom < 0.3 && st.ph >= 1) drawSideCounter(ctx, W, 1920, { label: 'ALONE ON EARTH', value: fmtD(st.d), y: 1920 * 0.25, bump: Math.max(0, ...PH.slice(1).map(p => pulse(tt, p, 0.4))) });
    if (st.hold || st.rw > 0 || st.zoom > 0.3) return;
    const camO = st.camera;
    bubAt(ctx, P.head, camO, 'HELLO?', tt, 4.1, 5.2, 44, 0.45);
    bubAt(ctx, phone, camO, 'LIVE · 0 VIEWERS', tt, 7.7, 8.4, 34, 0.25);
    bubAt(ctx, phone, camO, 'RING RING!', tt, RING0, V.w5s - 0.1, 40, 0.3);
    bubAt(ctx, phone, camO, 'ALARM: WORK 7:00', tt, V.w6 + 0.1, V.stare - 0.05, 36, 0.3);
    bubAt(ctx, boars[0], camO, 'OINK.', tt, 26.6, 27.8, 40, 1.0);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
