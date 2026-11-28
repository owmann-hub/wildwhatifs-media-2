import { clamp, lerp, smooth, easeOut, pulse, rng, makePerson, makeSkyDome, makeCat, setCatFace, catLife, makeCatCam, softTex, setFace, life, drawTitleTimed, drawBubble, RoundedBoxGeometry, stars } from './lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Nov 28 episode: "What if the sea rose one metre every second?"  (Nov 26 STANDARD: calm, rewarding, simple)
// Sea level L = 1 m x seconds since it started. Seaside trattoria terrace at golden hour: you and Mittens (playing chess, the
// smug chess-genius nod) wait for food that is "ten minutes away". The sea floods the terrace (chairs float), floats your car,
// everyone floats (the Unbothered man keeps eating on his floating chair, the Salesman sells swim rings), the roof and the
// church tower go under. Then the world's sea: the Statue of Liberty, the Eiffel Tower, the Burj Khalifa and Everest sink beside
// you. TWIST: no land left, but it doesn't stop - the sea rises into space, swallows the Moon and reaches the Sun (steam).
// Cast: THE SALESMAN (swim rings) + THE UNBOTHERED PERSON (keeps eating his spaghetti).
const FONT = '"Inter Display", Inter, sans-serif';
const FS = 'Georgia, "Times New Roman", serif';
const TOT = 66.5;
// sea level (m) vs video time: linear start, then log-interpolated between milestones; linear holds while the Moon and Sun go under
const LK = [[12.0, 0, 'lin'], [14.2, 1, 'log'], [18.2, 2, 'log'], [22.8, 5, 'log'], [27.0, 10, 'log'], [30.8, 45, 'log'], [35.6, 95, 'log'], [39.8, 363, 'log'], [43.4, 833, 'log'], [47.0, 8849, 'log'],
  [51.4, 1e5, 'log'], [54.4, 3.70e8, 'log'], [56.0, 3.82e8, 'lin'], [57.6, 1.485e11, 'log'], [59.6, 1.505e11, 'lin'], [66.5, 1.2e12, 'log']];
export function seaL(t) { if (t <= LK[0][0]) return 0; for (let i = 1; i < LK.length; i++) if (t <= LK[i][0]) { const [a, la] = LK[i - 1], [b, lb, mode] = LK[i]; const u = (t - a) / (b - a);
    if (mode === 'lin' || la <= 0) return lerp(la, lb, u); return la * Math.pow(lb / la, u); } const n = LK.length; return LK[n - 1][1] * Math.pow(LK[n - 1][1] / LK[n - 2][1], (t - LK[n - 1][0]) / (LK[n - 1][0] - LK[n - 2][0])); }
const S1 = 33.6; // switch from the town to the world's sea
export { TOT };

