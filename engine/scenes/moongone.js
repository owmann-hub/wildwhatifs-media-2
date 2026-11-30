import { clamp, lerp, smooth, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, makeCatCam, softTex, setFace, life, drawTitleTimed, drawBubble, RoundedBoxGeometry } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Nov 30 episode: "What if the Moon disappeared tonight?"  TYPE TIME-LAPSE (plan_december): one place, the clock jumps forward.
// A night beach under a full Moon. You take a selfie with the Moon - click - it's gone (boom zoom on Mittens). Dark (the proposal
// at the water's edge loses the ring), the Milky Way comes out, six hours later high tide comes in less than half as high and the
// fishing boats stay stuck on the sand. TWIST: the Moon's second job was keeping Earth steady -> the clock jumps to millions of
// years: snow buries the beach, then summers with no night (the Sun circles the sky) and winters with no day. Payoff: your
// blurry selfie is the last photo of the Moon ever. Cast: BAD TIMING (the proposal) + THE UNBOTHERED PERSON (deckchair, sandwich).
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 49.6;
const TV = 6.35; // the click: the Moon vanishes
// story time (seconds since the Moon vanished) vs video time, log-interpolated between the narrated milestones
const YR = 31557600;
const SK = [[TV, 0], [TV + 0.6, 0.3], [9.2, 1], [13.6, 60], [17.8, 3600], [20.2, 21600], [27.6, 43200], [29.2, 86400 * 30], [31.8, 1e6 * YR], [36.4, 1e7 * YR], [49.6, 3.0e7 * YR]];
function storyT(t) { if (t <= SK[0][0]) return 0; for (let i = 1; i < SK.length; i++) if (t <= SK[i][0]) { const [a, la] = SK[i - 1], [b, lb] = SK[i]; const u = (t - a) / (b - a); return la <= 0 ? lerp(la, lb, u) : la * Math.pow(lb / la, u); } const n = SK.length; return SK[n - 1][1] * Math.pow(SK[n - 1][1] / SK[n - 2][1], (t - SK[n - 1][0]) / (SK[n - 1][0] - SK[n - 2][0])); }
// seasons after the twist: [t, day 0..1, snow 0..1, snowfall 0..1, sun elevation (deg), sun azimuth speed]
const SEA = [[0, 0, 0, 0, -30], [28.2, 0, 0, 0, -30], [31.6, 0.5, 0.8, 0.6, 10], [31.8, 0.55, 1, 1, 12], [36.1, 0.55, 1, 1, 12], [36.9, 1, 0, 0, 55], [40.4, 1, 0, 0, 55], [40.9, 0.95, 0, 0, 14], [41.9, 0.95, 0, 0, 14], [42.3, 0, 1, 1, -40], [43.5, 0, 1, 1, -40],
  [43.9, 0.95, 0.2, 0, 14], [45.0, 0.95, 0.2, 0, 14], [45.4, 0, 1, 1, -40], [46.6, 0, 1, 1, -40], [47.0, 0.95, 0.2, 0, 14], [47.6, 0.95, 0.2, 0, 14], [48.4, 0, 0.08, 0.1, -40], [49.6, 0, 0.0, 0.0, -40]];
function season(t) { let i = 0; while (i + 1 < SEA.length && SEA[i + 1][0] <= t) i++; const a = SEA[i], b = SEA[Math.min(i + 1, SEA.length - 1)]; const u = b === a ? 0 : smooth(0, 1, (t - a[0]) / (b[0] - a[0])); return a.map((x, j) => lerp(x, b[j], u)); }
export { TOT };

