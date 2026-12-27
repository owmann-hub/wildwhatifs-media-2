import { clamp, lerp, smooth, easeInOut, easeOut, rng, makePerson, makeCat, setCatFace, catLife, setFace, life, drawTitleTimed, drawBubble, makeSkyDome, makeEarth, stars, RoundedBoxGeometry } from './lib.js';
import { create as createStreet } from './street2.js';
// Dec 27 episode: "What if you could fly?"  TYPE RULE (daydream). Counter = YOUR HEIGHT above the ground.
// 3 m (beat the high-jump record 2.45 m) -> 10 m (your roof full of lost footballs) -> 2 km (cloud = fog, soaked) -> 3 km (chips bag puffs, 0.69 atm)
// -> 9 km (-43 C, eyebrows freeze) -> 11 km (a plane + a Ruppell's vulture) -> 30 km (black sky at noon, curved Earth).
// Places: your bus stop, street kit v2 (A) -> above your roof (B, same street) -> through the clouds over your town (C) -> the high deep-blue sky (D) -> the edge of space (E).
// Frame 0 = the E end state, then REWIND to the bus stop.
const FONT = '"Inter Display", Inter, sans-serif';
const T = { l0: 0.05, l1: 2.7, l2: 5.4, l3: 8.6, l4: 11.6, l5: 16.0, l6: 19.6, l7: 23.6, ST: 27.35, l8: 29.0 };
const TOT = 33.4; export { TOT, T };
const HOLD = 1.5, RW = 2.6, LIFT = 4.0, STE = 28.75;
const sC = 11.4, sD = 19.4, sE = 28.8, ZB = 15.25;
const HK = [[0, 0], [LIFT, 0], [5.2, 3], [8.5, 3.8], [9.4, 10], [11.38, 13.5], [11.42, 1500], [12.0, 1850], [13.6, 2150], [15.4, 2420], [16.6, 3000], [19.38, 3350], [19.42, 8400], [20.1, 9000], [23.5, 9650], [24.1, 11000], [28.78, 11600], [28.82, 27000], [29.6, 30000], [TOT, 30900]];
function height(t) { if (t <= 0) return 0; for (let i = 1; i < HK.length; i++) { const [t1, h1] = HK[i], [t0, h0] = HK[i - 1]; if (t <= t1) { const u = easeInOut((t - t0) / (t1 - t0)); return Math.exp(lerp(Math.log(h0 + 1), Math.log(h1 + 1), u)) - 1; } } return HK[HK.length - 1][1]; }
export { height };

