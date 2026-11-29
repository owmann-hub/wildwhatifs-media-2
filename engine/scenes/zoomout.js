import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, makeCatCam, softTex, setFace, life, drawTitleTimed, drawBubble, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Nov 29 episode: "What if you zoomed out ten times further every second?"  (Nov 26 STANDARD: calm, rewarding, simple)
// The view's distance from you d = 1 m x 10^s, s = seconds since you pressed the button. Sunday, a rooftop couch in an old
// European town at golden hour; Mittens lies on your belly batting a glowing marble. You press the remote: your roof and a
// confused pigeon (10 m), the neighbour filming (100 m), a hot-air balloon right past you (1 km), a passenger jet (10 km),
// the air ends (100 km), the ISS shoots past (400 km), the whole Earth (10,000 km), the Moon (1 million km).
// TWIST: Mittens sits on the remote -> straight back in to the couch. Second climb: the Sun, Voyager 1 (one light-day, Nov 2026
// news), the nearest star, the Milky Way, Andromeda, the observable universe... which turns out to be Mittens' marble (loop).
// Cast: THE PIGEON (couch backrest, judging) + THE FILMER (next roof, films it, hates the lighting).
// Everything is placed at its real size and distance in metres; the camera looks straight down from d above you.
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 86.8;
const LY = 9.461e15, RE = 6.371e6;
const SK = [[0, 0], [13.8, 0], [17.2, 1], [21.2, 2], [25.5, 3], [27.4, 3.07], [29.9, 4], [31.8, 4.025], [33.8, 5], [38.0, 5.6185], [39.4, 5.625], [41.8, 7], [44.6, 8.62], [47.6, 8.70], [48.4, 8.72], [50.2, 8.75],
  [51.8, 0], [54.2, 0], [55.8, 12], [57.4, 14], [61.8, 14.35], [62.2, 17], [64.8, 17.25], [66.0, 21.4], [70.6, 23], [73.0, 23.25], [74.0, 27.4], [76.6, 27.6], [78.6, 29.0], [86.8, 30.4]];
export function zs(t) { if (t <= SK[0][0]) return SK[0][1]; for (let i = 1; i < SK.length; i++) if (t <= SK[i][0]) { const [a, sa] = SK[i - 1], [b, sb] = SK[i]; return lerp(sa, sb, (t - a) / (b - a)); } return SK[SK.length - 1][1]; }
const T_PRESS = 11.0, T_TOP = 13.8, T_SIT = 48.4, T_RUSH = 50.2, T_BACK = 51.8, T_GRAB = 52.8, T_GO = 54.2, T_MARB = 78.6, T_END = 82.0;
export { TOT };

