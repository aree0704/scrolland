// Hangs the sun-lamp on its wire along the middle of the tube, and closes both ends of the land with painted end-papers.
import * as THREE from 'three';
import { ALONG, RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint, shared } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';

const lantern = () => shape((kit) => {
  for (let n = 0; n < 8; n++) {
    const turn = (n / 8) * Math.PI * 2;
    kit.tube([[0, 0, -9], [Math.cos(turn) * 7, Math.sin(turn) * 7, -4.5], [Math.cos(turn) * 7, Math.sin(turn) * 7, 4.5], [0, 0, 9]], 0.34, { paint: '#8a6a3a' });
  }
  for (const z of [-4.5, 4.5]) kit.ring(7, 0.5, { at: [0, 0, z], paint: '#b9853a' });
  for (const z of [-9.5, 9.5]) kit.pillar(1.6, 1.6, 2.4, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], paint: '#8a6a3a', centred: true });
});

/** A round picture with a bright middle and a printed frame, like the glass at the end of a pattern tube. */
function endPaper(bright) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const pen = canvas.getContext('2d');
  pen.translate(512, 512);
  const glow = pen.createRadialGradient(0, 0, 20, 0, 0, 512);
  const stops = bright ? ['#fff9e6', '#fff0c4', '#ffe09a', '#f2c67a'] : ['#f3ead2', '#eadfc0', '#dccfa8', '#c9b98e'];
  stops.forEach((color, n) => glow.addColorStop(n / 3, color));
  pen.fillStyle = glow;
  pen.fillRect(-512, -512, 1024, 1024);
  const ink = bright ? 'rgba(150,104,52,' : 'rgba(80,66,44,';
  for (const [r, width, alpha] of [[500, 24, 0.9], [452, 5, 0.7], [440, 3, 0.7], [300, 7, 0.55], [150, 7, 0.55], [138, 3, 0.55]]) {
    pen.strokeStyle = `${ink}${alpha})`;
    pen.lineWidth = width;
    pen.beginPath();
    pen.arc(0, 0, r, 0, Math.PI * 2);
    pen.stroke();
  }
  for (let n = 0; n < 32; n++) {
    pen.save();
    pen.rotate((n / 32) * Math.PI * 2);
    pen.strokeStyle = `${ink}0.5)`;
    pen.lineWidth = n % 4 ? 3 : 9;
    pen.beginPath();
    pen.moveTo(0, n % 4 ? 300 : 150);
    pen.lineTo(0, 500);
    pen.stroke();
    if (n % 4 === 0) {
      pen.fillStyle = `${ink}${n % 8 ? 0.35 : 0.6})`;
      pen.beginPath();
      pen.moveTo(0, 290);
      pen.lineTo(26, 160);
      pen.lineTo(-26, 160);
      pen.fill();
    }
    pen.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Adds wire, lamp and end-papers. Returns { moveLamp, showEnds }. */
export function hangTheLamp(scene) {
  const brass = landPaint({ vertexColors: true, glow: 0.5, clear: 0.5 });
  const cage = new THREE.Mesh(lantern(), brass);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(5.4, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 4.4, 2.9) }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(1.1, 0.9, 0.55), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  halo.scale.set(90, 90, 1);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, ALONG, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9b183' }));
  wire.position.set(0, RADIUS, -ALONG / 2);
  const lamp = new THREE.Group();
  lamp.add(glass, halo);
  lamp.scale.setScalar(2.4);
  cage.scale.setScalar(2.4);
  const ends = [[0, false], [ALONG, true]].map(([along, bright]) => {
    const paper = new THREE.Mesh(new THREE.CircleGeometry(RADIUS + 1, 96), new THREE.MeshBasicMaterial({ map: endPaper(bright), side: THREE.DoubleSide, color: bright ? new THREE.Color(1.15, 1.12, 1.05) : new THREE.Color(0.8, 0.8, 0.8) }));
    paper.position.set(0, RADIUS, -along);
    return paper;
  });
  const airborne = [cage, lamp, wire, ...ends];
  for (const thing of airborne) {
    thing.userData.noShadow = true;
    thing.frustumCulled = false;
    scene.add(thing);
  }
  // the cage is painted by the land shader, which bends it: hang it from the ground at around 0, a radius up
  cage.material.defines.RIGID = 1;
  return {
    moveLamp(along) {
      shared.uLamp.value = along;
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