export async function create({ THREE, W, H }) {
  const R = rng(3011);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), col = new THREE.Color(), col2 = new THREE.Color();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.5 });
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const glowT = softTex(THREE, 128);
  const ADD = (c, o = 1) => new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o, fog: false });

  // =====================================================================================================
  // One place: a beach facing south (-z). Sand slopes up to the promenade: ground y = 0.06 z (y = 0 is mean sea level).
  // The picnic blanket is at z = 20 (y 1.2). Normal high tide +1.0 m reaches z = 16.7 (the dark wet line in front of the blanket).
  // Fishing boats rest on the sand in the little harbour on the left (x -14..-24).
  // =====================================================================================================
  const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.1, 60000);
  const sky = makeSkyDome(THREE, 0x1a2f66, 0x41558a, [0, -1, 0]); sky.scale.setScalar(40000); S.add(sky);
  const hemi = new THREE.HemisphereLight(0x9fb4ff, 0x3a3048, 0.6); S.add(hemi);
  const moonL = new THREE.DirectionalLight(0xcfdcff, 1.3); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); moonL.shadow.bias = -0.0004; moonL.shadow.radius = 3; S.add(moonL, moonL.target);
  { const c = moonL.shadow.camera; c.left = -14; c.right = 14; c.top = 14; c.bottom = -14; c.near = 1; c.far = 200; }
  const sunL = new THREE.DirectionalLight(0xffd8a0, 0); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0004; S.add(sunL, sunL.target);
  { const c = sunL.shadow.camera; c.left = -14; c.right = 14; c.top = 14; c.bottom = -14; c.near = 1; c.far = 300; }
  const lantern = new THREE.PointLight(0xffb060, 5, 9, 1.4); S.add(lantern);
  const faceL = new THREE.PointLight(0xffd8b0, 5, 8, 1.4); S.add(faceL);
  S.fog = new THREE.Fog(0x2a3a6a, 300, 4000);
  const gY = (z) => clamp(z, -60, 40) * 0.06;
  const HZ = 20, HY = gY(HZ);
  // sand (a vertex-coloured slope with a darker wet band at the normal high-tide line) + snow cover over it
  const sandG = new THREE.PlaneGeometry(900, 260, 180, 130); sandG.rotateX(-Math.PI / 2);
  { const p = sandG.attributes.position; const cols = new Float32Array(p.count * 3); const r = rng(4);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i) - 60; p.setZ(i, z); const x = p.getX(i); p.setY(i, gY(z) + 0.03 * Math.sin(x * 0.7) * Math.sin(z * 0.9)); const wet = Math.exp(-Math.pow((z - 16.7) / 0.5, 2)) * 0.45 + (z < 16.7 ? 0.12 : 0); const n = 0.92 + r() * 0.1; cols.set([(0.86 - wet * 0.4) * n, (0.76 - wet * 0.38) * n, (0.56 - wet * 0.3) * n], i * 3); }
    sandG.setAttribute('color', new THREE.BufferAttribute(cols, 3)); sandG.computeVertexNormals(); }
  const sandM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); const sand = new THREE.Mesh(sandG, sandM); sand.receiveShadow = true; sand.name = 'sand'; S.add(sand);
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.8, transparent: true, opacity: 0 }); const snowG = sandG.clone(); snowG.deleteAttribute('color'); snowG.translate(0, 0.035, 0);
  const snow = new THREE.Mesh(snowG, snowM); snow.receiveShadow = true; snow.renderOrder = 1; S.add(snow);
  // seaweed + shells along the normal high-tide line
  { const B = Builder(); for (let k = 0; k < 160; k++) { const x = -40 + R() * 80, z = 16.7 + (R() - 0.5) * 0.6; B.add(SP(0.06 + R() * 0.06, 6, 4), M(R() < 0.7 ? 0x3a4a2a : 0xf0e0d0, 0.9), x, gY(z) + 0.02, z, 0, 0, 0, [1.8, 0.4, 1]); } B.build(S, false); }
  // promenade wall + lamps behind the beach, town houses with lit windows, a beach bar with a neon moon sign
  { const B = Builder(); const stone = M(0xc8b090, 0.9), wall = [0xf0d8a8, 0xe8b890, 0xf4c8b8, 0xd8e0c8, 0xf8ecd0, 0xe8a878].map(c => M(c, 0.85)), roofs = [0xb5523a, 0xa85a40, 0x8a5a4a].map(c => M(c, 0.75)), litW = EM(0xffc870, 1.2), dk = M(0x3a4258, 0.5);
    B.add(BX(400, 3.2, 3), stone, 0, gY(40) + 0.2, 41.5); B.add(BX(400, 0.3, 10), M(0xb09878, 0.9), 0, gY(40) + 1.8, 47);
    for (let x = -120; x < 120; x += 9) { B.add(CY(0.06, 0.08, 4, 8), dk, x, gY(40) + 3.8, 43.5); }
    let x = -150; while (x < 150) { const w = 7 + R() * 5, fl = 2 + Math.floor(R() * 3), h = fl * 3; const cx = x + w / 2; x += w + 0.5 + R();
      const z = 56 + R() * 3; const by = gY(40) + 1.9; B.add(BX(w, h, 8), wall[Math.floor(R() * wall.length)], cx, by + h / 2, z); B.add(new THREE.ConeGeometry(w * 0.74, 2.2, 4), roofs[Math.floor(R() * 3)], cx, by + h + 1.1, z, 0, Math.PI / 4, 0, [1, 1, 8 / w]);
      const nw = Math.max(1, Math.floor(w / 2.4)); for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) B.add(BX(0.9, 1.3, 0.08), R() < 0.55 ? litW : M(0x2a3550, 0.3), cx - w / 2 + (i + 0.5) * w / nw, by + 1.6 + f * 3, z - 4.05); }
    B.build(S); }
  const lampSprites = []; for (let x = -120; x < 120; x += 9) { const s = new THREE.Sprite(ADD(0xffc070, 0.9)); s.position.set(x, gY(40) + 5.9, 43.5); s.scale.setScalar(2.2); S.add(s); lampSprites.push(s); }
  // across the bay: a far shore with a string of warm town lights, and a lighthouse on the right headland
  { const B = Builder(); B.add(new THREE.CylinderGeometry(900, 1100, 60, 40, 1, false, Math.PI * 0.7, Math.PI * 0.6), M(0x1a2236, 0.95), 0, -5, -1400); B.build(S, false); }
  const shoreLights = []; for (let i = 0; i < 70; i++) { const a = Math.PI * (0.72 + 0.56 * (i / 70)) + (R() - 0.5) * 0.01; const r = 960; const s = new THREE.Sprite(ADD(i % 5 ? 0xffc070 : 0xff8acb, 0.8)); s.position.set(Math.sin(a) * r * -1, 10 + R() * 14, -1400 + Math.cos(a) * r * -1); s.scale.setScalar(4 + R() * 3); S.add(s); shoreLights.push(s); }
  const LH = new THREE.Vector3(150, 0, -620); { const B = Builder(); B.add(new THREE.ConeGeometry(70, 26, 20), M(0x2a3240, 0.95), LH.x, 8, LH.z); B.add(CY(3.2, 4.2, 34, 16), M(0xf4f0e8, 0.7), LH.x, 38, LH.z); B.add(CY(3.3, 3.3, 5, 16), M(0xd83a2a, 0.7), LH.x, 30, LH.z); B.add(CY(3.3, 3.3, 5, 16), M(0xd83a2a, 0.7), LH.x, 44, LH.z); B.add(CY(2.6, 2.6, 4, 12), EM(0xfff0b0, 2), LH.x, 57, LH.z); B.build(S, false); }
  const lhGlow = new THREE.Sprite(ADD(0xfff0b0, 1)); lhGlow.position.set(LH.x, 57, LH.z); lhGlow.scale.setScalar(9); S.add(lhGlow);
  const beamT = canvasTex(256, 32, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,240,180,0.9)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h / 2 - 2); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(0, h / 2 + 2); c.fill(); });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(500, 60), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, opacity: 0.35 })); beam.geometry.translate(250, 0, 0); beam.position.set(LH.x, 57, LH.z); beam.visible = false;
  // harbour: stone jetty + fishing boats resting on the sand
  { const B = Builder(); B.add(BX(4, 2.6, 46), M(0x9a9088, 0.9), -27, 0.2, -2); for (let z = -24; z < 20; z += 4) B.add(CY(0.15, 0.15, 1.2, 8), M(0x5a5048, 0.8), -25.2, 2.0, z); B.build(S); }
  const boats = []; for (const [x, z, c, ry] of [[-15, 4, 0x2f6ad0, 0.4], [-19.5, -1, 0xd8463a, 0.15], [-21, 8, 0xf4f0e8, 0.7]]) { const bt = new THREE.Group(); const B = Builder();
    B.add(RB(2.3, 1.0, 6.2, 0.4), M(c, 0.5), 0, 0.5, 0); B.add(RB(2.0, 0.12, 5.6, 0.05), M(0x8a5a3a, 0.7), 0, 1.0, 0); B.add(RB(1.3, 1.0, 1.6, 0.15), M(0xffffff, 0.5), 0, 1.5, -0.8); B.add(BX(1.1, 0.35, 0.05), M(0x1a2a3a, 0.2), 0, 1.65, 0.01); B.add(CY(0.06, 0.06, 4.2, 6), M(0xdddddd, 0.4), 0, 3.0, 1.2);
    B.build(bt); const l = new THREE.Sprite(ADD(0xffd070, 0.9)); l.position.set(0, 5.1, 1.2); l.scale.setScalar(0.7); bt.add(l); bt.userData = { x, z, ry }; S.add(bt); boats.push(bt); }
  // the sea (rises and falls with the tide; frozen white at the edge in the winters)
  const nrmT = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const id = g.createImageData(N, N); const r = rng(5); const ws = []; for (let i = 0; i < 9; i++) ws.push([Math.floor(1 + r() * 5), Math.floor(1 + r() * 5) * (r() < 0.5 ? -1 : 1), r() * 6.28, 0.3 + r() * 0.7]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let dx = 0, dy = 0; for (const [a, b, p, w] of ws) { const ph = (a * x + b * y) / N * 6.283 + p; dx += Math.cos(ph) * a * w; dy += Math.cos(ph) * b * w; } const nx = -dx * 0.06, ny = -dy * 0.06, nz = 1; const L = Math.hypot(nx, ny, nz); const i = (y * N + x) * 4; id.data[i] = (nx / L * 0.5 + 0.5) * 255; id.data[i + 1] = (ny / L * 0.5 + 0.5) * 255; id.data[i + 2] = (nz / L * 0.5 + 0.5) * 255; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(500, 500); return t; })();
  const waterM = new THREE.MeshStandardMaterial({ color: 0x1d4a78, roughness: 0.42, metalness: 0.05, transparent: true, opacity: 0.88, normalMap: nrmT, normalScale: new THREE.Vector2(0.5, 0.5) });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterM); water.rotation.x = -Math.PI / 2; water.renderOrder = 2; water.receiveShadow = true; water.name = 'sea'; S.add(water);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(600, 1.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.renderOrder = 3; S.add(foam);
  // the Moon (big, close to the camera's view line), its glow and its glitter path on the sea
  const moonT = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#eef0f4'; c.fillRect(0, 0, w, h); const r = rng(12); for (let k = 0; k < 420; k++) { const x = r() * w, y = r() * h, s = 1 + Math.pow(r(), 3) * 30; const cc = 150 + r() * 70; c.fillStyle = `rgba(${cc},${cc},${cc + 8},0.5)`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } });
  const MOONP = new THREE.Vector3(-70, 150, -720); const moon = new THREE.Mesh(SP(30, 48, 32), new THREE.MeshBasicMaterial({ map: moonT, fog: false, toneMapped: false, color: 0xfff8e8 })); moon.position.copy(MOONP); moon.rotation.y = -0.4; S.add(moon);
  const moonGlow = new THREE.Sprite(ADD(0xbfd0ff, 0.55)); moonGlow.position.copy(MOONP); moonGlow.scale.setScalar(230); S.add(moonGlow);
  const glitter = new THREE.Sprite(ADD(0xd8e4ff, 0.5)); glitter.scale.set(30, 60, 1); S.add(glitter);
  const vanish = new THREE.Sprite(ADD(0xffffff, 0)); vanish.position.copy(MOONP); S.add(vanish);
  // the stars and the Milky Way (rotate around the celestial pole during the six-hour time-lapse)
  const sky2 = new THREE.Group(); S.add(sky2);
  const mkStars = (n, seed, band) => { const r = rng(seed); const pos = new Float32Array(n * 3); const cl = new Float32Array(n * 3); const ax = new THREE.Vector3(0.9, 0.3, 0.2).normalize(); const u1 = new THREE.Vector3(1, 0, 0).cross(ax).normalize(), u2 = ax.clone().cross(u1);
    for (let i = 0; i < n; i++) { let d; if (band) { const a = r() * 6.283; const off = (r() + r() + r() - 1.5) * 0.18; d = u1.clone().multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)).addScaledVector(ax, off).normalize(); } else { const uu = r() * 2 - 1, th = r() * 6.283, s = Math.sqrt(1 - uu * uu); d = new THREE.Vector3(s * Math.cos(th), uu, s * Math.sin(th)); }
      pos.set(d.multiplyScalar(30000).toArray(), i * 3); const w = 0.6 + r() * 0.4; const tint = r(); cl.set([w * (tint < 0.2 ? 1 : 0.85), w * 0.9, w * (tint > 0.8 ? 1 : 0.95)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: band ? 1.8 : 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false })); };
  const starA = mkStars(2600, 31, false), starB = mkStars(9000, 32, true); sky2.add(starA, starB);
  const mwGlow = []; { const ax = new THREE.Vector3(0.9, 0.3, 0.2).normalize(); const u1 = new THREE.Vector3(1, 0, 0).cross(ax).normalize(), u2 = ax.clone().cross(u1);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; const d = u1.clone().multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)); const s = new THREE.Sprite(ADD(i % 3 ? 0x9fb4ff : 0xffd8b0, 0)); s.position.copy(d.multiplyScalar(29000)); s.scale.setScalar(5200 + (i % 4) * 900); sky2.add(s); mwGlow.push(s); } }
  // the Sun (summers): a glowing disc far away
  const sunDisc = new THREE.Sprite(ADD(0xfff2c0, 1)); sunDisc.scale.setScalar(1600); S.add(sunDisc); const sunCore = new THREE.Sprite(ADD(0xffffff, 1)); sunCore.scale.setScalar(500); S.add(sunCore);
  // falling snow (around the picnic)
  const SN = 2200; const snowPts = (() => { const r = rng(77); const pos = new Float32Array(SN * 3); const seeds = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) seeds.set([r() * 40 - 20, r(), r() * 34 - 14], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.userData.seeds = seeds;
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, map: glowT, transparent: true, opacity: 0, depthWrite: false })); p.frustumCulled = false; return p; })(); S.add(snowPts);

  // ---------------- the picnic ----------------
  const blanket = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: canvasTex(256, 192, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { c.fillStyle = (i + j) % 2 ? '#d8463a' : '#f6efe2'; c.fillRect(i * 32, j * 32, 32, 32); } }), roughness: 0.9 }));
  blanket.rotation.x = -Math.PI / 2; blanket.position.set(0.1, HY + 0.045, HZ + 0.25); blanket.receiveShadow = true; S.add(blanket);
  { const B = Builder(); const wick = M(0xb8844a, 0.8); B.add(RB(0.5, 0.3, 0.34, 0.05), wick, -0.85, HY + 0.2, HZ - 0.2); B.add(BX(0.52, 0.04, 0.36), M(0x9a6a3a, 0.8), -0.85, HY + 0.36, HZ - 0.2, 0.3, 0, 0); B.add(CY(0.04, 0.04, 0.3, 10), M(0x2a5a2a, 0.3, 0.1), -0.55, HY + 0.2, HZ - 0.35); B.add(CY(0.035, 0.035, 0.12, 10), M(0xffffff, 0.3), -0.45, HY + 0.11, HZ + 0.4); B.build(S); }
  const lantG = new THREE.Group(); { const B = Builder(); B.add(CY(0.1, 0.12, 0.04, 12), M(0x2a2a30, 0.4, 0.6), 0, 0.02, 0); B.add(CY(0.09, 0.09, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffa040, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 }), 0, 0.15, 0); B.add(new THREE.ConeGeometry(0.11, 0.08, 12), M(0x2a2a30, 0.4, 0.6), 0, 0.3, 0); B.build(lantG, false); }
  lantG.position.set(-0.75, HY + 0.05, HZ + 0.55); S.add(lantG); const lantGlow = new THREE.Sprite(ADD(0xffb060, 0.7)); lantGlow.position.copy(lantG.position).add(v.set(0, 0.16, 0)); lantGlow.scale.setScalar(0.8); S.add(lantGlow);
  // Mittens' chessboard (the smug chess-genius nod)
  const board = new THREE.Group(); { const bt = canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#6b3f22' : '#f0dcb0'; c.fillRect(i * 32, j * 32, 32, 32); } });
    const b = new THREE.Mesh(BX(0.42, 0.03, 0.42), [M(0x4a2a18, 0.6), M(0x4a2a18, 0.6), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.5 }), M(0x4a2a18, 0.6), M(0x4a2a18, 0.6), M(0x4a2a18, 0.6)]); b.castShadow = b.receiveShadow = true; board.add(b);
    const wp = M(0xfaf4e8, 0.4), bp = M(0x202024, 0.4); const sq = 0.052; for (const [i, j, w, ty] of [[1, 0, 1, 0], [4, 1, 1, 1], [6, 0, 1, 2], [2, 6, 0, 0], [5, 7, 0, 2], [3, 6, 0, 1], [0, 2, 1, 0], [6, 5, 0, 0]]) {
      const p = new THREE.Group(); const m = w ? wp : bp; const base = new THREE.Mesh(CY(0.017, 0.021, 0.012, 12), m); base.position.y = 0.006; p.add(base); const body = new THREE.Mesh(ty === 2 ? new THREE.ConeGeometry(0.015, 0.05, 12) : CY(0.009, 0.015, ty ? 0.046 : 0.028, 10), m); body.position.y = 0.012 + (ty ? 0.023 : 0.014); p.add(body); const hd = new THREE.Mesh(SP(ty === 1 ? 0.015 : 0.011, 10, 8), m); hd.position.y = ty === 1 ? 0.063 : ty === 2 ? 0.061 : 0.045; p.add(hd);
      p.position.set((i - 3.5) * sq, 0.015, (j - 3.5) * sq); p.traverse(o => { if (o.isMesh) o.castShadow = true; }); board.add(p); } }
  board.position.set(0.95, HY + 0.06, HZ + 0.75); board.rotation.y = 0.3; S.add(board);
  // ---------------- characters ----------------
  const heroOpts = { shirt: 0x3a9a8a, pants: 0x2f3a68, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' };
  const P = makePerson(THREE, heroOpts); P.group.rotation.order = 'YXZ'; S.add(P.group);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 20), M(0xffd23f, 0.8)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.47; scarf.visible = false; P.group.add(scarf);
  const phone = new THREE.Group(); const scrT = canvasTex(128, 240, (c, w, h) => { c.fillStyle = '#0a1530'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w * 0.55, h * 0.32, 4, w * 0.55, h * 0.32, 46); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.5, 'rgba(235,240,255,0.7)'); g.addColorStop(1, 'rgba(120,140,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.filter = 'blur(5px)'; c.fillStyle = '#f1c6a5'; c.beginPath(); c.ellipse(w * 0.42, h * 0.72, 30, 36, 0.2, 0, 7); c.fill(); c.fillStyle = '#5a3a20'; c.beginPath(); c.ellipse(w * 0.42, h * 0.63, 31, 18, 0.2, 0, 7); c.fill(); c.fillStyle = '#3a9a8a'; c.fillRect(w * 0.1, h * 0.86, w * 0.7, h * 0.2); c.filter = 'none'; });
  { const body = new THREE.Mesh(RB(0.085, 0.165, 0.012, 0.012), M(0x1a1a1e, 0.3, 0.4)); phone.add(body); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.15), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); scr.position.z = -0.007; scr.rotation.y = Math.PI; phone.add(scr); phone.userData.scr = scr; }
  S.add(phone); const flashS = new THREE.Sprite(ADD(0xffffff, 0)); flashS.scale.setScalar(1.4); S.add(flashS);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  // BAD TIMING: the proposal at the water's edge (he kneels with the ring box just as the Moon goes)
  const pro = makePerson(THREE, { shirt: 0xf4f4f4, pants: 0x2a2a34, hair: 0x2a1a10, skin: 0xd8a47e, shoe: 0x3a2a1a, seed: 41, hairStyle: 'side' }); pro.group.rotation.order = 'YXZ'; S.add(pro.group);
  const her = makePerson(THREE, { shirt: 0xe0508a, pants: 0x3a2a4a, hair: 0xc8762a, skin: 0xf0c09a, shoe: 0xffffff, seed: 43, hairStyle: 'long' }); her.group.rotation.order = 'YXZ'; S.add(her.group);
  const ringBox = new THREE.Group(); { const b = new THREE.Mesh(RB(0.09, 0.06, 0.08, 0.015), M(0xc8203a, 0.5)); ringBox.add(b); const r = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 16), M(0xffe080, 0.2, 0.9)); r.position.set(0, 0.05, 0); ringBox.add(r); const sp = new THREE.Sprite(ADD(0xffffff, 0.8)); sp.position.set(0, 0.06, 0); sp.scale.setScalar(0.12); ringBox.add(sp); ringBox.userData.sp = sp; } S.add(ringBox);
  const torch = new THREE.Sprite(ADD(0xfff6dc, 0)); torch.scale.setScalar(1.6); S.add(torch); const torchL = new THREE.SpotLight(0xfff0d0, 0, 12, 0.5, 0.5, 1.2); S.add(torchL, torchL.target);
  // THE UNBOTHERED PERSON: deckchair, sandwich, any season
  const unb = makePerson(THREE, { shirt: 0xf2a23a, pants: 0x5a4a3a, hair: 0x2a2a2a, skin: 0xe0b08a, shoe: 0x5a3a2a, seed: 13, hairStyle: 'bald' }); unb.group.rotation.order = 'YXZ'; S.add(unb.group);
  const UNB = new THREE.Vector3(2.5, gY(18.2), 18.2);
  const chair = new THREE.Group(); { const B = Builder(); const cl = canvasTex(64, 64, (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#2f7ad0'; c.fillRect(i * 16, 0, 16, 64); } }); const cm = new THREE.MeshStandardMaterial({ map: cl, roughness: 0.8, side: THREE.DoubleSide }); const wd = M(0x9a6a3a, 0.7);
    B.add(BX(0.6, 0.04, 0.7), cm, 0, 0.32, 0.05, -0.15, 0, 0); B.add(BX(0.6, 0.8, 0.04), cm, 0, 0.62, -0.35, -0.45, 0, 0); for (const sx of [-1, 1]) { B.add(BX(0.04, 0.04, 1.0), wd, sx * 0.32, 0.25, 0, 0.55, 0, 0); B.add(BX(0.04, 0.04, 1.0), wd, sx * 0.32, 0.25, 0, -0.55, 0, 0); } B.build(chair); }
  chair.position.copy(UNB); chair.rotation.y = -Math.PI / 2 + 0.5; S.add(chair);
  const sandwich = new THREE.Group(); { const b1 = new THREE.Mesh(RB(0.14, 0.03, 0.1, 0.012), M(0xe8c080, 0.8)); sandwich.add(b1); const f = new THREE.Mesh(RB(0.15, 0.02, 0.11, 0.008), M(0x6ab04a, 0.8)); f.position.y = 0.025; sandwich.add(f); const b2 = b1.clone(); b2.position.y = 0.05; sandwich.add(b2); } S.add(sandwich);
  // the fisherman pushing his boat in vain
  const fis = makePerson(THREE, { shirt: 0xf2c53a, pants: 0x2a3a5a, hair: 0x8a8a8a, skin: 0xd8a07a, shoe: 0x1a1a1a, seed: 53, hairStyle: 'short' }); fis.group.rotation.order = 'YXZ'; S.add(fis.group);
  const mcam = makeCatCam(THREE, 0xf0a040, 0xd8e4ff);
  await document.fonts.ready;

  // ---------------- helpers ----------------
  const moodAt = (t) => t < TV ? 'happy' : t < 9.2 ? 'shock' : t < 13.6 ? 'scared' : t < 17.8 ? 'happy' : t < 24.2 ? 'unimpressed' : t < 28.2 ? 'annoyed' : t < 31.8 ? 'shock' : t < 36.4 ? 'annoyed' : t < 40.7 ? 'sleepy' : t < 43.6 ? 'unimpressed' : t < 47.2 ? 'smug' : 'unimpressed';
  const heroFace = (t) => t < TV ? { brows: 'up', eyes: 1.05, mouth: 'smile', look: [0, 0.2] } : t < 9.2 ? { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.2, look: [0, 0.6] } : t < 13.6 ? { brows: 'worried', eyes: 1.2, mouth: 'o', look: [0.5, 0] }
    : t < 17.8 ? { brows: 'up', eyes: 1.35, mouth: 'open', open: 1.0, look: [0, 0.8] } : t < 28.2 ? { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [-0.6, 0] } : t < 31.8 ? { brows: 'up', eyes: 1.4, mouth: 'o', look: [0, 0.4] }
    : t < 36.4 ? { brows: 'worried', eyes: 0.9, mouth: 'grit', look: [0, 0] } : t < 40.7 ? { brows: 'worried', eyes: 0.8, mouth: 'open', open: 0.8, look: [0, 0.5] } : t < 43.6 ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.4, 0.7] } : t < 47.2 ? { brows: 'neutral', eyes: 1.0, mouth: 'flat', look: [0, 0] } : { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0, 0.3] };
  function sitGround(Q, gy, x, z, ry) { Q.group.position.set(x, gy - 0.72, z); Q.group.rotation.set(0, ry, 0); Q.legL.rotation.set(-1.45, 0, -0.08); Q.legR.rotation.set(-1.45, 0, 0.08); Q.armL.rotation.set(-0.35, 0, -0.25); Q.armR.rotation.set(-0.35, 0, 0.25); }
  const camKey = (K, t) => { let i = 0; while (i + 1 < K.length && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; const u = b === a ? 0 : smooth(0, 1, (t - a[0]) / (b[0] - a[0])); return a.map((x, j) => lerp(x, b[j], u)); };
  // camera keys: [t, pos offset from the hero xyz, look offset xyz, fov]
  const HP = new THREE.Vector3(0, HY, HZ);
  const CK = [[0, 0.45, 1.15, 3.9, -0.2, 1.3, -10, 46], [5.8, 0.42, 1.12, 3.6, -0.2, 1.3, -10, 46], [9.0, 1.2, 1.4, 4.8, 1.0, 0.9, -8, 46], [13.2, 1.2, 1.45, 5.0, 1.0, 0.9, -8, 46], [14.6, 0.6, 1.0, 4.3, -0.2, 3.4, -8, 48], [17.6, 0.6, 1.0, 4.5, -0.2, 3.4, -8, 48],
    [19.4, 1.4, 2.7, 3.4, -14, -0.4, -14, 50], [27.6, 1.5, 2.7, 3.6, -14, -0.4, -14, 50], [28.8, 0.9, 1.8, 6.4, -0.9, 0.9, -6, 48], [35.8, 0.8, 1.6, 5.6, -0.9, 0.9, -6, 48], [36.8, 0.9, 1.5, 6.0, -0.6, 2.2, -7, 50], [40.3, 0.9, 1.4, 6.0, -0.6, 2.2, -7, 50],
    [41.0, 0.8, 1.3, 5.2, -0.4, 3.4, -8, 52], [43.2, 0.8, 1.3, 5.2, -0.4, 3.4, -8, 52], [44.0, 0.45, 1.0, 2.3, 0.05, 0.8, 0, 44], [46.9, 0.42, 1.0, 2.15, 0.05, 0.8, 0, 44], [48.1, 0.45, 1.15, 3.9, -0.2, 1.3, -10, 46], [49.6, 0.45, 1.15, 3.9, -0.2, 1.3, -10, 46]];
  const zoomAt = (t) => smooth(7.2, 7.35, t) * (1 - smooth(7.95, 8.15, t)); // the one boom zoom: Mittens' shocked face
  const tideAt = (t) => t < 17.8 ? -0.2 : t < 20.2 ? -0.2 - 0.25 * smooth(17.8, 20.2, t) : t < 28.2 ? lerp(-0.45, 0.46, smooth(20.4, 23.8, t)) : lerp(0.46, 0.1, smooth(28.2, 31, t));
  const NIGHT_MOON = [0x1a2f66, 0x41558a], NIGHT_DARK = [0x081436, 0x1d2a58], DAY = [0x2a6ccc, 0xffbf80], WINTER = [0x3a5684, 0x9fb2cc];

  function update(tt) {
    const mood = moodAt(tt); const ST = storyT(tt); const [, dayK, snowK, fallK, sunEl] = season(tt);
    const moonK = 1 - smooth(TV, TV + 0.12, tt), moonLight = 1 - smooth(TV + 0.1, TV + 0.8, tt);
    const out = { tt, ST, mood, env: 0.35, exposure: 1.0, sat: 1.2, contrast: 1.05, voff: 1.6, bloom: 0.35, bloomThreshold: 0.82, vignette: 0.42 };
    // ---- sky, light, seasons ----
    const winterK = snowK * dayK; // snowy daylight
    col.set(NIGHT_DARK[0]).lerp(col2.set(NIGHT_MOON[0]), moonLight).lerp(col2.set(DAY[0]), dayK * (1 - snowK)).lerp(col2.set(WINTER[0]), winterK); sky.material.uniforms.zen.value.copy(col);
    col.set(NIGHT_DARK[1]).lerp(col2.set(NIGHT_MOON[1]), moonLight).lerp(col2.set(DAY[1]), dayK * (1 - snowK)).lerp(col2.set(WINTER[1]), winterK); sky.material.uniforms.hor.value.copy(col); S.fog.color.copy(col);
    // twist: days and nights rush by (about 1.2 per second), then the seasons take over
    let flick = 0; if (tt > 28.2 && tt < 31.8) { flick = (0.5 - 0.5 * Math.cos((tt - 28.2) * 6.283 * 1.15)) * (1 - smooth(30.8, 31.8, tt)); sky.material.uniforms.zen.value.lerp(col2.set(DAY[0]), flick); sky.material.uniforms.hor.value.lerp(col2.set(DAY[1]), flick); }
    { const lift = smooth(48.3, 49.3, tt); sky.material.uniforms.zen.value.lerp(col2.set(NIGHT_MOON[0]), lift); sky.material.uniforms.hor.value.lerp(col2.set(NIGHT_MOON[1]), lift); }
    const D = Math.max(dayK, flick);
    const az = tt > 40.4 ? -0.32 + ((tt - 40.4) * 0.3) % 0.64 : 0.25 * Math.sin(tt * 0.3) + (tt > 28.2 && tt < 31.8 ? (tt - 28.2) * 7.2 : 0);
    const el = THREE.MathUtils.degToRad(tt > 28.2 && tt < 31.8 ? 10 + 25 * flick : sunEl);
    const sd = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    sky.material.uniforms.sunDir.value.copy(D > 0.05 && snowK < 0.5 ? sd : v.set(0, -1, 0));
    sunDisc.position.copy(sd).multiplyScalar(20000); sunCore.position.copy(sunDisc.position); sunDisc.visible = sunCore.visible = D > 0.3 && el > -0.05; sunDisc.material.opacity = sunCore.material.opacity = clamp((D - 0.3) * 2) * (1 - snowK);
    sunL.intensity = 2.6 * D * (1 - 0.5 * snowK); sunL.position.copy(HP).addScaledVector(sd, 80); sunL.target.position.copy(HP); sunL.color.set(0xffd8a0).lerp(col2.set(0xfff4e8), snowK);
    moonL.intensity = 1.25 * moonLight; moonL.position.copy(HP).add(v.copy(MOONP).normalize().multiplyScalar(80)); moonL.target.position.copy(HP);
    hemi.intensity = lerp(0.5, 0.62, Math.max(moonLight, smooth(48.3, 49.3, tt))) + 0.7 * D; hemi.color.set(0x8fa6ff).lerp(col2.set(0xffeedd), D); hemi.groundColor.set(0x3a3048).lerp(col2.set(0x8a7a68), D);
    lantern.intensity = 5 * (1 - 0.8 * D); lantG.children.forEach(o => { if (o.material && o.material.emissive) o.material.emissiveIntensity = 1.5 * (1 - 0.7 * D); }); lantGlow.material.opacity = 0.7 * (1 - D);
    lampSprites.forEach(s => s.material.opacity = 0.9 * (1 - D)); shoreLights.forEach(s => s.material.opacity = 0.8 * (1 - D)); lhGlow.material.opacity = (0.6 + 0.4 * Math.max(0, Math.sin(tt * 2.2))) * (1 - D); beam.material.opacity = 0.3 * (1 - D); beam.rotation.set(0, tt * 0.9, 0);
    // the Moon
    moon.visible = moonK > 0.01; moon.scale.setScalar(Math.max(0.001, moonK)); moonGlow.material.opacity = 0.4 * moonK + 0.9 * pulse(tt, TV, 0.35); moonGlow.scale.setScalar(150 + 300 * pulse(tt, TV, 0.35));
    glitter.material.opacity = 0.22 * moonLight; glitter.position.set(MOONP.x * 0.3, tideAt(tt) + 1, MOONP.z * 0.3);
    // stars: faint under the full Moon, then everything; hidden in daylight and in snowy skies
    const starK = (lerp(0.2, 1, smooth(13.6, 15.6, tt)) * (1 - D) * (1 - 0.6 * fallK)); starA.material.opacity = starK; starB.material.opacity = starK * smooth(13.8, 16.4, tt) * (tt > 41.9 ? 1 : 1);
    mwGlow.forEach(s => s.material.opacity = 0.16 * starK * smooth(13.8, 16.4, tt));
    sky2.position.copy(HP); sky2.rotation.set(0, 0, 0); { const pole = new THREE.Vector3(0, 0.7071, 0.7071); sky2.quaternion.setFromAxisAngle(pole, -Math.PI / 2 * smooth(17.8, 27.6, tt) - (tt > 28.2 ? (tt - 28.2) * 2.0 : 0)); }
    // the sea + ice
    const Lw = tideAt(tt); water.position.y = Lw; nrmT.offset.set(tt * 0.004, tt * 0.002); waterM.color.set(0x1d4a78).lerp(col2.set(0x3f8ac0), D * (1 - snowK)).lerp(col2.set(0xd8e8f4), snowK); waterM.roughness = lerp(0.42, 0.6, snowK); waterM.opacity = lerp(0.88, 0.97, snowK);
    foam.position.set(0, Lw + 0.02, Lw / 0.06 + 0.3); foam.material.opacity = 0.55 * (1 - snowK);
    sandM.color.set(0xffffff).lerp(col2.set(0xfff4e0), D); snowM.opacity = snowK;
    // falling snow
    { const pa = snowPts.geometry.attributes.position, sd2 = snowPts.geometry.userData.seeds; for (let i = 0; i < SN; i++) { const x = sd2[i * 3], ph = sd2[i * 3 + 1], z = sd2[i * 3 + 2]; const y = 9 - ((tt * 1.6 + ph * 9) % 9); pa.setXYZ(i, x + Math.sin(tt * 0.8 + ph * 20) * 0.4, HY + y - 0.5, HZ + z); } pa.needsUpdate = true; snowPts.material.opacity = 0.9 * fallK; }
    // ---- the hero: sits on the blanket facing the camera (back to the sea) ----
    sitGround(P, HY, -0.15, HZ, 0.08 + (tt > 18.6 && tt < 28.2 ? -1.7 * smooth(18.6, 19.6, tt) : 0)); setFace(P, heroFace(tt)); P.headPivot.rotation.set(0, 0, 0);
    if (tt > 13.6 && tt < 17.8) P.headPivot.rotation.x = -0.45 * smooth(13.8, 14.6, tt); if (tt > 18.6 && tt < 28.2) P.headPivot.rotation.y = -0.5; if (tt > 40.7 && tt < 43.4) P.headPivot.rotation.set(-0.35, 0.6 * Math.sin((tt - 40.7) * 1.2), 0);
    if (tt > 31.8 && tt < 36.4) { P.armL.rotation.set(-0.9, 0, 0.55); P.armR.rotation.set(-0.9, 0, -0.55); P.group.position.x += 0.01 * Math.sin(tt * 40); } // shivering, hugging himself
    if (tt > 36.6 && tt < 40.6) { P.armR.rotation.set(-2.6, 0, 0.1); } // shading his eyes from the high Sun
    scarf.visible = snowK > 0.3;
    // phone: held up for the selfie (until the click), checked after the click, held out to the camera for the payoff
    const selfie = 1 - smooth(TV + 1.6, TV + 2.4, tt), show = smooth(43.6, 44.2, tt) * (1 - smooth(47.3, 47.8, tt)), look = smooth(TV + 1.6, TV + 2.4, tt) * (1 - smooth(9.0, 9.4, tt));
    const raise = smooth(2.6, 3.4, tt);
    if (selfie > 0.01 && tt > 2.4) { P.armR.rotation.set(lerp(-0.35, -2.15, raise), 0, lerp(0.25, -0.2, raise)); }
    if (look > 0.01) { P.armR.rotation.set(-1.1, 0, -0.35); P.headPivot.rotation.x = 0.35 * look; }
    if (show > 0.01) { P.armR.rotation.set(-1.35, 0, -0.2); P.armL.rotation.set(-0.4, 0, -0.2); }
    life(P, tt, 0.6); P.group.updateMatrixWorld(true); P.armR.userData.end.getWorldPosition(tv);
    phone.visible = tt > 2.4 && (selfie > 0.01 || look > 0.01 || show > 0.01); phone.position.copy(tv).add(v.set(0, 0.06, 0.02)); phone.rotation.set(-0.2 + (look > 0.5 ? -1.0 : 0), (show > 0.5 ? Math.PI : 0) + 0.1, 0);
    phone.userData.scr.visible = tt > TV; flashS.position.copy(phone.position).add(v.set(0, 0.05, 0.05)); flashS.material.opacity = 1.0 * pulse(tt, TV, 0.25);
    // ---- Mittens: on the blanket beside you, next to his chessboard ----
    mit.position.set(0.62, HY + 0.05, HZ + 0.32); mit.rotation.set(0, (tt > 13.6 && tt < 17.8 ? 0 : 0.35) + (tt > 18.6 && tt < 28.2 ? -1.6 : 0) + 0.12 * Math.sin(tt * 0.5), 0); mit.scale.setScalar(1.35);
    setCatFace(mit, zoomAt(tt) > 0 ? 'shock' : mood, 0.3); catLife(mit, tt, 1.2); MC.headPivot.rotation.set(tt > 13.6 && tt < 17.8 ? -0.7 : tt < TV ? -0.3 : 0.05, 0.25 * Math.sin(tt * 0.7), 0);
    if ((tt > 1.2 && tt < 1.9) || (tt > 34.0 && tt < 34.7) || (tt > 45.2 && tt < 45.9)) MC.legs[1].rotation.x = -0.9; else MC.legs[1].rotation.x = 0;
    { const pc = board.children[5]; const u1 = smooth(1.3, 1.7, tt), u2 = smooth(34.1, 34.5, tt), u3 = smooth(45.3, 45.7, tt); pc.position.set(((3 - 3.5) - u2 * 2 + u3 * 1) * 0.052, 0.015, ((6 - 3.5) - u1 * 2 - u3 * 1) * 0.052); }
    // ---- BAD TIMING: the proposal ----
    { const show2 = tt > 4.2 && tt < 18.6; pro.group.visible = her.group.visible = ringBox.visible = show2; const PX = 2.6, PZ = 12.2; const walk = smooth(4.2, 5.1, tt);
      her.group.position.set(PX - 0.55, gY(PZ - 0.4), PZ - 0.4 + (1 - walk) * -2.5); her.group.rotation.set(0, Math.PI * 0.35, 0); her.legL.rotation.set(0.4 * Math.sin(tt * 8) * (1 - walk), 0, 0); her.legR.rotation.set(-0.4 * Math.sin(tt * 8) * (1 - walk), 0, 0);
      her.armL.rotation.set(-0.2, 0, -0.1); her.armR.rotation.set(-0.2, 0, 0.1); if (tt > 5.2 && tt < TV) { her.armL.rotation.set(-2.2, 0, -0.6); her.armR.rotation.set(-2.2, 0, 0.6); }
      if (tt > 9.4) { her.armR.rotation.set(-1.4, 0, -0.1); her.headPivot.rotation.x = 0.4; }
      setFace(her, tt < TV ? { brows: 'up', eyes: 1.2, mouth: 'o', look: [0.3, -0.2] } : { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0, 0.6] }); life(her, tt, 0.4);
      const kneel = smooth(5.0, 5.5, tt); const G2 = pro.group; G2.position.set(PX + 0.1, gY(PZ) - 0.42 * kneel, PZ + (1 - walk) * -2.5); G2.rotation.set(0, -Math.PI * 0.6, 0); pro.legL.rotation.set(-1.5 * kneel, 0, 0); pro.legR.rotation.set(1.3 * kneel + 0.4 * Math.sin(tt * 8) * (1 - walk), 0, 0);
      pro.armR.rotation.set(-1.4 * kneel, 0, 0.2); pro.armL.rotation.set(-0.2, 0, -0.1); if (tt > 9.4) { pro.headPivot.rotation.set(0.5, 0.6 * Math.sin(tt * 2.5), 0); pro.armL.rotation.set(-1.0, 0, -0.3); pro.armR.rotation.set(-1.0, 0, 0.3); }
      setFace(pro, tt < TV ? { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0, 0.2] } : { brows: 'worried', eyes: 1.3, mouth: 'open', open: 1.0, look: [0, -0.5] }); life(pro, tt, 0.5); G2.updateMatrixWorld(true);
      pro.armR.userData.end.getWorldPosition(tv); if (tt < 9.4) ringBox.position.copy(tv).add(v.set(0, 0.06, 0)); else ringBox.position.set(PX - 0.3, gY(PZ) + 0.04, PZ + 0.3); ringBox.userData.sp.material.opacity = 0.8 * moonLight + 0.8 * smooth(10.4, 11, tt);
      const tk = smooth(9.6, 10.0, tt) * (tt < 18.6 ? 1 : 0); her.group.updateMatrixWorld(true); her.armR.userData.end.getWorldPosition(tv); torch.position.copy(tv); torch.material.opacity = 0.9 * tk; torchL.intensity = 30 * tk; torchL.position.copy(tv); torchL.target.position.set(PX - 0.3, gY(PZ), PZ + 0.3); }
    // ---- THE UNBOTHERED PERSON: deckchair + sandwich, every season ----
    { const U = unb.group; U.position.set(UNB.x, UNB.y - 0.48, UNB.z); U.rotation.set(0, -Math.PI / 2 + 0.5, 0); unb.legL.rotation.set(-1.25, 0, -0.05); unb.legR.rotation.set(-1.25, 0, 0.05); unb.torso.rotation.x = 0; U.rotation.x = -0.2;
      const ph = (tt * 0.8) % 1; unb.armR.rotation.set(-1.4 - 0.5 * Math.max(0, Math.sin(ph * 6.283)), 0, 0.2); unb.armL.rotation.set(-0.3, 0, -0.2);
      setFace(unb, { brows: 'neutral', eyes: 0.85, mouth: ph < 0.5 ? 'o' : 'flat', look: [0, -0.4] }); unb.headPivot.rotation.set(0.15, 0, 0); life(unb, tt, 0.4); U.updateMatrixWorld(true); unb.armR.userData.end.getWorldPosition(tv); sandwich.position.copy(tv).add(v.set(0, 0.05, 0.03)); sandwich.rotation.set(0.3, 0, 0.2); }
    // ---- the boats: rest on the sand; the Sun-only high tide (+0.46 m) laps at them but can't float them ----
    boats.forEach((bt, i) => { const u = bt.userData; const gy = gY(u.z); const wet = Lw > gy; bt.position.set(u.x, gy - 0.05 + (wet ? 0.03 * Math.sin(tt * 2 + i) : 0), u.z); bt.rotation.set(0.04, u.ry, 0.12 + (i % 2 ? -0.05 : 0) + (wet && tt > 24.2 && tt < 28.2 && i === 0 ? 0.03 * Math.sin(tt * 9) : 0)); });
    { const push = tt > 23.8 && tt < 28.4; fis.group.visible = tt > 17.8 && tt < 28.4; const b0 = boats[0]; fis.group.position.set(b0.position.x + 0.2, gY(b0.position.z + 3.8) + (push ? -0.08 : 0), b0.position.z + 3.8); fis.group.rotation.set(push ? 0.35 : 0, Math.PI + 0.4, 0);
      fis.legL.rotation.set(push ? 0.6 : 0, 0, 0); fis.legR.rotation.set(push ? -0.4 + 0.2 * Math.sin(tt * 9) : 0, 0, 0); fis.armL.rotation.set(push ? -1.5 : -0.2, 0, -0.1); fis.armR.rotation.set(push ? -1.5 : -0.2, 0, 0.1);
      if (!push && tt > 20 && tt < 23.8) { fis.armR.rotation.set(-2.6, 0, 0.3); } setFace(fis, push ? { brows: 'angry', eyes: 0.9, mouth: 'grit', look: [0, 0] } : { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0, 0.3] }); life(fis, tt, 0.5); }
    // ---- camera ----
    const ck = camKey(CK, tt); const c0 = HP.clone().add(v.set(ck[1], ck[2], ck[3])); const l0 = HP.clone().add(tv.set(ck[4], ck[5], ck[6]));
    c0.x += 0.04 * Math.sin(tt * 0.35); c0.y += 0.03 * Math.sin(tt * 0.5); cam.position.copy(c0); cam.lookAt(l0); cam.fov = ck[7];
    const z = zoomAt(tt); if (z > 0) { MC.head.getWorldPosition(tv); cam.lookAt(l0.clone().lerp(tv, z)); cam.fov = lerp(ck[7], 11, z); }
    cam.updateProjectionMatrix();
    faceL.position.copy(cam.position).lerp(HP.clone().add(v.set(-0.1, 0.9, 0)), 0.6); faceL.position.y += 0.5; faceL.intensity = 5 * (1 - 0.6 * D);
    out.scene = S; out.camera = cam; out.focus = z > 0.5 ? mit : P.group; out.dof = (tt > 18.6 && tt < 28.2) ? 0 : 0.08; out.focusY = 0.62; out.focusH = 0.25;
    out.exposure = lerp(1.05, 0.92, D) - 0.28 * snowK * D; out.flash = 0.5 * pulse(tt, TV, 0.2) + 0.12 * pulse(tt, 31.8, 0.4);
    out.shake = 0.05 * pulse(tt, 7.2, 0.4);
    const showMC = Math.max(smooth(15.0, 15.3, tt) * (1 - smooth(16.6, 16.9, tt)), smooth(33.0, 33.3, tt) * (1 - smooth(34.8, 35.1, tt)));
    if (showMC > 0.01) { mcam.update(tt, tt < 20 ? 'happy' : 'annoyed'); out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.79, y: 0.79, r: 0.15, show: showMC, ring: '#ffd23f' }; }
    { const dbg = (new URLSearchParams(location.search).get('dbg') || '').split(','); const C = { moon: [moon, moonGlow, glitter, vanish], lamps: lampSprites, shore: shoreLights, lh: [lhGlow], stars: [sky2], sun: [sunDisc, sunCore], snow: [snowPts, snow], lant: [lantGlow, lantG], ppl: [pro.group, her.group, ringBox, torch], flash: [flashS], water: [water, foam], sand: [sand] };
      for (const k of dbg) if (C[k]) C[k].forEach(o => o.visible = false); if (dbg.includes('nolights')) { lantern.intensity = 0; faceL.intensity = 0; torchL.intensity = 0; } if (dbg.includes('nobloom')) out.bloom = 0; }
    return out;
  }

  // ---------------- on-screen text: title, one caption line, one big number with a small label ----------------
  const VO = [['n1', 2.4], ['n2', 6.0], ['n3', 9.2], ['n4', 13.6], ['n5', 17.8], ['n6', 20.2], ['n7', 24.2], ['n8', 28.2], ['n9', 31.8], ['n10', 36.4], ['n11', 40.7], ['n12', 43.6], ['n13', 47.2]];
  const TXT = { n1: 'A full Moon over the beach. You just want one good photo.', n2: 'Click. The Moon is gone. Your photo? Blurry.', n3: 'One second. A full Moon was a hundred times brighter than starlight.', n4: 'One minute. Your eyes adjust. Now you can see the Milky Way.',
    n5: "The Moon's pull made most of the tide.", n6: 'Six hours. High tide comes in. Less than half as high.', n7: 'Only the Sun pulls the sea now. The fishing boats stay stuck.', n8: 'But the Moon had a second job. It kept Earth steady.',
    n9: "A million years. Earth's tilt starts to wander. Winters get wild.", n10: 'Ten million years. The tilt could swing past forty-five degrees.', n11: 'Summers with no night. Winters with no day.', n12: 'And your blurry photo? The last picture of the Moon. Ever.', n13: 'What would you miss most about the Moon?' };
  let DUR = {}; try { DUR = await (await fetch('audio/moongone_dur.json')).json(); } catch (_) {}
  const CAP = VO.map(([id, t], i) => [t, i + 1 < VO.length ? Math.min(t + (DUR[id] ?? 2.2) + 0.6, VO[i + 1][1] - 0.05) : 1e9, TXT[id]]);
  function wrapText(ctx, text, maxW) { const ws = text.split(' '); const ls = []; let cur = ''; for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { ls.push(cur); cur = w; } else cur = n; } ls.push(cur); return ls; }
  function topText(ctx, W, t, a, b, txt, size = 56, y = 255) { if (t < a || t > b) return; const al = clamp(Math.min((t - a) / 0.15, (b - t) / 0.15));
    ctx.save(); ctx.globalAlpha = al; ctx.font = `italic 700 ${size}px ${FS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 16; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.fillStyle = '#fff';
    wrapText(ctx, txt, W * 0.86).forEach((l, i) => { ctx.strokeText(l, W / 2, y + i * size * 1.22); ctx.fillText(l, W / 2, y + i * size * 1.22); }); ctx.restore(); }
  function proj(p3, camO) { tv.copy(p3); camO.updateMatrixWorld(); tv.project(camO); if (tv.z > 1) return null; return [(tv.x * 0.5 + 0.5) * 1080, (1 - (tv.y * 0.5 + 0.5)) * 1920]; }
  const comma = (x) => Math.round(x).toLocaleString('en-US');
  function fmtT(s) { if (s < 1) return '0 SECONDS'; if (s < 60) { const k = Math.floor(s); return k + (k === 1 ? ' SECOND' : ' SECONDS'); } if (s < 3600) { const k = Math.floor(s / 60); return k + (k === 1 ? ' MINUTE' : ' MINUTES'); }
    if (s < 86400) { const k = Math.floor(s / 3600); return k + (k === 1 ? ' HOUR' : ' HOURS'); } const d = s / 86400; if (d < 365.25) { const k = Math.floor(d); return k + (k === 1 ? ' DAY' : ' DAYS'); } const y = d / 365.25; return comma(Math.floor(y)) + (Math.floor(y) === 1 ? ' YEAR' : ' YEARS'); }
  let lastS = '', tN = -9;
  function counter(ctx, tt, st) { if (tt < TV) return; const num = fmtT(st.ST ?? 0); if (tt < tN) tN = -9; if (num !== lastS) { if (tt - tN > 0.3) tN = tt; lastS = num; } const bump = Math.max(0, 1 - (tt - tN) / 0.3) * 0.5;
    const a = smooth(TV, TV + 0.3, tt); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(540, 470); ctx.scale(1 + bump * 0.1, 1 + bump * 0.1); let fs = 104; ctx.font = `900 ${fs}px ${FONT}`; while (ctx.measureText(num).width > 940 && fs > 50) { fs -= 4; ctx.font = `900 ${fs}px ${FONT}`; }
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(num, 0, 0); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(200,215,255,0.7)'; ctx.shadowBlur = 10 + bump * 30; ctx.fillText(num, 0, 0); ctx.restore();
    const lab = 'WITHOUT THE MOON'; ctx.font = `800 36px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#c9d6ff'; ctx.strokeText(lab, 540, 528); ctx.fillText(lab, 540, 528); ctx.restore(); }
  function hud(ctx, tt0, st) { const W = 1080; const tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF THE MOON', size: 88 }, { text: 'DISAPPEARED TONIGHT?', size: 80, accent: true }], tt, '#ffd23f', { start: 0, wps: 1000, outAt: 2.2, y: 0.12 });
    const z = zoomAt(tt); const camO = st.camera;
    if (z < 0.5) { for (const [a, b, txt] of CAP) if (txt !== TXT.n13) topText(ctx, W, tt, a, b, txt); counter(ctx, tt, st);
      if (tt > 10.0 && tt < 12.6) { pro.group.updateMatrixWorld(true); pro.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.45, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(760, p[1]), "WHERE'S THE RING?!", tt - 10.2, { dur: 2.2, size: 40 }); }
      if (tt > 24.6 && tt < 27.4) { fis.group.updateMatrixWorld(true); fis.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.45, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(760, p[1]), 'COME ON, TIDE!', tt - 24.9, { dur: 2.3, size: 40 }); }
      if (tt > 34.2 && tt < 36.2) { MC.head.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.3, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(760, p[1]), 'CHECK.', tt - 34.4, { dur: 1.6, size: 44 }); }
    }
    if (tt >= 47.2) topText(ctx, W, tt, 47.2, 1e9, 'What would you miss most about the Moon? 👇', 58, 255);
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
