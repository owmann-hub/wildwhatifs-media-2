import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, stars, softTex, carGeos, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Dec 31 episode: "What if every year passed in one second?"  TYPE RACE, ESCALATE (whole planet), New Year's Eve. Owner's own idea:
// you and Mittens stay outside time while the whole world ages around you.
// COUNTER (own): YEAR 2026 -> 2027.. -> 2042 -> 2086 -> 2626 -> 3000 -> 88,426 -> 606,826 -> 31,538,026 (label = where).
// Places: E Earth from space far in the future, framed on Australia slid 2,000 km north (frame 0) -> REWIND -> A your front lawn at 11:59:59 PM
// (street kit v2, lawn chair, party hats, the neighbour's baby) -> seasons strobe under a blurred Sun band -> the baby grows up and drives off ->
// he's a grandpa -> (15 s) crane up: towers rise around your lawn -> the tourist plaza (THE AGELESS CAT), Mittens' stare -> night: the Big Dipper
// changes shape -> high crane: ice ages sweep over the towers -> Earth from space: Australia slides north.
// Dec 28 rules: jointed people, cinematic camera (push-ins, orbits, crane, handheld drift), detailed lived-in places.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.7, l2: 4.9, l3: 8.25, l4: 11.3, l5: 14.05, l6: 17.7, ST: 20.35, l7: 21.9, l8: 26.05, l9: 30.45, l10: 35.0 };
const TOT = 38.4; export { TOT, T };
const HOLD = 1.9, RW = 2.6, MID = 5.25, STE = 21.8, GROW = 8.5, DRIVE = 10.0, OLD = 11.45, TOW = 14.15, NIGHT = T.l7, ICE = T.l8, SPACE = T.l9, SLIDE = 32.0;
const HX = 1.0, HZ = 6.1; // your lawn chair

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
    Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; }
  function sitPose(Q) { Q.legL.rotation.x = Q.legR.rotation.x = -1.45; Q.legL.userData.low.rotation.x = Q.legR.userData.low.rotation.x = 1.45; Q.armL.rotation.set(-0.5, 0, -0.15); Q.armR.rotation.set(-0.5, 0, 0.15); Q.armL.userData.low.rotation.x = Q.armR.userData.low.rotation.x = -0.6; }
  function walk(Q, t, k = 1, sp = 8) { const s = Math.sin(t * sp); Q.legL.rotation.x = 0.55 * s * k; Q.legR.rotation.x = -0.55 * s * k; Q.legL.userData.low.rotation.x = 0.5 * Math.max(0, -s) * k + 0.1; Q.legR.userData.low.rotation.x = 0.5 * Math.max(0, s) * k + 0.1;
    Q.armL.rotation.x = -0.45 * s * k; Q.armR.rotation.x = 0.45 * s * k; Q.armL.userData.low.rotation.x = -0.5; Q.armR.userData.low.rotation.x = -0.5; Q.group.position.y += 0.04 * Math.abs(Math.cos(t * sp)) * k; }
  function wave(Q, t, side = 'R') { const A = side === 'R' ? Q.armR : Q.armL, s = side === 'R' ? 1 : -1; A.rotation.set(-2.5, 0, 0.35 * s + 0.35 * s * Math.sin(t * 9)); A.userData.low.rotation.x = -0.6; }
  function phoneUp(Q) { Q.armR.rotation.set(-1.75, 0, 0.25); Q.armR.userData.low.rotation.x = -0.9; Q.armL.rotation.set(-1.55, 0, -0.2); Q.armL.userData.low.rotation.x = -1.1; }
  const hand = (Q, side = 'R') => { Q.group.updateMatrixWorld(true); (side === 'R' ? Q.armR : Q.armL).userData.end.getWorldPosition(tv); return tv.clone(); };

  // ---------- cast ----------
  const P = makePerson(THREE, { shirt: 0x2f9be0, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); jointify(P);
  const MUM = makePerson(THREE, { shirt: 0x9a4ad0, pants: 0x2a2a3a, hair: 0x2a1a12, skin: 0xd8a47e, shoe: 0xffffff, seed: 23, hairStyle: 'long', headScale: 1.2 }); jointify(MUM); // the neighbour (the baby's mum)
  const BABY = makePerson(THREE, { shirt: 0x6ad0a0, pants: 0x6ad0a0, hair: 0x3a2416, skin: 0xd8a47e, shoe: 0xffffff, seed: 31, hairStyle: 'short', headScale: 1.5 }); jointify(BABY); // grows into the teen
  const OLDM = makePerson(THREE, { shirt: 0x6ad0a0, pants: 0x4a4a58, hair: 0xeeeeee, skin: 0xd09a72, shoe: 0x5a3a22, seed: 33, hairStyle: 'short', headScale: 1.2 }); jointify(OLDM); // the grandpa (same green shirt)
  const KID = makePerson(THREE, { shirt: 0xffb020, pants: 0x2f5fa8, hair: 0x3a2416, skin: 0xd8a47e, shoe: 0xffffff, seed: 37, hairStyle: 'short', headScale: 1.4 }); jointify(KID); // his grandkid
  const TOUR = [0xc94f4f, 0x3a7bd5, 0xf2c14e, 0x4caf7a, 0x8e5bb5, 0xf28c38, 0x2bb3b1, 0xeeeeee].map((c, i) => { const Q = makePerson(THREE, { shirt: c, pants: [0x2b2f3a, 0x4a3a2a, 0x2f3f5a][i % 3], hair: [0x3a2416, 0xd8b060, 0x111111, 0x8a4a20][i % 4], skin: [0xf1c6a5, 0xd8a47e, 0xb5835a, 0x8d5a3b][i % 4], seed: 50 + i, hairStyle: i % 3 === 1 ? 'long' : 'short', headScale: 1.2 }); jointify(Q); return Q; });
  for (const Q of [P, MUM, BABY, OLDM, KID, ...TOUR]) Q.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const hat = (Q, c) => { const h = new THREE.Group(); h.position.set(0.02, 0.33, -0.01); h.rotation.z = -0.15; Q.headPivot.add(h); mesh(new THREE.ConeGeometry(0.085, 0.24, 18), M(c, 0.5), 0, 0.1, 0, h); mesh(SP(0.03, 10, 8), M(0xffffff, 0.6), 0, 0.23, 0, h); return h; };
  hat(P, 0xffd23f); hat(MUM, 0xff5ab0);
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat; const mitHat = new THREE.Group(); mitHat.position.set(0.03, 0.2, 0.04); mitHat.rotation.z = -0.25; MC.headPivot.add(mitHat); mesh(new THREE.ConeGeometry(0.05, 0.14, 14), M(0x5ad0ff, 0.5), 0, 0.06, 0, mitHat); mesh(SP(0.018, 8, 6), M(0xffffff, 0.6), 0, 0.135, 0, mitHat);
  // the grandpa's cane, phones
  const cane = new THREE.Group(); mesh(CY(0.015, 0.015, 0.9, 8), M(0x6a4a2a, 0.6), 0, -0.45, 0, cane); OLDM.armL.userData.end.add(cane);
  const phones = TOUR.map(Q => { const ph = new THREE.Group(); mesh(RB(0.08, 0.15, 0.012, 0.01), M(0x22262e, 0.3, 0.5), 0, 0, 0, ph); const fl = new THREE.Sprite(glowMat(0xffffff, 0)); fl.position.set(0, 0.05, -0.02); fl.scale.setScalar(0.6); ph.add(fl); Q.armR.userData.end.add(ph); ph.position.set(0, -0.06, 0.05); ph.userData.fl = fl; return ph; });
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3);

  // ================= THE STREET (street kit v2) =================
  const ST = await createStreet({ THREE, W, H }); const SA = ST.scene; const camA = ST.camera; camA.far = 5000;
  SA.remove(SA.children[SA.children.length - 1]); SA.remove(SA.children[SA.children.length - 1]); // the kit's own hero + cat
  const KITPROPS = SA.children.filter(o => !o.isLight && !(o.material && o.material.uniforms) && !(o.isMesh && o.geometry.type === 'PlaneGeometry'));
  const kitSun = SA.children.find(o => o.isDirectionalLight), kitHemi = SA.children.find(o => o.isHemisphereLight), kitSky = SA.children.find(o => o.material && o.material.uniforms && o.material.uniforms.zen);
  kitSky.scale.setScalar(2400); { const c = kitSun.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.far = 400; c.updateProjectionMatrix(); }
  const HOUSE = [], TREES = [], CARS = [];
  for (const o of [...SA.children]) { if (o.isGroup && o.children.length > 30) HOUSE.push(o); else if (o.isGroup && o.children.length === 10) TREES.push(o); else if (o.isGroup && (Math.abs(o.position.z - 11.2) < 0.01 || Math.abs(o.position.z - 16.8) < 0.01)) CARS.push(o); }
  HOUSE.forEach(h => { h.userData.walls = []; h.traverse(o => { if (o.isMesh && o.material.map && o.material.roughness === 0.75) { o.material = o.material.clone(); h.userData.walls.push(o.material); } }); });
  TREES.forEach(g => g.userData.s = g.scale.x);
  const ground = SA.children.find(o => o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 600); const grassBase = ground.material.color.clone();
  const LEAF = []; SA.traverse(o => { if (o.isMesh && o.material.flatShading && !LEAF.includes(o.material)) LEAF.push(o.material); }); LEAF.forEach(m => m.userData.base = m.color.clone());
  const roofs = []; HOUSE.forEach(h => h.traverse(o => { if (o.isMesh && o.material.map && o.material.roughness === 0.85) { if (!roofs.includes(o.material)) roofs.push(o.material); } })); roofs.forEach(m => m.userData.base = m.color.clone());
  const winM = new THREE.MeshPhysicalMaterial({ color: 0x4d6f8f, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffb866, emissiveIntensity: 1.1 });
  HOUSE.forEach(h => h.traverse(o => { if (o.isMesh && o.material.clearcoat === 1 && o.material.emissive && o.material.emissive.getHex() === 0xffb866) o.material = winM; }));
  const moon = new THREE.DirectionalLight(0x8aa8ff, 0); moon.position.set(30, 50, 40); SA.add(moon);
  const nightStars = stars(THREE, 3000, 2000, 3); nightStars.material.size = 3; nightStars.material.map = soft; nightStars.material.transparent = true; nightStars.material.depthWrite = false; nightStars.material.fog = false; SA.add(nightStars);
  const lampL = [-24, -3, 18].map(x => { const l = new THREE.PointLight(0xffd8a0, 22, 18, 1.4); l.position.set(x, 4.6, 9.0); SA.add(l); return l; });
  // New Year's Eve detail on your lawn: lawn chair, side table with a clock radio + snacks, string lights on the porch, a banner, confetti; the neighbour's stroller
  const BULBS = []; const bulbC = [0xff5a5a, 0xffd23f, 0x5aff8a, 0x5ab0ff, 0xff8af0];
  { const r = rng(12); for (const h of HOUSE) { if (h.position.z > 14) continue; for (let i = 0; i < 26; i++) { const x = h.position.x - 4.3 + i * 0.34, y = 5.9 - 0.22 * Math.sin((i % 13) / 12 * Math.PI); const b = mesh(SP(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: bulbC[i % 5], emissive: bulbC[i % 5], emissiveIntensity: 2.4 }), x, y, h.position.z + 3.62, SA); b.castShadow = false; BULBS.push(b); } }
    const cg = new THREE.PlaneGeometry(0.07, 0.04); for (let i = 0; i < 200; i++) { const c = mesh(cg, new THREE.MeshStandardMaterial({ color: bulbC[i % 5], roughness: 0.6, side: THREE.DoubleSide }), -4 + r() * 22, 0.07, 4.4 + r() * 3.6, SA); c.rotation.set(-Math.PI / 2, 0, r() * 6); c.castShadow = false; } }
  const bt = canvasTex(1024, 180, (g, w, h) => { g.fillStyle = '#16204a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.font = '900 104px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAPPY 2027!', w / 2, h / 2 + 6); });
  const ban = mesh(new THREE.PlaneGeometry(4.0, 0.7), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0, 3.75, 3.62, SA); ban.castShadow = false;
  const chair = new THREE.Group(); chair.position.set(HX, 0, HZ); chair.rotation.y = 0.15; SA.add(chair); mesh(RB(0.62, 0.06, 0.55, 0.02), M(0xe04a4a, 0.6), 0, 0.42, 0, chair); { const bk = mesh(RB(0.62, 0.6, 0.06, 0.02), M(0xe04a4a, 0.6), 0, 0.72, -0.28, chair); bk.rotation.x = -0.25; } for (const sx of [-0.3, 0.3]) { mesh(CY(0.015, 0.015, 0.45, 6), M(0xb8bcc2, 0.3, 0.8), sx, 0.22, 0.2, chair); mesh(CY(0.015, 0.015, 0.45, 6), M(0xb8bcc2, 0.3, 0.8), sx, 0.22, -0.2, chair); mesh(RB(0.05, 0.04, 0.5, 0.015), M(0xb8bcc2, 0.3, 0.8), sx, 0.62, 0, chair); }
  const table = new THREE.Group(); table.position.set(HX + 0.75, 0, HZ + 0.15); SA.add(table); mesh(CY(0.24, 0.24, 0.04, 20), M(0xf2f2f2, 0.5), 0, 0.5, 0, table); mesh(CY(0.02, 0.02, 0.5, 8), M(0xb8bcc2, 0.3, 0.8), 0, 0.25, 0, table);
  mesh(RB(0.2, 0.1, 0.08, 0.02), M(0x2a2a30, 0.4), -0.05, 0.57, 0, table); const radioScr = mesh(new THREE.PlaneGeometry(0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xff5040 }), -0.05, 0.575, 0.042, table); radioScr.castShadow = false;
  mesh(CY(0.08, 0.05, 0.06, 16), M(0xf4f4f4, 0.4), 0.1, 0.55, 0.08, table); for (let i = 0; i < 6; i++) mesh(SP(0.022, 8, 6), M(0xe0a040, 0.6), 0.1 + Math.cos(i) * 0.03, 0.59, 0.08 + Math.sin(i) * 0.03, table);
  const stroller = new THREE.Group(); stroller.position.set(12.2, 0, 5.6); stroller.rotation.y = -0.6; SA.add(stroller); mesh(RB(0.55, 0.35, 0.8, 0.12), M(0x5a8ad0, 0.6), 0, 0.62, 0, stroller); const hood = mesh(new THREE.SphereGeometry(0.33, 18, 10, 0, Math.PI, 0, Math.PI / 2), M(0x3a6ab0, 0.6), 0, 0.78, -0.22, stroller); hood.rotation.y = Math.PI / 2;
  for (const [x, z] of [[-0.25, 0.3], [0.25, 0.3], [-0.25, -0.3], [0.25, -0.3]]) { const w = mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 16), M(0x222222, 0.7), x, 0.13, z, stroller); w.rotation.y = Math.PI / 2; } mesh(CY(0.015, 0.015, 0.7, 6).rotateX(0.6), M(0xb8bcc2, 0.3, 0.8), 0, 0.95, 0.52, stroller);
  // the teen's small car in the neighbour's driveway
  const { body: cbody, top: ctop } = carGeos(THREE); const tcar = new THREE.Group(); tcar.position.set(17.6, 0, 7.5); tcar.rotation.y = Math.PI / 2; SA.add(tcar);
  { const paint = new THREE.MeshPhysicalMaterial({ color: 0x3ad08a, roughness: 0.25, metalness: 0.5, clearcoat: 1 }); mesh(cbody, paint, 0, 0, 0, tcar); mesh(ctop, new THREE.MeshPhysicalMaterial({ color: 0x1c2430, roughness: 0.05, clearcoat: 1 }), 0, 0, 0, tcar); tcar.scale.setScalar(0.8); }
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, color: 0x8af0c0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); SA.add(streak);
  // snow (winter phase of every year) + leaves (autumn)
  const NSN = 2500, snG = new THREE.BufferGeometry(); snG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSN * 3), 3)); const snow = new THREE.Points(snG, new THREE.PointsMaterial({ map: soft, color: 0xffffff, size: 0.12, transparent: true, opacity: 0, depthWrite: false })); snow.frustumCulled = false; SA.add(snow);
  const SNS = Array.from({ length: NSN }, (_, i) => { const r = rng(i * 3 + 1); return [r() * 40 - 15, r() * 14, r() * 30 - 6, r()]; });
  // the Sun band: 365 sunrises a second blur into one glowing arc across the sky that swings north-south once a second (seasons)
  const bandG = new THREE.Group(); bandG.position.set(HX, 0, HZ); SA.add(bandG);
  const bandM = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.TorusGeometry(900, 26, 12, 120, Math.PI), bandM); bandG.add(band); const band2 = new THREE.Mesh(new THREE.TorusGeometry(900, 70, 12, 120, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); bandG.add(band2);
  // ---- towers (600 years): glass towers rising on every lot around your lawn; a plaza with your patch of grass kept in the middle ----
  const R1 = rng(51); const wt = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#1a2230'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { g.fillStyle = R1() < 0.55 ? '#ffd9a0' : R1() < 0.5 ? '#9fc8ff' : '#2a3a52'; g.fillRect(x, y, 8, 9); } });
  const towerMs = [0x8fb4d8, 0xc8d8e8, 0x9aa8b8, 0x6a8ab0, 0xd8c8b0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.4, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.25, map: wt }));
  const TOWERS = []; { const r = rng(61); for (let gx = -6; gx <= 6; gx++) for (let gz = -5; gz <= 5; gz++) { const x = HX + gx * 13 + (r() - 0.5) * 3, z = HZ + gz * 13 + (r() - 0.5) * 3; if (Math.hypot(x - HX, z - HZ) < 11) continue; const d = Math.hypot(x - HX, z - HZ);
      const h = 25 + Math.pow(r(), 1.5) * 150 * (d < 60 ? 1 : 0.7), w = 7 + r() * 4; const g = new THREE.Group(); g.position.set(x, 0, z); SA.add(g); const b = mesh(BX(w, h, w), towerMs[(gx + gz + 20) % 5], 0, h / 2, 0, g); b.material.map.repeat && 0; mesh(BX(w + 0.6, 1.2, w + 0.6), M(0xdfe4ea, 0.4, 0.3), 0, h + 0.6, 0, g); if (r() < 0.4) mesh(CY(0.2, 0.2, 10, 6), M(0xc0c4cc, 0.4, 0.6), 0, h + 5, 0, g);
      g.visible = false; TOWERS.push({ g, d, t0: TOW + 0.15 + d / 90 * 2.0 + r() * 0.4, ph: r() * 10, h }); } }
  const plazaT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8c2b8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = (x + y) % 64 ? '#bdb6aa' : '#d4cec4'; g.fillRect(x + 1, y + 1, 30, 30); } }, [60, 60]);
  const plaza = mesh(new THREE.RingGeometry(4.0, 300, 64), new THREE.MeshStandardMaterial({ map: plazaT, roughness: 0.8, transparent: true, opacity: 0 }), HX, 0.09, HZ, SA); plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
  const PLZ = new THREE.Group(); SA.add(PLZ); { const r = rng(71); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + 0.2, rr = 7.5 + (i % 2) * 2.5; const g = new THREE.Group(); g.position.set(HX + Math.cos(a) * rr, 0, HZ + Math.sin(a) * rr); PLZ.add(g);
    if (i % 2 === 0) { mesh(CY(0.7, 0.8, 0.5, 16), M(0x8a8f98, 0.6), 0, 0.25, 0, g); mesh(CY(0.08, 0.1, 1.6, 8), M(0x6b4a32, 0.9), 0, 1.1, 0, g); for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry(0.55 + r() * 0.2, 1), M([0x4f8f3a, 0x5fa043, 0x3f7a30][k % 3], 0.85), (r() - 0.5) * 0.6, 2.0 + r() * 0.5, (r() - 0.5) * 0.6, g); }
    else { mesh(CY(0.05, 0.07, 3.6, 8), M(0x2b2f36, 0.35, 0.7), 0, 1.8, 0, g); const b = mesh(SP(0.18, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd890, emissiveIntensity: 2 }), 0, 3.65, 0, g); b.castShadow = false; mesh(RB(1.4, 0.08, 0.45, 0.02), M(0x8a5a3a, 0.8), 0.9, 0.45, 0, g); mesh(BX(0.06, 0.45, 0.4), M(0x2a2a2a, 0.5, 0.6), 0.3, 0.22, 0, g); mesh(BX(0.06, 0.45, 0.4), M(0x2a2a2a, 0.5, 0.6), 1.5, 0.22, 0, g); } } }
  // the tourist spot: a little fence around your lawn patch, a sign
  const fenceG = new THREE.Group(); fenceG.position.set(HX, 0, HZ); SA.add(fenceG); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; mesh(CY(0.04, 0.04, 0.9, 8), M(0xd8b04a, 0.3, 0.8), Math.cos(a) * 3.6, 0.45, Math.sin(a) * 3.6, fenceG); mesh(SP(0.06, 8, 6), M(0xd8b04a, 0.3, 0.8), Math.cos(a) * 3.6, 0.92, Math.sin(a) * 3.6, fenceG); }
  mesh(new THREE.TorusGeometry(3.6, 0.03, 6, 80).rotateX(Math.PI / 2), M(0xb02a3a, 0.6), 0, 0.8, 0, fenceG);
  const signT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#16204a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23f'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.font = '900 64px Inter, sans-serif'; g.fillText('THE AGELESS', w / 2, 100); g.fillText('CAT', w / 2, 170); g.fillStyle = '#fff'; g.font = '700 30px Inter, sans-serif'; g.fillText('SAME CAT SINCE 2026', w / 2, 222); });
  const sign = new THREE.Group(); sign.position.set(HX - 1.3, 0, HZ + 4.7); sign.rotation.y = 0.15; SA.add(sign); mesh(RB(1.7, 0.85, 0.06, 0.02), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.6, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.2 }), 0, 1.75, 0, sign); for (const sx of [-0.7, 0.7]) mesh(CY(0.04, 0.04, 1.4, 8), M(0x2a2a2a, 0.5, 0.6), sx, 0.7, -0.05, sign);
  // the Big Dipper (7 stars + lines), high in the north; it changes shape over 86,400 years
  const DIP0 = [[0, 0], [0, -0.9], [1.1, -1.1], [1.2, -0.3], [2.2, -0.1], [3.1, 0.2], [4.1, -0.4]], DIP1 = [[-0.6, 0.75], [0, -0.9], [1.1, -1.1], [1.2, -0.3], [2.2, -0.1], [3.1, 0.2], [4.6, -1.5]];
  const dipG = new THREE.Group(); SA.add(dipG); const dipS = DIP0.map(() => { const s = new THREE.Sprite(glowMat(0xeaf2ff, 1)); s.scale.setScalar(26); dipG.add(s); return s; });
  const dipL = new THREE.Line(new THREE.BufferGeometry().setFromPoints(DIP0.map(() => V3(0, 0, 0))), new THREE.LineBasicMaterial({ color: 0x9ac8ff, transparent: true, opacity: 0.7, fog: false })); dipG.add(dipL);
  const dipC = V3(HX - 60, 1500, HZ - 600).normalize().multiplyScalar(1600); const dipN = dipC.clone().normalize(), dipX = V3(1, 0, 0).addScaledVector(dipN, -dipN.x).normalize(), dipY = dipN.clone().cross(dipX).normalize();
  // the ice sheet (ice ages): a terraced wall of ice that sweeps in from the north and buries the towers
  const iceT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8f2fa'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 9000; i++) { g.fillStyle = ['#d0e4f4', '#f8fcff', '#b8d4ec', '#c8e0f0'][i % 4]; g.globalAlpha = 0.5; g.fillRect(r() * w, r() * h, 2 + r() * 8, 1 + r() * 3); } g.globalAlpha = 1; for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(120,170,210,0.5)'; g.lineWidth = 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 20; g.lineTo(x, y); } g.stroke(); } }, [40, 40]);
  const iceM = new THREE.MeshStandardMaterial({ map: iceT, color: 0x9ec4ea, roughness: 0.35, metalness: 0.05, emissive: 0x1a3a60, emissiveIntensity: 0.08 });
  const iceG = new THREE.Group(); SA.add(iceG); for (let k = 0; k < 4; k++) { const hgt = 62 + k * 55; const b = mesh(RB(1600, hgt, 900, 14), iceM, 0, hgt / 2 - 2, -450 - k * 160, iceG); b.castShadow = true; }
  iceG.visible = false;
  const iceDust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(1200 * 3), 3)), new THREE.PointsMaterial({ map: soft, color: 0xffffff, size: 6, transparent: true, opacity: 0, depthWrite: false })); iceDust.frustumCulled = false; SA.add(iceDust);
  SA.add(P.group, MUM.group, BABY.group, OLDM.group, KID.group, mit, faceL); TOUR.forEach(Q => SA.add(Q.group));

  // ================= EARTH FROM SPACE, 31 million years later =================
  const SE = new THREE.Scene(); SE.background = new THREE.Color(0x01020a); const RE = 100;
  const stE = stars(THREE, 9000, 20000, 5); stE.material.size = 3.2; stE.material.map = soft; stE.material.transparent = true; stE.material.depthWrite = false; SE.add(stE);
  SE.add(new THREE.HemisphereLight(0x8ab0ff, 0x101420, 0.95)); const sunE = new THREE.DirectionalLight(0xfff4e0, 2.6); sunE.position.set(-60, 160, 420); SE.add(sunE);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/assets/earth_atmos_2048.jpg'; }); // texture from the three.js examples (MIT), NASA Blue Marble based
  const EW = 2048, EH = 1024; const lonX = lon => (lon + 180) / 360 * EW, latY = lat => (90 - lat) / 180 * EH;
  // Australia's box on the map (lon 112..155 E, lat -9..-45) -> cut it out, paint ocean, paste it on its own layer
  const ax0 = Math.floor(lonX(112)), ax1 = Math.ceil(lonX(155)), ay0 = Math.floor(latY(-9.5)), ay1 = Math.ceil(latY(-44.5));
  const baseC = document.createElement('canvas'); baseC.width = EW; baseC.height = EH; const bg = baseC.getContext('2d'); bg.drawImage(img, 0, 0, EW, EH);
  const src = bg.getImageData(ax0, ay0, ax1 - ax0, ay1 - ay0); const ocean = bg.getImageData(Math.floor(lonX(100)), Math.floor(latY(-35)), 1, 1).data;
  const ausC = document.createElement('canvas'); ausC.width = EW; ausC.height = EH; const ag = ausC.getContext('2d'); const cut = ag.createImageData(src.width, src.height); const isLand = (d, i) => !(d[i + 2] > d[i] + 22 && d[i + 2] > d[i + 1] - 4) || (d[i] > 150 && d[i + 1] > 150);
  const mask = new Uint8Array(src.width * src.height);
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) { const i = (y * src.width + x) * 4; const lon = 112 + x / src.width * 43, lat = -9.5 - y / src.height * 35; const inAus = lat < -10.6 || lon > 141.2 && lat < -10.0; // keep New Guinea / Indonesia on the base map
    if (inAus && lon > 113 && lon < 154 && lat > -44 && isLand(src.data, i)) { mask[y * src.width + x] = 1; cut.data[i] = src.data[i]; cut.data[i + 1] = src.data[i + 1]; cut.data[i + 2] = src.data[i + 2]; cut.data[i + 3] = 255; src.data[i] = ocean[0]; src.data[i + 1] = ocean[1]; src.data[i + 2] = ocean[2]; } }
  bg.putImageData(src, ax0, ay0); ag.putImageData(cut, ax0, ay0);
  const ghostC = document.createElement('canvas'); ghostC.width = EW; ghostC.height = EH; const gg = ghostC.getContext('2d'); gg.fillStyle = '#ffffff';
  for (let y = 1; y < src.height - 1; y++) for (let x = 1; x < src.width - 1; x++) { const k = y * src.width + x; if (mask[k] && (!mask[k - 1] || !mask[k + 1] || !mask[k - src.width] || !mask[k + src.width])) { if (((x + y) >> 3) % 2 === 0) gg.fillRect(ax0 + x - 1, ay0 + y - 1, 3, 3); } }
  const mkT = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const earthG = new THREE.Group(); SE.add(earthG);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 128, 64), new THREE.MeshStandardMaterial({ map: mkT(baseC), roughness: 0.85 })); earthG.add(earth);
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.002, 128, 64), new THREE.MeshBasicMaterial({ map: mkT(ghostC), transparent: true, opacity: 0.95, depthWrite: false, color: 0xffe070 })); earthG.add(ghost);
  const ausPiv = new THREE.Group(); earthG.add(ausPiv); const aus = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.004, 128, 64), new THREE.MeshStandardMaterial({ map: mkT(ausC), transparent: true, roughness: 0.85, alphaTest: 0.5 })); ausPiv.add(aus);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.012, 96, 48), new THREE.MeshStandardMaterial({ map: canvasTex(2048, 1024, (g, w, h) => { const r = rng(8); g.clearRect(0, 0, w, h); g.filter = 'blur(7px)'; for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.16})`; g.beginPath(); g.ellipse(r() * w, h * (0.08 + r() * 0.84), 8 + r() * 26, 4 + r() * 10, r() * 3, 0, 7); g.fill(); } }), transparent: true, opacity: 0.07, depthWrite: false, roughness: 1 })); earthG.add(clouds);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.03, 96, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*f*1.8; }` })); SE.add(atm);
  // the Sun band in space: the Sun circling once a second, blurred into a ring of light
  const sband = new THREE.Mesh(new THREE.TorusGeometry(2600, 60, 12, 160), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); sband.rotation.set(1.25, 0.2, 0); SE.add(sband);
  const sband2 = new THREE.Mesh(new THREE.TorusGeometry(2600, 200, 12, 160), new THREE.MeshBasicMaterial({ color: 0xff9a40, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending })); sband2.rotation.copy(sband.rotation); SE.add(sband2);
  const sph = (lat, lon) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return V3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); }; // three.js sphere uv mapping (u = (lon+180)/360)
  const AUS_C = V3(), AUS_N = V3(); const ausAxis = sph(0, 134 - 90).normalize(); // rotating about this axis moves Australia north along 134 E
  const SLIDE_DEG = 18.5; // 2,000+ km north (1 degree = 111 km)
  const homeDir = sph(43, -83), ausDir0 = sph(-25, 134);
  const camE = new THREE.PerspectiveCamera(40, W / H, 0.05, 50000);
  const crash = new THREE.Sprite(glowMat(0xffc070, 0.5)); SE.add(crash);

  // ---------- frame 0 / rewind / timeline ----------
  let FIRST = false;
  function update(tv0) { let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.02 - tv0 * 1.0; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.02 - HOLD * 1.0, RW, Math.pow(u, 0.6)); } else tt = tv0;
    if (!FIRST) { FIRST = true; updateS(tt); } const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; } return out; }

  // the year counter
  const KEYS = [[MID, 2026], [T.l3, 2029.2], [T.l3 + 0.9, 2042], [T.l4, 2049], [T.l4 + 1.0, 2086], [T.l5, 2098], [T.l5 + 1.8, 2626], [T.l6, 2640], [T.l6 + 0.8, 3000], [T.l7, 3008], [T.l7 + 1.2, 88426], [T.l8, 88800], [T.l8 + 1.3, 606826], [T.l9, 610000], [T.l9 + 2.6, 31538026], [TOT, 31540000]];
  function yearAt(tt) { if (tt < MID) return 2026; for (let i = 0; i < KEYS.length - 1; i++) { const [a, ya] = KEYS[i], [b, yb] = KEYS[i + 1]; if (tt < b) { const u = (tt - a) / (b - a); return yb - ya > 30 ? Math.exp(lerp(Math.log(ya), Math.log(yb), easeOut(u))) : lerp(ya, yb, u); } } return 31540000; }
  // seasons: one full year cycle per second (winter -> spring -> summer -> autumn)
  const cW = new THREE.Color(0xf4f8ff), cSp = new THREE.Color(0x7ac85a), cSu = new THREE.Color(0x4f8f3a), cAu = new THREE.Color(0xe08a2a);
  function seasonCol(ph, base) { const p = ((ph % 1) + 1) % 1; const c = new THREE.Color(); if (p < 0.25) c.copy(cW).lerp(cSp, smooth(0.15, 0.25, p)); else if (p < 0.5) c.copy(cSp).lerp(base || cSu, smooth(0.25, 0.4, p)); else if (p < 0.75) c.copy(base || cSu).lerp(cAu, smooth(0.6, 0.72, p)); else c.copy(cAu).lerp(cW, smooth(0.82, 0.95, p)); return c; }

  function updateS(tt) {
    const out = { tt, env: 0.3, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.4, bloomThreshold: 0.85, bloomRadius: 0.5, vignette: 0.3, dof: 0 };
    const loc = tt < MID ? 'A' : tt < T.l3 ? 'A2' : tt < T.l4 ? 'A3' : tt < T.l5 ? 'A4' : tt < T.l6 ? 'B' : tt < T.ST ? 'B2' : tt < NIGHT ? 'STARE' : tt < ICE ? 'C' : tt < SPACE ? 'D' : 'E';
    let mm = 'neutral', pos, look, fov = 50, focus = P.head, S = SA, cam = camA, pf = 1.2, handheld = 0.6;
    if (loc !== 'E') {
      for (const Q of [P, MUM, BABY, OLDM, KID, ...TOUR]) stand(Q); MC.headPivot.rotation.set(0, 0, 0); mit.rotation.set(0, 0, 0); mit.visible = true; mit.scale.setScalar(0.85);
      // you + Mittens: always the same, in the lawn chair, in your party hats
      P.group.position.set(HX, 0.02, HZ); P.group.rotation.y = 0.15; sitPose(P); P.armR.rotation.set(-0.6, 0, 0.25); P.armR.userData.low.rotation.x = -0.5;
      mit.position.set(HX - 0.75, 0, HZ + 0.25); mit.rotation.y = 0.5;
      const yr = yearAt(tt), timeOn = tt >= MID, ph = (tt - MID) * 1.0;
      // ---- light: night before midnight; after it, the blurred average of 365 days a second (steady light, Sun band), night again for the stars ----
      const U = kitSky.material.uniforms, fog = SA.fog; const night = tt < MID || loc === 'C' || loc === 'STARE' && false;
      if (night) { U.zen.value.set(0x050b26); U.hor.value.set(0x1c2c62); U.sunDir.value.set(0, -1, 0); fog.color.set(0x0e1838); fog.near = 60; fog.far = 900; kitSun.intensity = 0; kitHemi.intensity = 0.25; kitHemi.color.set(0x5a78c8); moon.intensity = 0.55; nightStars.visible = true; nightStars.material.opacity = 0.9; winM.emissiveIntensity = 1.1; lampL.forEach(l => l.intensity = 22); bandM.opacity = 0; band2.material.opacity = 0; }
      else { const fl = 0.93 + 0.07 * Math.sin(tt * 61) * Math.sin(tt * 23); U.zen.value.set(0x5a7ab8); U.hor.value.set(0xc8d4e4); U.sunDir.value.set(0, 0.4, -1).normalize(); fog.color.set(0xc0ccdc); fog.near = 80; fog.far = 1400; kitSun.color.set(0xfff2e0); kitSun.intensity = 1.9 * fl; const sw = Math.sin(ph * Math.PI * 2);
        kitSun.position.set(HX + 20 * Math.sin(tt * 0.7), 60 + 18 * sw, HZ - 50); kitSun.target.position.set(HX, 0, HZ); kitHemi.intensity = 0.8; kitHemi.color.set(0xdce8ff); moon.intensity = 0; nightStars.visible = false; winM.emissiveIntensity = 0.3; lampL.forEach(l => l.intensity = 2);
        const bk = smooth(MID, MID + 0.4, tt); bandM.opacity = 0.75 * bk * (loc === 'D' ? 0.4 : 1); band2.material.opacity = 0.16 * bk * (loc === 'D' ? 0.3 : 1); bandG.rotation.set(-0.55 - 0.32 * sw, 0, 0); }
      kitSun.target.updateMatrixWorld();
      // ---- seasons: grass, leaves, roofs (snow), falling snow ----
      if (timeOn && loc !== 'C' && loc !== 'D') { const sc = seasonCol(ph, grassBase); ground.material.color.copy(sc.clone().lerp(grassBase, 0.35)); LEAF.forEach(m => m.color.copy(seasonCol(ph, m.userData.base))); const p = ((ph % 1) + 1) % 1, wint = p > 0.86 || p < 0.16 ? 1 : 0; roofs.forEach(m => m.color.copy(m.userData.base).lerp(cW, 0.8 * wint)); snow.material.opacity = 0.85 * wint;
        const a = snG.attributes.position.array; for (let i = 0; i < NSN; i++) { const [x, y, z, s] = SNS[i]; a[i * 3] = HX + x + Math.sin(tt * 2 + s * 9) * 0.3; a[i * 3 + 1] = ((y - tt * (1.5 + s)) % 14 + 14) % 14; a[i * 3 + 2] = z; } snG.attributes.position.needsUpdate = true; }
      else { ground.material.color.copy(loc === 'D' ? new THREE.Color(0xb8c6d6) : grassBase); LEAF.forEach(m => m.color.copy(m.userData.base)); roofs.forEach(m => m.color.copy(m.userData.base)); snow.material.opacity = 0; }
      // ---- the street ages: houses repainted, trees grow, then towers replace everything ----
      const gen = Math.floor(Math.max(0, yr - 2026) / 12); const PAL = [0xe9d7b4, 0xbcd4e6, 0xf1e3c8, 0xd9c2e0, 0xcfe2c8, 0xf0c8b0, 0xc8e0e8, 0xf2e0a0];
      HOUSE.forEach((h, i) => { h.userData.walls.forEach(m => m.color.set(gen > 0 && yr < 2500 ? PAL[(i + gen * 3) % 8] : 0xffffff)); });
      TREES.forEach((g, i) => g.scale.setScalar(g.userData.s * (1 + 0.9 * smooth(2027, 2086, yr))));
      const tw = smooth(TOW - 0.1, TOW + 1.3, tt); // houses sink as the towers rise
      HOUSE.forEach((h, i) => { const k = clamp((tt - (TOW + 0.1 + (i % 5) * 0.12)) / 0.6); h.visible = k < 1; h.scale.set(1, 1 - k * 0.999, 1); }); CARS.forEach(c => c.visible = tt < TOW + 0.3 && Math.abs(c.position.x - 10) > 1); TREES.forEach(g => g.visible = tt < TOW + 0.6); ban.visible = tt < TOW + 0.3; BULBS.forEach(b => b.visible = tt < TOW + 0.3); KITPROPS.forEach(o => { if (!HOUSE.includes(o) && !TREES.includes(o) && !CARS.includes(o)) o.visible = tt < TOW + 0.5; }); PLZ.visible = tt > TOW + 0.6 && loc !== 'D';
      plaza.material.opacity = tt > TOW ? smooth(TOW + 0.4, TOW + 1.2, tt) : 0; plaza.visible = tt > TOW;
      const rebuild = loc === 'C' || loc === 'D'; // cities rise and fall: towers blink in and out of existence
      TOWERS.forEach((o, i) => { const k = clamp((tt - o.t0) / 0.9); let s = easeOut(k); if (rebuild) { const cyc = ((tt * (loc === 'D' ? 1.4 : 0.9) + o.ph) % 1); s = cyc < 0.7 ? 1 : cyc < 0.85 ? 1 - (cyc - 0.7) / 0.15 : (cyc - 0.85) / 0.15; s = Math.max(0.02, s) * (0.6 + 0.4 * Math.sin(o.ph * 3) ** 2) * (loc === 'C' ? (o.d < 45 ? 0.12 : 0.35) : 1); if (loc === 'D') s = 1; } o.g.visible = tt > o.t0 && s > 0.01; o.g.scale.set(1, Math.max(0.001, s), 1); });
      fenceG.visible = sign.visible = tt > T.l6 - 0.3 && loc !== 'D'; TOUR.forEach(Q => Q.group.visible = loc === 'B2' || loc === 'STARE');
      stroller.visible = tt < GROW + 0.4; tcar.visible = tt < DRIVE + 1.0; streak.material.opacity = 0;
      MUM.group.visible = tt < GROW + 0.6; BABY.group.visible = tt < DRIVE + 0.25; OLDM.group.visible = KID.group.visible = tt > OLD - 0.15 && tt < TOW + 0.4;
      // the neighbour + her baby: mum by the stroller; the baby grows up in the stroller, stands, walks to the car and drives off
      MUM.group.position.set(11.6, 0, 6.3); MUM.group.rotation.y = -0.9; MUM.armR.rotation.set(-0.9, 0, 0.1); MUM.armR.userData.low.rotation.x = -0.6; setFace(MUM, { brows: 'up', eyes: 1.1, mouth: 'smile', look: [-0.6, -0.2] }); life(MUM, tt, 0.4);
      const g1 = clamp((tt - GROW) / 1.0); const bs = lerp(0.42, 1.0, easeInOut(g1));
      if (tt < GROW) { BABY.group.scale.setScalar(0.42); BABY.group.position.set(12.2, 0.48, 5.6); BABY.group.rotation.y = -0.6 + Math.PI; sitPose(BABY); BABY.armL.rotation.set(-2.2, 0, -0.4); BABY.armR.rotation.set(-2.2, 0, 0.4); setFace(BABY, { brows: 'up', eyes: 1.3, mouth: 'smile', look: [0, 0.3] }); }
      else if (tt < DRIVE - 0.2) { BABY.group.scale.setScalar(bs); const wk = clamp((tt - GROW - 0.9) / (DRIVE - 0.2 - GROW - 0.9)); BABY.group.position.set(lerp(12.4, 16.6, wk), lerp(0.48, 0, g1), lerp(5.8, 7.6, wk)); BABY.group.rotation.y = wk > 0 ? 1.2 : 0.2; if (wk > 0) walk(BABY, tt, 1, 10); setFace(BABY, { brows: 'neutral', eyes: 1.0, mouth: 'smile', look: [0.5, 0] }); }
      else { BABY.group.scale.setScalar(1); BABY.group.position.set(16.9, 0.25, 7.5); BABY.group.rotation.y = Math.PI / 2; sitPose(BABY); setFace(BABY, { brows: 'up', eyes: 1.1, mouth: 'smile' }); }
      life(BABY, tt, 0.4);
      if (tt > DRIVE) { const dk = Math.pow(clamp((tt - DRIVE) / 1.1), 1.6); tcar.position.set(17.6 + dk * 30, 0, lerp(7.5, 11.2, clamp((tt - DRIVE) / 0.35))); BABY.group.position.x = tcar.position.x - 0.7; BABY.group.position.z = tcar.position.z; streak.material.opacity = 0.7 * Math.sin(Math.PI * clamp((tt - DRIVE - 0.15) / 0.8)); streak.position.set(tcar.position.x - 6, 0.8, tcar.position.z); streak.scale.set(14, 1.2, 1); streak.lookAt(camA.position); }
      else tcar.position.set(17.6, 0, 7.5);
      // the grandpa (same green shirt), waving, his grandkid at his side
      OLDM.group.position.set(10.6, 0, 6.8); OLDM.group.rotation.y = -1.25; OLDM.torso.rotation.x = 0.16; OLDM.headPivot.rotation.x = -0.1; wave(OLDM, tt); OLDM.armL.rotation.set(-0.35, 0, -0.1); OLDM.armL.userData.low.rotation.x = -0.3; setFace(OLDM, { brows: 'up', eyes: 0.9, mouth: 'smile', look: [-0.8, 0] }); life(OLDM, tt, 0.4);
      KID.group.position.set(11.3, 0, 7.6); KID.group.rotation.y = -1.3; KID.group.scale.setScalar(0.62); wave(KID, tt + 0.4, 'L'); setFace(KID, { brows: 'up', eyes: 1.3, mouth: 'open', open: 1.2, look: [-0.8, 0] }); life(KID, tt, 0.5);
      // tourists around the fence with phones (flashes)
      TOUR.forEach((Q, i) => { const a = 0.9 + i * 0.36 + (i > 4 ? 0.7 : 0); const rr = 4.3 + (i % 2) * 0.5; Q.group.position.set(HX + Math.cos(a) * rr, 0, HZ + Math.sin(a) * rr); Q.group.lookAt(HX, 0, HZ); phoneUp(Q); Q.headPivot.rotation.x = -0.1; setFace(Q, { brows: 'up', eyes: 1.25, mouth: i % 3 ? 'open' : 'smile', open: 1.1, look: [0, 0] }); life(Q, tt, 0.4); const fl = phones[i].userData.fl; fl.material.opacity = ((tt * 3.1 + i * 0.37) % 1) < 0.08 ? 1 : 0; });
      // you: looking around at what time does to the street
      const lookAt = (x, y, z) => { P.group.updateMatrixWorld(true); const hp = P.head.getWorldPosition(V3()); const d = V3(x, y, z).sub(hp); const yaw = Math.atan2(d.x, d.z) - P.group.rotation.y; P.headPivot.rotation.y = clamp(yaw, -1.0, 1.0); P.headPivot.rotation.x = -clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.8) * 0.8; };
      // ---- ice sheet (D) ----
      iceG.visible = loc === 'D'; iceDust.material.opacity = 0;
      if (loc === 'D') { SA.fog.far = 3000; SA.fog.color.set(0x5a7090); U.zen.value.set(0x1a3070); U.hor.value.set(0x6a84a8); kitSun.position.set(HX - 160, 120, HZ + 60); { const c = kitSun.shadow.camera; if (c.right !== 170) { c.left = -170; c.right = 170; c.top = 170; c.bottom = -170; c.far = 700; c.updateProjectionMatrix(); } } const c1 = smooth(ICE - 0.2, ICE + 1.1, tt) - smooth(ICE + 1.3, ICE + 1.9, tt), c2 = smooth(ICE + 1.9, ICE + 3.5, tt); const front = c2 > 0 ? lerp(-190, 320, c2) : lerp(-190, -30, c1); iceG.position.set(HX, 0, HZ + front);
        const a = iceDust.geometry.attributes.position.array; const r = rng(3); for (let i = 0; i < 1200; i++) { a[i * 3] = HX - 500 + r() * 1000; a[i * 3 + 1] = r() * 50 + 10 * Math.sin(tt * 2 + i); a[i * 3 + 2] = HZ + front + (r() - 0.3) * 60; } iceDust.geometry.attributes.position.needsUpdate = true; iceDust.material.opacity = 0.7;
         P.group.visible = mit.visible = chair.visible = table.visible = front < -2; }
      else { P.group.visible = true; chair.visible = table.visible = true; }
      // ---- the Big Dipper (C) ----
      dipG.visible = loc === 'C'; if (loc === 'C') { const k = easeInOut(clamp((tt - NIGHT - 0.8) / 2.6)); const pts = DIP0.map((p, i) => { const q = [lerp(p[0], DIP1[i][0], k), lerp(p[1], DIP1[i][1], k)]; return dipC.clone().addScaledVector(dipX, (q[0] - 2) * 120).addScaledVector(dipY, (q[1] + 0.4) * 120); }); pts.forEach((p, i) => { dipS[i].position.copy(p); dipS[i].scale.setScalar(34 + 6 * Math.sin(tt * 3 + i)); }); dipL.geometry.setFromPoints(pts); }

      out.env = night ? 0.2 : 0.45; out.bloom = 0.4; out.bloomThreshold = 0.88; out.bloomRadius = 0.45;
      if (loc === 'A') { // ---- 11:59:57 PM on your lawn: push-in from the street, slow orbit ----
        const u = clamp((tt - RW) / (MID - RW)); const a = lerp(0.55, 0.15, easeInOut(u)); const a2 = lerp(-0.35, -0.05, easeInOut(u)); pos = V3(HX + Math.sin(a2) * lerp(6.0, 3.4, u), lerp(1.9, 1.35, u), HZ + Math.cos(a2) * lerp(6.0, 3.4, u)); P.head.getWorldPosition(tv); look = tv.clone().add(V3(0.3 * (1 - u), -0.3, 0)); fov = 46; focus = P.head;
        lookAt(HX + 10, 1.2, HZ - 0.5); setFace(P, { brows: 'up', eyes: 1.05, mouth: 'smile', look: [0.6, 0] }); mm = 'happy'; P.armL.rotation.set(-0.5, 0, -0.15); out.dof = 0.12; out.focusY = 0.55; out.focusH = 0.24; radioScr.material.color.set(0xff5040); }
      else if (loc === 'A2') { // ---- midnight: every second a year; seasons strobe; crane back to show the lawn, the street and the Sun band ----
        const u = clamp((tt - MID) / (T.l3 - MID)); const ue = 0.5 * u + 0.5 * easeInOut(u); const a = lerp(0.1, -0.45, ue); pos = V3(HX + Math.sin(a) * lerp(3.6, 9.5, ue), lerp(1.35, 4.2, ue), HZ + Math.cos(a) * lerp(3.6, 9.5, ue)); look = V3(lerp(HX, HX + 2, ue), lerp(1.0, 4.5, ue), lerp(HZ, HZ - 4, ue)); fov = lerp(46, 58, ue); focus = P.head; handheld = 0.8; look.lerp(P.head.getWorldPosition(V3()), 0.35);
        lookAt(HX, 12, HZ - 20); P.torso.rotation.x = -0.22 * smooth(MID, MID + 0.3, tt); setFace(P, { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0, 0.8] }); mm = 'shock'; P.armL.rotation.set(-1.2, 0, -0.3); P.armL.userData.low.rotation.x = -1.3; out.flash = 0.6 * Math.max(0, 1 - (tt - MID) / 0.25); }
      else if (loc === 'A3') { // ---- the baby next door grows up and drives off: over-the-shoulder, then a follow pan ----
        const u = clamp((tt - T.l3) / (T.l4 - T.l3)); const ue = easeInOut(u); pos = V3(lerp(7.0, 9.5, ue), lerp(2.7, 2.4, ue), lerp(14.6, 15.0, ue)); const tg = tt < DRIVE ? BABY.head.getWorldPosition(V3()) : tcar.position.clone().add(V3(0, 1, 0)); look = V3(lerp(12.6, Math.min(tg.x, 52), clamp((tt - T.l3) / 0.8)), 1.0, lerp(6.4, tg.z, 0.5)); if (tt > DRIVE) pos.x += (tcar.position.x - 17.6) * 0.55; fov = 50; focus = tt < DRIVE ? BABY.head : null; handheld = 0.9;
        lookAt(look.x, 1.0, look.z); setFace(P, tt < DRIVE ? { brows: 'up', eyes: 1.3, mouth: 'o', look: [0.7, 0] } : { brows: 'worried', eyes: 1.4, mouth: 'open', open: 1.4, look: [0.9, 0] }); mm = tt < DRIVE ? 'unimpressed' : 'shock'; P.armR.rotation.set(-1.3, 0, 0.4); P.armR.userData.low.rotation.x = -0.4; }
      else if (loc === 'A4') { // ---- one minute: he's a grandpa; push-in on him, then whip to Mittens ----
        const u = clamp((tt - T.l4) / (T.l5 - T.l4)); const ue = easeInOut(u);
        if (tt < 13.0) { pos = V3(lerp(6.0, 8.2, ue * 1.6), lerp(1.7, 1.6, ue), lerp(10.0, 9.2, ue * 1.6)); look = OLDM.head.getWorldPosition(V3()).add(V3(-0.6, -0.2, 0)); fov = lerp(48, 38, clamp(ue * 1.6)); focus = OLDM.head; handheld = 0.6; }
        else { const k = clamp((tt - 13.0) / 1.0); const cp = mit.position.clone(); pos = cp.clone().add(V3(lerp(1.6, 0.9, k), 0.55, lerp(1.9, 1.3, k))); look = cp.clone().add(V3(0.0, 0.32, 0)); fov = 40; focus = MC.headPivot; handheld = 0.4; out.dof = 0.15; out.focusY = 0.55; out.focusH = 0.2; }
        lookAt(10.6, 1.4, 6.8); P.torso.rotation.x = 0.15; P.torso.rotation.y = 0.35; P.armR.rotation.set(-1.8, 0, 0.3); P.armR.userData.low.rotation.x = -0.5; P.armR.rotation.z = 0.3 + 0.3 * Math.sin(tt * 9); setFace(P, { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0.7, 0] }); mm = tt < 13 ? 'unimpressed' : 'shock'; MC.headPivot.rotation.y = tt < 13 ? 0.6 : 0.2; }
      else if (loc === 'B') { // ---- (15 s) 600 years: crane up from your chair as the towers shoot up around your lawn ----
        const u = clamp((tt - T.l5) / (T.l6 - T.l5)); const ue = 0.35 * u + 0.65 * easeInOut(u); const a = lerp(0.6, -0.8, ue); pos = V3(HX + Math.sin(a) * lerp(4.5, 22, ue), lerp(1.6, 46, ue), HZ + Math.cos(a) * lerp(4.5, 22, ue)); look = V3(HX, lerp(1.0, 0.5, ue), HZ); fov = lerp(55, 70, ue); focus = P.head; handheld = 0.9; out.shake = 0.012 * (1 - smooth(16.5, 17.5, tt)); pf = 1.0;
        lookAt(HX + 8, 25, HZ - 8); P.torso.rotation.x = -0.25; P.torso.rotation.z = 0.1 * Math.sin(tt * 3); setFace(P, { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.6, look: [0.4, 0.9] }); mm = 'scared'; P.armL.rotation.set(-1.6, 0, -0.5); P.armL.userData.low.rotation.x = -1.6; P.armR.rotation.set(-1.6, 0, 0.5); P.armR.userData.low.rotation.x = -1.6; }
      else if (loc === 'B2') { // ---- year 3000: the tourist spot; low orbit through the crowd ----
        const u = clamp((tt - T.l6) / (T.ST - T.l6)); const a = lerp(-0.4, 0.5, easeInOut(u)); pos = V3(HX + Math.sin(a) * lerp(8.5, 7.2, u), lerp(4.4, 3.6, u), HZ + Math.cos(a) * lerp(8.5, 7.2, u)); look = V3(HX - 0.3, 0.7, HZ); fov = 52; focus = mit; handheld = 0.7;
        setFace(P, { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0.6, 0] }); lookAt(pos.x, 1.6, pos.z); mm = 'smug'; P.armR.rotation.set(-0.6, 0, 0.25); out.dof = 0.1; out.focusY = 0.6; out.focusH = 0.25; }
      else if (loc === 'STARE') { // ---- MITTENS' STARE: silence, slow push-in on his flat face; phone flashes behind ----
        const u = clamp((tt - T.ST) / (STE - T.ST)); const cp = mit.position.clone(); mit.rotation.y = 0.35; pos = cp.clone().add(V3(0.55, 0.42, lerp(1.6, 0.95, easeInOut(u)))); look = cp.clone().add(V3(0.05, 0.36, 0.15)); fov = 34; focus = MC.headPivot; handheld = 0.15; out.dof = 0.22; out.focusY = 0.5; out.focusH = 0.18; mm = 'stare'; setFace(P, { brows: 'neutral', eyes: 0.9, mouth: 'flat' }); }
      else if (loc === 'C') { // ---- one day: night sky over the ever-changing city; the Big Dipper changes shape ----
        const u = clamp((tt - NIGHT) / (ICE - NIGHT)); const ue = easeInOut(u); const uc = u; pos = V3(HX + lerp(0.9, -0.4, uc), lerp(0.55, 0.4, uc), HZ + lerp(1.9, 1.3, uc)); look = pos.clone().add(dipC.clone().sub(pos).normalize().multiplyScalar(10)).lerp(P.head.getWorldPosition(V3()).add(V3(0, 0.15, 0)), 0.62); fov = lerp(74, 60, u); focus = P.head; handheld = 0.5; pf = 1.0;
        P.headPivot.rotation.x = -0.75; setFace(P, { brows: 'up', eyes: 1.35, mouth: 'o', look: [0, 1] }); mm = 'shock'; MC.headPivot.rotation.x = -0.7; P.armR.rotation.set(-1.3, 0, 0.35); P.armR.userData.low.rotation.x = -0.9; winM.emissiveIntensity = 0.6; towerMs.forEach(m => m.emissiveIntensity = 0.55); out.env = 0.1; out.bloom = 0.55; out.bloomThreshold = 0.8; out.exposure = 0.9; }
      else if (loc === 'D') { // ---- one week: high crane; the ice sheet sweeps in, pulls back, buries the towers ----
        const u = clamp((tt - ICE) / (SPACE - ICE)); const ue = easeInOut(u); const a = lerp(0.35, -0.25, ue); pos = V3(HX + Math.sin(a) * lerp(130, 200, ue), lerp(210, 250, ue), HZ + Math.cos(a) * lerp(130, 200, ue)); look = V3(HX, lerp(10, 40, ue), HZ - lerp(170, 40, ue)); fov = 60; focus = null; kitSun.intensity = 1.1; kitHemi.intensity = 0.45; out.exposure = 0.78; out.contrast = 1.15; focus = iceG.children[0]; handheld = 1.1; out.shake = 0.008; pf = null; out.dof = 0; }
      if (loc !== 'C') towerMs.forEach(m => m.emissiveIntensity = 0.25);
      setCatFace(mit, mm, 0.55); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1); life(P, tt, 0.3);
    } else { // ---- E: Earth from space, 31 million years later: Australia slides 2,000 km north; pull out, then frame on Australia ----
      S = SE; cam = camE; pf = null;
      const sl = 0.88 * easeInOut(clamp((tt - SLIDE) / 2.6)) + 0.12 * clamp((tt - SLIDE - 2.6) / (TOT - SLIDE - 2.6)); ausPiv.quaternion.setFromAxisAngle(ausAxis, SLIDE_DEG * Math.PI / 180 * sl); ghost.material.opacity = 0.95 * smooth(SLIDE - 0.3, SLIDE + 0.4, tt);
      clouds.rotation.y = tt * 0.35 + 2.6 * Math.max(0, tt - 32.6) ** 1.1; clouds.material.opacity = 0.07 + 0.3 * smooth(32.6, 33.6, tt); stE.rotation.y = 0.02 * Math.max(0, tt - 32.6); sband2.visible = false; sband.visible = false;
      // the globe turns from your home (North America) to Australia
      const tr = easeInOut(clamp((tt - SPACE - 0.2) / 2.0)); const q0 = new THREE.Quaternion().setFromUnitVectors(homeDir, V3(0, 0.25, 1).normalize()), q1 = new THREE.Quaternion().setFromUnitVectors(sph(-14, 134), V3(0, 0.12, 1).normalize()); earthG.quaternion.copy(q0).slerp(q1, tr);
      earthG.rotateOnAxis(V3(0, 1, 0), 0.03 * Math.sin(tt * 0.6) + 0.05 * Math.max(0, tt - 33.0));
      earthG.updateMatrixWorld(true); { const nd0 = ausDir0.clone().applyAxisAngle(ausAxis, SLIDE_DEG * Math.PI / 180 * sl); AUS_N.copy(nd0).multiplyScalar(RE).applyMatrix4(earthG.matrixWorld); }
      const u = clamp((tt - SPACE) / (TOT - SPACE)); const pull = 0.3 * u + 0.7 * easeOut(clamp((tt - SPACE) / 2.2)); const dist = lerp(RE * 2.5, RE * 4.6, pull) - RE * 0.3 * smooth(33.5, TOT, tt);
      const orb = 0.28 * Math.sin(Math.max(0, tt - 32.5) * 0.6); pos = V3(dist * Math.sin(orb) - 8 * Math.sin(tt * 0.3), 6 + 4 * Math.sin(tt * 0.4) + 30 * Math.sin(Math.max(0, tt - 33) * 0.4), dist * Math.cos(orb)); look = V3(0, lerp(RE * 0.3, RE * 0.12, pull), 0); fov = 40; focus = aus; handheld = 0.15;
      { const kl = clamp((tt - 33.2) / (TOT - 33.2)); const k = 0.65 * kl + 0.35 * easeInOut(kl); const tgt = AUS_N.clone().normalize().multiplyScalar(RE * 2.0).add(V3(0, -RE * 0.35, 0)); pos.lerp(tgt, 0.82 * k); pos.applyAxisAngle(V3(0, 1, 0), 0.16 * kl); pos.applyAxisAngle(V3(1, 0, 0), -0.06 * kl); look.lerp(AUS_N.clone().add(V3(0, RE * 0.05, 0)), 0.8 * k); fov = lerp(40, 44, k); handheld = 0.5; }
      crash.visible = sl > 0.6; crash.position.copy(AUS_N).add(AUS_N.clone().normalize().multiplyScalar(1.5)).add(V3(0, RE * 0.16, 0)); crash.scale.setScalar((8 + 4 * Math.sin(tt * 7)) * smooth(SLIDE + 1.5, SLIDE + 2.6, tt)); crash.material.opacity = 0.55;
      AUS_C.copy(ausDir0).multiplyScalar(RE).applyMatrix4(earthG.matrixWorld);
      out.sl = sl; out.env = 0; out.bloom = 0.7; out.bloomThreshold = 0.6; out.bloomRadius = 0.6; out.vignette = 0.35; out.sat = 1.2;
    }
    const hh = handheld * 0.03; pos = pos.clone().add(V3(hh * Math.sin(tt * 1.7) + hh * 0.5 * Math.sin(tt * 4.1), hh * Math.sin(tt * 2.3 + 1), hh * Math.sin(tt * 1.3 + 2)));
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    if (pf && S !== SE) { P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(pf)); faceL.intensity = 1.3; } else faceL.intensity = 0;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // screen positions for the HUD (Big Dipper label, Australia arrow)
    if (loc === 'C') { const c = V3(); dipS.forEach(s => c.add(s.position)); c.multiplyScalar(1 / 7); out.dipW = c; }
    if (loc === 'E') { out.ausAW = AUS_C.clone(); out.ausBW = AUS_N.clone(); }
    out.scene = S; out.camera = cam; out.zoom = 0; out.focus = focus || undefined; out.loc = loc; out.space = S === SE; out.year = yearAt(tt); return out;
  }

  // ---------- HUD ----------
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function pill(ctx, s, x, y, fs = 46, bg = 'rgba(20,30,70,0.92)', fg = '#fff') { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 ${fs}px ${FONT}`; const w = ctx.measureText(s).width + 52; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - fs * 0.78, w, fs * 1.56, 20); ctx.fill(); ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore(); }
  const LABEL = [[0, 'YOUR LAWN'], [T.l5, 'YOUR TOWN'], [T.l6, 'YOUR TOWN'], [NIGHT, 'THE SKY'], [ICE, 'NORTH AMERICA'], [SPACE, 'EARTH']];
  function hud(ctx, t, s) { const tt = s.tt; const proj = p => { s.camera.updateMatrixWorld(); const q = p.clone().project(s.camera); return [(q.x * 0.5 + 0.5) * 1080, (-q.y * 0.5 + 0.5) * 1920, q.z]; }; if (s.dipW) s.dip = proj(s.dipW); if (s.ausAW) { s.ausA = proj(s.ausAW); s.ausB = proj(s.ausBW); }
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF EVERY YEAR', size: 104 }, { text: 'PASSED IN ONE SECOND?', size: 100, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 1.7, y: 0.07 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 120px ${FONT}`; strokeT(ctx, '\u25c0\u25c0', 540, 1500, '#ffffff', 14); ctx.restore(); }
    // Australia: dashed old outline is in the texture; arrow from the old centre to the new one + tag
    if (s.loc === 'E' && s.sl > 0.02 && s.ausA[2] < 1) { const [ax, ay] = s.ausA, [bx, by] = s.ausB; const k = s.sl; const ex = lerp(ax, bx, k), ey = lerp(ay, by, k); ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,200,60,0.9)'; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke(); const an = Math.atan2(ey - ay, ex - ax); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(ex + Math.cos(an) * 34, ey + Math.sin(an) * 34); ctx.lineTo(ex + Math.cos(an + 2.4) * 46, ey + Math.sin(an + 2.4) * 46); ctx.lineTo(ex + Math.cos(an - 2.4) * 46, ey + Math.sin(an - 2.4) * 46); ctx.closePath(); ctx.fill(); ctx.restore();
      if (k > 0.3) { pill(ctx, '+2,000 KM', clamp(ax + 230, 220, 860), lerp(ay, ey, 0.5), 54, 'rgba(255,210,63,0.95)', '#16204a'); pill(ctx, 'AUSTRALIA', clamp(ex, 200, 880), ey - 120, 42); } }
    if (s.loc === 'C' && s.dip && s.dip[2] < 1 && tt > NIGHT + 0.6) pill(ctx, 'BIG DIPPER', clamp(s.dip[0], 220, 860), clamp(s.dip[1] + 230, 760, 1250), 44);
    const titleOn = t < 1.9; const y0 = titleOn ? 410 : 125;
    let sub = 'YOUR LAWN'; for (const [a, l] of LABEL) if (tt >= a) sub = l;
    const yr = Math.floor(s.year); let num = (s.hold ? 31539999 : yr).toLocaleString('en-US'); if (yr < 10000) num = String(yr);
    let clock = null; if (tt < MID && !s.hold) { const sec = 57 + Math.min(2, Math.floor((tt - RW) / ((MID - RW) / 3))); clock = `11:59:${sec} PM`; }
    const bump = (tt > MID && tt < MID + 0.25) ? 1 : 0;
    ctx.save(); ctx.translate(540, y0 + 130); const fsz = num.length > 8 ? 132 : num.length > 5 ? 150 : 190; ctx.scale(1 + 0.08 * bump, 1 + 0.08 * bump); ctx.textAlign = 'center'; ctx.font = `900 54px ${FONT}`; strokeT(ctx, 'YEAR', 0, -fsz * 0.72, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, num, 0, 30, '#ffd23f', 18); ctx.restore();
    if (!titleOn) pill(ctx, clock || sub, 540, y0 + 240, 46, clock ? 'rgba(200,40,60,0.95)' : 'rgba(20,30,70,0.92)');
    // A/B comment question (Dec 31 test): over the moving space shot, gone just before the loop
    const ab = smooth(T.l10 - 0.1, T.l10 + 0.3, tt) * (1 - smooth(TOT - 0.75, TOT - 0.3, tt)) * (s.hold ? 0 : 1);
    if (ab > 0.01) { ctx.save(); ctx.globalAlpha = ab; pill(ctx, 'A: STAY OUTSIDE TIME', 540, 560, 54, 'rgba(40,140,255,0.95)'); pill(ctx, 'B: JUMP BACK IN', 540, 665, 54, 'rgba(230,60,90,0.95)'); pill(ctx, 'COMMENT A OR B \uD83D\uDC47', 540, 762, 44, 'rgba(20,30,70,0.92)'); ctx.restore(); }
  }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
