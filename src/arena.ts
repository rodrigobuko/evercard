import * as THREE from 'three';
import type { Match } from './match.ts';

export function mountArena(host: HTMLElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    host.classList.add('arena-fallback');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x131416, 0.055);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 70);
  camera.position.set(0, 9, 12);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffe0aa, 0x48316b, 2.5));
  const key = new THREE.DirectionalLight(0xf4c98a, 3);
  key.position.set(1, 5, 3);
  scene.add(key);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 6.3, 0.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x383137, roughness: 0.8 }),
  );
  floor.position.y = -0.24;
  scene.add(floor);

  const geometry = new THREE.IcosahedronGeometry(0.95);
  const ring = new THREE.TorusGeometry(1.48, 0.025, 8, 64);
  const pieces = [-2.75, 2.75].map((x, i) => {
    const z = i ? 1.1 : -1.1;
    const halo = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: i ? 0xd7ab61 : 0xad8cfb }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(x, 0, z);
    scene.add(halo);
    const gem = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.38, flatShading: true }));
    gem.position.set(x, 1.2, z);
    scene.add(gem);
    return gem;
  });

  const observer = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    camera.zoom = Math.min(1, camera.aspect / 1.65);
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight);
  });
  observer.observe(host);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setAnimationLoop(time => {
    if (!reducedMotion) pieces.forEach((gem, index) => {
      gem.rotation.y = time * 0.00065;
      gem.rotation.x = 0.24;
      gem.position.y = 1.2 + 0.16 * Math.sin(time * 0.002 + index);
    });
    renderer.render(scene, camera);
  });

  return {
    update(match: Match) {
      [match.rival.active, match.player.active].forEach((creature, index) => {
        const gem = pieces[index];
        gem.visible = !!creature;
        if (creature) {
          gem.material.color.setHSL(creature.card.hue / 360, 0.57, 0.58);
          gem.scale.setScalar(0.64 + creature.health / creature.card.defense * 0.36);
        }
      });
    },
    dispose() {
      observer.disconnect();
      renderer.setAnimationLoop(null);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
