import { clamp, lerp, smooth, easeInOut, pulse, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, drawTeaser, drawBubble, softTex, makeSkyDome, stars, RoundedBoxGeometry } from './lib.js';

// Dec 17 episode: "What if your Christmas lights got 10x brighter every night?"  TYPE DUEL (you vs Gary next door, the street's light contest).
// Own counter: NIGHT n (big, top centre) + scoreboard YOU vs GARY in lux. Rule: E(n) = 10 x 10^(n-1) lux on your yard. Night 1 = Dec 17, night 8 = Christmas Eve.
// Place (new): your front yard on a snowy night street (your house + Gary's over-decorated house next door), your tree, across the street, the sky.
// ★★ opening: frame 0 = the END STATE (night 10): your house a white blaze, snow melted to grass, Gary's inflatable Santa melted flat, you with the trophy,
// Mittens in tiny sunglasses; ◀◀ REWIND to night 1 (lights off, then one modest string clicks on).
// Steps: N1 Gary wins -> N2 100 lux you beat him (Gary: 'OH, IT'S ON.' + more boxes) -> N3 1,000 lux robins sing at midnight -> N4 10,000 lux daylight,
// Gary's lights vanish in the glare -> the neighbour sunbathes in the snow ('IT'S GIVING JULY.' = trend nod) -> N5 100,000 lux the snowman melts
// -> N6 1 million: the street from above, astronaut cam -> N7 10 million: Gary's Santa melts -> MITTENS' STARE (sunglasses slide down)
// -> N8 Christmas Eve, 100 million, you win the trophy -> the town from high above, your street a star -> N9, N10 to the last frame.
// Cast (new mix): GARY (new, the neighbour who overdoes it, Santa hat), THE MIDNIGHT SUNBATHER (new), THE ASTRONAUT (new, ISS cam).
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l1: 3.1, l2: 5.92, l3: 8.34, l4: 11.53, l5: 15.18, l6: 17.48, l7: 21.48, l8: 24.65, ST: 27.56, l9: 28.96, l10: 31.39, l11: 33.67 };
const TOT = 37.0; export { TOT };
const HOLD = 1.5, RW = 3.05;
const NIGHTS = [[T.l1 + 0.12, 1], [T.l2 + 0.1, 2], [T.l3 + 0.1, 3], [T.l4 + 0.1, 4], [T.l6 + 0.1, 5], [T.l7 + 0.1, 6], [T.l8 + 0.1, 7], [T.l9 + 0.1, 8], [T.l11 + 0.25, 9], [35.65, 10]];
export { NIGHTS };
const nightN = (t) => { let n = 0; for (const [a, k] of NIGHTS) if (t >= a) n = k; return n; };
const levelAt = (t) => { let L = 0; for (const [a] of NIGHTS) L += smooth(a, a + 0.35, t); return L; };
const fmt = (x) => Math.round(x).toLocaleString('en-US');

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const matCache = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return matCache.get(k); };
  const EM = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  let S = null; const mesh = (g, m, x = 0, y = 0, z = 0, parent = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (parent || S).add(o); return o; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  await document.fonts.ready;

  // ---------------- scene + light: snowy night that turns into a blaze ----------------
  S = new THREE.Scene();
  const sky = makeSkyDome(THREE, 0x0c1a4a, 0x2c3f86, [0, -1, 0]); sky.scale.setScalar(2500); S.add(sky); const skyU = sky.material.uniforms;
  const starPts = stars(THREE, 2500, 2000, 17); S.add(starPts);
  S.fog = new THREE.Fog(0x22336a, 60, 700);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 6000);
  const hemi = new THREE.HemisphereLight(0x8aa0e8, 0x3a3a5a, 0.9); S.add(hemi);
  const moon = new THREE.DirectionalLight(0x9ab0ff, 0.7); moon.position.set(-30, 40, 30); S.add(moon);
  // the glare: a directional light from your house over the street (casts the shadows), plus a point light at the porch
  const glare = new THREE.DirectionalLight(0xfff4e0, 0); glare.castShadow = true; glare.shadow.mapSize.set(2048, 2048); glare.shadow.bias = -0.0005; glare.shadow.normalBias = 0.03; S.add(glare); S.add(glare.target);
  { const sc = glare.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 0.5; sc.far = 90; }
  const porchL = new THREE.PointLight(0xffe8c0, 0, 60, 1.2); porchL.position.set(0.5, 5.2, 1.0); S.add(porchL);
  const beacon = new THREE.PointLight(0xfff2dc, 0, 0, 2); beacon.position.set(1, 9, 5); S.add(beacon);
  const faceL = new THREE.PointLight(0xffe2c4, 1.2, 6, 1.4); S.add(faceL);
  const sTex = softTex(THREE, 128); const R0 = rng(17);

  // ---------------- ground: snow, road, sidewalks ----------------
  const snowM = new THREE.MeshStandardMaterial({ color: 0xdfe6f5, roughness: 0.85 });
  const ground = mesh(new THREE.PlaneGeometry(4000, 4000), snowM, 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; ground.name = 'ground';
  const roadT = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#3e4250'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4ecd0'; for (let x = 0; x < w; x += 64) c.fillRect(x, h / 2 - 3, 36, 6); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(40, 1);
  const road = mesh(new THREE.PlaneGeometry(320, 7), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.55, metalness: 0.1 }), 0, 0.02, 12.5); road.rotation.x = -Math.PI / 2; road.castShadow = false; road.name = 'road';
  for (const z of [8.0, 17.0]) { const swk = mesh(BX(320, 0.1, 2), M(0xb8bcc8, 0.9), 0, 0.05, z); swk.castShadow = false; }
  // your yard + Gary's yard: a snow layer that melts to grass (color lerp)
  const yardM = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.85 }); const yard = mesh(BX(12.6, 0.1, 7), yardM, 0.5, 0.05, 3.5); yard.castShadow = false; yard.name = 'ground';
  const gyardM = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.85 }); const gyard = mesh(BX(11.4, 0.1, 7), gyardM, 12.6, 0.05, 3.5); gyard.castShadow = false; gyard.name = 'ground';
  const grass = new THREE.Color(0x5aa648), snowC = new THREE.Color(0xe4ebf8);

  // ---------------- houses ----------------
  const BULB_C = [0xff3b3b, 0x3bff6a, 0xffd23b, 0x3bb0ff, 0xff7af0];
  const bulbG = SP(0.06, 8, 6);
  const mine = BULB_C.map(c => EM(c, 1.8)), gary = BULB_C.map(c => EM(c, 1.8)), opp = BULB_C.map(c => EM(c, 1.4));
  const groups = { mine: [], gary: [], opp: [] };
  function string(pts, matSet, key, step = 0.3, sag = 0.08) { // a string of bulbs along a polyline
    let ci = 0; for (let s = 0; s < pts.length - 1; s++) { const a = pts[s], b = pts[s + 1]; const L = a.distanceTo(b); const n = Math.max(1, Math.round(L / step));
      for (let i = 0; i < n; i++) { const u = i / n; const p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI * Math.max(1, Math.round(L / 1.6))) ** 2 * sag; const m = new THREE.Mesh(bulbG, matSet[ci++ % 5]); m.position.copy(p); S.add(m); groups[key].push(m); } } }
  const winGlow = new THREE.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffb050, emissiveIntensity: 0.9, roughness: 0.4 });
  function house(x, zf, w, wall, roofC, trim, side, deco) {
    const g = new THREE.Group(); g.position.set(x, 0, zf); if (side < 0) g.rotation.y = Math.PI; S.add(g); const D = 8, h = 6;
    const body = mesh(BX(w, h, D), M(new THREE.Color(wall).getHex(), 0.85), 0, h / 2, -D / 2, g); body.name = 'building';
    const rg = new THREE.CylinderGeometry(D * 0.6, D * 0.6, w + 0.6, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const rf = mesh(rg, M(roofC, 0.75), 0, h + D * 0.3, -D / 2, g); rf.scale.set(1, 0.5, 1.02); rf.name = 'building';
    const snowRoof = mesh(rg, M(0xf4f7ff, 0.9), 0, h + D * 0.3 + 0.12, -D / 2, g); snowRoof.scale.set(0.98, 0.5, 0.95); snowRoof.castShadow = false;
    mesh(BX(w + 0.3, 0.25, 0.3), M(0xfff6ea, 0.7), 0, h, 0.1, g);
    // door + windows
    mesh(BX(1.3, 2.4, 0.12), M(new THREE.Color(trim).getHex(), 0.5), 1.4, 1.2, 0.04, g); mesh(SP(0.06), M(0xd8b040, 0.3, 0.8), 1.9, 1.2, 0.14, g);
    mesh(BX(2.2, 0.2, 1.4), M(0xd8d0c4, 0.8), 1.4, 0.1, 0.7, g);
    const wins = []; for (const [wx, wy] of [[-2.6, 1.7], [-2.6 + (w > 9 ? 0 : 0), 4.4], [1.4, 4.4], [w / 2 - 1.2, 1.7]]) { if (Math.abs(wx - 1.4) < 0.9 && wy < 3) continue;
      mesh(BX(1.5, 1.6, 0.1), M(0xfffaf0, 0.6), wx, wy, 0.03, g).castShadow = false; const gl = mesh(new THREE.PlaneGeometry(1.25, 1.35), winGlow, wx, wy, 0.09, g); gl.castShadow = false; wins.push([wx, wy]);
      for (const sx of [-1, 1]) mesh(BX(0.5, 1.6, 0.06), M(new THREE.Color(trim).getHex(), 0.75), wx + sx * 1.05, wy, 0.06, g).castShadow = false; }
    g.updateMatrixWorld(true);
    const W2 = (lx, ly, lz) => g.localToWorld(V3(lx, ly, lz));
    if (deco) deco(W2, w, h, D, wins);
    return g;
  }
  // your house (x=0): ONE modest string along the eave + the door
  house(0, 0, 10, '#f3d9b0', 0x8a3a3a, '#2f7a5a', 1, (W2, w, h) => {
    string([W2(-w / 2, h - 0.15, 0.25), W2(w / 2, h - 0.15, 0.25)], mine, 'mine', 0.32);
    string([W2(0.6, 0.1, 0.2), W2(0.6, 2.55, 0.2), W2(2.2, 2.55, 0.2), W2(2.2, 0.1, 0.2)], mine, 'mine', 0.3, 0.02); });
  // Gary's house (x=12.6): everything covered
  house(12.6, 0, 10, '#c8dcea', 0x6a4a3a, '#c8203a', 1, (W2, w, h, D, wins) => {
    for (const yy of [h - 0.15, h - 0.5]) string([W2(-w / 2, yy, 0.25), W2(w / 2, yy, 0.25)], gary, 'gary', 0.22);
    string([W2(-w / 2 - 0.2, h + 0.05, 0.3), W2(0, h + D * 0.3 * 0.5 + 2.2, -D / 2), W2(w / 2 + 0.2, h + 0.05, 0.3)], gary, 'gary', 0.22, 0.02);
    string([W2(-w / 2, 0.15, 0.25), W2(-w / 2, h, 0.25)], gary, 'gary', 0.22, 0.0); string([W2(w / 2, 0.15, 0.25), W2(w / 2, h, 0.25)], gary, 'gary', 0.22, 0.0);
    for (const [wx, wy] of wins) string([W2(wx - 0.8, wy - 0.85, 0.15), W2(wx - 0.8, wy + 0.85, 0.15), W2(wx + 0.8, wy + 0.85, 0.15), W2(wx + 0.8, wy - 0.85, 0.15), W2(wx - 0.8, wy - 0.85, 0.15)], gary, 'gary', 0.2, 0.0);
    for (let k = 0; k < 6; k++) string([W2(-w / 2 + 0.3, 3.0 + k * 0.05, 0.25), W2(w / 2 - 0.3, 3.0 + k * 0.05, 0.25)], gary, 'gary', 1.2, 0.0); });
  // across the street (z=24, facing -z)
  house(-1.5, 24, 9.5, '#f2b8b0', 0x5a3a3a, '#3a5a9a', -1, (W2, w, h) => string([W2(-w / 2, h - 0.15, 0.25), W2(w / 2, h - 0.15, 0.25)], opp, 'opp', 0.35));
  house(10.5, 24, 9.5, '#fff0c8', 0x8a3a3a, '#7a4ab0', -1, (W2, w, h) => string([W2(-w / 2, h - 0.15, 0.25), W2(w / 2, h - 0.15, 0.25)], opp, 'opp', 0.35));
  house(-13.5, 24, 9.5, '#d8e8b8', 0x6a4a3a, '#a85a3a', -1, null); house(-12.4, 0, 10, '#e8c8e8', 0x5a3a3a, '#3a5a9a', 1, null); house(24.6, 0, 10, '#fff0c8', 0x8a3a3a, '#2f7a8a', 1, null); house(22.5, 24, 9.5, '#c8dcea', 0x6a4a3a, '#c8203a', -1, null);
  // fences: front picket fence along z=7 for both yards + one between yards (x=6.3)
  const fenceM = M(0xfaf6ee, 0.6);
  for (let x = -5.6; x <= 18.2; x += 0.42) { if (Math.abs(x - 1.4) < 0.7 || Math.abs(x - 14.0) < 0.7) continue; mesh(BX(0.1, 0.9, 0.06), fenceM, x, 0.45, 7.0).castShadow = false; }
  mesh(BX(24, 0.08, 0.05), fenceM, 6.3, 0.7, 7.03).castShadow = false;
  for (let z = 0.6; z <= 7; z += 0.42) mesh(BX(0.06, 0.9, 0.1), fenceM, 6.3, 0.45, z).castShadow = false;
  mesh(BX(0.05, 0.08, 6.6), fenceM, 6.3, 0.7, 3.6).castShadow = false;
  const postA = mesh(BX(0.24, 1.15, 0.24), fenceM, 6.3, 0.575, 5.5); const postB = mesh(BX(0.24, 1.15, 0.24), fenceM, -5.6, 0.575, 7.0);
  // streetlamps
  for (const [x, z] of [[-8.5, 8.6], [19, 8.6], [4, 16.4]]) { const g = new THREE.Group(); mesh(CY(0.06, 0.09, 3.8, 10), M(0x2a2a30, 0.4, 0.6), 0, 1.9, 0, g); mesh(SP(0.18), EM(0xffe0a0, 1.2), 0, 3.85, 0, g); g.position.set(x, 0.1, z); S.add(g); }
  // the far town (seen from above): low blocks with roofs + warm windows
  const town = new THREE.Group(); S.add(town);
  { const tr = rng(77); const cols = [0xf3d9b0, 0xe8b4a8, 0xc8dcea, 0xfff0c8, 0xd8e8b8, 0xf2b8b0];
    for (let gx = -14; gx <= 14; gx++) for (let gz = -12; gz <= 14; gz++) { const x = gx * 14 + (tr() - 0.5) * 3, z = gz * 15 + (tr() - 0.5) * 3; if (z > -14 && z < 36 && Math.abs(x) < 38) continue;
      const w = 7 + tr() * 4, d = 7 + tr() * 4, h = 5 + tr() * 6; mesh(BX(w, h, d), M(cols[(gx * 7 + gz * 3 + 199) % 6], 0.85), x, h / 2, z, town).name = 'building';
      const rf = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.4, 4), M(0xf0f4ff, 0.85), x, h + 1.2, z, town); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.castShadow = false;
      if (tr() < 0.6) { const wl = mesh(new THREE.PlaneGeometry(1.2, 1.0), winGlow, x, h * 0.5, z + d / 2 + 0.02, town); wl.castShadow = false; } } }

  // ---------------- props: tree + robins, snowman, Santa, trophy, deckchair ----------------
  const tree = new THREE.Group(); mesh(CY(0.16, 0.24, 3.2, 10), M(0x6a4a30, 0.9), 0, 1.6, 0, tree);
  const branches = []; for (const [a, y, l] of [[0.6, 2.4, 1.6], [-0.9, 2.9, 1.5], [2.4, 3.3, 1.3], [-2.6, 3.7, 1.2], [1.2, 4.0, 1.0]]) { const b = mesh(CY(0.05, 0.08, l, 8), M(0x6a4a30, 0.9), 0, 0, 0, tree); b.position.set(Math.cos(a) * l * 0.45, y, Math.sin(a) * l * 0.45); b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); branches.push([Math.cos(a) * l * 0.85, y + 0.38, Math.sin(a) * l * 0.85]); }
  for (const [x, y, z, r] of [[0, 3.1, 0, 1.0], [0.8, 3.6, 0.3, 0.7], [-0.7, 3.9, -0.3, 0.7], [0.2, 4.4, 0.1, 0.6]]) { const s = mesh(SP(r, 14, 10), M(0xf4f7ff, 0.9), x, y, z, tree); s.scale.y = 0.35; s.castShadow = false; }
  tree.position.set(-4.0, 0.1, 4.6); S.add(tree);
  const robins = []; { const bodyM = M(0x6a4a3a, 0.7), breastM = M(0xff7a3a, 0.6), beakM = M(0xf0c040, 0.5), eyeM = M(0x111111, 0.3);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(); mesh(SP(0.17, 14, 10), bodyM, 0, 0, 0, g).scale.set(1, 0.95, 1.15); mesh(SP(0.12, 12, 8), breastM, 0, -0.02, 0.09, g);
      const hd = mesh(SP(0.11, 12, 8), bodyM, 0, 0.15, 0.07, g); const bk1 = mesh(new THREE.ConeGeometry(0.035, 0.1, 6), beakM, 0, 0.16, 0.2, g); bk1.rotation.x = Math.PI / 2; const bk2 = mesh(new THREE.ConeGeometry(0.03, 0.09, 6), beakM, 0, 0.13, 0.19, g); bk2.rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) mesh(SP(0.022, 8, 6), eyeM, sx * 0.07, 0.19, 0.14, g); const tl = mesh(BX(0.12, 0.03, 0.2), bodyM, 0, 0.02, -0.2, g); tl.rotation.x = -0.5;
      const br = branches[[0, 1, 2][i]]; g.position.set(-4.0 + br[0], 0.1 + br[1], 4.6 + br[2]); g.rotation.y = [0.3, -0.2, 0.1][i]; S.add(g); robins.push({ g, bk1, bk2, hd, ph: i * 0.7 }); } }
  const snowman = new THREE.Group(); { const sm = M(0xf8faff, 0.85); mesh(SP(0.62, 20, 14), sm, 0, 0.55, 0, snowman); mesh(SP(0.45, 20, 14), sm, 0, 1.38, 0, snowman); const hd = mesh(SP(0.32, 20, 14), sm, 0, 1.98, 0, snowman);
    const nose = mesh(new THREE.ConeGeometry(0.05, 0.3, 10), M(0xff8a1a, 0.6), 0, 1.98, 0.42, snowman); nose.rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) mesh(SP(0.04), M(0x111111, 0.4), sx * 0.11, 2.07, 0.28, snowman); for (let k = 0; k < 3; k++) mesh(SP(0.04), M(0x111111, 0.4), 0, 1.25 + k * 0.17, 0.44 - Math.abs(k - 1) * 0.02, snowman);
    const scarf = mesh(new THREE.TorusGeometry(0.33, 0.07, 8, 20), M(0xd8343a, 0.7), 0, 1.72, 0, snowman); scarf.rotation.x = Math.PI / 2;
    const hat = mesh(CY(0.2, 0.2, 0.32, 16), M(0x1a1a1a, 0.5), 0, 2.38, 0, snowman); mesh(CY(0.32, 0.32, 0.04, 16), M(0x1a1a1a, 0.5), 0, 2.22, 0, snowman); }
  snowman.position.set(-1.9, 0.1, 4.3); snowman.rotation.y = 0.3; S.add(snowman);
  const puddle = mesh(CY(1, 1, 0.02, 32), new THREE.MeshStandardMaterial({ color: 0x9ac8f0, roughness: 0.05, metalness: 0.3 }), -1.9, 0.11, 4.3); puddle.castShadow = false;
  const santa = new THREE.Group(); { const red = M(0xd8202a, 0.45), wh = M(0xffffff, 0.7);
    mesh(SP(1.05, 24, 18), red, 0, 1.1, 0, santa).scale.set(1, 1.05, 0.95); const belt = mesh(new THREE.TorusGeometry(1.0, 0.12, 8, 28), M(0x1a1a1a, 0.4), 0, 1.0, 0, santa); belt.rotation.x = Math.PI / 2; mesh(BX(0.36, 0.3, 0.1), M(0xf0c040, 0.3, 0.7), 0, 1.0, 1.06, santa);
    mesh(SP(0.62, 22, 16), M(0xf3c6a5, 0.6), 0, 2.45, 0, santa); const beard = mesh(SP(0.55, 20, 14), wh, 0, 2.18, 0.22, santa); beard.scale.set(1.05, 0.9, 0.7);
    for (const sx of [-1, 1]) { mesh(SP(0.08), M(0x111111, 0.3), sx * 0.2, 2.62, 0.55, santa); const arm = mesh(new THREE.CapsuleGeometry(0.22, 0.7, 6, 12), red, sx * 1.05, 1.5, 0.1, santa); arm.rotation.z = sx * 0.9; }
    mesh(SP(0.1), M(0xff8a8a, 0.5), 0, 2.45, 0.62, santa); const hat = mesh(new THREE.ConeGeometry(0.58, 1.0, 20), red, 0, 3.2, 0, santa); hat.rotation.z = -0.25; const brim = mesh(new THREE.TorusGeometry(0.56, 0.12, 8, 24), wh, 0, 2.78, 0, santa); brim.rotation.x = Math.PI / 2; mesh(SP(0.16), wh, 0.3, 3.72, 0, santa); }
  santa.position.set(9.0, 0.1, 2.4); santa.rotation.y = -0.2; santa.userData.s = 0.85; S.add(santa);
  const trophy = new THREE.Group(); { const gm = M(0xffc83a, 0.2, 0.9); mesh(CY(0.17, 0.06, 0.26, 20), gm, 0, 0.3, 0, trophy); mesh(CY(0.03, 0.03, 0.12, 10), gm, 0, 0.12, 0, trophy); mesh(RB(0.2, 0.08, 0.14, 0.02), M(0x3a2a1a, 0.6), 0, 0.03, 0, trophy);
    for (const sx of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), gm, sx * 0.18, 0.33, 0, trophy); hd.rotation.y = Math.PI / 2; } } S.add(trophy);
  const chairG = new THREE.Group(); { const wood = M(0xb07a4a, 0.7), cloth = M(0x2fb0c8, 0.7); const seat = mesh(BX(0.6, 0.04, 1.3), cloth, 0, 0.35, 0, chairG); seat.rotation.x = -0.12; const back = mesh(BX(0.6, 0.04, 0.8), cloth, 0, 0.7, -0.75, chairG); back.rotation.x = -0.9;
    for (const sx of [-1, 1]) { mesh(BX(0.04, 0.04, 1.4), wood, sx * 0.31, 0.3, 0, chairG); } const towel = mesh(BX(0.9, 0.02, 1.4), M(0xff8ab0, 0.8), 1.05, 0.12, 0.1, chairG); towel.castShadow = false; }
  chairG.position.set(-0.6, 0.1, 19.6); chairG.rotation.y = Math.PI; S.add(chairG);
  const boxes = new THREE.Group(); { const bT = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#2f9a5a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LIGHTS', w / 2, h / 2); });
    for (let k = 0; k < 4; k++) { const b = mesh(BX(0.42, 0.18, 0.3), [M(0x2f9a5a, 0.6), M(0x2f9a5a, 0.6), M(0x2f9a5a, 0.6), M(0x2f9a5a, 0.6), new THREE.MeshStandardMaterial({ map: bT, roughness: 0.6 }), M(0x2f9a5a, 0.6)], 0, k * 0.19, 0, boxes); b.rotation.y = (k % 2 - 0.5) * 0.2; } } S.add(boxes);
  // big glow sprite at your house (reads as 'a star' from far away; bloom does the close-ups)
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, color: 0xfff6e0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); flare.position.set(0.5, 4, 1); S.add(flare);

  // ---------------- characters ----------------
  const P = makePerson(THREE, { shirt: 0xf0b020, pants: 0x34405e, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); S.add(P.group);
  const G = makePerson(THREE, { shirt: 0xc8203a, pants: 0x2a5a3a, hair: 0x8a6a4a, skin: 0xf0c0a0, seed: 41, hairStyle: 'bald', headScale: 1.2 }); S.add(G.group);
  { const hat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 16), M(0xd8202a, 0.6)); hat.position.set(0, 0.42, -0.02); hat.rotation.z = -0.3; G.headPivot.add(hat); const br = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.04, 8, 20), M(0xffffff, 0.8)); br.position.set(0, 0.27, -0.01); br.rotation.x = Math.PI / 2; G.headPivot.add(br); const pp = new THREE.Mesh(SP(0.05), M(0xffffff, 0.8)); pp.position.set(0.1, 0.58, -0.02); G.headPivot.add(pp);
    const mus = new THREE.Mesh(RB(0.12, 0.035, 0.03, 0.012), M(0x6a4a2a, 0.8)); mus.position.set(0, 0.085, 0.16); G.headPivot.add(mus); }
  const SB = makePerson(THREE, { shirt: 0xff6aa8, pants: 0x2fb0c8, hair: 0xe8c060, skin: 0xd8a07a, seed: 52, hairStyle: 'long', headScale: 1.18 }); S.add(SB.group);
  const shades = (Q, s = 1) => { const g = new THREE.Group(); const lm = M(0x0a0a0a, 0.15, 0.6); mesh(RB(0.1 * s, 0.06 * s, 0.02, 0.01), lm, -0.066 * s, 0, 0, g); mesh(RB(0.1 * s, 0.06 * s, 0.02, 0.01), lm, 0.066 * s, 0, 0, g); mesh(BX(0.04 * s, 0.012, 0.012), lm, 0, 0.012, 0, g); g.position.set(0, 0.175, 0.175); g.traverse(o => o.castShadow = false); Q.headPivot.add(g); return g; };
  const pShades = shades(P), sbShades = shades(SB), gShades = shades(G); gShades.visible = false;
  const mit = makeCat(THREE, 0xf0a040); mit.rotation.order = 'YXZ'; S.add(mit); const MC = mit.userData.cat;
  const cShades = new THREE.Group(); { const lm = M(0x0a0a0a, 0.15, 0.6); mesh(RB(0.1, 0.07, 0.02, 0.012), lm, -0.08, 0, 0, cShades); mesh(RB(0.1, 0.07, 0.02, 0.012), lm, 0.08, 0, 0, cShades); mesh(BX(0.05, 0.012, 0.012), lm, 0, 0.015, 0, cShades); cShades.traverse(o => o.castShadow = false); MC.headPivot.add(cShades); }
  // astronaut cam (ISS window)
  const ac = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(30, 1, 0.05, 50) }; ac.scene.background = new THREE.Color(0x05081a);
  ac.scene.add(new THREE.HemisphereLight(0xffffff, 0x8090c0, 1.1)); const acL = new THREE.DirectionalLight(0xfff4e0, 2.5); acL.position.set(0, -2, 3); ac.scene.add(acL);
  const AS = makePerson(THREE, { shirt: 0xf4f4f4, pants: 0xe8e8e8, hair: 0x3a2a1a, skin: 0xc68a64, seed: 91, hairStyle: 'short', headScale: 1.2 }); ac.scene.add(AS.group);
  { const flag = new THREE.Mesh(BX(0.1, 0.06, 0.01), M(0x2a6ad8, 0.5)); flag.position.set(-0.12, 1.32, 0.15); AS.group.add(flag); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 24), M(0xd8d8e0, 0.4, 0.4)); ring.position.y = 1.5; ring.rotation.x = Math.PI / 2; AS.group.add(ring); }
  { const fr = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 12, 40), M(0x8a8a94, 0.4, 0.5)); fr.position.set(0, 1.65, 0.9); ac.scene.add(fr); const st = stars(THREE, 400, 20, 5); st.material.size = 1.5; ac.scene.add(st); }
  ac.camera.position.set(0.1, 1.7, 1.6); ac.camera.lookAt(0, 1.66, 0);

  // ---------------- confetti (you win) ----------------
  const NCF = 220; const cfG = new THREE.BufferGeometry(); cfG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NCF * 3), 3)); const cfC = new Float32Array(NCF * 3);
  const CFD = Array.from({ length: NCF }, (_, i) => { const c = new THREE.Color(BULB_C[i % 5]); cfC.set([c.r, c.g, c.b], i * 3); return [R0() * 2 - 1, R0() * 2 - 1, R0(), R0()]; }); cfG.setAttribute('color', new THREE.BufferAttribute(cfC, 3));
  const confetti = new THREE.Points(cfG, new THREE.PointsMaterial({ size: 0.09, vertexColors: true })); confetti.frustumCulled = false; S.add(confetti);
  // music notes from the robins are drawn in the HUD

  function standPose(Q) { Q.legL.rotation.set(0, 0, 0); Q.legR.rotation.set(0, 0, 0); Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.group.position.y = 0; }
  const stZ = (tt) => smooth(T.ST - 0.05, T.ST + 0.3, tt) * (1 - smooth(T.l9 - 0.2, T.l9 + 0.05, tt));
  const mixCol = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(u));

  let VT = 0;
  function update(tv0) {
    VT = tv0; let tt, rw = 0, hold = false;
    if (tv0 < HOLD) { tt = TOT - 0.04 - (HOLD - tv0) * 0.3; hold = true; }
    else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = u; tt = lerp(TOT - 0.04, RW, Math.pow(u, 0.55)); }
    else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold;
    if (rw > 0) { out.sat = 0.85; out.contrast = 1.15; out.shake = 0.03; }
    return out; }

  const BUB = []; const NOTES = [];
  function updateS(tt) {
    const out = { tt, env: 0.35, exposure: 1.0, sat: 1.25, contrast: 1.06, voff: 0, bloom: 0.35, bloomThreshold: 0.8, bloomRadius: 0.5, vignette: 0.25, dof: 0, interior: false };
    BUB.length = 0; NOTES.length = 0;
    const n = nightN(tt); out.n = n; const L = levelAt(tt); out.L = L; out.lux = n ? 10 * Math.pow(10, n - 1) : 0;
    out.gary = n ? (tt > T.l2 + 1.6 ? 200 : 50) : 0;
    const day0 = smooth(2.6, 4.6, L), white = smooth(4.5, 8, L); // 0 night .. 1 'daylight'; white = blinding
    const Cw = camAt(tt); const wide = smooth(35, 110, Cw.pos.distanceTo(V3(1, 3, 3))); const day = day0 * (1 - wide), dayG = day;
    // ---- world light ----
    skyU.zen.value.copy(mixCol(0x0c1a4a, 0x2f6ad0, day)); skyU.hor.value.copy(mixCol(0x2c3f86, 0xffe8c0, day));
    starPts.material.opacity = 1 - day; starPts.material.transparent = true; starPts.visible = day < 0.98;
    S.fog.color.copy(mixCol(0x22336a, 0xbcd0f0, day)); S.fog.near = 150; S.fog.far = 2500;
    hemi.color.copy(mixCol(0x8aa0e8, 0xfff2e0, day)); hemi.groundColor.copy(mixCol(0x3a3a5a, 0xfff0d0, day)); hemi.intensity = lerp(0.45, 0.75, dayG) * (1 - 0.4 * wide);
    moon.intensity = 0.7 * (1 - day);
    glare.intensity = (clamp(L, 0, 1) * 0.15 + smooth(1, 4, L) * 1.4 + 0.3 * white) * (1 - wide);
    glare.position.set(0.5, 9, -3); glare.target.position.set(0.5, 0, 16); glare.target.updateMatrixWorld();
    porchL.intensity = (clamp(L, 0, 1) * 2.5 + smooth(1, 3, L) * 6) * (1 - wide);
    beacon.intensity = wide * (150 + 2500 * smooth(4, 9, L));
    out.exposure = 1.0 - 0.1 * day; out.bloom = 0.3 + 0.15 * white * (1 - wide); out.bloomRadius = 0.4; out.contrast = 1.06 + 0.08 * day; out.sat = 1.25 + 0.1 * day; out.bloomThreshold = 0.96;  out.env = lerp(0.15, 0.4, day);
    // ---- bulbs ----
    const on = tt > NIGHTS[0][0];
    mine.forEach((m, i) => { m.emissive.copy(mixCol(BULB_C[i], 0xfff8e8, smooth(2, 5, L))); m.color.copy(m.emissive); m.emissiveIntensity = on ? 1.8 + 3 * smooth(1, 2, L) + 6 * smooth(2, 6, L) : 0.05; });
    groups.mine.forEach(b => b.scale.setScalar(1 + 0.5 * smooth(1, 3, L) + 0.4 * white + 6 * wide * smooth(3, 8, L)));
    const gVis = 1 - 0.92 * smooth(3.2, 4.2, L); // Gary's lights vanish in the glare (night 4)
    groups.gary.forEach(b => b.scale.setScalar(1 - 0.45 * (1 - gVis))); gary.forEach((m, i) => { m.emissiveIntensity = (tt > RW - 0.1 ? 2.2 : 0.05) * gVis + 0.05; m.color.setHex(gVis < 0.3 ? 0x8a8a8a : BULB_C[i]); });
    opp.forEach((m) => m.emissiveIntensity = 1.4 * (1 - day) + 0.05);
    winGlow.emissiveIntensity = 0.9 * (1 - day) + 0.1;
    flare.visible = false;
    // ---- melting ----
    const m5 = smooth(NIGHTS[4][0] + 0.9, NIGHTS[4][0] + 3.8, tt), m7 = smooth(NIGHTS[6][0], NIGHTS[6][0] + 2.2, tt);
    yardM.color.copy(snowC).lerp(grass, m5); gyardM.color.copy(snowC).lerp(grass, smooth(NIGHTS[5][0], NIGHTS[6][0] + 2, tt));
    snowM.color.copy(mixCol(0xdfe6f5, 0x9ac0a0, smooth(NIGHTS[6][0], NIGHTS[7][0] + 1, tt) * 0.6));
    { const k = m5; snowman.scale.set(1 + 0.25 * k, Math.max(0.08, 1 - 0.85 * k), 1 + 0.25 * k); snowman.rotation.z = 0.25 * k; snowman.position.y = 0.1; puddle.scale.set(0.3 + 1.4 * k, 1, 0.3 + 1.4 * k); puddle.visible = k > 0.02; }
    { const k = m7; santa.scale.set(0.85 * (1 + 0.6 * k), 0.85 * Math.max(0.16, 1 - 0.84 * k), 0.85 * (1 + 0.5 * k)); santa.rotation.z = 0.35 * k; santa.rotation.x = -0.25 * k; }
    // ---- you ----
    standPose(P); P.group.position.set(0.9, 0.1, 3.7); P.group.rotation.y = 0.1;
    let f = { brows: 'neutral', eyes: 1.1, mouth: 'smile', look: [0, 0] };
    pShades.visible = L > 3.6;
    if (tt < T.l2) { f = { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.8, 0] }; P.headPivot.rotation.y = 0.5; }
    else if (tt < T.l3) { const u = smooth(T.l2 + 0.2, T.l2 + 0.6, tt); P.armR.rotation.set(-2.6 * u, 0, -0.3); f = { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0.6, 0] }; P.headPivot.rotation.y = 0.45; }
    else if (tt < T.l6) { f = { brows: 'up', eyes: 1.2, mouth: 'o', look: [0, 0.5] }; P.headPivot.rotation.x = -0.25; }
    else if (tt < T.l9) { const u = smooth(T.l6 + 0.4, T.l6 + 1.0, tt); P.headPivot.rotation.y = -0.6 * u; P.armL.rotation.set(-0.5 * u, 0, 0.3); f = { brows: 'worried', eyes: 1.2, mouth: 'o', look: [-0.6, -0.3] }; if (tt > T.l7) { P.headPivot.rotation.y = 0.5; f = { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.6, 0] }; } }
    else { const u = smooth(T.l9 + 0.3, T.l9 + 0.7, tt); P.armR.rotation.set(-2.7 * u, 0, -0.25); P.armL.rotation.set(-2.7 * u, 0, 0.25); f = { brows: 'up', eyes: 1.25, mouth: 'smile', look: [0, 0] }; }
    setFace(P, f); life(P, tt, 0.4); P.group.updateMatrixWorld(true);
    trophy.visible = tt > T.l9 + 0.3; if (trophy.visible) { P.armR.userData.end.getWorldPosition(tv); P.armL.userData.end.getWorldPosition(tv2); trophy.position.copy(tv).add(tv2).multiplyScalar(0.5).add(v.set(0, 0.05, 0.02)); trophy.scale.setScalar(1.6); }
    // ---- Gary ----
    standPose(G); G.group.position.set(11.6, 0.1, 5.0); G.group.rotation.y = -0.35; if (tt > T.l3 + 0.5) { G.group.position.set(9.9, 0.1, 5.4); G.group.rotation.y = -0.15; } gShades.visible = false;
    let gf = { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0, 0] };
    boxes.visible = tt > T.l2 + 1.0 && tt < T.l3 + 0.3;
    if (tt < T.l2 + 0.4) { gf = { brows: 'up', eyes: 0.9, mouth: 'smile', look: [-0.5, 0] }; G.armL.rotation.set(0, 0, 0.5); G.armR.rotation.set(-0.3, 0, -0.9); G.headPivot.rotation.y = -0.3; }
    else if (tt < T.l3) { if (boxes.visible) { G.armL.rotation.set(-1.2, 0, 0.15); G.armR.rotation.set(-1.2, 0, -0.15); G.torso.rotation.x = -0.08; } gf = { brows: 'angry', eyes: 1.1, mouth: 'grit', look: [-0.6, 0] }; G.headPivot.rotation.y = -0.4; }
    else if (tt < T.l8) { gf = { brows: 'up', eyes: 0.5, mouth: 'o', look: [0, 0.4] }; G.armR.rotation.set(-2.2, 0, -0.2); G.headPivot.rotation.y = 0.3; }
    else { const u = smooth(T.l8 + 0.3, T.l8 + 0.8, tt); G.headPivot.rotation.y = lerp(0.3, 1.0, u); G.armL.rotation.set(-1.0 * u, 0, 1.6 * u); G.armR.rotation.set(-1.0 * u, 0, -1.6 * u); gf = { brows: 'worried', eyes: 1.4, mouth: 'open', open: 1.4, look: [0.6, 0] }; }
    setFace(G, gf); life(G, tt + 2, 0.4); G.group.updateMatrixWorld(true);
    if (boxes.visible) { G.armR.userData.end.getWorldPosition(tv); G.armL.userData.end.getWorldPosition(tv2); boxes.position.copy(tv).add(tv2).multiplyScalar(0.5).add(v.set(0, -0.05, 0.12)); boxes.rotation.y = G.group.rotation.y; }
    // ---- the sunbather (across the street) ----
    standPose(SB); { const on = tt > T.l5 - 0.6; SB.group.visible = on; chairG.visible = true; SB.group.position.set(-0.6, 0.42, 19.3); SB.group.rotation.set(-1.0, Math.PI, 0); SB.legL.rotation.set(-0.5, 0, 0.05); SB.legR.rotation.set(-0.5, 0, -0.05);
      SB.armL.rotation.set(-0.2, 0, 2.6); SB.armR.rotation.set(-0.2, 0, -2.6); SB.headPivot.rotation.x = 0.7; setFace(SB, { brows: 'neutral', eyes: 0.6, mouth: 'smile', look: [0, 0] }); life(SB, tt + 4, 0.3); sbShades.visible = true; }
    // ---- robins (night 3 on): singing ----
    robins.forEach((r, i) => { const sing = L > 2.6; const k = sing ? Math.max(0, Math.sin(tt * 9 + r.ph * 5)) : 0; r.bk1.rotation.x = Math.PI / 2 - 0.4 * k; r.bk2.rotation.x = Math.PI / 2 + 0.35 * k; r.hd.rotation.x = -0.25 * k; r.g.position.y += 0; r.g.scale.setScalar(1.25); r.g.rotation.x = sing ? -0.2 : 0;
      if (sing && tt > T.l3 + 0.3 && tt < T.l4 + 0.2) NOTES.push([r.g, r.ph, i]); });
    // ---- Mittens ----
    let mm = 'unimpressed', cp = V3(2.3, 0.3, 1.0), cry = 0.2, csh = false, slide = 0; MC.headPivot.rotation.set(0, 0, 0); let csc = 1.15;
    if (tt < T.l3) { cp = V3(2.4, 0.3, 1.05); cry = -0.25; mm = tt < T.l2 ? 'unimpressed' : 'shock'; }
    else if (tt < T.l4) { cp = V3(-5.6, 1.15, 7.0); cry = -0.6; mm = 'happy'; MC.headPivot.rotation.set(-0.6, 0.5, 0); }
    else if (tt < T.l5) { cp = V3(6.3, 1.15, 5.5); cry = 0.25; mm = 'smug'; csh = tt > T.l4 + 0.6; }
    else if (tt < T.l6) { cp = V3(0.55, 0.13, 19.5); cry = Math.PI; mm = 'smug'; csh = true; }
    else if (tt < T.l8) { cp = V3(2.4, 0.3, 1.05); cry = -0.25; mm = tt < T.l7 ? 'scared' : 'smug'; csh = true; MC.headPivot.rotation.set(0, tt < T.l7 ? 0.7 : 0, 0); }
    else if (tt < T.l9) { cp = V3(6.3, 1.15, 5.5); cry = 0.1; mm = tt < T.ST ? 'shock' : 'stare'; csh = true; slide = smooth(T.ST - 0.1, T.ST + 0.4, tt); }
    else { cp = V3(2.1, 0.1, 4.2); cry = -0.2; mm = 'smug'; csh = true; }
    mit.position.copy(cp); mit.rotation.set(0, cry, 0); mit.scale.setScalar(csc);
    cShades.visible = csh; cShades.position.set(0, 0.085 - 0.038 * slide, 0.235 + 0.012 * slide); cShades.rotation.x = 0.2 * slide;
    out.mood = mm; setCatFace(mit, mm, 0.35); catLife(mit, tt, 1.0); mit.updateMatrixWorld(true);
    // ---- confetti ----
    { const a = tt - (T.l9 + 0.35); confetti.visible = a > 0 && a < 4.5; if (confetti.visible) { const pa = cfG.attributes.position; P.head.getWorldPosition(tv);
      for (let i = 0; i < NCF; i++) { const d = CFD[i]; const sp = 2 + 3 * d[2]; pa.setXYZ(i, tv.x + d[0] * sp * Math.min(a, 1.2) * 0.9, tv.y + 0.6 + 4 * Math.min(a, 0.8) * (0.5 + d[3]) - 1.2 * a * a * 0.5 + Math.sin(a * 6 + i) * 0.05, tv.z + d[1] * sp * Math.min(a, 1.2) * 0.6); } pa.needsUpdate = true; } }
    // ---- bubbles ----
    const B2 = (o, txt, a, b, size = 44, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    B2(G.head, 'BEAT THAT.', T.l1 + 1.2, T.l2 - 0.1, 46, 0.45);
    B2(G.head, "OH, IT'S ON.", T.l2 + 1.0, T.l3 - 0.05, 46, 0.45);
    B2(G.head, 'MY LIGHTS?!', T.l4 + 1.4, T.l5 - 0.1, 50, 0.45);
    B2(SB.head, "IT'S GIVING JULY.", T.l5 + 0.4, T.l6 - 0.05, 46, 0.5);
    B2(G.head, 'SANTAAA!', T.l8 + 1.2, T.ST - 0.1, 54, 0.45);
    // ---- camera ----
    const C = camAt(tt); cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.look);
    const zs = stZ(tt); if (zs > 0) { mit.getWorldPosition(tv); tv.y += 0.5; const u = smooth(T.ST, T.l9, tt); const dd = lerp(2.6, 1.7, u), cr = mit.rotation.y; const fp = tv.clone().add(v.set(Math.sin(cr) * dd, 0.12, Math.cos(cr) * dd)); cam.position.lerp(fp, zs); cam.lookAt(C.look.clone().lerp(tv, zs)); cam.fov = lerp(C.fov, 30, zs); }
    cam.near = C.far ? 0.5 : 0.05; cam.updateProjectionMatrix();
    P.head.getWorldPosition(tv); faceL.position.copy(cam.position).lerp(tv, 0.7).add(v.set(0, 0.25, 0)); faceL.intensity = 1.3;
    { const d = cam.position.distanceTo(flare.position); flare.visible = d > 120 && L > 0.5; const s2 = d * (0.02 + 0.05 * smooth(4, 8, L)); flare.scale.set(s2, s2, 1); flare.material.opacity = 0.9; }
    out.scene = S; out.camera = cam; out.zoom = zs;
    if (tt > T.l7 + 0.5 && tt < T.l8 - 0.1) { // astronaut cam
      standPose(AS); const k = smooth(T.l7 + 0.9, T.l7 + 1.4, tt); AS.armR.rotation.set(-2.0 * k, 0, 0.6 * k); AS.headPivot.rotation.x = 0.25; setFace(AS, { brows: 'up', eyes: lerp(1.4, 0.5, k), mouth: 'o', look: [0, -0.6] }); life(AS, tt, 0.3);
      acL.intensity = 2.5 + 2 * k; out.inset = { scene: ac.scene, camera: ac.camera, x: 0.74, y: 0.66, r: 0.16, show: smooth(T.l7 + 0.5, T.l7 + 0.75, tt) * (1 - smooth(T.l8 - 0.35, T.l8 - 0.1, tt)), ring: '#ffd23f' }; }
    out.focus = zs > 0.5 ? mit : ((tt > T.l1 + 1.3 && tt < T.l2) || (tt > T.l2 + 0.9 && tt < T.l3)) ? G.head : (tt > T.l3 && tt < T.l4) ? robins[0].g : (tt > T.l4 && tt < T.l5) ? G.head : (tt > T.l5 && tt < T.l6) ? SB.head : (tt > T.l6 && tt < T.l7) ? snowman : (tt > T.l8 && tt < T.ST) ? santa : P.head;
    const jump = NIGHTS.reduce((m, [a]) => Math.max(m, pulse(tt, a, 0.35)), 0); out.shake = 0.012 * jump + 0.02 * pulse(tt, T.ST - 0.05, 0.1);
    out.flash = 0.22 * jump * smooth(0.5, 3, L) + 0.12 * white * 0;
    return out;
  }
  // ---------------- camera ----------------
  const mixC = (A, B, u) => ({ pos: A.pos.clone().lerp(B.pos, u), look: A.look.clone().lerp(B.look, u), fov: lerp(A.fov, B.fov, u), far: u > 0.5 ? B.far : A.far });
  const HOUSE = { pos: V3(2.8, 2.3, 9.6), look: V3(1.3, 3.0, 1.5), fov: 52 };
  const GARYV = { pos: V3(9.2, 2.2, 12.0), look: V3(11.6, 3.9, 2.0), fov: 50 };
  const TREE = { pos: V3(-1.2, 2.6, 9.0), look: V3(-4.2, 3.4, 4.6), fov: 46 };
  const FENCE = { pos: V3(7.7, 2.0, 12.0), look: V3(7.9, 2.1, 4.5), fov: 56 };
  const SUN = { pos: V3(-1.2, 1.9, 14.0), look: V3(-0.3, 1.2, 19.5), fov: 48 };
  const SNOW = { pos: V3(-0.4, 1.9, 9.6), look: V3(-0.5, 2.3, 3.8), fov: 54 };
  const HIGH = { pos: V3(12, 95, 95), look: V3(3, 0, 6), fov: 50, far: true };
  const SANTA = { pos: V3(7.5, 2.2, 12.0), look: V3(8.0, 1.9, 4.0), fov: 56 };
  const WIN = { pos: V3(2.6, 1.9, 8.6), look: V3(1.4, 2.6, 3.6), fov: 46 };
  const AIR = { pos: V3(60, 420, 420), look: V3(0, 0, 6), fov: 50, far: true };
  const END = { pos: V3(3.0, 2.3, 11.8), look: V3(2.0, 3.4, 2.0), fov: 56 };
  function camAt(tt) {
    if (tt < T.l1) return END;
    if (tt < T.l1 + 1.1) return mixC(END, HOUSE, smooth(T.l1 - 0.1, T.l1 + 0.9, tt));
    if (tt < T.l2) return mixC(HOUSE, GARYV, smooth(T.l1 + 1.0, T.l1 + 1.6, tt));
    if (tt < T.l2 + 0.9) return mixC(GARYV, HOUSE, smooth(T.l2 - 0.1, T.l2 + 0.35, tt));
    if (tt < T.l3) return mixC(HOUSE, GARYV, smooth(T.l2 + 0.6, T.l2 + 1.1, tt));
    if (tt < T.l4) return mixC(GARYV, TREE, smooth(T.l3 - 0.15, T.l3 + 0.4, tt));
    if (tt < T.l5) return mixC(TREE, FENCE, smooth(T.l4 - 0.15, T.l4 + 0.4, tt));
    if (tt < T.l6) return mixC(FENCE, SUN, smooth(T.l5 - 0.15, T.l5 + 0.35, tt));
    if (tt < T.l7) return mixC(SUN, SNOW, smooth(T.l6 - 0.15, T.l6 + 0.35, tt));
    if (tt < T.l8) return mixC(SNOW, HIGH, easeInOut(smooth(T.l7 - 0.1, T.l7 + 0.9, tt)));
    if (tt < T.l9) return mixC(HIGH, SANTA, easeInOut(smooth(T.l8 - 0.2, T.l8 + 0.6, tt)));
    if (tt < T.l10) return mixC(SANTA, WIN, smooth(T.l9 - 0.15, T.l9 + 0.35, tt));
    if (tt < T.l11) return mixC(WIN, AIR, easeInOut(smooth(T.l10 - 0.15, T.l10 + 1.4, tt)));
    return mixC(AIR, END, easeInOut(smooth(T.l11 - 0.1, TOT - 0.5, tt)));
  }

  // ---------------- HUD ----------------
  function proj(p3, camO) { tv2.copy(p3); camO.updateMatrixWorld(); tv2.project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.15) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const LAB = [[0, 'THE STREET LIGHT CONTEST'], [NIGHTS[1][0], '100 lux = DARK CLOUDY DAY'], [NIGHTS[2][0], '1,000 lux = CLOUDY DAY'], [NIGHTS[3][0], '10,000 lux = DAYLIGHT'],
    [NIGHTS[4][0], '100,000 lux = NOON SUN'], [NIGHTS[5][0], '10x THE SUN'], [NIGHTS[6][0], '100x THE SUN'], [NIGHTS[7][0], 'CHRISTMAS EVE: 1,000x THE SUN'], [T.l10, 'FROM THE MOON: A STAR'], [NIGHTS[8][0], '10,000x THE SUN'], [NIGHTS[9][0], '100,000x THE SUN']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOUR CHRISTMAS LIGHTS', size: 80 }, { text: 'GOT 10X BRIGHTER EVERY NIGHT?', size: 80, accent: true }], t, '#ffd23f', { start: 0, wps: 1000, outAt: 2.95, y: 0.07 });
    if (s.rw > 0) drawTeaser(ctx, 1080, 1920, 'rewind', s.rw);
    const titleOn = t < 3.1;
    if (s.zoom < 0.3 && !(s.rw > 0)) {
      const y0 = titleOn ? 300 : 40; let last = -9; for (const [a] of NIGHTS) if (tt >= a) last = a; const bump = pulse(tt, last, 0.4);
      ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      if (s.n > 0) {
        ctx.save(); ctx.translate(540, y0 + 125); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.font = `900 150px ${FONT}`; strokeT(ctx, `NIGHT ${s.n}`, 0, 0, '#ffd23f', 18); ctx.restore();
        // scoreboard: YOU vs GARY (lux)
        ctx.font = `900 34px ${FONT}`; strokeT(ctx, 'YOU', 300, y0 + 190, '#ffffff', 8); strokeT(ctx, 'GARY', 790, y0 + 190, '#ffffff', 8);
        const you = fmt(s.lux), gy = fmt(s.gary); const lead = s.lux > s.gary;
        let fs = 66; ctx.font = `900 ${fs}px ${FONT}`; while (ctx.measureText(you).width > 400 && fs > 30) { fs -= 2; ctx.font = `900 ${fs}px ${FONT}`; }
        strokeT(ctx, you, 300, y0 + 255, lead ? '#ffd23f' : '#ffffff', 11); ctx.font = `900 66px ${FONT}`; strokeT(ctx, gy, 790, y0 + 255, lead ? '#ffffff' : '#ffd23f', 11);
        ctx.font = `900 30px ${FONT}`; strokeT(ctx, 'LUX', 300, y0 + 298, '#ffffff', 7); strokeT(ctx, 'LUX', 790, y0 + 298, '#ffffff', 7); strokeT(ctx, 'VS', 575, y0 + 245, '#ff6a5a', 8);
        ctx.font = `900 46px ${FONT}`; ctx.fillText('👑', (lead ? 300 : 790) - (lead ? 70 : 85), y0 + 192); }
      let lab = null; for (const [a, l] of LAB) if (tt >= a) lab = l;
      if (lab && !titleOn && s.n > 0) { ctx.shadowBlur = 0; ctx.font = `900 40px ${FONT}`; const w = ctx.measureText(lab).width + 44; ctx.fillStyle = 'rgba(200,40,60,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 325, w, 62, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 357); }
      ctx.restore(); }
    if (s.hold || s.rw > 0 || s.zoom > 0.3) return;
    for (const [o, txt, a, b, size, dy] of BUB) { o.updateMatrixWorld(true); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 640, 1500), txt, tt - a, { dur: b - a, size }); }
    for (const [o, ph, i] of NOTES) { o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, 0.35, 0)), s.camera); if (!p) continue; for (let k = 0; k < 2; k++) { const a = ((tt * 1.3 + ph + k * 0.5) % 1); ctx.save(); ctx.globalAlpha = Math.sin(a * Math.PI); ctx.font = `900 ${56}px ${FONT}`; ctx.textAlign = 'center'; strokeT(ctx, k ? '♫' : '♪', p[0] + 30 * Math.sin(a * 6 + i) + (k ? 30 : -20), p[1] - a * 150, '#ffffff', 8); ctx.restore(); } }
    if (tt > T.l7 + 0.6 && tt < T.l8 - 0.2) { ctx.save(); ctx.font = `900 36px ${FONT}`; ctx.textAlign = 'center'; strokeT(ctx, 'SPACE STATION, 400 km UP', 800, 1440, '#ffffff', 8); ctx.restore(); }
  }
  return { scene: S, camera: cam, update, hud, info: { TOTAL: TOT } };
}
