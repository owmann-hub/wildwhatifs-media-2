import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, makeEarth, stars, softTex, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Dec 30 episode: "What if fireworks were 1,000 times stronger?"  TYPE RACE, ESCALATE (whole planet), New Year's Eve.
// COUNTER (own): FIREWORKS LIT 1 -> 2 -> 40 -> THOUSANDS -> 1,000,000+ -> 2,000,000+ (label = where).
// Places: E Earth from space (frame 0, coloured chain of blooms along your time zone) -> REWIND -> A your porch at midnight (street kit v2,
// the sparkler floodlights the street) -> A2 the neighbour's rocket followed up through the clouds -> A3 the whole street, 40 rockets, car alarms,
// the Grape Neighbour, Mittens' stare -> H the hill above town: the city show turns midnight bright, the Proposer -> H the boom rolls over the valley ->
// B your street, sky bright, windows rattling, birds singing on a branch -> E low over the continent, every city at once -> pull-out to the whole planet.
// Dec 28 rules: jointed people (elbows/knees), cinematic camera (push-ins, orbits, follow, crane, handheld drift), detailed lived-in places.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.6, l2: 5.4, l3: 9.7, ST: 12.95, l4: 14.3, l5: 18.75, l6: 22.25, l7: 26.7, l8: 29.35, l9: 32.35, l10: 35.35 };
const TOT = 37.0; export { TOT, T };
const HOLD = 1.3, RW = 2.3, LIT = 3.05, LAUNCH = 6.35, POP = 8.15, STE = 14.25, CITY = 15.0, BOOM = 19.55, BIRDS = 24.4, ZONE = 26.85, ZONE2 = 33.2;
const sA2 = T.l2, sA3 = T.l3, sH = T.l4, sB = T.l6, sE = T.l7;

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
  const COLS = [0xffd36a, 0xff4a5a, 0x5affa0, 0x5ab0ff, 0xff7af0, 0xffffff, 0xffa030, 0xb07aff].map(c => new THREE.Color(c));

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
    Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  function sitPose(Q) { Q.legL.rotation.x = Q.legR.rotation.x = -1.45; Q.legL.userData.low.rotation.x = Q.legR.userData.low.rotation.x = 1.45; Q.armL.rotation.set(-0.5, 0, -0.15); Q.armR.rotation.set(-0.5, 0, 0.15); Q.armL.userData.low.rotation.x = Q.armR.userData.low.rotation.x = -0.6; }
  function kneel(Q) { Q.legL.rotation.x = -1.5; Q.legL.userData.low.rotation.x = 1.5; Q.legR.rotation.x = 0.15; Q.legR.userData.low.rotation.x = 1.55; Q.group.position.y -= 0.4; Q.torso.rotation.x = 0.05; }
  function cheer(Q, t, k = 1) { Q.armL.rotation.set(-2.6 * k, 0, -0.35 * k); Q.armR.rotation.set(-2.6 * k, 0, 0.35 * k); Q.armL.userData.low.rotation.x = -0.4 * k - 0.2 * Math.sin(t * 9); Q.armR.userData.low.rotation.x = -0.4 * k - 0.2 * Math.sin(t * 9 + 1); }
  function flinch(Q, k = 1) { Q.armL.rotation.set(-1.6 * k, 0, -0.5 * k); Q.armR.rotation.set(-1.6 * k, 0, 0.5 * k); Q.armL.userData.low.rotation.x = -1.9 * k; Q.armR.userData.low.rotation.x = -1.9 * k; Q.torso.rotation.x = 0.18 * k; Q.headPivot.rotation.x = 0.25 * k; Q.legL.rotation.x = -0.35 * k; Q.legL.userData.low.rotation.x = 0.6 * k; Q.legR.rotation.x = -0.3 * k; Q.legR.userData.low.rotation.x = 0.55 * k; Q.group.position.y -= 0.12 * k; }
  const hand = (Q, side = 'R') => { Q.group.updateMatrixWorld(true); (side === 'R' ? Q.armR : Q.armL).userData.end.getWorldPosition(tv); return tv.clone(); };

  // ---------- fireworks particle system (one Points per scene; shells, rocket trails, streaks) ----------
  function makeFW(scene, maxP, size, fogOn = false) {
    const pos = new Float32Array(maxP * 3), col = new Float32Array(maxP * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size, map: soft, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: fogOn, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    const list = []; const flashes = [];
    const fw = { pts, list, add(b) { const r = rng(b.seed ?? list.length * 13 + 7); b.dirs = []; for (let i = 0; i < b.n; i++) { const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z); b.dirs.push([s * Math.cos(a), z, s * Math.sin(a), 0.82 + r() * 0.18, r()]); }
        b.col2 = b.col2 ?? b.col; const f = new THREE.Sprite(glowMat(b.col.getHex(), 0)); f.material.depthTest = b.depthTest ?? true; scene.add(f); b.flash = f; list.push(b); return b; },
      update(t, gate = 1) { let k = 0; const put = (x, y, z, c, a) => { if (k >= maxP) return; pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r * a; col[k * 3 + 1] = c.g * a; col[k * 3 + 2] = c.b * a; k++; };
        const cc = new THREE.Color();
        for (const b of list) { const L = b.life ?? 2.0, lt = b.lt ?? 0; const tl = t - (b.t0 - lt);
          b.flash.visible = false; if (tl < 0 || gate <= 0) continue;
          if (lt > 0 && tl < lt) { // rocket going up (head glow capped so close launches do not blob) with a sparkling trail
            const u = tl / lt; const e = easeOut(u * 0.85 + 0.15 * u * u); const hx = lerp(b.from.x, b.c.x, e), hy = lerp(b.from.y, b.c.y, e), hz = lerp(b.from.z, b.c.z, e);
            put(hx, hy, hz, cc.set(0xfff2c0), 2.2); for (let j = 1; j < 28; j++) { const ej = easeOut(Math.max(0, u - j * 0.012) * 0.85 + 0.15 * Math.max(0, u - j * 0.012) ** 2); put(lerp(b.from.x, b.c.x, ej) + Math.sin(j * 7.1 + t * 20) * 0.04 * j * (b.R / 30), lerp(b.from.y, b.c.y, ej), lerp(b.from.z, b.c.z, ej), cc.set(0xffb050), 1.1 * (1 - j / 28)); }
            b.flash.visible = true; b.flash.position.set(hx, hy, hz); b.flash.scale.setScalar(Math.min(b.R * 0.18, 1.2 + 0.08 * hy)); b.flash.material.opacity = 0.6; b.flash.material.color.set(0xffc070); continue; }
          const u = (t - b.t0) / L; if (u > 1 || u < 0) continue;
          const fade = Math.pow(1 - u, 1.3) * gate, ex = (1 - Math.exp(-4.5 * u)) / (1 - Math.exp(-4.5)), drop = b.R * 0.22 * u * u;
          for (const [dx, dy, dz, sp, ph] of b.dirs) { const tw = 0.65 + 0.35 * Math.sin(t * 40 + ph * 30); cc.copy(b.col).lerp(b.col2, u);
            for (let s = 0; s < (b.streak ?? 3); s++) { const es = Math.max(0, ex - s * 0.035 * (1 - u)); put(b.c.x + dx * b.R * sp * es, b.c.y + dy * b.R * sp * es - drop * (1 - s * 0.1), b.c.z + dz * b.R * sp * es, cc, fade * tw * (s ? 0.45 / s : 1.3)); } }
          const fl = Math.max(0, 1 - u * 3.5); b.flash.visible = fl > 0.01 || u < 0.6; b.flash.position.copy(b.c); b.flash.scale.setScalar(b.R * (1.2 + 2.6 * easeOut(u))); b.flash.material.color.copy(b.col).lerp(cc.set(0xffffff), 0.5); b.flash.material.opacity = (0.95 * fl + 0.22 * fade) * gate; }
        for (let i = k; i < maxP; i++) { pos[i * 3 + 1] = -1e5; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, Math.max(1, k)); return k; },
      light(t) { let s = 0; const c = new THREE.Color(0, 0, 0); for (const b of list) { const u = (t - b.t0) / (b.life ?? 2); if (u < 0 || u > 1) continue; const w = (u < 0.08 ? 1 : Math.pow(1 - u, 2)) * (b.w ?? 1); s += w; c.r += b.col.r * w; c.g += b.col.g * w; c.b += b.col.b * w; } if (s > 0) c.multiplyScalar(1 / s); return { s, c }; } };
    return fw;
  }

  // ---------- cast ----------
  const P = makePerson(THREE, { shirt: 0x2f9be0, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 }); jointify(P);
  const GR = makePerson(THREE, { shirt: 0xc0392b, pants: 0x3a3a48, hair: 0xd8d4cc, skin: 0xe8b894, shoe: 0x5a3a22, seed: 41, hairStyle: 'short', headScale: 1.24 }); jointify(GR); // THE GRAPE NEIGHBOUR
  const PR = makePerson(THREE, { shirt: 0x26303f, pants: 0x1f2430, hair: 0x2a1a12, skin: 0xc98a62, shoe: 0x1a1a1a, seed: 77, hairStyle: 'short', headScale: 1.22 }); jointify(PR); // THE PROPOSER
  const PZ = makePerson(THREE, { shirt: 0xe84a8a, pants: 0x3a2a4a, hair: 0x8a4a20, skin: 0xf0c8a8, shoe: 0xffffff, seed: 64, hairStyle: 'long', headScale: 1.22 }); jointify(PZ); // his partner
  for (const Q of [P, GR, PR, PZ]) Q.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // party hats (New Year's Eve)
  const hat = (Q, c) => { const h = new THREE.Group(); h.position.set(0.02, 0.33, -0.01); h.rotation.z = -0.15; Q.headPivot.add(h); mesh(new THREE.ConeGeometry(0.085, 0.24, 18), M(c, 0.5), 0, 0.1, 0, h); mesh(SP(0.03, 10, 8), M(0xffffff, 0.6), 0, 0.23, 0, h); return h; };
  hat(P, 0xffd23f); hat(GR, 0x5ad0ff);
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat;
  // sparkler in your hand
  const sparkler = new THREE.Group(); mesh(CY(0.006, 0.006, 0.5, 6), M(0x5a5a60, 0.4, 0.8), 0, 0.25, 0, sparkler); const spTip = new THREE.Sprite(glowMat(0xfff3c8, 1)); spTip.position.y = 0.42; sparkler.add(spTip);
  const spHalo = new THREE.Sprite(glowMat(0xffe4a0, 0.6)); spHalo.position.y = 0.42; sparkler.add(spHalo);
  const spLight = new THREE.PointLight(0xfff0d0, 0, 0, 1.25); spLight.position.y = 0.45; sparkler.add(spLight); spLight.castShadow = true; spLight.shadow.mapSize.set(1024, 1024); spLight.shadow.bias = -0.002; spLight.shadow.camera.far = 80;
  const NSP = 700, spPos = new Float32Array(NSP * 3), spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const spPts = new THREE.Points(spGeo, new THREE.PointsMaterial({ map: soft, color: 0xffe0a0, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); spPts.frustumCulled = false;
  const SPS = Array.from({ length: NSP }, (_, i) => { const r = rng(i * 7 + 3); return [r(), r(), r(), r()]; });
  const grapes = new THREE.Group(); { mesh(CY(0.16, 0.1, 0.08, 18), M(0xf4f4f4, 0.3), 0, 0, 0, grapes); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; mesh(SP(0.028, 10, 8), M(0x6a2a7a, 0.3), Math.cos(a) * 0.08 * (i % 2 ? 1 : 0.5), 0.05 + (i % 3) * 0.015, Math.sin(a) * 0.08 * (i % 2 ? 1 : 0.5), grapes); } }
  const grape1 = mesh(SP(0.03, 10, 8), M(0x6a2a7a, 0.3), 0, 0, 0, grapes);
  const ringBox = new THREE.Group(); mesh(RB(0.1, 0.07, 0.09, 0.02), M(0x8a1a2a, 0.5), 0, 0, 0, ringBox); const ringG = mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 20), M(0xffd86a, 0.2, 1), 0, 0.055, 0, ringBox); const gem = mesh(new THREE.OctahedronGeometry(0.014), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0, transmission: 0.6, emissive: 0x8ad0ff, emissiveIntensity: 0.6 }), 0, 0.08, 0, ringBox);
  const faceL = new THREE.PointLight(0xffe2c4, 1.3, 7, 1.3);

  // ================= A/B: YOUR STREET (street kit v2) =================
  const ST = await createStreet({ THREE, W, H }); const SA = ST.scene; const camA = ST.camera; camA.far = 3000;
  SA.remove(SA.children[SA.children.length - 1]); SA.remove(SA.children[SA.children.length - 1]); // kit's own hero + cat
  const kitSun = SA.children.find(o => o.isDirectionalLight), kitHemi = SA.children.find(o => o.isHemisphereLight), kitSky = SA.children.find(o => o.material && o.material.uniforms && o.material.uniforms.zen);
  const HOUSE = [], CARS = [];
  for (const o of [...SA.children]) { if (o.isGroup && o.children.length > 30 && (Math.abs(o.position.z) < 0.01 || Math.abs(o.position.z - 28) < 0.01)) HOUSE.push(o);
    else if (o.isGroup && (Math.abs(o.position.z - 11.2) < 0.01 || Math.abs(o.position.z - 16.8) < 0.01)) CARS.push(o); }
  // lit windows (New Year's Eve: everyone is home) + glass panes we can rattle
  const winM = new THREE.MeshPhysicalMaterial({ color: 0x4d6f8f, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffb866, emissiveIntensity: 1.1 });
  const PANES = []; HOUSE.forEach(h => h.traverse(o => { if (o.isMesh && o.material.clearcoat === 1 && o.material.emissive && o.material.emissive.getHex() === 0xffb866) { o.material = winM; PANES.push({ o, p: o.position.clone(), s: Math.random() * 9 }); } }));
  const moon = new THREE.DirectionalLight(0x8aa8ff, 0); moon.position.set(30, 50, 40); SA.add(moon);
  const nightStars = stars(THREE, 2500, 1400, 3); nightStars.material.size = 3; nightStars.material.map = soft; nightStars.material.transparent = true; nightStars.material.depthWrite = false; SA.add(nightStars);
  const lampL = [-24, -3, 18].map(x => { const l = new THREE.PointLight(0xffd8a0, 26, 18, 1.4); l.position.set(x, 4.6, 9.0); SA.add(l); return l; });
  // string lights along every porch roof + fences, a banner, lawn chairs, a party table with the grape bowl, champagne, confetti
  { const r = rng(12); const bulbC = [0xff5a5a, 0xffd23f, 0x5aff8a, 0x5ab0ff, 0xff8af0];
    for (const h of HOUSE) { const z = h.position.z, s = z > 14 ? -1 : 1; for (let i = 0; i < 26; i++) { const x = h.position.x - 4.3 + i * 0.34, y = 5.9 - 0.22 * Math.sin((i % 13) / 12 * Math.PI); const b = mesh(SP(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: bulbC[i % 5], emissive: bulbC[i % 5], emissiveIntensity: 2.4 }), x, y, z + s * 3.62, SA); b.castShadow = false; }
      for (let i = 0; i < 18; i++) { const x = h.position.x - 4.5 + i * 0.5; const b = mesh(SP(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 2.2 }), x, 1.12 + 0.05 * Math.sin(i * 1.3), z + s * 6.9, SA); b.castShadow = false; } }
    const bt = canvasTex(1024, 180, (g, w, h) => { g.fillStyle = '#16204a'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#ffd23f'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#ffd23f'); g.fillStyle = gr; g.font = '900 104px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAPPY NEW YEAR!', w / 2, h / 2 + 6); for (let i = 0; i < 60; i++) { g.fillStyle = ['#ff5a5a', '#5aff8a', '#5ab0ff', '#ffd23f'][i % 4]; g.fillRect(r() * w, r() < 0.5 ? r() * 18 : h - r() * 18, 8, 8); } });
    const ban = mesh(new THREE.PlaneGeometry(4.6, 0.8), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0, 4.55, 3.62, SA); ban.castShadow = false;
    // the neighbour's party: table, grape bowl, bottle, glasses, lawn chairs, a rocket stand
    const tb = new THREE.Group(); tb.position.set(11.0, 0, 5.4); SA.add(tb); mesh(RB(1.2, 0.05, 0.7, 0.02), M(0xf2f2f2, 0.5), 0, 0.75, 0, tb); for (const [x, z] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) mesh(CY(0.02, 0.02, 0.75, 6), M(0xb8bcc2, 0.3, 0.8), x, 0.37, z, tb);
    mesh(CY(0.04, 0.045, 0.28, 12), M(0x1f5a2a, 0.15, 0.3), 0.35, 0.92, 0.05, tb); mesh(CY(0.016, 0.02, 0.08, 8), M(0xd8b04a, 0.3, 0.8), 0.35, 1.1, 0.05, tb);
    for (const x of [-0.1, 0.05]) { mesh(CY(0.025, 0.01, 0.09, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 0.8, transparent: true, opacity: 0.6 }), x, 0.86, -0.15, tb); }
    for (let i = 0; i < 2; i++) { const ch = new THREE.Group(); ch.position.set(12.4 + i * 0.95, 0, 5.9 + i * 0.4); ch.rotation.y = -0.5; SA.add(ch); mesh(RB(0.6, 0.06, 0.55, 0.02), M([0x2f86d0, 0x3ab87a][i], 0.6), 0, 0.42, 0, ch); const bk = mesh(RB(0.6, 0.6, 0.06, 0.02), M([0x2f86d0, 0x3ab87a][i], 0.6), 0, 0.72, -0.28, ch); bk.rotation.x = -0.25; for (const sx of [-0.28, 0.28]) mesh(CY(0.015, 0.015, 0.45, 6), M(0xb8bcc2, 0.3, 0.8), sx, 0.22, 0, ch); }
    // confetti on the lawns and the sidewalk
    const cg = new THREE.PlaneGeometry(0.07, 0.04); for (let i = 0; i < 260; i++) { const c = mesh(cg, new THREE.MeshStandardMaterial({ color: bulbC[i % 5], roughness: 0.6, side: THREE.DoubleSide }), -8 + r() * 26, 0.07, 4.4 + r() * 4.2, SA); c.rotation.set(-Math.PI / 2, 0, r() * 6); c.castShadow = false; }
    // rocket launch tubes along the street lawns (the street's 40 rockets)
    for (let i = 0; i < 14; i++) { const x = -30 + i * 4.6, z = i % 2 ? 6.0 : 21.8; const g = new THREE.Group(); g.position.set(x, 0, z); SA.add(g); mesh(RB(0.5, 0.35, 0.5, 0.04), M([0xc0392b, 0x2f5fa8, 0xf1c40f][i % 3], 0.6), 0, 0.17, 0, g); for (let k = 0; k < 4; k++) mesh(CY(0.05, 0.05, 0.12, 8), M(0x222222, 0.7), (k % 2 - 0.5) * 0.22, 0.38, (Math.floor(k / 2) - 0.5) * 0.22, g); } }
  // neighbour's rocket on a stick in a bottle
  const rocket = new THREE.Group(); rocket.position.set(13.0, 0, 6.2); SA.add(rocket); mesh(CY(0.07, 0.09, 0.3, 12), new THREE.MeshPhysicalMaterial({ color: 0x2a6a3a, roughness: 0.1, transmission: 0.3 }), 0, 0.15, 0, rocket);
  const rkt = new THREE.Group(); rkt.position.y = 0.3; rocket.add(rkt); mesh(CY(0.006, 0.006, 0.9, 6), M(0xc8a060, 0.7), 0, 0.45, 0, rkt); mesh(CY(0.035, 0.035, 0.26, 12), M(0xd8202a, 0.5), 0, 0.95, 0, rkt); mesh(new THREE.ConeGeometry(0.036, 0.1, 12), M(0xffd23f, 0.4), 0, 1.13, 0, rkt);
  // hazard lights on every parked car (car alarms)
  const HAZ = []; CARS.forEach(g => { for (const [x, z] of [[-0.7, 2.25], [0.7, 2.25], [-0.7, -2.28], [0.7, -2.28]]) { const s = new THREE.Sprite(glowMat(0xffa020, 0)); s.position.set(x, 0.85, z); s.scale.setScalar(1.1); g.add(s); HAZ.push(s); } g.userData.base = g.position.clone(); });
  // a branch with songbirds for the 12:01 shot (foreground, near the camera) - on a tree by your fence
  const branch = new THREE.Group(); branch.position.set(-10.5, 2.6, 8.0); branch.rotation.y = -0.15; SA.add(branch); mesh(CY(0.12, 0.16, 2.7, 10), M(0x5a3d28, 0.9), 2.0, -1.3, 0, branch);
  mesh(CY(0.07, 0.11, 4.0, 10).rotateZ(Math.PI / 2 - 0.12), M(0x5a3d28, 0.9), 0, 0, 0, branch);
  for (let i = 0; i < 6; i++) { const lf = mesh(new THREE.IcosahedronGeometry(0.3 + 0.1 * (i % 3), 2), M([0x3f7a30, 0x4f8f3a, 0x2f6a28][i % 3], 0.85), -1.9 + i * 0.75, 0.55 + (i % 2) * 0.25, -0.55 - (i % 3) * 0.1, branch); }
  function makeBird(c, seed) { const g = new THREE.Group(); const m = M(c, 0.7), bl = M(0xf4e0c0, 0.7), dk = M(0x111111, 0.3);
    const body = mesh(SP(0.11, 16, 12), m, 0, 0.11, 0, g); body.scale.set(0.85, 0.9, 1.2); mesh(SP(0.085, 14, 10), bl, 0, 0.08, 0.06, g).scale.set(0.8, 0.85, 0.9);
    const head = new THREE.Group(); head.position.set(0, 0.22, 0.07); g.add(head); mesh(SP(0.07, 14, 10), m, 0, 0, 0, head);
    for (const sx of [-1, 1]) { const e = mesh(SP(0.017, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), sx * 0.04, 0.015, 0.045, head); mesh(SP(0.011, 8, 6), dk, 0, 0, 0.008, e); }
    const bu = mesh(new THREE.ConeGeometry(0.018, 0.06, 8).rotateX(Math.PI / 2), M(0xf0a020, 0.5), 0, 0.005, 0.085, head); const bd = mesh(new THREE.ConeGeometry(0.014, 0.045, 8).rotateX(Math.PI / 2), M(0xd08010, 0.5), 0, -0.012, 0.08, head);
    const wings = [-1, 1].map(sx => { const w = new THREE.Group(); w.position.set(sx * 0.08, 0.14, -0.01); g.add(w); mesh(SP(0.07, 10, 8), m, sx * 0.01, -0.02, -0.03, w).scale.set(0.35, 0.8, 1.4); return w; });
    const tail = mesh(RB(0.06, 0.015, 0.12, 0.005), m, 0, 0.08, -0.15, g); tail.rotation.x = 0.4;
    for (const sx of [-0.035, 0.035]) mesh(CY(0.006, 0.006, 0.06, 5), M(0x8a6a3a, 0.6), sx, 0.0, 0.02, g);
    return { g, head, bu, bd, wings, seed }; }
  const BIRDSL = [0xc8502a, 0x6a8ac8, 0x8a7a5a, 0xd8a030, 0x5a6a5a].map((c, i) => { const b = makeBird(c, i * 1.7); b.g.position.set(-1.5 + i * 0.7, 0.07 + 0.02 * Math.sin(i), -0.02); branch.add(b.g); return b; });
  const notes = []; { const nt = canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.font = '900 52px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\u266A', 32, 34); });
    for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt, color: [0xffd23f, 0xffffff, 0x8ad0ff][i % 3], transparent: true, depthWrite: false })); s.scale.setScalar(0.22); branch.add(s); notes.push(s); } }
  // the cloud deck high above the street (lit from inside by the rocket)
  const CL = []; { const r = rng(91); for (let i = 0; i < 170; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0x4a5478, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); const a = r() * 6.28, d = Math.sqrt(r()) * 260; s.position.set(13 + Math.cos(a) * d, 150 + (r() - 0.5) * 10, 6 + Math.sin(a) * d); s.scale.set(60 + r() * 50, 28 + r() * 16, 1); s.userData.p = s.position.clone(); s.userData.d = d; SA.add(s); CL.push(s); } }
  const FA = makeFW(SA, 2000, 0.6); const FA2 = makeFW(SA, 30000, 2.6);
  // shells: the neighbour's rocket (above the clouds) + the street's 40 rockets + bright-sky city glow in the street (B)
  const RK = FA2.add({ t0: POP, lt: POP - LAUNCH, from: V3(13.0, 1.4, 6.2), c: V3(13.0, 176, 6.2), R: 70, n: 520, col: new THREE.Color(0xffd36a), col2: new THREE.Color(0xff6a3a), life: 2.6, w: 2 });
  { const r = rng(44); for (let i = 0; i < 40; i++) { const x = -32 + r() * 64, z = r() < 0.5 ? 6 : 21.8; const t0 = 10.15 + i * 0.065 + r() * 0.2; FA2.add({ t0, lt: 0.7, from: V3(x, 0.5, z), c: V3(x + (r() - 0.5) * 20, 40 + r() * 40, z + (r() - 0.5) * 30 - 6), R: 14 + r() * 12, n: 150, col: COLS[i % 8], col2: COLS[(i + 3) % 8], life: 1.9, seed: 100 + i }); } }
  { const r = rng(45); for (let i = 0; i < 26; i++) { const t0 = sB - 0.2 + i * 0.17; FA2.add({ t0, from: V3(0, 0, 0), c: V3(-120 + r() * 240, 60 + r() * 70, -150 - r() * 120), R: 40 + r() * 30, n: 160, col: COLS[i % 8], col2: COLS[(i + 2) % 8], life: 2.2, seed: 300 + i }); } }
  SA.add(P.group, GR.group, mit, sparkler, spPts, grapes, faceL);

  function streetMode(mode, k = 1) {
    const fog = SA.fog, U = kitSky.material.uniforms;
    if (mode === 'night') { U.zen.value.set(0x050b26); U.hor.value.set(0x1c2c62); U.sunDir.value.set(0, -1, 0); fog.color.set(0x0e1838); fog.near = 60; fog.far = 520; kitSun.intensity = 0; kitHemi.intensity = 0.2; kitHemi.color.set(0x5a78c8); moon.intensity = 0.5; nightStars.visible = true; nightStars.material.opacity = 0.9; }
    if (mode === 'bright') { U.zen.value.set(0x2a3a80).lerp(new THREE.Color(0x8a8ad0), 0.75 * k); U.hor.value.set(0x2a3a70).lerp(new THREE.Color(0xffd8b0), k); U.sunDir.value.set(0, -1, 0); fog.color.set(0x1a2448).lerp(new THREE.Color(0xf0e0c8), k); fog.near = 60; fog.far = 420; kitSun.intensity = 1.6 * k; kitSun.color.set(0xfff0e0); kitSun.position.set(10, 60, -40); kitHemi.intensity = 0.2 + 0.35 * k; kitHemi.color.set(0xfff2e0); moon.intensity = 0; nightStars.visible = k < 0.5; }
  }

  // ================= H: THE HILL ABOVE YOUR TOWN, looking at the city =================
  const SH = new THREE.Scene(); SH.fog = new THREE.Fog(0x101a40, 120, 900);
  const skyH = kitSky.clone(); skyH.material = kitSky.material.clone(); skyH.material.uniforms.sunDir.value = new THREE.Vector3(0, -1, 0); SH.add(skyH);
  const hemiH = new THREE.HemisphereLight(0x5a70c0, 0x1a1a2a, 0.25); SH.add(hemiH);
  const showL = new THREE.DirectionalLight(0xfff0d8, 0); showL.position.set(0, 120, -400); showL.castShadow = true; showL.shadow.mapSize.set(4096, 4096); { const c = showL.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 100; c.far = 700; } showL.shadow.bias = -0.0005; SH.add(showL); SH.add(showL.target); showL.target.position.set(0, 0, 0);
  const starsH = stars(THREE, 3000, 1400, 4); starsH.material.size = 3; starsH.material.map = soft; starsH.material.transparent = true; starsH.material.depthWrite = false; SH.add(starsH);
  const camH = new THREE.PerspectiveCamera(50, W / H, 0.1, 4000);
  const R1 = rng(17); const noiseFill = (g, w, h, n, cols, a) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.4 + R1() * 0.6); g.fillStyle = cols[Math.floor(R1() * cols.length)]; const s = 1 + R1() * 3; g.fillRect(R1() * w, R1() * h, s, s); } g.globalAlpha = 1; };
  { const gH = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4a7a34'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 26000, ['#3f6a2c', '#5a8a3e', '#6a8a40', '#355a26'], 0.6); }, [40, 40]);
    const valley = mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gH, roughness: 0.95, color: 0x8a9a8a }), 0, -14, 0, SH); valley.rotation.x = -Math.PI / 2;
    mesh(new THREE.SphereGeometry(60, 64, 32, 0, Math.PI * 2, 0, 0.6), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5a8a3a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, ['#4a7a30', '#6a9a44', '#7a9a48', '#3a6a28', '#8a8a50'], 0.6); }, [8, 8]), roughness: 0.95 }), 0, -60, 0, SH); }
  const hillY = (x, z) => Math.sqrt(Math.max(0, 3600 - x * x - z * z)) - 60;
  // grass tufts, rocks, trees, a bench, a fence with fairy lights, a picnic blanket with a basket and two glasses (lived-in detail)
  const HTREES = [];
  { const r = rng(31);
    const NG = 5000; const blade = new THREE.ConeGeometry(0.03, 0.35, 3).translate(0, 0.17, 0); const gI = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), NG); gI.castShadow = false; gI.receiveShadow = true; SH.add(gI);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < NG; i++) { const x = (r() - 0.5) * 22, z = -10 + r() * 18; p.set(x, hillY(x, z) - 0.02, z); e.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); q.setFromEuler(e); s.set(1, 0.6 + r() * 0.9, 1); m4.compose(p, q, s); gI.setMatrixAt(i, m4); c.setHSL(0.24 + r() * 0.06, 0.45, 0.22 + r() * 0.14); gI.setColorAt(i, c); }
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 50, z = (r() - 0.5) * 50; if (Math.hypot(x, z) < 6) continue; const sz = 0.2 + r() * 0.6; mesh(new THREE.DodecahedronGeometry(sz, 0), M(0x7a7470, 0.95), x, hillY(x, z) + sz * 0.3, z, SH); }
    for (const [x, z, sc] of [[-7.5, -2.5, 1.0], [8.5, -1, 1.15], [-12, 6, 1.2], [13, 7, 0.95], [-11, 13, 1.1], [6, 14, 1.0]]) { const tg = new THREE.Group(); tg.position.set(x, hillY(x, z), z); SH.add(tg); tg.scale.setScalar(sc); mesh(CY(0.2, 0.3, 3, 8), M(0x4a3424, 0.9), 0, 1.5, 0, tg); const crown = new THREE.Group(); crown.position.y = 2.6; tg.add(crown); for (let k = 0; k < 5; k++) mesh(new THREE.IcosahedronGeometry(1.1 + r() * 0.7, 2), M([0x2f5a2a, 0x3a6a30, 0x2a4a24][k % 3], 0.9), (r() - 0.5) * 1.6, 1.0 + r() * 1.5, (r() - 0.5) * 1.6, crown); HTREES.push({ tg, crown, d: 0 }); }
    const bench = new THREE.Group(); bench.position.set(3.2, hillY(3.2, 1.5), 1.5); bench.rotation.y = 0.15; SH.add(bench); mesh(RB(1.6, 0.06, 0.45, 0.02), M(0x8a5a3a, 0.8), 0, 0.45, 0, bench); mesh(RB(1.6, 0.4, 0.05, 0.02), M(0x8a5a3a, 0.8), 0, 0.75, 0.22, bench); for (const sx of [-0.7, 0.7]) mesh(BX(0.06, 0.45, 0.4), M(0x2a2a2a, 0.5, 0.6), sx, 0.22, 0, bench);
    const bl = mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#d8303a' : '#f4f0e8'; g.fillRect(x * 16, y * 16, 16, 16); } }), roughness: 0.9 }), -2.6, hillY(-2.6, 2.2) + 0.03, 2.2, SH); bl.rotation.set(-Math.PI / 2 + 0.05, 0, 0.3); bl.castShadow = false;
    const bk = new THREE.Group(); bk.position.set(-2.1, hillY(-2.1, 2.5) + 0.02, 2.5); SH.add(bk); mesh(RB(0.45, 0.3, 0.32, 0.04), M(0xb88a4a, 0.85), 0, 0.15, 0, bk); mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 16, Math.PI), M(0x8a6a3a, 0.8), 0, 0.3, 0, bk);
    for (let i = 0; i < 22; i++) { const x = -10 + i * 0.95; const z = -6.5; const y = hillY(x, z); mesh(BX(0.08, 0.9, 0.08), M(0x7a5a3a, 0.9), x, y + 0.45, z, SH); if (i < 21) { mesh(BX(0.95, 0.06, 0.05), M(0x7a5a3a, 0.9), x + 0.47, y + 0.75, z, SH); const b = mesh(SP(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 2.4 }), x + 0.47, y + 0.95, z, SH); b.castShadow = false; } } }
  // the town in the valley + the city skyline behind
  const townWin = new THREE.MeshStandardMaterial({ color: 0x111418, emissive: 0xffb866, emissiveIntensity: 1.4 });
  const TOWN = []; { const r = rng(41); const hm = [0xd8cdb8, 0xb8c8d8, 0xe0c8b0, 0xc8d8c0].map(c => M(c, 0.8)), rm = [0x6a3a2e, 0x3d4552, 0x5a3324].map(c => M(c, 0.85));
    for (let i = 0; i < 190; i++) { const x = -170 + (i % 19) * 18 + (r() - 0.5) * 6, z = -60 - Math.floor(i / 19) * 16 + (r() - 0.5) * 5; const g = new THREE.Group(); g.position.set(x, -14, z); g.rotation.y = (r() - 0.5) * 0.3; SH.add(g); mesh(BX(8, 5, 7), hm[i % 4], 0, 2.5, 0, g); const roof = mesh(new THREE.ConeGeometry(6.2, 3, 4).rotateY(Math.PI / 4), rm[i % 3], 0, 6.5, 0, g); roof.scale.set(1, 1, 0.8); mesh(BX(1.2, 1.2, 0.1), townWin, -2, 3, 3.55, g); mesh(BX(1.2, 1.2, 0.1), townWin, 2, 3, 3.55, g);
      if (r() < 0.5) mesh(new THREE.IcosahedronGeometry(2.5, 1), M(0x2f5a2a, 0.9), x + 7, -10, z + 4, SH); TOWN.push(g); }
    // streets with lamps between the rows
    for (let k = 0; k < 10; k++) { const st = mesh(new THREE.PlaneGeometry(360, 4), M(0x3a3d44, 0.9), 0, -13.95, -68 - k * 16, SH); st.rotation.x = -Math.PI / 2; st.castShadow = false; for (let x = -170; x < 190; x += 24) { const l = new THREE.Sprite(glowMat(0xffd8a0, 0.5)); l.position.set(x, -10, -68 - k * 16); l.scale.setScalar(3); SH.add(l); } } }
  const CITYB = []; { const r = rng(51); const wt = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { if (r() < 0.62) { g.fillStyle = r() < 0.7 ? '#ffd9a0' : '#bfe0ff'; g.fillRect(x, y, 8, 9); } } });
    const em = new THREE.MeshStandardMaterial({ color: 0x46506e, roughness: 0.7, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 1.4 });
    for (let i = 0; i < 110; i++) { const x = -260 + r() * 520, z = -380 + (r() - 0.5) * 120; const h = 20 + Math.pow(r(), 2) * (Math.abs(x) < 140 ? 150 : 60); const w = 10 + r() * 14; const o = mesh(BX(w, h, w), em, x, h / 2 - 14, z, SH); o.castShadow = false; CITYB.push(o); }
    const tw = new THREE.Group(); tw.position.set(30, -14, -360); SH.add(tw); mesh(CY(2, 4, 180, 12), M(0x8a90a0, 0.5, 0.4), 0, 90, 0, tw); mesh(CY(9, 9, 10, 18), em, 0, 175, 0, tw); mesh(CY(0.6, 0.6, 40, 8), M(0xc0c4cc, 0.4, 0.6), 0, 200, 0, tw); }
  const cityEm = CITYB[0].material;
  const FH = makeFW(SH, 30000, 15, false);
  { const r = rng(61); for (let i = 0; i < 70; i++) { const t0 = CITY + i * 0.1 + r() * 0.15; FH.add({ t0, lt: 0.0, c: V3(-230 + r() * 460, 120 + r() * 200, -380 + (r() - 0.5) * 100), R: 70 + r() * 70, n: 170, col: COLS[i % 8], col2: COLS[(i + 5) % 8], life: 2.4, seed: 500 + i, w: 1 }); } }
  // the boom: a pressure ring rolling from the city over the town and up the hill (dust, leaves)
  const ringM = new THREE.MeshBasicMaterial({ color: 0xb89868, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  ringM.map = canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); const boomRing = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 1, true), ringM); boomRing.position.set(0, -14 + 9, -380); boomRing.frustumCulled = false; SH.add(boomRing);
  const dustM = new THREE.PointsMaterial({ map: soft, color: 0xd8c8a8, size: 6, transparent: true, opacity: 0, depthWrite: false }); const ND = 1600; const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3)); const dust = new THREE.Points(dGeo, dustM); dust.frustumCulled = false; SH.add(dust);
  const DS = Array.from({ length: ND }, (_, i) => { const r = rng(i + 900); return [r() * 6.283, r(), r()]; });
  const leaves = []; { const r = rng(77); for (let i = 0; i < 60; i++) { const l = mesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshStandardMaterial({ color: [0x3a6a30, 0x5a8a3a, 0x8a7a3a][i % 3], side: THREE.DoubleSide }), 0, 0, 0, SH); l.userData = { a: r(), b: r(), c: r() }; leaves.push(l); } }
  SH.add(PR.group, PZ.group, ringBox); SH.add(branch); branch.position.set(-4.6, hillY(-4.6, 4.6) + 2.3, 4.6); branch.rotation.y = 0.2;
  // car alarms + hazard lights all over the valley town (the boom set them off)
  const VHAZ = []; { const r = rng(88); for (let i = 0; i < 160; i++) { const sp = new THREE.Sprite(glowMat(0xffa020, 0)); sp.position.set(-170 + r() * 340, -13.3, -68 - Math.floor(r() * 10) * 16 + (r() - 0.5) * 2); sp.scale.setScalar(2.2); sp.userData.ph = r(); SH.add(sp); VHAZ.push(sp); } }
  const pairPos = V3(-2.0, 0, 3.2);

  // ================= E: EARTH FROM SPACE AT NIGHT, the midnight line =================
  const SE = new THREE.Scene(); SE.background = new THREE.Color(0x01020a); const RE = 100;
  const stE = stars(THREE, 9000, 20000, 5); stE.material.size = 3.2; stE.material.map = soft; stE.material.transparent = true; stE.material.depthWrite = false; SE.add(stE);
  SE.add(new THREE.HemisphereLight(0x5a78c8, 0x05060a, 0.07)); const moonE = new THREE.DirectionalLight(0x8aa8ff, 0.35); moonE.position.set(300, 160, 200); SE.add(moonE);
  const earthG = makeEarth(THREE, RE, 9); SE.add(earthG); earthG.userData.earth.material.color.set(0x2a3448); earthG.children.forEach(c => { if (c.material && c.material.type === 'MeshBasicMaterial') c.material.opacity = 0.04; });
  { const em = earthG.userData.earth.material.map; const cv = em.image, gx = cv.getContext('2d'), id = gx.getImageData(0, 0, cv.width, cv.height); for (let i = 0; i < id.data.length; i += 4) if (id.data[i] > 200) { id.data[i] = 90; id.data[i + 1] = 100; id.data[i + 2] = 115; } gx.putImageData(id, 0, 0); em.needsUpdate = true; }
  const cloudsE = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.006, 96, 48), new THREE.MeshStandardMaterial({ map: canvasTex(2048, 1024, (g, w, h) => { const r = rng(8); g.clearRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(255,255,255,${0.06 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, h * (0.1 + r() * 0.8), 4 + r() * 18, 1.5 + r() * 4, 0, 0, 7); g.fill(); } }), transparent: true, opacity: 0.3, depthWrite: false, roughness: 1 })); earthG.add(cloudsE);
  // normal city lights on land (warm dots), the bursts sit on top
  const sphDir = (lat, lon) => V3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
  { const em = earthG.userData.earth.material.map.image, gx = em.getContext('2d'), id = gx.getImageData(0, 0, em.width, em.height).data; const r = rng(3); const N = 7000; const p = new Float32Array(N * 3); let k = 0;
    for (let i = 0; i < 60000 && k < N; i++) { const lat = Math.asin(r() * 2 - 1) * 0.92, lon = r() * Math.PI * 2; const x = Math.floor(lon / (Math.PI * 2) * em.width), y = Math.floor((0.5 - lat / Math.PI) * em.height); const j = (y * em.width + x) * 4; if (id[j + 1] > id[j + 2] + 5) { const d = sphDir(lat, -lon).multiplyScalar(RE * 1.002); p[k * 3] = d.x; p[k * 3 + 1] = d.y; p[k * 3 + 2] = d.z; k++; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.slice(0, k * 3), 3)); const cl = new THREE.Points(g, new THREE.PointsMaterial({ map: soft, color: 0xffb860, size: 0.55, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); earthG.add(cl); }
  // the two midnight chains: blooms along a meridian (your time zone), then the next zone 15 degrees west
  const burstT = canvasTex(256, 256, (g, w, h) => { const c = w / 2; const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; const l = c * (0.62 + 0.3 * (i % 3) / 2); const lg = g.createLinearGradient(c, c, c + Math.cos(a) * l, c + Math.sin(a) * l); lg.addColorStop(0, 'rgba(255,255,255,0.0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.75)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = lg; g.lineWidth = 5; g.beginPath(); g.moveTo(c + Math.cos(a) * l * 0.2, c + Math.sin(a) * l * 0.2); g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); g.stroke(); for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(c + Math.cos(a) * l * (0.7 + k * 0.12), c + Math.sin(a) * l * (0.7 + k * 0.12), 3.2 - k, 0, 7); g.fill(); } } });
  const SPIN = 1; const LON1 = 0.0, LON2 = -15 * Math.PI / 180; const CH = [[], [], [], [], [], []]; const ZT = [ZONE, ZONE2, 34.05, 34.75, 35.45, 36.15];
  { const r = rng(5); for (const [ci, lon0] of [0, 1, 2, 3, 4, 5].map(c => [c, LON1 + c * LON2])) for (let i = 0; i < 34; i++) { const lat = (-58 + i * 3.6 + (r() - 0.5) * 2.4) * Math.PI / 180, lon = lon0 + (r() - 0.5) * 0.17; const d = sphDir(lat, lon); const g = new THREE.Group(); g.position.copy(d).multiplyScalar(RE * 1.01); earthG.add(g);
      const parts = []; for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(glowMat(COLS[(i + k * 3) % 8].getHex(), 0.9)); s.material.map = burstT; s.material.depthTest = true; s.position.copy(d).multiplyScalar(0.2 + k * 0.35 + r() * 0.3).add(V3((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9)); g.add(s); parts.push({ s, ph: r() * 6.28, sp: 1.4 + r() * 1.6, sz: 2.4 + r() * 3.2 }); }
      const core = new THREE.Sprite(glowMat(0xffffff, 1)); core.material.depthTest = true; g.add(core); CH[ci].push({ g, parts, core, lat, at: ZT[ci] + Math.abs(lat) * (ci > 1 ? 0.12 : 0.25) + r() * (ci > 1 ? 0.12 : 0.25), big: 0.7 + r() * 0.6 }); } }
  const camE = new THREE.PerspectiveCamera(40, W / H, 0.05, 50000);

  // ---------- frame 0 / rewind / timeline ----------
  let REW = false, TV0 = 0;
  function update(tv0) { let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.02 - tv0 * 0.6; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.4, RW, Math.pow(u, 0.6)); } else tt = tv0;
    REW = rw > 0; TV0 = tv0; const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; } return out; }

  function sparkUpdate(t, on, k) { const tip = sparkler.localToWorld(V3(0, 0.42, 0)); const a = spPos; for (let i = 0; i < NSP; i++) { const [p, q, w, z] = SPS[i]; const ph = (t * (1.8 + q) + p) % 1; const sp = (0.6 + 2.8 * w) * k; const th = q * 6.283, el = (z - 0.35) * 2.2;
      a[i * 3] = tip.x + Math.cos(th) * Math.cos(el) * sp * ph; a[i * 3 + 1] = tip.y + Math.sin(el) * sp * ph - 1.4 * ph * ph * k; a[i * 3 + 2] = tip.z + Math.sin(th) * Math.cos(el) * sp * ph; if (!on) a[i * 3 + 1] = -1e4; }
    spGeo.attributes.position.needsUpdate = true; spPts.material.size = 0.05 + 0.08 * k; }

  function updateS(tt) {
    const out = { tt, env: 0.3, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.5, bloomThreshold: 0.8, bloomRadius: 0.5, vignette: 0.3, dof: 0 };
    const loc = tt < sA2 ? 'A' : tt < sA3 ? 'A2' : tt < sH ? 'A3' : tt < sB ? 'H' : tt < sE ? 'B' : 'E';
    for (const Q of [P, GR, PR, PZ]) stand(Q); MC.headPivot.rotation.set(0, 0, 0); mit.rotation.set(0, 0, 0); mit.visible = true; mit.scale.setScalar(0.85);
    branch.visible = loc === 'B' && tt >= BIRDS - 0.05; sparkler.visible = false; spPts.visible = false; spLight.intensity = 0; GR.group.visible = false; grapes.visible = false; ringBox.visible = false;
    let mm = 'neutral', pos, look, fov = 50, focus = P.head, S = SA, cam = camA, pf = 1.2, handheld = 0.6;
    if (loc === 'A' || loc === 'A2' || loc === 'A3') {
      S = SA; cam = camA; SA.add(P.group); SA.add(mit); SA.add(faceL);
      // street life common to A..B: the Grape Neighbour + his grapes, hazard lights, rattling windows, clouds
      GR.group.visible = true; grapes.visible = true;
      const alarm = loc === 'A3' ? smooth(10.4, 10.6, tt) : 0; const blink = Math.floor(tt * 3.2) % 2 === 0 ? 1 : 0;
      HAZ.forEach(s => s.material.opacity = alarm * blink * 0.95); CARS.forEach((g, i) => { g.position.copy(g.userData.base); g.rotation.z = alarm * 0.012 * Math.sin(tt * 31 + i); g.position.y = alarm * 0.01 * Math.abs(Math.sin(tt * 27 + i * 2)); });
      const rat = loc === 'A3' ? 0.25 * smooth(10.3, 10.6, tt) : 0;
      PANES.forEach(p => { p.o.position.set(p.p.x + rat * 0.035 * Math.sin(tt * 55 + p.s), p.p.y + rat * 0.02 * Math.sin(tt * 47 + p.s * 2), p.p.z); p.o.rotation.z = rat * 0.012 * Math.sin(tt * 61 + p.s); });
      winM.emissiveIntensity = 1.1 + rat * 0.6 * Math.sin(tt * 40);
      // the grape neighbour: on his lawn; lights the rocket (A2), then sits in his chair eating grapes, unbothered (A3/B)
      if (loc === 'A' || loc === 'A2') { GR.group.position.set(12.2, 0, 6.4); GR.group.rotation.y = loc === 'A' ? -1.0 : 0.6; }
      else { GR.group.position.set(12.4, 0.0, 5.9); GR.group.rotation.y = -0.5; sitPose(GR); GR.group.position.y = 0.02; }
      const chew = 0.5 + 0.5 * Math.sin(tt * 9);
      if (loc === 'A2') { const lk = smooth(5.6, 6.0, tt) * (1 - smooth(6.25, 6.5, tt)); // bends to light the fuse, then steps back
        GR.torso.rotation.x = 0.55 * lk; GR.headPivot.rotation.x = 0.5 * lk; GR.armR.rotation.set(-1.0 * lk - 0.2, 0, 0.1); GR.armR.userData.low.rotation.x = -0.6 * lk; GR.legL.rotation.x = -0.5 * lk; GR.legL.userData.low.rotation.x = 0.8 * lk; GR.legR.rotation.x = -0.3 * lk; GR.legR.userData.low.rotation.x = 0.7 * lk; GR.group.position.y -= 0.15 * lk;
        const bk = smooth(6.25, 6.7, tt); GR.group.position.x -= 0.9 * bk; if (tt > LAUNCH) { GR.headPivot.rotation.x = -0.7 * smooth(LAUNCH, LAUNCH + 0.4, tt); }
        setFace(GR, tt < LAUNCH ? { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [0, -0.8] } : { brows: 'up', eyes: 1.4, mouth: 'open', open: 1.4, look: [0, 0.9] }); }
      else if (loc === 'A3' || loc === 'B') { // eats one grape at a time, through everything
        const g = (tt * 1.4) % 1; GR.armR.rotation.set(-0.9 - 0.9 * Math.sin(g * Math.PI), 0, 0.15); GR.armR.userData.low.rotation.x = -1.2 - 0.6 * Math.sin(g * Math.PI); GR.armL.rotation.set(-0.7, 0, -0.1); GR.armL.userData.low.rotation.x = -1.0;
        setFace(GR, { brows: 'neutral', eyes: 0.65, mouth: chew > 0.5 ? 'flat' : 'o', look: [0.3, 0] }); }
      else setFace(GR, { brows: 'neutral', eyes: 0.9, mouth: 'smile', look: [0, 0] });
      life(GR, tt, 0.4);
      { const hp = hand(GR, 'L'); grapes.position.copy(hp).add(V3(0, 0.06, 0)); const hr = hand(GR, 'R'); grape1.position.copy(grapes.worldToLocal(hr.clone().add(V3(0, 0.02, 0)))); grape1.visible = loc === 'A3' || loc === 'B'; }
      // rocket on its stick
      rkt.visible = tt < LAUNCH;
      // clouds: dark deck, lit from inside and punched open by the rocket
      const ck = smooth(POP - 0.05, POP + 0.25, tt) * (1 - smooth(POP + 1.6, POP + 3.5, tt));
      CL.forEach(s => { const d = s.userData.d; const hole = 75 * easeOut(clamp((tt - POP) / 1.4)); const push = d < hole + 40 ? (hole + 40 - d) * 0.9 : 0; const dir = v.set(s.userData.p.x - 13, 0, s.userData.p.z - 6).normalize();
        s.position.copy(s.userData.p).addScaledVector(dir, tt > POP ? push : 0); s.position.y += tt > POP ? 6 * Math.min(1, push / 40) : 0; const near = Math.max(0, 1 - d / 240); s.material.color.set(0x4a5478).lerp(new THREE.Color(0xffd08a), ck * near * 1.1); s.material.opacity = 0.78 * (tt > POP ? 1 - 0.85 * Math.min(1, push / 60) : 1); });
      FA2.update(tt); const L = FA2.light(tt);
      // night street by default; bright when the city show is on (B)
      if (loc === 'B') streetMode('bright', 0.85 + 0.15 * Math.sin(tt * 3)); else streetMode('night');
      kitHemi.intensity += loc === 'A3' ? 0.5 * Math.min(2, L.s) : 0; if (loc === 'A3') kitHemi.color.copy(L.c.clone().lerp(new THREE.Color(0xffffff), 0.4));
      lampL.forEach(l => l.intensity = loc === 'B' ? 6 : 26);
      out.env = loc === 'B' ? 0.45 : 0.2; out.bloom = 0.32; out.bloomThreshold = 0.9; out.bloomRadius = 0.35;
    }

    if (loc === 'A') { // ---- your porch at midnight: one sparkler, 1,000x the light ----
      out.dof = 0.12; out.focusY = 0.6; out.focusH = 0.24;
      P.group.position.set(0.9, 0, 5.15); P.group.rotation.y = 0.25; mit.position.set(-0.55, 0.51, 4.0); mit.rotation.y = 0.4;
      const lit = smooth(LIT - 0.05, LIT + 0.25, tt), k = lit * (0.92 + 0.08 * Math.sin(tt * 37) * Math.sin(tt * 13));
      // pose: holds the sparkler up and out at arm's length (elbow bent), the other arm shields the eyes after it lights
      P.armR.rotation.set(-1.3 - 0.5 * lit, 0, 0.55); P.armR.userData.low.rotation.x = -0.4 + 0.3 * lit; const sh = smooth(LIT + 0.1, LIT + 0.45, tt);
      P.armL.rotation.set(-2.0 * sh, 0, -0.55 * sh); P.armL.userData.low.rotation.x = -2.0 * sh; P.torso.rotation.x = -0.08 * sh; P.headPivot.rotation.x = -0.1 * sh; P.legR.rotation.x = 0.25 * sh; P.legR.userData.low.rotation.x = 0.3 * sh;
      sparkler.visible = true; const hp = hand(P); sparkler.position.copy(hp); sparkler.rotation.set(0.5 + 0.5 * lit, 0.25, -0.15);
      spTip.scale.setScalar(0.1 + 0.35 * k); spTip.material.opacity = 0.3 + 0.7 * lit; spHalo.scale.setScalar(0.3 + 1.0 * k); spHalo.material.opacity = 0.12 + 0.25 * k; spLight.intensity = 1 + 9 * k; spPts.visible = true; sparkUpdate(tt, true, 0.15 + 0.85 * lit);
      setFace(P, tt < LIT + 0.1 ? { brows: 'neutral', eyes: 1, mouth: 'smile', look: [0.4, 0.6] } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.6, look: [0.3, 0.2] });
      mm = tt < LIT + 0.15 ? 'happy' : 'shock'; if (tt > LIT + 0.15) { const cs = mit.userData.catState; if (cs) cs.puff = 1.6; }
      // camera: push-in from the sidewalk toward you, slow orbit, then pulls back as the street lights up
      const u = clamp((tt - RW) / (sA2 - RW)), pb = smooth(LIT, LIT + 1.4, tt);
      pos = V3(lerp(-2.4, -1.4, u) + 5.5 * pb, lerp(1.7, 1.55, u) + 2.2 * pb, lerp(9.6, 8.0, u) + 5.0 * pb); P.head.getWorldPosition(tv); look = tv.clone().add(V3(-0.2, -0.15 + 0.6 * pb, 0)); fov = lerp(44, 38, u) + 12 * pb; focus = P.head; pf = 1.0;
      out.exposure = 1.0 - 0.1 * lit; out.bloom = 0.32 + 0.12 * lit; out.bloomThreshold = 0.9;
    } else if (loc === 'A2') { // ---- the neighbour's rocket: follow it up through the clouds ----
      P.group.position.set(4.0, 0, 8.2); P.group.rotation.y = 1.2; mit.position.set(4.7, 0, 8.8); mit.rotation.y = 1.3;
      const up = smooth(LAUNCH, LAUNCH + 0.4, tt); P.headPivot.rotation.x = -0.75 * up; MC.headPivot.rotation.x = -0.6 * up; P.armR.rotation.set(-1.5 * up, 0, 0.2); P.armR.userData.low.rotation.x = -0.4;
      setFace(P, tt < LAUNCH ? { brows: 'up', eyes: 1.1, mouth: 'smile', look: [0.6, -0.3] } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0, 1] }); mm = tt < LAUNCH ? 'neutral' : 'shock';
      // camera: low on the lawn looking at the fuse, then a crane/follow shot up the trail to the cloud deck, the burst blows a hole in it
      const fu = clamp((tt - LAUNCH) / (POP - LAUNCH)); const fe = easeInOut(fu); const rkY = lerp(1.4, 176, easeOut(fu * 0.85 + 0.15 * fu * fu));
      const after = smooth(POP, POP + 1.2, tt);
      if (tt < LAUNCH) { const u = clamp((tt - sA2) / (LAUNCH - sA2)); pos = V3(lerp(9.0, 9.6, u), lerp(1.45, 1.3, u), lerp(9.9, 9.3, u)); look = V3(12.3, 1.25, 6.2); fov = 46; focus = GR.head; }
      else { pos = V3(lerp(9.6, 6.5, fe), lerp(1.3, 2.2, fe), lerp(9.3, 13.5, fe)); look = V3(13, lerp(1.5, Math.min(rkY, 140), fe * 0.6 + 0.4 * smooth(0, 0.5, fu)), 6.2); fov = lerp(44, 74, fe); focus = rkt; handheld = 0.9; out.flash = 0.25 * Math.max(0, 1 - (tt - POP) / 0.3) * (tt > POP ? 1 : 0); }
      if (tt > LAUNCH + 0.3) focus = null;
    } else if (loc === 'A3') { // ---- the whole street: forty rockets, every car alarm; Mittens' stare ----
      P.group.position.set(1.2, 0, 8.0); P.group.rotation.y = -0.2; mit.position.set(0.5, 0, 8.4); mit.rotation.y = 0.1;
      const al = smooth(10.4, 10.6, tt); flinch(P, 0.9 * al * (1 - 0.6 * smooth(11.6, 12.6, tt))); setFace(P, al < 0.5 ? { brows: 'up', eyes: 1.3, mouth: 'smile', look: [0, 1] } : { brows: 'worried', eyes: 1.4, mouth: 'grit', look: [0.6, 0.4] });
      mm = tt < 10.4 ? 'neutral' : tt < T.ST - 0.1 ? 'scared' : 'stare';
      if (tt < T.ST) { // low orbit around you in the middle of the street, the sky full of bursts
        const u = clamp((tt - sA3) / (T.ST - sA3)); const a = lerp(-0.9, 0.5, easeInOut(u)); pos = V3(1.0 + Math.sin(a) * 7.5, lerp(1.0, 1.6, u), 8.4 + Math.cos(a) * 7.5); look = V3(lerp(1, 4, u), lerp(6.5, 9, u), lerp(5, 2, u)); fov = 64; focus = P.head; handheld = 1.1; out.shake = 0.012 * al; pf = 1.4;
        if (tt > 11.65) { const k = clamp((tt - 11.65) / (T.ST - 11.65)); look = V3(12.4, 1.15, 5.9); pos = V3(lerp(9.6, 10.2, k), 1.4, lerp(9.7, 9.0, k)); fov = 42; focus = GR.head; handheld = 0.7; }
      } else { // MITTENS' STARE: silence, slow push-in on his flat face
        const u = clamp((tt - T.ST) / (STE - T.ST)); const cp = V3(0.5, 0.4, 8.4); pos = cp.clone().add(V3(0.15, 0.05, lerp(1.6, 0.85, easeInOut(u)))); look = cp.clone().add(V3(0, 0.02, 0.1)); mit.rotation.y = 0.12; fov = 34; focus = MC.headPivot; handheld = 0.15; out.dof = 0.2; out.focusY = 0.5; out.focusH = 0.18; }
    } else if (loc === 'B') { // ---- 12:01, the whole town below the hill: every window rattles; then the birds think it's morning ----
      S = SH; cam = camH; SH.add(P.group); SH.add(mit); SH.add(faceL);
      const U = skyH.material.uniforms; const sk = 0.9 + 0.1 * Math.sin(tt * 5.3) * Math.sin(tt * 2.1); FH.update(tt);
      U.zen.value.set(0x050b26).lerp(new THREE.Color(0x4a4aa0), 0.8 * sk); U.hor.value.set(0x1c2c62).lerp(new THREE.Color(0xffd8a8), sk); SH.fog.color.set(0x101a40).lerp(new THREE.Color(0xb89890), sk * 0.55);
      hemiH.intensity = 0.25 + 0.9 * sk; hemiH.color.set(0xfff4e8); showL.intensity = 3.0 * sk; starsH.material.opacity = 0.1; cityEm.emissiveIntensity = 0.6; ringM.opacity = 0; dustM.opacity = 0;
      const rat = smooth(sB, sB + 0.3, tt) * (1 - 0.5 * smooth(25.6, 26.6, tt));
      townWin.emissiveIntensity = 1.2 + 3.2 * rat * Math.abs(Math.sin(tt * 38)); TOWN.forEach((g, i) => { g.rotation.z = rat * 0.012 * Math.sin(tt * 47 + i); g.position.y = -14 + rat * 0.06 * Math.sin(tt * 53 + i * 1.7); });
      VHAZ.forEach(sp => sp.material.opacity = rat * (Math.floor(tt * 3.2 + sp.userData.ph * 2) % 2 ? 0.9 : 0.1));
      P.group.position.set(-3.0, hillY(-3.0, 5.6), 5.6); P.group.rotation.y = Math.PI + 0.3; mit.position.set(-2.4, hillY(-2.4, 5.9), 5.9); mit.rotation.y = Math.PI - 0.4; PR.group.visible = PZ.group.visible = false; ringBox.visible = false;
      const bd = smooth(BIRDS - 0.3, BIRDS + 0.2, tt);
      P.armL.rotation.set(-1.4, 0, -0.4); P.armL.userData.low.rotation.x = -1.9; P.armR.rotation.set(-1.4, 0, 0.4); P.armR.userData.low.rotation.x = -1.9; // hands over the ears
      if (bd > 0) { P.headPivot.rotation.x = -0.4 * bd; }
      setFace(P, bd < 0.5 ? { brows: 'worried', eyes: 1.3, mouth: 'grit', look: [0.5, 0] } : { brows: 'up', eyes: 1.3, mouth: 'o', look: [-0.6, 0.9] }); mm = bd < 0.5 ? 'annoyed' : 'unimpressed';
      BIRDSL.forEach((b, i) => { const sing = bd * Math.max(0, Math.sin(tt * (9 + i) + b.seed)); b.bu.rotation.x = -0.35 * sing; b.bd.rotation.x = 0.35 * sing; b.head.rotation.x = -0.5 * bd + 0.1 * Math.sin(tt * 3 + i); b.head.rotation.y = 0.4 * Math.sin(tt * 1.3 + i * 2); b.wings.forEach((w, j) => w.rotation.z = (j ? -1 : 1) * (0.15 * bd * Math.max(0, Math.sin(tt * 18 + i)))); b.g.position.y = 0.07 + 0.03 * bd * Math.abs(Math.sin(tt * 6 + i)); });
      notes.forEach((n, i) => { const ph = ((tt - BIRDS) * 0.6 + i * 0.1) % 1; const bb = BIRDSL[i % 5]; n.visible = tt > BIRDS; n.position.set(bb.g.position.x + 0.3 * ph + 0.05 * Math.sin(tt * 4 + i), 0.45 + ph * 1.3, 0.1 + 0.2 * Math.sin(i)); n.material.opacity = (1 - ph) * bd; });
      if (tt < BIRDS) { // crane up and out over the valley: hundreds of houses, every window flashing and shaking, alarms blinking in every street
        const u = clamp((tt - sB) / (BIRDS - sB)); const ue = 0.45 * u + 0.55 * easeInOut(u); pos = V3(lerp(-6, 10, ue), lerp(hillY(0, -10) + 4, 95, ue), lerp(-12, -40, ue)); look = V3(lerp(-10, 5, ue), -14, lerp(-80, -140, ue)); fov = 56; focus = TOWN[47]; handheld = 0.8; out.shake = 0.01;
      } else { // close on a branch on the hill: the birds think it's morning, the bright city sky behind them
        const u = clamp((tt - BIRDS) / (sE - BIRDS)); branch.updateMatrixWorld(true); const bw = BIRDSL[2].g.getWorldPosition(V3(0, 0, 0)); const oa = lerp(-0.35, 0.25, u); pos = bw.clone().add(V3(Math.sin(oa) * lerp(2.2, 1.5, u), lerp(0.05, 0.25, u), Math.cos(oa) * lerp(2.2, 1.5, u))); look = bw.clone().add(V3(0, 0.12, 0)); fov = 40; focus = BIRDSL[2].g; handheld = 0.4; out.dof = 0.12; out.focusY = 0.52; out.focusH = 0.2; }
      out.env = 0.4; out.bloom = 0.6; out.bloomThreshold = 0.75; out.exposure = 0.88;
    } else if (loc === 'H') { // ---- the hill: the city show turns midnight bright; then the boom rolls in ----
      S = SH; cam = camH; SH.add(P.group); SH.add(mit); SH.add(faceL); PR.group.visible = PZ.group.visible = true; VHAZ.forEach(sp => sp.material.opacity = smooth(BOOM, BOOM + 0.4, tt) * (Math.floor(tt * 3.2 + sp.userData.ph * 2) % 2 ? 0.9 : 0.1)); TOWN.forEach(g => { g.rotation.z = 0; g.position.y = -14; });
      const sk = smooth(CITY - 0.1, CITY + 1.2, tt) * (0.88 + 0.12 * Math.sin(tt * 5.3) * Math.sin(tt * 2.1)); const U = skyH.material.uniforms;
      FH.update(tt); const L = FH.light(tt);
      U.zen.value.set(0x050b26).lerp(new THREE.Color(0x4a4aa0), 0.8 * sk); U.hor.value.set(0x1c2c62).lerp(new THREE.Color(0xffd8a8), sk); SH.fog.color.set(0x101a40).lerp(new THREE.Color(0xb89890), sk * 0.55);
      hemiH.intensity = 0.25 + 0.9 * sk; hemiH.color.set(0x5a70c0).lerp(new THREE.Color(0xfff4e8), sk); showL.intensity = 3.2 * sk; showL.color.copy(L.s > 0 ? L.c.clone().lerp(new THREE.Color(0xffffff), 0.55) : new THREE.Color(0xffffff)); starsH.material.opacity = 0.9 * (1 - sk);
      cityEm.emissiveIntensity = 1.4 - 0.8 * sk; townWin.emissiveIntensity = 1.4 - sk;
      // the people on the hill: you + Mittens by the bench; the Proposer down on one knee in front of his partner
      P.group.position.set(-3.3, hillY(-3.3, 3.6), 3.6); P.group.rotation.y = Math.PI - 0.2; mit.position.set(3.1, hillY(3.1, 1.5) + 0.48, 1.5); mit.rotation.y = Math.PI - 0.2;
      PR.group.position.set(pairPos.x, hillY(pairPos.x, pairPos.z), pairPos.z); PR.group.rotation.y = Math.PI - 0.6; kneel(PR); PZ.group.position.set(pairPos.x - 0.75, hillY(pairPos.x - 0.75, pairPos.z - 0.9), pairPos.z - 0.9); PZ.group.rotation.y = 0.55;
      const bm = smooth(BOOM - 0.1, BOOM + 0.15, tt), bmf = bm * (1 - 0.7 * smooth(BOOM + 1.2, BOOM + 2.4, tt));
      // the ring box: held up, then jolted out of his hand by the boom
      ringBox.visible = true; const bh = hand(PR); const fly = clamp((tt - BOOM - 0.05) / 0.9);
      if (tt < BOOM) { PR.armR.rotation.set(-1.4, 0, 0.1); PR.armR.userData.low.rotation.x = -0.5; PR.armR.rotation.y = 0; PR.group.updateMatrixWorld(true); ringBox.position.copy(hand(PR)).add(V3(0, 0.05, 0)); ringBox.rotation.set(0, PR.group.rotation.y, 0); }
      else { flinch(PR, bmf * 0.6); kneel(PR); const p0 = V3(pairPos.x + 0.35, hillY(pairPos.x, pairPos.z) + 0.95, pairPos.z - 0.35); ringBox.position.set(p0.x + 1.6 * fly, p0.y + 1.2 * fly - 2.6 * fly * fly, p0.z + 2.2 * fly); ringBox.position.y = Math.max(ringBox.position.y, hillY(ringBox.position.x, ringBox.position.z) + 0.04); ringBox.rotation.set(fly * 9, fly * 5, 0); }
      setFace(PR, tt < CITY ? { brows: 'up', eyes: 1.0, mouth: 'smile', look: [0, 0.6] } : tt < BOOM ? { brows: 'worried', eyes: 1.4, mouth: 'o', look: [0.6, 0.3] } : { brows: 'worried', eyes: 1.5, mouth: 'open', open: 1.8, look: [0.8, -0.3] });
      setFace(PZ, tt < CITY ? { brows: 'up', eyes: 1.2, mouth: 'open', open: 1.0, look: [0, -0.5] } : { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.6, look: [-0.8, 0.3] }); PZ.armL.rotation.set(-0.7, 0, -0.45); PZ.armL.userData.low.rotation.x = -2.2; PZ.armR.rotation.set(-0.7, 0, 0.45); PZ.armR.userData.low.rotation.x = -2.2; PZ.headPivot.rotation.x = -0.2;
      if (tt > BOOM) flinch(PZ, bmf * 0.7); life(PR, tt, 0.3); life(PZ, tt, 0.3);
      P.armR.rotation.set(-1.9 * smooth(CITY, CITY + 0.4, tt) * (1 - bm), 0, 0.2); P.armR.userData.low.rotation.x = -1.2; if (tt > BOOM) flinch(P, bmf);
      setFace(P, tt < CITY ? { brows: 'neutral', eyes: 1.0, mouth: 'smile' } : tt < BOOM ? { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0, 0.6] } : { brows: 'worried', eyes: 1.4, mouth: 'grit', look: [0.5, 0] });
      mm = tt < CITY ? 'neutral' : tt < BOOM ? 'shock' : tt < BOOM + 0.9 ? 'scared' : 'annoyed';
      // the pressure ring + dust + bending trees + leaves
      const rr = Math.max(1, (tt - (BOOM - 1.6)) * 260); const rk = clamp((tt - (BOOM - 1.6)) / 0.2) * (1 - smooth(BOOM + 0.6, BOOM + 1.4, tt));
      boomRing.scale.set(rr, 18, rr); ringM.opacity = 0.75 * rk; dustM.opacity = 0.7 * rk;
      { const a = dGeo.attributes.position.array; for (let i = 0; i < ND; i++) { const [th, q, w] = DS[i]; const rad = rr * (0.96 + 0.06 * q); a[i * 3] = Math.cos(th) * rad; a[i * 3 + 1] = -13 + 10 * w * w + 4 * Math.sin(th * 9); a[i * 3 + 2] = -380 + Math.sin(th) * rad; if (Math.sin(th) < 0.7 || rad > 420) a[i * 3 + 1] = -1e4; } dGeo.attributes.position.needsUpdate = true; }
      HTREES.forEach(T0 => { const d = Math.hypot(T0.tg.position.x, T0.tg.position.z + 380); const hit = clamp((rr - d + 30) / 30); const k = hit * Math.exp(-Math.max(0, rr - d) / 90); T0.crown.rotation.x = 0.35 * k * (1 + 0.3 * Math.sin(tt * 14)); T0.crown.position.z = 0.4 * k; });
      leaves.forEach((l, i) => { const { a, b, c } = l.userData; const u = clamp((tt - BOOM - a * 0.4) / 2.2); l.visible = u > 0 && u < 1; l.position.set(-10 + a * 20 + 9 * u, hillY(0, 0) + 0.5 + 3 * b * Math.sin(u * 3) + 1.5 * u, -6 + 9 * u + c * 3); l.rotation.set(u * 12 * a, u * 9 * b, u * 6); });
      out.shake = 0.04 * bmf; out.env = 0.15 + 0.4 * sk; out.bloom = 0.6; out.bloomThreshold = 0.75; out.exposure = 1.0 - 0.15 * sk;
      // camera: from behind you and the couple, a slow push toward the city (14.3-18.7), then the boom: snap to Mittens' face (boom zoom), then a wide handheld with the ring hitting the trees
      if (tt < BOOM - 0.05) { const u = clamp((tt - sH) / (BOOM - sH)); const ue = 0.5 * u + 0.5 * easeInOut(u); const oa = 0.3 - 0.45 * u; pos = V3(-2.4 + Math.sin(oa) * 8.5, hillY(0, 6) + lerp(2.8, 3.8, u), 2.6 + Math.cos(oa) * 8.5); look = V3(lerp(-2.6, -0.5, ue), lerp(0.6, 16, ue), lerp(-2, -380, ue)); fov = lerp(50, 58, u); focus = u < 0.35 ? PR.head : CITYB[60]; handheld = 0.8; pf = null; }
      else if (tt < BOOM + 0.7 && tt > BOOM - 0.05) { const mp = mit.position; pos = V3(mp.x - 0.5, mp.y + 0.55, mp.z - 1.9); look = V3(mp.x, mp.y + 0.38, mp.z); fov = 32; focus = MC.headPivot; handheld = 0.2; out.zoom = 1; mm = 'shock'; }
      else { const u = clamp((tt - T.l5) / (sB - T.l5)); pos = V3(lerp(5.2, 2.8, u), hillY(4, -5) + lerp(1.6, 2.6, u), lerp(-6.0, -3.6, u)); look = V3(lerp(-1.6, -0.6, u), hillY(-1, 2) + lerp(1.1, 1.6, u), lerp(2.8, 2.2, u)); fov = 58; focus = PR.head; handheld = 1.3; pf = 1.2; }
    } else { // ---- E: low over the continent, every city at once, pull-out to the whole planet, the next time zone ----
      S = SE; cam = camE;
      const u = clamp((tt - sE) / (TOT - sE)); const e = easeInOut(u);
      CH.forEach((ch, ci) => ch.forEach(b => { const k = smooth(b.at, b.at + 0.25, tt); b.g.visible = k > 0.001; const sc = 1 + 0.6 * smooth(sE, TOT, tt);
        b.parts.forEach(p => { const pu = (tt * p.sp * (tt > 31 ? 1.8 : 1) + p.ph) % 1; p.s.material.rotation = p.ph + pu * 0.6; p.s.scale.setScalar((p.sz * (0.4 + 0.9 * easeOut(pu))) * b.big * k * sc); p.s.material.opacity = 0.95 * (1 - pu) * k; });
        b.core.scale.setScalar((1.4 + 0.6 * Math.sin(tt * 11 + b.lat * 9)) * b.big * k * sc); b.core.material.opacity = k * (0.7 + 0.3 * Math.sin(tt * 7 + b.lat * 5)); }));
      earthG.rotation.set(0.32, -0.55 + 0.11 * e + 0.035 * (tt - sE) + 0.42 * Math.pow(Math.max(0, tt - 32.2), 1.3) * SPIN, 0);
      // camera: starts low over the chain at the equator looking north along it, rises and pulls back to orbit; ends wide on the planet with both chains
      earthG.updateMatrixWorld(true); const p0 = CH[0][15].g.getWorldPosition(V3(0, 0, 0)), pN = CH[0][23].g.getWorldPosition(V3(0, 0, 0)); const nrm = p0.clone().normalize(), north = pN.clone().sub(p0).normalize();
      const mid = CH[0][17].g.getWorldPosition(V3(0, 0, 0)).normalize(), west = CH[1][17].g.getWorldPosition(V3(0, 0, 0)).normalize(); const vd = mid.clone().lerp(west, 0.45).normalize();
      const c0 = p0.clone().addScaledVector(nrm, 9).addScaledVector(north, -16), l0 = p0.clone().addScaledVector(north, 30);
      const c1 = vd.clone().multiplyScalar(RE * 4.3), l1 = V3(0, 0, 0);
      const ww = 0.2 * u + 0.25 * easeOut(u) + 0.55 * e; pos = c0.clone().lerp(c1, ww); look = l0.clone().lerp(l1, smooth(0, 0.6, ww)); fov = lerp(55, 38, ww); pos.applyAxisAngle(V3(0, 1, 0), 0.05 * (tt - sE) - 0.5 + 0.16 * Math.pow(Math.max(0, tt - 31.8), 1.25)); pos.y += 22 * Math.sin(Math.max(0, tt - 31.8) * 0.5); focus = CH[0][16].g; handheld = 0.15; pf = null;
      out.env = 0; out.bloom = 0.8; out.bloomThreshold = 0.55; out.bloomRadius = 0.6; out.vignette = 0.35; out.sat = 1.25;
    }
    if (S !== SE) { setCatFace(mit, mm, 0.55); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1); life(P, tt, 0.3); }
    // handheld drift (film-like) on every shot
    const hh = handheld * 0.03; pos = pos.clone().add(V3(hh * Math.sin(tt * 1.7) + hh * 0.5 * Math.sin(tt * 4.1), hh * Math.sin(tt * 2.3 + 1), hh * Math.sin(tt * 1.3 + 2)));
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    if (pf && S !== SE) { P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(pf)); faceL.intensity = 1.3; }
    else faceL.intensity = 0;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    out.scene = S; out.camera = cam; out.zoom = out.zoom || 0; out.focus = focus || undefined; out.loc = loc; out.space = S === SE; return out;
  }

  // ---------- HUD ----------
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  const STEPS = [[RW, '0', 'YOUR PORCH'], [LIT, '1', 'YOUR PORCH'], [LAUNCH, '2', 'NEXT DOOR'], [10.15, '40', 'YOUR STREET'], [CITY, '40', 'THE CITY'], [ZONE, '1,000,000+', 'YOUR TIME ZONE'], [ZONE2, '2,000,000+', '+1 HOUR'], [34.05, '3,000,000+', '+2 HOURS'], [34.75, '4,000,000+', '+3 HOURS'], [35.45, '5,000,000+', '+4 HOURS'], [36.15, '6,000,000+', '+5 HOURS']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF FIREWORKS WERE', size: 100 }, { text: '1,000 TIMES STRONGER?', size: 108, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.25, y: 0.07 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 1500, '#ffffff', 14); ctx.restore(); }
    if (s.zoom > 0.3 || (tt > T.ST && tt < STE)) return;
    const titleOn = t < 2.75; const y0 = titleOn ? 400 : 125;
    let num = '0', sub = 'YOUR PORCH', at = 0; for (const [a, n, l] of STEPS) if (tt >= a) { num = n; sub = l; at = a; }
    if (tt >= CITY && tt < ZONE) { const k = clamp((tt - CITY) / 3.6); const val = Math.round(Math.exp(lerp(Math.log(40), Math.log(5000), easeOut(k))) / (k < 1 ? 1 : 1)); num = k < 1 ? (Math.round(val / (val > 500 ? 50 : 5)) * (val > 500 ? 50 : 5)).toLocaleString('en-US') : (Math.round((5000 + (tt - CITY - 3.6) * 320) / 50) * 50).toLocaleString('en-US') + '+'; }
    if (tt >= ZONE && tt < ZONE2) { const k = clamp((tt - ZONE) / 1.6); num = k < 1 ? (Math.round(Math.exp(lerp(Math.log(8000), Math.log(1000000), easeOut(k))) / 1000) * 1000).toLocaleString('en-US') : (Math.round((1000000 + (tt - ZONE - 1.6) * 40000) / 10000) * 10000).toLocaleString('en-US') + '+'; }
    if (tt >= 10.15 && tt < CITY) { const k = clamp((tt - 10.15) / 2.6); num = String(Math.max(3, Math.round(lerp(3, 40, easeOut(k))))); }
    if (s.hold) { num = '6,000,000+'; sub = '+5 HOURS'; at = -9; }
    const bump = tt - at < 0.25 ? 1 : 0; const col = num.length > 6 ? '#ffd23f' : num === '0' ? '#ffffff' : '#ffd23f';
    ctx.save(); ctx.translate(540, y0 + 130); const fsz = num.length > 8 ? 120 : num.length > 5 ? 128 : 170; ctx.scale(1 + 0.07 * bump, 1 + 0.07 * bump); ctx.textAlign = 'center'; ctx.font = `900 50px ${FONT}`; strokeT(ctx, 'FIREWORKS LIT', 0, -fsz * 0.72, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, num, 0, 30, col, 18); ctx.restore();
    if (!titleOn) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 46px ${FONT}`; const w = ctx.measureText(sub).width + 52; ctx.fillStyle = 'rgba(20,30,70,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 200, w, 72, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(sub, 540, y0 + 237); ctx.restore(); }
  }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