export async function create({ THREE, W, H }) {
  const R = rng(2911);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), col = new THREE.Color();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.5 });
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const glowT = softTex(THREE, 128);
  const S = new THREE.Scene(); S.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(46, W / H, 0.05, 1e5);
  const PX = W / 720; // point sizes scale with the render width

  // ---------------- lights: low golden sun from the south (+z, bottom of frame), 25 deg up ----------------
  const SUND = new THREE.Vector3(0, Math.sin(25 * Math.PI / 180), Math.cos(25 * Math.PI / 180)).normalize();
  const hemi = new THREE.HemisphereLight(0xffe8cc, 0x8a7a68, 1.0); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcc90, 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 3; S.add(sun, sun.target);
  const faceL = new THREE.PointLight(0xffdcb0, 2, 6, 1.4); S.add(faceL);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 0.5); S.add(fill, fill.target);
  const sky = makeSkyDome(THREE, 0x5a8fdc, 0xffc78e, [SUND.x, SUND.y, SUND.z]); sky.scale.setScalar(20000); S.add(sky);
  S.fog = new THREE.FogExp2(0xcfe0f4, 0);

  // =====================================================================================================
  // THE TOWN (metres). Our roof terrace floor is y = 0, the street is y = -15. Blocks of houses on a 50 m grid.
  // =====================================================================================================
  const GY = -15;
  const wallCols = [0xf0d8a8, 0xe8b890, 0xf4c8b8, 0xd8e0c8, 0xf8ecd0, 0xe8a878, 0xf0c0a0, 0xd8c8e8, 0xffe0a0], roofCols = [0xb5523a, 0xa85a40, 0xc0603a, 0x8a5a4a, 0xc87050, 0x9a4a3a];
  const riverX = (z) => 620 + 160 * Math.sin(z / 420);
  const houses = []; const parks = []; const RC = rng(77);
  for (let bi = -30; bi <= 30; bi++) for (let bj = -30; bj <= 30; bj++) { const cx = bi * 50, cz = bj * 50 + 14; if (Math.hypot(cx, cz) > 1560) continue;
    if (Math.abs(riverX(cz) - cx) < 70) continue; const park = RC() < 0.06 && !(bi === 0 && bj === 0) && !(bi === 0 && bj === -1); if (park) { parks.push([cx, cz]); continue; }
    const rows = [[cx - 20, cx + 20, cz - 20, cz - 8, 'x'], [cx - 20, cx + 20, cz + 8, cz + 20, 'x'], [cx - 20, cx - 8, cz - 8, cz + 8, 'z'], [cx + 8, cx + 20, cz - 8, cz + 8, 'z']];
    for (const [x0, x1, z0, z1, ax] of rows) { let p = ax === 'x' ? x0 : z0; const end = ax === 'x' ? x1 : z1;
      while (p < end - 2) { let w = 6 + RC() * 4; if (end - p - w < 4) w = end - p; const h = 9 + Math.floor(RC() * 4) * 3, flat = RC() < 0.12;
        const hs = ax === 'x' ? { x0: p, x1: p + w, z0, z1 } : { x0, x1, z0: p, z1: p + w }; Object.assign(hs, { h, flat, wall: Math.floor(RC() * wallCols.length), roof: Math.floor(RC() * roofCols.length) }); houses.push(hs); p += w; } } }
  // our building (flat roof terrace at y = 0) and the Filmer's flat roof next door (1.5 m higher)
  { const ours = { x0: -7, x1: 7, z0: -6, z1: 6, h: 15, flat: true, wall: 4, roof: 0, ours: true }, film = { x0: 7, x1: 16, z0: -6, z1: 6, h: 16.5, flat: true, wall: 1, roof: 1 };
    for (let i = houses.length - 1; i >= 0; i--) { const hs = houses[i]; if (hs.x1 > -7.5 && hs.x0 < 16.5 && hs.z1 > -6.5 && hs.z0 < 6.5) houses.splice(i, 1); }
    houses.push(ours, film); // fill the gaps left in that row
    houses.push({ x0: -20, x1: -7, z0: -6, z1: 6, h: 12, flat: false, wall: 2, roof: 2 }, { x0: 16, x1: 20, z0: -6, z1: 6, h: 12, flat: false, wall: 6, roof: 3 }); }
  const NEAR3D = 230;
  const city = new THREE.Group(); S.add(city);
  { const B = Builder(); const walls = wallCols.map(c => M(c, 0.85)), roofs = roofCols.map(c => M(c, 0.72)), flatM = M(0xb8b0a4, 0.9), glass = M(0x9cc0dc, 0.25, 0.1), litW = EM(0xffc870, 0.8), shutM = [0x3f8a8a, 0x2f6a9a, 0x5a8a3a, 0x9a4a3a].map(c => M(c, 0.7)), chim = M(0x9a6a5a, 0.8);
    for (const hs of houses) { if (hs.ours) continue; const cx = (hs.x0 + hs.x1) / 2, cz = (hs.z0 + hs.z1) / 2, w = hs.x1 - hs.x0, d = hs.z1 - hs.z0; if (Math.abs(cx) > NEAR3D || Math.abs(cz) > NEAR3D) continue;
      B.add(BX(w - 0.1, hs.h, d - 0.1), walls[hs.wall], cx, GY + hs.h / 2, cz);
      if (hs.flat) { B.add(BX(w - 0.1, 0.6, d - 0.1), flatM, cx, GY + hs.h + 0.3, cz); if (RC() < 0.5) B.add(BX(1.2, 0.8, 1.2), M(0xdadada, 0.6), cx + (RC() - 0.5) * w * 0.5, GY + hs.h + 0.9, cz + (RC() - 0.5) * d * 0.5); }
      else { B.add(new THREE.ConeGeometry(0.7071, 1, 4), roofs[hs.roof], cx, GY + hs.h + 1.4, cz, 0, Math.PI / 4, 0, [w * 1.02, 2.8, d * 1.02]); if (RC() < 0.4) B.add(BX(0.7, 1.6, 0.7), chim, cx + (RC() - 0.5) * w * 0.4, GY + hs.h + 1.8, cz + (RC() - 0.5) * d * 0.4); }
      if (Math.abs(cx) < 60 && Math.abs(cz) < 60) { // windows on the near houses (seen in the opening)
        const nw = Math.max(1, Math.floor(w / 2.5)), fl = Math.floor(hs.h / 3); const sm = shutM[hs.wall % 4];
        for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = hs.x0 + (i + 0.5) * w / nw, wy = GY + 1.7 + f * 3; for (const [zz, s] of [[hs.z0, -1], [hs.z1, 1]]) { B.add(BX(0.9, 1.3, 0.08), RC() < 0.25 ? litW : glass, wx, wy, zz + s * 0.0); for (const k of [-1, 1]) B.add(BX(0.4, 1.35, 0.06), sm, wx + k * 0.66, wy, zz + s * 0.02); } } } }
    // trees in the parks and courtyards
    for (const [px, pz] of parks) if (Math.abs(px) < NEAR3D && Math.abs(pz) < NEAR3D) for (let k = 0; k < 14; k++) { const x = px + (RC() - 0.5) * 36, z = pz + (RC() - 0.5) * 36; B.add(SP(2.2 + RC() * 1.5, 10, 8), M(0x5a8a3f, 0.9), x, GY + 4, z); B.add(CY(0.25, 0.3, 3, 6), M(0x6a4a30, 0.9), x, GY + 1.5, z); }
    for (let bi = -4; bi <= 4; bi++) for (let bj = -4; bj <= 4; bj++) { const cx = bi * 50, cz = bj * 50 + 14; for (let k = 0; k < 3; k++) { const x = cx + (RC() - 0.5) * 12, z = cz + (RC() - 0.5) * 12; if (Math.abs(x) < 8 && Math.abs(z) < 8) continue; B.add(SP(2.0 + RC(), 10, 8), M(0x6a9a48, 0.9), x, GY + 3.5, z); } }
    B.build(city); }
  // our roof terrace: building body, tiled floor, parapet, planters, string lights, couch, side table, outdoor TV
  const terr = new THREE.Group(); city.add(terr);
  const tileT = (() => { const c = mkCanvas(512, 512), g = c.getContext('2d'); g.fillStyle = '#c98a62'; g.fillRect(0, 0, 512, 512); const r = rng(4); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(${18 + r() * 8},${45 + r() * 10}%,${52 + r() * 8}%)`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } const t = texOf(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 6); return t; })();
  { const B = Builder(); B.add(BX(14, 15, 12), M(wallCols[4], 0.85), 0, GY + 7.5, 0); const par = M(0xf4e4c4, 0.8);
    for (const [x, z, w, d] of [[0, -5.85, 14, 0.3], [0, 5.85, 14, 0.3], [-6.85, 0, 0.3, 12], [6.85, 0, 0.3, 12]]) B.add(BX(w, 1.0, d), par, x, 0.5, z);
    for (const [x, z] of [[-6.0, -5.0], [-6.0, 5.0], [6.0, -5.0], [6.0, 5.0], [-2.6, -5.0], [2.8, 5.0]]) { B.add(RB(0.9, 0.6, 0.9, 0.08), M(0xb06a48, 0.8), x, 0.3, z); B.add(SP(0.55, 12, 10), M(0x4f8f3a, 0.85), x, 0.95, z); B.add(SP(0.35, 10, 8), M(0xe85a7a, 0.7), x + 0.2, 1.2, z - 0.1); }
    // couch along z (x = 0), backrest on the -x side, armrests at both ends
    const fab = M(0x3f7f9a, 0.85), cush = M(0x4f94b2, 0.85), wood = M(0x8a5a3a, 0.7);
    B.add(RB(0.95, 0.3, 2.3, 0.08), fab, 0, 0.27, 0); B.add(RB(0.82, 0.16, 2.0, 0.07), cush, 0.05, 0.5, 0); B.add(RB(0.25, 0.55, 2.3, 0.08), fab, -0.42, 0.7, 0);
    for (const s of [-1, 1]) B.add(RB(0.95, 0.42, 0.22, 0.08), fab, 0, 0.55, s * 1.2); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(CY(0.04, 0.03, 0.12, 8), wood, sx * 0.38, 0.06, sz * 1.08);
    B.add(RB(0.5, 0.2, 0.4, 0.06), M(0xffd23f, 0.8), 0.05, 0.64, -1.0, 0.35, 0, 0); // pillow
    // rug + coffee table + outdoor TV on a stand (at the feet end)
    B.add(BX(2.6, 0.02, 3.4), M(0xe8d0a0, 0.95), 0.6, 0.011, 0.4); B.add(RB(0.6, 0.06, 0.9, 0.03), wood, 1.0, 0.42, 0.2); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(CY(0.025, 0.025, 0.4, 6), wood, 1.0 + sx * 0.25, 0.2, 0.2 + sz * 0.38);
    B.add(RB(1.3, 0.78, 0.07, 0.03), M(0x15161a, 0.4, 0.3), 0.0, 1.2, 2.4); B.add(BX(1.2, 0.68, 0.02), EM(0x3a5a8a, 0.45), 0, 1.2, 2.36); B.add(CY(0.04, 0.05, 0.8, 8), M(0x2a2a30, 0.5), 0, 0.4, 2.45); B.add(CY(0.3, 0.3, 0.03, 16), M(0x2a2a30, 0.5), 0, 0.015, 2.45);
    // pergola posts + string lights
    for (const [x, z] of [[-1.6, -2.2], [-1.6, 2.6], [2.4, -2.2], [2.4, 2.6]]) B.add(CY(0.05, 0.05, 2.6, 8), M(0x6a4a30, 0.7), x, 1.3, z);
    B.build(terr);
    const bulbM = new THREE.SpriteMaterial({ map: glowT, color: 0xffc870, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); for (const [a, b] of [[[-1.6, -2.2], [2.4, -2.2]], [[-1.6, 2.6], [2.4, 2.6]], [[-1.6, -2.2], [-1.6, 2.6]]]) for (let i = 0; i <= 10; i++) { const u = i / 10; const s = new THREE.Sprite(bulbM); s.position.set(lerp(a[0], b[0], u), 2.45 - 0.25 * Math.sin(Math.PI * u), lerp(a[1], b[1], u)); s.scale.setScalar(0.18); terr.add(s); } }
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 11.4), new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.85 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.005; fl.receiveShadow = true; fl.name = 'terrace'; terr.add(fl); }
  // the TV picture: a dull channel (a weather map)
  // the Filmer's flat roof is in the city geometry: add his parapet
  { const B = Builder(); const par = M(0xe8c8a8, 0.8); for (const [x, z, w, d] of [[11.5, -5.85, 9, 0.3], [11.5, 5.85, 9, 0.3], [15.85, 0, 0.3, 12]]) B.add(BX(w, 1.0, d), par, x, 1.5 + 0.5, z); B.add(BX(9, 0.05, 12), M(0xc8b8a0, 0.9), 11.5, 1.52, 0); B.build(city); }
  // cars on the streets (instanced)
  const NC = 60; const carBody = new THREE.InstancedMesh(RB(1.8, 0.75, 4.0, 0.3), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), NC), carTop = new THREE.InstancedMesh(RB(1.55, 0.55, 2.0, 0.22), new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.2, metalness: 0.3 }), NC);
  const carCols = [0xe8322a, 0x2f6ad0, 0xffd23f, 0xf4f0e8, 0x2a2a2a, 0x3fa060, 0xff8a2a]; const cars = []; for (let i = 0; i < NC; i++) { const ns = RC() < 0.5; const lane = Math.round((RC() - 0.5) * 8); cars.push({ ns, c: ns ? lane * 50 + 25 : lane * 50 + 14 + 25, off: (RC() - 0.5) * 460, v: (RC() < 0.5 ? -1 : 1) * (6 + RC() * 5) }); carBody.setColorAt(i, col.set(carCols[i % carCols.length])); }
  carBody.castShadow = true; city.add(carBody, carTop); carBody.frustumCulled = carTop.frustumCulled = false;

  // ---------------- the nested ground maps: T1 3 km, T2 30 km, T3 300 km, T4 4,000 km, then the Earth ----------------
  const NT = 2048;
  // Earth surface texture (our own noise world), 2048 x 1024 equirectangular
  const EW = 2048, EH = 1024; const ec = mkCanvas(EW, EH); { const eg = ec.getContext('2d'); const id = eg.createImageData(EW, EH); const perm = new Float32Array(1024); const R2 = rng(9); for (let i = 0; i < 1024; i++) perm[i] = R2();
    const h = (a, b, c) => perm[((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & 1023];
    const vn = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); const fx = x - X, fy = y - Y, fz = z - Z; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
      const a0 = h(X, Y, Z) + (h(X + 1, Y, Z) - h(X, Y, Z)) * sx, a1 = h(X, Y + 1, Z) + (h(X + 1, Y + 1, Z) - h(X, Y + 1, Z)) * sx, b0 = h(X, Y, Z + 1) + (h(X + 1, Y, Z + 1) - h(X, Y, Z + 1)) * sx, b1 = h(X, Y + 1, Z + 1) + (h(X + 1, Y + 1, Z + 1) - h(X, Y + 1, Z + 1)) * sx;
      const c0 = a0 + (a1 - a0) * sy, c1 = b0 + (b1 - b0) * sy; return c0 + (c1 - c0) * sz; };
    for (let y = 0; y < EH; y++) { const th = Math.PI * (y + 0.5) / EH, lat = Math.PI / 2 - th; for (let x = 0; x < EW; x++) { const ph = 2 * Math.PI * (x + 0.5) / EW; const px = -Math.cos(ph) * Math.sin(th), py = Math.cos(th), pz = Math.sin(ph) * Math.sin(th);
      let n = 0, a = 1, f = 1.5; for (let o = 0; o < 6; o++) { n += vn(px * f + 11, py * f + 13, pz * f + 17) * a; a *= 0.5; f *= 2.05; } n /= 1.97;
      const ice = Math.abs(lat) > 1.25 + 0.03 * Math.sin(ph * 3); let r, g, b; const i4 = (y * EW + x) * 4;
      if (ice) { r = g = b = 236; } else if (n > 0.5) { const m = Math.min(1, (n - 0.5) * 5); const dry = Math.abs(lat) < 0.5 && n > 0.6; if (dry) { r = 196; g = 168; b = 112; } else { r = 78 + m * 70; g = 124 + m * 24; b = 58 + m * 20; } if (n > 0.66) { r = 130; g = 118; b = 100; } if (n > 0.72) { r = g = b = 228; } }
      else { const m = n / 0.5; r = 12 + m * 18; g = 48 + m * 60; b = 102 + m * 70; if (n > 0.47) { r += 20; g += 40; b += 30; } }
      id.data[i4] = r; id.data[i4 + 1] = g; id.data[i4 + 2] = b; id.data[i4 + 3] = 255; } } eg.putImageData(id, 0, 0); }
  // pick our spot: land at ~45 N with sea not far to the west
  let HX = 0, HY = Math.round(EH * 0.25); { const d = ec.getContext('2d').getImageData(0, 0, EW, EH).data; const land = (x, y) => { const i = (y * EW + ((x + EW) % EW)) * 4; return d[i + 1] > d[i + 2] + 10 && d[i] < 200; };
    outer: for (let y = Math.round(EH * 0.25); y < EH * 0.34; y++) for (let x = 0; x < EW; x++) if (land(x, y) && land(x + 6, y) && land(x, y + 6) && land(x, y - 6) && !land(x - 14, y) && land(x + 20, y)) { HX = x; HY = y; break outer; } }
  const hLat = Math.PI / 2 - Math.PI * (HY + 0.5) / EH, cosL = Math.cos(hLat);
  // orientation: our spot on top (+y), north = -z
  const earthQ = new THREE.Quaternion(); let MIR = false; { const ph = 2 * Math.PI * (HX + 0.5) / EW, th = Math.PI * (HY + 0.5) / EH; const dvec = new THREE.Vector3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
    const north = new THREE.Vector3(Math.cos(ph) * Math.cos(th), Math.sin(th), -Math.sin(ph) * Math.cos(th)).normalize(); const east = new THREE.Vector3(Math.sin(ph), 0, Math.cos(ph)).normalize();
    const q1 = new THREE.Quaternion().setFromUnitVectors(dvec, new THREE.Vector3(0, 1, 0)); const n1 = north.clone().applyQuaternion(q1); n1.y = 0; n1.normalize(); const q2 = new THREE.Quaternion().setFromUnitVectors(n1, new THREE.Vector3(0, 0, -1)); earthQ.copy(q2).multiply(q1);
    const e1 = east.clone().applyQuaternion(earthQ); MIR = e1.x < 0; }
  const mPerPxLat = Math.PI * RE / EH, mPerPxLon = 2 * Math.PI * RE * cosL / EW; // metres per Earth-texture pixel at our latitude
  const mkT = () => { const c = mkCanvas(NT, NT); const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return [c, g]; };
  // draw the source map's central part (size S2 of a map of size S1) into this canvas
  const fromParent = (g, src, frac) => { const sw = NT * frac; g.drawImage(src, NT / 2 - sw / 2, NT / 2 - sw / 2, sw, sw, 0, 0, NT, NT); };
  const toParent = (g, child, frac) => { const sw = NT * frac; g.drawImage(child, NT / 2 - sw / 2, NT / 2 - sw / 2, sw, sw); };
  const SZ = [3000, 30000, 300000, 4000000];
  const [c4, g4] = mkT(), [c3, g3] = mkT(), [c2, g2] = mkT(), [c1, g1] = mkT();
  { const wpx = SZ[3] / mPerPxLon, hpx = SZ[3] / mPerPxLat; g4.save(); if (MIR) { g4.translate(NT, 0); g4.scale(-1, 1); } g4.drawImage(ec, HX + 0.5 - wpx / 2, HY + 0.5 - hpx / 2, wpx, hpx, 0, 0, NT, NT); g4.restore(); }
  const landAt = (() => { const d = g4.getImageData(0, 0, NT, NT).data; return (u, w) => { const x = clamp(Math.floor(u * NT), 0, NT - 1), y = clamp(Math.floor(w * NT), 0, NT - 1), i = (y * NT + x) * 4; return d[i + 1] > d[i + 2] + 5; }; })();
  // T4 detail: soft speckle on land
  { const r = rng(41); for (let k = 0; k < 9000; k++) { const u = r(), w = r(); if (!landAt(u, w)) continue; g4.fillStyle = ['rgba(110,140,70,0.25)', 'rgba(150,140,90,0.2)', 'rgba(70,100,50,0.25)'][k % 3]; g4.beginPath(); g4.arc(u * NT, w * NT, 2 + r() * 8, 0, 7); g4.fill(); } }
  fromParent(g3, c4, SZ[2] / SZ[3]);
  const kmPx = (i) => NT / (SZ[i] / 1000); // pixels per km in map i
  const wx = (i, x) => NT / 2 + x / SZ[i] * NT; // world metres -> map px
  // T3 detail: fields, towns, the river, a lake, hills
  { const r = rng(42); const lf = (u, w) => landAt(0.5 + (u - 0.5) * SZ[2] / SZ[3], 0.5 + (w - 0.5) * SZ[2] / SZ[3]);
    for (let k = 0; k < 14000; k++) { const u = r(), w = r(); if (!lf(u, w)) continue; g3.save(); g3.translate(u * NT, w * NT); g3.rotate(r() * 3); g3.fillStyle = ['rgba(150,170,80,0.35)', 'rgba(200,180,100,0.3)', 'rgba(90,130,60,0.35)', 'rgba(170,140,90,0.3)'][k % 4]; g3.fillRect(-4, -3, 4 + r() * 10, 3 + r() * 8); g3.restore(); }
    for (let k = 0; k < 90; k++) { const u = r(), w = r(); if (!lf(u, w)) continue; g3.fillStyle = 'rgba(170,130,110,0.8)'; g3.beginPath(); g3.arc(u * NT, w * NT, 1.5 + r() * 4, 0, 7); g3.fill(); }
    g3.strokeStyle = 'rgba(60,110,170,0.9)'; g3.lineWidth = 2.2; g3.beginPath(); for (let z = -150000; z <= 150000; z += 1000) { const x = z > -3000 && z < 3000 ? riverX(z) : riverX(z) + (Math.abs(z) - 3000) * 0.15 * Math.sin(z / 30000); const px = wx(2, x), py = wx(2, z); z === -150000 ? g3.moveTo(px, py) : g3.lineTo(px, py); } g3.stroke();
    g3.fillStyle = 'rgba(50,100,160,0.95)'; g3.beginPath(); g3.ellipse(wx(2, -42000), wx(2, -60000), 22, 12, 0.5, 0, 7); g3.fill(); }
  fromParent(g2, c3, SZ[1] / SZ[2]);
  // T2 detail: field patchwork, woods, villages, roads, the river, the outer town
  { const r = rng(43); for (let k = 0; k < 9000; k++) { const x = (r() - 0.5) * SZ[1], z = (r() - 0.5) * SZ[1]; if (Math.hypot(x, z) < 3400) continue; g2.save(); g2.translate(wx(1, x), wx(1, z)); g2.rotate(Math.floor(r() * 4) * 0.4 + r() * 0.2); g2.fillStyle = ['rgba(160,180,80,0.55)', 'rgba(210,190,110,0.5)', 'rgba(110,150,70,0.55)', 'rgba(180,150,100,0.5)', 'rgba(70,110,50,0.6)'][k % 5]; g2.fillRect(0, 0, 8 + r() * 30, 6 + r() * 24); g2.restore(); }
    for (let k = 0; k < 60; k++) { const x = (r() - 0.5) * SZ[1], z = (r() - 0.5) * SZ[1]; if (Math.hypot(x, z) < 5000) continue; for (let j = 0; j < 30; j++) { g2.fillStyle = ['#c87050', '#b5523a', '#e0d0b0'][j % 3]; g2.fillRect(wx(1, x) + (r() - 0.5) * 16, wx(1, z) + (r() - 0.5) * 16, 2, 2); } }
    g2.strokeStyle = 'rgba(120,110,100,0.8)'; g2.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = k * 0.7 + r() * 0.3; g2.beginPath(); g2.moveTo(wx(1, Math.cos(a) * 1500), wx(1, Math.sin(a) * 1500)); g2.lineTo(wx(1, Math.cos(a) * 16000), wx(1, Math.sin(a) * 16000)); g2.stroke(); }
    // the outer town between 1.5 and 3.5 km: roofs + streets
    for (let k = 0; k < 60000; k++) { const a = r() * 6.283, d = 1500 + Math.sqrt(r()) * 2100; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(riverX(z) - x) < 60) continue; g2.fillStyle = ['#c87050', '#b5523a', '#e8d8b8', '#a85a40', '#d8c8b0'][k % 5]; g2.fillRect(wx(1, x), wx(1, z), 1.2, 1.2); }
    g2.strokeStyle = 'rgba(60,110,170,1)'; g2.lineWidth = 70 * kmPx(1) / 1000 + 1; g2.beginPath(); for (let z = -15000; z <= 15000; z += 200) { const x = riverX(z); z === -15000 ? g2.moveTo(wx(1, x), wx(1, z)) : g2.lineTo(wx(1, x), wx(1, z)); } g2.stroke(); }
  fromParent(g1, c2, SZ[0] / SZ[1]);
  // T1: the town itself, block by block (the same houses as the 3D town)
  { g1.fillStyle = '#8a8a8c'; g1.beginPath(); g1.arc(NT / 2, NT / 2, NT * 0.52, 0, 7); g1.fill(); const k1 = NT / SZ[0];
    g1.fillStyle = '#9a9a98'; for (let bi = -31; bi <= 31; bi++) for (let bj = -31; bj <= 31; bj++) { const cx = bi * 50, cz = bj * 50 + 14; if (Math.hypot(cx, cz) > 1560) continue; g1.fillRect(wx(0, cx - 22), wx(0, cz - 22), 44 * k1, 44 * k1); }
    for (const [px, pz] of parks) { g1.fillStyle = '#6a9a4a'; g1.fillRect(wx(0, px - 21), wx(0, pz - 21), 42 * k1, 42 * k1); g1.fillStyle = '#4f7f38'; const r = rng(px * 7 + pz); for (let k = 0; k < 14; k++) { g1.beginPath(); g1.arc(wx(0, px + (r() - 0.5) * 36), wx(0, pz + (r() - 0.5) * 36), 2.5 * k1, 0, 7); g1.fill(); } }
    for (const hs of houses) { g1.fillStyle = hs.flat ? '#b8b0a4' : '#' + new THREE.Color(roofCols[hs.roof]).getHexString(); g1.fillRect(wx(0, hs.x0), wx(0, hs.z0), (hs.x1 - hs.x0) * k1 - 0.3, (hs.z1 - hs.z0) * k1 - 0.3);
      if (!hs.flat) { g1.fillStyle = 'rgba(0,0,0,0.18)'; const w = hs.x1 - hs.x0, d = hs.z1 - hs.z0; if (w > d) g1.fillRect(wx(0, hs.x0), wx(0, (hs.z0 + hs.z1) / 2), w * k1, d * k1 / 2); else g1.fillRect(wx(0, (hs.x0 + hs.x1) / 2), wx(0, hs.z0), w * k1 / 2, d * k1); } }
    g1.strokeStyle = '#3c78b4'; g1.lineWidth = 70 * k1; g1.beginPath(); for (let z = -1500; z <= 1500; z += 20) { const x = riverX(z); z === -1500 ? g1.moveTo(wx(0, x), wx(0, z)) : g1.lineTo(wx(0, x), wx(0, z)); } g1.stroke();
    g1.fillStyle = '#a8a29a'; for (let bj = -31; bj <= 31; bj++) { const z = bj * 50 + 14 + 25; if (Math.abs(z) > 1500) continue; const x = riverX(z); g1.fillRect(wx(0, x - 45), wx(0, z - 5), 90 * k1, 10 * k1); } }
  toParent(g2, c1, SZ[0] / SZ[1]); toParent(g3, c2, SZ[1] / SZ[2]); toParent(g4, c3, SZ[2] / SZ[3]);
  // the T4 map back onto the Earth texture
  { const wpx = SZ[3] / mPerPxLon, hpx = SZ[3] / mPerPxLat; const eg = ec.getContext('2d'); eg.save(); eg.translate(HX + 0.5, HY + 0.5); if (MIR) eg.scale(-1, 1); eg.globalAlpha = 0.95; eg.drawImage(c4, -wpx / 2, -hpx / 2, wpx, hpx); eg.restore(); }
  const planes = [c1, c2, c3, c4].map((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ[i], SZ[i]), new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.95, transparent: true, depthWrite: i === 0, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -1 - i })); m.rotation.x = -Math.PI / 2; m.position.y = GY; m.receiveShadow = i === 0; m.renderOrder = 4 - i; m.name = 'ground' + i; S.add(m); return m; });
  // the Earth: sphere with our map on it, a cloud shell and the atmosphere glow
  const earthG = new THREE.Group(); S.add(earthG); earthG.quaternion.copy(earthQ);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 256, 128), new THREE.MeshStandardMaterial({ map: texOf(ec), roughness: 0.85 })); earth.name = 'earth'; earthG.add(earth);
  const cloudC = mkCanvas(2048, 1024); { const g = cloudC.getContext('2d'); const r = rng(55); for (let k = 0; k < 1100; k++) { const x = r() * 2048, y = 120 + r() * 784, s = 6 + Math.pow(r(), 2) * 40; if (Math.hypot((x - HX + 2048) % 2048 - 0, y - HY) < 60 || Math.hypot(x - HX, y - HY) < 60) continue; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s * 1.8, s, r() * 0.6 - 0.3, 0, 7); g.fill(); } }
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.0025, 128, 64), new THREE.MeshStandardMaterial({ map: texOf(cloudC), transparent: true, depthWrite: false, roughness: 0.9 })); earthG.add(clouds);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.016, 96, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*f*1.6; }` })); earthG.add(atm);
  const EC = new THREE.Vector3(0, GY - RE, 0); earthG.position.copy(EC);
  // low clouds (sprites) 1.8-3.5 km up, kept away from right above you
  const cloudM = new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.8 }); const lowClouds = [];
  for (let k = 0; k < 140; k++) { let x, z; do { x = (R() - 0.5) * 50000; z = (R() - 0.5) * 50000; } while (Math.hypot(x, z) < 1800); const s = new THREE.Sprite(cloudM.clone()); const sz = 700 + R() * 2200; s.position.set(x, 1800 + R() * 1700, z); s.scale.set(sz * 1.6, sz, 1); s.userData.sz = sz; S.add(s); lowClouds.push(s); }

  // ---------------- things that pass by ----------------
  // hot-air balloon at 1 km (envelope 18 m), two waving passengers
  const balloon = new THREE.Group(); S.add(balloon); const ballP = [];
  { const stripe = (() => { const c = mkCanvas(512, 256), g = c.getContext('2d'); const cs = ['#ff4a4a', '#ffd23f', '#ff8a2a', '#3fb0ff', '#ffffff', '#7ad04a']; for (let i = 0; i < 12; i++) { g.fillStyle = cs[i % 6]; g.fillRect(i * 512 / 12, 0, 512 / 12 + 1, 256); } return texOf(c); })();
    const env = new THREE.Mesh(SP(9, 36, 24), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 })); env.scale.set(1, 1.15, 1); env.position.y = 14; balloon.add(env);
    const B = Builder(); B.add(RB(1.6, 1.1, 1.6, 0.1), M(0x9a6a3a, 0.9), 0, 0.55, 0); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(CY(0.03, 0.03, 4.2, 4), M(0x444444, 0.6), sx * 1.5, 3.4, sz * 1.5, sz * 0.25, 0, -sx * 0.25); B.add(CY(0.5, 0.6, 0.6, 12), M(0x333333, 0.5), 0, 3.0, 0); B.build(balloon);
    for (const [x, c] of [[-0.35, 0x3fb0ff], [0.4, 0xff4a7a]]) { const p = makePerson(THREE, { shirt: c, pants: 0x333344, hair: x < 0 ? 0x222222 : 0xc8502a, skin: 0xe0b08a, seed: 41 + x * 10, hairStyle: x < 0 ? 'short' : 'long' }); p.group.position.set(x, 0.1, 0); p.group.scale.setScalar(0.85); balloon.add(p.group); ballP.push(p); }
    balloon.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
  // passenger jet (~38 m long) at 9.9 km + contrails
  const jet = new THREE.Group(); S.add(jet); const trails = [];
  { const B = Builder(); const wh = M(0xf4f4f6, 0.4, 0.1), bl = M(0x2f5aa8, 0.5), gr = M(0x9aa0a8, 0.5, 0.3);
    B.add(new THREE.CapsuleGeometry(2.0, 32, 8, 16), wh, 0, 0, 0, 0, 0, Math.PI / 2); B.add(BX(34, 0.5, 5.5), wh, 1.5, -0.6, 0, 0, 0, 0, [1, 1, 1]); B.add(BX(12, 0.4, 3), wh, -15, 0.6, 0); B.add(BX(0.5, 6, 4), bl, -16, 3.4, 0); B.add(BX(30, 0.3, 0.3), bl, 0, 0.6, 2.0);
    for (const s of [-1, 1]) B.add(CY(1.1, 1.1, 4.2, 14), gr, 3.2, -1.6, s * 7, 0, 0, Math.PI / 2);
    B.build(jet); jet.rotation.y = 0; // flies along +x
    const tm = new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.6 }); for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(tm.clone()); S.add(s); trails.push(s); } }
  // the ISS (~109 m truss, solar wings) at 415 km
  const iss = new THREE.Group(); S.add(iss);
  { const B = Builder(); const al = M(0xd8dce4, 0.4, 0.6), pan = new THREE.MeshStandardMaterial({ color: 0x1a3a7a, roughness: 0.3, metalness: 0.6, emissive: 0x0a1a3a, emissiveIntensity: 0.4 }), gold = M(0xd8b04a, 0.4, 0.7);
    B.add(BX(109, 3, 3), al, 0, 0, 0); for (const x of [-48, -34, 34, 48]) for (const s of [-1, 1]) B.add(BX(12, 0.3, 34), pan, x, 0, s * 19); for (let i = 0; i < 5; i++) B.add(CY(2.1, 2.1, 9, 14), i % 2 ? al : gold, 0, -1, -14 + i * 7.5, Math.PI / 2, 0, 0); B.add(BX(14, 0.3, 6), M(0xeeeeee, 0.6), 18, -1, -6); B.build(iss, false); }
  // the Moon (true size, 384,400 km away)
  const moonT = (() => { const c = mkCanvas(1024, 512), g = c.getContext('2d'); g.fillStyle = '#b4b4b0'; g.fillRect(0, 0, 1024, 512); const r = rng(12); for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(80,80,86,0.35)'; g.beginPath(); g.ellipse(r() * 1024, 100 + r() * 312, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, 7); g.fill(); } for (let k = 0; k < 900; k++) { const x = r() * 1024, y = r() * 512, s = 1 + Math.pow(r(), 3) * 20; g.strokeStyle = 'rgba(60,60,60,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke(); } return texOf(c); })();
  const MOONP = new THREE.Vector3(-3.5e6, 3.84e8, 1.4e7).normalize().multiplyScalar(3.844e8).add(new THREE.Vector3(0, GY, 0));
  const moon = new THREE.Mesh(SP(1.737e6, 64, 32), new THREE.MeshStandardMaterial({ map: moonT, roughness: 0.95 })); moon.position.copy(MOONP); moon.name = 'moon'; S.add(moon);
  // the Sun, 149.6 million km away in the direction of the sunlight
  const SUNP = SUND.clone().multiplyScalar(1.496e11);
  const sunBall = new THREE.Mesh(SP(6.96e8, 48, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a0, toneMapped: false, fog: false })); sunBall.position.copy(SUNP); S.add(sunBall);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffb040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sunGlow.position.copy(SUNP); S.add(sunGlow);
  const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff4d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sunCore.position.copy(SUNP); S.add(sunCore);
  // planets + orbits (ecliptic through the Sun-Earth line)
  const eclN = new THREE.Vector3(1, 0, 0).cross(SUND).normalize(); const eA = new THREE.Vector3(1, 0, 0), eB = SUND.clone().negate(); // orbit plane basis (eB points from the Sun to us)
  const AU = 1.496e11; const PL = [[0.387, 0xc8b8a8, 2.4], [0.723, 0xf0d8a0, 1.6], [1.0, 0x5aa0ff, 0], [1.524, 0xe8704a, 0.9], [5.2, 0xe8c090, 3.6], [9.54, 0xf0dca0, 4.4], [19.2, 0x9ae0e8, 5.3], [30.07, 0x5a7aff, 0.5]];
  const orbits = [], pdots = []; const dotT = softTex(THREE, 64);
  for (const [a, c, ph] of PL) { const pts = []; for (let i = 0; i <= 256; i++) { const t = i / 256 * 6.2832; pts.push(SUNP.clone().addScaledVector(eA, Math.sin(t) * a * AU).addScaledVector(eB, Math.cos(t) * a * AU)); }
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.35, fog: false, depthWrite: false })); S.add(ln); orbits.push(ln);
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.position.copy(SUNP).addScaledVector(eA, Math.sin(ph) * a * AU).addScaledVector(eB, Math.cos(ph) * a * AU); S.add(p); pdots.push(p); }
  // Voyager 1: one light-day (2.59e13 m) from the Sun, with its path
  const VOYP = SUNP.clone().add(new THREE.Vector3(-0.6e13, 1.0e13, 2.3e13).normalize().multiplyScalar(2.59e13));
  const voyIcon = (() => { const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 60); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.2, 'rgba(160,220,255,0.5)'); gr.addColorStop(1, 'rgba(160,220,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(64, 56, 20, 8, 0, Math.PI, 0); g.fill(); g.fillRect(61, 56, 6, 22); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 70); g.lineTo(100, 92); g.moveTo(64, 72); g.lineTo(32, 96); g.stroke(); return texOf(c); })();
  const voy = new THREE.Sprite(new THREE.SpriteMaterial({ map: voyIcon, transparent: true, depthWrite: false, fog: false })); voy.position.copy(VOYP); S.add(voy);
  const voyPath = (() => { const pts = []; for (let i = 0; i <= 80; i++) pts.push(SUNP.clone().lerp(VOYP, i / 80)); const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xa0dcff, dashSize: 4e11, gapSize: 3e11, transparent: true, opacity: 0.8, fog: false })); l.computeLineDistances(); S.add(l); return l; })();
  // nearby stars (real distances in light-years; directions are ours). Proxima first.
  const NEARS = [[4.24, 0xff8a5a, 1.0, [-0.25, 0.80, 0.45]], [4.37, 0xfff2c0, 1.5, [-0.2, 0.81, 0.47]], [5.96, 0xff9a6a, 0.9, [0.5, 0.3, -0.6]], [7.86, 0xff8a5a, 0.8, [-0.7, -0.2, 0.3]], [8.29, 0xffa070, 0.8, [0.3, -0.5, 0.6]], [8.6, 0xd8e8ff, 2.2, [0.4, 0.2, 0.75]], [8.73, 0xff8a5a, 0.8, [-0.6, 0.4, -0.5]], [9.7, 0xffb080, 0.8, [0.75, 0.3, 0.2]], [10.5, 0xffd8a0, 1.2, [-0.3, 0.2, -0.9]], [11.4, 0xffffff, 1.6, [-0.5, 0.6, -0.4]], [11.9, 0xffd0a0, 1.0, [0.6, -0.3, -0.6]], [3.5e1, 0xfff0d0, 2.0, [0.1, 0.5, -0.8]]];
  const nstars = NEARS.map(([d, c, b, dir]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.copy(new THREE.Vector3(...dir).normalize().multiplyScalar(d * LY)); s.userData.b = b; S.add(s); return s; });
  // the Milky Way (face-on, our own particle model): disc 100,000 ly, the Sun 26,000 ly from the centre
  function galaxy(n, rMax, seed, arms, tilt, c1, c2) { const r = rng(seed); const pos = new Float32Array(n * 3), cl = new Float32Array(n * 3); const a = new THREE.Color(c1), b = new THREE.Color(c2), cc = new THREE.Color(), core = new THREE.Color(0xffd890);
    for (let i = 0; i < n; i++) { let x, y, z; const k = r(); if (k < 0.18) { const rr = Math.pow(r(), 1.8) * rMax * 0.14; const t = r() * 6.283, p = Math.acos(2 * r() - 1); x = rr * Math.sin(p) * Math.cos(t); z = rr * Math.sin(p) * Math.sin(t); y = rr * Math.cos(p) * 0.5; cc.copy(core).lerp(b, r() * 0.3); }
      else { const rr = rMax * (0.08 + Math.pow(r(), 0.9) * 0.92); const arm = Math.floor(r() * arms); const th = arm * 6.283 / arms + Math.log(rr / (rMax * 0.08)) / Math.tan(0.24) + (r() - 0.5) * (k < 0.8 ? 0.45 : 3.0); x = rr * Math.cos(th); z = rr * Math.sin(th); y = (r() - 0.5) * rMax * 0.02; cc.copy(a).lerp(b, r()); if (r() < 0.04) cc.set(0xff7ab0); }
      pos.set([x, y, z], i * 3); cl.set([cc.r, cc.g, cc.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6 * PX, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; const gg = new THREE.Group(); gg.add(p); if (tilt) gg.rotation.set(tilt[0], tilt[1], tilt[2]); return gg; }
  const mw = galaxy(90000, 50000, 3, 4, null, 0xbfd8ff, 0xfff0e0); mw.scale.setScalar(LY); mw.position.set(0, 0, 26000 * LY); mw.rotation.y = 0.6; S.add(mw);
  const andro = galaxy(50000, 110000, 5, 2, [1.34, 0.2, 0.5], 0xd8e0ff, 0xffe8d0); andro.scale.setScalar(LY); andro.position.set(-0.3e22, 1.7e22, 1.6e22); S.add(andro);
  const tri = galaxy(10000, 30000, 7, 2, [0.9, 0.0, 0.3], 0xc8d8ff, 0xffffff); tri.scale.setScalar(LY); tri.position.set(-0.6e22, 1.75e22, 1.75e22); S.add(tri);
  // the cosmic web: filaments of galaxies inside the observable universe (radius 46.5 billion ly)
  const RU = 4.4e26; const web = (() => { const r = rng(17); const nodes = []; for (let i = 0; i < 420; i++) { const u = Math.cbrt(r()) * 0.98, t = r() * 6.283, p = Math.acos(2 * r() - 1); nodes.push(new THREE.Vector3(u * Math.sin(p) * Math.cos(t), u * Math.cos(p), u * Math.sin(p) * Math.sin(t))); }
    const n = 90000, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3); const cc = new THREE.Color(); let i = 0; const pal = [0x8a7aff, 0x5ab0ff, 0xff8ad8, 0xffc890];
    const near = nodes.map((a) => nodes.map((b, j) => [a.distanceTo(b), j]).sort((x, y) => x[0] - y[0]).slice(1, 4));
    while (i < n) { const ai = Math.floor(r() * nodes.length); const a = nodes[ai]; if (r() < 0.25) { const s = 0.02; pos.set([a.x + (r() - 0.5) * s, a.y + (r() - 0.5) * s, a.z + (r() - 0.5) * s], i * 3); cc.set(0xffe0f0); }
      else { const b = nodes[near[ai][Math.floor(r() * 3)][1]]; const u = r(); const j = 0.012; pos.set([lerp(a.x, b.x, u) + (r() - 0.5) * j, lerp(a.y, b.y, u) + (r() - 0.5) * j, lerp(a.z, b.z, u) + (r() - 0.5) * j], i * 3); cc.set(pal[Math.floor(r() * 4)]); }
      cl.set([cc.r, cc.g, cc.b], i * 3); i++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5 * PX, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; const gg = new THREE.Group(); gg.add(p); gg.scale.setScalar(RU); S.add(gg); return gg; })();
  const edgeT = (() => { const c = mkCanvas(512, 512), g = c.getContext('2d'); const gr = g.createRadialGradient(256, 256, 180, 256, 256, 256); gr.addColorStop(0, 'rgba(255,170,120,0)'); gr.addColorStop(0.82, 'rgba(255,150,110,0.55)'); gr.addColorStop(0.9, 'rgba(255,190,150,0.35)'); gr.addColorStop(1, 'rgba(255,150,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); return texOf(c); })();
  const spiralT = (() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.translate(128, 128); g.scale(1, 0.38); g.rotate(0.5); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 110); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(0.25, 'rgba(220,215,255,0.55)'); gr.addColorStop(1, 'rgba(160,170,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill();
    g.strokeStyle = 'rgba(230,235,255,0.55)'; g.lineWidth = 9; for (let a = 0; a < 2; a++) { g.beginPath(); for (let k = 0; k < 60; k++) { const th = a * Math.PI + k * 0.09, r = 12 + k * 1.7; const x = Math.cos(th) * r, y = Math.sin(th) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } return texOf(c); })();
  const aGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: spiralT, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, rotation: 0.5 })); S.add(aGlow);
  const mGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xbfc8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); S.add(mGlow);
  const uBall = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xd890ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); S.add(uBall);
  const uEdge = new THREE.Sprite(new THREE.SpriteMaterial({ map: edgeT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); uEdge.scale.setScalar(RU * 2 * 1.2); S.add(uEdge);
  // background stars (a shell that moves with the camera: they are too far for parallax)
  const bgStars = (() => { const r = rng(21), n = 6000, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3); const cc = new THREE.Color(); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, t = r() * 6.283, s = Math.sqrt(1 - u * u); pos.set([s * Math.cos(t), u, s * Math.sin(t)], i * 3); cc.setHSL(0.08 + r() * 0.5, 0.4, 0.55 + r() * 0.4); cl.set([cc.r, cc.g, cc.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8 * PX, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); p.frustumCulled = false; S.add(p); return p; })();
  // "you are here" ping (a soft orange ring that keeps a constant size on screen)
  const pingT = (() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.strokeStyle = 'rgba(255,170,60,1)'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 40); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return texOf(c); })();
  const ping = new THREE.Sprite(new THREE.SpriteMaterial({ map: pingT, transparent: true, depthWrite: false, depthTest: false, fog: false })); ping.renderOrder = 20; S.add(ping);

  // ---------------- characters ----------------
  const heroOpts = { shirt: 0x2fb39a, pants: 0x2f4a8a, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' };
  const P = makePerson(THREE, heroOpts); P.group.rotation.order = 'XYZ'; terr.add(P.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; terr.add(mit); const MC = mit.userData.cat;
  const remote = new THREE.Group(); { const b = new THREE.Mesh(RB(0.05, 0.022, 0.17, 0.01), M(0x222228, 0.5)); remote.add(b); const bt = new THREE.Mesh(CY(0.01, 0.01, 0.01, 10), EM(0xff3a3a, 0.9)); bt.position.set(0, 0.014, 0.04); remote.add(bt); remote.traverse(o => { if (o.isMesh) o.castShadow = true; }); } terr.add(remote);
  const marbleT = (() => { const c = mkCanvas(256, 128), g = c.getContext('2d'); g.fillStyle = '#1a1040'; g.fillRect(0, 0, 256, 128); const r = rng(8); for (let k = 0; k < 700; k++) { g.fillStyle = ['#8a7aff', '#5ab0ff', '#ff8ad8', '#ffc890', '#ffffff'][k % 5]; g.fillRect(r() * 256, r() * 128, 1.5, 1.5); } return texOf(c); })();
  const marble = new THREE.Mesh(SP(0.016, 24, 16), new THREE.MeshStandardMaterial({ map: marbleT, emissive: 0xffffff, emissiveMap: marbleT, emissiveIntensity: 1.2, roughness: 0.1, metalness: 0.1 })); terr.add(marble);
  const marbleGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xff9ae0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.6 })); marble.add(marbleGlow); marbleGlow.scale.setScalar(0.09); marbleGlow.material.opacity = 0.5;
  // THE PIGEON: on the couch backrest, judging
  const pig = new THREE.Group(); const pigW = []; let pigHead; { const gm = M(0x8a909c, 0.7), dk = M(0x5a606c, 0.7); const b = new THREE.Mesh(SP(0.11, 14, 10), gm); b.scale.set(1, 0.85, 1.5); pig.add(b); pigHead = new THREE.Group(); pigHead.position.set(0, 0.11, 0.12); pig.add(pigHead);
    const hd = new THREE.Mesh(SP(0.065, 12, 10), dk); pigHead.add(hd); for (const sx of [-1, 1]) { const ey = new THREE.Mesh(SP(0.018, 8, 6), M(0xff8a2a, 0.4)); ey.position.set(sx * 0.04, 0.015, 0.04); pigHead.add(ey); const pu = new THREE.Mesh(SP(0.009, 6, 6), M(0x111111, 0.4)); pu.position.set(sx * 0.047, 0.018, 0.05); pigHead.add(pu); }
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 8), M(0xe8c8a0, 0.5)); bk.rotation.x = Math.PI / 2; bk.position.set(0, -0.005, 0.075); pigHead.add(bk); const nk = new THREE.Mesh(SP(0.06, 10, 8), M(0x6a9a8a, 0.5, 0.3)); nk.position.set(0, 0.06, 0.08); pig.add(nk);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(SP(0.08, 10, 6), gm); w.scale.set(0.4, 0.5, 1.4); w.position.set(sx * 0.09, 0.0, -0.02); pig.add(w); pigW.push(w); }
    pig.traverse(o => { if (o.isMesh) o.castShadow = true; }); } terr.add(pig);
  // THE FILMER: on the next roof with his phone up
  const fil = makePerson(THREE, { shirt: 0xff5a8a, pants: 0x2a2a3a, hair: 0x1a1410, skin: 0xd8a47e, shoe: 0xffffff, seed: 23, hairStyle: 'side' }); terr.add(fil.group);
  const phone = new THREE.Mesh(BX(0.08, 0.15, 0.012), EM(0xcfe6ff, 0.8)); terr.add(phone);
  const mcam = makeCatCam(THREE, 0xf0a040, 0xffe0c0);

  await document.fonts.ready;

  // ---------------- helpers ----------------
  const moodAt = (t) => t < 3.2 ? 'happy' : t < 6.4 ? 'sleepy' : t < 10.3 ? 'unimpressed' : t < 13.8 ? 'shock' : t < 17.2 ? 'annoyed' : t < 21.2 ? 'unimpressed' : t < 25.5 ? 'smug' : t < 29.9 ? 'shock' : t < 41.8 ? 'unimpressed'
    : t < 48.4 ? 'smug' : t < 51.8 ? 'smug' : t < T_GO ? 'annoyed' : t < T_MARB ? 'unimpressed' : t < 80.6 ? 'smug' : t < 84 ? 'unimpressed' : 'happy';
  const heroFace = (t) => { if (t < 3.2) return { brows: 'neutral', eyes: 0.8, mouth: 'flat', look: [0, 0] }; if (t < 6.4) return { brows: 'worried', eyes: 0.75, mouth: 'flat', look: [0.3, 0] }; if (t < 10.3) return { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0, -0.2] };
    if (t < 13.8) return { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0, 0.3] }; if (t < T_SIT) { const st = Math.floor((t - 13.8) / 4.1) % 3; return [{ brows: 'up', eyes: 1.35, mouth: 'open', open: 1.2, look: [0, 0.5] }, { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.3, 0.4] }, { brows: 'worried', eyes: 1.2, mouth: 'smile', look: [-0.2, 0.5] }][st]; }
    if (t < T_GO) return { brows: 'angry', eyes: 1.0, mouth: 'flat', look: [0, -0.6] }; if (t < T_MARB) return { brows: 'up', eyes: 1.3, mouth: 'open', open: 1.0, look: [0, 0.5] }; if (t < 84) return { brows: 'up', eyes: 1.35, mouth: 'o', look: [0.2, -0.4] }; return { brows: 'neutral', eyes: 0.8, mouth: 'flat', look: [0, 0] }; };
  // camera poses (metres): opening 3/4 view from the TV side, and straight down over the middle of you + Mittens
  const C0 = new THREE.Vector3(0, 0.66, -0.36);
  const OPEN_P = new THREE.Vector3(2.0, 2.05, 1.05), OPEN_L = new THREE.Vector3(0.0, 0.62, -0.3);
  const KH = 1; // camera height above C0 = d
  const zoomAt = (t) => smooth(83.15, 83.3, t) * (1 - smooth(83.85, 84.0, t)); // the one boom zoom (Mittens' deadpan face)
  const fade = (s, a, b, c, d2) => smooth(a, b, s) * (1 - smooth(c, d2, s));

  function update(tt) {
    const mood = moodAt(tt); let s = zs(tt); const marbleMode = tt >= T_MARB; const sv = marbleMode ? 0 : s; const d = Math.pow(10, sv);
    const out = { tt, mood, s, env: 0.4, exposure: 0.95, sat: 1.2, contrast: 1.05, voff: 1.8, bloom: 0.22, bloomThreshold: 0.9 };
    // ---- characters on the couch ----
    { const G = P.group; G.rotation.set(-(Math.PI / 2 - 0.36), 0, 0); G.position.set(0.05, 0.2, 0.86); // lying on the couch, head on the pillow (-z), face up toward the TV
      P.legL.rotation.set(-0.36, 0, -0.05); P.legR.rotation.set(-0.36, 0, 0.12); P.armL.rotation.set(-0.5, 0, -0.35); P.armR.rotation.set(-0.5, 0, 0.35);
      const holding = tt < 13.4 || (tt > T_GRAB && tt < T_GO + 0.6) || (tt > 56.6 && !marbleMode && false);
      if (tt > 9.8 && tt < 13.4) { const u = smooth(9.8, 10.6, tt); P.armR.rotation.set(lerp(-0.5, -1.25, u), 0, lerp(0.35, 0.1, u)); }
      if (tt > T_GRAB && tt < T_GO + 0.6) { const u = smooth(T_GRAB, T_GRAB + 0.5, tt); P.armR.rotation.set(lerp(-0.5, -1.3, u), 0, lerp(0.35, 0.1, u)); }
      if (tt > 1.2 && tt < 3.0) P.armL.rotation.set(-0.7, 0, -0.2 + 0.15 * Math.sin(tt * 6)); // pets Mittens
      setFace(P, heroFace(tt)); const look = tt < T_PRESS ? 0.1 : (tt > T_SIT && tt < T_GO) ? 0.15 : (marbleMode && tt < 84) ? 0.55 : -0.25; const hY = tt < T_PRESS ? 0.55 : marbleMode ? 0.55 * smooth(T_MARB + 0.3, T_END, tt) : 0.55 * (1 - smooth(T_PRESS, T_TOP, tt)); P.headPivot.rotation.set(look, hY, 0); life(P, tt, 0.5);
      G.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv); terr.worldToLocal(tv);
      const onBelly = new THREE.Vector3(-0.13, 0.76, 0.02);
      if (holding) { remote.position.copy(tv).add(v.set(0, 0.02, 0.02)); remote.rotation.set(-0.6, 0, 0); } else { remote.position.copy(onBelly); remote.rotation.set(0, 0.3, 0); }
      if (tt > 13.0 && tt < 13.6) { const u = smooth(13.0, 13.6, tt); remote.position.copy(tv).lerp(onBelly, u); }
      // Mittens: loafing on your belly, batting the marble; sits on the remote at T_SIT; bats the marble at the end
      const sitU = smooth(T_SIT, T_SIT + 0.6, tt) * (1 - smooth(T_GRAB, T_GRAB + 0.4, tt)); mit.position.set(lerp(0.03, -0.11, sitU), 0.74 + 0.025 * sitU, lerp(-0.12, 0.0, sitU)); const tdU = marbleMode ? 1 - smooth(T_MARB + 0.3, T_MARB + 1.1, tt) : smooth(T_PRESS, T_TOP, tt); mit.rotation.set(0, lerp(1.25, Math.PI, tdU) + 0.4 * sitU + 0.1 * Math.sin(tt * 0.4), 0); mit.scale.setScalar(0.92);
      setCatFace(mit, zoomAt(tt) > 0 ? 'unimpressed' : mood, 0.3); catLife(mit, tt, 1.2);
      const top = tt > T_TOP - 1.0 && !marbleMode ? 1 : marbleMode ? 1 - smooth(T_MARB + 0.5, T_MARB + 1.1, tt) : 0; MC.headPivot.rotation.set(-0.45 * top + 0.05, 0.25 * Math.sin(tt * 0.7), 0);
      const bat = pulse(tt, 1.6, 0.4) + pulse(tt, 5.0, 0.4) + pulse(tt, 8.4, 0.4) + pulse(tt, 79.0, 0.5) + pulse(tt, 83.2, 0.4) + pulse(tt, 85.8, 0.4); MC.legs[1].rotation.x = -1.0 * bat; MC.legs[3].rotation.x = -0.4 * bat;
      const mr = 0.03 * Math.sin(tt * 0.8) + 0.03 * bat; marble.position.set(0.05 + mr, 0.765, 0.13); marble.rotation.y = tt * 0.6;
      // the pigeon on the backrest, judging; looks up when you zoom out; flies off at 19 s
      const fly = Math.max(0, tt - 19.2); pig.position.set(-0.42 - fly * 1.5, 1.04 + fly * 1.2 + (fly > 0 ? 0.1 * Math.sin(tt * 18) : 0), -0.55 - fly * 0.8); pig.rotation.set(0, 1.2 + (fly > 0 ? 0.6 : 0), 0); pig.visible = (tt < 24 || marbleMode);
      if (marbleMode) pig.position.set(-0.42, 1.04, -0.55);
      const tilt = tt > 13.8 && tt < 19.2 ? Math.sin(tt * 5) * 0.5 : 0.15 * Math.sin(tt * 1.3); pigHead.rotation.set(tt > 13.8 && tt < 19.2 ? -0.9 : 0, 0.4 * Math.sin(tt * 0.9), tilt); const fl = fly > 0 ? Math.sin(tt * 30) * 0.9 : 0; pigW[0].rotation.z = fl; pigW[1].rotation.z = -fl;
      // the Filmer on the next roof
      fil.group.position.set(10.5, 1.55, 0.5); fil.group.rotation.set(0, -1.3, 0); fil.armR.rotation.set(-2.3, 0, 0.15); fil.armL.rotation.set(-2.1, 0, -0.25); fil.headPivot.rotation.set(-0.7, 0, 0);
      setFace(fil, tt > 22 && tt < 25.5 ? { brows: 'angry', eyes: 0.9, mouth: 'open', open: 0.8 + 0.3 * Math.sin(tt * 9) } : { brows: 'up', eyes: 1.1, mouth: 'o' }); life(fil, tt, 0.4); fil.group.updateMatrixWorld(true); fil.armR.userData.end.getWorldPosition(tv); terr.worldToLocal(tv); phone.position.copy(tv).add(v.set(-0.05, 0.12, 0)); phone.rotation.set(-0.3, -1.3, 0); }
    // cars
    for (let i = 0; i < NC; i++) { const c = cars[i]; let p = ((c.off + c.v * tt) % 460 + 460) % 460 - 230; const x = c.ns ? c.c + (c.v > 0 ? 2 : -2) : p, z = c.ns ? p : c.c + (c.v > 0 ? 2 : -2); m4.compose(v.set(x, GY + 0.55, z), q.setFromEuler(e.set(0, c.ns ? (c.v > 0 ? 0 : Math.PI) : (c.v > 0 ? Math.PI / 2 : -Math.PI / 2), 0)), sc.set(1, 1, 1)); carBody.setMatrixAt(i, m4); m4.compose(v.set(x, GY + 1.15, z), q, sc); carTop.setMatrixAt(i, m4); }
    carBody.instanceMatrix.needsUpdate = carTop.instanceMatrix.needsUpdate = true;
    // ---- what is visible at this scale ----
    const camNow = new THREE.Vector3(C0.x, C0.y + d, C0.z); const near = sv < 3.3, cityOn = sv < 3.2; city.visible = cityOn || marbleMode; terr.visible = sv < 3.0 || marbleMode;
    const pv = [fade(sv, -9, -8, 3.0, 3.25), fade(sv, -9, -8, 3.95, 4.25), fade(sv, -9, -8, 4.9, 5.2), fade(sv, -9, -8, 5.95, 6.3)];
    planes.forEach((pl, i) => { pl.visible = pv[i] > 0.002 && (!marbleMode); pl.material.opacity = pv[i]; pl.position.y = GY + d * 1e-4 * (4 - i) * 0; });
    planes[0].material.opacity = 1; planes[0].visible = pv[0] > 0.002 || marbleMode; planes[0].material.transparent = pv[0] < 0.999; // the town map sits under the 3D town
    earthG.visible = sv > 4.5 && !marbleMode; const cl = smooth(5.6, 6.3, sv); clouds.material.opacity = cl; clouds.visible = cl > 0.01;
    lowClouds.forEach(c => { const dd = Math.abs(c.position.y - (C0.y + d)); const vis = sv > 2.4 && sv < 5.4 && !marbleMode; c.visible = vis; if (vis) c.material.opacity = 0.75 * clamp(dd / (c.userData.sz * 0.8)) * fade(sv, 2.4, 2.7, 5.0, 5.4); });
    // balloon at 1 km drifting across (25 - 29 s)
    { const vis = tt > 24.0 && tt < 30.0 && !marbleMode; balloon.visible = vis; if (vis) { const u = tt - 26.4; balloon.position.set(-6 + u * 5.5, 1000 - 32, 10 - u * 1.2); balloon.rotation.y = tt * 0.1; ballP.forEach((p, i) => { setFace(p, { brows: 'up', eyes: 1.3, mouth: 'open', open: 1.1 }); p.headPivot.rotation.set(-0.9, 0, 0); p.armR.rotation.set(-2.8 + 0.4 * Math.sin(tt * 8 + i), 0, 0.3); p.armL.rotation.set(-0.4, 0, -0.2); life(p, tt, 0.5); }); } }
    // jet at 9.9 km (30 - 32.5 s)
    { const vis = tt > 29.6 && tt < 33.2 && !marbleMode; jet.visible = vis; const jx = -60 + (tt - 30.0) * 60; const jy = C0.y + d - 140; jet.position.set(jx, jy, 8); jet.rotation.set(0, 0, 0);
      trails.forEach((s2, i) => { s2.visible = vis; const k = i / trails.length; s2.position.set(jx - 22 - k * 140, jy - 0.5, 8 + (i % 2 ? 7 : -7)); const sz = 4 + k * 12; s2.scale.set(sz, sz, 1); s2.material.opacity = 0.55 * (1 - k); }); }
    // ISS at 415 km (37.6 - 39.8 s)
    { const vis = tt > 37.2 && tt < 40.2 && !marbleMode; iss.visible = vis; iss.position.set((tt - 38.7) * 300, C0.y + d - 300, 30); iss.rotation.set(0.15, 0.4, 0.05); }
    moon.visible = sv > 7.4 && sv < 12.5 && !marbleMode; sunBall.visible = sunGlow.visible = sunCore.visible = sv > 10.3 && sv < 19.5;
    { const dc = cam.position.distanceTo(SUNP) || 1; const k = fade(sv, 10.3, 11.3, 17.5, 19.5); sunGlow.scale.setScalar(dc * 0.09 * (sv > 14 ? 0.6 : 1)); sunGlow.material.opacity = k; sunCore.scale.setScalar(dc * 0.022); sunCore.material.opacity = k; }
    const ok = fade(sv, 11.2, 12.0, 15.4, 16.2); orbits.forEach(o => { o.visible = ok > 0.01; o.material.opacity = 0.35 * ok; }); pdots.forEach((p, i) => { p.visible = ok > 0.01 && i !== 2; p.material.opacity = ok; p.scale.setScalar(cam.position.distanceTo(p.position) * (i > 3 ? 0.012 : 0.008)); });
    const vk = fade(sv, 13.2, 13.8, 15.8, 16.4); voy.visible = voyPath.visible = vk > 0.01; voy.material.opacity = vk * (0.75 + 0.25 * Math.sin(tt * 6)); voyPath.material.opacity = 0.8 * vk; voy.scale.setScalar(cam.position.distanceTo(VOYP) * 0.12);
    const nk = fade(sv, 15.6, 16.4, 19.0, 19.8); nstars.forEach((st, i) => { st.visible = nk > 0.01; st.material.opacity = nk; st.scale.setScalar(cam.position.distanceTo(st.position) * 0.03 * st.userData.b * (i === 0 ? 1.8 + 0.3 * Math.sin(tt * 4) : 1)); });
    const gk = fade(sv, 18.6, 20.0, 24.6, 25.4); mw.visible = gk > 0.01; mw.children[0].material.opacity = 0.6 * gk * clamp(50000 * LY / Math.pow(10, sv) / 0.06); mGlow.visible = gk > 0.01; mGlow.material.opacity = 0.35 * gk * (1 - clamp(50000 * LY / Math.pow(10, sv) / 0.1)); { const k = 0.02; mGlow.position.copy(camNow).lerp(mw.position, k); mGlow.scale.setScalar(1.1e5 * LY * k); }
    const ak = fade(sv, 21.6, 22.4, 24.6, 25.4); andro.visible = tri.visible = ak > 0.01; andro.children[0].material.opacity = tri.children[0].material.opacity = 0.25 * ak; aGlow.visible = ak > 0.01; aGlow.material.opacity = 0.95 * ak; { const k = 0.02; aGlow.position.copy(camNow).lerp(andro.position, k); aGlow.scale.setScalar(2.6e5 * LY * k); }
    const wk = smooth(24.2, 25.6, sv) * (marbleMode ? 0 : 1); web.visible = wk > 0.01; const uAng = RU / Math.pow(10, sv); web.children[0].material.opacity = 0.85 * wk * Math.max(0.35, clamp(uAng / 0.05)); uBall.visible = sv > 26.5 && !marbleMode; uBall.material.opacity = smooth(26.5, 27.6, sv) * 0.9; { const k = 0.02; uBall.position.copy(camNow).multiplyScalar(1 - k); uBall.scale.setScalar(Math.max(RU * 1.4, Math.pow(10, sv) * 0.03) * k); } uEdge.visible = sv > 25.4 && !marbleMode; uEdge.material.opacity = smooth(25.4, 26.6, sv);
    const bk = fade(sv, 4.6, 5.4, 16.0, 18.2) * (marbleMode ? 0 : 1); bgStars.visible = bk > 0.01; bgStars.material.opacity = bk;
    // ---- camera ----
    let camP, camL, up = new THREE.Vector3(0, 0, -1), fov = 46;
    const topP = C0.clone().add(v.set(0, KH * d + 0.8, 0));
    if (tt < T_PRESS) { camP = OPEN_P.clone(); camL = OPEN_L.clone(); up.set(0, 1, 0); camP.x += 0.03 * Math.sin(tt * 0.3); }
    else if (tt < T_TOP) { const u = smooth(T_PRESS, T_TOP, tt); camP = OPEN_P.clone().lerp(C0.clone().add(v.set(0, 1.8, 0)), u); camP.y += Math.sin(Math.PI * u) * 0.35; camL = OPEN_L.clone().lerp(C0, u); up.set(0, 1, 0).lerp(new THREE.Vector3(0, 0, -1), u).normalize(); }
    else if (!marbleMode) { camP = topP; camL = C0.clone(); }
    else { // the marble: the universe ball has become Mittens' marble; keep pulling back to the opening shot
      const mw0 = new THREE.Vector3(); marble.getWorldPosition(mw0); const ang = Math.atan(RU / Math.pow(10, zs(T_MARB))); const h0 = 0.016 / Math.tan(ang);
      const u = smooth(T_MARB + 0.3, T_END, tt); const pA = mw0.clone().add(v.set(0, h0 * Math.pow(Math.max(1, 1.4 / h0), smooth(T_MARB, T_MARB + 1.0, tt)), 0)); camP = pA.lerp(OPEN_P, u); camL = mw0.clone().lerp(OPEN_L, u); up.set(0, 0, -1).lerp(new THREE.Vector3(0, 1, 0), u).normalize();
      const z = zoomAt(tt); if (z > 0) { MC.head.getWorldPosition(tv); camL.lerp(tv, z); fov = lerp(46, 20, z); } }
    if (tt > T_TOP && !marbleMode && tt < T_BACK + 0.5 && tt > T_SIT && false) {}
    cam.position.copy(camP); cam.up.copy(up); cam.lookAt(camL); cam.fov = fov; const dist = camP.distanceTo(camL);
    cam.near = Math.max(0.02, dist * 4e-4); cam.far = Math.max(2e4, dist * 3e3); cam.updateProjectionMatrix();
    bgStars.position.copy(cam.position); bgStars.scale.setScalar(Math.max(1, dist) * 50);
    // ping: you are here
    { const pk = marbleMode ? 0 : fade(sv, 2.2, 2.8, 22.5, 23.5); ping.visible = pk > 0.01; ping.position.set(0, 0.5, 0); const ph = (tt * 0.8) % 1; ping.scale.setScalar(d * 0.07 * (0.8 + 0.4 * ph)); ping.material.opacity = pk * (1 - 0.6 * ph); }
    // lights + haze
    sun.position.copy(SUND).multiplyScalar(Math.max(30, d * 3)).add(C0); sun.target.position.copy(C0); sun.castShadow = sv < 2.6 || marbleMode; { const c = sun.shadow.camera; const r2 = clamp(d * 1.4, 6, 140); if (c.right !== r2) { c.left = -r2; c.right = r2; c.top = r2; c.bottom = -r2; c.near = 0.5; c.far = Math.max(80, d * 8); c.updateProjectionMatrix(); } }
    fill.position.set(-3, 4, 6).add(C0); fill.target.position.copy(C0); faceL.position.copy(cam.position).lerp(C0, 0.6); faceL.intensity = sv < 1.5 || marbleMode ? 2 : 0;
    sky.visible = tt < T_TOP + 0.5 || tt > T_MARB + 1.0; sky.position.copy(cam.position);
    S.fog.density = marbleMode ? 0 : (0.25 / Math.max(50, d)) * (1 - smooth(4.4, 5.1, sv)) * smooth(1.6, 2.4, sv);
    hemi.intensity = sv > 5.5 && !marbleMode ? 0.35 : 1.0;
    out.scene = S; out.camera = cam; out.dof = (sv < 0.6 || marbleMode) && zoomAt(tt) < 0.01 ? 0.03 : 0; out.focusY = 0.5; out.focusH = 0.3;
    out.focus = (sv < 2.4 || marbleMode) ? P.group : sv < 4.5 ? planes[0] : earth;
    out.space = sv > 5.2 && !marbleMode; out.vignette = sv > 5.2 && !marbleMode ? 0.35 : 0.2; out.bloom = marbleMode ? 0.22 : sv > 20 ? 0.12 : sv > 10 ? 0.4 : 0.22; out.bloomThreshold = sv > 10 ? 0.8 : 0.9;
    out.shake = 0.03 * pulse(tt, 30.8, 0.6) + 0.04 * pulse(tt, 38.7, 0.5) + 0.05 * pulse(tt, T_RUSH + 0.8, 0.8);
    out.flash = 0.35 * pulse(tt, T_MARB, 0.35) + 0.15 * pulse(tt, T_BACK, 0.3);
    // Mittens cam: the jet (shock), Mittens on the remote (smug)
    const showMC = Math.max(smooth(30.5, 30.8, tt) * (1 - smooth(32.2, 32.5, tt)), smooth(T_SIT + 0.2, T_SIT + 0.5, tt) * (1 - smooth(T_RUSH - 0.1, T_RUSH + 0.2, tt)));
    if (showMC > 0.01) { mcam.update(tt, tt < 40 ? 'shock' : 'smug'); out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.79, y: 0.8, r: 0.15, show: showMC, ring: '#ffd23f' }; }
    return out;
  }

  // ---------------- on-screen text: title, one caption line, one big number ----------------
  const VO = [['n1', 3.2], ['n2', 6.4], ['n3', 10.3], ['n4', 14.0], ['n5', 17.2], ['n6', 21.2], ['n7', 25.5], ['n8', 29.9], ['n9', 33.8], ['n10', 38.0], ['n11', 41.8], ['n12', 45.1], ['n13', 48.4], ['n14', 50.3], ['n15', 53.4],
    ['n16', 57.4], ['n17', 62.2], ['n18', 66.0], ['n19', 70.6], ['n20', 74.0], ['n21', 77.6], ['n22', 80.6], ['n23', 83.9]];
  let TXT = {}; try { for (const l of await (await fetch('scripts/zoomout.json')).json()) TXT[l.id] = l.text; } catch (_) {}
  let DUR = {}; try { DUR = await (await fetch('audio/zoomout_dur.json')).json(); } catch (_) {}
  const CAP = VO.map(([id, t], i) => [t, i + 1 < VO.length ? Math.min(t + (DUR[id] ?? 2.2) + 0.6, VO[i + 1][1] - 0.05) : 1e9, TXT[id] || '']);
  function wrapText(ctx, text, maxW) { const ws = text.split(' '); const ls = []; let cur = ''; for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { ls.push(cur); cur = w; } else cur = n; } ls.push(cur); return ls; }
  function topText(ctx, W, t, a, b, txt, size = 56, y = 255) { if (t < a || t > b) return; const al = clamp(Math.min((t - a) / 0.15, (b - t) / 0.15));
    ctx.save(); ctx.globalAlpha = al; ctx.font = `italic 700 ${size}px ${FS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 16; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.fillStyle = '#fff';
    let ls = wrapText(ctx, txt, W * 0.86); if (ls.length > 2) { size = 50; ctx.font = `italic 700 ${size}px ${FS}`; ls = wrapText(ctx, txt, W * 0.92); } ls.forEach((l, i) => { ctx.strokeText(l, W / 2, y + i * size * 1.22); ctx.fillText(l, W / 2, y + i * size * 1.22); }); ctx.restore(); }
  function proj(p3, camO) { tv.copy(p3); camO.updateMatrixWorld(); tv.project(camO); if (tv.z > 1) return null; return [(tv.x * 0.5 + 0.5) * 1080, (1 - (tv.y * 0.5 + 0.5)) * 1920]; }
  const comma = (x) => Math.round(x).toLocaleString('en-US');
  const sig = (x) => x >= 100 ? comma(x) : x >= 10 ? (Math.round(x)).toString() : (Math.round(x * 10) / 10).toString();
  function fmtD(s) { const m = Math.pow(10, s); if (m < 1000) return sig(m) + ' M'; const km = m / 1000; if (km < 1e6) return sig(km) + ' KM'; if (km < 1e9) return sig(km / 1e6) + ' MILLION KM'; if (km < 1e12) return sig(km / 1e9) + ' BILLION KM'; if (m < 1e16) return sig(km / 1e12) + ' TRILLION KM';
    const ly = m / LY; if (ly < 1e6) return sig(ly) + ' LIGHT-YEARS'; if (ly < 1e9) return sig(ly / 1e6) + ' MILLION LIGHT-YEARS'; if (ly < 1e12) return sig(ly / 1e9) + ' BILLION LIGHT-YEARS'; return sig(ly / 1e12) + ' TRILLION LIGHT-YEARS'; }
  let lastS = '', tN = -9;
  function counter(ctx, tt, st) { if (tt < 13.5) return; const s = st.s; const rush = tt > T_SIT + 1.6 && tt < T_GO; const num = fmtD(s); const key = num.split(' ')[0]; if (tt < tN) tN = -9; if (key !== lastS) { if (tt - tN > 0.3) tN = tt; lastS = key; } const bump = Math.max(0, 1 - (tt - tN) / 0.3) * 0.5;
    const a = smooth(13.5, 13.9, tt); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    const fs0 = Math.max(0, Math.floor(s + 1e-6)); const lab = rush ? 'DISTANCE · ZOOMING BACK IN' : 'DISTANCE · AFTER ' + fs0 + (fs0 === 1 ? ' SECOND' : ' SECONDS'); ctx.font = `800 36px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#ffc870'; ctx.strokeText(lab, 540, 405); ctx.fillText(lab, 540, 405);
    ctx.translate(540, 500); ctx.scale(1 + bump * 0.1, 1 + bump * 0.1); let fs = 104; ctx.font = `900 ${fs}px ${FONT}`; while (ctx.measureText(num).width > 960 && fs > 46) { fs -= 4; ctx.font = `900 ${fs}px ${FONT}`; }
    ctx.lineWidth = 12; ctx.strokeText(num, 0, 0); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(255,200,120,0.6)'; ctx.shadowBlur = 10 + bump * 30; ctx.fillText(num, 0, 0); ctx.restore(); }
  function hud(ctx, tt0, st) { const W = 1080; const tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF YOU ZOOMED OUT', size: 84 }, { text: 'TEN TIMES FURTHER EVERY SECOND?', size: 64, accent: true }], tt, '#ffd23f', { start: 0, wps: 1000, outAt: 2.8, y: 0.12 });
    const z = zoomAt(tt); const camO = st.camera;
    if (z < 0.5) { for (const [a, b, txt] of CAP) if (txt !== TXT.n23) topText(ctx, W, tt, a, b, txt); counter(ctx, tt, st); }
    if (camO && z < 0.5) {
      if (tt > 17.6 && tt < 19.4) { pigHead.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.1, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(720, p[1] - 30), 'COO??', tt - 17.8, { dur: 1.5, size: 44 }); }
      if (tt > 22.0 && tt < 25.4) { fil.headPivot.getWorldPosition(tv); const p = proj(tv, camO); if (p) drawBubble(ctx, p[0], Math.max(720, p[1] - 30), 'BAD LIGHTING!', tt - 22.6, { dur: 2.4, size: 40 }); }
      if (tt > 26.0 && tt < 28.8) { ballP[1].headPivot.getWorldPosition(tv); const p = proj(tv, camO); if (p) drawBubble(ctx, p[0], Math.max(720, p[1] - 40), 'HI!!', tt - 26.6, { dur: 1.8, size: 44 }); }
      if (tt > 79.0 && tt < 79.75 && false) {}
    }
    if (tt >= 83.9) topText(ctx, W, tt, 83.9, 1e9, 'At which second would you stop zooming? 👇', 58, 255);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
