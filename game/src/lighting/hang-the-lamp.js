// Hangs the sun-lamp on its wire along the middle of the tube, and closes both ends of the land with printed end-papers.
import * as THREE from 'three';
import { ALONG, RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { theLampBurnsLow } from '../rules/the-lamp-carries-the-day-along.js';
import { landPaint, shared } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { printTheEndPaper } from './print-the-end-papers.js';

/** The colours of the light by day, and when the lamp burns low at the far end of its wire. */
const NOON = {
  sun: shared.uSunColor.value.clone(), sky: shared.uSkyColor.value.clone(), air: shared.uAir.value.clone(),
  end: new THREE.Color(1.75, 1.75, 1.7), behind: new THREE.Color(0.86, 0.87, 0.9), lamp: new THREE.Color(5.2, 4.4, 2.9),
};
const EVENING = {
  sun: new THREE.Color(1.0, 0.6, 0.3).multiplyScalar(1.75), sky: new THREE.Color(0.62, 0.55, 0.92).multiplyScalar(0.48), air: new THREE.Color(0.96, 0.58, 0.42),
  end: new THREE.Color(2, 1.25, 0.66), behind: new THREE.Color(0.035, 0.05, 0.1), lamp: new THREE.Color(5.6, 3.1, 1.2),
};

const lantern = () => shape((kit) => {
  for (let n = 0; n < 8; n++) {
    const turn = (n / 8) * Math.PI * 2;
    kit.tube([[0, 0, -9], [Math.cos(turn) * 7, Math.sin(turn) * 7, -4.5], [Math.cos(turn) * 7, Math.sin(turn) * 7, 4.5], [0, 0, 9]], 0.34, { paint: '#8a6a3a' });
  }
  for (const z of [-4.5, 4.5]) kit.ring(7, 0.5, { at: [0, 0, z], paint: '#b9853a' });
  for (const z of [-9.5, 9.5]) kit.pillar(1.6, 1.6, 2.4, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], paint: '#8a6a3a', centred: true });
});

/** One round end of the roll, facing inwards. */
function endOfTheRoll(along, bright) {
  const paper = new THREE.Mesh(new THREE.CircleGeometry(RADIUS + 1, 96), new THREE.MeshBasicMaterial({ map: printTheEndPaper(bright) }));
  paper.position.set(0, RADIUS, -along);
  if (!bright) paper.rotation.y = Math.PI;
  return paper;
}

/** Adds wire, lamp and end-papers. Returns { moveLamp, showEnds }. */
export function hangTheLamp(scene) {
  const brass = landPaint({ vertexColors: true, glow: 0.5, clear: 0.5 });
  const cage = new THREE.Mesh(lantern(), brass);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(5.4, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 4.4, 2.9) }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(1.1, 0.9, 0.55), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  halo.scale.set(90, 90, 1);
  // whoever flies past the lamp is inside its glare: there it thins out, so that the land still has its colours
  const [here, eye] = [new THREE.Vector3(), new THREE.Vector3()];
  halo.onBeforeRender = (renderer, _, camera) => {
    const away = here.setFromMatrixPosition(halo.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    halo.material.opacity = 0.5 * Math.min(1, Math.max(0.12, (away - 20) / 110));
  };
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, ALONG, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9b183' }));
  wire.position.set(0, RADIUS, -ALONG / 2);
  const lamp = new THREE.Group();
  lamp.add(glass, halo);
  lamp.scale.setScalar(2.4);
  cage.scale.setScalar(2.4);
  const farEnd = endOfTheRoll(ALONG, true);
  const nearEnd = endOfTheRoll(0, false);
  const airborne = [cage, lamp, wire, nearEnd, farEnd];
  for (const thing of airborne) {
    thing.userData.noShadow = true;
    thing.frustumCulled = false;
    scene.add(thing);
  }
  // the cage is painted by the land shader, which bends it: hang it from the ground at around 0, a radius up
  cage.material.defines.RIGID = 1;
  return {
    /** rolled: 1 in the closed tube; the open map is always read by daylight. */
    moveLamp(along, rolled = 1) {
      const { evening, reach } = theLampBurnsLow(along);
      shared.uLamp.value = along;
      shared.uLampReach.value *= reach;
      const gold = shared.uEvening.value = evening * rolled ** 3;
      shared.uSunColor.value.copy(NOON.sun).lerp(EVENING.sun, gold);
      shared.uSkyColor.value.copy(NOON.sky).lerp(EVENING.sky, gold);
      shared.uAir.value.copy(NOON.air).lerp(EVENING.air, gold);
      nearEnd.material.color.copy(NOON.behind).lerp(EVENING.behind, gold);
      farEnd.material.color.copy(NOON.end).lerp(EVENING.end, gold);
      glass.material.color.copy(NOON.lamp).lerp(EVENING.lamp, gold);
      lamp.position.set(0, RADIUS, -along);
      cage.position.set(0, RADIUS, -along);
    },
    showEnds(isRolled) {
      for (const thing of airborne) thing.visible = isRolled;
    },
  };
}

/** A white disc that fades to nothing at its edge. */
export function softDisc() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  const glow = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
