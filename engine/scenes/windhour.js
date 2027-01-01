import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, stars, softTex, carGeos, makeSkyDome, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Jan 1 episode: "What if the wind got stronger every hour?"  TYPE RACE, ESCALATE (whole planet). +10 km/h every hour, all wind on Earth.
// COUNTER (own): WIND km/h = 10 x HOUR. 10 -> 20 -> 60 -> 90 -> 120 -> 260 -> 500 -> 1,240 -> 2,500 (label = HOUR N + place).
// Places: E Earth from space, one white storm spiral (frame 0) -> REWIND -> A your street, golden afternoon (street kit v2): the kite flops, flies,
// drags you; a tree rips out; you run inside -> (14 s) B the city downtown in a hurricane (awnings, signs, sliding cars, a billboard tears loose) ->
// C your living room (TV on, lamp, pizza, plants): the roof leaves; Mittens' stare; the basement stairs: cars fly overhead -> B2 the city: windows
// burst at the speed of sound, crane up -> E the planet wrapped in one storm, faster than Neptune.
// Dec 28 rules: jointed people, cinematic camera (push-ins, orbits, follow shots, crane, handheld drift), detailed lived-in places.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.3, l2: 5.3, l3: 8.1, l4: 11.0, l5: 14.05, l6: 18.3, ST: 21.0, l7: 22.55, l8: 26.05, l9: 30.3, l10: 34.9 };
const TOT = 38.4; export { TOT, T };
const HOLD = 1.5, RW = 2.2, STE = 22.5, RIP = 11.15, LET = 12.2, ROOF = 19.0, SPACE = T.l9;
const HX = -1.0, HZ = 8.4; // where you fly the kite (sidewalk in front of your house)

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3();
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mc = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return mc.get(k); };
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  const CAP = (r, l, n = 10) => new THREE.CapsuleGeometry(r, Math.max(0.001, l), 4, n);
  function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const soft = softTex(THREE, 128);
  const glowMat = (c, op = 1) => new THREE.SpriteMaterial({ map: soft, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const emis = (c, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });
  await document.fonts.ready;

  // ---------- jointed people (Dec 28: elbows, knees) ----------
  function jointify(P) {
    for (const [lim, arm] of [[P.armL, 1], [P.armR, 1], [P.legL, 0], [P.legR, 0]]) {
      const cap = lim.children[0], end = lim.userData.end, len = arm ? 0.6 : 0.78, r = arm ? 0.062 : 0.085, mat = cap.material;
      lim.remove(cap); mesh(CAP(r, len / 2 - r * 0.9), mat, 0, -len / 4, 0, lim);
      const low = new THREE.Group(); low.position.y = -len / 2; lim.add(low);
      mesh(CAP(r * 0.93, len / 2 - r * 0.9), arm ? P.mats.skin : mat, 0, -len / 4, 0, low); mesh(SP(r * 1.0, 12, 10), arm ? P.mats.skin : mat, 0, 0, 0, low);
      if (arm) mesh(CY(r * 1.25, r * 1.15, 0.12, 12), mat, 0, 0.03, 0, low);
      lim.remove(end); end.position.y += len / 2; low.add(end); lim.userData.low = low;
    }
  }
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.userData.low.rotation.set(0, 0, 0); } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.armL.userData.low.rotation.set(-0.45, 0, 0); Q.armR.userData.low.rotation.set(-0.45, 0, 0); Q.legL.rotation.x = -0.06; Q.legR.rotation.x = -0.04; Q.legL.userData.low.rotation.x = 0.12; Q.legR.userData.low.rotation.x = 0.09;
    Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.group.position.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; }
  function sitPose(Q) { Q.legL.rotation.x = Q.legR.rotation.x = -1.45; Q.legL.userData.low.rotation.x = Q.legR.userData.low.rotation.x = 1.45; Q.armL.rotation.set(-0.5, 0, -0.15); Q.armR.rotation.set(-0.5, 0, 0.15); Q.armL.userData.low.rotation.x = Q.armR.userData.low.rotation.x = -0.6; }
  function walk(Q, t, k = 1, sp = 8) { const s = Math.sin(t * sp); Q.legL.rotation.x = 0.6 * s * k; Q.legR.rotation.x = -0.6 * s * k; Q.legL.userData.low.rotation.x = 0.7 * Math.max(0, -s) * k + 0.1; Q.legR.userData.low.rotation.x = 0.7 * Math.max(0, s) * k + 0.1;
    Q.armL.rotation.x = -0.6 * s * k; Q.armR.rotation.x = 0.6 * s * k; Q.armL.userData.low.rotation.x = -0.9; Q.armR.userData.low.rotation.x = -0.9; Q.group.position.y += 0.06 * Math.abs(Math.cos(t * sp)) * k; }
  const hand = (Q, side = 'R') => { Q.group.updateMatrixWorld(true); (side === 'R' ? Q.armR : Q.armL).userData.end.getWorldPosition(tv); return tv.clone(); };

  // ---------- cast: you (same look always) + Mittens ----------
  const P = makePerson(THREE, { shirt: 0x2f9be0, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); jointify(P);
  P.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const PH = new THREE.Group(); PH.add(P.group); // holder: position + yaw; P.group.rotation.x = lean
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat; const WHISK = MC.headPivot.children.filter(o => o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop < 0.003); mit.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3);
  function catRun(t, k = 1) { MC.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 16 + (i % 2 ? 0 : Math.PI) + (i > 1 ? 0.6 : 0)) * 0.8 * k; }); mit.position.y += 0.05 * Math.abs(Math.sin(t * 16)) * k; }
  function catStill() { MC.legs.forEach(l => l.rotation.x = 0); }
  // the kite: diamond sail + cross spars + bow tail; the line is a thin cylinder between your hand and the kite
  const kite = new THREE.Group(); { const sh = new THREE.Shape(); sh.moveTo(0, 0.55); sh.lineTo(0.4, 0.05); sh.lineTo(0, -0.75); sh.lineTo(-0.4, 0.05); sh.closePath();
    const kt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ff3b5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h * 0.42); g.lineTo(w / 2, h * 0.42); g.closePath(); g.fill(); g.beginPath(); g.moveTo(w / 2, h * 0.42); g.lineTo(0, h * 0.42); g.lineTo(w / 2, h); g.closePath(); g.fill(); g.fillStyle = '#2fb0ff'; g.beginPath(); g.arc(w / 2, h * 0.42, 30, 0, 7); g.fill(); });
    const sg = new THREE.ShapeGeometry(sh); sg.computeBoundingBox(); const bb = sg.boundingBox; const uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) { const p = sg.attributes.position; uv.setXY(i, (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y)); }
    mesh(sg, new THREE.MeshStandardMaterial({ map: kt, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, kite); mesh(CY(0.012, 0.012, 1.3, 6), M(0x6a4a2a, 0.6), 0, -0.1, 0.01, kite); const cs = mesh(CY(0.012, 0.012, 0.8, 6), M(0x6a4a2a, 0.6), 0, 0.05, 0.01, kite); cs.rotation.z = Math.PI / 2; }
  const tailBows = []; for (let i = 0; i < 7; i++) { const b = mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshStandardMaterial({ color: [0xffd23f, 0x2fb0ff, 0xff3b5c][i % 3], side: THREE.DoubleSide }), 0, 0, 0, kite); tailBows.push(b); }
  const kLine = new THREE.Mesh(CY(0.008, 0.008, 1, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); kLine.castShadow = false;
  function lineBetween(a, b) { const d = b.clone().sub(a); kLine.position.copy(a).addScaledVector(d, 0.5); kLine.scale.set(1, d.length(), 1); kLine.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }

  // ---------- wind flows: instanced debris / streaks whose positions are a pure function of the wind's travelled distance D ----------
  function makeFlow(scene, o) { const n = o.n, im = new THREE.InstancedMesh(o.geo, o.mat, n); im.frustumCulled = false; im.castShadow = !!o.shadow; scene.add(im); const r = rng(o.seed || 1);
    const P0 = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); if (o.colors) { const c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(o.colors[i % o.colors.length]); im.setColorAt(i, c); } im.instanceColor.needsUpdate = true; }
    const d = new THREE.Object3D(), [x0, x1, y0, y1, z0, z1] = o.box;
    return { im, update(D, tt, w, frac = 1, cx = 0) { const L = x1 - x0; const act = Math.floor(n * clamp(frac)); im.count = act;
      for (let i = 0; i < act; i++) { const p = P0[i]; const sp = 0.7 + 0.6 * p[3]; let x = x0 + ((p[0] * L + D * sp - cx) % L + L) % L + cx; const lift = o.lift ? o.lift * (w / 100) * ((x - x0) / L) : 0;
        d.position.set(x, y0 + p[1] * (y1 - y0) + Math.sin(tt * (2 + p[4] * 3) + i) * (o.wob ?? 0.3) + lift, z0 + p[2] * (z1 - z0));
        if (o.streak) { d.rotation.set(0, 0, o.tilt ? o.tilt(w) : 0); const s = o.streak(w); d.scale.set(s, 1, 1); }
        else { d.rotation.set(tt * (3 + p[4] * 9) + i, tt * (2 + p[3] * 7), i); d.scale.setScalar(o.size ? o.size(p[4]) : 1); }
        d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; } }; }
  const streakM = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: true });

  // ================= A: YOUR STREET (street kit v2), golden afternoon =================
  const ST = await createStreet({ THREE, W, H }); const SA = ST.scene; const camA = ST.camera; camA.far = 3000;
  SA.remove(SA.children[SA.children.length - 1]); SA.remove(SA.children[SA.children.length - 1]); // the kit's own hero + cat
  const kitSun = SA.children.find(o => o.isDirectionalLight), kitHemi = SA.children.find(o => o.isHemisphereLight), kitSky = SA.children.find(o => o.material && o.material.uniforms && o.material.uniforms.zen);
  const U = kitSky.material.uniforms; const zen0 = U.zen.value.clone(), hor0 = U.hor.value.clone(); const fog0 = SA.fog.color.clone();
  const TREES = [], CARS = [];
  for (const o of [...SA.children]) { if (o.isGroup && o.children.length === 10) TREES.push(o); else if (o.isGroup && (Math.abs(o.position.z - 11.2) < 0.01 || Math.abs(o.position.z - 16.8) < 0.01)) CARS.push(o); }
  TREES.forEach(g => g.userData.p = g.position.clone());
  const RIPT = TREES.reduce((b, g) => (Math.hypot(g.position.x - 7, g.position.z - 5) < Math.hypot(b.position.x - 7, b.position.z - 5) ? g : b), TREES[0]); // the tree next to you
  const rootBall = mesh(SP(1.0, 14, 10), M(0x4a3222, 0.95), 0, 0, 0, RIPT); rootBall.scale.set(0.75, 0.35, 0.75); rootBall.visible = false;
  for (let i = 0; i < 8; i++) { const rt = mesh(CY(0.05, 0.12, 1.2, 6), M(0x5a3a26, 0.9), Math.cos(i) * 0.6, -0.25, Math.sin(i) * 0.6, rootBall); rt.rotation.set(Math.sin(i * 2) * 1.2, 0, Math.cos(i * 3) * 1.2); }
  const hole = mesh(new THREE.CircleGeometry(1.1, 24), M(0x2a1c12, 1), RIPT.position.x, 0.02, RIPT.position.z, SA); hole.rotation.x = -Math.PI / 2; hole.visible = false; hole.castShadow = false;
  // hide the kit's bins; our own bins roll down the street
  SA.traverse(o => { if (o.isMesh && (Math.abs(o.position.x - 5.2) < 0.01 || Math.abs(o.position.x - 5.9) < 0.01) && Math.abs(o.position.z - 7.5) < 0.01) o.visible = false; });
  const BINS = [[3.2, 7.6, 0x2f5f3f], [4.0, 7.7, 0x2f4f8f]].map(([x, z, c]) => { const g = new THREE.Group(); g.position.set(x, 0, z); SA.add(g); mesh(RB(0.6, 1.0, 0.6, 0.06), M(c, 0.6), 0, 0.5, 0, g); mesh(RB(0.66, 0.08, 0.66, 0.03), M(new THREE.Color(c).multiplyScalar(0.8).getHex(), 0.6), 0, 1.04, 0, g); g.userData.p = g.position.clone(); return g; });
  // the neighbour's garden umbrella + a washing line with shirts (lived-in detail that reacts to the wind)
  const umb = new THREE.Group(); umb.position.set(-12.5, 0, 4.6); SA.add(umb); mesh(CY(0.03, 0.03, 2.2, 8), M(0xdddddd, 0.3, 0.6), 0, 1.1, 0, umb); const canopy = mesh(new THREE.ConeGeometry(1.3, 0.5, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xff6a3a, roughness: 0.7, side: THREE.DoubleSide }), 0, 2.25, 0, umb);
  const wline = new THREE.Group(); wline.position.set(-17, 0, 4.2); SA.add(wline); for (const x of [-2, 2]) mesh(CY(0.04, 0.04, 2.0, 6), M(0xbbbbbb, 0.4, 0.6), x, 1.0, 0, wline); mesh(CY(0.01, 0.01, 4, 4).rotateZ(Math.PI / 2), M(0xffffff, 0.5), 0, 1.95, 0, wline);
  const SHIRTS = [0xffd23f, 0x5ab0ff, 0xff5a8a, 0xffffff].map((c, i) => { const s = mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 }), -1.4 + i * 0.95, 1.6, 0, wline); s.geometry.translate(0, -0.35, 0); s.position.y = 1.95; return s; });
  const leavesA = makeFlow(SA, { n: 420, geo: new THREE.PlaneGeometry(0.14, 0.09), mat: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), colors: [0x6aa84c, 0xd8a040, 0xb86a2a, 0x8fbf4a, 0xe0c060], box: [-30, 30, 0.1, 6, 2, 16], seed: 3, wob: 0.5, lift: 4 });
  const papersA = makeFlow(SA, { n: 40, geo: new THREE.PlaneGeometry(0.28, 0.36), mat: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), colors: [0xf4f4f4, 0xf0e8d8, 0xdfeeff], box: [-30, 30, 0.2, 5, 6, 15], seed: 5, wob: 0.6, lift: 6 });
  const streaksA = makeFlow(SA, { n: 160, geo: BX(1, 0.018, 0.018), mat: streakM(), box: [-30, 30, 0.5, 9, 3, 16], seed: 7, wob: 0.1, streak: w => clamp(w / 25, 0.3, 4) });
  SA.add(PH, mit, faceL, kite, kLine);

  // ================= B: THE CITY DOWNTOWN, in a storm (dark blue, warm lamps, neon) =================
  const SB = new THREE.Scene(); SB.fog = new THREE.Fog(0x24365a, 25, 320);
  const skyB = makeSkyDome(THREE, 0x0c1634, 0x46587e, [0.3, 0.15, -1]); skyB.scale.setScalar(1400); SB.add(skyB);
  const hemiB = new THREE.HemisphereLight(0x8aa4dc, 0x2a2430, 0.9); SB.add(hemiB);
  const sunB = new THREE.DirectionalLight(0xb0c4ff, 1.3); sunB.position.set(40, 80, 60); sunB.castShadow = true; sunB.shadow.mapSize.set(2048, 2048); { const c = sunB.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.far = 300; } SB.add(sunB, sunB.target);
  const asphB = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2a2e38'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 20000; i++) { g.fillStyle = ['#23262e', '#343946', '#2d313b'][i % 3]; g.fillRect(r() * w, r() * h, 2, 2); } }, [40, 40]);
  const groundB = mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: asphB, roughness: 0.28, metalness: 0.2 }), 0, 0, 0, SB); groundB.rotation.x = -Math.PI / 2; groundB.castShadow = false;
  for (const z of [-7.5, 7.5]) { const s = mesh(BX(600, 0.2, 3.2), M(0x8a8a90, 0.7), 0, 0.1, z, SB); s.castShadow = false; }
  for (let x = -290; x < 300; x += 7) { const l = mesh(new THREE.PlaneGeometry(3.2, 0.2), M(0xf2e6b0, 0.5), x, 0.02, 0, SB); l.rotation.x = -Math.PI / 2; l.castShadow = false; }
  const R2 = rng(77); const winT = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#18202e'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { g.fillStyle = R2() < 0.55 ? '#ffd9a0' : R2() < 0.5 ? '#9fc8ff' : '#27354a'; g.fillRect(x, y, 8, 9); } });
  const TOW = []; const towerCols = [0x8fa4c0, 0xb8c4d4, 0x7a8aa8, 0xa89880, 0x6a7a98];
  { const r = rng(91); for (const side of [-1, 1]) for (let x = -160; x < 220; x += 11 + r() * 5) { const h = 18 + Math.pow(r(), 1.3) * 110, w = 8 + r() * 4, d = 9 + r() * 4; const z = side * (9.5 + d / 2 + r() * 2);
      const m = new THREE.MeshStandardMaterial({ color: towerCols[Math.floor(r() * 5)], roughness: 0.3, metalness: 0.35, map: winT, emissive: 0xffffff, emissiveMap: winT, emissiveIntensity: 0.55 });
      const b = mesh(BX(w, h, d), m, x, h / 2, z, SB); mesh(BX(w + 0.5, 1.0, d + 0.5), M(0x3a3f4a, 0.5, 0.4), x, h + 0.5, z, SB); TOW.push({ b, m, x, z, h, w, d, side }); } }
  // shopfronts on the avenue: awnings that flap and tear, neon signs with invented names, lamps, traffic lights, benches
  const NAMES = ['NOODLE BAR', 'LUNA CAFE', 'PIZZA 24', 'BOOKS', 'DONUTS', 'LAUNDRY', 'TACOS', 'FLOWERS'];
  const AWN = [], SIGNS = [];
  TOW.forEach((o, i) => { if (Math.abs(o.x) > 90) return; const fz = o.z - o.side * o.d / 2; const sx = o.x; const col = [0xd8403a, 0x2f8a5a, 0xf2b83a, 0x3a6ad8, 0xe07ab0][i % 5];
    mesh(BX(o.w * 0.8, 2.6, 0.1), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffc080, emissiveIntensity: 0.9, roughness: 0.2 }), sx, 1.5, fz - o.side * 0.06, SB);
    const a = new THREE.Group(); a.position.set(sx, 3.1, fz - o.side * 0.05); a.rotation.y = o.side > 0 ? 0 : Math.PI; SB.add(a); const am = mesh(BX(o.w * 0.85, 0.08, 1.5), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }), 0, 0, 0.75, a); am.rotation.x = 0.3; AWN.push({ a, am, ph: i * 1.7, tear: 15.4 + (i % 4) * 0.55 + (i % 3) * 0.3, p: a.position.clone() });
    const nt = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#10141c'; g.fillRect(0, 0, w, h); g.font = '900 72px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = ['#ff4a8a', '#4affd0', '#ffd23f', '#5ab0ff'][i % 4]; g.shadowBlur = 24; g.fillStyle = g.shadowColor; g.fillText(NAMES[i % NAMES.length], w / 2, h / 2 + 4); });
    const sg = new THREE.Group(); sg.position.set(sx + o.w * 0.3, 5.2, fz - o.side * 0.9); sg.rotation.y = Math.PI / 2; SB.add(sg); mesh(BX(0.08, 0.08, 1.0), M(0x2a2a2a, 0.5, 0.6), 0, 0.55, 0.0, sg); const sp = mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: nt, side: THREE.DoubleSide, fog: true }), 0, 0.15, 0, sg); sp.castShadow = false; SIGNS.push({ sg, ph: i * 0.9 }); });
  const lampB = [-24, -4, 16, 36].map((x, i) => { const z = i % 2 ? 6.2 : -6.2; mesh(CY(0.08, 0.12, 6, 8), M(0x2b2f36, 0.35, 0.7), x, 3, z, SB); const b = mesh(SP(0.22, 12, 8), emis(0xffd890, 3), x, 6.0, z, SB); b.castShadow = false; const l = new THREE.PointLight(0xffc880, 40, 22, 1.5); l.position.set(x, 5.6, z); SB.add(l); return l; });
  const TL = [[6, -6.3], [6, 6.3]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); SB.add(g); mesh(CY(0.09, 0.11, 4.2, 8), M(0x2b2f36, 0.35, 0.7), 0, 2.1, 0, g); const arm = new THREE.Group(); arm.position.y = 4.2; g.add(arm); mesh(BX(0.08, 0.08, 2.4), M(0x2b2f36, 0.35, 0.7), 0, 0, -Math.sign(z) * 1.2, arm); const box = new THREE.Group(); box.position.set(0, -0.1, -Math.sign(z) * 2.3); arm.add(box); mesh(RB(0.4, 1.1, 0.4, 0.06), M(0x222428, 0.5), 0, -0.5, 0, box); [0xff3030, 0xffc030, 0x30ff60].forEach((c, k) => { const b = mesh(SP(0.1, 10, 8), emis(c, k === 0 ? 3 : 0.2), 0, -0.15 - k * 0.33, 0.2 * Math.sign(z) * -1 + 0.0, box); b.castShadow = false; }); return { g, box }; });
  const { body: cbody, top: ctop } = carGeos(THREE);
  function makeCar(c) { const g = new THREE.Group(); const paint = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.5, clearcoat: 1 }); mesh(cbody, paint, 0, 0, 0, g); mesh(ctop, new THREE.MeshPhysicalMaterial({ color: 0x1c2430, roughness: 0.05, clearcoat: 1 }), 0, 0, 0, g); for (const s of [-1, 1]) { const hl = mesh(SP(0.13, 10, 8), emis(0xfff4d0, 1.5), s * 0.65, 0.85, 2.25, g); hl.castShadow = false; } return g; }
  const CARB = [[-14, -4.6, 0xc0392b], [-3, 4.6, 0x2e86de], [9, -4.6, 0xf1c40f], [22, 4.6, 0xe8e8e8], [-26, 4.6, 0x3ad08a], [30, -4.6, 0x8e5bb5]].map(([x, z, c], i) => { const g = makeCar(c); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; SB.add(g); return { g, x, z, t0: 15.2 + i * 0.35 }; });
  const bbT = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5ab8ff'); gr.addColorStop(1, '#ffe08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w * 0.8, h * 0.35, 90, 0, 7); g.fill(); g.fillStyle = '#16204a'; g.font = '900 96px Inter, sans-serif'; g.textAlign = 'left'; g.fillText('SUNNY', 60, 190); g.fillText('WEEKEND', 60, 300); g.font = '800 54px Inter, sans-serif'; g.fillText('AHEAD! \u2600', 60, 390); });
  const bill = new THREE.Group(); bill.position.set(16, 0, -11); SB.add(bill); for (const sx of [-2.5, 2.5]) mesh(CY(0.18, 0.2, 7, 8), M(0x3a3f4a, 0.5, 0.5), sx, 3.5, 0, bill); const panel = new THREE.Group(); panel.position.y = 9.2; bill.add(panel); mesh(BX(8.4, 4.4, 0.25), M(0x22262e, 0.5, 0.3), 0, 0, -0.15, panel); mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ map: bbT, emissive: 0xffffff, emissiveMap: bbT, emissiveIntensity: 0.55, roughness: 0.6 }), 0, 0, 0.0, panel);
  const BILLT = 16.2;
  const rainB = makeFlow(SB, { n: 1800, geo: BX(0.012, 1.1, 0.012), mat: new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.35, depthWrite: false }), box: [-40, 60, 0, 22, -14, 14], seed: 11, wob: 0, streak: () => 1, tilt: w => -clamp(Math.atan2(w / 3.6, 9), 0, 1.45) });
  const debB = makeFlow(SB, { n: 260, geo: new THREE.PlaneGeometry(0.3, 0.38), mat: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), colors: [0xf4f4f4, 0xd8c8a8, 0xff6a4a, 0x6aa84c, 0x5ab0ff], box: [-40, 60, 0.2, 18, -12, 12], seed: 13, wob: 0.8, lift: 8, size: p => 0.6 + p * 1.6 });
  const streakB = makeFlow(SB, { n: 220, geo: BX(1, 0.03, 0.03), mat: streakM(), box: [-40, 60, 0.5, 30, -14, 14], seed: 15, wob: 0.2, streak: w => clamp(w / 20, 0.5, 9) });
  // window burst (speed of sound): glittering glass shards streaming out of every tower in a wave, + shockwave rings
  const NSH = 5000, shG = new THREE.BufferGeometry(); shG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSH * 3), 3)); const shards = new THREE.Points(shG, new THREE.PointsMaterial({ map: soft, color: 0xcfeaff, size: 2.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); shards.frustumCulled = false; SB.add(shards);
  const SHD = Array.from({ length: NSH }, (_, i) => { const r = rng(i * 7 + 3); const o = TOW[Math.floor(r() * TOW.length)]; return { o, y: r() * o.h, fx: (r() - 0.5) * o.w, v: 8 + r() * 20, up: (r() - 0.3) * 6 }; });
  const burstAt = o => T.l8 + 0.5 + (o.x + 160) / 380 * 2.6;
  const RINGS = [0, 1, 2].map(k => { const m = mesh(new THREE.TorusGeometry(1, 0.15, 8, 64), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 30, 0, SB); m.rotation.y = Math.PI / 2; m.castShadow = false; return m; });
  const cloudT = canvasTex(1024, 512, (g, w, h) => { const r = rng(21); g.fillStyle = '#3a4a6a'; g.fillRect(0, 0, w, h); g.filter = 'blur(14px)'; for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${140 + r() * 60},${150 + r() * 60},${180 + r() * 50},${0.15 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 120, 14 + r() * 30, 0, 0, 7); g.fill(); } }, [3, 3]);
  const cloudB = mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ map: cloudT, transparent: true, opacity: 0.85, side: THREE.DoubleSide, fog: false, depthWrite: false }), 0, 160, 0, SB); cloudB.rotation.x = Math.PI / 2; cloudB.castShadow = false;

  // ================= C: YOUR LIVING ROOM (lived-in: TV on, lamp, pizza, plants) + the basement stairs =================
  const SC = new THREE.Scene(); SC.fog = new THREE.Fog(0x2a3450, 30, 400);
  const skyC = makeSkyDome(THREE, 0x0e1838, 0x5a6a90, [0.2, 0.2, -1]); skyC.scale.setScalar(1200); SC.add(skyC);
  const hemiC = new THREE.HemisphereLight(0xa8b8e0, 0x3a2a20, 0.35); SC.add(hemiC);
  const skyL = new THREE.DirectionalLight(0xb8c8ff, 0); skyL.position.set(6, 30, 8); skyL.castShadow = true; skyL.shadow.mapSize.set(2048, 2048); { const c = skyL.shadow.camera; c.left = -12; c.right = 12; c.top = 12; c.bottom = -12; } SC.add(skyL, skyL.target);
  const RW_ = 3.4, RD = 2.6, RHt = 2.8; // room half width, half depth, height
  const woodT = canvasTex(512, 512, (g, w, h) => { const r = rng(4); for (let y = 0; y < h; y += 32) { g.fillStyle = ['#a8733f', '#b5804a', '#9a6838', '#bb8852'][Math.floor(r() * 4)]; g.fillRect(0, y, w, 31); g.fillStyle = 'rgba(60,30,10,0.35)'; g.fillRect(0, y + 31, w, 1); for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(80,40,10,0.12)'; g.fillRect(r() * w, y + r() * 30, 30 + r() * 80, 1); } g.fillStyle = 'rgba(60,30,10,0.4)'; g.fillRect(r() * w, y, 2, 31); } }, [3, 3]);
  const wallT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e9d8bc'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,140,100,0.25)'; for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }, [6, 2]);
  const floorM = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.55 }), wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.85 });
  // floor with the stairwell opening at x 1.5..2.9, z 0.2..2.2
  const SX0 = 1.5, SX1 = 2.9, SZ0 = 0.2, SZ1 = 2.2; const fl = (x0, x1, z0, z1) => { const m = mesh(BX(x1 - x0, 0.1, z1 - z0), floorM, (x0 + x1) / 2, -0.05, (z0 + z1) / 2, SC); m.castShadow = false; return m; };
  fl(-RW_, SX0, -RD, RD + 2); fl(SX1, RW_, -RD, RD + 2); fl(SX0, SX1, -RD, SZ0); fl(SX0, SX1, SZ1, RD + 2);
  mesh(BX(RW_ * 2, RHt, 0.15), wallM, 0, RHt / 2, -RD, SC).position.y = RHt / 2; // back wall (window cut below)
  const backWall = SC.children[SC.children.length - 1]; SC.remove(backWall);
  { const wx0 = -1.2, wx1 = 1.2, wy0 = 0.9, wy1 = 2.2; const seg = (x0, x1, y0, y1) => mesh(BX(x1 - x0, y1 - y0, 0.15), wallM, (x0 + x1) / 2, (y0 + y1) / 2, -RD, SC); seg(-RW_, wx0, 0, RHt); seg(wx1, RW_, 0, RHt); seg(wx0, wx1, 0, wy0); seg(wx0, wx1, wy1, RHt);
    for (const [x, y, w, h] of [[0, wy0, 2.6, 0.1], [0, wy1, 2.6, 0.1], [wx0, 1.55, 0.1, 1.4], [wx1, 1.55, 0.1, 1.4], [0, 1.55, 0.06, 1.3]]) mesh(BX(w, h, 0.22), M(0xf6f1e8, 0.5), x, y, -RD + 0.02, SC); }
  for (const s of [-1, 1]) mesh(BX(0.15, RHt, RD * 2 + 4), wallM, s * RW_, RHt / 2, 2, SC);
  for (const [x, z, w, d] of [[0, -RD + 0.1, RW_ * 2, 0.04], [-RW_ + 0.1, 0, 0.04, RD * 2], [RW_ - 0.1, 0, 0.04, RD * 2]]) mesh(BX(w, 0.14, d || 0.04), M(0xf6f1e8, 0.5), x, 0.07, z, SC);
  // ceiling + roof (flies away)
  const roofG = new THREE.Group(); SC.add(roofG); mesh(BX(RW_ * 2 + 0.3, 0.12, RD * 2 + 4.3), M(0xf4efe6, 0.8), 0, RHt + 0.06, 2, roofG); const rT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a3324'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 20) for (let x = (y / 20 % 2) * 16 - 32; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 17, 31, 3); } }, [4, 4]);
  for (const s of [-1, 1]) { const r = mesh(BX(RW_ * 2 + 1, 0.2, 4.6), new THREE.MeshStandardMaterial({ map: rT, roughness: 0.85 }), 0, RHt + 1.0, 2 + s * 2.0, roofG); r.rotation.x = s * 0.45; }
  const ceilLamp = mesh(SP(0.18, 14, 10), emis(0xfff0d0, 1.2), 0, RHt - 0.2, 0.2, roofG); ceilLamp.castShadow = false;
  // rug, couch (facing the camera), blanket, coffee table with a pizza box + mug + remote, TV (weather map), floor lamp, bookshelf, plant, frames, clock, window + curtains
  const rugT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a3a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c878'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.strokeStyle = '#2f4f6a'; g.lineWidth = 6; g.strokeRect(34, 34, w - 68, h - 68); for (let i = 0; i < 6; i++) { g.fillStyle = '#e8c878'; g.beginPath(); g.arc(w / 2, h / 2, 60 - i * 9, 0, 7); g.globalAlpha = 0.18; g.fill(); } g.globalAlpha = 1; });
  const rug = mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshStandardMaterial({ map: rugT, roughness: 0.95 }), -0.3, 0.012, 0.0, SC); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;
  const couch = new THREE.Group(); couch.position.set(-0.4, 0, -1.55); SC.add(couch); const cM = M(0x3a6a8a, 0.85);
  mesh(RB(2.5, 0.42, 0.95, 0.1), cM, 0, 0.3, 0, couch); mesh(RB(2.5, 0.75, 0.26, 0.1), cM, 0, 0.75, -0.38, couch); for (const s of [-1, 1]) mesh(RB(0.26, 0.6, 0.95, 0.1), cM, s * 1.25, 0.5, 0, couch); for (const s of [-1, 1]) mesh(RB(1.1, 0.16, 0.8, 0.08), M(0x4a7a9a, 0.9), s * 0.58, 0.58, 0.05, couch);
  mesh(RB(0.42, 0.36, 0.14, 0.07), M(0xffd23f, 0.9), -0.95, 0.85, -0.2, couch).rotation.z = 0.3; mesh(RB(0.38, 0.34, 0.14, 0.07), M(0xff7a5a, 0.9), 0.98, 0.84, -0.2, couch).rotation.z = -0.25;
  const blanket = mesh(RB(0.7, 0.05, 0.9, 0.02), M(0xd8c8e8, 0.95), 0.75, 0.68, 0.05, couch); blanket.rotation.z = 0.08;
  const table = new THREE.Group(); table.position.set(-0.4, 0, 0.0); SC.add(table); mesh(RB(1.3, 0.06, 0.7, 0.02), M(0x7a5232, 0.5), 0, 0.42, 0, table); for (const [x, z] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) mesh(CY(0.03, 0.03, 0.4, 8), M(0x5a3a22, 0.5), x, 0.2, z, table);
  const pizza = new THREE.Group(); pizza.position.set(-0.2, 0.46, 0.0); table.add(pizza); mesh(BX(0.5, 0.04, 0.5), M(0xd8b888, 0.8), 0, 0, 0, pizza); const lid = mesh(BX(0.5, 0.02, 0.5), M(0xd8b888, 0.8), 0, 0.2, -0.24, pizza); lid.rotation.x = -1.3; mesh(CY(0.21, 0.21, 0.02, 24), M(0xe8a040, 0.7), 0, 0.03, 0, pizza); for (let i = 0; i < 7; i++) mesh(CY(0.025, 0.025, 0.012, 10), M(0xb8302a, 0.6), Math.cos(i * 2) * 0.12, 0.045, Math.sin(i * 2) * 0.12, pizza);
  const mug = mesh(CY(0.05, 0.045, 0.11, 14), M(0xffffff, 0.4), 0.35, 0.51, 0.12, table); mesh(BX(0.05, 0.02, 0.16), M(0x1a1a1a, 0.4), 0.1, 0.46, 0.2, table);
  const tvT = document.createElement('canvas'); tvT.width = 512; tvT.height = 300; const tvG = tvT.getContext('2d'); const tvTex = new THREE.CanvasTexture(tvT); tvTex.colorSpace = THREE.SRGBColorSpace;
  function drawTV(tt, w) { const g = tvG, ww = 512, hh = 300; g.fillStyle = '#0c2a5a'; g.fillRect(0, 0, ww, hh); g.fillStyle = '#1a5a3a'; const r = rng(2); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(40 + r() * 430, 60 + r() * 170, 30 + r() * 50, 18 + r() * 30, r(), 0, 7); g.fill(); }
    const k = clamp(w / 260); g.globalAlpha = 0.25 + 0.6 * k; for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#ff3a3a' : '#ffd23f'; g.lineWidth = 10; g.beginPath(); g.arc(256 + Math.sin(tt * 3) * 6, 150, 20 + i * 24, tt * 4 + i, tt * 4 + i + 4.5); g.stroke(); } g.globalAlpha = 1;
    g.fillStyle = '#d8202a'; g.fillRect(0, 238, ww, 62); g.fillStyle = '#fff'; g.font = '900 34px Inter, sans-serif'; g.textAlign = 'left'; g.fillText(w > 200 ? 'WIND WARNING: EVERYWHERE' : 'WIND WARNING', 14 - ((tt * 60) % 40), 282); tvTex.needsUpdate = true; }
  const tvSet = new THREE.Group(); tvSet.position.set(-2.75, 0, 0.6); tvSet.rotation.y = 1.1; SC.add(tvSet); mesh(RB(1.3, 0.5, 0.45, 0.03), M(0x3a3a40, 0.5), 0, 0.25, 0, tvSet); mesh(RB(1.25, 0.74, 0.06, 0.02), M(0x111114, 0.3), 0, 0.95, 0, tvSet); const scr = mesh(new THREE.PlaneGeometry(1.16, 0.66), new THREE.MeshBasicMaterial({ map: tvTex }), 0, 0.95, 0.035, tvSet); scr.castShadow = false;
  const tvL = new THREE.PointLight(0x6a9aff, 6, 6, 1.5); tvL.position.set(-2.3, 1.0, 0.6); SC.add(tvL);
  const flamp = new THREE.Group(); flamp.position.set(1.15, 0, -2.0); SC.add(flamp); mesh(CY(0.15, 0.18, 0.04, 16), M(0x2a2a2a, 0.4, 0.6), 0, 0.02, 0, flamp); mesh(CY(0.02, 0.02, 1.55, 8), M(0x2a2a2a, 0.4, 0.6), 0, 0.8, 0, flamp); const shade = mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd8a0, emissiveIntensity: 0.8, side: THREE.DoubleSide }), 0, 1.6, 0, flamp);
  { const gt = new THREE.Group(); gt.position.set(1.15, 0, -1.2); gt.rotation.set(0.25, -0.4, 0.1); SC.add(gt); mesh(SP(0.22, 16, 12).scale(1, 1.25, 0.35), M(0xc8763a, 0.4), 0, 0.3, 0, gt); mesh(SP(0.17, 16, 12).scale(1, 1.2, 0.35), M(0xc8763a, 0.4), 0, 0.62, 0, gt); mesh(CY(0.05, 0.05, 0.01, 16).rotateX(Math.PI / 2), M(0x2a1a10, 0.6), 0, 0.42, 0.08, gt); mesh(BX(0.06, 0.6, 0.03), M(0x4a2a1a, 0.5), 0, 1.0, 0, gt); mesh(BX(0.1, 0.14, 0.04), M(0x2a1a10, 0.5), 0, 1.35, 0, gt);
    const st = new THREE.Group(); st.position.set(-2.0, 0, -1.9); SC.add(st); mesh(CY(0.25, 0.25, 0.04, 20), M(0x6a4a32, 0.5), 0, 0.55, 0, st); mesh(CY(0.03, 0.03, 0.55, 8), M(0x3a2a1a, 0.5), 0, 0.27, 0, st); mesh(CY(0.05, 0.08, 0.25, 12), M(0x5ab0a0, 0.4), 0, 0.7, 0, st); mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.16, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd8a0, emissiveIntensity: 0.9, side: THREE.DoubleSide }), 0, 0.9, 0, st); mesh(BX(0.14, 0.2, 0.03), M(0x2a2a2a, 0.5), 0.12, 0.67, 0.08, st);
    const cb = mesh(new THREE.TorusGeometry(0.28, 0.1, 10, 24).rotateX(Math.PI / 2), M(0xd85a7a, 0.9), 0.9, 0.1, 0.9, SC); mesh(CY(0.28, 0.28, 0.05, 20), M(0xf4d0dc, 0.9), 0.9, 0.05, 0.9, SC); mesh(SP(0.06, 10, 8), M(0x5ab0ff, 0.5), 0.75, 0.14, 0.95, SC);
    mesh(RB(0.45, 0.08, 0.3, 0.03), M(0x222226, 0.4), -2.55, 0.55, 0.55, SC).rotation.y = 1.1; for (const [x, z, r] of [[-1.4, 0.9, 0.3], [-1.25, 1.0, 0.5]]) { const sn = mesh(RB(0.12, 0.09, 0.28, 0.04), M(0xf2f2f2, 0.5), x, 0.045, z, SC); sn.rotation.y = r; mesh(BX(0.13, 0.02, 0.29), M(0xe04a4a, 0.5), x, 0.0, z, SC).rotation.y = r; }
    for (const x of [-0.8, 0.0, 0.8]) { mesh(CY(0.08, 0.06, 0.12, 12), M(0xd87a4a, 0.8), x, 0.98, -RD + 0.2, SC); mesh(SP(0.1, 10, 8), M(0x4f9a3a, 0.8), x, 1.1, -RD + 0.2, SC); } }
  const lampL = new THREE.PointLight(0xffc880, 9, 9, 1.4); lampL.position.set(1.15, 1.5, -1.9); SC.add(lampL);
  const shelf = new THREE.Group(); shelf.position.set(2.3, 0, -2.35); SC.add(shelf); mesh(BX(1.5, 2.1, 0.35), M(0x6a4a32, 0.6), 0, 1.05, 0, shelf); { const r = rng(31); for (let s = 0; s < 4; s++) { let x = -0.65; while (x < 0.6) { const bw = 0.05 + r() * 0.07, bh = 0.28 + r() * 0.14; mesh(BX(bw, bh, 0.25), M([0xc0392b, 0x2e86de, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe8e8e8][Math.floor(r() * 6)], 0.7), x + bw / 2, 0.15 + s * 0.5 + bh / 2, 0.06, shelf); x += bw + 0.01; } } }
  const plant = new THREE.Group(); plant.position.set(-2.8, 0, -2.0); SC.add(plant); mesh(CY(0.22, 0.17, 0.42, 16), M(0xd87a4a, 0.8), 0, 0.21, 0, plant); const LEAVES = []; for (let i = 0; i < 9; i++) { const l = new THREE.Group(); l.position.y = 0.4; l.rotation.set(0.5 + 0.3 * Math.sin(i), i * 0.7, 0); plant.add(l); mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(0.5, 1.6, 0.18).translate(0, 0.25, 0), M(0x3f8a3a, 0.7), 0, 0, 0, l); LEAVES.push(l); }
  const frames = []; [[-2.2, 1.9, 0x5ab0ff], [-1.7, 1.55, 0xffd23f], [1.85, 2.35, 0xff6a8a]].forEach(([x, y, c], i) => { const f = mesh(BX(0.36, 0.44, 0.04), M(0x2a2a2a, 0.5), x, y, -RD + 0.1, SC); const p = mesh(new THREE.PlaneGeometry(0.28, 0.36), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), 0, 0, 0.025, f); frames.push(f); });
  const clock = mesh(CY(0.2, 0.2, 0.04, 24).rotateX(Math.PI / 2), M(0xf4f4f4, 0.5), 2.0, 2.0, -2.5, SC);
  const curtains = [-1, 1].map(s => { const c = new THREE.Group(); c.position.set(s * 1.45, 2.35, -RD + 0.18); SC.add(c); const cm = mesh(new THREE.PlaneGeometry(0.6, 2.1, 1, 8).translate(0, -1.05, 0), new THREE.MeshStandardMaterial({ color: 0xc84a3a, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, c); return c; });
  // outside the window: the storm street (backdrop) + debris streaming past
  const outT = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3a5a'); gr.addColorStop(0.6, '#5a6a88'); gr.addColorStop(1, '#3a4a40'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(6); for (let i = 0; i < 9; i++) { const x = i * 120 + r() * 40; g.fillStyle = ['#c8b898', '#a8b8c8', '#d8c0b0'][i % 3]; g.fillRect(x, 260, 100, 200); g.fillStyle = '#4a3a3a'; g.beginPath(); g.moveTo(x - 10, 260); g.lineTo(x + 50, 200); g.lineTo(x + 110, 260); g.fill(); g.fillStyle = '#ffd890'; g.fillRect(x + 20, 300, 20, 24); g.fillRect(x + 60, 300, 20, 24); } });
  const outP = mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshBasicMaterial({ map: outT, fog: false }), 0, 3, -14, SC); outP.castShadow = false;
  const debC = makeFlow(SC, { n: 180, geo: new THREE.PlaneGeometry(0.2, 0.26), mat: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), colors: [0xf4f4f4, 0xd8a040, 0x6aa84c, 0xff6a4a], box: [-16, 16, 0.5, 14, -12, -4], seed: 17, wob: 0.6, lift: 6, size: p => 0.6 + p });
  const debC2 = makeFlow(SC, { n: 200, geo: new THREE.PlaneGeometry(0.16, 0.2), mat: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), colors: [0xf4f4f4, 0xe8a040, 0xd8c8a8], box: [-14, 14, 3.2, 30, -8, 8], seed: 19, wob: 0.8, lift: 14, size: p => 0.6 + p });
  const streakC = makeFlow(SC, { n: 160, geo: BX(1, 0.03, 0.03), mat: streakM(), box: [-30, 30, 4, 60, -30, 20], seed: 23, wob: 0.2, streak: w => clamp(w / 20, 0.5, 9) });
  const cloudC = mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ map: cloudT.clone(), transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false, depthWrite: false }), 0, 120, 0, SC); cloudC.rotation.x = Math.PI / 2; cloudC.castShadow = false; cloudC.material.map.wrapS = cloudC.material.map.wrapT = THREE.RepeatWrapping; cloudC.material.map.repeat.set(3, 3);
  // the basement stairs (going down toward +z from the opening) + the open hatch door
  for (let k = 0; k < 9; k++) mesh(BX(SX1 - SX0 - 0.05, 0.08, 0.26), M(0x8a6040, 0.7), (SX0 + SX1) / 2, -0.28 - k * 0.27, SZ0 + 0.12 + k * 0.23, SC);
  for (const x of [SX0, SX1]) mesh(BX(0.08, 3.0, SZ1 - SZ0 + 1.6), M(0xcfc8bd, 0.9), x, -1.5, (SZ0 + SZ1) / 2 + 0.8, SC);
  mesh(BX(SX1 - SX0, 3.0, 0.08), M(0xcfc8bd, 0.9), (SX0 + SX1) / 2, -1.5, SZ0 - 0.04, SC); mesh(BX(3, 0.1, 3), M(0x7a7a7a, 0.9), (SX0 + SX1) / 2, -2.75, SZ1 + 0.6, SC);
  { // lived-in basement stairwell: coats on hooks, a shelf with paint cans + jars, boxes, a broom, a photo, a bare bulb
    const sw = new THREE.MeshStandardMaterial({ map: wallT, color: 0xd8d0c0, roughness: 0.9 }); for (const x of [SX0 + 0.045, SX1 - 0.045]) mesh(BX(0.01, 2.9, SZ1 - SZ0 + 1.5), sw, x, -1.5, (SZ0 + SZ1) / 2 + 0.75, SC);
    [[0x8a3a3a, SZ0 + 0.5], [0x3a5a8a, SZ0 + 0.85], [0x5a6a3a, SZ0 + 1.2]].forEach(([c, z], i) => { mesh(CY(0.015, 0.015, 0.1, 6).rotateZ(Math.PI / 2), M(0x999999, 0.3, 0.8), SX1 - 0.1, -0.55, z, SC); const co = mesh(RB(0.1, 0.75, 0.32, 0.05), M(c, 0.85), SX1 - 0.13, -0.98 - i * 0.05, z, SC); co.rotation.x = 0.05 * i; });
    mesh(BX(0.22, 0.03, 1.0), M(0x7a5232, 0.6), SX0 + 0.13, -1.55, SZ0 + 1.55, SC); const r = rng(55); for (let k = 0; k < 6; k++) { const z = SZ0 + 1.15 + k * 0.15; if (k % 2) mesh(CY(0.05, 0.05, 0.12, 12), M([0xc0392b, 0x2e86de, 0xf1c40f][k % 3], 0.4, 0.5), SX0 + 0.13, -1.47, z, SC); else mesh(CY(0.04, 0.04, 0.15, 10), new THREE.MeshPhysicalMaterial({ color: 0xffb040, roughness: 0.1, transmission: 0.3, transparent: true, opacity: 0.85 }), SX0 + 0.13, -1.46, z, SC); }
    mesh(BX(0.02, 0.32, 0.26), M(0x2a2a2a, 0.5), SX0 + 0.06, -0.85, SZ0 + 1.6, SC); mesh(new THREE.PlaneGeometry(0.22, 0.28), M(0x7ac0e8, 0.6), SX0 + 0.075, -0.85, SZ0 + 1.6, SC).rotation.y = Math.PI / 2;
    for (const [x, y, z, w, h] of [[SX0 + 0.35, -2.5, SZ1 + 1.0, 0.5, 0.4], [SX0 + 0.35, -2.1, SZ1 + 1.05, 0.42, 0.36], [SX1 - 0.35, -2.5, SZ1 + 1.2, 0.5, 0.45]]) mesh(RB(w, h, w * 0.9, 0.02), M(0xc8a070, 0.9), x, y, z, SC);
    const br = mesh(CY(0.015, 0.015, 1.3, 6), M(0xb08050, 0.6), SX1 - 0.15, -1.9, SZ0 + 2.1, SC); br.rotation.x = 0.25; mesh(RB(0.25, 0.18, 0.06, 0.02), M(0xd8c070, 0.9), SX1 - 0.15, -2.55, SZ0 + 2.25, SC);
    mesh(CY(0.01, 0.01, 0.35, 4), M(0x222222, 0.5), (SX0 + SX1) / 2 - 0.5, -0.2, SZ0 + 2.6, SC); const bb = mesh(SP(0.06, 10, 8), emis(0xfff0c0, 2.5), (SX0 + SX1) / 2 - 0.5, -0.42, SZ0 + 2.6, SC); bb.castShadow = false; }
  const bulbS = new THREE.PointLight(0xffd8a0, 1.4, 5, 1.5); bulbS.position.set((SX0 + SX1) / 2 - 0.5, -1.0, SZ0 + 2.6); SC.add(bulbS);
  const hatch = new THREE.Group(); hatch.position.set(SX0, 0, (SZ0 + SZ1) / 2); SC.add(hatch); mesh(BX(0.06, 1.4, SZ1 - SZ0), M(0x7a5232, 0.6), -0.03, 0.7, 0, hatch); hatch.rotation.z = 0.12;
  // flying things overhead (hour 50): cars, sheds, trees crossing the sky - nobody in them
  const FLY = []; { const r = rng(41); const mk = [() => makeCar([0xc0392b, 0x2e86de, 0xf1c40f, 0xe8e8e8][Math.floor(r() * 4)]), () => { const g = new THREE.Group(); mesh(BX(2.4, 2, 2), M(0xb89a6a, 0.8), 0, 1, 0, g); const rf = mesh(new THREE.ConeGeometry(1.9, 0.9, 4), M(0x7a3b2e, 0.8), 0, 2.45, 0, g); rf.rotation.y = Math.PI / 4; return g; }, () => { const g = new THREE.Group(); mesh(CY(0.2, 0.3, 3, 8), M(0x6b4a32, 0.9), 0, 1.5, 0, g); for (let i = 0; i < 5; i++) mesh(new THREE.IcosahedronGeometry(1.1, 1), M([0x4f8f3a, 0x5fa043][i % 2], 0.85), (r() - 0.5) * 1.5, 3.4 + r(), (r() - 0.5) * 1.5, g); return g; }];
    for (let i = 0; i < 12; i++) { const g = mk[i % 3](); g.scale.setScalar(1.7); SC.add(g); const y = 11 + r() * 12; FLY.push({ g, y, z: SZ0 - 0.25 * y + (r() - 0.5) * 4, t0: T.l7 + 1.25 + i * 0.16 + r() * 0.1, sp: 38 + r() * 20, rot: [r() * 4, r() * 3, r() * 5] }); } }
  const flashC = new THREE.DirectionalLight(0xdfe8ff, 0); flashC.position.set(-10, 40, 10); SC.add(flashC);

  // ================= E: EARTH FROM SPACE, one storm over the whole planet =================
  const SE = new THREE.Scene(); SE.background = new THREE.Color(0x01020a); const RE = 100;
  const stE = stars(THREE, 9000, 20000, 5); stE.material.size = 3.2; stE.material.map = soft; stE.material.transparent = true; stE.material.depthWrite = false; SE.add(stE);
  SE.add(new THREE.HemisphereLight(0x8ab0ff, 0x101420, 0.9)); const sunE = new THREE.DirectionalLight(0xfff4e0, 2.8); sunE.position.set(-220, 140, 380); SE.add(sunE);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/assets/earth_atmos_2048.jpg'; }); // three.js examples texture (MIT), NASA Blue Marble based
  const earthTex = new THREE.Texture(img); earthTex.colorSpace = THREE.SRGBColorSpace; earthTex.needsUpdate = true;
  const earthG = new THREE.Group(); SE.add(earthG); const earth = mesh(new THREE.SphereGeometry(RE, 128, 64), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.85 }), 0, 0, 0, earthG);
  const sph = (lat, lon) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return V3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); }; // three.js sphere uv mapping
  const EYE_LAT = 28, EYE_LON = -40; const eyeDir = sph(EYE_LAT, EYE_LON).normalize();
  // storm clouds: one giant spiral centred on the eye + jet bands everywhere else (computed per pixel on an equirectangular canvas)
  function stormCanvas(seed, armK, fadeR) { const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const id = g.createImageData(w, h); const r = rng(seed); const nz = Array.from({ length: 64 * 32 }, () => r());
    const N = (u, v) => { const x = u * 64, y = v * 32, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; const a = nz[(j % 32) * 64 + (i % 64)], b = nz[(j % 32) * 64 + ((i + 1) % 64)], cc = nz[((j + 1) % 32) * 64 + (i % 64)], d = nz[((j + 1) % 32) * 64 + ((i + 1) % 64)]; return lerp(lerp(a, b, fx), lerp(cc, d, fx), fy); };
    const e = eyeDir; for (let y = 0; y < h; y++) { const lat = 90 - (y + 0.5) / h * 180; for (let x = 0; x < w; x++) { const lon = (x + 0.5) / w * 360 - 180; const p = sph(lat, lon); const cosd = clamp(p.dot(e), -1, 1), dist = Math.acos(cosd);
      const t1 = V3(0, 1, 0).cross(e).normalize(), t2 = e.clone().cross(t1); const q = p.clone().addScaledVector(e, -cosd); const az = Math.atan2(q.dot(t2), q.dot(t1));
      const n1 = N(x / w * 3, y / h * 3) * 0.6 + N(x / w * 9, y / h * 9) * 0.4; const arm = 0.5 + 0.5 * Math.cos(armK * az + 7.5 * Math.log(dist + 0.06) + n1 * 2.2);
      const sp = Math.pow(arm, 1.6) * (dist < 0.045 ? 0.05 : 1) * (1 - smooth(fadeR * 0.7, fadeR, dist)); const band = Math.pow(0.5 + 0.5 * Math.sin(lat * 0.35 + Math.sin(lon * 0.05 + n1 * 3) * 1.6 + n1 * 4), 2.2);
      let a = Math.max(sp, band * smooth(fadeR * 0.55, fadeR, dist) * 0.85) * (0.75 + 0.35 * n1); a = clamp(a * 1.25); const k = (y * w + x) * 4; const s = 225 + 30 * n1; id.data[k] = s; id.data[k + 1] = s + 4; id.data[k + 2] = 255; id.data[k + 3] = a * 255; } }
    g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const stormA = mesh(new THREE.SphereGeometry(RE * 1.012, 128, 64), new THREE.MeshStandardMaterial({ map: stormCanvas(8, 3, 1.5), transparent: true, roughness: 1, depthWrite: false }), 0, 0, 0, earthG);
  const stormB = mesh(new THREE.SphereGeometry(RE * 1.022, 128, 64), new THREE.MeshStandardMaterial({ map: stormCanvas(19, 2, 1.25), transparent: true, opacity: 0.6, roughness: 1, depthWrite: false }), 0, 0, 0, earthG);
  stormA.material.color.set(0xd4dcea); stormB.material.color.set(0xc8d2e4);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.035, 96, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(0.45,0.7,1.0,1.0)*f*1.9; }` })); SE.add(atm);
  const boltE = [0, 1, 2, 3, 4].map(() => { const s = new THREE.Sprite(glowMat(0xcfe0ff, 0)); s.scale.setScalar(14); SE.add(s); return s; });
  const camE = new THREE.PerspectiveCamera(40, W / H, 0.05, 50000);
  // clouds torn off the planet into space (final reveal): particles spiralling out from the storm tops
  const NTR = 4000, tornG = new THREE.BufferGeometry(); tornG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NTR * 3), 3)); const tornM = new THREE.PointsMaterial({ map: soft, color: 0xe8f0ff, size: 5.0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); const torn = new THREE.Points(tornG, tornM); torn.frustumCulled = false; SE.add(torn);
  const EYW = V3(0.18, 0.2, 1).normalize(); const TRN = Array.from({ length: NTR }, (_, i) => { const r = rng(i * 13 + 5); const d = V3(r() - 0.5, r() - 0.5, r() - 0.5); d.addScaledVector(EYW, -d.dot(EYW)).normalize().addScaledVector(EYW, (r() - 0.5) * 0.45).normalize(); return { d, p: r() }; });
  const camB = new THREE.PerspectiveCamera(50, W / H, 0.1, 3000), camC = new THREE.PerspectiveCamera(50, W / H, 0.05, 3000);
  // face the eye toward +z once (fixed), spin the storm around the eye axis
  earthG.quaternion.setFromUnitVectors(eyeDir, V3(0.18, 0.2, 1).normalize());

  // ---------- counter: HOUR -> WIND = 10 x HOUR ----------
  const HK = [[RW, 1], [T.l2 - 0.3, 1.9], [T.l2 + 0.3, 2], [T.l3 - 0.3, 2.9], [T.l3 + 0.35, 6], [T.l4 - 0.3, 6.9], [T.l4 + 0.35, 9], [T.l5 - 0.3, 9.9], [T.l5 + 0.4, 12], [T.l5 + 2.6, 12.9], [T.l6, 13.6], [T.l6 + 0.5, 26], [T.l6 + 2.4, 26.9], [T.l7, 28], [T.l7 + 0.6, 50], [T.l7 + 2.6, 50.9], [T.l8, 56], [T.l8 + 0.8, 124], [T.l8 + 2.6, 124.9], [T.l9, 132], [T.l9 + 0.9, 250], [T.l9 + 2.6, 251], [TOT, 258]];
  function hourAt(tt) { if (tt <= RW) return 1; for (let i = 0; i < HK.length - 1; i++) { const [a, ha] = HK[i], [b, hb] = HK[i + 1]; if (tt < b) { const u = (tt - a) / (b - a); return hb / ha > 1.5 ? Math.exp(lerp(Math.log(ha), Math.log(hb), easeOut(u))) : lerp(ha, hb, u); } } return 258; }
  // the wind's travelled distance (visual), integrated numerically so debris moves consistently (and runs backwards in the rewind)
  const visSpeed = w => Math.min(34, 1.2 + w / 3.6 * 0.75);
  function distAt(tt) { let D = 0; const dt = 0.02; for (let s = 0; s < tt; s += dt) D += visSpeed(hourAt(s) * 10) * Math.min(dt, tt - s); return D; }

  // ---------- frame 0 / rewind / timeline ----------
  let FIRST = false;
  function update(tv0) { let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.02 + tv0; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.02 + HOLD, RW, Math.pow(u, 0.6)); } else tt = tv0;
    if (!FIRST) { FIRST = true; updateS(tt); } const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; } return out; }

  function updateS(tt) {
    const out = { tt, env: 0.35, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.4, bloomThreshold: 0.85, bloomRadius: 0.5, vignette: 0.3, dof: 0 };
    const hr = hourAt(tt), w = hr * 10, D = distAt(tt);
    const loc = tt < T.l5 ? 'A' : tt < T.l6 ? 'B' : tt < T.l8 ? 'C' : tt < SPACE ? 'B2' : 'E';
    let mm = 'neutral', pos, look, fov = 50, focus = P.head, S = SA, cam = camA, pf = 1.2, handheld = 0.6;
    stand(P); WHISK.forEach(o => o.visible = true); P.group.rotation.x = 0; MC.headPivot.rotation.set(0, 0, 0); mit.rotation.set(0, 0, 0); mit.position.set(0, 0, 0); mit.scale.setScalar(0.85); mit.visible = true; PH.visible = true; catStill();
    const gust = 0.5 + 0.5 * Math.sin(tt * 2.3) * Math.sin(tt * 0.7 + 1);
    if (loc === 'A') {
      // ---- light: golden afternoon that greys over as the wind builds ----
      const gray = smooth(8, 13.5, tt); U.zen.value.copy(zen0).lerp(new THREE.Color(0x3a4a6a), gray); U.hor.value.copy(hor0).lerp(new THREE.Color(0x9aa0a8), gray); SA.fog.color.copy(fog0).lerp(new THREE.Color(0x8a909a), gray); kitSun.intensity = lerp(3.0, 1.6, gray); kitHemi.intensity = lerp(0.55, 0.75, gray);
      // trees bend with the wind (about their base), the ripped tree
      TREES.forEach((g, i) => { if (g === RIPT && tt > RIP) return; const b = clamp(0.004 * w + 0.01, 0, 0.32) * (0.7 + 0.3 * Math.sin(tt * (2.2 + i * 0.3) + i)) + 0.02 * Math.sin(tt * 5 + i); g.rotation.set(0, 0, -b); g.position.copy(g.userData.p); });
      RIPT.visible = true; rootBall.visible = hole.visible = tt > RIP;
      if (tt > RIP) { const u = clamp((tt - RIP) / 0.7), k = Math.max(0, tt - RIP - 0.5); RIPT.rotation.set(0.1 * k, 0, -lerp(0.3, 1.45, easeInOut(u)) - 1.6 * k * k); RIPT.position.set(RIPT.userData.p.x + 3 * u + 9 * k * k, 0.2 + 1.6 * u + 2 * k, RIPT.userData.p.z + 1.8 * k); }
      CARS.forEach((c, i) => { c.rotation.z = (w > 60 ? 0.02 + 0.03 * gust : 0) * Math.sin(tt * 7 + i); });
      BINS.forEach((b, i) => { const t0 = T.l3 + 0.3 + i * 0.5; if (tt < t0) { b.position.copy(b.userData.p); b.rotation.set(0, 0, 0); return; } const k = tt - t0; b.rotation.set(0, 0, -Math.min(1.57, k * 6) - k * 7); b.position.set(b.userData.p.x + 5 * k * k + 2 * k, 0.3 + 0.08 * Math.abs(Math.sin(k * 7)), b.userData.p.z + lerp(0, 2.6, clamp(k)) ); });
      canopy.rotation.set(0, 0, -clamp(w / 90, 0, 0.9) * (0.8 + 0.2 * gust)); if (tt > T.l3 + 1.0) { const k = tt - T.l3 - 1.0; umb.rotation.z = -Math.min(1.4, k * 3); umb.position.set(-12.5 + 6 * k * k, Math.min(14, k * 5), 4.6 - 2 * k); } else { umb.rotation.z = 0; umb.position.set(-12.5, 0, 4.6); }
      SHIRTS.forEach((s, i) => { s.rotation.set(0, 0, clamp(w / 70, 0.05, 1.5) * (0.9 + 0.15 * Math.sin(tt * 9 + i))); s.visible = !(tt > T.l4 + i * 0.3 - 0.4); });
      leavesA.update(D, tt, w, clamp(0.15 + w / 60)); papersA.update(D, tt, w, clamp(w / 50)); streaksA.update(D * 1.6, tt, w, clamp(w / 70)); streaksA.im.material.opacity = 0.18 + 0.2 * clamp(w / 90);
      // ---- you + the kite ----
      let hx = HX, hz = HZ, yaw = 0.9, lean = 0; const kiteOn = tt < LET + 1.6; kite.visible = kLine.visible = kiteOn;
      if (tt < T.l3) { PH.position.set(hx, 0, hz); PH.rotation.y = yaw; P.armR.rotation.set(-1.5 - 0.4 * smooth(T.l2, T.l2 + 0.6, tt), 0, 0.2); P.armR.userData.low.rotation.x = -0.75; P.armL.rotation.set(-1.0, 0, -0.2); P.armL.userData.low.rotation.x = -0.9; }
      else if (tt < T.l4 + 1.2) { const u = clamp((tt - T.l3) / (T.l4 + 1.2 - T.l3)); hx = lerp(HX, 4.6, Math.pow(u, 1.4)); yaw = lerp(1.2, 1.57, u); lean = -0.42 - 0.08 * gust; PH.position.set(hx, 0, hz); PH.rotation.y = yaw; P.group.rotation.x = lean;
        P.armR.rotation.set(-2.2, 0, 0.15); P.armL.rotation.set(-2.1, 0, -0.15); P.armR.userData.low.rotation.x = -0.95 - 0.2 * Math.sin(tt * 9); P.armL.userData.low.rotation.x = -1.05 + 0.2 * Math.sin(tt * 9); P.legL.rotation.x = 0.75 + 0.2 * Math.sin(tt * 14); P.legR.rotation.x = 0.3 - 0.2 * Math.sin(tt * 14); P.legL.userData.low.rotation.x = 0.45 + 0.2 * Math.max(0, Math.sin(tt * 14)); P.legR.userData.low.rotation.x = 0.8; P.headPivot.rotation.z = 0.12 * Math.sin(tt * 7); P.headPivot.rotation.x = 0.25; }
      else { const u = clamp((tt - (T.l4 + 1.2)) / (T.l5 - 0.1 - (T.l4 + 1.2))); const p1 = V3(4.6, 0, HZ), p2 = V3(0.2, 0, 7.6), p3 = V3(0.0, 0, 4.7); const q = u < 0.55 ? p1.clone().lerp(p2, u / 0.55) : p2.clone().lerp(p3, (u - 0.55) / 0.45); hx = q.x; hz = q.z; yaw = u < 0.55 ? -1.57 : Math.PI; PH.position.set(hx, 0, hz); PH.rotation.y = yaw; P.group.rotation.x = 0.35; walk(P, tt, 1.2, 15); P.armR.rotation.x -= 0.6; }
      // the kite
      const hp = hand(P, 'R'); let kp;
      if (tt < T.l2) { const f = Math.abs(Math.sin(tt * 2.2)); kp = V3(hx + 1.6 + 0.3 * Math.sin(tt * 3), 0.25 + 1.2 * f, hz - 0.4); kite.rotation.set(0.2 + 0.9 * (1 - f), 1.2, Math.sin(tt * 4) * 0.8); }
      else { const up = easeOut(clamp((tt - T.l2) / 1.4)); const sp = smooth(T.l3, T.l3 + 1.0, tt); kp = V3(hx + lerp(1.6, 3.0, up) + 3.5 * sp + 0.5 * Math.sin(tt * 1.7), lerp(1.0, 9.0, up) + 0.6 * Math.sin(tt * 2.6), hz - lerp(0.4, 6.0, up) + 3.5 * sp); kite.rotation.set(-0.3, 1.2 + 0.2 * Math.sin(tt * 2), 0.4 * Math.sin(tt * 3.1)); }
      if (tt > LET) { const k = tt - LET; kp.add(V3(12 * k * k + 5 * k, 6 * k * k, -2 * k)); }
      kite.position.copy(kp); kite.lookAt(camA.position); kite.rotateZ(0.4 * Math.sin(tt * 3.1));
      tailBows.forEach((b, i) => { b.position.set(0.0 - 0.12 * Math.sin(tt * 8 + i), -0.8 - i * 0.2, 0); b.rotation.z = Math.sin(tt * 9 + i) * 0.6; });
      if (tt < LET) lineBetween(hp, kp.clone().add(V3(0, -0.05, 0))); else kLine.visible = false;
      // Mittens: beside you, then chasing you, then running for the door
      let cx = hx - 0.8, cz = hz + 0.35, cyaw = 0.6; if (tt >= T.l3 && tt < T.l4 + 1.2) { const k = smooth(T.l3, T.l3 + 0.6, tt); cx = lerp(HX - 0.8, hx - 1.3, k); cyaw = 1.57; } else if (tt >= T.l4 + 1.2) { cx = hx + (yaw === Math.PI ? 0.2 : -1.0); cz = hz - (yaw === Math.PI ? 0.9 : -0.3); cyaw = yaw === Math.PI ? Math.PI : -1.57; }
      mit.position.set(cx, 0, cz); mit.rotation.y = cyaw; if (tt >= T.l3 || tt >= T.l4 + 1.2) catRun(tt, 1);
      // expressions + camera
      const lookAtP = (x, y, z) => { PH.updateMatrixWorld(true); const hpos = P.head.getWorldPosition(V3()); const d = V3(x, y, z).sub(hpos); const yw = Math.atan2(d.x, d.z) - PH.rotation.y; P.headPivot.rotation.y = clamp(yw, -1.1, 1.1); P.headPivot.rotation.x = -clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.9) * 0.8; };
      if (tt < T.l2) { const u = clamp((tt - RW) / (T.l2 - RW)), ue = easeInOut(u); pos = V3(HX + lerp(3.4, 2.0, ue), lerp(1.8, 1.45, ue), HZ + lerp(5.0, 3.0, ue)); P.head.getWorldPosition(tv); look = tv.clone().add(V3(0.35, -0.6, 0)); fov = 46; lookAtP(kp.x, kp.y, kp.z); setFace(P, { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0.6, -0.3] }); mm = 'unimpressed'; out.dof = 0.12; out.focusY = 0.56; out.focusH = 0.24; }
      else if (tt < T.l3) { const u = clamp((tt - T.l2) / (T.l3 - T.l2)), ue = easeInOut(u); pos = V3(HX + lerp(2.0, 0.9, ue), lerp(1.45, 1.2, ue), HZ + lerp(3.0, 6.2, ue)); look = P.head.getWorldPosition(V3()).add(V3(0, -0.45, 0)).lerp(V3(HX + 0.4, 2.6, HZ - 2), 0.75 * easeInOut(clamp(u * 1.4))); fov = lerp(46, 62, ue); lookAtP(kp.x, kp.y, kp.z); setFace(P, { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0.5, 0.8] }); mm = 'happy'; handheld = 0.7; }
      else if (tt < T.l4) { const u = clamp((tt - T.l3) / (T.l4 - T.l3)); const hpos = P.head.getWorldPosition(V3()); pos = V3(hx + 2.4, 1.25, hz + 3.0 - 0.5 * u); look = hpos.clone().add(V3(0.3, -0.35, 0)); fov = 54; const z = smooth(T.l3 + 0.8, T.l3 + 1.0, tt) * (1 - smooth(T.l3 + 1.6, T.l3 + 1.9, tt)); if (z > 0) { pos.lerp(hpos.clone().add(V3(0.8, 0.0, 1.1)), 0.75 * z); look = hpos.clone().lerp(look, 1 - z); fov = lerp(52, 34, z); } setFace(P, { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.6, look: [0.3, 0.2] }); mm = 'shock'; handheld = 1.1; out.shake = 0.01 * gust; }
      else { const u = clamp((tt - T.l4) / (T.l5 - T.l4)), ue = easeInOut(u); const hpos = P.head.getWorldPosition(V3()); pos = V3(lerp(0.5, -2.6, ue), lerp(2.6, 2.0, ue), lerp(18.5, 13.2, ue)); look = V3(lerp(7.5, hpos.x, smooth(0.3, 0.6, u)), lerp(2.6, 0.9, smooth(0.3, 0.6, u)), lerp(6.0, hpos.z, smooth(0.3, 0.6, u))); fov = lerp(60, 46, ue); focus = tt < LET ? RIPT : P.head; if (tt < LET) lookAtP(RIPT.position.x, 2, RIPT.position.z); setFace(P, { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.5 }); mm = 'scared'; handheld = 1.2; out.shake = 0.015 * gust; }
      if (tt > T.l4 + 1.8 && hz < 5.0) { PH.visible = hz > 4.8; }
      S = SA; cam = camA; out.env = 0.4; out.bloom = 0.35; out.bloomThreshold = 0.9;
      if (PH.parent !== SA) SA.add(PH); if (mit.parent !== SA) SA.add(mit); if (faceL.parent !== SA) SA.add(faceL);
    } else if (loc === 'B' || loc === 'B2') { // ---- THE CITY: hurricane in every city at once; later the windows burst at the speed of sound ----
      S = SB; cam = camB; PH.visible = false; mit.visible = false; focus = null; pf = null;
      const lt = [15.0, 17.1, 27.4, 29.0].some(a => tt > a && tt < a + 0.12) ? 1 : 0; hemiB.intensity = 0.9 + 2.2 * lt; out.flash = lt * 0.18;
      AWN.forEach(o => { if (tt < o.tear) { o.a.position.copy(o.p); o.a.rotation.x = 0; o.am.rotation.x = 0.3 - clamp(w / 200, 0, 0.7) * (0.6 + 0.4 * Math.sin(tt * 11 + o.ph)); } else { const k = tt - o.tear; o.a.position.set(o.p.x + 14 * k * k + 4 * k, o.p.y + 5 * k, o.p.z); o.am.rotation.x = k * 7; } });
      SIGNS.forEach(o => { o.sg.rotation.x = clamp(w / 150, 0, 1.2) * (0.7 + 0.3 * Math.sin(tt * 8 + o.ph)); });
      TL.forEach((o, i) => { o.box.rotation.x = clamp(w / 160, 0, 1.0) * Math.sin(tt * 5 + i) * 0.6 + clamp(w / 200, 0, 0.8); });
      CARB.forEach(o => { const k = Math.max(0, tt - o.t0); o.g.position.set(o.x + (loc === 'B2' ? 200 : 3.5 * k * k), 0, o.z); o.g.rotation.set(0, Math.PI / 2 + 0.15 * k * k, 0.02 * Math.sin(tt * 9)); o.g.visible = loc === 'B'; });
      if (tt < BILLT) { panel.position.set(0, 9.2, 0); panel.rotation.set(-0.04 * Math.sin(tt * 6), 0, 0.02 * Math.sin(tt * 9)); } else { const k = tt - BILLT; panel.position.set(12 * k * k + 3 * k, 9.2 + 4 * k, 1.5 * k); panel.rotation.set(-k * 1.4, k * 0.8, -k * 2.0); } bill.visible = loc === 'B';
      rainB.update(D * 1.3, tt, w, 1); debB.update(D, tt, w, clamp(w / 160), 0); streakB.update(D * 1.8, tt, w, 1); streakB.im.material.opacity = 0.28;
      // window burst
      const bursting = loc === 'B2'; TOW.forEach(o => { const bt = burstAt(o); o.m.emissiveIntensity = bursting && tt > bt ? lerp(0.55, 0.05, smooth(bt, bt + 0.3, tt)) : 0.55; });
      shards.material.opacity = bursting ? 0.9 : 0; if (bursting) { const a = shG.attributes.position.array; for (let i = 0; i < NSH; i++) { const s = SHD[i], o = s.o, bt = burstAt(o), k = Math.max(0, tt - bt); const fz = o.z - o.side * o.d / 2; a[i * 3] = o.x + s.fx + (k > 0 ? s.v * k + 6 * k * k : 0); a[i * 3 + 1] = k > 0 ? Math.max(0.2, s.y + s.up * k - 4.9 * k * k * 0.3) : -50; a[i * 3 + 2] = fz - o.side * (k > 0 ? 2 + 3 * k : 0); } shG.attributes.position.needsUpdate = true; }
      RINGS.forEach((m, k) => { const t0 = T.l8 + 0.6 + k * 0.9, u = tt - t0; m.visible = bursting && u > 0 && u < 1.6; if (m.visible) { m.scale.setScalar(5 + u * 90); m.material.opacity = 0.55 * (1 - u / 1.6); m.position.set(-20 + k * 30, 25, 0); } });
      cloudB.material.map.offset.x = -D * 0.0006;
      if (loc === 'B') { const u = clamp((tt - T.l5) / (T.l6 - T.l5)), ue = easeInOut(u); pos = V3(lerp(-14, -5, ue), lerp(1.6, 2.4, ue), lerp(3.5, 1.5, ue)); look = V3(lerp(12, 20, ue), lerp(5, 7, ue), lerp(-5.5, -8, ue)); fov = lerp(58, 52, ue); handheld = 1.4; out.shake = 0.012 + 0.01 * gust; focus = null; }
      else { const u = clamp((tt - T.l8) / (SPACE - T.l8)), ue = easeInOut(u); pos = V3(lerp(-60, -40, ue), lerp(8, 150, Math.pow(ue, 1.3)), lerp(60, 110, ue)); look = V3(lerp(10, 20, ue), lerp(25, 30, ue), lerp(0, -10, ue)); fov = lerp(55, 68, ue); handheld = 0.9; out.shake = 0.02 * (1 - ue); focus = null; out.flash = Math.max(out.flash || 0, smooth(SPACE - 0.35, SPACE, tt) * 0.9); }
      out.env = 0.25; out.bloom = 0.6; out.bloomThreshold = 0.75; out.bloomRadius = 0.55; out.exposure = 1.05; out.sat = 1.2; out.vignette = 0.4;
    } else if (loc === 'C') { // ---- YOUR LIVING ROOM: the roof leaves; Mittens' stare; the basement stairs, cars flying overhead ----
      S = SC; cam = camC; if (PH.parent !== SC) SC.add(PH); if (mit.parent !== SC) SC.add(mit); if (faceL.parent !== SC) SC.add(faceL);
      drawTV(tt, w); const rk = clamp((tt - ROOF) / 1.6); const open = tt > ROOF;
      if (open) { const k = tt - ROOF; roofG.position.set(8 * k * k + 2 * k, 1.5 * k + 5 * k * k, 0); roofG.rotation.set(0, 0.1 * k, -0.35 * k * k - 0.15 * k); } else { roofG.position.set(0, 0.03 * Math.sin(tt * 30) * smooth(ROOF - 0.7, ROOF, tt), 0); roofG.rotation.set(0, 0, 0); }
      roofG.visible = tt < ROOF + 3.5; const sky = smooth(ROOF, ROOF + 0.8, tt); skyL.intensity = 1.6 * sky; hemiC.intensity = 0.35 + 0.6 * sky; lampL.intensity = 9 * (1 - 0.4 * sky) * (0.9 + 0.1 * Math.sin(tt * 37)); const lt = [20.2, 23.6, 25.2].some(a => tt > a && tt < a + 0.1) ? 1 : 0; flashC.intensity = 4 * lt * sky; out.flash = 0.15 * lt * sky;
      curtains.forEach((c, i) => { c.rotation.set(-clamp(0.2 + w / 200, 0, 1.3) * (0.8 + 0.2 * Math.sin(tt * 13 + i)), 0, 0); });
      LEAVES.forEach((l, i) => { l.rotation.z = 0.2 * Math.sin(tt * 9 + i) * sky + 0.5 * sky; });
      if (open) { const k = Math.max(0, tt - ROOF - 0.4); pizza.position.set(-0.2 + 5 * k * k, 0.46 + 3 * k * k + 1.2 * k, -2 * k); pizza.rotation.set(k * 3, k * 2, k * 4); lid.rotation.x = -1.3 - Math.min(1.2, k * 3); shade.position.y = 1.6 + (tt > ROOF + 1.1 ? 8 * (tt - ROOF - 1.1) ** 2 : 0); shade.position.x = tt > ROOF + 1.1 ? 10 * (tt - ROOF - 1.1) ** 2 : 0; frames.forEach((f, i) => { const kk = Math.max(0, tt - ROOF - 0.8 - i * 0.4); f.rotation.z = kk * 6; f.position.y = [1.9, 1.55, 2.35][i] + 5 * kk * kk; }); blanket.position.set(0.75 + 6 * k * k, 0.68 + 4 * k * k, 0.05); blanket.rotation.set(k * 2, 0, k * 3); }
      else { pizza.position.set(-0.2, 0.46, 0); pizza.rotation.set(0, 0, 0); lid.rotation.x = -1.3; shade.position.set(0, 1.6, 0); frames.forEach((f, i) => { f.rotation.z = 0; f.position.y = [1.9, 1.55, 2.35][i]; }); blanket.position.set(0.75, 0.68, 0.05); blanket.rotation.set(0, 0, 0.08); }
      debC.update(D, tt, w, clamp(0.3 + w / 300)); debC2.update(D, tt, w, open ? clamp((tt - ROOF) / 1.2) : 0); streakC.update(D * 1.6, tt, w, open ? 1 : 0); streakC.im.material.opacity = 0.25; cloudC.material.map.offset.x = -D * 0.0012;
      FLY.forEach(o => { const k = tt - o.t0; o.g.visible = k > 0 && k < 2.2; if (o.g.visible) { o.g.position.set(-38 + o.sp * k, o.y + Math.sin(k * 2) * 2, o.z); o.g.rotation.set(o.rot[0] * k, o.rot[1] * k, o.rot[2] * k); } });
      hatch.rotation.z = tt > T.l7 - 0.5 ? 1.0 + 0.15 * Math.sin(tt * 11) : 0.12;
      if (tt < T.l7 - 0.1) { // on the couch
        PH.position.set(-0.75, 0.02, -1.5); PH.rotation.y = 0; sitPose(P); mit.position.set(0.3, 0.6, -1.5); mit.rotation.y = -0.15; mit.scale.setScalar(0.8);
        if (tt < T.ST) { const u = clamp((tt - T.l6) / (T.ST - T.l6)), ue = easeInOut(u); const hpos = P.head.getWorldPosition(V3()); pos = V3(lerp(-0.3, -0.6, ue), lerp(1.35, 0.75, ue), lerp(1.9, 1.6, ue)); look = V3(lerp(-0.4, -0.5, ue), lerp(0.85, 1.9, smooth(0.35, 0.8, u)), lerp(-1.5, -1.9, ue)); fov = lerp(58, 74, ue); handheld = 0.8; out.shake = 0.015 * smooth(ROOF - 0.5, ROOF, tt);
          P.headPivot.rotation.x = -0.75 * smooth(ROOF - 0.2, ROOF + 0.4, tt); setFace(P, { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.5, look: [0, 1] }); MC.headPivot.rotation.x = -0.6 * smooth(ROOF, ROOF + 0.4, tt); mm = open ? 'shock' : 'annoyed'; P.armR.rotation.set(-0.5, 0, 0.3); P.armL.rotation.set(-1.4, 0, -0.5); P.armL.userData.low.rotation.x = -1.4; focus = P.head; }
        else { const u = clamp((tt - T.ST) / (STE - T.ST)); const cp = mit.position.clone(); mit.rotation.y = 0.0; pos = cp.clone().add(V3(0.0, 0.4, lerp(1.5, 0.85, easeInOut(u)))); look = cp.clone().add(V3(0.0, 0.34, 0.1)); fov = 34; focus = MC.headPivot; handheld = 0.15; out.dof = 0.22; out.focusY = 0.5; out.focusH = 0.18; mm = 'stare'; WHISK.forEach(o => o.visible = false); setFace(P, { brows: 'worried', eyes: 1.3, mouth: 'o', look: [0, 1] }); P.headPivot.rotation.x = -0.75; }
        if (tt > T.ST - 0.3 && tt < T.l7 - 0.1 && tt > STE) { pos = V3(-0.2, 0.9, 1.6); look = V3(0, 1.2, -1.5); fov = 60; }
      } else { // on the basement stairs, looking up through the open hatch, the roofless house and the sky
        const sx = (SX0 + SX1) / 2; PH.position.set(sx - 0.22, -1.08, SZ0 + 1.15); PH.position.y = -2.35; PH.position.z = SZ0 + 1.95; PH.rotation.y = Math.PI; P.legL.rotation.x = -0.5; P.legL.userData.low.rotation.x = 0.6; P.headPivot.rotation.x = -0.7; P.torso.rotation.x = -0.15; P.armR.rotation.set(-2.5, 0, 0.35); P.armR.userData.low.rotation.x = -1.6; P.legR.rotation.x = -0.35; P.legR.userData.low.rotation.x = 0.55; P.headPivot.rotation.z = 0.1 * Math.sin(tt * 6); P.armL.rotation.set(-1.2, 0, -0.5); P.armL.userData.low.rotation.x = -1.2;
        mit.position.set(sx + 0.38, -1.95, SZ0 + 1.6); mit.rotation.y = Math.PI; mit.scale.setScalar(0.8); MC.headPivot.rotation.x = -0.8;
        const SW = T.l7 + 1.55; if (tt < SW) { const u = clamp((tt - T.l7) / (SW - T.l7)), ue = easeInOut(u); pos = V3(sx + lerp(0.15, -0.05, ue), lerp(0.75, 0.55, ue), SZ0 + lerp(-0.3, -0.05, ue)); look = P.head.getWorldPosition(V3()).add(V3(0.15, -0.15, 0)); fov = lerp(62, 54, ue); handheld = 0.8; out.shake = 0.012 * gust; focus = P.head; }
        else { const u = clamp((tt - SW) / (T.l8 - SW)), ue = easeInOut(u); pos = V3(sx - 0.1, lerp(-1.2, -1.0, ue), SZ0 + 1.6); look = V3(sx + lerp(-1.5, 1.5, ue), 30, SZ0 - lerp(6, 9, ue)); fov = 74; handheld = 1.0; out.shake = 0.015 * gust; focus = null; PH.visible = false; mit.visible = false; }
        setFace(P, { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.4, look: [0, 1] }); mm = 'scared'; pf = 1.0; }
      out.env = 0.3; out.bloom = 0.5; out.bloomThreshold = 0.82; out.exposure = 1.08;
    } else { // ---- E: Earth from space: one storm wrapping the whole planet, spinning faster and faster ----
      S = SE; cam = camE; pf = null; PH.visible = false; mit.visible = false;
      const spin = 0.22 * tt + 0.012 * D + 0.18 * Math.max(0, tt - 33); stormA.quaternion.setFromAxisAngle(eyeDir, -spin); stormB.quaternion.setFromAxisAngle(eyeDir, -spin * 1.35 - 0.6);
      boltE.forEach((b, i) => { const ph = (tt * 1.7 + i * 0.37) % 1; b.material.opacity = ph < 0.06 ? 0.9 : 0; const d = sph(EYE_LAT + (i - 2) * 9, EYE_LON + Math.sin(i * 3) * 25).applyQuaternion(earthG.quaternion).multiplyScalar(RE * 1.03); b.position.copy(d); });
      const u = clamp((tt - SPACE) / (TOT - SPACE)), uo = (tt - SPACE) / (TOT - SPACE); const pull = 0.35 * u + 0.65 * easeOut(clamp((tt - SPACE) / 2.4)); const dist = lerp(RE * 2.0, RE * 3.0, pull) + RE * 0.5 * smooth(33.5, TOT, tt);
      const eyeW = V3(0.18, 0.2, 1).normalize(); const ax = V3(0, 1, 0); const dir = eyeW.clone().applyAxisAngle(ax, -0.35 + 0.5 * uo).applyAxisAngle(V3(1, 0, 0), -0.12 + 0.1 * Math.sin(uo * 2.5)); pos = dir.multiplyScalar(dist); look = eyeW.clone().multiplyScalar(RE * lerp(0.75, 0.55, pull)); fov = lerp(50, 44, pull); focus = stormB; handheld = 0.35;
      torn.visible = true; tornM.opacity = 0.85 * smooth(32.6, 34.2, tt); tornM.size = 5.0 + 3.0 * smooth(35.2, 37.8, tt); { const a = tornG.attributes.position.array; for (let i = 0; i < NTR; i++) { const q = TRN[i]; const ph = ((tt * 0.45 + q.p) % 1 + 1) % 1; const rr = RE * (1.0 + ph * (1.1 + 1.6 * smooth(35.2, 37.8, tt))); const v0 = q.d.clone().applyAxisAngle(eyeW, -(spin * 0.9 + ph * 1.6)); a[i * 3] = v0.x * rr; a[i * 3 + 1] = v0.y * rr; a[i * 3 + 2] = v0.z * rr; } tornG.attributes.position.needsUpdate = true; }
      out.env = 0; out.bloom = 0.5; out.bloomThreshold = 0.82; out.bloomRadius = 0.5; out.vignette = 0.35; out.sat = 1.15; out.exposure = lerp(0.72, 0.98, pull);
    }
    if (loc === 'A' || loc === 'C') { setCatFace(mit, mm, 0.55); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; cs.puff = 1.6; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1); life(P, tt, 0.3); }
    const hh = handheld * 0.03; pos = pos.clone().add(V3(hh * Math.sin(tt * 1.7) + hh * 0.5 * Math.sin(tt * 4.1), hh * Math.sin(tt * 2.3 + 1), hh * Math.sin(tt * 1.3 + 2)));
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    if (pf && PH.visible) { P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(pf)); faceL.intensity = 1.3; } else faceL.intensity = 0;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    out.scene = S; out.camera = cam; out.zoom = 0; out.focus = focus || undefined; out.loc = loc; out.space = S === SE; out.hour = hr; return out;
  }

  // ---------- HUD ----------
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function pill(ctx, s, x, y, fs = 46, bg = 'rgba(20,30,70,0.92)', fg = '#fff') { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 ${fs}px ${FONT}`; const w = ctx.measureText(s).width + 52; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - fs * 0.78, w, fs * 1.56, 20); ctx.fill(); ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore(); }
  const PLACE = [[0, 'YOUR STREET'], [T.l5, 'EVERY CITY'], [T.l6, 'YOUR HOUSE'], [T.l7, 'YOUR BASEMENT'], [T.l8, 'EVERY CITY'], [SPACE, 'EARTH']];
  const TAGS_OFF = [[T.l5 + 0.3, T.l6 - 0.3, 'HURRICANE FORCE', 'rgba(220,40,60,0.95)'], [T.l6 + 0.5, T.ST - 0.1, 'CATEGORY 5', 'rgba(220,40,60,0.95)'], [T.l7 + 0.6, T.l8 - 0.2, 'RECORD 486 \u2192 BEATEN', 'rgba(255,210,63,0.95)'], [T.l8 + 0.8, SPACE - 0.2, 'SPEED OF SOUND', 'rgba(90,176,255,0.95)'], [SPACE + 1.0, T.l10 - 0.1, 'FASTER THAN NEPTUNE', 'rgba(255,210,63,0.95)']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF THE WIND GOT', size: 100 }, { text: 'STRONGER EVERY HOUR?', size: 100, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 1.3, y: 0.088 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 96px ${FONT}`; strokeT(ctx, '\u25c0\u25c0', 540, 1500, '#ffffff', 14); ctx.restore(); }
    // loop (STANDARD ★★.19): in the last ~0.5 s the title slides back in and the counter moves down, so the last frame = frame 0
    const endK = s.hold ? 0 : smooth(TOT - 0.95, TOT - 0.6, tt), endT = s.hold ? 0 : smooth(TOT - 0.55, TOT - 0.25, tt); if (endT > 0) { ctx.save(); ctx.globalAlpha = endT; drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF THE WIND GOT', size: 100 }, { text: 'STRONGER EVERY HOUR?', size: 100, accent: true }], 0.5, '#ffd23f', { start: -0.5, wps: 1000, outAt: 1.3, y: 0.088 }); ctx.restore(); }
    const titleOn = t < 1.7 || endK > 0.3; const y0 = t < 1.7 ? 440 : lerp(140, 440, endK);
    let sub = 'YOUR STREET'; for (const [a, l] of PLACE) if (tt >= a) sub = l;
    const hr = Math.max(1, Math.floor(s.hour)); const km = (hr * 10).toLocaleString('en-US'); const bump = HK.some(([a]) => tt > a && tt < a + 0.2) ? 1 : 0;
    ctx.save(); ctx.translate(540, y0 + 130); const fsz = km.length > 4 ? 168 : 190; ctx.scale(1 + 0.06 * bump, 1 + 0.06 * bump); ctx.textAlign = 'center'; ctx.font = `900 54px ${FONT}`; strokeT(ctx, 'WIND', 0, -fsz * 0.72, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; const nw = ctx.measureText(km).width; strokeT(ctx, km, -40, 30, '#ffd23f', 18); ctx.font = `900 60px ${FONT}`; ctx.textAlign = 'left'; strokeT(ctx, 'KM/H', -40 + nw / 2 + 14, 30, '#ffffff', 11); ctx.restore();
    if (!titleOn) pill(ctx, `HOUR ${hr} \u00b7 ${sub}`, 540, y0 + 240, 46);
    for (const [a, b, txt, bg] of []) { const k = smooth(a, a + 0.15, tt) * (1 - smooth(b - 0.15, b, tt)); if (k > 0.01 && !s.hold) { ctx.save(); ctx.globalAlpha = k; pill(ctx, txt, 540, 560, 50, bg, bg.startsWith('rgba(255') ? '#16204a' : '#fff'); ctx.restore(); } }
    
    
    // A/B comment question (Dec 31 test): over the moving space shot, gone just before the loop
    const ab = smooth(T.l10 - 0.1, T.l10 + 0.3, tt) * (1 - smooth(TOT - 1.25, TOT - 0.95, tt)) * (s.hold ? 0 : 1);
    if (ab > 0.01) { ctx.save(); ctx.globalAlpha = ab; pill(ctx, 'A: BASEMENT \u00b7 B: SUBWAY TUNNEL \uD83D\uDC47', 540, 580, 52, 'rgba(230,60,90,0.95)'); ctx.restore(); }
  }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