export async function create({ THREE, W, H }) {
  const R = rng(2811);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), tv = new THREE.Vector3(), col = new THREE.Color();
  const matCache = new Map(); const M = (c, r = 0.75, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.5 });
  function Builder() { const parts = new Map(); return {
    add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s ? sc.set(...s) : sc.set(1, 1, 1))); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); },
    build(group, shadow = true) { for (const [mat, gs] of parts) { const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = mm.receiveShadow = shadow; group.add(mm); } return group; } }; }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const glowT = softTex(THREE, 128);
  // water normal map (soft ripples), shared by both seas
  const nrmT = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const id = g.createImageData(N, N); const r = rng(5); const ws = []; for (let i = 0; i < 9; i++) ws.push([Math.floor(1 + r() * 5), Math.floor(1 + r() * 5) * (r() < 0.5 ? -1 : 1), r() * 6.28, 0.3 + r() * 0.7]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let dx = 0, dy = 0; for (const [a, b, p, w] of ws) { const ph = (a * x + b * y) / N * 6.283 + p; dx += Math.cos(ph) * a * w; dy += Math.cos(ph) * b * w; } const nx = -dx * 0.06, ny = -dy * 0.06, nz = 1; const L = Math.hypot(nx, ny, nz); const i = (y * N + x) * 4; id.data[i] = (nx / L * 0.5 + 0.5) * 255; id.data[i + 1] = (ny / L * 0.5 + 0.5) * 255; id.data[i + 2] = (nz / L * 0.5 + 0.5) * 255; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

  // =====================================================================================================
  // SCENE A: seaside town at golden hour (metres, y = 0 is the old sea level). Sea at z < 0, terrace z 0..8 (y 0.9),
  // trattoria z 8..14, the town climbs the hill behind (+z), church tower on the hill. Camera mostly from the sea side.
  // =====================================================================================================
  const A = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, W / H, 0.1, 50000);
  const SUND = new THREE.Vector3(0.38, 0.30, -0.87).normalize();
  const skyA = makeSkyDome(THREE, 0x5a8fdc, 0xffc78e, [SUND.x, SUND.y, SUND.z]); skyA.scale.setScalar(30000); A.add(skyA);
  const hemi = new THREE.HemisphereLight(0xffe8cc, 0x8a7a68, 1.0); A.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcc90, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 3; A.add(sun, sun.target);
  { const c = sun.shadow.camera; c.left = -18; c.right = 18; c.top = 18; c.bottom = -18; c.near = 1; c.far = 160; }
  const faceL = new THREE.PointLight(0xffdcb0, 7, 10, 1.4); A.add(faceL);
  const fillA = new THREE.DirectionalLight(0xbfd4ff, 0.6); fillA.position.set(-6, 4, 8); A.add(fillA);
  A.fog = new THREE.Fog(0xf2c9a0, 150, 2600);
  const TER = 0.9; // terrace height
  const g = (z) => z < 14 ? TER : TER + (z - 14) * 0.15; // ground height of the hill
  // seabed + quay block + hillside
  { const sand = new THREE.Mesh(new THREE.PlaneGeometry(8000, 4000), M(0xc8b48a, 0.95)); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -4, -2000); A.add(sand);
    const B = Builder(); const stone = M(0xd8c4a0, 0.9), paving = M(0xd8a27a, 0.85);
    B.add(BX(240, 4.9, 14), stone, 0, -1.55, 7); B.add(BX(240, 0.08, 14), paving, 0, TER + 0.01, 7);
    for (let x = -119; x < 120; x += 2.2) B.add(BX(0.25, 0.12, 0.25), M(0xbfae8e, 0.9), x, TER + 0.06, 0.2); // quay edge stones
    B.build(A); }
  const hillG = new THREE.PlaneGeometry(1200, 600, 60, 60); hillG.rotateX(-Math.PI / 2); { const p = hillG.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 314; p.setZ(i, z); p.setY(i, g(z) - 0.02); } hillG.computeVertexNormals(); }
  const hill = new THREE.Mesh(hillG, new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b9a47c'; c.fillRect(0, 0, w, h); const r = rng(3); for (let k = 0; k < 3000; k++) { c.fillStyle = ['#a8956e', '#c9b48c', '#8a9a5a', '#7a8a4c'][Math.floor(r() * 4)]; c.fillRect(r() * w, r() * h, 3, 3); } }), roughness: 0.95 }));
  hill.material.map.wrapS = hill.material.map.wrapT = THREE.RepeatWrapping; hill.material.map.repeat.set(40, 20); hill.receiveShadow = true; hill.name = 'hill'; A.add(hill);
  // the trattoria (x -9..9, z 8..14): two storeys, pitched roof with the ridge at 9.4 m along x
  const shopSign = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = '#1f4f6f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4e2b8'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#f8e8c0'; c.font = 'italic 700 92px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Trattoria Marea', w / 2, h / 2 + 4); });
  { const B = Builder(); const wall = M(0xf2d8a8, 0.85), roofM = M(0xb5523a, 0.7), trim = M(0xfff6e4, 0.6), shut = M(0x3f8a8a, 0.7), lit = EM(0xffc870, 0.9), door = M(0x6a3a2a, 0.7);
    B.add(BX(18, 6.5, 6), wall, 0, TER + 3.25, 11);
    for (const sz of [-1, 1]) B.add(BX(18.6, 0.16, 3.7), roofM, 0, TER + 7.5, 11 + sz * 1.45, sz * 0.6, 0, 0);
    { const tri = new THREE.Shape(); tri.moveTo(-3, 0); tri.lineTo(3, 0); tri.lineTo(0, 2.0); tri.lineTo(-3, 0); const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false }); tg.rotateY(Math.PI / 2); for (const x of [-8.99, 8.94]) B.add(tg, wall, x, TER + 6.5, 11); }
    for (const x of [-6.5, -3.5, 3.5, 6.5]) { B.add(BX(1.6, 2.0, 0.08), lit, x, TER + 1.4, 7.97); B.add(BX(1.8, 0.12, 0.14), trim, x, TER + 2.46, 7.95); }
    for (const x of [-6.5, -3.2, 0, 3.2, 6.5]) { B.add(BX(1.0, 1.4, 0.08), x === 0 ? lit : M(0x9cc0dc, 0.25, 0.1), x, TER + 4.8, 7.97); for (const s of [-1, 1]) B.add(BX(0.45, 1.45, 0.06), shut, x + s * 0.75, TER + 4.8, 7.95); B.add(BX(1.4, 0.1, 0.3), trim, x, TER + 4.05, 7.85); }
    B.add(BX(1.4, 2.3, 0.08), door, 0, TER + 1.15, 7.97); B.add(BX(18.2, 0.25, 0.25), trim, 0, TER + 6.5, 7.9);
    B.add(BX(1.2, 1.6, 0.6), M(0x9a5a40, 0.8), 5, TER + 8.0, 12); B.build(A); }
  { const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.0), new THREE.MeshStandardMaterial({ map: shopSign, roughness: 0.6 })); sign.position.set(0, TER + 3.25, 7.9); sign.rotation.y = Math.PI; A.add(sign); }
  { const aw = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.2), new THREE.MeshStandardMaterial({ map: canvasTex(512, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f4efe4' : '#d8463a'; c.fillRect(i * 32, 0, 32, h); } }), side: THREE.DoubleSide, roughness: 0.8 })); aw.position.set(0, TER + 2.75, 7.0); aw.rotation.x = -Math.PI / 2 - 0.45; aw.castShadow = true; A.add(aw); }
  // string lights over the terrace
  { const bulbM = new THREE.SpriteMaterial({ map: glowT, color: 0xffc870, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); for (let i = 0; i <= 26; i++) { const x = -9 + i * 18 / 26; const s = new THREE.Sprite(bulbM); s.position.set(x, TER + 3.3 - 0.35 * Math.sin(Math.PI * ((i % 13) / 13)), 0.6); s.scale.setScalar(0.35); A.add(s); }
    const B = Builder(); for (const x of [-9, 9]) B.add(CY(0.04, 0.05, 3.3, 8), M(0x2a2a30, 0.5), x, TER + 1.65, 0.6); B.build(A); }
  // the town on the hill: varied town houses with shutters and roofs, facing the sea (-z)
  { const B = Builder(); const walls = [0xf0d8a8, 0xe8b890, 0xf4c8b8, 0xd8e0c8, 0xf8ecd0, 0xe8a878, 0xf0c0a0, 0xd8c8e8, 0xffe0a0].map(c => M(c, 0.85)); const roofs = [0xb5523a, 0xa85a40, 0xc0603a, 0x8a5a4a].map(c => M(c, 0.75));
    const shuts = [0x3f8a8a, 0x2f6a9a, 0x5a8a3a, 0x9a4a3a, 0x3a5a7a].map(c => M(c, 0.7)); const glass = M(0x9cc0dc, 0.25, 0.1), litW = EM(0xffc870, 0.8), trim = M(0xfff6e4, 0.6);
    for (let row = 0; row < 16; row++) { const z = 22 + row * 11 + (row % 2) * 3; let x = -110 + (row % 2) * 5;
      while (x < 110) { const w = 6 + R() * 5, d = 7, fl = 2 + Math.floor(R() * 3), h = fl * 3 + 0.5; const cx = x + w / 2; x += w + 0.6 + R() * 2;
        if (Math.abs(cx + 22) < 12 && z > 56 && z < 86) continue; if (Math.abs(cx) < 11 && z < 24) continue;
        const gy = g(z) - 0.3; B.add(BX(w, h + 0.3, d), walls[Math.floor(R() * walls.length)], cx, gy + h / 2, z);
        B.add(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 2.0, 4), roofs[Math.floor(R() * roofs.length)], cx, gy + h + 1.0, z, 0, Math.PI / 4, 0, [w / Math.max(w, d), 1, d / Math.max(w, d)]);
        const sm = shuts[Math.floor(R() * shuts.length)]; const nw = Math.max(1, Math.floor(w / 2.4));
        for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const wx = cx - w / 2 + (i + 0.5) * w / nw, wy = gy + 1.6 + f * 3; B.add(BX(0.9, 1.3, 0.08), R() < 0.25 ? litW : glass, wx, wy, z - d / 2 - 0.02); for (const s of [-1, 1]) B.add(BX(0.4, 1.35, 0.06), sm, wx + s * 0.66, wy, z - d / 2 - 0.04); if (f > 0 && R() < 0.3) B.add(BX(1.4, 0.1, 0.5), trim, wx, wy - 0.75, z - d / 2 - 0.25); }
        if (R() < 0.5) B.add(BX(w * 0.9, 0.2, 0.2), trim, cx, gy + h - 0.2, z - d / 2 - 0.1); } }
    for (let k = 0; k < 70; k++) { const x = (R() - 0.5) * 220, z = 20 + R() * 190; if (Math.abs(x) < 12 && z < 26) continue; B.add(SP(1.6 + R() * 1.4, 10, 8), M(0x5a8a3f, 0.9), x, g(z) + 2.2, z); }
    B.build(A); }
  // church on the hill: ground 9.3 m at z = 70, tower to 39.3 m + spire to 44.8 m
  const CH = new THREE.Vector3(-22, g(70), 70); const churchTop = new THREE.Vector3(-22, 44.8, 70);
  { const B = Builder(); const st = M(0xf0e2c4, 0.9), dk = M(0xa85a40, 0.7); B.add(BX(6, 30, 6), st, CH.x, CH.y + 15, CH.z); B.add(BX(6.6, 0.8, 6.6), st, CH.x, CH.y + 24.5, CH.z); B.add(BX(5.2, 5.2, 5.2), st, CH.x, CH.y + 27.4, CH.z);
    for (const [dx, dz, ry] of [[0, -2.61, 0], [2.61, 0, Math.PI / 2], [-2.61, 0, Math.PI / 2]]) B.add(BX(1.4, 2.6, 0.05), M(0x2a2a30, 0.6), CH.x + dx, CH.y + 27.6, CH.z + dz, 0, ry, 0);
    B.add(new THREE.ConeGeometry(4.0, 5.5, 4), dk, CH.x, CH.y + 32.75, CH.z, 0, Math.PI / 4, 0); B.add(BX(13, 11, 22), st, CH.x, CH.y + 5.5, CH.z + 15); B.add(new THREE.ConeGeometry(9.2, 5, 4), dk, CH.x, CH.y + 13.5, CH.z + 15, 0, Math.PI / 4, 0, [1, 1, 1.7]);
    B.build(A); }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 22); c.moveTo(64, 64); c.lineTo(96, 66); c.stroke(); }), roughness: 0.6 }));
  clock.position.set(CH.x, CH.y + 21, CH.z - 3.03); clock.rotation.y = Math.PI; A.add(clock);
  // pigeons on the belfry
  const pigs = []; { const gm = M(0x8a909c, 0.7), dk = M(0x5a606c, 0.7); for (let i = 0; i < 7; i++) { const p = new THREE.Group(); const b = new THREE.Mesh(SP(0.3, 12, 10), gm); b.scale.set(1, 0.85, 1.5); p.add(b); const hd = new THREE.Mesh(SP(0.17, 10, 8), dk); hd.position.set(0, 0.25, 0.32); p.add(hd);
      const ws = []; for (const sx of [-1, 1]) { const wp = new THREE.Group(); wp.position.set(sx * 0.22, 0.1, 0); const w = new THREE.Mesh(SP(0.25, 10, 6), gm); w.scale.set(1.6, 0.2, 1.0); w.position.x = sx * 0.3; wp.add(w); p.add(wp); ws.push(wp); }
      p.userData = { ws, a: (i / 7) * 6.283, d: R() }; A.add(p); pigs.push(p); } }
  // boats in the harbour
  const boats = []; for (const [x, z, c, ry] of [[-9, -13, 0x2f6ad0, 0.3], [7, -21, 0xf4f0e8, -0.5], [-20, -30, 0xd8463a, 0.9], [18, -40, 0xffd23f, 0.1]]) { const bt = new THREE.Group(); const B = Builder();
    B.add(RB(2.2, 0.9, 6, 0.35), M(c, 0.5), 0, 0.15, 0); B.add(RB(1.4, 1.0, 1.8, 0.15), M(0xffffff, 0.5), 0, 1.0, -0.6); B.add(CY(0.05, 0.05, 4, 6), M(0xdddddd, 0.4), 0, 2.4, 0.8); B.build(bt); bt.rotation.y = ry; bt.userData = { x, z }; A.add(bt); boats.push(bt); }
  // terrace furniture: our table (chessboard), the Unbothered man's table, two empty tables; chairs float off
  const woodM = M(0xa86a3a, 0.7), clothM = M(0xffffff, 0.8), legM = M(0x333338, 0.5);
  const tables = [[0, 3.0], [-3.2, 3.0], [3.6, 3.4], [-6.6, 3.6]];
  const legsG = new THREE.Group(); { const B = Builder(); for (const [x, z] of tables) { B.add(CY(0.05, 0.05, 0.72, 8), legM, x, TER + 0.36, z); B.add(CY(0.3, 0.3, 0.04, 16), legM, x, TER + 0.02, z); } B.build(legsG); } A.add(legsG);
  const mkTop = () => { const tp = new THREE.Group(); const top = new THREE.Mesh(CY(0.48, 0.48, 0.05, 28), woodM); tp.add(top); const cl = new THREE.Mesh(CY(0.5, 0.5, 0.01, 28), clothM); cl.position.y = 0.03; tp.add(cl); tp.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return tp; };
  const tops = tables.map(() => mkTop()); tops.forEach(tp => A.add(tp));
  // chessboard + pieces on our table (Mittens' game)
  const board = new THREE.Group(); { const bt = canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#6b3f22' : '#f0dcb0'; c.fillRect(i * 32, j * 32, 32, 32); } });
    const b = new THREE.Mesh(BX(0.4, 0.025, 0.4), [M(0x4a2a18, 0.6), M(0x4a2a18, 0.6), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.5 }), M(0x4a2a18, 0.6), M(0x4a2a18, 0.6), M(0x4a2a18, 0.6)]); b.castShadow = b.receiveShadow = true; board.add(b);
    const wp = M(0xfaf4e8, 0.4), bp = M(0x202024, 0.4); const sq = 0.05; const pcs = [[0, 0, 1, 0], [3, 1, 1, 1], [5, 0, 1, 2], [2, 6, 0, 0], [6, 7, 0, 2], [4, 7, 0, 1], [1, 2, 1, 0], [6, 5, 0, 0]];
    for (const [i, j, w, ty] of pcs) { const p = new THREE.Group(); const m = w ? wp : bp; const base = new THREE.Mesh(CY(0.016, 0.02, 0.012, 12), m); base.position.y = 0.006; p.add(base); const body = new THREE.Mesh(ty === 2 ? new THREE.ConeGeometry(0.014, 0.05, 12) : CY(0.009, 0.014, ty ? 0.045 : 0.028, 10), m); body.position.y = 0.012 + (ty ? 0.0225 : 0.014); p.add(body); const hd = new THREE.Mesh(SP(ty === 1 ? 0.014 : 0.01, 10, 8), m); hd.position.y = ty === 1 ? 0.062 : ty === 2 ? 0.06 : 0.044; p.add(hd);
      p.position.set((i - 3.5) * sq, 0.012, (j - 3.5) * sq); p.userData.ij = [i, j]; board.add(p); } }
  const chairs = []; const mkChair = () => { const ch = new THREE.Group(); const B = Builder(); B.add(RB(0.44, 0.05, 0.44, 0.02), woodM, 0, 0.45, 0); B.add(RB(0.44, 0.5, 0.04, 0.02), woodM, 0, 0.72, -0.2); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(CY(0.02, 0.02, 0.45, 6), legM, sx * 0.19, 0.225, sz * 0.19); B.build(ch); return ch; };
  for (const [x, z] of [[0, 3.55], [-3.2, 3.55], [3.6, 3.95], [3.6, 2.85], [-6.6, 4.15], [-6.6, 3.05]]) { const ch = mkChair(); ch.userData = { x, z, ry: z > 3.2 ? Math.PI : 0, d: R() }; A.add(ch); chairs.push(ch); }
  const plateG = new THREE.Group(); { const pl = new THREE.Mesh(CY(0.13, 0.1, 0.02, 20), M(0xffffff, 0.3)); plateG.add(pl); const sp = new THREE.Mesh(SP(0.09, 14, 10), M(0xf0c060, 0.7)); sp.scale.set(1, 0.4, 1); sp.position.y = 0.03; plateG.add(sp); const sau = new THREE.Mesh(SP(0.045, 10, 8), M(0xc8301a, 0.6)); sau.scale.set(1, 0.5, 1); sau.position.y = 0.055; plateG.add(sau); } A.add(plateG);
  const fork = new THREE.Mesh(CY(0.006, 0.006, 0.18, 6), M(0xd0d0d8, 0.3, 0.8)); A.add(fork);
  const candle = new THREE.Group(); { const c = new THREE.Mesh(CY(0.025, 0.025, 0.12, 10), M(0xfff4dc, 0.6)); c.position.y = 0.06; candle.add(c); const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffb040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.y = 0.15; fl.scale.setScalar(0.12); candle.add(fl); } A.add(candle);
  // the hero's little red car on the quay
  const car = new THREE.Group(); { const B = Builder(); const body = M(0xe8322a, 0.35, 0.2), gl = M(0x1a2a3a, 0.2, 0.3), tyre = M(0x1a1a1a, 0.8);
    B.add(RB(1.7, 0.7, 3.6, 0.3), body, 0, 0.6, 0); B.add(RB(1.5, 0.6, 2.0, 0.25), body, 0, 1.15, -0.2); B.add(BX(1.52, 0.42, 1.6), gl, 0, 1.18, -0.2); B.add(BX(1.3, 0.4, 0.05), gl, 0, 1.15, 0.82, -0.5, 0, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(CY(0.33, 0.33, 0.25, 16), tyre, sx * 0.8, 0.33, sz * 1.15, 0, 0, Math.PI / 2); for (const sx of [-1, 1]) B.add(SP(0.1, 8, 6), EM(0xfff2c0, 0.6), sx * 0.55, 0.65, 1.78);
    B.build(car); } A.add(car);
  // swim rings: the seller's stack + the ones people float in
  const ringCols = [0xff4a7a, 0xffd23f, 0x3fb0ff, 0x7ad04a, 0xff8a2a];
  const mkRing = (c) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.13, 14, 32), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); r.rotation.x = Math.PI / 2; const gg = new THREE.Group(); gg.add(r); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.132, 6, 6, 0.35), M(0xffffff, 0.4)); s.rotation.set(Math.PI / 2, 0, i * Math.PI / 2); gg.add(s); } gg.traverse(o => { if (o.isMesh) o.castShadow = true; }); return gg; };
  const stack = []; for (let i = 0; i < 4; i++) { const r = mkRing(ringCols[(i + 1) % 5]); A.add(r); stack.push(r); }
  const ringHero = mkRing(0xffd23f); A.add(ringHero); const ringSal = mkRing(0x3fb0ff); A.add(ringSal); const ringWai = mkRing(0x7ad04a); A.add(ringWai);
  // water
  const waterMatA = new THREE.MeshStandardMaterial({ color: 0x2f8fb2, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.8, normalMap: nrmT, normalScale: new THREE.Vector2(0.5, 0.5) }); nrmT.repeat.set(600, 600);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterMatA); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; water.renderOrder = 2; A.add(water);
  const sunGlint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6, fog: false })); sunGlint.scale.set(900, 120, 1); A.add(sunGlint);
  const ripples = []; { const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40), rm.clone()); r.rotation.x = -Math.PI / 2; r.renderOrder = 3; A.add(r); ripples.push(r); } }

  // ---------------- characters ----------------
  const heroOpts = { shirt: 0xff7a3a, pants: 0x2f5aa8, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short' };
  const P = makePerson(THREE, heroOpts); P.group.rotation.order = 'YXZ'; A.add(P.group);
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; A.add(mit); const MC = mit.userData.cat;
  // THE UNBOTHERED PERSON: bald man at the next table, eating spaghetti
  const unb = makePerson(THREE, { shirt: 0x6aa86a, pants: 0x5a4a3a, hair: 0x2a2a2a, skin: 0xe0b08a, shoe: 0x5a3a2a, seed: 13, hairStyle: 'bald' }); unb.group.rotation.order = 'YXZ'; A.add(unb.group);
  // THE SALESMAN: on the quay with his swim rings
  const sal = makePerson(THREE, { shirt: 0xffe04a, pants: 0x2a6a8a, hair: 0xc8502a, skin: 0xf0c09a, shoe: 0xffffff, seed: 19, hairStyle: 'short' }); sal.group.rotation.order = 'YXZ'; A.add(sal.group);
  // the waiter (stake: "TEN MINUTES!")
  const wai = makePerson(THREE, { shirt: 0xffffff, pants: 0x1a1a20, hair: 0x1a1410, skin: 0xd8a47e, shoe: 0x111111, seed: 29, hairStyle: 'side' }); wai.group.rotation.order = 'YXZ'; A.add(wai.group);
  const tray = new THREE.Mesh(CY(0.22, 0.22, 0.02, 20), M(0xc0c0c8, 0.3, 0.7)); A.add(tray);
  const mcam = makeCatCam(THREE, 0xf0a040, 0xffe0c0);

  // =====================================================================================================
  // SCENE B: the world's sea (floating origin: the water surface is y = 0 and you float at the origin). Landmarks stand in
  // the sea and sink as the level L rises: rendered at y = top - L. Then the sky turns black and the Moon and Sun come down.
  // =====================================================================================================
  const B2 = new THREE.Scene(); const camB = new THREE.PerspectiveCamera(46, W / H, 0.1, 1e14);
  const skyB = makeSkyDome(THREE, 0x5a8fdc, 0xffc78e, [Math.sin(-0.6), 0.06, Math.cos(-0.6)]); skyB.scale.setScalar(5e13); B2.add(skyB);
  const hemiB = new THREE.HemisphereLight(0xffe8cc, 0x4a6a88, 1.0); B2.add(hemiB);
  const sunB = new THREE.DirectionalLight(0xffcc90, 2.6); B2.add(sunB, sunB.target);
  const faceB = new THREE.PointLight(0xffdcb0, 6, 9, 1.4); B2.add(faceB);
  B2.fog = new THREE.Fog(0xf2c9a0, 4000, 150000);
  const starPts = stars(THREE, 5000, 1e13, 31); starPts.material.size = 2.0; starPts.material.transparent = true; starPts.material.opacity = 0; starPts.material.fog = false; B2.add(starPts);
  const waterMatB = new THREE.MeshStandardMaterial({ color: 0x2f8fb2, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.86, normalMap: nrmT.clone(), normalScale: new THREE.Vector2(0.5, 0.5) }); waterMatB.normalMap.needsUpdate = true; waterMatB.normalMap.repeat.set(4e6, 4e6);
  const waterB = new THREE.Mesh(new THREE.PlaneGeometry(4e10, 4e10), waterMatB); waterB.rotation.x = -Math.PI / 2; waterB.renderOrder = 2; waterB.name = 'sea'; B2.add(waterB);
  const near = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshStandardMaterial({ color: 0x2f8fb2, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.0, normalMap: nrmT, depthWrite: false })); near.rotation.x = -Math.PI / 2; near.position.y = 0.002; B2.add(near);
  const ripB = ripples.map(r => { const c = r.clone(); c.material = r.material.clone(); B2.add(c); return c; });
  const dirY = (yaw, d, y = 0) => new THREE.Vector3(Math.sin(yaw) * d, y, Math.cos(yaw) * d);
  // the Statue of Liberty (our own simple model): ground 2 m, pedestal to 49 m, torch tip at 95 m
  const LIB = { yaw: 0.05, D: 80, top: 95 }; const lib = new THREE.Group(); { const B = Builder(); const stn = M(0xd8c8a8, 0.9), grn = M(0x6fb89a, 0.6), fl = EM(0xffb040, 1.6);
    B.add(BX(26, 12, 26), stn, 0, 2 + 6, 0); B.add(BX(18, 27, 18), stn, 0, 14 + 13.5, 0); B.add(BX(20, 2, 20), stn, 0, 41, 0); B.add(BX(16, 7, 16), stn, 0, 45.5, 0);
    B.add(CY(3.2, 6.2, 26, 18), grn, 0, 49 + 13, 0); B.add(CY(3.6, 3.2, 6, 16), grn, 0, 49 + 29, 0); B.add(SP(2.6, 18, 14), grn, 0, 49 + 34.2, 0.4);
    for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; B.add(new THREE.ConeGeometry(0.4, 2.6, 6), grn, Math.sin(a) * 2.7, 49 + 36.0 + Math.cos(a) * 0.9, 0.4 + Math.cos(a) * 0.6, 0.5 * Math.cos(a), 0, -0.8 * Math.sin(a)); }
    B.add(CY(0.9, 1.1, 12, 10), grn, 3.6, 49 + 37.5, 0.2, 0, 0, -0.18); B.add(CY(1.4, 0.8, 1.6, 12), grn, 4.7, 49 + 43.6, 0.2); B.add(SP(1.2, 12, 10), fl, 4.75, 49 + 45.2, 0.2, 0, 0, 0, [1, 1.4, 1]);
    B.add(BX(3.0, 4.6, 0.9), M(0x5aa088, 0.6), -3.4, 49 + 24, 2.0, 0, 0, 0.3); B.build(lib, false); } lib.position.copy(dirY(LIB.yaw, LIB.D)); lib.rotation.y = LIB.yaw + Math.PI; B2.add(lib);
  // the Eiffel Tower (our own lattice model): base 33 m above sea level, 330 m tall -> top 363 m
  const EIF = { yaw: 0.85, D: 210, top: 363 }; const eif = new THREE.Group(); { const B = Builder(); const im = M(0x8a6a50, 0.8); const b0 = 33; const lx = (y) => (y < 57 ? lerp(62, 26, y / 57) : y < 116 ? lerp(26, 14, (y - 57) / 59) : y < 276 ? lerp(14, 3.5, Math.pow((y - 116) / 160, 0.8)) : lerp(3.5, 1.2, (y - 276) / 40));
    for (let i = 0; i < 40; i++) { const y0 = i * 7.9, y1 = y0 + 7.9; const a = lx(y0), bq = lx(y1); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p0 = new THREE.Vector3(sx * a, y0, sz * a), p1 = new THREE.Vector3(sx * bq, y1, sz * bq); const mid = p0.clone().add(p1).multiplyScalar(0.5); const len = p0.distanceTo(p1); const gg = CY(lerp(4.5, 0.7, y0 / 316), lerp(4.5, 0.7, y1 / 316), len * 1.04, 6); gg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize())); B.add(gg, im, mid.x, b0 + mid.y, mid.z); }
      for (const [ax, az, bx, bz] of [[1, 1, -1, 1], [1, -1, -1, -1], [1, 1, 1, -1], [-1, 1, -1, -1]]) { const p0 = new THREE.Vector3(ax * a, y0, az * a), p1 = new THREE.Vector3(bx * bq, y1, bz * bq); const mid = p0.clone().add(p1).multiplyScalar(0.5); const len = p0.distanceTo(p1); const gg = CY(0.5, 0.5, len, 4); gg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize())); B.add(gg, im, mid.x, b0 + mid.y, mid.z); }
      if (i % 3 === 1) for (const [sx, sz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]]) { const a2 = lx(y0 + 4); B.add(BX(a2 * 2, 0.8, 0.8), im, sx * a2, b0 + y0 + 4, sz * a2, 0, ry, 0); } }
    B.add(BX(70, 5, 70), im, 0, b0 + 57, 0); B.add(BX(34, 4, 34), im, 0, b0 + 116, 0); B.add(BX(11, 4, 11), im, 0, b0 + 276, 0); B.add(CY(0.8, 1.3, 16, 6), im, 0, b0 + 322, 0);
    for (const [sx, sz] of [[1, 0], [0, 1]]) { const arch = new THREE.TorusGeometry(26, 2.2, 6, 20, Math.PI); for (const s of [-1, 1]) B.add(arch, im, sx * s * 44, b0 + 30, sz * s * 44, 0, sx ? Math.PI / 2 : 0, 0); }
    B.build(eif, false); } eif.position.copy(dirY(EIF.yaw, EIF.D)); B2.add(eif);
  // the Burj Khalifa (our own stepped-tower model): top 833 m
  const BUR = { yaw: -0.85, D: 380, top: 833 }; const bur = new THREE.Group(); { const B = Builder(); const gls = M(0xa8c4dc, 0.18, 0.7), stl = M(0xd8dde4, 0.3, 0.8); const segs = [[0, 150, 34], [150, 290, 27], [290, 420, 20], [420, 530, 14], [530, 610, 9], [610, 660, 5]];
    for (const [y0, y1, r] of segs) { for (let k = 0; k < 3; k++) { const a = k * 2.094; B.add(CY(r * 0.62, r * 0.7, y1 - y0, 12), gls, Math.cos(a) * r * 0.45, 5 + (y0 + y1) / 2, Math.sin(a) * r * 0.45); } B.add(CY(r * 0.5, r * 0.55, y1 - y0, 12), stl, 0, 5 + (y0 + y1) / 2, 0); }
    B.add(CY(0.8, 3.5, 168, 8), stl, 0, 5 + 660 + 84, 0); B.build(bur, false); } bur.position.copy(dirY(BUR.yaw, BUR.D)); B2.add(bur);
  // Everest: rock pyramid with snowy ridges, summit 8,849 m
  const EVE = { yaw: 0.0, D: 20000, top: 8849 }; const eve = new THREE.Group(); { const rock = M(0x5a4a46, 0.95), snow = M(0xf4f6fa, 0.7); const B = Builder();
    B.add(new THREE.ConeGeometry(9000, 8849, 5), rock, 0, 8849 / 2, 0, 0, 0.3, 0); B.add(new THREE.ConeGeometry(1300, 1280, 5), snow, 0, 8849 - 635, 0, 0, 0.3, 0, [1.02, 1, 1.02]);
    B.add(new THREE.ConeGeometry(6200, 6900, 4), rock, -5200, 3450, 2600, 0, 0.9, 0); B.add(new THREE.ConeGeometry(1500, 1300, 4), snow, -5200, 6900 - 640, 2600, 0, 0.9, 0, [1.02, 1, 1.02]);
    B.add(new THREE.ConeGeometry(5800, 7600, 5), rock, 5600, 3800, 1800, 0, 0.2, 0); B.add(new THREE.ConeGeometry(1600, 1500, 5), snow, 5600, 7600 - 740, 1800, 0, 0.2, 0, [1.02, 1, 1.02]);
    B.build(eve, false); const flag = new THREE.Mesh(new THREE.PlaneGeometry(60, 36), new THREE.MeshBasicMaterial({ color: 0xff3a3a, side: THREE.DoubleSide, fog: false })); flag.position.set(30, 8849 + 40, 0); eve.add(flag); const pole = new THREE.Mesh(CY(2, 2, 70, 6), M(0x333333, 0.5)); pole.position.set(0, 8849 + 30, 0); eve.add(pole); } eve.position.copy(dirY(EVE.yaw, EVE.D)); B2.add(eve);
  // the Moon and the Sun (true sizes; they come down from the sky into the sea)
  const moonT = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, w, h); const r = rng(12); for (let k = 0; k < 500; k++) { const x = r() * w, y = r() * h, s = 1 + Math.pow(r(), 3) * 26; const cc = 70 + r() * 60; c.fillStyle = `rgba(${cc},${cc},${cc + 6},0.55)`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } });
  const MOON = { yaw: 0.42, D: 1.5e7, r: 1.737e6, bottom: 3.7629e8 }; const moon = new THREE.Mesh(new THREE.SphereGeometry(MOON.r, 64, 32), new THREE.MeshStandardMaterial({ map: moonT, roughness: 0.95, fog: false })); B2.add(moon);
  const SUN = { yaw: 0.0, D: 5.2e9, r: 6.96e8, bottom: 1.48898e11 }; const sunBall = new THREE.Mesh(new THREE.SphereGeometry(SUN.r, 64, 32), new THREE.MeshBasicMaterial({ color: 0xffe070, toneMapped: false, fog: false })); B2.add(sunBall);
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sunHalo.scale.setScalar(SUN.r * 5); sunBall.add(sunHalo);
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff0c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); B2.add(sunDisc);
  const glintB = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, fog: false })); B2.add(glintB);
  // steam where the Sun meets the sea
  const steamM = new THREE.SpriteMaterial({ map: glowT, color: 0xfff4ea, transparent: true, depthWrite: false, opacity: 0.0, fog: false }); const steam = [];
  for (let i = 0; i < 46; i++) { const s = new THREE.Sprite(steamM.clone()); s.userData = { a: (R() - 0.5) * 2.2, d: R(), s: 0.6 + R() * 0.9, h: R() }; B2.add(s); steam.push(s); }
  // you, Mittens on the floating table top with his chessboard, the waiter later
  const Pb = makePerson(THREE, heroOpts); Pb.group.rotation.order = 'YXZ'; B2.add(Pb.group); const ringB = mkRing(0xffd23f); B2.add(ringB);
  const mitB = makeCat(THREE, 0xf0a040); mitB.rotation.order = 'YXZ'; B2.add(mitB);
  const raftB = mkTop(); B2.add(raftB); const boardB = board.clone(); raftB.add(boardB); boardB.position.set(-0.12, 0.045, 0.05);
  const waiB = makePerson(THREE, { shirt: 0xffffff, pants: 0x1a1a20, hair: 0x1a1410, skin: 0xd8a47e, shoe: 0x111111, seed: 29, hairStyle: 'side' }); waiB.group.rotation.order = 'YXZ'; B2.add(waiB.group); const ringWB = mkRing(0x7ad04a); B2.add(ringWB);
  const trayB = tray.clone(); B2.add(trayB);
  A.add(board);

  await document.fonts.ready;

  // ---------------- helpers ----------------
  const moodAt = (t) => t < 2.7 ? 'neutral' : t < 6.0 ? 'unimpressed' : t < 9.2 ? 'sleepy' : t < 13.6 ? 'unimpressed' : t < 17.4 ? 'shock' : t < 22.0 ? 'annoyed' : t < 26.4 ? 'unimpressed' : t < 29.6 ? 'scared' : t < 34.3 ? 'annoyed'
    : t < 38.8 ? 'smug' : t < 42.4 ? 'unimpressed' : t < 46.0 ? 'shock' : t < 50.2 ? 'smug' : t < 54.0 ? 'scared' : t < 57.0 ? 'shock' : t < 60.8 ? 'annoyed' : 'unimpressed';
  const heroFace = (t) => { if (t < 2.7) return { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0.4, -0.3] }; if (t < 6.0) return { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.6, 0.2] }; if (t < 9.2) return { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0.3, -0.4] };
    if (t < 12.0) return { brows: 'up', eyes: 1.15, mouth: 'o', look: [0, 0] }; const st = Math.floor((t - 12) / 4.2) % 4; return [{ brows: 'up', eyes: 1.35, mouth: 'open', open: 1.2, look: [0, -0.3] }, { brows: 'worried', eyes: 1.3, mouth: 'o', look: [0.5, 0.2] }, { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.0, look: [-0.4, 0.4] }, { brows: 'worried', eyes: 1.2, mouth: 'flat', look: [0.3, 0.5] }][st]; };
  function floatPose(Q, t, k = 1) { const sw = Math.sin(t * 2.2 + Q.seed); Q.armL.rotation.set(-0.2 + 0.1 * sw, 0, -1.25 * k); Q.armR.rotation.set(-0.2 - 0.1 * sw, 0, 1.25 * k); Q.legL.rotation.set(0.35 * Math.sin(t * 3.1 + Q.seed), 0, -0.08); Q.legR.rotation.set(-0.35 * Math.sin(t * 3.1 + Q.seed), 0, 0.08); }
  function sitPose(Q) { Q.legL.rotation.set(-1.5, 0, -0.04); Q.legR.rotation.set(-1.5, 0, 0.04); Q.armL.rotation.set(-0.9, 0, -0.1); Q.armR.rotation.set(-0.9, 0, 0.1); }
  const camKey = (K, t) => { let i = 0; while (i + 1 < K.length && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; const u = b === a ? 0 : smooth(0, 1, (t - a[0]) / (b[0] - a[0])); return a.map((x, j) => lerp(x, b[j], u)); };
  // town camera keys: [t, offset x, y, z from you, look offset x, y, z]
  const CKA = [[0, 1.3, 0.95, -4.4, 0.05, -0.55, 0.6], [4.0, 1.2, 0.9, -4.2, 0.05, -0.55, 0.6], [11.4, 1.4, 0.8, -4.8, 0.1, -0.7, 0.4], [14.4, 1.5, 0.9, -4.8, 0.3, -0.6, 0.2],
    [17.0, 0.5, 0.9, -5.6, 0.55, -0.15, 1.5], [21.4, 0.5, 1.0, -5.8, 0.6, -0.15, 1.5], [22.6, 1.4, 1.0, -5.0, -0.9, -0.45, 0.4], [25.8, 1.4, 1.05, -5.0, -0.9, -0.4, 0.4],
    [26.6, 0.7, 2.0, -6.0, 0, 1.4, 6], [28.6, 0.7, 2.0, -6.0, 0, 1.4, 6], [29.6, 2.6, 2.4, -6.0, -2.4, 1.6, 7], [34, 2.6, 2.4, -6.0, -2.4, 1.6, 7]];
  // world-sea camera: [t, yaw, cam up, cam back, look up]
  const CKB = [[S1, 0.05, 1.1, 4.6, 1.5], [37.4, 0.05, 1.1, 4.6, 1.5], [38.5, 0.85, 1.0, 4.6, 1.5], [41.0, 0.85, 1.0, 4.6, 1.5], [42.0, -0.85, 1.0, 4.6, 1.6], [44.6, -0.85, 1.0, 4.6, 1.6], [45.6, 0.0, 1.1, 4.8, 1.3], [49.6, 0.0, 1.1, 4.8, 1.3],
    [51.0, 0.2, 1.0, 4.6, 1.2], [52.6, 0.42, 1.0, 4.6, 1.9], [55.9, 0.42, 1.0, 4.6, 1.9], [57.0, 0.0, 1.0, 4.7, 1.6], [66.5, 0.08, 1.05, 4.9, 1.5]];
  const zoomAt = (t) => smooth(62.85, 63.0, t) * (1 - smooth(63.55, 63.75, t)); // the one boom zoom (Mittens' deadpan face)

  function update(tt) {
    const mood = moodAt(tt); const L = seaL(tt);
    const out = { tt, mood, L, env: 0.4, exposure: 0.92, sat: 1.22, contrast: 1.05, voff: 1.8, bloom: 0.22, bloomThreshold: 0.9 };
    if (tt < S1) {
      // ---------------- SCENE A: the town ----------------
      water.position.y = L; nrmT.offset.set(tt * 0.004, tt * 0.002);
      const fl = (y0) => Math.max(y0, L); // floating object height
      const bob = (k) => 0.04 * Math.sin(tt * 2.1 + k);
      // YOU: seated at the table, then afloat in the swim ring (from 17.4 s)
      const G = P.group; const fk = smooth(17.4, 18.1, tt); const seatY = TER - 0.35; const flY = L - 1.22 + bob(0);
      const hx = lerp(0, 0.1, fk), hz = lerp(3.55, 3.2, fk); G.position.set(hx, lerp(seatY, Math.max(seatY, flY), fk), hz); G.rotation.set(0, Math.PI + 0.12, 0);
      if (fk < 0.5) { sitPose(P); if (tt > 6 && tt < 9.2) { P.armR.rotation.set(-1.3, 0, 0.25); } if (tt > 12.0 && tt < 17.4) { P.armL.rotation.set(-2.4, 0, -0.5); P.armR.rotation.set(-2.4, 0, 0.5); } } else floatPose(P, tt);
      setFace(P, heroFace(tt)); P.headPivot.rotation.set(0, 0, 0); if (tt > 17.0 && tt < 21.4) P.headPivot.rotation.y = -0.6; if (tt > 22.4 && tt < 26) P.headPivot.rotation.y = 0.5; if (tt > 26.4 && tt < 33.6) P.headPivot.rotation.set(-0.15, tt > 29.6 ? 0.7 : 0.1, 0); life(P, tt, 0.6);
      ringHero.visible = tt > 16.6; { const u = clamp((tt - 16.6) / 0.8); if (u < 1) { const a = new THREE.Vector3(-5.0, TER + 1.4, 1.4), b = new THREE.Vector3(hx, Math.max(TER + 1.0, L), hz); ringHero.position.copy(a).lerp(b, u); ringHero.position.y += Math.sin(Math.PI * u) * 1.6; ringHero.rotation.set(u * 6, 0, 0); } else { ringHero.position.set(hx, L + bob(0) + 0.0, hz); ringHero.rotation.set(0.05 * Math.sin(tt * 1.3), 0, 0.05 * Math.cos(tt * 1.1)); } }
      // tables: tops float off when the water reaches them (0.75 m above the terrace); ours carries Mittens and the chessboard
      tables.forEach(([x, z], i) => { const tp = tops[i]; const y0 = TER + 0.75; const up = L > y0 - 0.03; let px = x, pz = z;
        if (i === 0) { const u = smooth(17.6, 19.0, tt); px = lerp(x, hx + 0.95, u); pz = lerp(z, hz - 0.45, u); } else if (up) { const dt = Math.max(0, tt - 16.5); px = x + Math.sin(i * 2.1) * dt * 0.08; pz = z - dt * 0.05 * (1 + i * 0.3); }
        tp.position.set(px, up ? L + 0.02 + bob(i) * 0.5 : y0, pz); tp.rotation.set(up ? 0.04 * Math.sin(tt * 1.6 + i) : 0, up ? (tt - 16) * 0.05 * (i ? 1 : 0.2) : 0, up ? 0.04 * Math.cos(tt * 1.4 + i) : 0); });
      board.position.copy(tops[0].position).add(v.set(0.16, 0.045, -0.05)); board.rotation.copy(tops[0].rotation);
      candle.position.copy(tops[0].position).add(v.set(-0.36, 0.03, -0.18)); candle.visible = L < TER + 0.9 || tt < 16;
      // chairs float when the water passes their seats
      chairs.forEach((ch, i) => { const u = ch.userData; const dt = Math.max(0, tt - 13.9 - u.d * 0.6); const up = L > TER + 0.32 && i !== 0 && i !== 1; let x = u.x, z = u.z;
        if (up) { x += (x >= 0 ? 1 : -1) * dt * (0.25 + u.d * 0.2); z += dt * (0.1 + u.d * 0.1); }
        if (i === 1) { const dr = smooth(17.5, 22.5, tt); ch.position.set(lerp(-3.2, -1.7, dr), Math.max(TER, L - 0.4 + bob(1)), lerp(3.55, 3.9, dr)); ch.rotation.set(0.05 * Math.sin(tt * 1.3), u.ry + (L > TER + 0.4 ? (tt - 15) * 0.06 : 0), 0); } else { ch.position.set(x, up ? L - 0.4 + bob(i) : TER, z); ch.rotation.set(up ? 0.2 * Math.sin(tt * 1.1 + i) : 0, u.ry + (up ? dt * 0.3 : 0), up ? 0.15 * Math.cos(tt + i) : 0); } });
      chairs[0].visible = fk < 0.99;
      // THE UNBOTHERED PERSON: sits on his (floating) chair and keeps eating
      { const ch = chairs[1]; const U = unb.group; U.position.set(ch.position.x, ch.position.y + 0.45 - 0.82 + 0.03, ch.position.z); U.rotation.set(0, ch.rotation.y, 0); sitPose(unb);
        const ph = (tt * 0.9) % 1; unb.armR.rotation.set(-1.2 - 0.6 * Math.max(0, Math.sin(ph * 6.283)), 0, 0.15); unb.armL.rotation.set(-1.1, 0, -0.15);
        setFace(unb, { brows: 'neutral', eyes: 0.85, mouth: ph < 0.5 ? 'o' : 'flat', look: [0, -0.6] }); unb.headPivot.rotation.set(0.25, 0, 0); life(unb, tt, 0.4); U.updateMatrixWorld(true);
        unb.armL.userData.end ? unb.armL.userData.end.getWorldPosition(tv) : tv.copy(U.position).add(v.set(0, 1.1, 0.3)); const onTable = L < TER + 0.72; if (onTable) plateG.position.set(-3.2, TER + 0.78, 3.0); else plateG.position.copy(tv).add(v.set(0, 0.04, 0));
        unb.armR.userData.end ? unb.armR.userData.end.getWorldPosition(tv) : tv.copy(U.position).add(v.set(0.2, 1.2, 0.3)); fork.position.copy(tv); fork.rotation.set(0.6, 0, 0.3); }
      // THE SALESMAN: on the quay with his stack of rings, then afloat in one, still selling
      { const S = sal.group; const sfk = smooth(15.8, 16.6, tt) * (L > TER + 0.6 ? 1 : 0); const sy = L > TER + 0.9 ? L - 1.22 + bob(2) : TER; const dt = Math.max(0, tt - 17); S.position.set(-5.4 - dt * 0.05, sy, 1.3 + dt * 0.05); S.rotation.set(0, Math.PI + 0.5, 0);
        if (L > TER + 0.9) floatPose(sal, tt); else { sal.legL.rotation.set(0, 0, 0); sal.legR.rotation.set(0, 0, 0); sal.armL.rotation.set(-0.3, 0, -0.2); sal.armR.rotation.set(-0.3, 0, 0.2); }
        if (tt > 15.6 && tt < 16.8) sal.armR.rotation.set(-2.4 + (tt - 15.6) * 1.0, 0, 0.3); if (tt > 19 && tt < 33) sal.armR.rotation.set(-2.6, 0, 0.4 + 0.3 * Math.sin(tt * 6));
        setFace(sal, { brows: 'up', eyes: 1.1, mouth: 'open', open: 0.9 + 0.3 * Math.sin(tt * 8), look: [0.3, 0] }); life(sal, tt, 0.5);
        ringSal.visible = L > TER + 0.9; ringSal.position.set(S.position.x, L + bob(2), S.position.z); stack.forEach((r, i) => { const up = L > TER + 0.3 + i * 0.25; const dt2 = Math.max(0, tt - 14.5 - i * 0.4); r.position.set(-6.1 - (up ? (0.4 + i * 0.3) * dt2 : 0), up ? L + bob(3 + i) : TER + 0.13 + i * 0.26, 1.6 + (up ? dt2 * 0.15 * i : 0)); r.rotation.set(up ? 0.1 * Math.sin(tt + i) : 0, 0, 0); }); }
      // the waiter in the doorway, then afloat with his tray
      { const Wg = wai.group; const wy = L > TER + 0.9 ? L - 1.22 + bob(4) : TER; const dt = Math.max(0, tt - 16); Wg.visible = tt > 3.5; Wg.position.set(lerp(0.0, 1.9, smooth(3.5, 4.3, tt)) + dt * 0.03, wy, lerp(7.9, 6.6, smooth(3.5, 4.3, tt)) - 1.6 * smooth(15, 19, tt)); Wg.rotation.set(0, Math.PI - 0.25, 0); tray.visible = ringWai.visible = tt > 3.5;
        if (L > TER + 0.9) floatPose(wai, tt, 0.9); else { wai.legL.rotation.set(0, 0, 0); wai.legR.rotation.set(0, 0, 0); wai.armL.rotation.set(-0.2, 0, -0.1); wai.armR.rotation.set(-1.3, 0, 0.2); } if (tt > 4.0 && tt < 6.0) wai.armL.rotation.set(-2.2, 0, -0.4);
        wai.armR.rotation.set(-2.5, 0, 0.3); setFace(wai, tt < 6 ? { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0.2, 0] } : { brows: 'worried', eyes: 1.25, mouth: 'o', look: [0, 0.3] }); life(wai, tt, 0.4); Wg.updateMatrixWorld(true);
        wai.armR.userData.end ? wai.armR.userData.end.getWorldPosition(tv) : tv.copy(Wg.position).add(v.set(0.3, 2.0, 0)); tray.position.copy(tv).add(v.set(0, 0.08, 0)); ringWai.visible = L > TER + 0.9 && tt > 3.5; ringWai.position.set(Wg.position.x, L + bob(4), Wg.position.z); }
      // MITTENS on our table (then on the floating table top), next to his chessboard
      { const tp = tops[0]; mit.position.copy(tp.position).add(v.set(-0.3, 0.03, 0.1)); mit.rotation.set(tp.rotation.x, Math.PI - 0.35 + (tt > 17 && tt < 21.4 ? -0.6 : 0) + 0.15 * Math.sin(tt * 0.5), tp.rotation.z); mit.scale.setScalar(1.0); setCatFace(mit, mood, 0.3); catLife(mit, tt, 1);
        MC.headPivot.rotation.set(tt > 26.4 && tt < 33.6 ? -0.35 : 0.05, 0.3 * Math.sin(tt * 0.7), 0); if (tt > 34 || (tt > 6.4 && tt < 7.2)) MC.legs[1].rotation.x = -0.8; }
      if (tt > 6.6) { const pc = board.children[2]; pc.position.set(lerp(1.5, 0.5, smooth(6.6, 7.0, tt)) * 0.05 - 0.125, 0.012, lerp(-2.5, -1.5, smooth(6.6, 7.0, tt)) * 0.05); }
      // the car floats off at 60 cm (1.5 m) and drifts out to sea
      { const up = Math.max(0, L - (TER + 0.6)); const dt = Math.max(0, tt - 17.9); car.position.set(3.3 - dt * 0.9 * (1 + dt * 0.15), TER + Math.min(up, 0.5 + bob(5)) + (up > 0.5 ? up - 0.5 : 0) * 1.0 - (up > 0 ? 0.55 : 0) * clamp(up / 0.4) + (up > 0 ? 0.55 * clamp(up / 0.4) : 0), 6.0 + dt * 0.6 * (1 + dt * 0.3)); if (up > 0) car.position.y = L - 0.7 + bob(5);
        car.rotation.set(up > 0 ? 0.08 * Math.sin(tt * 1.7) : 0, Math.PI / 2 + (up > 0 ? dt * 0.3 : 0), up > 0 ? 0.1 * Math.sin(tt * 1.3) : 0); }
      // boats rise with the sea
      boats.forEach((bt, i) => { bt.position.set(bt.userData.x, L + 0.15 + bob(6 + i) * 2, bt.userData.z); bt.rotation.x = 0.04 * Math.sin(tt * 1.2 + i); });
      // pigeons: sit on the belfry, leave when the water reaches them
      for (const p of pigs) { const u = p.userData; const a = Math.max(0, tt - 30.6 - u.d * 0.4); const ang = u.a; const r0 = 3.1;
        p.position.set(churchTop.x + Math.cos(ang) * (r0 + a * 5), CH.y + 25.2 + a * 4 + Math.sin(a * 3 + ang) * 0.4, churchTop.z + Math.sin(ang) * (r0 + a * 5)); p.rotation.set(0, -ang + Math.PI / 2, 0); p.scale.setScalar(1.6);
        const f2 = a > 0 ? Math.sin(tt * 22 + ang) * 0.9 : 0; u.ws[0].rotation.z = f2; u.ws[1].rotation.z = -f2; }
      // ripples around you once you float
      ripples.forEach((r, i) => { const ph = ((tt * 0.6 + i / 3) % 1); r.visible = fk > 0.5; r.position.set(hx, L + 0.01, hz); r.scale.setScalar(0.6 + ph * 2.2); r.material.opacity = 0.45 * (1 - ph); });
      // camera: follows you (and the water) up; turns to the car, the Unbothered man, the roof, the church
      const ck = camKey(CKA, tt); const HA = new THREE.Vector3(hx, G.position.y + 1.05, hz);
      const cA = HA.clone().add(v.set(ck[1], ck[2], ck[3])); let lA = HA.clone().add(tv.set(ck[4], ck[5], ck[6]));
      if (tt > 28.8) { const w = smooth(28.8, 29.7, tt); const d1 = HA.clone().sub(cA).normalize(), d2 = churchTop.clone().add(v.set(0, -2, 0)).sub(cA).normalize(); const ld = d1.multiplyScalar(0.5).add(d2.multiplyScalar(0.5)).normalize(); lA.lerp(cA.clone().add(ld.multiplyScalar(6)), w); }
      cA.y = Math.max(cA.y, L + 0.6);
      cam.position.copy(cA); cam.lookAt(lA); cam.fov = 46; cam.updateProjectionMatrix();
      sun.position.copy(SUND).multiplyScalar(80).add(v.set(0, L, 0)); sun.target.position.set(0, L, 0); faceL.position.copy(cam.position).lerp(HA, 0.55); faceL.position.y = HA.y + 0.9;
      sunGlint.position.set(SUND.x * 2400, L + 0.5, SUND.z * 2400);
      out.scene = A; out.camera = cam; out.dof = 0.05; out.focusY = 0.55; out.focusH = 0.3; out.focus = P.group;
      out.shake = 0.05 * pulse(tt, 12.0, 0.6) + 0.04 * pulse(tt, 27.0, 0.5); out.flash = 0.45 * smooth(S1 - 0.25, S1, tt);
      // Mittens cam: the car floats away
      const showMC = smooth(19.0, 19.3, tt) * (1 - smooth(20.9, 21.2, tt)); if (showMC > 0.01) { mcam.update(tt, 'shock'); out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.79, y: 0.8, r: 0.15, show: showMC, ring: '#ffd23f' }; }
    } else {
      // ---------------- SCENE B: the world's sea, then space ----------------
      const ck = camKey(CKB, tt); const yaw = ck[1]; const sp = smooth(1e4, 1e5, L); // 0 = blue sky, 1 = space
      // sky + water colour
      skyB.material.uniforms.zen.value.set(0x5a8fdc).lerp(col.set(0x02040c), sp); skyB.material.uniforms.hor.value.set(0xffc78e).lerp(col.set(0x0a1430), sp);
      B2.fog.near = 4000 + sp * 1e12; B2.fog.far = 150000 + sp * 1e13; B2.fog.color.set(0xf2c9a0).lerp(col.set(0x0a1430), sp);
      waterMatB.color.set(0x2f8fb2).lerp(col.set(0x123a6a), sp); waterMatB.normalMap.offset.set(tt * 0.004, tt * 0.002); starPts.material.opacity = sp; starPts.position.copy(camB.position);
      hemiB.intensity = lerp(1.0, 0.55, sp); hemiB.color.set(0xffe8cc).lerp(col.set(0xb0c0ff), sp);
      // landmarks: rendered at their height minus the sea level; shown around their own step
      const place = (obj, Lm, t0, t1) => { obj.visible = tt > t0 && tt < t1 && Lm.top - L > -60; const p = dirY(Lm.yaw, Lm.D, -L); obj.position.set(p.x, p.y, p.z); };
      place(lib, LIB, S1 - 1, 37.6); place(eif, EIF, 36.6, 42.2); place(bur, BUR, 40.8, 45.8); place(eve, EVE, 44.4, 50.5);
      // Moon and Sun: centre height = (height of their lowest point) + radius - L
      { const p = dirY(MOON.yaw, MOON.D, MOON.bottom + MOON.r - L); moon.position.copy(p); moon.visible = tt > 51 && MOON.bottom + 2 * MOON.r - L > -MOON.r; moon.rotation.y = 0.3; }
      { const p = dirY(SUN.yaw, SUN.D, SUN.bottom + SUN.r - L); sunBall.position.copy(p); sunBall.visible = tt > 55.5; sunDisc.visible = sp < 0.99 && tt < 55.5; sunDisc.position.copy(dirY(-0.6, 30000, 1100)); sunDisc.visible = sunDisc.visible && sp < 0.5; sunDisc.scale.setScalar(2600); sunDisc.material.opacity = 1 - sp;
        glintB.position.copy(dirY(-0.6, 6000, 2)); glintB.scale.set(5000, 300, 1); glintB.material.opacity = 0.55 * (1 - sp) + (tt > 57.4 ? 0.5 : 0); if (tt > 57.4) { glintB.position.copy(dirY(0, SUN.D * 0.6, 2)); glintB.scale.set(SUN.D * 1.2, SUN.D * 0.06, 1); } }
      // steam where the Sun meets the sea (from 57.5 s), growing
      { const k = smooth(57.4, 59.0, tt); const sc0 = new THREE.Vector3(Math.sin(SUN.yaw) * SUN.D, 0, Math.cos(SUN.yaw) * SUN.D);
        steam.forEach((s, i) => { const u = s.userData; const age = Math.max(0, tt - 57.4 - u.d * 1.5); const rise = age * (0.25 + u.h * 0.3) * SUN.r; s.visible = k > 0.01 && age > 0; s.position.set(sc0.x + u.a * SUN.r * 1.6 * (1 + age * 0.25), rise * 0.8 + u.h * SUN.r * 0.3, sc0.z - u.d * SUN.r * 1.5); const sz = SUN.r * u.s * (0.5 + age * 0.3); s.scale.setScalar(sz); s.material.opacity = 0.22 * k * clamp(1.2 - age * 0.12); s.material.color.set(i % 3 ? 0xfff4ea : 0xffd0a0); }); }
      // YOU in the ring, Mittens on the table top with his chessboard
      const bobv = 0.05 * Math.sin(tt * 2.1); const G = Pb.group; G.position.set(0, -1.22 + bobv, 0); G.rotation.set(0, yaw + Math.PI + 0.15, 0); floatPose(Pb, tt);
      if (tt > 46.4 && tt < 48.8) { Pb.armR.rotation.set(-2.5, 0, 0.4); } if (tt > 57.8 && tt < 60.5) { Pb.armL.rotation.set(-1.6, 0, -1.2); Pb.armR.rotation.set(-1.6, 0, 1.2); }
      setFace(Pb, heroFace(tt)); Pb.headPivot.rotation.set(-0.1, 0.5 * Math.sin(tt * 0.4), 0); life(Pb, tt, 0.6);
      ringB.position.set(0, bobv, 0); ringB.rotation.set(0.05 * Math.sin(tt * 1.3), 0, 0.05 * Math.cos(tt * 1.1));
      const side = dirY(yaw + Math.PI / 2, 1); const fwd = dirY(yaw, 1);
      raftB.position.copy(side).multiplyScalar(-0.85).addScaledVector(fwd, -0.2); raftB.position.y = 0.02 + 0.03 * Math.sin(tt * 1.8 + 1); raftB.rotation.set(0.04 * Math.sin(tt * 1.6), yaw, 0.04 * Math.cos(tt * 1.4));
      mitB.position.copy(raftB.position).add(side.clone().multiplyScalar(-0.2)).add(v.set(0, 0.03, 0)); mitB.rotation.set(raftB.rotation.x, yaw + Math.PI + 0.3 + 0.15 * Math.sin(tt * 0.5), raftB.rotation.z); setCatFace(mitB, zoomAt(tt) > 0 ? 'unimpressed' : mood, 0.3); catLife(mitB, tt, 1.2);
      MCB.headPivot.rotation.set(tt > 51 && tt < 60 ? -0.45 : 0.05, 0.3 * Math.sin(tt * 0.7), 0); if ((tt > 47.2 && tt < 47.8) || (tt > 36.0 && tt < 36.5)) MCB.legs[1].rotation.x = -0.9; else MCB.legs[1].rotation.x = 0;
      if (tt > 47.4) { const pc = boardB.children[4]; pc.position.set(-0.025, 0.012, lerp(0.175, -0.025, smooth(47.3, 47.7, tt))); }
      // the waiter drifts by at the end: "TEN MORE MINUTES!"
      { const u = smooth(59.8, 61.2, tt); waiB.group.visible = ringWB.visible = trayB.visible = tt > 59.5; const wp = side.clone().multiplyScalar(lerp(3.2, 1.25, u)).addScaledVector(fwd, 1.6); waiB.group.position.set(wp.x, -1.22 + 0.05 * Math.sin(tt * 2 + 2), wp.z); waiB.group.rotation.set(0, yaw + Math.PI - 0.4, 0); floatPose(waiB, tt, 0.9); waiB.armR.rotation.set(-2.5, 0, 0.3);
        setFace(waiB, { brows: 'up', eyes: 1.05, mouth: 'smile', look: [-0.3, 0] }); life(waiB, tt, 0.4); ringWB.position.set(wp.x, 0.05 * Math.sin(tt * 2 + 2), wp.z); waiB.group.updateMatrixWorld(true); waiB.armR.userData.end ? waiB.armR.userData.end.getWorldPosition(tv) : tv.copy(waiB.group.position).add(v.set(0.3, 2.0, 0)); trayB.position.copy(tv).add(v.set(0, 0.08, 0)); }
      ripB.forEach((r, i) => { const ph = ((tt * 0.6 + i / 3) % 1); r.position.set(0, 0.01, 0); r.scale.setScalar(0.6 + ph * 2.2); r.material.opacity = 0.45 * (1 - ph); });
      // camera: in front of you, looking past you at what is going under
      const back = ck[3], up = ck[2]; const cB = dirY(yaw, -back, up).add(side.clone().multiplyScalar(-0.35)); const lB = dirY(yaw, 6, -0.2 + ck[4] * 0.9);
      camB.position.copy(cB); camB.lookAt(lB); camB.fov = 46;
      const z = zoomAt(tt); if (z > 0) { MCB.head.getWorldPosition(tv); const lz = lB.clone().lerp(tv, z); camB.lookAt(lz); camB.fov = lerp(46, 9, z); }
      camB.updateProjectionMatrix();
      sunB.position.copy(dirY(yaw, -40, 26)).add(side.clone().multiplyScalar(20)); sunB.target.position.set(0, 0, 0); sunB.color.set(0xffcc90).lerp(col.set(0xfff0dc), sp); faceB.position.copy(camB.position).multiplyScalar(0.55); faceB.position.y = 0.9;
      out.scene = B2; out.camera = camB; out.dof = 0; out.focus = z > 0.5 ? mitB : G; out.space = sp > 0.5; out.vignette = 0.3 + 0.15 * sp; out.bloom = 0.25 + 0.15 * sp; out.bloomThreshold = 0.88;
      out.flash = 0.45 * (1 - smooth(S1, S1 + 0.35, tt)) + 0.25 * pulse(tt, 57.6, 0.4); out.shake = 0.05 * pulse(tt, 47.0, 0.5) + 0.05 * pulse(tt, 54.9, 0.5) + 0.08 * pulse(tt, 57.7, 0.8) + 0.06 * pulse(tt, 62.85, 0.3);
      const showMC = Math.max(smooth(40.0, 40.3, tt) * (1 - smooth(41.6, 41.9, tt)), smooth(55.0, 55.3, tt) * (1 - smooth(56.6, 56.9, tt)));
      if (showMC > 0.01) { mcam.update(tt, tt < 50 ? 'unimpressed' : 'smug'); out.inset = { scene: mcam.scene, camera: mcam.camera, x: 0.79, y: 0.8, r: 0.15, show: showMC, ring: '#ffd23f' }; }
    }
    return out;
  }
  const MCB = mitB.userData.cat;

  // ---------------- on-screen text: title, one caption line, one big number ----------------
  const VO = [['n1', 2.7], ['n2', 6.0], ['n3', 9.2], ['n4', 13.6], ['n5', 17.4], ['n6', 22.0], ['n7', 26.4], ['n8', 29.6], ['n9', 34.3], ['n10', 38.8], ['n11', 42.4], ['n12', 46.0], ['n13', 50.2], ['n14', 54.0], ['n15', 57.0], ['n16', 60.8], ['n17', 63.8]];
  const TXT = { n1: 'A table by the sea. Your food is ten minutes away.', n2: 'Right now, the sea rises 4.5 millimetres a year.', n3: 'Today it rises one metre a second. Seven billion times faster.', n4: 'One second. The terrace floods. The chairs float away.',
    n5: 'Two seconds. Sixty centimetres can float a car. Yours just left.', n6: 'Five seconds. Everyone floats. The man next to you keeps eating.', n7: 'Ten seconds. The restaurant roof goes under.', n8: 'Forty-five seconds. The church tower goes under. The pigeons leave.',
    n9: "Ninety-five seconds. Even the Statue of Liberty's torch goes under.", n10: 'Six minutes. The top of the Eiffel Tower goes under.', n11: 'Fourteen minutes. The tallest building on Earth. Gone.', n12: 'Two and a half hours. Everest goes under. No land is left.',
    n13: "But it doesn't stop. A day later, the sea reaches space.", n14: 'Twelve years. The sea swallows the Moon.', n15: 'Four thousand seven hundred years. It reaches the Sun.', n16: 'And your food? Still ten minutes away.', n17: 'How long would you wait for your food?' };
  let DUR = {}; try { DUR = await (await fetch('audio/searise_dur.json')).json(); } catch (_) {}
  const CAP = VO.map(([id, t], i) => [t, i + 1 < VO.length ? Math.min(t + (DUR[id] ?? 2.2) + 0.6, VO[i + 1][1] - 0.05) : 1e9, TXT[id]]);
  function wrapText(ctx, text, maxW) { const ws = text.split(' '); const ls = []; let cur = ''; for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { ls.push(cur); cur = w; } else cur = n; } ls.push(cur); return ls; }
  function topText(ctx, W, t, a, b, txt, size = 56, y = 255) { if (t < a || t > b) return; const al = clamp(Math.min((t - a) / 0.15, (b - t) / 0.15));
    ctx.save(); ctx.globalAlpha = al; ctx.font = `italic 700 ${size}px ${FS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 16; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.fillStyle = '#fff';
    wrapText(ctx, txt, W * 0.86).forEach((l, i) => { ctx.strokeText(l, W / 2, y + i * size * 1.22); ctx.fillText(l, W / 2, y + i * size * 1.22); }); ctx.restore(); }
  function proj(p3, camO) { tv.copy(p3); camO.updateMatrixWorld(); tv.project(camO); if (tv.z > 1) return null; return [(tv.x * 0.5 + 0.5) * 1080, (1 - (tv.y * 0.5 + 0.5)) * 1920]; }
  const comma = (x) => Math.round(x).toLocaleString('en-US');
  function fmtL(m) { if (m < 10) return '+' + (Math.floor(m * 10) / 10).toFixed(1) + ' M'; if (m < 1e5) return '+' + comma(Math.floor(m)) + ' M'; const km = m / 1000; if (km < 1e6) return '+' + comma(Math.floor(km)) + ' KM';
    if (km < 1e9) return '+' + (km / 1e6).toFixed(km < 1e7 ? 1 : 0) + ' MILLION KM'; return '+' + (km / 1e9).toFixed(2) + ' BILLION KM'; }
  function fmtT(s) { if (s < 10) return 'AFTER ' + (Math.floor(s * 10) / 10).toFixed(1) + ' SECONDS'; s = Math.floor(s); if (s < 120) return 'AFTER ' + s + (s === 1 ? ' SECOND' : ' SECONDS'); if (s < 3600) return 'AFTER ' + Math.floor(s / 60) + ' MIN ' + (s % 60) + ' S'; if (s < 172800) return 'AFTER ' + Math.floor(s / 3600) + ' H ' + Math.floor(s % 3600 / 60) + ' MIN';
    const d = s / 86400; if (d < 365.25) return 'AFTER ' + Math.floor(d) + ' DAYS'; const y = d / 365.25; return 'AFTER ' + (y < 10 ? y.toFixed(1) : comma(Math.floor(y))) + ' YEARS'; }
  let lastS = '', tN = -9;
  function counter(ctx, tt, st) { if (tt < 11.6) return; const L = st.L ?? 0; const num = fmtL(L); const key = num.split(' ')[0]; if (tt < tN) tN = -9; if (key !== lastS) { if (tt - tN > 0.3) tN = tt; lastS = key; } const bump = Math.max(0, 1 - (tt - tN) / 0.3) * 0.5;
    const a = smooth(11.6, 12.0, tt); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    const lab = 'SEA LEVEL · ' + fmtT(L); ctx.font = `800 36px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#7fd8ff'; ctx.strokeText(lab, 540, 405); ctx.fillText(lab, 540, 405);
    ctx.translate(540, 500); ctx.scale(1 + bump * 0.1, 1 + bump * 0.1); let fs = 104; ctx.font = `900 ${fs}px ${FONT}`; while (ctx.measureText(num).width > 940 && fs > 50) { fs -= 4; ctx.font = `900 ${fs}px ${FONT}`; }
    ctx.lineWidth = 12; ctx.strokeText(num, 0, 0); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(120,210,255,0.6)'; ctx.shadowBlur = 10 + bump * 30; ctx.fillText(num, 0, 0); ctx.restore(); }
  function hud(ctx, tt0, st) { const W = 1080; const tt = st.tt;
    drawTitleTimed(ctx, W, 1920, [{ text: 'WHAT IF THE SEA ROSE', size: 84 }, { text: 'ONE METRE EVERY SECOND?', size: 76, accent: true }], tt, '#ffd23f', { start: 0, wps: 1000, outAt: 2.45, y: 0.12 });
    const z = st.scene === B2 ? zoomAt(tt) : 0;
    if (z < 0.5) { for (const [a, b, txt] of CAP) if (txt !== TXT.n17) topText(ctx, W, tt, a, b, txt); counter(ctx, tt, st); }
    const camO = st.camera;
    if (st.scene === A && camO && z < 0.5) {
      if (tt > 3.9 && tt < 6.2) { wai.group.updateMatrixWorld(true); wai.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.45, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(700, p[1]), 'TEN MINUTES!', tt - 4.0, { dur: 2.1, size: 40 }); }
      if (tt > 15 && tt < 19) { sal.group.updateMatrixWorld(true); sal.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.45, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(700, p[1]), 'SWIM RINGS! €10!', tt - 15.6, { dur: 2.0, size: 40 }); }
      if (tt > 23 && tt < 26.4) { unb.group.updateMatrixWorld(true); unb.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.45, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(700, p[1]), 'MMM. GOOD PASTA.', tt - 23.6, { dur: 2.0, size: 40 }); }
    }
    if (st.scene === B2 && camO && z < 0.5) {
      if (tt > 47 && tt < 49.5) { MCB.head.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.3, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(700, p[1]), 'CHECK.', tt - 47.7, { dur: 1.6, size: 44 }); }
      if (tt > 60 && tt < 63) { waiB.headPivot.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.45, 0)), camO); if (p) drawBubble(ctx, p[0], Math.max(700, p[1]), 'TEN MORE MINUTES!', tt - 61.4, { dur: 1.5, size: 40 }); }
    }
    if (tt >= 63.8) topText(ctx, W, tt, 63.8, 1e9, 'How long would you wait for your food? 👇', 58, 255);
  }
  return { scene: A, camera: cam, update, hud, info: { TOTAL: TOT } };
}