export async function create({ THREE, W, H }) {
  const v = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mc = new Map(); const M = (c, r = 0.7, mt = 0) => { const k = c + '_' + r + '_' + mt; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt })); return mc.get(k); };
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const CY = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const signM = (txt, bg, fg = '#fff', w = 512, h = 128, fs = 80) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 4); }), side: THREE.DoubleSide });
  await document.fonts.ready;

  // ---------- cast ----------
  const P = makePerson(THREE, { shirt: 0xf05a3a, pants: 0x2c3448, hair: 0x5a3a20, skin: 0xf1c6a5, shoe: 0xf2f2f2, seed: 5, hairStyle: 'short', headScale: 1.22 });
  const shirtDry = new THREE.Color(0xf05a3a), shirtWet = new THREE.Color(0x9a2e1e), hairDry = new THREE.Color(0x5a3a20), hairIce = new THREE.Color(0xd8eef8);
  const KID = makePerson(THREE, { shirt: 0x34b36a, pants: 0x3a4a7a, hair: 0x1a1210, skin: 0xc98d62, seed: 33, hairStyle: 'short', headScale: 1.3 });
  const PAS = makePerson(THREE, { shirt: 0x6a7ad8, pants: 0x2a2a34, hair: 0xb08a50, skin: 0xf0c8a8, seed: 61, hairStyle: 'short', headScale: 1.5 });
  const phone = new THREE.Group(); mesh(RB(0.08, 0.15, 0.012, 0.01), M(0x15151a, 0.3), 0, 0, 0, phone); mesh(new THREE.PlaneGeometry(0.068, 0.13), new THREE.MeshBasicMaterial({ color: 0x7ad0ff }), 0, 0, -0.007, phone).rotation.y = Math.PI;
  const mit = makeCat(THREE, 0xf0a040); const MC = mit.userData.cat; P.group.add(mit); mit.position.set(-0.3, 1.36, -0.04); mit.scale.setScalar(0.72);
  // frost (9 km+): white rime on brows and hair, icicles on Mittens' whiskers
  const frostM = new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.35, emissive: 0x9fd8ff, emissiveIntensity: 0.25 });
  const frost = new THREE.Group(); P.headPivot.add(frost); for (const sx of [-1, 1]) { const f = mesh(RB(0.09, 0.03, 0.03, 0.012), frostM, sx * 0.066, 0.248, 0.15, frost); f.rotation.z = sx * 0.1; for (let k = 0; k < 3; k++) mesh(new THREE.ConeGeometry(0.006, 0.03, 5), frostM, sx * 0.066 + (k - 1) * 0.025, 0.226, 0.155, frost).rotation.x = Math.PI; }
  const icic = new THREE.Group(); MC.headPivot.add(icic); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) mesh(new THREE.ConeGeometry(0.008, 0.05, 5), frostM, sx * (0.1 + k * 0.025), -0.02 - k * 0.005, 0.2, icic).rotation.x = Math.PI;
  // chips bag (setup at the bus stop, puffs up at 3 km)
  const bag = new THREE.Group(); P.group.add(bag);
  const bagTex = canvasTex(256, 340, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd23f'); gr.addColorStop(1, '#ff8a1f'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.beginPath(); g.ellipse(w / 2, h * 0.42, 100, 62, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHIPS', w / 2, h * 0.43); g.fillStyle = '#7a3a10'; g.font = `800 30px ${FONT}`; g.fillText('SALTED', w / 2, h * 0.75); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18); });
  const bagM = new THREE.MeshStandardMaterial({ map: bagTex, roughness: 0.25, metalness: 0.35 });
  const bagBody = mesh(RB(0.2, 0.28, 0.06, 0.03), bagM, 0, 0, 0, bag); for (const sy of [-1, 1]) mesh(RB(0.21, 0.02, 0.03, 0.008), M(0xffc040, 0.3, 0.4), 0, sy * 0.145, 0, bag);
  P.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  function stand(Q) { for (const l of [Q.legL, Q.legR]) { l.rotation.set(0, 0, 0); l.scale.y = 1; } Q.armL.rotation.set(0.05, 0, -0.1); Q.armR.rotation.set(0.05, 0, 0.1); Q.headPivot.rotation.set(0, 0, 0); Q.group.rotation.set(0, 0, 0); Q.torso.rotation.set(0, 0, 0); Q.group.visible = true; Q.group.scale.setScalar(1); }
  const flyPose = (k, tt) => { // k 0 = standing, 1 = superhero flying pose
    P.armR.rotation.set(lerp(0.05, -2.85, k), 0, lerp(0.1, 0.25, k)); P.armL.rotation.set(lerp(0.05, -0.35, k), 0, lerp(-0.1, -0.35, k));
    P.legL.rotation.x = lerp(0, 0.18 + 0.05 * Math.sin(tt * 3), k); P.legR.rotation.x = lerp(0, 0.42 + 0.05 * Math.sin(tt * 3 + 1), k); P.group.rotation.x = 0.1 * k; };
  const bagAt = () => { P.armL.updateMatrixWorld(true); P.armL.userData.end.getWorldPosition(tv); P.group.worldToLocal(tv); bag.position.copy(tv).add(V3(0, -0.13, 0.03)); bag.rotation.set(P.armL.rotation.x, 0, P.armL.rotation.z); };

  // ================= A + B: YOUR STREET (street kit v2) =================
  const ST = await createStreet({ THREE, W, H }); const SA = ST.scene; const camA = ST.camera; camA.far = 2000;
  SA.remove(SA.children[SA.children.length - 1]); SA.remove(SA.children[SA.children.length - 1]);
  // bus stop on the sidewalk in front of your house (house at x 0)
  const stop = new THREE.Group(); stop.position.set(4.6, 0, 8.1); SA.add(stop);
  { const pm = M(0x2b2f36, 0.35, 0.6), gl = new THREE.MeshPhysicalMaterial({ color: 0xbfe0f0, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false });
    for (const x of [-1.4, 1.4]) mesh(CY(0.05, 0.05, 2.5, 10), pm, x, 1.25, -0.5, stop); mesh(RB(3.1, 0.1, 1.3, 0.04), M(0x3a6fd0, 0.4), 0, 2.55, -0.1, stop); mesh(BX(2.8, 1.9, 0.04), gl, 0, 1.3, -0.55, stop);
    mesh(RB(2.2, 0.08, 0.4, 0.03), M(0x9a6a40, 0.6), 0, 0.5, -0.3, stop); mesh(CY(0.04, 0.04, 2.8, 8), pm, 1.85, 1.4, 0.2, stop);
    mesh(new THREE.PlaneGeometry(1.0, 0.5), signM('BUS 12', '#1d4fa8', '#fff', 512, 256, 120), 1.85, 2.75, 0.24, stop);
    mesh(new THREE.PlaneGeometry(1.5, 0.42), signM('BUS 12: LATE 25 MIN', '#ffd23f', '#c8102e', 768, 200, 70), -0.55, 2.2, 0.56, stop); }
  // high-jump record bar (2.45 m)
  const barG = new THREE.Group(); barG.position.set(2.2, 0, 7.45); SA.add(barG);
  { const pm = M(0xf2f2f2, 0.4); for (const x of [-0.95, 0.95]) { mesh(CY(0.035, 0.035, 2.75, 10), pm, x, 1.375, 0, barG); mesh(CY(0.16, 0.18, 0.06, 14), M(0x333333, 0.5), x, 0.03, 0, barG); }
    const bar = mesh(CY(0.025, 0.025, 1.9, 10).rotateZ(Math.PI / 2), M(0xe23a3a, 0.4), 0, 2.45, 0, barG); for (let i = -4; i <= 4; i += 2) mesh(CY(0.027, 0.027, 0.2, 10).rotateZ(Math.PI / 2), M(0xffffff, 0.4), i * 0.2, 2.45, 0, barG);
    const lab = mesh(new THREE.PlaneGeometry(1.6, 0.4), signM('WORLD RECORD 2.45 m', '#c8102e', '#fff', 640, 160, 58), 0, 2.8, 0.02, barG); }
  // lost footballs + a frisbee on your roof (front slab of the house at x 0: from (z 4.05, y 6.1) up to the ridge (z 0, y 8.5))
  const balls = []; { const r = rng(9); const bt = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = 0; i < 9; i++) { const x = (i % 5) * 56 + 20 + (i > 4 ? 28 : 0), y = i > 4 ? 90 : 36; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); } g.fill(); } });
    const cols = [null, null, null, 0xe23a3a, 0x3a7bd5, 0xffd23f, null, 0x2fa86a, null, 0xff8fb0, null, 0xffffff, 0xff7a1a, null];
    for (let i = 0; i < 14; i++) { const z = 0.7 + r() * 3.0, x = -3.6 + r() * 7.2, y = 6.1 + 2.4 * (1 - z / 4.05) + 0.15 + 0.02; const c = cols[i];
      const b = mesh(SP(c ? 0.13 : 0.15, 18, 12), c ? M(c, 0.5) : new THREE.MeshStandardMaterial({ map: bt, roughness: 0.5 }), x, y, z, SA); b.rotation.set(r() * 6, r() * 6, 0); balls.push(b); }
    const fr = mesh(CY(0.17, 0.15, 0.04, 20), M(0x9b4ae0, 0.4), 2.2, 6.06, 4.15, SA); fr.rotation.z = 0.5; balls.push(fr);
    const leaves = M(0x9a7a3a, 0.9); for (let i = 0; i < 18; i++) mesh(SP(0.07, 6, 4), leaves, -4 + r() * 8, 6.03, 4.12, SA).scale.set(1.4, 0.4, 1); }

  // ================= C: THE CLOUDS OVER YOUR TOWN (metres; ground at y 0) =================
  const SCn = new THREE.Scene(); const skyC = makeSkyDome(THREE, 0x3f7fd8, 0xffd9b0, [-0.7, 0.18, -0.7]); skyC.scale.setScalar(30000); SCn.add(skyC);
  const fogC = new THREE.Fog(0xf6e2cc, 1500, 26000); SCn.fog = fogC;
  SCn.add(new THREE.HemisphereLight(0xa8c8ff, 0x8a7a68, 1.0)); const sunC = new THREE.DirectionalLight(0xffcf90, 2.8); sunC.position.set(-3000, 1200, -3000); SCn.add(sunC);
  const fieldT = canvasTex(1024, 1024, (g, w, h) => { const r = rng(4); const cols = ['#7fb257', '#93c066', '#a8c46a', '#6aa04a', '#c8b86a', '#8ab85c']; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = cols[Math.floor(r() * 6)]; g.fillRect(i * 64, j * 64, 64, 64); } g.fillStyle = '#d8cdb8'; for (let i = 0; i <= 16; i += 2) { g.fillRect(i * 64 - 3, 0, 6, h); g.fillRect(0, i * 64 - 3, w, 6); } });
  fieldT.wrapS = fieldT.wrapT = THREE.RepeatWrapping; fieldT.repeat.set(14, 14);
  { const gp = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000), new THREE.MeshStandardMaterial({ map: fieldT, roughness: 0.95 })); gp.rotation.x = -Math.PI / 2; SCn.add(gp);
    const townT = canvasTex(1024, 1024, (g, w, h) => { const r = rng(12); g.fillStyle = '#cbbfa8'; g.fillRect(0, 0, w, h); const C = ['#ff9d7e', '#ffd47a', '#8fd0c4', '#f6efe0', '#f7a8b8', '#9cc4ee', '#b5503a', '#7a4a5a']; for (let i = 0; i < 7000; i++) { const x = r() * w, y = r() * h; if (Math.hypot(x - w / 2, y - h / 2) > w * 0.48) continue; g.fillStyle = C[i % 8]; g.fillRect(x, y, 4 + r() * 5, 4 + r() * 5); } g.fillStyle = '#8a8a90'; for (let k = 0; k < 14; k++) { g.fillRect(0, k * 74, w, 3); g.fillRect(k * 74, 0, 3, h); } g.fillStyle = '#4f8f3a'; for (let i = 0; i < 900; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3, 0, 7); g.fill(); } });
    const tn = new THREE.Mesh(new THREE.CircleGeometry(2600, 64), new THREE.MeshStandardMaterial({ map: townT, roughness: 0.95 })); tn.rotation.x = -Math.PI / 2; tn.position.y = 1; SCn.add(tn); }
  const puffT = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffeedd, emissiveIntensity: 0.28, flatShading: false });
  const NCl = 900, cloudI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), cloudM, NCl); cloudI.frustumCulled = false; SCn.add(cloudI);
  { const r = rng(21), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(); let i = 0;
    for (let c = 0; c < 150; c++) { const a = r() * 6.283, d = 60 + Math.sqrt(r()) * 9000; const cx = Math.cos(a) * d, cz = Math.sin(a) * d - 1500, base = 1900 + r() * 60, sz = 160 + r() * 260;
      for (let k = 0; k < 6 && i < NCl; k++, i++) { p.set(cx + (r() - 0.5) * sz * 2.2, base + r() * sz * 0.7, cz + (r() - 0.5) * sz * 1.6); s.set(sz * (0.55 + r() * 0.5), sz * (0.4 + r() * 0.35), sz * (0.55 + r() * 0.5)); m4.compose(p, q, s); cloudI.setMatrixAt(i, m4); } }
    for (; i < NCl; i++) { m4.makeScale(0, 0, 0); cloudI.setMatrixAt(i, m4); } }
  // the hero's own cloud: a thick puff right on the flight path
  const myCloud = new THREE.Group(); SCn.add(myCloud); for (let k = 0; k < 9; k++) { const r = rng(40 + k); const o = mesh(new THREE.IcosahedronGeometry(1, 3), cloudM, (r() - 0.5) * 260, 1950 + r() * 160, (r() - 0.5) * 200, myCloud); o.scale.set(140 + r() * 80, 90 + r() * 60, 140 + r() * 80); o.castShadow = false; }
  const drips = []; { const dm = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }); for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(SP(0.022, 8, 6), dm); d.scale.set(1, 1.6, 1); drips.push(d); } }
  const camC = new THREE.PerspectiveCamera(55, W / H, 0.05, 60000);

  // ================= D: THE HIGH SKY (9-11 km; local metres around you, cloud sea 7 km below) =================
  const SD = new THREE.Scene(); const skyD = makeSkyDome(THREE, 0x0a2a7a, 0x6fa8e0, [0.6, 0.45, 0.7]); skyD.scale.setScalar(40000); SD.add(skyD);
  SD.add(new THREE.HemisphereLight(0xbcd8ff, 0xffffff, 1.0)); const sunD = new THREE.DirectionalLight(0xfff2e0, 3.0); sunD.position.set(30, 25, 20); SD.add(sunD);
  const deckT = canvasTex(1024, 1024, (g, w, h) => { const r = rng(17); g.fillStyle = '#e8eef6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(255,255,255,${0.5 + r() * 0.5})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(110,140,175,${0.08 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 8 + r() * 14, r() * 3, 0, 7); g.fill(); } });
  deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping; deckT.repeat.set(40, 40);
  { const dk = new THREE.Mesh(new THREE.PlaneGeometry(200000, 200000), new THREE.MeshStandardMaterial({ map: deckT, roughness: 1, emissive: 0x6688aa, emissiveIntensity: 0.0, color: 0xc8d4e4 })); dk.rotation.x = -Math.PI / 2; dk.position.y = -7000; SD.add(dk); }
  SD.fog = new THREE.Fog(0x9cc8ee, 9000, 60000);
  // the airliner (our own simple model, ~38 m)
  const plane = new THREE.Group(); SD.add(plane);
  { const wht = new THREE.MeshPhysicalMaterial({ color: 0xf4f6fa, roughness: 0.3, metalness: 0.2, clearcoat: 0.8 }), blu = M(0x1d4fa8, 0.4, 0.3), gry = M(0xb8bcc4, 0.4, 0.6);
    const fus = mesh(new THREE.CapsuleGeometry(2.0, 32, 8, 24).rotateZ(Math.PI / 2), wht, 0, 0, 0, plane); fus.castShadow = false;
    mesh(BX(36, 0.6, 0.06).translate(0, -0.6, 0), blu, 0, 0, 2.0, plane);
    const wingS = new THREE.Shape(); wingS.moveTo(0, 0); wingS.lineTo(4.8, 0); wingS.lineTo(1.5, 17); wingS.lineTo(-0.3, 17); wingS.closePath();
    for (const s of [-1, 1]) { const wg = mesh(new THREE.ExtrudeGeometry(wingS, { depth: 0.4, bevelEnabled: false }), wht, -3, -1.2, 0, plane); wg.rotation.x = s * Math.PI / 2 - (s > 0 ? Math.PI : 0); wg.rotation.x = -s * Math.PI / 2; wg.position.z = s > 0 ? 1.8 : -1.8; wg.rotation.z = 0; wg.scale.z = 1;
      const en = mesh(CY(1.0, 0.9, 4, 18).rotateZ(Math.PI / 2), gry, -1.5, -2.2, s * 7.5, plane); }
    const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.lineTo(5, 0); tail.lineTo(6.5, 7); tail.lineTo(4.5, 7); tail.closePath(); const tl = mesh(new THREE.ExtrudeGeometry(tail, { depth: 0.3, bevelEnabled: false }), blu, 12, 1.2, -0.15, plane);
    const wins = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 14).scale(0.8, 1.15, 1), new THREE.MeshBasicMaterial({ color: 0x1a2a40 }), 50); const m4 = new THREE.Matrix4(); for (let i = 0; i < 50; i++) { m4.makeTranslation(-14 + i * 0.58, 0.45, 2.02); wins.setMatrixAt(i, m4); } plane.add(wins);
    for (let i = 0; i < 5; i++) mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshBasicMaterial({ color: 0x0f1a2a }), 15.6 + i * 0.0, 0.9, 1.0, plane).visible = false; }
  // the passenger at his window (window ring around his face)
  const winRing = mesh(new THREE.TorusGeometry(0.5, 0.07, 10, 28), M(0xd8dce4, 0.3, 0.4), 0, 0, 0, plane); winRing.scale.set(0.85, 1.15, 1); winRing.position.set(-2.0, 0.55, 2.03);
  plane.add(PAS.group); PAS.legL.visible = PAS.legR.visible = false; PAS.group.position.set(-2.0, 0.55 - 1.71, 1.72); PAS.group.rotation.y = 0;
  const peanuts = []; for (let i = 0; i < 7; i++) { const p = mesh(SP(0.035, 8, 6), M(0xc8924a, 0.6), 0, 0, 0, plane); p.scale.set(1, 1.5, 1); peanuts.push(p); }
  // the vulture (our own model: Ruppell's-style brown wings, white ruff, bald grey head)
  const vul = new THREE.Group(); SD.add(vul); const VW = [];
  { const br = M(0x5a4030, 0.85), lt = M(0xd8c8a8, 0.85), gr = M(0x8a8a90, 0.6);
    mesh(new THREE.CapsuleGeometry(0.28, 0.6, 6, 14).rotateX(Math.PI / 2), br, 0, 0, 0, vul).scale.set(1, 0.85, 1); mesh(new THREE.TorusGeometry(0.17, 0.08, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.95 }), 0, 0.08, 0.42, vul);
    const hd = new THREE.Group(); hd.position.set(0, 0.2, 0.62); vul.add(hd); mesh(SP(0.13, 16, 12), gr, 0, 0, 0, hd); mesh(new THREE.ConeGeometry(0.05, 0.16, 10).rotateX(Math.PI / 2), M(0xe8d070, 0.5), 0, -0.03, 0.16, hd);
    for (const sx of [-1, 1]) { const e = mesh(SP(0.034, 10, 8), M(0xffffff, 0.3), sx * 0.075, 0.04, 0.09, hd); mesh(SP(0.018, 8, 6), M(0x111111, 0.3), 0, 0, 0.022, e); }
    vul.userData.head = hd;
    for (const sx of [-1, 1]) { const wp = new THREE.Group(); wp.position.set(sx * 0.22, 0.08, 0.05); vul.add(wp); const w1 = mesh(RB(1.3, 0.06, 0.6, 0.03), br, sx * 0.65, 0, 0, wp); const w2 = mesh(RB(0.9, 0.05, 0.45, 0.02), lt, sx * 0.55, -0.035, -0.12, wp);
      for (let k = 0; k < 5; k++) mesh(RB(0.3, 0.03, 0.09, 0.015), M(0x3a2818, 0.85), sx * (1.35 + 0.05 * k), 0, 0.2 - k * 0.11, wp).rotation.y = sx * (0.1 + k * 0.08); VW.push(wp); }
    mesh(RB(0.4, 0.05, 0.35, 0.02), br, 0, 0, -0.5, vul); }
  const camD = new THREE.PerspectiveCamera(52, W / H, 0.05, 200000);

  // ================= E: THE EDGE OF SPACE (30 km) =================
  // Earth drawn smaller than real (R = 600 units for 30 units of height) so the curve reads at a glance (pause test).
  const SE = new THREE.Scene(); SE.background = new THREE.Color(0x02040c); const RE = 600, HE = 30;
  const stE = stars(THREE, 1800, 20000, 5); stE.material.size = 1.6; stE.material.transparent = true; stE.material.opacity = 0.7; SE.add(stE);
  SE.add(new THREE.HemisphereLight(0x9ab8ff, 0x203050, 0.45)); const sunE = new THREE.DirectionalLight(0xfff2e0, 3.0); sunE.position.set(-300, 220, 400); SE.add(sunE);
  const earthG = makeEarth(THREE, RE, 9); earthG.position.set(0, -RE - HE, 0); SE.add(earthG); earthG.rotation.set(0.2, 2.2, 0.1);
  const cloudsE = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.003, 128, 64), new THREE.MeshStandardMaterial({ map: canvasTex(4096, 2048, (g, w, h) => { const r = rng(8); g.clearRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, h * (0.1 + r() * 0.8), 1.5 + r() * 7, 0.8 + r() * 2.5, 0, 0, 7); g.fill(); } }), transparent: true, depthWrite: false, roughness: 1 }));
  earthG.add(cloudsE);
  // thin blue air band on the horizon
  const haloT = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,90,220,0)'); gr.addColorStop(0.55, 'rgba(90,160,255,0.55)'); gr.addColorStop(0.8, 'rgba(190,225,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(RE * 1.02, RE * 1.02, 1, 160, 1, true), new THREE.MeshBasicMaterial({ color: 0x6fb0ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  const camE = new THREE.PerspectiveCamera(50, W / H, 0.05, 50000);
  const faceL = new THREE.PointLight(0xffe2c4, 1.6, 7, 1.3); const rimL = new THREE.PointLight(0x9fd8ff, 1.2, 8, 1.3);

  const BUB = []; let VT = 0;
  function update(tv0) { VT = tv0; let tt, rw = 0, hold = false; if (tv0 < HOLD) { tt = TOT - 0.05 - tv0 * 0.2; hold = true; } else if (tv0 < RW) { const u = (tv0 - HOLD) / (RW - HOLD); rw = Math.max(u, 0.001); tt = lerp(TOT - 0.35, RW, Math.pow(u, 0.6)); } else tt = tv0;
    const out = updateS(tt); out.tt0 = tv0; out.rw = rw; out.hold = hold; if (rw > 0) { out.sat = 0.85; out.contrast = 1.12; out.shake = 0.03; } return out; }

  function placeHero(S, pos, ry) { S.add(P.group); P.group.position.copy(pos); P.group.rotation.y = ry; }
  function updateS(tt) {
    const out = { tt, env: 0.45, exposure: 1.0, sat: 1.15, contrast: 1.05, voff: 1, bloom: 0.35, bloomThreshold: 0.9, bloomRadius: 0.45, vignette: 0.22, dof: 0 };
    BUB.length = 0; const B2 = (o, txt, a, b, size = 48, dy = 0.5) => { if (tt >= a && tt <= b) BUB.push([o, txt, a, b, size, dy]); };
    const loc = tt < sC ? (tt < T.l3 + 0.2 ? 'A' : 'B') : tt < sD ? 'C' : tt < sE ? 'D' : 'E';
    const h = height(tt);
    stand(P); stand(KID); stand(PAS);
    // wet after the cloud, frozen from 9 km
    const wet = tt > 13.4 ? smooth(13.4, 14.0, tt) : 0, ice = tt > sD ? smooth(sD + 0.6, T.l6 + 2.0, tt) : 0;
    P.mats.shirt.color.copy(shirtDry).lerp(shirtWet, wet * 0.75); P.mats.hair.color.copy(hairDry).lerp(hairIce, ice * 0.0); frost.visible = ice > 0.05; frost.scale.setScalar(Math.max(0.01, ice)); icic.visible = ice > 0.05; icic.scale.setScalar(Math.max(0.01, ice));
    // chips bag puffs up from 3 km (0.69 atm -> 1.45x volume)
    const puff = smooth(T.l5 + 0.9, T.l5 + 2.4, tt) * 1 + (tt > T.l5 ? 0.04 * Math.sin(tt * 5) * smooth(T.l5 + 0.9, T.l5 + 2.4, tt) : 0); bagBody.scale.set(1 + 0.18 * puff, 1 + 0.1 * puff, 1 + 2.6 * puff);
    drips.forEach(d => d.visible = false);
    MC.headPivot.rotation.set(0, 0, 0); mit.visible = true;
    let mm = 'neutral', pos, look, fov = 55, focus = P.head, S = SA, cam = camA;
    const fk = smooth(LIFT, LIFT + 0.9, tt);
    if (loc === 'A' || loc === 'B') { // ---- your bus stop, then above your roof ----
      S = SA; cam = camA; out.env = 0.35; out.bloom = 0.35; out.vignette = 0.28; out.dof = 0.0;
      const hp = V3(2.6 + 0.2 * smooth(T.l3, 10.5, tt), h, 8.2 - 2.2 * smooth(T.l3 - 0.2, 10.6, tt)); placeHero(SA, hp, -0.15 + 0.3 * smooth(T.l3, 10.5, tt));
      flyPose(fk, tt); if (fk < 0.05) { P.armR.rotation.set(-0.15, 0, 0.12); } // waiting, checking the time
      const hov = fk * 0.05 * Math.sin(tt * 2.4); P.group.position.y += hov;
      setFace(P, tt < LIFT - 0.4 ? { brows: 'squint', eyes: 0.85, mouth: 'flat', look: [0.6, 0] } : tt < T.l2 ? { brows: 'up', eyes: 1.45, mouth: 'o', look: [0, -0.4] } : tt < T.l3 ? { brows: 'up', eyes: 1.2, mouth: 'smile', look: [0.5, 0] } : { brows: 'up', eyes: 1.35, mouth: 'open', open: 1.2, look: [0, -0.8] });
      if (tt > T.l3) P.headPivot.rotation.x = 0.35;
      mm = tt < LIFT ? 'sleepy' : tt < T.l2 + 0.4 ? 'shock' : tt < T.l3 ? 'scared' : 'unimpressed'; if (tt > T.l3) MC.headPivot.rotation.x = 0.3;
      // the kid at the bus stop, filming you
      SA.add(KID.group); KID.group.position.set(4.5, 0, 8.45); KID.group.scale.setScalar(0.78); KID.group.rotation.y = lerp(-0.2, -1.1, smooth(LIFT - 0.2, LIFT + 0.5, tt));
      const filming = smooth(LIFT + 0.3, LIFT + 0.8, tt); KID.armR.rotation.set(lerp(0.05, -2.0, filming), 0, 0.3 * filming); KID.headPivot.rotation.x = -0.45 * smooth(LIFT, LIFT + 1.2, tt) - 0.25 * smooth(T.l3, T.l3 + 1, tt);
      SA.add(phone); KID.armR.updateMatrixWorld(true); KID.armR.userData.end.getWorldPosition(tv); phone.position.copy(tv); phone.rotation.set(0.4, KID.group.rotation.y, 0); phone.visible = filming > 0.2;
      setFace(KID, tt < LIFT ? { brows: 'neutral', eyes: 0.9, mouth: 'flat', look: [0, -0.5] } : tt < T.l3 + 0.8 ? { brows: 'up', eyes: 1.5, mouth: 'open', open: 1.5, look: [0, 0.8] } : { brows: 'worried', eyes: 1.3, mouth: 'open', open: 1.1, look: [0, 0.9] }); life(KID, tt, 0.4);
      B2(KID.head, '+1000 AURA', T.l2 + 0.7, T.l3 - 0.1, 50, 0.55); B2(KID.head, 'MY BALL!', T.l3 + 1.3, sC, 52, 0.55);
      if (tt < T.l3 + 0.2) { const u = clamp((tt - RW) / (T.l3 - RW)); pos = V3(lerp(1.0, -0.4, u), lerp(1.9, 3.2, smooth(LIFT, T.l2 + 1, tt)) + 0.4 * u, lerp(14.6, 13.4, u)); look = V3(lerp(3.3, 3.2, u), Math.max(1.3, h + 1.15 - 1.0 * smooth(LIFT, T.l2 + 1, tt)), lerp(8.6, 8.2, u)); fov = lerp(54, 64, smooth(LIFT, T.l2 + 1, tt)); focus = P.head; }
      else { const u = clamp((tt - T.l3) / (sC - T.l3)); pos = V3(lerp(1.0, 0.0, u), h + lerp(2.2, 4.0, u), lerp(11.6, 10.8, u)); look = V3(lerp(2.2, 1.5, u), lerp(h + 0.2, 9.2, smooth(T.l3 + 0.3, T.l3 + 1.6, tt)), lerp(6.0, 4.0, u)); fov = 60; focus = P.head; }
      SA.add(faceL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.3; }
    else if (loc === 'C') { // ---- through the clouds: 2 km, soaked; 3 km, the chips bag puffs up ----
      S = SCn; cam = camC; out.env = 0.4; out.bloom = 0.4; out.bloomThreshold = 0.85;
      const hp = V3(0, h, 0); placeHero(SCn, hp, 0.25); flyPose(1, tt); P.group.rotation.x = 0.12;
      // inside the cloud: white fog closes in
      const inC = smooth(12.25, 12.65, tt) * (1 - smooth(13.35, 13.75, tt)); fogC.color.setRGB(lerp(0.965, 0.97, inC), lerp(0.886, 0.97, inC), lerp(0.8, 0.98, inC)); fogC.near = lerp(1500, 0.5, inC); fogC.far = lerp(26000, 9, inC);
      out.exposure = 1 + 0.15 * inC;
      setFace(P, tt < 12.3 ? { brows: 'up', eyes: 1.3, mouth: 'smile', look: [0, 0.6] } : tt < 13.6 ? { brows: 'squint', eyes: 0.6, mouth: 'grit' } : tt < T.l5 + 0.8 ? { brows: 'worried', eyes: 1.0, mouth: 'flat', look: [-0.6, 0] } : { brows: 'up', eyes: 1.5, mouth: 'o', look: [-0.8, -0.5] });
      if (tt > T.l5 + 0.8) P.headPivot.rotation.set(0.25, -0.35, 0);
      mm = tt < 12.3 ? 'scared' : tt < 13.6 ? 'annoyed' : tt < T.l5 + 0.4 ? 'annoyed' : tt < T.l5 + 2.0 ? 'shock' : 'unimpressed';
      if (wet > 0 && tt < sD) { P.group.updateMatrixWorld(true); drips.forEach((d, i) => { SCn.add(d); d.visible = true; const ph = (tt * 1.4 + i * 0.137) % 1; const src = [[-0.2, 0.75, 0.1], [0.15, 0.9, 0.12], [-0.3, 1.3, 0.05], [0.25, 0.4, 0.05], [-0.1, 1.9, 0.0], [0.05, 0.05, 0.1]][i % 6]; tv.set(src[0] + (i % 3) * 0.03, src[1], src[2]); P.group.localToWorld(tv); d.position.copy(tv); d.position.y -= ph * ph * 2.5; d.position.x -= ph * 0.4; }); }
      if (tt < T.l5) { const u = clamp((tt - sC) / (T.l5 - sC)); pos = V3(lerp(1.6, 1.25, u), h + lerp(0.6, 0.35, u), lerp(3.4, 3.0, u)); look = V3(0, h + 1.0, 0); fov = lerp(58, 52, u); }
      else { const u = clamp((tt - T.l5) / (sD - T.l5)); pos = V3(lerp(1.4, -1.3, u), h + lerp(0.9, 1.4, u), lerp(2.9, 2.6, u)); look = V3(lerp(-0.1, -0.2, u), h + lerp(1.05, 0.9, u), 0); fov = 50; focus = tt > T.l5 + 0.8 && tt < T.l5 + 3 ? bag : P.head; }
      // boom zoom on soaked, annoyed Mittens
      const zz = smooth(ZB, ZB + 0.12, tt) * (1 - smooth(ZB + 0.62, ZB + 0.74, tt)); out.zoom = zz; if (zz > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); pos.lerp(tv.clone().add(V3(0.35, 0.05, 0.75)), zz); look.lerp(tv, zz); fov = lerp(fov, 34, zz); focus = mit; mm = 'annoyed'; }
      SCn.add(faceL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.2; }
    else if (loc === 'D') { // ---- 9 km: minus 43; 11 km: a plane and a vulture ----
      S = SD; cam = camD; out.env = 0.35; out.bloom = 0.12; out.bloomThreshold = 0.97; out.exposure = 0.92; out.contrast = 1.1;
      const hp = V3(0, 0, 0); placeHero(SD, hp, 0.2); flyPose(1, tt); P.group.rotation.x = 0.12;
      const shiver = tt < T.l7 ? 0.02 * Math.sin(tt * 40) : 0; P.group.position.x += shiver;
      setFace(P, tt < T.l7 ? { brows: 'worried', eyes: 0.9, mouth: 'grit', look: [0, 0] } : { brows: 'up', eyes: 1.5, mouth: 'o', look: [0.8, 0] }); if (tt > T.l7 + 0.3) P.headPivot.rotation.y = 0.5;
      // plane flies past, the passenger stares and drops his peanuts
      const pu = clamp((tt - (T.l7 - 0.4)) / 5.5); plane.position.set(lerp(-5, 6, pu), 0.4, -4.4); plane.rotation.set(0, 0, 0.02); plane.visible = tt > T.l7 - 0.4;
      setFace(PAS, { brows: 'up', eyes: 1.55, mouth: 'open', open: 1.4, look: [0.3, -0.2] }); life(PAS, tt, 0.3);
      peanuts.forEach((p, i) => { const k = clamp((tt - T.l7 - 1.0 - i * 0.05) / 1.2); p.position.set(-2.0 + (i - 3) * 0.05, 0.25 - k * 0.6, 2.06 + 0.02 * i); p.visible = k > 0 && k < 1; });
      B2(PAS.head, 'SIR?!', T.l7 + 1.1, T.ST - 0.1, 52, 0.45);
      // the vulture glides in next to you and stares
      const vu = smooth(T.l7 + 0.3, T.l7 + 1.8, tt); vul.scale.setScalar(0.68); vul.position.set(lerp(-6.0, -1.05, vu), 2.55 + 0.08 * Math.sin(tt * 2.2), lerp(-1.6, -0.6, vu)); vul.rotation.set(-0.25, 1.75, 0.2 + 0.08 * Math.sin(tt * 1.5)); vul.visible = tt > T.l7 + 0.3;
      VW.forEach((w, i) => { const sx = i ? 1 : -1; w.rotation.z = sx * (0.12 + 0.3 * Math.sin(tt * 3.2)); }); vul.userData.head.rotation.y = 1.0 * smooth(T.l7 + 1.5, T.l7 + 2.2, tt);
      mm = tt < T.l7 ? 'annoyed' : tt < T.l7 + 1.6 ? 'shock' : tt < T.ST ? 'unimpressed' : 'stare'; if (tt > T.l7 + 1.6) MC.headPivot.rotation.y = 0.7;
      if (tt < T.l7) { const u = clamp((tt - sD) / (T.l7 - sD)); pos = V3(lerp(1.5, 1.0, u), lerp(1.85, 1.7, u), lerp(2.7, 3.0, u)); look = V3(-0.1, 1.45, 0); fov = 50; focus = P.head; }
      else { const u = clamp((tt - T.l7) / (sE - T.l7)); pos = V3(lerp(1.2, 0.9, u), lerp(1.9, 2.0, u), lerp(3.6, 3.9, u)); look = V3(lerp(-0.7, -0.6, u), lerp(1.3, 1.35, u), lerp(-1.6, -1.4, u)); fov = 60; focus = tt > T.l7 + 1.8 ? vul : P.head; }
      SD.add(faceL, rimL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.4; rimL.position.copy(tv).add(V3(-1, 1, -1.2)); }
    else { // ---- E: 30 km, black sky at noon ----
      S = SE; cam = camE; out.env = 0.3; out.bloom = 0.4; out.bloomThreshold = 0.93; out.exposure = 1.0;
      const hp = V3(0, 0, 0); placeHero(SE, hp, 0.35); flyPose(1, tt); P.group.rotation.x = 0.1; P.group.position.y += 0.05 * Math.sin(tt * 1.6);
      setFace(P, { brows: 'up', eyes: 1.45, mouth: 'smile', look: [-0.6, -0.5] }); P.headPivot.rotation.set(0.25, -0.2, 0);
      mm = tt < T.l8 + 0.6 ? 'shock' : 'smug';
      earthG.rotation.y = 2.2 + tt * 0.004;
      const u = clamp((tt - sE) / (TOT - sE)); const e = easeOut(u);
      pos = V3(lerp(0.9, 1.5, e), lerp(1.75, 1.95, e), lerp(1.9, 3.7, e)); look = V3(lerp(-0.1, -0.3, e), lerp(1.45, 1.0, e), 0); fov = lerp(48, 56, e); focus = P.head;
      SE.add(faceL, rimL); P.head.getWorldPosition(tv); faceL.position.copy(tv).add(v.copy(pos).sub(tv).normalize().multiplyScalar(1.2)); faceL.intensity = 1.35; rimL.position.copy(tv).add(V3(-1.2, 0.8, -1.5)); }
    bagAt();
    setCatFace(mit, mm, 0.55); if (mm === 'stare') { const cs = mit.userData.catState; if (cs) { cs.lid = 0.6; cs.pupil = 1.02; cs.lidTilt = 0; } } catLife(mit, tt, mm === 'stare' ? 0.1 : 1);
    // wet Mittens: flattened, darker fur
    MC.body.scale.x = MC.body.scale.z = 1 - 0.12 * wet * (tt < sD ? 1 : 0.6);
    life(P, tt, 0.35);
    cam.position.copy(pos); cam.fov = fov; cam.lookAt(look);
    // Mittens' stare (D): lens push-in on his face, silence
    const zs = loc === 'D' && tt > T.ST - 0.05 && tt < STE + 0.1 ? smooth(T.ST - 0.05, T.ST + 0.25, tt) * (1 - smooth(STE - 0.12, STE + 0.05, tt)) : 0;
    if (zs > 0) { mit.updateMatrixWorld(true); MC.head.getWorldPosition(tv); const lk = cam.position.clone().add(look.clone().sub(pos).normalize().multiplyScalar(cam.position.distanceTo(tv))); cam.lookAt(lk.lerp(tv, zs)); cam.fov = lerp(fov, lerp(20, 16, smooth(T.ST, STE, tt)), zs); out.bloom = lerp(out.bloom, 0.15, zs); out.exposure = lerp(out.exposure, 0.9, zs); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (S === SCn) skyC.position.copy(cam.position); if (S === SD) skyD.position.copy(cam.position);
    out.scene = S; out.camera = cam; out.zoom = Math.max(out.zoom || 0, zs); out.focus = zs > 0.5 ? mit : focus; out.loc = loc; out.h = h; return out;
  }

  // ---------- HUD ----------
  function proj(p3, camO) { tv2.copy(p3).project(camO); if (tv2.z > 1 || Math.abs(tv2.x) > 1.2) return null; return [(tv2.x * 0.5 + 0.5) * 1080, (1 - (tv2.y * 0.5 + 0.5)) * 1920]; }
  function strokeT(ctx, s, x, y, fill, lw) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function fmt(h) { if (h < 999.5) return [String(Math.round(h)), 'm']; return [(h / 1000).toFixed(1), 'km']; }
  function bubbles(ctx, s) { for (const [o, txt, a0, b, size, dy] of BUB) { o.updateWorldMatrix(true, false); o.getWorldPosition(tv); const p = proj(tv.clone().add(v.set(0, dy, 0)), s.camera); if (!p) continue; drawBubble(ctx, p[0], clamp(p[1], 560, 1300), txt, s.tt - a0, { dur: b - a0, size }); } }
  const NOTES = [[T.l2, T.l3, 'HIGH JUMP RECORD: 2.45 m'], [T.l3, sC, 'HIGHER THAN YOUR ROOF'], [T.l4, T.l5, 'CLOUD LEVEL'], [T.l5, sD, 'AIR: 69% OF NORMAL'], [T.l6, T.l7, 'OUTSIDE: \u221243 \u00b0C'], [T.l7, T.l7 + 1.9, 'PLANES CRUISE HERE'], [T.l7 + 1.9, sE, 'HIGHEST BIRD EVER SEEN: 11.3 km'], [T.l8, 99, '99% OF THE AIR IS BELOW YOU']];
  function hud(ctx, t, s) { const tt = s.tt;
    drawTitleTimed(ctx, 1080, 1920, [{ text: 'WHAT IF YOU', size: 112 }, { text: 'COULD FLY?', size: 132, accent: true }], t, '#ffd23f', { start: -0.5, wps: 1000, outAt: 2.55, y: 0.07 });
    if (s.rw > 0) { ctx.save(); for (let y = 0; y < 1920; y += 10) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * Math.abs(Math.sin(y * 7.3 + t * 90))})`; ctx.fillRect(0, y, 1080, 3); } ctx.textAlign = 'center'; ctx.font = `900 92px ${FONT}`; strokeT(ctx, '\u25c0\u25c0 REWIND', 540, 1500, '#ffffff', 14); ctx.restore(); return; }
    if (s.zoom > 0.3) { if (!s.hold) bubbles(ctx, s); return; }
    const titleOn = t < 2.8; const y0 = titleOn ? 470 : 40;
    const [num, unit] = fmt(height(tt)); const bump = HK.some(([k], i) => i > 1 && tt > k - 0.6 && tt < k + 0.2 && HK[i][1] > HK[i - 1][1] * 1.5) ? 1 : 0;
    ctx.save(); ctx.translate(540, y0 + 130); const fsz = 160; ctx.scale(1 + 0.06 * bump, 1 + 0.06 * bump); ctx.textAlign = 'center'; ctx.font = `900 50px ${FONT}`; strokeT(ctx, 'YOU ARE FLYING AT', 0, -fsz * 0.7, '#ffffff', 11);
    ctx.font = `900 ${fsz}px ${FONT}`; const wn = ctx.measureText(num).width; ctx.font = `900 90px ${FONT}`; const wu = ctx.measureText(' ' + unit).width; const x0 = -(wn + wu) / 2;
    ctx.textAlign = 'left'; ctx.font = `900 ${fsz}px ${FONT}`; strokeT(ctx, num, x0, 30, '#ffd23f', 18); ctx.font = `900 90px ${FONT}`; strokeT(ctx, ' ' + unit, x0 + wn, 30, '#ffd23f', 12); ctx.restore();
    let lab = null; for (const [a, b, l] of NOTES) if (tt >= a + 0.3 && tt < b) lab = l;
    if (lab) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 46px ${FONT}`; const w = ctx.measureText(lab).width + 52; ctx.fillStyle = 'rgba(20,30,70,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y0 + 200, w, 72, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 540, y0 + 237); ctx.restore(); }
    if (s.hold) return; bubbles(ctx, s); }
  return { scene: SA, camera: camA, update, hud, info: { TOTAL: TOT } };
}
