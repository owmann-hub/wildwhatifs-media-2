// STREET KIT v2 (owner Dec 25: "show me an example" of a real quality jump).
// Detailed suburb at golden hour: houses with siding, tiled gable roofs with overhang, inset windows with frames/sills/glass,
// doors with frames + steps, gutters, chimneys; textured grass/asphalt/sidewalk/curbs; trees, bushes, picket fences, mailboxes,
// lamp posts, parked cars, bins, hydrant; hero + Mittens. Low warm sun with long shadows, blue fill, sky gradient + haze.
import { clamp, lerp, smooth, easeInOut, rng, makePerson, makeCat, setCatFace, catLife, life, makeSkyDome, carGeos, RoundedBoxGeometry } from './lib.js';

export async function create({ THREE, W, H }) {
  const R = rng(42);
  const S = new THREE.Scene();
  const tex = (w, h, draw, rep = [1, 1], srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };
  const noise = (g, w, h, n, a, cols) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.globalAlpha = a * (0.4 + R() * 0.6); const s = 1 + R() * 3; g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1; };
  const RB = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const add = (g, m, x, y, z, p = S, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };

  // ---------- light: golden hour ----------
  const sunDir = new THREE.Vector3(-0.8, 0.26, 0.6).normalize();
  const sky = makeSkyDome(THREE, 0x4f86d6, 0xffd2a0, sunDir.toArray()); sky.scale.setScalar(1500); S.add(sky);
  S.fog = new THREE.Fog(0xf3c9a0, 40, 260);
  const hemi = new THREE.HemisphereLight(0x9cc2ff, 0x6b5a48, 0.55); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb066, 3.0); sun.position.copy(sunDir).multiplyScalar(60); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3;
  { const c = sun.shadow.camera; c.left = -38; c.right = 38; c.top = 38; c.bottom = -38; c.near = 1; c.far = 160; } S.add(sun); S.add(sun.target);

  // ---------- textures ----------
  const grassT = tex(512, 512, (g, w, h) => { g.fillStyle = '#5f9b3e'; g.fillRect(0, 0, w, h); noise(g, w, h, 26000, 0.55, ['#4f8a33', '#78b24e', '#6aa646', '#3f7a2a', '#8cc05c']); }, [30, 30]);
  const asphT = tex(512, 512, (g, w, h) => { g.fillStyle = '#4a4d55'; g.fillRect(0, 0, w, h); noise(g, w, h, 30000, 0.5, ['#3c3f46', '#5a5e67', '#45484f', '#64686f']);
    g.strokeStyle = 'rgba(30,30,34,0.6)'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (R() - 0.5) * 40; y += R() * 25; g.lineTo(x, y); } g.stroke(); } }, [16, 2]);
  const walkT = tex(256, 256, (g, w, h) => { g.fillStyle = '#c9c4bb'; g.fillRect(0, 0, w, h); noise(g, w, h, 6000, 0.35, ['#b8b3aa', '#d8d4cc', '#aaa59c']); g.strokeStyle = '#a39d93'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [80, 1]);
  const sidingT = (base, line) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.8, 'rgba(0,0,0,0.0)'); gr.addColorStop(1, line); g.fillStyle = gr; g.fillRect(0, y, w, 16); } noise(g, w, h, 1500, 0.12, ['#000', '#fff']); }, [2, 3]);
  const roofT = (base) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 20) { const off = (y / 20) % 2 ? 16 : 0; for (let x = -32 + off; x < w; x += 32) { g.fillStyle = `rgba(0,0,0,${0.08 + R() * 0.1})`; g.fillRect(x, y, 31, 19); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + 17, 31, 3); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, y, 31, 3); } } }, [3, 3]);
  const brickT = tex(256, 256, (g, w, h) => { g.fillStyle = '#9a9086'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = ((y / 16) % 2) * 16 - 32; x < w; x += 32) { g.fillStyle = ['#9e4b3a', '#a85a44', '#8f4234', '#b06650'][Math.floor(R() * 4)]; g.fillRect(x + 1, y + 1, 30, 14); } }, [2, 1]);

  // ---------- ground ----------
  const ground = add(new THREE.PlaneGeometry(600, 600), std({ map: grassT, roughness: 0.95 }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const road = add(new THREE.PlaneGeometry(400, 9), std({ map: asphT, roughness: 0.8 }), 0, 0.03, 14); road.rotation.x = -Math.PI / 2; road.castShadow = false;
  const lineM = std({ color: 0xf2e6b0, roughness: 0.6 }); for (let x = -200; x < 200; x += 6) { const l = add(new THREE.PlaneGeometry(3, 0.18), lineM, x, 0.04, 14); l.rotation.x = -Math.PI / 2; l.castShadow = false; }
  for (const z of [8.7, 19.3]) { add(RB(400, 0.22, 0.35, 0.06), std({ color: 0xb9b4ab, roughness: 0.8 }), 0, 0.11, z + (z < 14 ? 0.55 : -0.55)); const w = add(new THREE.BoxGeometry(400, 0.12, 2.0), std({ map: walkT, roughness: 0.85 }), 0, 0.06, z + (z < 14 ? -0.55 : 0.55)); w.castShadow = false; }

  // ---------- houses ----------
  const winGlass = new THREE.MeshPhysicalMaterial({ color: 0x4d6f8f, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffb866, emissiveIntensity: 0.04, envMapIntensity: 0.9 });
  const trimM = std({ color: 0xf6f1e8, roughness: 0.55 });
  function house(x, z, o) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = o.ry || 0; S.add(g);
    const w = o.w, d = o.d, h = o.h;
    add(RB(w + 0.3, 0.5, d + 0.3, 0.05), std({ map: brickT, roughness: 0.9 }), 0, 0.25, 0, g); // foundation
    const wall = std({ map: sidingT(o.color, 'rgba(0,0,0,0.28)'), roughness: 0.75 }); add(RB(w, h, d, 0.04), wall, 0, 0.5 + h / 2, 0, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(RB(0.22, h, 0.22, 0.03), trimM, sx * w / 2, 0.5 + h / 2, sz * d / 2, g); // corner boards
    // gable roof (two tiled slabs with overhang) + gable triangles
    const rh = o.roof ?? 2.4, run = d / 2 + 0.55, slope = Math.hypot(run, rh), ang = Math.atan2(rh, run), rM = std({ map: roofT(o.roofColor), roughness: 0.85 });
    for (const s of [-1, 1]) { const r = add(RB(w + 1.0, 0.18, slope, 0.04), rM, 0, 0.5 + h + rh / 2, s * run / 2, g); r.rotation.x = s * ang; }
    const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh - 0.1); tri.closePath();
    for (const s of [-1, 1]) { const gm = add(new THREE.ExtrudeGeometry(tri, { depth: 0.1, bevelEnabled: false }), wall, s * (w / 2 - 0.05) + (s > 0 ? -0.05 : 0.05), 0.5 + h, 0, g); gm.rotation.y = Math.PI / 2; gm.name = 'gable'; }
    add(RB(w + 1.1, 0.12, 0.12, 0.05), trimM, 0, 0.5 + h + rh + 0.02, 0, g); // ridge
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.09, w + 0.9, 10).rotateZ(Math.PI / 2), std({ color: 0xe8e4dc, roughness: 0.4, metalness: 0.3 }), 0, 0.42 + h, s * (d / 2 + 0.62), g); // gutters
    if (o.chimney) { add(RB(0.8, 2.4, 0.8, 0.04), std({ map: brickT, roughness: 0.9 }), w * 0.28, 0.5 + h + rh * 0.7, -run * 0.35, g); add(RB(0.95, 0.15, 0.95, 0.03), trimM, w * 0.28, 0.5 + h + rh * 0.7 + 1.25, -run * 0.35, g); }
    // front windows (inset): frame + glass + mullions + sill + shutters
    const fz = d / 2;
    const win = (wx, wy, ww, wh) => { for (const sy of [-1, 1]) add(RB(ww + 0.24, 0.14, 0.16, 0.03), trimM, wx, wy + sy * (wh / 2 + 0.05), fz + 0.02, g); for (const sx of [-1, 1]) add(RB(0.14, wh + 0.24, 0.16, 0.03), trimM, wx + sx * (ww / 2 + 0.05), wy, fz + 0.02, g); add(new THREE.BoxGeometry(ww, wh, 0.04), std({ color: 0x2a2622, roughness: 0.9 }), wx, wy, fz - 0.12, g); add(new THREE.BoxGeometry(ww, wh, 0.05), winGlass, wx, wy, fz - 0.02, g);
      add(new THREE.BoxGeometry(0.06, wh, 0.08), trimM, wx, wy, fz + 0.04, g); add(new THREE.BoxGeometry(ww, 0.06, 0.08), trimM, wx, wy, fz + 0.04, g);
      add(RB(ww + 0.45, 0.1, 0.32, 0.03), trimM, wx, wy - wh / 2 - 0.15, fz + 0.12, g);
      if (o.shutter) for (const s of [-1, 1]) { const sh = add(RB(ww * 0.42, wh + 0.1, 0.06, 0.02), std({ color: o.shutter, roughness: 0.6 }), wx + s * (ww / 2 + ww * 0.25), wy, fz + 0.05, g);
        for (let k = 0; k < 6; k++) add(new THREE.BoxGeometry(ww * 0.36, 0.02, 0.03), std({ color: new THREE.Color(o.shutter).multiplyScalar(0.75), roughness: 0.6 }), sh.position.x, wy - wh / 2 + (k + 0.5) * wh / 6, fz + 0.09, g); } };
    for (const [wx, wy] of o.windows) win(wx, 0.5 + wy, 1.3, 1.5);
    // door: frame + panel + knob + steps + porch light
    const dx = o.door ?? 0;
    add(RB(1.35, 2.45, 0.2, 0.03), trimM, dx, 0.5 + 1.2, fz + 0.03, g); add(RB(1.05, 2.2, 0.1, 0.03), std({ color: o.doorColor ?? 0x2f5d8a, roughness: 0.45 }), dx, 0.5 + 1.1, fz + 0.06, g);
    for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) add(RB(0.36, 0.7, 0.04, 0.02), std({ color: new THREE.Color(o.doorColor ?? 0x2f5d8a).multiplyScalar(0.8), roughness: 0.45 }), dx + (k - 0.5) * 0.48, 0.5 + 0.55 + j * 1.0, fz + 0.12, g);
    add(new THREE.SphereGeometry(0.05, 12, 8), std({ color: 0xd8b04a, metalness: 1, roughness: 0.25 }), dx + 0.38, 0.5 + 1.05, fz + 0.15, g);
    for (let k = 0; k < 3; k++) add(RB(1.8, 0.17, 0.4, 0.03), std({ color: 0xcfc8bd, roughness: 0.85 }), dx, 0.085 + k * 0.17, fz + 0.75 - k * 0.32, g);
    add(RB(0.18, 0.3, 0.14, 0.03), std({ color: 0x222222, roughness: 0.4, metalness: 0.5 }), dx + 0.9, 0.5 + 2.05, fz + 0.12, g);
    add(new THREE.SphereGeometry(0.07, 10, 8), std({ color: 0xffe0a0, emissive: 0xffc070, emissiveIntensity: 2.2 }), dx + 0.9, 0.5 + 2.0, fz + 0.2, g);
    return g;
  }
  const HOUSES = [
    { x: -14, color: '#e9d7b4', roofColor: '#7a3b2e', shutter: 0x2f6b4f, windows: [[-2.6, 1.6], [2.6, 1.6], [-2.6, 4.4], [2.6, 4.4]], door: 0, chimney: true, doorColor: 0x8a2f2f },
    { x: 0, color: '#bcd4e6', roofColor: '#3d4552', shutter: 0xf2f2f2, windows: [[-2.4, 1.6], [2.4, 1.6], [0, 4.4], [-2.4, 4.4], [2.4, 4.4]], door: 0, doorColor: 0xc0392b },
    { x: 14, color: '#f1e3c8', roofColor: '#5a3324', shutter: 0x3b5c8a, windows: [[-2.6, 1.6], [2.6, 1.6], [-2.6, 4.4], [2.6, 4.4]], door: 0, chimney: true, doorColor: 0x2f5d8a },
    { x: 28, color: '#d9c2e0', roofColor: '#46303f', shutter: 0xffffff, windows: [[-2.6, 1.6], [2.6, 1.6], [0, 4.4]], door: 0 },
    { x: -28, color: '#cfe2c8', roofColor: '#3f4a3a', shutter: 0x7a4a2a, windows: [[-2.6, 1.6], [2.6, 1.6], [0, 4.4]], door: 0 }];
  for (const o of HOUSES) house(o.x, 0, { w: 8.4, d: 7, h: 5.6, ...o });
  // across the street (back-facing rows, seen in wide shots)
  for (const [i, x] of [-30, -16, -2, 12, 26].entries()) house(x, 28, { w: 8.4, d: 7, h: 5.6, ry: Math.PI, color: ['#efe2c6', '#c9dbe8', '#f0d2c0', '#dfe8d0', '#e8dcf0'][i], roofColor: ['#5a3324', '#3d4552', '#6b3a2e', '#3f4a3a', '#4a3a4a'][i], shutter: [0x2f6b4f, 0xffffff, 0x3b5c8a, 0x7a4a2a, 0x2f5d8a][i], windows: [[-2.6, 1.6], [2.6, 1.6], [-2.6, 4.4], [2.6, 4.4]] });

  // ---------- props ----------
  const trunkM = std({ color: 0x6b4a32, roughness: 0.9 });
  const leafMs = [0x4f8f3a, 0x5fa043, 0x3f7a30, 0x6aa84c].map(c => std({ color: c, roughness: 0.85, flatShading: true }));
  function tree(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); S.add(g);
    add(new THREE.CylinderGeometry(0.22, 0.32, 3.2, 10), trunkM, 0, 1.6, 0, g);
    for (let i = 0; i < 9; i++) { const r = 1.2 + R() * 0.9; add(new THREE.IcosahedronGeometry(r * 0.85, 2), leafMs[i % 4], (R() - 0.5) * 2.4, 3.6 + R() * 2.2, (R() - 0.5) * 2.4, g); } return g; }
  function bush(x, z) { for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(0.5 + R() * 0.3, 1), leafMs[(i + 1) % 4], x + (R() - 0.5) * 1.2, 0.45, z + (R() - 0.5) * 0.5); }
  function fence(x0, x1, z) { const pm = std({ color: 0xfbf8f2, roughness: 0.6 });
    for (let x = x0; x <= x1; x += 0.42) { add(RB(0.14, 1.0, 0.07, 0.03), pm, x, 0.5, z); add(new THREE.ConeGeometry(0.1, 0.16, 4), pm, x, 1.08, z).rotation.y = Math.PI / 4; }
    for (const y of [0.3, 0.75]) add(RB(x1 - x0, 0.08, 0.05, 0.02), pm, (x0 + x1) / 2, y, z - 0.06); }
  function mailbox(x, z, c) { add(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), std({ color: 0x5a4632, roughness: 0.8 }), x, 0.55, z); const b = add(RB(0.3, 0.32, 0.55, 0.12), std({ color: c, roughness: 0.35, metalness: 0.4 }), x, 1.2, z); add(RB(0.03, 0.22, 0.08, 0.01), std({ color: 0xd03a2f, roughness: 0.4 }), x + 0.17, 1.32, z - 0.1); }
  function lamp(x, z) { const m = std({ color: 0x2b2f36, roughness: 0.35, metalness: 0.7 }); add(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 10), m, x, 2.6, z); add(RB(0.9, 0.08, 0.08, 0.03), m, x, 5.1, z + 0.4).rotation.y = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.22, 0.3, 0.3, 10), m, x, 5.0, z + 0.8); add(new THREE.SphereGeometry(0.16, 12, 8), std({ color: 0xfff0c8, emissive: 0xffd890, emissiveIntensity: 3 }), x, 4.85, z + 0.8); }
  const { body: cbody, top: ctop } = carGeos(THREE);
  function car(x, z, c, ry = Math.PI / 2) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    const paint = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
    add(cbody, paint, 0, 0, 0, g); const tp = add(ctop, new THREE.MeshPhysicalMaterial({ color: 0x1c2430, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), 0, 0, 0, g);
    add(RB(1.95, 0.18, 0.2, 0.06), std({ color: 0xcfd3d8, metalness: 0.9, roughness: 0.2 }), 0, 0.55, 2.27, g); add(RB(1.95, 0.18, 0.2, 0.06), std({ color: 0xcfd3d8, metalness: 0.9, roughness: 0.2 }), 0, 0.55, -2.27, g);
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.13, 10, 8), std({ color: 0xffffff, emissive: 0xfff4d0, emissiveIntensity: 1.5 }), s * 0.65, 0.85, 2.25, g); add(RB(0.35, 0.12, 0.05, 0.03), std({ color: 0xb01010, emissive: 0x800000, emissiveIntensity: 0.6 }), s * 0.65, 0.88, -2.27, g); }
    return g; }
  function bin(x, z) { add(RB(0.6, 1.0, 0.6, 0.06), std({ color: 0x2f5f3f, roughness: 0.6 }), x, 0.5, z); add(RB(0.66, 0.08, 0.66, 0.03), std({ color: 0x264c33, roughness: 0.6 }), x, 1.04, z); }
  function hydrant(x, z) { const m = std({ color: 0xd63a2a, roughness: 0.4, metalness: 0.3 }); add(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 12), m, x, 0.35, z); add(new THREE.SphereGeometry(0.17, 12, 8), m, x, 0.72, z); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8).rotateZ(Math.PI / 2), m, x + s * 0.2, 0.5, z); }
  for (const o of HOUSES) { fence(o.x - 4.6, o.x - 1.4, 6.9); fence(o.x + 1.4, o.x + 4.6, 6.9); bush(o.x - 3.4, 4.2); bush(o.x + 3.4, 4.2); mailbox(o.x + 1.9, 7.6, [0x2f5d8a, 0x333333, 0xc0392b, 0x2f6b4f, 0x7a4a2a][HOUSES.indexOf(o)]); }
  for (const x of [-21, -7, 7, 21, 35]) tree(x, 5.0, 0.9 + R() * 0.3);
  for (const x of [-35, -21, -7, 7, 21]) tree(x, 22.5, 0.9 + R() * 0.3);
  for (const x of [-24, -3, 18]) lamp(x, 8.2);
  car(-9, 11.2, 0xc0392b); car(10, 11.2, 0x2e86de, -Math.PI / 2); car(-20, 16.8, 0xf1c40f, -Math.PI / 2); car(24, 16.8, 0xe8e8e8);
  bin(5.2, 7.5); bin(5.9, 7.5); hydrant(-4.2, 8.0);

  // ---------- cast ----------
  const hero = makePerson(THREE, { shirt: 0xf0b429, pants: 0x283a5c, hair: 0x5a3a22, seed: 2 }); const HG = hero.group; HG.position.set(0.6, 0, 9.6); HG.rotation.y = -0.4; S.add(HG);
  const cat = makeCat(THREE, 0xf0a040); cat.position.set(-0.3, 0, 10.0); cat.scale.setScalar(0.9); cat.rotation.y = 0.35; S.add(cat);
  HG.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); cat.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const cam = new THREE.PerspectiveCamera(56, W / H, 0.1, 2000);
  return { scene: S, camera: cam, info: { TOTAL: 7 },
    update(t) {
      hero.headPivot.rotation.set(0, 0, 0); hero.armL.rotation.set(0, 0, 0.12); hero.armR.rotation.set(0, 0, -0.12); hero.group.rotation.z = 0; hero.eyeL.scale.set(1, 1, 1); hero.eyeR.scale.set(1, 1, 1); life(hero, t, 1); setCatFace(cat, 'smug', 0.6); catLife(cat, t, 1);
      // slow cinematic dolly + rise
      const k = easeInOut(clamp(t / 7));
      cam.position.set(lerp(-4.0, 1.5, k), lerp(2.8, 3.8, k), lerp(21.8, 21.0, k)); cam.lookAt(lerp(2.0, 0.8, k), lerp(2.9, 3.0, k), 5);
      return { scene: S, camera: cam, dof: 0.12, focusY: 0.66, focusH: 0.22, env: 0.35, exposure: 1.0, bloom: 0.35, bloomThreshold: 0.95, sat: 1.12, contrast: 1.06, vignette: 0.35 };
    },
    hud() {} };
}
