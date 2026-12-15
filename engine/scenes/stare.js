// preview of Mittens' signature STARE reaction (owner Dec 15)
import { makeCat, setCatFace, catLife } from './lib.js';
export function create({ THREE, W, H }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9cc9ea);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa0b0c0, 0.55));
  const d = new THREE.DirectionalLight(0xfff0d8, 1.3); d.position.set(1.5, 2.5, 3); scene.add(d);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0xe9dcc6 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const cat = makeCat(THREE, 0xf0a040); scene.add(cat);
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 50);
  const TOTAL = 4.0;
  return { scene, camera, info: { TOTAL },
    update(t) {
      const stare = t > 1.2;
      setCatFace(cat, stare ? 'stare' : 'happy', stare ? 0.6 : 0.3); catLife(cat, t, stare ? 0.15 : 1);
      // before: looks around; at 1.2 s snaps to camera and freezes
      cat.rotation.y = stare ? 0 : Math.sin(t * 2.2) * 0.5;
      const k = stare ? Math.min(1, (t - 1.2) / 2.5) : 0, e = k * k * (3 - 2 * k);
      const snap = stare ? Math.max(0, 1 - (t - 1.2) / 0.12) : 0;
      camera.position.set(0, 0.55 - e * 0.1, 2.4 - e * 1.05 - snap * 0.15); camera.lookAt(0, 0.45, 0.2);
      return { scene, camera, dof: 0, env: 0.15 };
    },
    hud(ctx, t, st) {}
  };
}
