import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, makeEarth, makeCatCam, stars, carGeos, softTex, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Dec 29 episode: "What if every human disappeared except you?"  TYPE TIME-LAPSE (daydream/fear), ESCALATE (whole planet).
// Angle (new, not Dec 5 / Nov 21): the planet's electric lights go out in the first weeks while you try to signal anyone else.
// COUNTER: HUMANS ON EARTH 8,200,000,000 -> 1 (the blink), then LIGHTS ON EARTH 100% -> 99 -> ~50 -> ~5 -> ~0%, finally "1 LIGHT" = your fire.
// Places: A your street, busy morning (street kit v2) -> N your street at night -> B your town + the city from above at night ->
// C the highway from above (HELP letters) -> H the hill above the town at dusk (the hospital is the last light) -> M your street at dusk,
// month six (knee-high lawns, coyotes) -> F the hill at night, your signal fire -> E Earth from space at night, one orange dot. Frame 0 = E, then REWIND.
// Dec 28 rules: jointed people + dogs (elbows/knees), cinematic camera (push-ins, orbits, follow, handheld drift, crane), detailed places.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.3, l2: 4.9, l3a: 7.8, l3b: 8.65, l3c: 9.4, ST: 11.15, l4: 12.5, l5: 16.35, l6: 19.3, l7: 22.45, l8: 26.4, l9: 29.75, l10: 31.7, l11: 34.25 };
const TOT = 36.0; export { TOT, T };
const HOLD = 1.3, RW = 2.3, BLINK = 3.55, STE = 12.35, ZB = 21.75, SPACE = 32.3, ONE = 33.1;
const sN = T.l4, sB = T.l5, sC = T.l6, sH = T.l7, sM = T.l8, sF = T.l9;
const LIGHTS = [[0, 100], [8.0, 100], [8.4, 99], [14.3, 99], [16.0, 50], [17.3, 50], [19.2, 5], [22.4, 4], [24.4, 3], [25.8, 0.2], [TOT, 0.2]];
function lights(t) { for (let i = 1; i < LIGHTS.length; i++) { const [t1, v1] = LIGHTS[i], [t0, v0] = LIGHTS[i - 1]; if (t <= t1) return lerp(v0, v1, easeInOut((t - t0) / Math.max(1e-6, t1 - t0))); } return 0.2; }
export { lights };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mc = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return mc.get(k); };
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  const CAP = (r, l, n = 10) => new THREE.CapsuleGeometry(r, Math.max(0.001, l), 4, n);
  function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const soft = softTex(THREE, 128);
  const glowMat = (c, op = 1) => new THREE.SpriteMaterial({ map: soft, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  await document.fonts.ready;

  // ---------- jointed people (Dec 28: elbows, knees) ----------
  function jointify(P) {
    for (const [lim, arm] of [[P.armL, 1], [P.armR, 1], [P.legL, 0], [P.legR, 0]]) {
      const cap = lim.children[0], end = lim.userData.end, len = arm ? 0.6 : 0.78, r = arm ? 0.062 : 0.085, mat = cap.material;
      lim.remove(cap); const up = mesh(CAP(r, len / 2 - r * 0.9), mat, 0, -len / 4, 0, lim);
      const low = new THREE.Group(); low.position.y = -len / 2; lim.add(low);
      mesh(CAP(r * 0.93, len / 2 - r * 0.9), arm ? P.mats.skin : mat, 0, -len / 4, 0, low); mesh(SP(r * 1.0, 12, 10), arm ? P.mats.skin : mat, 0, 0, 0, low);
      if (arm) mesh(CY(r * 1.25, r * 1.15, 0.12, 12), mat, 0, 0.03, 0, low); // sleeve cuff at the elbow
      lim.remove(end); end.position.y += len / 2; low.add(end); lim.userData.low = low;
    }
  }
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.userData.low.rotation.set(0, 0, 0); } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.armL.userData.low.rotation.set(-0.45, 0, 0); Q.armR.userData.low.rotation.set(-0.45, 0, 0); Q.legL.rotation.x = -0.06; Q.legR.rotation.x = -0.04; Q.legL.userData.low.rotation.x = 0.12; Q.legR.userData.low.rotation.x = 0.09;
    Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  function walk(Q, ph, k = 1, run = 0) { const a = (0.5 + 0.35 * run) * k; const s = Math.sin(ph);
    Q.legL.rotation.x = a * s; Q.legR.rotation.x = -a * s; Q.legL.userData.low.rotation.x = k * (0.2 + (1.0 + 0.5 * run) * Math.max(0, Math.sin(ph - 1.6))); Q.legR.userData.low.rotation.x = k * (0.2 + (1.0 + 0.5 * run) * Math.max(0, Math.sin(ph + Math.PI - 1.6)));
    Q.armL.rotation.x = -0.6 * a * s; Q.armR.rotation.x = 0.6 * a * s; Q.armL.userData.low.rotation.x = -0.3 - 0.5 * run * k; Q.armR.userData.low.rotation.x = -0.3 - 0.5 * run * k;
    Q.torso.rotation.x = 0.12 * run * k; Q.group.position.y += 0.035 * k * (1 + run) * Math.abs(Math.cos(ph)); }
  function sitPose(Q) { Q.legL.rotation.x = Q.legR.rotation.x = -1.5; Q.legL.userData.low.rotation.x = Q.legR.userData.low.rotation.x = 1.45; Q.armL.rotation.set(-0.5, 0, -0.15); Q.armR.rotation.set(-0.5, 0, 0.15); Q.armL.userData.low.rotation.x = Q.armR.userData.low.rotation.x = -0.6; }

  // ---------- dogs + coyotes (jointed legs) ----------
  function makeDog(col, s = 1, coyote = false, seed = 1) {
    const g = new THREE.Group(); const m = M(col, 0.8), dk = M(0x161210, 0.4), wh = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const belly = M(new THREE.Color(col).lerp(new THREE.Color(0xfff4e0), coyote ? 0.55 : 0.25).getHex(), 0.85);
    const body = new THREE.Group(); body.position.y = 0.5; g.add(body);
    mesh(CAP(0.16, 0.42, 14).rotateX(Math.PI / 2), m, 0, 0, 0, body); mesh(SP(0.17, 16, 12), belly, 0, -0.03, 0.2, body).scale.set(0.9, 0.95, 0.8);
    const neck = new THREE.Group(); neck.position.set(0, 0.1, 0.3); body.add(neck); mesh(CAP(0.08, 0.14).rotateX(-0.7), m, 0, 0.06, 0.03, neck);
    const head = new THREE.Group(); head.position.set(0, 0.16, 0.1); neck.add(head);
    mesh(SP(0.13, 18, 14), m, 0, 0, 0, head).scale.set(0.95, 0.92, 1.0);
    const snout = mesh(CAP(0.065, coyote ? 0.14 : 0.1, 12).rotateX(Math.PI / 2), belly, 0, -0.04, coyote ? 0.17 : 0.14, head);
    mesh(SP(0.032, 10, 8), dk, 0, -0.01, coyote ? 0.29 : 0.25, head);
    const tongue = mesh(RB(0.05, 0.012, 0.07, 0.006), M(0xe8607a, 0.5), 0, -0.095, 0.17, head); tongue.rotation.x = 0.4; tongue.visible = !coyote;
    for (const sx of [-1, 1]) { const e = mesh(SP(0.028, 12, 10), wh, sx * 0.055, 0.04, 0.105, head); mesh(SP(0.018, 10, 8), dk, 0, 0, 0.016, e); }
    const ears = []; for (const sx of [-1, 1]) { const ep = new THREE.Group(); ep.position.set(sx * 0.085, 0.08, -0.01); head.add(ep);
      if (coyote) mesh(new THREE.ConeGeometry(0.05, 0.13, 10), m, 0, 0.06, 0, ep); else { const ea = mesh(SP(0.06, 12, 10), M(new THREE.Color(col).multiplyScalar(0.75).getHex(), 0.8), sx * 0.02, -0.06, 0, ep); ea.scale.set(0.5, 1.3, 0.9); }
      ears.push(ep); }
    const tail = new THREE.Group(); tail.position.set(0, 0.08, -0.32); body.add(tail); mesh(coyote ? CAP(0.06, 0.26) : CAP(0.035, 0.26), coyote ? belly : m, 0, 0.15, 0, tail); tail.rotation.x = coyote ? -2.4 : -0.6;
    const legs = []; for (const [x, z] of [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.22], [0.09, -0.22]]) { const hp = new THREE.Group(); hp.position.set(x, -0.05, z); body.add(hp);
      mesh(CAP(0.05, 0.14), m, 0, -0.1, 0, hp); const kn = new THREE.Group(); kn.position.y = -0.2; hp.add(kn); mesh(CAP(0.04, 0.14), m, 0, -0.1, 0, kn); mesh(SP(0.05, 10, 8), belly, 0, -0.21, 0.02, kn).scale.set(1, 0.6, 1.3); legs.push([hp, kn]); }
    g.scale.setScalar(s); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { group: g, body, neck, head, tail, ears, legs, seed, coyote, tongue };
  }
  function dogPose(D, t, mode, ph0 = 0) { // mode: run | stand | sit | wag | prowl | hackles
    const ph = t * (mode === 'run' ? 13 : mode === 'prowl' ? 5 : 2) + ph0 + D.seed;
    D.body.position.y = 0.5; D.body.rotation.set(0, 0, 0); D.neck.rotation.set(0, 0, 0); D.head.rotation.set(0, 0, 0);
    D.legs.forEach(([hp, kn], i) => { hp.rotation.set(0, 0, 0); kn.rotation.set(0, 0, 0); });
    if (mode === 'run' || mode === 'prowl') { const a = mode === 'run' ? 0.8 : 0.55;
      D.legs.forEach(([hp, kn], i) => { const p = ph + (i < 2 ? 0 : Math.PI * 0.9) + (i % 2) * 0.35; hp.rotation.x = a * Math.sin(p); kn.rotation.x = (i < 2 ? -1 : 1) * (0.15 + a * 1.1 * Math.max(0, Math.sin(p + 1.2))); });
      D.body.position.y = 0.5 + (mode === 'run' ? 0.06 * Math.abs(Math.sin(ph)) : 0) - (mode === 'prowl' ? 0.08 : 0); D.body.rotation.x = (mode === 'run' ? 0.08 : 0) * Math.sin(ph); if (mode === 'prowl') { D.neck.rotation.x = 0.45; } }
    if (mode === 'sit') { D.body.rotation.x = -0.55; D.body.position.y = 0.42; D.legs[2][0].rotation.x = -1.2; D.legs[2][1].rotation.x = 1.6; D.legs[3][0].rotation.x = -1.2; D.legs[3][1].rotation.x = 1.6; D.legs[0][0].rotation.x = 0.5; D.legs[1][0].rotation.x = 0.5; D.neck.rotation.x = 0.35; }
    if (mode === 'stand' || mode === 'hackles' || mode === 'wag') D.legs.forEach(([hp, kn], i) => { hp.rotation.x = (i < 2 ? 0.18 : -0.22); kn.rotation.x = (i < 2 ? -0.3 : 0.38); }); if (mode === 'stand') { D.body.position.y = 0.47; D.neck.rotation.x = -0.15 + 0.1 * Math.sin(t * 2 + D.seed); }
    if (mode === 'hackles') { D.body.position.y = 0.46; D.neck.rotation.x = 0.25; D.legs.forEach(([hp], i) => hp.rotation.z = (i % 2 ? 1 : -1) * 0.12); }
    D.tail.rotation.z = (D.coyote ? 0.1 : mode === 'hackles' ? 0.15 : 0.6) * Math.sin(t * (D.coyote ? 3 : 16) + D.seed);
    if (!D.coyote) D.tail.rotation.x = mode === 'hackles' ? -1.6 : -0.7; D.ears.forEach((e, i) => e.rotation.z = (i ? -1 : 1) * (0.1 + 0.15 * Math.sin(t * 3 + D.seed + i)));
    D.head.rotation.z = 0.08 * Math.sin(t * 1.7 + D.seed); if (D.tongue) D.tongue.visible = !D.coyote && mode !== 'hackles';
  }

  // ---------- cast ----------
  const P = makePerson(THREE, { shirt: 0x2f9be0, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); jointify(P);
  const JOG = makePerson(THREE, { shirt: 0xff4f7b, pants: 0x1d1d26, hair: 0x2a1a12, skin: 0xc98a62, shoe: 0x37d0ff, seed: 61, hairStyle: 'long', headScale: 1.24 }); jointify(JOG); // THE JOGGER
  const MOW = makePerson(THREE, { shirt: 0x6a9a3a, pants: 0x8a7a5a, hair: 0xd8d4cc, skin: 0xf0c8a8, seed: 33, hairStyle: 'short', headScale: 1.24 }); jointify(MOW); // THE MOWER NEIGHBOUR
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat;
  const pawW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }); const PAWS = MC.legs.map(l => { const p = mesh(SP(0.045, 10, 8), pawW, 0, -0.06, 0.01, l); p.scale.set(1, 0.6, 1.2); p.visible = false; return p; });
  const DOGS = [[0xd9a24a, 1.0], [0x2a2420, 0.95], [0xf2efe8, 0.9], [0x9a7a5a, 1.05], [0x8a5a30, 0.62]].map(([c, s], i) => makeDog(c, s, false, i * 1.7));
  const COY = [0, 1, 2].map(i => makeDog([0x9a8c78, 0x8c806e, 0xa49480][i], 1.3, true, 3 + i * 2.1));
  for (const Q of [P, JOG, MOW]) Q.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const phone = new THREE.Group(); mesh(RB(0.08, 0.15, 0.012, 0.01), M(0x15151a, 0.3), 0, 0, 0, phone); mesh(BX(0.07, 0.13, 0.002), new THREE.MeshBasicMaterial({ color: 0x8fd0ff }), 0, 0, 0.007, phone);
  const torch = new THREE.Group(); mesh(CY(0.03, 0.035, 0.22, 12).rotateX(Math.PI / 2), M(0x2a2a30, 0.3, 0.6), 0, 0, 0, torch); mesh(CY(0.036, 0.036, 0.02, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0, 0, 0.115, torch);
  const torchGlow = new THREE.Sprite(glowMat(0xfff0c8, 0.9)); torchGlow.scale.setScalar(0.5); torchGlow.position.z = 0.14; torch.add(torchGlow);
  const spot = new THREE.SpotLight(0xfff0d0, 0, 30, 0.42, 0.5, 1.2); spot.castShadow = false; torch.add(spot); const spotT = new THREE.Object3D(); spotT.position.set(0, 0, 3); torch.add(spotT); spot.target = spotT;
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3);

  // ================= YOUR STREET (street kit v2) =================
  const ST = await createStreet({ THREE, W, H }); const SA = ST.scene; const camA = ST.camera; camA.far = 2500;
  SA.remove(SA.children[SA.children.length - 1]); SA.remove(SA.children[SA.children.length - 1]); // kit's own hero + cat
  const kitSun = SA.children.find(o => o.isDirectionalLight), kitHemi = SA.children.find(o => o.isHemisphereLight), kitSky = SA.children.find(o => o.material && o.material.uniforms && o.material.uniforms.zen);
  const HOUSE = [], CARS = [];
  for (const o of [...SA.children]) { if (o.isGroup && o.children.length > 30 && (Math.abs(o.position.z) < 0.01 || Math.abs(o.position.z - 28) < 0.01)) HOUSE.push(o);
    else if (o.isGroup && (Math.abs(o.position.z - 11.2) < 0.01 || Math.abs(o.position.z - 16.8) < 0.01)) CARS.push(o); }
  // per-house window + porch-light materials so the lights can go out house by house
  const WIN = [], LAMPM = [];
  HOUSE.forEach((h, i) => { const wm = new THREE.MeshPhysicalMaterial({ color: 0x4d6f8f, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffb866, emissiveIntensity: 0.04 }); const pm = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc070, emissiveIntensity: 2.2 });
    h.traverse(o => { if (o.isMesh && o.material.clearcoat === 1 && o.material.emissive && o.material.emissive.getHex() === 0xffb866) o.material = wm; else if (o.isMesh && o.material.emissive && o.material.emissive.getHex() === 0xffc070) o.material = pm; });
    WIN.push({ h, wm, pm, off: 0 }); });
  SA.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.getHex() === 0xffd890) { o.material = o.material.clone(); LAMPM.push(o); } });
  const lampL = [-24, -3, 18].map(x => { const l = new THREE.PointLight(0xffd8a0, 0, 16, 1.4); l.position.set(x, 4.6, 9.0); SA.add(l); return l; });
  const moon = new THREE.DirectionalLight(0x8aa8ff, 0); moon.position.set(30, 50, 40); SA.add(moon);
  const nightStars = stars(THREE, 2500, 1400, 3); nightStars.material.size = 3; nightStars.material.map = soft; nightStars.material.transparent = true; nightStars.material.depthWrite = false; SA.add(nightStars);
  const myHouseW = WIN.find(w => Math.abs(w.h.position.x) < 0.1 && Math.abs(w.h.position.z) < 0.1);
  // more town behind your row for the aerial: clones of the kit houses
  const extra = []; { const r = rng(5); for (const zr of [-26, -52, -78, 54]) for (let i = 0; i < 7; i++) { const src = HOUSE[(i + (zr > 0 ? 2 : 0)) % HOUSE.length]; const c = src.clone(); c.position.set(-42 + i * 14 + (r() - 0.5) * 2, 0, zr); c.rotation.y = zr > 30 ? Math.PI : 0; SA.add(c);
    const wm = new THREE.MeshPhysicalMaterial({ color: 0x4d6f8f, roughness: 0.1, emissive: 0xffb866, emissiveIntensity: 0.04 }); const tint = new THREE.Color().setHSL(r(), 0.35, 0.72); c.traverse(o => { if (o.isMesh && o.material.clearcoat === 1) o.material = wm; else if (o.isMesh && o.material.map && o.geometry.type !== 'ExtrudeGeometry' && r() < 2) { o.material = o.material.clone(); o.material.color.copy(tint); } }); extra.push({ h: c, wm }); } }
  { const r = rng(71); const tg = new THREE.IcosahedronGeometry(1, 2); const tm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }); const NT = 260; const TI = new THREE.InstancedMesh(tg, tm, NT); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < NT; i++) { const x = -60 + r() * 120, z = -100 + r() * 92; if (z > -8) continue; const s0 = 1.6 + r() * 1.6; p.set(x, s0 * 1.6, z); sc.set(s0, s0 * 1.15, s0); m4.compose(p, q, sc); TI.setMatrixAt(i, m4); c.setHSL(0.27 + r() * 0.06, 0.45, 0.22 + r() * 0.1); TI.setColorAt(i, c); }
    TI.castShadow = true; TI.receiveShadow = true; SA.add(TI);
    const lampM = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.4, metalness: 0.6 }); for (const zr of [-13, -39, -65]) { const st = mesh(new THREE.PlaneGeometry(140, 6), new THREE.MeshStandardMaterial({ color: 0x4a4d55, roughness: 0.85 }), 0, 0.025, zr, SA); st.rotation.x = -Math.PI / 2; st.castShadow = false; for (let x = -60; x < 60; x += 16) mesh(CY(0.08, 0.1, 4.5, 8), lampM, x, 2.25, zr + 3.3, SA); } }
  // moving cars with drivers (morning), then they creep on and bump
  const { body: cbody, top: ctop } = carGeos(THREE);
  function car(c, parent) { const g = new THREE.Group(); parent.add(g); const paint = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
    mesh(cbody, paint, 0, 0, 0, g); mesh(ctop, new THREE.MeshPhysicalMaterial({ color: 0x1c2430, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), 0, 0, 0, g);
    for (const s of [-1, 1]) { mesh(SP(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d0, emissiveIntensity: 1.5 }), s * 0.65, 0.85, 2.25, g); mesh(RB(0.35, 0.12, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0xb01010, emissive: 0xff2010, emissiveIntensity: 0.6 }), s * 0.65, 0.88, -2.27, g); }
    const drv = new THREE.Group(); drv.position.y = -0.17; drv.visible = false; g.add(drv); mesh(RB(0.42, 0.5, 0.3, 0.1), M([0xe85a3a, 0x3a7ae8, 0x6a6a6a][Math.floor(Math.random() * 3)], 0.7), -0.42, 1.2, -0.1, drv); mesh(SP(0.17, 14, 10), M(0xe0b090, 0.5), -0.42, 1.6, -0.1, drv); mesh(SP(0.175, 14, 10, 0, 7, 0, 1.6), M(0x3a2618, 0.8), -0.42, 1.63, -0.12, drv);
    g.userData.drv = drv; g.userData.lights = g.children.filter(o => o.material && o.material.emissive && o.material.emissive.getHex() === 0xfff4d0); return g; }
  // keyframes [t, x]; dir +1 drives toward +x; bump time = when it stops
  const MOV = [{ c: 0xff7a1a, z: 12.5, ry: Math.PI / 2, k: [[RW, -26], [BLINK, -18], [7.0, -13.7]], bump: 7.0 }, { c: 0x2ea86a, z: 12.5, ry: Math.PI / 2, k: [[RW, -6], [BLINK, 1.6], [6.0, 5.4]], bump: 6.0 }, { c: 0x8a5ad8, z: 14.75, ry: -Math.PI / 2, k: [[RW, 21], [BLINK, 14], [8.6, 4.1]], bump: 8.6 }];
  MOV.forEach(o => { o.g = car(o.c, SA); o.g.rotation.y = o.ry; });
  const carX = (o, t) => { const k = o.k; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return i === 1 ? lerp(k[0][1], k[1][1], u) : lerp(k[1][1], k[2][1], 1 - Math.pow(1 - u, 1.4)); } return k[k.length - 1][1]; };
  // robot mower on the neighbour's lawn (house at x 14)
  const mower = new THREE.Group(); SA.add(mower); { mesh(RB(0.62, 0.22, 0.8, 0.1), M(0x4a4f58, 0.4, 0.3), 0, 0.2, 0, mower); mesh(RB(0.5, 0.06, 0.55, 0.03), M(0x9ad13a, 0.5), 0, 0.33, -0.05, mower); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(CY(0.1, 0.1, 0.06, 14).rotateZ(Math.PI / 2), M(0x1a1a1a, 0.8), sx * 0.33, 0.1, sz * 0.25, mower); mesh(SP(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 0, 0.37, 0.2, mower); }
  const flowers = []; { const r = rng(9); for (let i = 0; i < 26; i++) { const f = mesh(SP(0.07, 8, 6), M([0xff5a8a, 0xffd23f, 0xffffff, 0xa060ff][i % 4], 0.6), 17.5 + r() * 1.6, 0.35 + r() * 0.15, 4.2 + r() * 1.4, SA); mesh(CY(0.01, 0.01, 0.35, 5), M(0x3a7a30, 0.8), 0, -0.18, 0, f); flowers.push(f); } }
  const clip = []; { const r = rng(10); for (let i = 0; i < 60; i++) { const c = mesh(BX(0.04, 0.01, 0.08), M(0x5fa040, 0.8), 0, 0, 0, SA); c.userData.v = V3((r() - 0.5) * 2, 1 + r() * 1.5, (r() - 0.5) * 2); c.userData.d = r(); clip.push(c); } }
  // puffs when people vanish
  const PUFFS = []; function puff(n) { const g = new THREE.Group(); SA.add(g); for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffffff, transparent: true, depthWrite: false })); s.userData.d = V3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5); g.add(s); } PUFFS.push(g); return g; }
  function puffUpdate(g, t, at, pos) { const u = (t - at) / 0.9; g.visible = u > 0 && u < 1; if (!g.visible) return; g.position.copy(pos); g.children.forEach(s => { s.position.copy(s.userData.d).multiplyScalar(0.3 + 1.6 * easeOut(u)); s.position.y += 0.9; s.scale.setScalar(0.35 + 0.9 * u); s.material.opacity = 0.85 * (1 - u); }); }
  const pJ = puff(14), pM = puff(14), pD = MOV.map(() => puff(10));
  const earbuds = [0, 1].map(() => mesh(SP(0.025, 8, 6), M(0xffffff, 0.3), 0, 0, 0, SA));
  // knee-high grass for month six (instanced blades on every lawn + weeds in the road cracks)
  const NG = 14000; const blade = new THREE.ConeGeometry(0.035, 0.7, 3).translate(0, 0.35, 0);
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), NG); grass.castShadow = false; grass.receiveShadow = true; SA.add(grass); grass.visible = false;
  { const r = rng(21); const c = new THREE.Color(); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < NG; i++) { let x, z, h; const k = r(); if (k < 0.45) { x = -40 + r() * 80; z = 3.8 + r() * 3.0; h = 0.8 + r() * 0.7; } else if (k < 0.8) { x = -40 + r() * 80; z = 21 + r() * 4.5; h = 0.8 + r() * 0.7; } else if (k < 0.9) { x = -40 + r() * 80; z = 8.6 + r() * 0.3; h = 0.5 + r() * 0.6; } else { x = -40 + r() * 80; z = 10 + r() * 8; if (r() < 0.6) { z = 13.95 + (r() - 0.5) * 0.3; } h = 0.3 + r() * 0.5; }
      p.set(x, 0, z); e.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); q.setFromEuler(e); s.set(1, h, 1); m4.compose(p, q, s); grass.setMatrixAt(i, m4); c.setHSL(0.2 + r() * 0.08, 0.45 + r() * 0.2, 0.28 + r() * 0.18); grass.setColorAt(i, c); } }
  SA.add(P.group, JOG.group, MOW.group, mit, phone, torch, faceL); DOGS.forEach(D => SA.add(D.group)); COY.forEach(D => SA.add(D.group));
  const HOME = V3(0.4, 0, 13.4); // where you stand in the road

  function streetMode(mode, k = 1) { // morning | night | dusk
    const fog = SA.fog, U = kitSky.material.uniforms;
    if (mode === 'morning') { U.zen.value.set(0x4f86d6); U.hor.value.set(0xffd2a0); fog.color.set(0xf3c9a0); fog.near = 40; fog.far = 260; kitSun.intensity = 3.0; kitSun.color.set(0xffb066); kitHemi.intensity = 0.55; kitHemi.color.set(0x9cc2ff); moon.intensity = 0; nightStars.visible = false; }
    if (mode === 'night') { U.zen.value.set(0x040a22); U.hor.value.set(0x1a2a5a); fog.color.set(0x0c1636); fog.near = 60; fog.far = 420; kitSun.intensity = 0; kitHemi.intensity = 0.18; kitHemi.color.set(0x5a78c8); moon.intensity = 0.55; nightStars.visible = true; nightStars.material.opacity = 0.9; }
    if (mode === 'dusk') { U.zen.value.set(0x2a3570); U.hor.value.set(0xff8a5a); fog.color.set(0x8a6070); fog.near = 30; fog.far = 220; kitSun.intensity = 1.3; kitSun.color.set(0xff7a4a); kitHemi.intensity = 0.32; kitHemi.color.set(0x8a90d8); moon.intensity = 0.15; nightStars.visible = true; nightStars.material.opacity = 0.35; }
  }

  // ================= C: THE HIGHWAY FROM ABOVE (daytime) =================
  const SC = new THREE.Scene(); SC.fog = new THREE.Fog(0xcfe0f0, 80, 420); SC.background = new THREE.Color(0xa8c8ea);
  SC.add(new THREE.HemisphereLight(0xbfd8ff, 0x6b5a48, 0.75)); const sunC = new THREE.DirectionalLight(0xfff0d8, 2.6); sunC.position.set(-30, 60, 25); sunC.castShadow = true; sunC.shadow.mapSize.set(4096, 4096); { const c = sunC.shadow.camera; c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.far = 200; } sunC.shadow.bias = -0.0004; SC.add(sunC);
  const camC = new THREE.PerspectiveCamera(50, W / H, 0.1, 1500);
  const R1 = rng(17); const noiseFill = (g, w, h, n, cols, a) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.4 + R1() * 0.6); g.fillStyle = cols[Math.floor(R1() * cols.length)]; const s = 1 + R1() * 3; g.fillRect(R1() * w, R1() * h, s, s); } g.globalAlpha = 1; };
  const grassC = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6a9a44'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 26000, ['#5a8a38', '#7aaa50', '#86b45a', '#4f7f30', '#9aa85a'], 0.55); }, [60, 60]);
  const asphC = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#50535a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, ['#43464d', '#5e626a', '#4a4d54', '#666a72'], 0.5); g.strokeStyle = 'rgba(25,25,30,0.5)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); let x = R1() * w, y = R1() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (R1() - 0.5) * 50; y += R1() * 30; g.lineTo(x, y); } g.stroke(); } }, [40, 1]);
  { const gr = mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: grassC, roughness: 0.95 }), 0, 0, 0, SC); gr.rotation.x = -Math.PI / 2;
    for (const z of [-5.5, 5.5]) { const rd = mesh(new THREE.PlaneGeometry(800, 8), new THREE.MeshStandardMaterial({ map: asphC, roughness: 0.85 }), 0, 0.02, z, SC); rd.rotation.x = -Math.PI / 2; rd.castShadow = false;
      for (const e of [-3.8, 3.8]) { const l = mesh(new THREE.PlaneGeometry(800, 0.18), M(0xf4f4f0, 0.6), 0, 0.03, z + e, SC); l.rotation.x = -Math.PI / 2; }
      for (let x = -400; x < 400; x += 12) { const l = mesh(new THREE.PlaneGeometry(4, 0.16), M(0xf4f4f0, 0.6), x, 0.03, z, SC); l.rotation.x = -Math.PI / 2; } }
    const med = mesh(BX(800, 0.12, 3), M(0x8a8a7a, 0.9), 0, 0.06, 0, SC);
    for (const z of [-1.3, 1.3]) mesh(BX(800, 0.3, 0.1), M(0xb8bcc2, 0.35, 0.7), 0, 0.6, z, SC);
    for (let x = -400; x < 400; x += 4) for (const z of [-1.3, 1.3]) mesh(BX(0.12, 0.6, 0.12), M(0x8a8e94, 0.5, 0.5), x, 0.3, z, SC);
    for (let x = -200; x < 200; x += 40) { mesh(CY(0.15, 0.2, 10, 10), M(0x9aa0a6, 0.4, 0.6), x, 5, 0, SC); mesh(BX(0.2, 0.2, 6), M(0x9aa0a6, 0.4, 0.6), x, 10, 0, SC); }
    // sign gantry with an invented exit name
    const gtex = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#1f7a45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff'; g.font = '900 56px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('EXIT 24  OAKVILLE', w / 2, 78); g.font = '700 40px Inter, sans-serif'; g.fillText('1 km', w / 2, 132); });
    const gx = -38; for (const z of [-10.5, 10.5]) mesh(CY(0.25, 0.25, 8, 10), M(0x9aa0a6, 0.4, 0.6), gx, 4, z, SC); mesh(BX(0.5, 0.5, 22), M(0x9aa0a6, 0.4, 0.6), gx, 8, 0, SC); const sg = mesh(BX(0.2, 2.4, 7.6), [M(0x1f7a45), M(0x1f7a45), M(0x1f7a45), M(0x1f7a45), new THREE.MeshStandardMaterial({ map: gtex }), M(0x1f7a45)], gx + 0.3, 7, -5.5, SC); sg.rotation.y = Math.PI / 2; sg.rotation.y = 0; sg.geometry = BX(7.6, 2.4, 0.2); sg.rotation.y = Math.PI / 2;
    // trees + bushes along both sides
    const r = rng(23); const lm = [0x4f8f3a, 0x5fa043, 0x3f7a30, 0x6aa84c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    for (let i = 0; i < 170; i++) { const x = -110 + r() * 220, z = (r() < 0.5 ? -1 : 1) * (11.5 + r() * (i < 90 ? 14 : 40)); const tg = new THREE.Group(); tg.position.set(x, 0, z); SC.add(tg); const s = 0.8 + r() * 0.8; tg.scale.setScalar(s); mesh(CY(0.25, 0.35, 3, 8), M(0x6b4a32, 0.9), 0, 1.5, 0, tg); for (let k = 0; k < 5; k++) mesh(new THREE.IcosahedronGeometry(1.3 + r(), 2), lm[k % 4], (r() - 0.5) * 2, 3.8 + r() * 1.6, (r() - 0.5) * 2, tg); } }
  // abandoned cars where they stopped (rolled to the shoulder, nose into the median, one door open)
  const HCARS = [[-24, -7.2, 0.15], [-9, -3.6, -0.05], [12, -6.8, 0.3], [27, -4.0, -0.4], [-16, 6.8, 0.2], [6, 3.4, -0.2], [20, 7.1, 0.5], [-34, 4.0, 0.1], [40, -6, 0.05]].map(([x, z, a], i) => { const g = car([0xc0392b, 0x2e86de, 0xf1c40f, 0xe8e8e8, 0x2a2a2a, 0x8ad0c0, 0xd86aa0, 0x5a6a8a, 0xff8a3a][i], SC); g.position.set(x, 0, z); g.rotation.y = (z < 0 ? Math.PI / 2 : -Math.PI / 2) + a; g.userData.drv.visible = false; return g; });
  { const tr = new THREE.Group(); tr.position.set(-2, 0, 6.2); tr.rotation.y = -Math.PI / 2 + 0.08; SC.add(tr); mesh(RB(2.4, 3.0, 9, 0.1), M(0xf2f2f2, 0.6), 0, 1.9, -1.5, tr); mesh(RB(2.3, 2.2, 2.2, 0.2), M(0x2f5fa8, 0.4, 0.3), 0, 1.5, 4.3, tr); for (const z of [-4, -2.5, 3.8]) for (const sx of [-1, 1]) mesh(CY(0.5, 0.5, 0.35, 14).rotateZ(Math.PI / 2), M(0x1a1a1a, 0.8), sx * 1.1, 0.5, z, tr); }
  { const r = rng(83); // highway debris + roadside detail: cones, a suitcase, a shopping cart, bushes, a dropped bike, signs
    for (let i = 0; i < 14; i++) { const x = -30 + r() * 70, z = (r() < 0.5 ? -1 : 1) * (2.4 + r() * 6.2); const c = new THREE.Group(); c.position.set(x, 0, z); SC.add(c); mesh(new THREE.ConeGeometry(0.22, 0.7, 14), M(0xff6a1a, 0.5), 0, 0.38, 0, c); mesh(BX(0.45, 0.05, 0.45), M(0x222222, 0.8), 0, 0.03, 0, c); mesh(CY(0.15, 0.17, 0.1, 14), M(0xffffff, 0.5), 0, 0.42, 0, c); if (r() < 0.3) c.rotation.z = 1.4; }
    const sc = new THREE.Group(); sc.position.set(-6, 0, -2.8); sc.rotation.y = 0.6; SC.add(sc); mesh(RB(0.8, 0.55, 0.28, 0.06), M(0xc0392b, 0.5), 0, 0.3, 0, sc); mesh(CY(0.02, 0.02, 0.3, 6), M(0x333333, 0.4), 0, 0.72, 0, sc);
    const cart = new THREE.Group(); cart.position.set(8, 0, -8.4); cart.rotation.y = 1.1; SC.add(cart); for (const [w, h, d, x, y, z] of [[0.6, 0.02, 0.9, 0, 0.6, 0], [0.02, 0.4, 0.9, -0.3, 0.8, 0], [0.02, 0.4, 0.9, 0.3, 0.8, 0], [0.6, 0.4, 0.02, 0, 0.8, 0.45], [0.6, 0.4, 0.02, 0, 0.8, -0.45]]) mesh(BX(w, h, d), M(0xb8bcc2, 0.3, 0.8), x, y, z, cart); for (const sx of [-0.25, 0.25]) for (const sz of [-0.35, 0.35]) mesh(SP(0.06, 8, 6), M(0x222222, 0.7), sx, 0.06, sz, cart);
    const bike = new THREE.Group(); bike.position.set(-20, 0.05, 9.6); bike.rotation.set(Math.PI / 2, 0, 0.4); SC.add(bike); for (const x of [-0.5, 0.5]) mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 24), M(0x222222, 0.6), x, 0, 0, bike); mesh(BX(1.0, 0.04, 0.04), M(0x2fb0e0, 0.4, 0.4), 0, 0.15, 0, bike);
    const lm = [0x3f7a30, 0x5fa043, 0x4f8f3a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); for (let i = 0; i < 70; i++) { const x = -80 + r() * 160, z = (r() < 0.5 ? -1 : 1) * (10.5 + r() * 5); mesh(new THREE.IcosahedronGeometry(0.5 + r() * 0.6, 1), lm[i % 3], x, 0.35, z, SC); }
    for (const [x, z] of [[-26, 10.6], [18, -10.6]]) { mesh(CY(0.06, 0.06, 2.4, 8), M(0x9aa0a6, 0.4, 0.6), x, 1.2, z, SC); const sg = mesh(BX(1.2, 0.8, 0.06), M(0xf2f2f2, 0.5), x, 2.4, z, SC); mesh(BX(1.1, 0.7, 0.065), M(0xc8202a, 0.5), x, 2.4, z, SC); } }
  // HELP letters (3x5 cells) on the westbound carriageway, P being painted
  const LET = { H: ['101', '101', '111', '101', '101'], E: ['111', '100', '111', '100', '111'], L: ['100', '100', '100', '100', '111'], P: ['111', '101', '111', '100', '100'] };
  const paintM = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.45 }); const CW = 1.45, CH = 1.25; const PCELLS = [];
  'HELP'.split('').forEach((ch, li) => { const x0 = -14 + li * 6.2; LET[ch].forEach((row, j) => row.split('').forEach((b, i) => { if (b !== '1') return; const c = mesh(new THREE.PlaneGeometry(CW * 0.98, CH * 0.98), paintM, x0 + i * CW, 0.045, -5.5 - 3.1 + j * CH * 1.0 + CH * 0.5 - 0.6, SC); c.rotation.x = -Math.PI / 2; c.castShadow = false; if (ch === 'P') PCELLS.push(c); })); });
  const LETTER_P = V3(-14 + 3 * 6.2 + CW, 0, -5.5);
  const prints = []; for (let i = 0; i < 9; i++) { const p = mesh(new THREE.CircleGeometry(0.11, 12), paintM, LETTER_P.x + 2.2 + i * 0.55, 0.05, -5.0 + i * 0.12 + (i % 2) * 0.18, SC); p.rotation.x = -Math.PI / 2; p.scale.set(1, 1.25, 1); prints.push(p); }
  const roller = new THREE.Group(); mesh(CY(0.02, 0.02, 1.8, 8), M(0xc8a060, 0.6), 0, 0.9, 0, roller); mesh(CY(0.07, 0.07, 0.5, 14).rotateZ(Math.PI / 2), paintM, 0, 0, 0, roller); mesh(RB(0.6, 0.06, 0.6, 0.02), M(0x9aa0aa, 0.5, 0.4), 1.2, 0.05, 0.8, SC);
  SC.add(roller); { const tray = mesh(BX(0.5, 0.06, 0.4), M(0x3a6ad8, 0.5), LETTER_P.x + 2.0, 0.05, -2.6, SC); const can = mesh(CY(0.17, 0.17, 0.4, 16), M(0xd8d8de, 0.3, 0.6), LETTER_P.x + 2.7, 0.2, -2.3, SC); mesh(CY(0.16, 0.16, 0.01, 16), paintM, 0, 0.2, 0, can); }

  // ================= H/F: THE HILL ABOVE YOUR TOWN (dusk, then night) =================
  const SH = new THREE.Scene(); SH.fog = new THREE.Fog(0x2a2a50, 60, 520);
  const skyH = kitSky.clone(); skyH.material = kitSky.material.clone(); SH.add(skyH);
  const hemiH = new THREE.HemisphereLight(0x8a90d8, 0x2a2030, 0.4); SH.add(hemiH); const sunH = new THREE.DirectionalLight(0xff7a4a, 1.2); sunH.position.set(-80, 18, -60); SH.add(sunH);
  const starsH = stars(THREE, 3000, 1400, 4); starsH.material.size = 3; starsH.material.map = soft; starsH.material.transparent = true; starsH.material.depthWrite = false; SH.add(starsH);
  const camH = new THREE.PerspectiveCamera(50, W / H, 0.1, 3000);
  { const gH = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4a7a34'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 26000, ['#3f6a2c', '#5a8a3e', '#6a8a40', '#355a26'], 0.6); }, [40, 40]);
    const valley = mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gH, roughness: 0.95, color: 0x8a9a8a }), 0, -14, 0, SH); valley.rotation.x = -Math.PI / 2;
    const hill = mesh(new THREE.SphereGeometry(60, 64, 32, 0, Math.PI * 2, 0, 0.6), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5a8a3a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, ['#4a7a30', '#6a9a44', '#7a9a48', '#3a6a28', '#8a8a50'], 0.6); }, [8, 8]), roughness: 0.95 }), 0, -60, 0, SH); }
  const hillY = (x, z) => Math.sqrt(Math.max(0, 3600 - x * x - z * z)) - 60;
  { const r = rng(31); // rocks, tufts, trees on the hill
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 50, z = (r() - 0.5) * 50; if (Math.hypot(x, z) < 6) continue; const s = 0.2 + r() * 0.6; mesh(new THREE.DodecahedronGeometry(s, 0), M(0x7a7470, 0.95), x, hillY(x, z) + s * 0.3, z, SH); }
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 70, z = 6 + r() * 30; const tg = new THREE.Group(); tg.position.set(x, hillY(x, z), z); SH.add(tg); tg.scale.setScalar(0.8 + r() * 0.6); mesh(CY(0.2, 0.3, 3, 8), M(0x4a3424, 0.9), 0, 1.5, 0, tg); for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry(1.2 + r() * 0.8, 2), M([0x2f5a2a, 0x3a6a30, 0x2a4a24][k % 3], 0.9), (r() - 0.5) * 1.6, 3.6 + r() * 1.5, (r() - 0.5) * 1.6, tg); } }
  // the town in the valley (simple houses, roofs, a few trees) + the city behind it
  const townWin = new THREE.MeshStandardMaterial({ color: 0x111418, emissive: 0xffb866, emissiveIntensity: 0 });
  { const r = rng(41); const hm = [0xd8cdb8, 0xb8c8d8, 0xe0c8b0, 0xc8d8c0].map(c => M(c, 0.8)), rm = [0x6a3a2e, 0x3d4552, 0x5a3324].map(c => M(c, 0.85));
    for (let i = 0; i < 170; i++) { const x = -150 + (i % 17) * 18 + (r() - 0.5) * 6, z = -60 - Math.floor(i / 17) * 16 + (r() - 0.5) * 5; const g = new THREE.Group(); g.position.set(x, -14, z); g.rotation.y = (r() - 0.5) * 0.3; SH.add(g); mesh(BX(8, 5, 7), hm[i % 4], 0, 2.5, 0, g); const roof = mesh(new THREE.ConeGeometry(6.2, 3, 4).rotateY(Math.PI / 4), rm[i % 3], 0, 6.5, 0, g); roof.scale.set(1, 1, 0.8); mesh(BX(1.2, 1.2, 0.1), townWin, -2, 3, 3.55, g); mesh(BX(1.2, 1.2, 0.1), townWin, 2, 3, 3.55, g);
      if (r() < 0.5) { const tg = mesh(new THREE.IcosahedronGeometry(2.5, 1), M(0x2f5a2a, 0.9), x + 7, -10, z + 4, SH); } } }
  function makeCity(scene, cx, cz, n, seed) { const r = rng(seed); const blocks = [];
    const wt = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { if (r() < 0.62) { g.fillStyle = r() < 0.7 ? '#ffd9a0' : '#bfe0ff'; g.fillRect(x, y, 8, 9); } } });
    for (let b = 0; b < 9; b++) { const em = new THREE.MeshStandardMaterial({ color: 0x46506e, roughness: 0.7, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 1.6 }); const grp = new THREE.Group(); scene.add(grp); blocks.push({ g: grp, m: em, d: 0 });
      for (let i = 0; i < n; i++) { const x = cx - 220 + b * 50 + (r() - 0.5) * 40, z = cz + (r() - 0.5) * 80; const h = 20 + Math.pow(r(), 2) * (b > 2 && b < 7 ? 120 : 60); const w = 10 + r() * 14; const o = mesh(BX(w, h, w), em, x, h / 2 - 14, z, grp); o.castShadow = false; o.geometry.attributes.uv.array.forEach((u, k, a) => { }); }
      blocks[b].d = Math.abs(b - 4); }
    return blocks; }
  const CITY_H = makeCity(SH, 0, -330, 12, 51);
  const hosp = new THREE.Group(); hosp.position.set(40, -14, -175); SH.add(hosp);
  const hospWin = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.6, emissive: 0xffffff, emissiveMap: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 16) for (let x = 6; x < w; x += 12) { g.fillStyle = '#dff0ff'; g.fillRect(x, y, 7, 9); } }), emissiveIntensity: 1.1 });
  mesh(BX(26, 46, 18), hospWin, 0, 23, 0, hosp); mesh(BX(40, 12, 26), hospWin, 0, 6, 6, hosp);
  const crossM = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1a1a, emissiveIntensity: 3 }); mesh(BX(2.4, 8, 0.5), crossM, 0, 40, 9.3, hosp); mesh(BX(8, 2.4, 0.5), crossM, 0, 40, 9.3, hosp);
  const crossGlow = new THREE.Sprite(glowMat(0xff3030, 0.7)); crossGlow.position.set(0, 40, 10); crossGlow.scale.setScalar(16); hosp.add(crossGlow);
  const hospL = new THREE.PointLight(0xdfefff, 0, 120, 1.2); hospL.position.set(0, 30, 30); hosp.add(hospL);
  // the signal fire
  const FIREP = V3(0, hillY(0, 1.5), 1.5); const fire = new THREE.Group(); fire.position.copy(FIREP); SH.add(fire);
  { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; mesh(new THREE.DodecahedronGeometry(0.28, 0), M(0x6a6460, 0.95), Math.cos(a) * 1.5, 0.12, Math.sin(a) * 1.5, fire); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const l = mesh(CY(0.13, 0.16, 2.6, 8), M(0x5a3a22, 0.9), Math.cos(a) * 0.35, 1.0, Math.sin(a) * 0.35, fire); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } }
  const flameMs = [0xffe08a, 0xffa030, 0xff6a1a]; const FL = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(glowMat(flameMs[i % 3], 0.85)); s.userData = { ph: Math.random() * 7, r: Math.random(), a: Math.random() * 6.3 }; fire.add(s); FL.push(s); }
  const fireL = new THREE.PointLight(0xff8a3a, 0, 60, 1.3); fireL.position.set(0, 2.5, 0); fire.add(fireL); const fireGlow = new THREE.Sprite(glowMat(0xff8a30, 0.6)); fire.add(fireGlow);
  const NE = 160, emb = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NE * 3), 3)), new THREE.PointsMaterial({ map: soft, color: 0xffb050, size: 0.18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fire.add(emb); const ESEED = Array.from({ length: NE }, () => [Math.random(), Math.random(), Math.random()]);
  const log = mesh(CY(0.25, 0.28, 2.2, 12).rotateZ(Math.PI / 2), M(0x6a4a30, 0.9), 3.0, hillY(3, 2.6) + 0.22, 2.6, SH);
  const camF = camH;

  // ================= E: EARTH FROM SPACE AT NIGHT =================
  const SE = new THREE.Scene(); SE.background = new THREE.Color(0x01020a); const RE = 100;
  const stE = stars(THREE, 9000, 20000, 5); stE.material.size = 3.2; stE.material.map = soft; stE.material.transparent = true; stE.material.depthWrite = false; SE.add(stE);
  SE.add(new THREE.HemisphereLight(0x5a78c8, 0x05060a, 0.04)); const sunE = new THREE.DirectionalLight(0xfff2e0, 0.0); sunE.position.set(-60, 20, -700); SE.add(sunE); const moonE = new THREE.DirectionalLight(0x8aa8ff, 0.1); moonE.position.set(200, 120, 300); SE.add(moonE);
  const earthG = makeEarth(THREE, RE, 9); SE.add(earthG); earthG.userData.earth.material.color.set(0x151c2c); { const em = earthG.userData.earth.material.map; const cv = em.image, gx = cv.getContext('2d'), id = gx.getImageData(0, 0, cv.width, cv.height); for (let i = 0; i < id.data.length; i += 4) if (id.data[i] > 200) { id.data[i] = 70; id.data[i + 1] = 80; id.data[i + 2] = 95; } gx.putImageData(id, 0, 0); em.needsUpdate = true; } earthG.children.forEach(c => { if (c.material && c.material.type === 'MeshBasicMaterial') c.material.opacity = 0.05; });
  const cloudsE = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.006, 96, 48), new THREE.MeshStandardMaterial({ map: canvasTex(2048, 1024, (g, w, h) => { const r = rng(8); g.clearRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(255,255,255,${0.06 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, h * (0.1 + r() * 0.8), 4 + r() * 18, 1.5 + r() * 4, 0, 0, 7); g.fill(); } }), transparent: true, opacity: 0.22, depthWrite: false, roughness: 1 })); earthG.add(cloudsE);
  const DOTDIR = V3(0.32, 0.5, 0.8).normalize(); const dot = new THREE.Group(); dot.position.copy(DOTDIR).multiplyScalar(RE * 1.014); earthG.add(dot);
  const dotCore = new THREE.Sprite(glowMat(0xffd080, 1)); dotCore.material.depthTest = false; dotCore.scale.setScalar(2.2); dot.add(dotCore); const dotHalo = new THREE.Sprite(glowMat(0xff7a20, 0.75)); dotHalo.material.depthTest = false; dotHalo.scale.setScalar(6); dot.add(dotHalo); const dotHalo2 = new THREE.Sprite(glowMat(0xff6010, 0.25)); dotHalo2.material.depthTest = false; dotHalo2.scale.setScalar(16); dot.add(dotHalo2);
  const camE = new THREE.PerspectiveCamera(40, W / H, 0.5, 50000);
  const catCam = makeCatCam(THREE, 0xf0a040, 0x1a2450);

  let REW = false, TV0 = 0;
  function update(tv0) { let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.02 - tv0 * 0.6; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.35, RW, Math.pow(u, 0.6)); } else tt = tv0;
    REW = rw > 0; TV0 = tv0; const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; } return out; }

  const hand = (Q, side = 'R') => { Q.group.updateMatrixWorld(true); (side === 'R' ? Q.armR : Q.armL).userData.end.getWorldPosition(tv); return tv.clone(); };
  const hd = (o) => { o.updateMatrixWorld(true); return (o.isObject3D ? o : o.group).getWorldPosition(new THREE.Vector3()); };
  function placeDogsAround(t, c, r0, mode, face) { DOGS.forEach((D, i) => { const a = 0.6 + i * 1.15; D.group.position.set(c.x + Math.cos(a) * r0 * (0.8 + 0.25 * (i % 2)), 0, c.z + Math.sin(a) * r0 * (0.8 + 0.25 * (i % 2))); D.group.rotation.y = Math.atan2(c.x - D.group.position.x, c.z - D.group.position.z) + (face ?? 0); D.group.visible = true; dogPose(D, t, typeof mode === 'function' ? mode(i) : mode); }); }

  function updateS(tt) {
    const out = { tt, env: 0.38, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.3, bloomThreshold: 0.92, bloomRadius: 0.45, vignette: 0.26, dof: 0 };
    const loc = tt < sN ? 'A' : tt < sB ? 'N' : tt < sC ? 'B' : tt < sH ? 'C' : tt < sM ? 'H' : tt < sF ? 'M' : tt < SPACE ? 'F' : 'E';
    for (const Q of [P, JOG, MOW]) stand(Q); MC.headPivot.rotation.set(0, 0, 0); mit.rotation.set(0, 0, 0); mit.visible = true; mit.scale.setScalar(0.85);
    PAWS.forEach(p => p.visible = false); torch.visible = false; spot.intensity = 0; phone.visible = false; JOG.group.visible = MOW.group.visible = false; DOGS.forEach(D => D.group.visible = false); COY.forEach(D => D.group.visible = false);
    let mm = 'neutral', pos, look, fov = 55, focus = P.head, S = SA, cam = camA, pf = null, handheld = 0.6;
    if (loc === 'A' || loc === 'N' || loc === 'B' || loc === 'M') {
      // ---- the street's world state ----
      grass.visible = loc === 'M'; SA.add(P.group); SA.add(mit);
      MOV.forEach((o, i) => { const x = carX(o, tt); o.g.position.set(x, 0, o.z); const bt = tt - o.bump; o.g.rotation.set(0, o.ry + (bt > 0 ? 0.08 * Math.exp(-bt * 3) * Math.sin(bt * 30) + (i === 1 ? 0.12 : -0.1) * smooth(0, 0.3, bt) : 0), 0); o.g.userData.drv.visible = false;
        const on = bt > 0 && bt < 3 && Math.floor(bt * 4) % 2 === 0 && loc === 'A'; o.g.userData.lights.forEach(l => l.material.emissiveIntensity = on ? 4 : loc === 'A' ? 1.5 : 0.0); });
      MOV.forEach((o, i) => { puffUpdate(pD[i], tt, BLINK + 0.05 * i, o.g.position.clone().add(V3(0, 0.6, 0))); });
      // robot mower keeps going straight into the flowerbed
      const mu = clamp((tt - RW) / (12 - RW)); mower.position.set(10.5 + 7.2 * mu, 0, 5.0); mower.rotation.y = Math.PI / 2; mower.visible = true; if (loc === 'M') { mower.position.set(17.6, 0, 5.0); }
      flowers.forEach((f, i) => { const hit = mower.position.x > f.position.x - 0.3 && loc === 'A'; f.visible = !hit || Math.abs(f.position.z - 5.0) > 0.45; });
      clip.forEach((c, i) => { const u = ((tt * 1.3 + c.userData.d) % 1); c.visible = loc === 'A'; c.position.set(mower.position.x - 0.3 + c.userData.v.x * u * 0.4, 0.2 + c.userData.v.y * u * 0.5 - 2 * u * u, mower.position.z + c.userData.v.z * u * 0.6); c.rotation.set(u * 9, u * 7, 0); });
    } else { grass.visible = false; }

    if (loc === 'A') { // ---- busy morning; the blink; cars roll; HELLO?!; the dogs come; Mittens' stare ----
      streetMode('morning'); out.env = 0.35; out.vignette = 0.28; out.dof = 0.14; out.focusY = 0.6; out.focusH = 0.24;
      // the jogger runs along your sidewalk toward you; vanishes mid-stride
      const jx = 7.5 - (Math.min(tt, BLINK) - RW) * 3.2; JOG.group.position.set(jx, 0, 7.4); JOG.group.rotation.y = -Math.PI / 2; walk(JOG, tt * 9.5, 1, 1); setFace(JOG, { brows: 'neutral', eyes: 1, mouth: 'flat' }); life(JOG, tt, 0.4); JOG.group.visible = tt < BLINK;
      puffUpdate(pJ, tt, BLINK, JOG.group.position.clone());
      earbuds.forEach((e, i) => { const u = clamp((tt - BLINK) / 0.35); e.position.set(JOG.group.position.x + (i ? 0.1 : -0.1), lerp(1.75, 0.04, u * u), 7.4 + 0.05 * i); e.visible = tt > BLINK - 0.01; });
      // the mower neighbour on his lawn, phone in hand
      MOW.group.position.set(11.6, 0, 5.4); MOW.group.rotation.y = 0.5; MOW.armR.rotation.set(-1.1, 0, 0.15); MOW.armR.userData.low.rotation.x = -1.0; setFace(MOW, { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [0, -0.6] }); life(MOW, tt, 0.4); MOW.headPivot.rotation.x = 0.3; MOW.group.visible = tt < BLINK;
      puffUpdate(pM, tt, BLINK + 0.08, MOW.group.position.clone());
      // you: on the sidewalk with your phone, then you walk into the road and shout
      const wk = smooth(T.l3a - 0.1, T.l3b - 0.05, tt); P.group.position.set(lerp(0.6, HOME.x, wk), 0, lerp(9.4, HOME.z, wk)); P.group.rotation.y = lerp(tt < BLINK ? -0.5 : -0.5 - 0.5 * smooth(BLINK, BLINK + 0.4, tt), 0.15, wk);
      if (wk > 0 && wk < 1) walk(P, tt * 8.5, Math.min(1, Math.sin(wk * Math.PI) * 2.0));
      if (tt < BLINK + 0.4) { P.armR.rotation.set(-1.05, 0, 0.1); P.armR.userData.low.rotation.x = -1.1; phone.visible = true; P.headPivot.rotation.x = 0.35 * (1 - smooth(BLINK, BLINK + 0.3, tt)); }
      const sh = smooth(T.l3b - 0.15, T.l3b + 0.05, tt) * (1 - smooth(T.l3b + 0.65, T.l3b + 0.9, tt));
      if (sh > 0) { P.armL.rotation.set(-2.2 * sh, 0, -0.3 * sh); P.armR.rotation.set(-2.2 * sh, 0, 0.3 * sh); P.armL.userData.low.rotation.x = -1.7 * sh; P.armR.userData.low.rotation.x = -1.7 * sh; P.torso.rotation.x = -0.12 * sh; P.headPivot.rotation.x = -0.25 * sh; }
      if (tt > T.l3c + 0.3) { const k = smooth(T.l3c + 0.3, T.l3c + 1.0, tt); P.armL.rotation.set(-0.5 * k, 0, -0.5 * k); P.armL.userData.low.rotation.x = -0.9 * k; P.armR.rotation.set(-0.4 * k, 0, 0.45 * k); P.armR.userData.low.rotation.x = -1.1 * k; P.headPivot.rotation.x = 0.35 * k; }
      const kn = smooth(T.l3c + 0.5, T.l3c + 1.2, tt); if (kn > 0) { P.legL.rotation.x = -1.45 * kn; P.legL.userData.low.rotation.x = 1.55 * kn; P.legR.rotation.x = 0.25 * kn; P.legR.userData.low.rotation.x = 1.5 * kn; P.group.position.y -= 0.42 * kn; P.torso.rotation.x = 0.25 * kn;
        P.armL.rotation.set(-0.9 * kn, 0, -0.25 * kn); P.armL.userData.low.rotation.x = -0.9 * kn - 0.2 * Math.sin(tt * 9) * kn; P.armR.rotation.set(-1.1 * kn, 0, 0.2 * kn); P.armR.userData.low.rotation.x = -0.5 * kn + 0.3 * Math.sin(tt * 8) * kn; P.headPivot.rotation.x = 0.3 * kn; }
      if (phone.visible) { const hp = hand(P); phone.position.copy(hp).add(V3(0, 0.08, 0.04)); phone.rotation.set(-0.9, P.group.rotation.y, 0); }
      setFace(P, tt < BLINK ? { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0, -0.7] } : tt < T.l2 ? { brows: 'up', eyes: 1.45, mouth: 'open', open: 1.3, look: [-0.5, 0] } : tt < T.l3a ? { brows: 'worried', eyes: 1.25, mouth: 'o', look: [0.6, 0] } : sh > 0.2 ? { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.9 } : tt < T.l3c + 0.6 ? { brows: 'worried', eyes: 1.1, mouth: 'flat', look: [0.4, 0] } : { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0, -0.8] });
      // the dogs run out of the gardens to you
      const DS = [[-14, 6.9], [14, 6.9], [28, 7.0], [-16, 21.5], [12, 21.5]];
      DOGS.forEach((D, i) => { const t0 = T.l3c - 0.1 + i * 0.12; const u = clamp((tt - t0) / 1.4); const a = 0.4 + i * 1.25; const tgt = V3(HOME.x + Math.cos(a) * (1.55 + 0.3 * (i % 2)), 0, HOME.z + Math.sin(a) * (1.55 + 0.3 * (i % 2)));
        const st = V3(DS[i][0], 0, DS[i][1]); D.group.visible = tt > t0 - 0.2; D.group.position.copy(st.clone().lerp(tgt, easeInOut(u))); const dir = tgt.clone().sub(st); D.group.rotation.y = u < 1 ? Math.atan2(dir.x, dir.z) : Math.atan2(HOME.x - tgt.x, HOME.z - tgt.z);
        dogPose(D, tt, u < 0.97 ? 'run' : (i % 2 ? 'sit' : 'stand')); if (u >= 0.97) { D.neck.rotation.x = -0.4; D.group.position.y = (i === 2 ? 0.12 * Math.abs(Math.sin(tt * 7)) : 0); } });
      // Mittens: on the sidewalk next to you, then at your feet
      mit.position.set(lerp(1.5, HOME.x + 0.25, wk), 0, lerp(9.7, HOME.z + 1.95, wk)); mit.rotation.y = lerp(-0.4, 0.3, wk);
      mm = tt < BLINK ? 'smug' : tt < T.l2 + 0.6 ? 'shock' : tt < T.l3c ? 'annoyed' : tt < T.ST ? 'unimpressed' : 'stare';
      // camera
      if (tt < BLINK) { const u = clamp((tt - RW) / (BLINK - RW)); pos = V3(lerp(-4.6, -3.6, u), lerp(3.1, 2.8, u), lerp(11.2, 11.1, u)); look = V3(1.2, 1.25, 9.0); fov = 58; focus = P.head; }
      else if (tt < T.l2) { const u = easeInOut(clamp((tt - BLINK) / (T.l2 - BLINK))); pos = V3(lerp(-3.6, -1.3, u), lerp(2.8, 1.8, u), lerp(11.1, 11.0, u)); look = V3(lerp(1.0, 0.8, u), lerp(1.3, 1.55, u), lerp(8.6, 9.3, u)); fov = lerp(58, 50, u); focus = P.head; }
      else if (tt < T.l3a) { const o = MOV[1]; const cx = o.g.position.x; const u = clamp((tt - T.l2) / (T.l3a - T.l2)); pos = V3(cx - 6.5 + 2.0 * u, 2.3, lerp(7.6, 8.2, u)); look = V3(cx + 2.2, 0.9, 12.3); fov = 56; focus = o.g; if (tt > 6.9) { const k = smooth(6.9, 7.6, tt); look.lerp(V3(MOV[0].g.position.x, 0.9, 12), k * 0.0); } }
      else if (tt < T.l3c) { const u = clamp((tt - T.l3a) / (T.l3c - T.l3a)); const a = lerp(-0.4, 0.1, u); pos = V3(HOME.x + Math.sin(a) * 5.0, 1.7, HOME.z + Math.cos(a) * 5.0); look = V3(HOME.x, 1.55, HOME.z); fov = 52; focus = P.head;
        const z = smooth(T.l3b - 0.12, T.l3b + 0.05, tt) * (1 - smooth(T.l3b + 0.6, T.l3b + 0.85, tt)); out.zoom = z; if (z > 0) { P.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(Math.sin(a) * 1.3, 0.05, Math.cos(a) * 1.3)), z); look.lerp(tv, z); fov = lerp(fov, 34, z); handheld = 0.6 + 2.5 * z; } }
      else { const u = easeInOut(clamp((tt - T.l3c) / (T.ST - T.l3c))); const a = lerp(0.1, -1.1, u); const R0 = lerp(5.0, 7.8, u); pos = V3(HOME.x + Math.sin(a) * R0, lerp(1.7, 4.6, u), HOME.z + Math.cos(a) * R0); look = V3(HOME.x, lerp(1.4, 0.8, u), HOME.z); fov = 52; focus = P.head; }
      if (tt >= T.ST) { const u = clamp((tt - T.ST) / (STE - T.ST)); mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); const dirc = V3(0.35, 0, 1).normalize(); pos = tv.clone().add(dirc.clone().multiplyScalar(lerp(2.2, 1.0, easeOut(u)))).add(V3(0, lerp(0.9, 0.25, easeOut(u)), 0)); look = tv.clone(); fov = lerp(40, 30, u); focus = mit; mit.rotation.y = Math.atan2(pos.x - mit.position.x, pos.z - mit.position.z); handheld = 0.15; }
      pf = 1.25;
    } else if (loc === 'N') { // ---- day one: night, lights on, then house by house they go out ----
      streetMode('night'); out.env = 0.12; out.exposure = 1.05; out.bloom = 0.55; out.bloomThreshold = 0.75; out.vignette = 0.34; out.sat = 1.1;
      P.group.position.copy(HOME); P.group.rotation.y = 0.35; P.armR.rotation.set(-1.25, 0.1, 0.12); P.armR.userData.low.rotation.x = -0.35; torch.visible = true; torchGlow.scale.setScalar(0.5); const hp = hand(P); torch.position.copy(hp); torch.rotation.set(-0.15 - 0.1 * Math.sin(tt * 1.3), Math.PI + 0.6 * Math.sin(tt * 0.7), 0); spot.intensity = 30;
      const off = (i) => smooth(14.4 + i * 0.25, 14.5 + i * 0.25, tt);
      const order = [4, 3, 8, 0, 6, 9, 2, 7, 5, 1]; WIN.forEach((w, i) => { const k = off(order.indexOf(i) >= 0 ? order.indexOf(i) : i); w.wm.emissiveIntensity = lerp(1.9, 0.0, k); w.wm.color.set(k < 0.5 ? 0x2a2a30 : 0x10141c); w.pm.emissiveIntensity = lerp(2.2, 0.0, k); });
      const lk = smooth(15.15, 15.25, tt); LAMPM.forEach(o => o.material.emissiveIntensity = lerp(3, 0, lk)); lampL.forEach(l => l.intensity = lerp(18, 0, lk));
      if (myHouseW) { const k = smooth(15.85, 15.95, tt); myHouseW.wm.emissiveIntensity = lerp(1.9, 0, k); myHouseW.pm.emissiveIntensity = lerp(2.2, 0, k); }
      extra.forEach(e => e.wm.emissiveIntensity = lerp(1.5, 0, smooth(14.2, 15.6, tt)));
      placeDogsAround(tt, HOME, 1.85, (i) => i % 2 ? 'sit' : 'stand'); mit.position.set(HOME.x + 0.6, 0, HOME.z - 0.5); mit.rotation.y = 2.6; mm = tt < 15.0 ? 'unimpressed' : 'scared';
      setFace(P, tt < 15.0 ? { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0, 0.4] } : { brows: 'up', eyes: 1.4, mouth: 'o', look: [-0.5, 0.5] }); P.headPivot.rotation.x = -0.2;
      const u = clamp((tt - sN) / (sB - sN)); pos = V3(lerp(-4.0, 3.0, u), lerp(1.3, 2.4, u), lerp(19.5, 17.8, u)); look = V3(lerp(-0.5, 0.8, u), lerp(1.9, 3.2, u), lerp(9.5, 4, u)); fov = lerp(52, 60, u); focus = P.head;
      SA.add(faceL); pf = 1.1;
    } else if (loc === 'B') { // ---- day two: your town + the city from above; the grid fails ----
      streetMode('night'); out.env = 0.08; out.bloom = 0.8; out.bloomThreshold = 0.55; out.bloomRadius = 0.6; out.vignette = 0.35;
      WIN.forEach(w => { w.wm.emissiveIntensity = 0; w.pm.emissiveIntensity = 0; }); LAMPM.forEach(o => o.material.emissiveIntensity = 0); lampL.forEach(l => l.intensity = 0); extra.forEach(e => e.wm.emissiveIntensity = 0);
      P.group.position.copy(HOME); P.group.rotation.y = Math.PI; P.armR.rotation.set(-2.3, 0, 0.1); torch.visible = true; torch.position.copy(hand(P)); torch.rotation.set(0.9, Math.PI, 0); spot.intensity = 40; torchGlow.scale.setScalar(4.5); setFace(P, { brows: 'worried', eyes: 1.2, mouth: 'flat' });
      placeDogsAround(tt, HOME, 1.85, 'sit'); mit.position.set(HOME.x + 0.6, 0, HOME.z - 0.5); mm = 'scared';
      SA.fog.near = 150; SA.fog.far = 1100; moon.intensity = 0.28; kitHemi.intensity = 0.1; CITY_A.forEach(b => { const k = smooth(17.3 + b.d * 0.38, 17.45 + b.d * 0.38, tt); b.m.emissiveIntensity = lerp(1.2, 0.0, k); });
      const u = easeInOut(clamp((tt - sB) / (sC - sB))); pos = V3(lerp(8, 2, u), lerp(34, 44, u), lerp(46, 40, u)); look = V3(lerp(4, -2, u), lerp(12, 26, u), -240); fov = lerp(52, 46, u); focus = CITY_A[4].g; handheld = 0.3;
    } else if (loc === 'C') { // ---- week one: HELP on the highway; Mittens signs it ----
      S = SC; cam = camC; out.env = 0.4; out.bloom = 0.2; out.vignette = 0.25; out.sat = 1.12;
      SC.add(P.group); SC.add(mit); SC.add(faceL);
      const pk = clamp((tt - sC + 0.8) / 2.6); PCELLS.forEach((c, i) => { c.visible = i < Math.ceil(pk * PCELLS.length + 0.001) || tt > sH - 0.3; });
      const lastC = PCELLS[Math.max(0, Math.min(PCELLS.length - 1, Math.ceil(pk * PCELLS.length) - 1))];
      const rx = lastC.position.x + 0.2 * Math.sin(tt * 6), rz = lastC.position.z; roller.position.set(rx, 0.07, rz + 0.3); roller.rotation.set(0.55, 0, 0);
      P.group.position.set(rx + 0.15, 0, rz + 1.55); P.group.rotation.y = Math.PI; P.armL.rotation.set(-0.7 + 0.15 * Math.sin(tt * 6), 0, -0.1); P.armR.rotation.set(-0.55 + 0.15 * Math.sin(tt * 6), 0, 0.1); P.armL.userData.low.rotation.x = -0.5; P.armR.userData.low.rotation.x = -0.6; P.torso.rotation.x = 0.25;
      P.legL.rotation.x = 0.35; P.legR.rotation.x = -0.25; P.legL.userData.low.rotation.x = 0.2; P.legR.userData.low.rotation.x = 0.35;
      setFace(P, tt < ZB - 0.2 ? { brows: 'squint', eyes: 0.85, mouth: 'grit', look: [0, -0.8] } : { brows: 'up', eyes: 1.3, mouth: 'open', open: 1.1, look: [0.8, 0] });
      // Mittens walks through the wet paint and leaves prints
      const mu = clamp((tt - sC) / (ZB - sC)); const mi = Math.min(prints.length - 1, Math.floor(mu * prints.length)); const pp = prints[mi]; mit.position.set(pp.position.x + 0.15, 0, pp.position.z); mit.rotation.y = Math.atan2(0.55, 0.32); PAWS.forEach(p => p.visible = true);
      prints.forEach((p, i) => p.visible = i <= mi); if (tt > ZB) { mit.rotation.y = -0.6; mit.position.y = 0; }
      const legPh = tt * 8; MC.legs.forEach((l, i) => l.rotation.x = tt < ZB ? 0.5 * Math.sin(legPh + i * 1.6) : 0);
      mm = tt < ZB ? 'smug' : 'smug';
      DOGS.forEach((D, i) => { D.group.visible = true; D.group.position.set(LETTER_P.x - 8 + i * 1.3, 0, -1.6 - (i % 2) * 0.6); D.group.rotation.y = 2.6 + i * 0.4; dogPose(D, tt, i % 2 ? 'sit' : 'stand'); });
      const u = easeInOut(clamp((tt - sC) / (ZB - sC))); const a = lerp(-0.9, -0.15, u); const R0 = lerp(30, 12, u); pos = V3(-4 + Math.sin(a) * R0 * 0.5, lerp(42, 14, u), -5.5 + Math.cos(a) * R0); look = V3(lerp(-4, LETTER_P.x - 1, u), 0, lerp(-6, -5.0, u)); fov = 52; focus = P.head; handheld = 0.4;
      const zz = smooth(ZB, ZB + 0.12, tt) * (1 - smooth(ZB + 0.65, ZB + 0.8, tt)); out.zoom = zz; if (zz > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(Math.sin(-0.6) * 1.0, 0.42, Math.cos(-0.6) * 1.0)), zz); look.lerp(tv.clone().add(V3(0, -0.15, 0)), zz); fov = lerp(fov, 36, zz); focus = mit; }
      P.head.getWorldPosition(tv); faceL.position.copy(tv).add(V3(0, 1.2, 1.0)); faceL.intensity = 1.0; pf = null;
    } else if (loc === 'H' || loc === 'F') { // ---- the hill: week two (dusk, the last lights die) / the signal fire (night) ----
      S = SH; cam = camH; SH.add(P.group); SH.add(mit); SH.add(faceL);
      const night = loc === 'F'; const U = skyH.material.uniforms;
      if (!night) { const k = clamp((tt - sH) / (sM - sH)); U.zen.value.set(0x26326a).lerp(new THREE.Color(0x0a1030), k); U.hor.value.set(0xff8a5a).lerp(new THREE.Color(0x6a3a5a), k); SH.fog.color.set(0x5a4060).lerp(new THREE.Color(0x1a1a3a), k); sunH.intensity = lerp(1.2, 0.3, k); hemiH.intensity = lerp(0.42, 0.22, k); starsH.material.opacity = 0.2 + 0.6 * k; out.env = 0.18; out.bloom = 0.6; out.bloomThreshold = 0.7; }
      else { U.zen.value.set(0x030820); U.hor.value.set(0x101a40); SH.fog.color.set(0x0a1028); sunH.intensity = 0; hemiH.intensity = 0.12; starsH.material.opacity = 0.95; out.env = 0.06; out.bloom = 0.5; out.bloomThreshold = 0.82; out.exposure = 1.0; }
      // the city's last lights (hospital on generators)
      const k5 = night ? 1 : 0; CITY_H.forEach(b => { const keep = !night && b.d < 2 && tt < 24.6 + b.d * 0.4; b.m.emissiveIntensity = night ? 0 : lerp(keep ? 0.9 : 0.12 * (b.d < 3 ? 1 : 0), 0, smooth(24.4 + b.d * 0.3, 24.5 + b.d * 0.3, tt)); });
      const hk = night ? 1 : smooth(25.55, 25.7, tt); hospWin.emissiveIntensity = lerp(1.1, 0, hk); hospWin.color.set(hk > 0.5 ? 0x3a3e48 : 0xe8ecf0); crossM.emissiveIntensity = lerp(3, 0, hk); crossM.color.set(hk > 0.5 ? 0x4a1418 : 0xff2020); crossGlow.material.opacity = lerp(0.7, 0, hk); hospL.intensity = lerp(60, 0, hk);
      townWin.emissiveIntensity = 0;
      const fk = night ? smooth(29.95, 30.9, tt) : 0; fire.visible = night;
      FL.forEach((s, i) => { const u = s.userData; const ph = (tt * (1.6 + u.r) + u.ph) % 1; const rr = (0.2 + 0.9 * u.r) * (1 - ph) * fk; s.position.set(Math.cos(u.a + tt) * rr, (0.5 + ph * 3.6) * fk, Math.sin(u.a + tt) * rr); s.scale.setScalar((1.2 + 1.6 * u.r) * (1 - ph * 0.7) * fk + 0.001); s.material.opacity = 0.55 * (1 - ph) * Math.min(1, fk * 2); });
      fireL.intensity = 120 * fk * (0.85 + 0.15 * Math.sin(tt * 23) * Math.sin(tt * 7)); fireGlow.position.y = 2.2; fireGlow.scale.setScalar(9 * fk + 0.01); fireGlow.material.opacity = 0.22 * fk;
      { const a = emb.geometry.attributes.position.array; for (let i = 0; i < NE; i++) { const [p, q, w] = ESEED[i]; const ph = (tt * (0.25 + 0.3 * q) + p) % 1; a[i * 3] = (q - 0.5) * 2 + Math.sin(ph * 9 + i) * 0.8 * ph; a[i * 3 + 1] = (1 + ph * 12) * (fk > 0.05 ? 1 : -100); a[i * 3 + 2] = (w - 0.5) * 2 + Math.cos(ph * 7 + i) * 0.8 * ph; } emb.geometry.attributes.position.needsUpdate = true; emb.material.opacity = 0.8 * fk; }
      if (!night) { // you sit on the crest with the dogs, watching the hospital
        P.group.position.set(-1.0, hillY(-1, -2.4) - 0.35, -2.4); P.group.rotation.y = Math.PI + 0.25; sitPose(P); setFace(P, tt < 25.6 ? { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [0, 0] } : { brows: 'worried', eyes: 1.25, mouth: 'o', look: [0, 0] });
        DOGS.forEach((D, i) => { D.group.visible = true; const x = -1 + (i - 2) * 1.1, z = -2.2 + (i % 2) * 0.9; D.group.position.set(x, hillY(x, z) - 0.1, z); D.group.rotation.y = Math.PI + (i - 2) * 0.2; dogPose(D, tt, i === 4 ? 'stand' : 'sit'); });
        mit.position.set(-0.3, hillY(-0.3, -2.9) - 0.05, -2.9); mit.rotation.y = Math.PI - 0.3; mm = tt < 25.6 ? 'unimpressed' : 'shock';
        const u = easeInOut(clamp((tt - sH) / (sM - sH))); const hpos = V3(-1, hillY(-1, -2.4), -2.4), hdir = V3(41, 0, -172.6).normalize(), dd = lerp(5.0, 3.8, u); pos = hpos.clone().sub(hdir.clone().multiplyScalar(dd)).add(V3(0.5 * Math.sin(u * 2), lerp(2.3, 1.7, u), 0)); look = V3(40, lerp(6, 16, u), -175); fov = lerp(50, 36, u); focus = hosp; if (tt > 25.75) { const k = smooth(25.75, 26.35, tt); look.lerp(hd(P.head), k * 0.6); fov = lerp(fov, 44, k); focus = P.head; }
        P.head.getWorldPosition(tv); faceL.position.copy(tv).add(V3(0.6, 0.5, 1.2)); faceL.intensity = 0.7;
      } else { // the fire: you light it, then the big pull-out
        P.group.position.set(-1.6, hillY(-1.6, 2.9), 2.9); P.group.rotation.y = 2.2; const lit = smooth(29.75, 30.0, tt) * (1 - smooth(30.3, 30.6, tt));
        P.armR.rotation.set(-1.0 - 0.3 * lit, 0, 0.2); P.armR.userData.low.rotation.x = -0.4; P.legL.rotation.x = -0.6 * lit; P.legL.userData.low.rotation.x = 1.0 * lit; P.legR.rotation.x = 0.2 * lit; P.torso.rotation.x = 0.35 * lit;
        if (tt > 30.6) { const k = smooth(30.6, 31.0, tt); P.armL.rotation.set(-2.6 * k, 0, -0.4 * k); P.armR.rotation.set(-2.6 * k, 0, 0.4 * k); P.armL.userData.low.rotation.x = -0.4 * k; P.armR.userData.low.rotation.x = -0.4 * k; }
        setFace(P, tt < 30.6 ? { brows: 'squint', eyes: 0.9, mouth: 'grit' } : { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.4, look: [0, 0.6] });
        DOGS.forEach((D, i) => { D.group.visible = true; const a = 2.6 + i * 0.55, x = Math.cos(a) * 3.4, z = 1.5 + Math.sin(a) * 3.4; D.group.position.set(x, hillY(x, z) - 0.1, z); D.group.rotation.y = Math.atan2(-x, 1.5 - z); dogPose(D, tt, i % 2 ? 'sit' : 'stand'); });
        mit.position.set(3.0, hillY(3, 2.6) + 0.42, 2.6); mit.rotation.y = -1.6; mm = tt < 30.4 ? 'unimpressed' : 'happy';
        const u = clamp((tt - 31.0) / (SPACE - 31.0)); const e = u * u * u; pos = V3(lerp(-7, -12, u), hillY(0, 9) + lerp(3.2, 160, e), lerp(9.5, 40, e)); look = V3(0, FIREP.y + lerp(2.0, 0, u), FIREP.z - lerp(0, 2, u)); fov = lerp(50, 44, u); focus = tt < 31 ? P.head : fire;
        if (tt < 31.0) { const k = clamp((tt - sF) / 1.25); pos = V3(lerp(-5.4, -7, k), hillY(0, 9) + lerp(2.2, 3.2, k), lerp(8.0, 9.5, k)); }
        P.head.getWorldPosition(tv); faceL.position.copy(tv).add(V3(1.2, 0.4, -0.3)); faceL.color.set(0xff9a50); faceL.intensity = 1.6 * fk;
      }
      pf = null;
    } else if (loc === 'M') { // ---- month six: still no answer; coyotes circle your dogs ----
      streetMode('dusk'); out.env = 0.22; out.bloom = 0.4; out.vignette = 0.36; out.sat = 1.05; out.exposure = 1.08;
      WIN.forEach(w => { w.wm.emissiveIntensity = 0; w.pm.emissiveIntensity = 0; w.wm.color.set(0x10141c); }); LAMPM.forEach(o => o.material.emissiveIntensity = 0); lampL.forEach(l => l.intensity = 0); extra.forEach(e => e.wm.emissiveIntensity = 0);
      P.group.position.copy(HOME); P.group.rotation.y = 0.9; P.armL.rotation.set(-0.7, 0, -0.3); P.armL.userData.low.rotation.x = -1.2; P.armR.rotation.set(-0.3, 0, 0.35); P.legL.rotation.x = 0.15; P.legR.rotation.x = -0.15; P.legL.userData.low.rotation.x = 0.2; P.legR.userData.low.rotation.x = 0.25;
      setFace(P, { brows: 'worried', eyes: 1.25, mouth: 'grit', look: [Math.sin(tt * 1.6) * 0.8, 0] }); P.headPivot.rotation.y = 0.5 * Math.sin(tt * 1.2);
      // Mittens on your shoulder
      P.group.updateMatrixWorld(true); P.torso.getWorldPosition(tv); mit.scale.setScalar(0.62); mit.position.copy(tv).add(V3(Math.cos(0.9) * -0.2, 0.32, Math.sin(-0.9) * 0.2 - 0.05)); mit.rotation.y = 0.9 + 0.3; mm = 'scared';
      placeDogsAround(tt, HOME, 1.7, 'hackles', Math.PI);
      COY.forEach((D, i) => { D.group.visible = true; const ac = lerp(-1.2, -0.3, easeInOut(clamp((tt - sM) / (sF - sM)))); const a = ac + (i - 1) * 0.55 + 0.15 * Math.sin(tt * 0.6 + i), r0 = (i === 1 ? 4.3 : 3.4) + 0.3 * Math.sin(tt + i); D.group.position.set(HOME.x + Math.sin(a) * r0, 0, HOME.z + Math.cos(a) * r0); D.group.rotation.y = a + Math.PI / 2 * (i % 2 ? 1 : -1); dogPose(D, tt, 'prowl', i); D.neck.rotation.y = 0.5; });
      const u = clamp((tt - sM) / (sF - sM)); const a = lerp(-1.2, -0.3, easeInOut(u)); pos = V3(HOME.x + Math.sin(a) * 10.5 + 0.2 * Math.sin(tt * 2.1), lerp(2.4, 3.2, u), HOME.z + Math.cos(a) * 10.5); look = V3(HOME.x, 0.8, HOME.z); fov = 56; focus = P.head; handheld = 1.2;
      SA.add(faceL); pf = 1.0;
    } else { // ---- E: Earth from space at night; one light ----
      S = SE; cam = camE; out.env = 0.0; out.bloom = 0.9; out.bloomThreshold = 0.5; out.bloomRadius = 0.6; out.exposure = 1.0; out.vignette = 0.32; out.space = true;
      earthG.rotation.set(0.0, -0.35 + 0.012 * (tt - SPACE), 0.05); cloudsE.rotation.y = 0.006 * (tt - SPACE);
      const fl = 0.9 + 0.1 * Math.sin(tt * 19); dotCore.scale.setScalar(4 * fl); dotHalo.scale.setScalar(15 * fl); dotHalo2.scale.setScalar(30);
      const u = clamp((tt - SPACE) / (TOT - SPACE)); const e = 0.55 * easeOut(u) + 0.45 * u;
      earthG.rotation.y += 0.16 * (tt - SPACE); earthG.rotation.x = 0.1 * (tt - SPACE); earthG.updateMatrixWorld(true); dot.getWorldPosition(tv); const nrm = tv.clone().normalize();
      const side = V3(0, 1, 0).cross(nrm).normalize();
      pos = nrm.clone().multiplyScalar(lerp(RE + 6, RE + 260, e)).add(side.multiplyScalar(lerp(0, 40, e))).add(V3(0, lerp(1, 65, e), 0)); look = tv.clone().lerp(V3(0, 18, 0), lerp(0, 0.55, e)); fov = lerp(55, 40, e); focus = dot; handheld = 0.1;
      catCam.update(TV0, REW || tt >= ONE ? 'happy' : 'scared'); out.inset = { scene: catCam.scene, camera: catCam.camera, x: 0.8, y: 0.84, r: 0.13, show: 1 };
    }
    if (loc !== 'E') { setCatFace(mit, mm, 0.55); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1); life(P, tt, 0.3); }
    // handheld drift (film-like) on every shot
    const hh = handheld * 0.03; pos = pos.clone().add(V3(hh * Math.sin(tt * 1.7) + hh * 0.5 * Math.sin(tt * 4.1), hh * Math.sin(tt * 2.3 + 1), hh * Math.sin(tt * 1.3 + 2)));
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    if (pf && loc !== 'E') { P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(pf)); faceL.color.set(loc === 'N' || loc === 'M' ? 0xffd8b0 : 0xffe2c4); faceL.intensity = loc === 'N' ? 1.4 : 1.3; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    out.scene = S; out.camera = cam; out.zoom = out.zoom || 0; out.focus = focus; out.loc = loc; return out;
  }
  // city on the horizon for the aerial of your town (B)
  const CITY_A = makeCity(SA, 0, -240, 10, 61); CITY_A.forEach(b => b.g.position.y = 14);

  // ---------- HUD ----------
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const STEPS = [[T.l2, 'MINUTE 1'], [T.l3a, 'HOUR 1'], [T.l4, 'DAY 1'], [T.l5, 'DAY 2'], [T.l6, 'WEEK 1'], [T.l7, 'WEEK 2'], [T.l8, 'MONTH 6'], [ONE, 'THE ONLY ONE']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF EVERY HUMAN', size: 100 }, { text: 'DISAPPEARED EXCEPT YOU?', size: 104, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.25, y: 0.07 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 1500, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) return;
    const titleOn = t < 2.75; const y0 = titleOn ? 400 : 125;
    let label, num, unit = '', col = '#ffd23f', bump = 0, sub = null;
    if (tt < T.l2) { label = 'HUMANS ON EARTH'; const k = clamp((tt - BLINK) / 0.45); const val = k <= 0 ? 8200000000 : Math.max(1, Math.round(Math.exp(lerp(Math.log(8.2e9), 0, easeOut(k))))); num = val.toLocaleString('en-US'); bump = k > 0 && k < 1 ? 1 : 0; col = val === 1 ? '#ff5a4a' : '#ffffff'; }
    else if (tt >= ONE) { label = 'LIGHTS ON EARTH'; num = '1'; unit = ' LIGHT'; col = '#ffb040'; bump = tt < ONE + 0.25 ? 1 : 0; sub = 'YOURS'; }
    else { label = 'LIGHTS ON EARTH'; const L = lights(tt); num = L < 0.9 ? '~0' : Math.round(L).toString(); unit = '%'; col = L < 10 ? '#ff5a4a' : L < 60 ? '#ffb040' : '#ffd23f'; bump = LIGHTS.some(([k], i) => i > 0 && LIGHTS[i][1] < LIGHTS[i - 1][1] && tt > LIGHTS[i - 1][0] && tt < k + 0.15) ? 1 : 0; for (const [a, l] of STEPS) if (tt >= a) sub = l; }
    if (s.hold) { label = 'LIGHTS ON EARTH'; num = '1'; unit = ' LIGHT'; col = '#ffb040'; sub = null; bump = 0; }
    ctx.save(); ctx.translate(540, y0 + 130); const fsz = num.length > 9 ? 118 : 160; ctx.scale(1 + 0.06 * bump, 1 + 0.06 * bump); ctx.textAlign = 'center'; ctx.font = `900 50px ${FONT}`; strokeT(ctx, label, 0, -fsz * 0.72, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; const wn = ctx.measureText(num).width; ctx.font = `900 90px ${FONT}`; const wu = ctx.measureText(unit).width; const x0 = -(wn + wu) / 2;
    ctx.textAlign = 'left'; ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, num, x0, 30, col, 18); ctx.font = `900 90px ${FONT}`; if (unit) strokeT(ctx, unit, x0 + wn, 30, col, 12); ctx.restore();
    if (sub && !titleOn) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 46px ${FONT}`; const w = ctx.measureText(sub).width + 52; ctx.fillStyle = 'rgba(20,30,70,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 200, w, 72, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(sub, 540, y0 + 237); ctx.restore(); }
  }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
