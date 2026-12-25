// The desk that the land lies on while it is unrolled: oiled boards, a soft shadow under the sheet and four brass weights.
import * as THREE from 'three';
import { ALONG, AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { hashPair } from '../world/seeded-random.js';

const SPAN = 5200;

function boards() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const pen = canvas.getContext('2d');
  const each = 1024 / 14;
  for (let n = 0; n < 14; n++) {
    const tone = hashPair(n, 3);
    pen.fillStyle = `rgb(${168 + tone * 26},${118 + tone * 22},${76 + tone * 18})`;
    pen.fillRect(0, n * each, 1024, each);
    pen.strokeStyle = 'rgba(92,52,28,0.2)';
    for (let k = 0; k < 16; k++) {
      const y = n * each + hashPair(n, k, 5) * each;
      pen.lineWidth = 0.6 + hashPair(n, k, 6) * 1.6;
      pen.beginPath();
      pen.moveTo(0, y);
      pen.bezierCurveTo(340, y + (hashPair(n, k, 7) - 0.5) * 26, 680, y + (hashPair(n, k, 8) - 0.5) * 26, 1024, y);
      pen.stroke();
    }
    pen.fillStyle = 'rgba(24,13,8,0.7)';
    pen.fillRect(0, n * each, 1024, 2.4);
    pen.fillRect(hashPair(n, 9) * 1000, n * each, 2.4, each);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function shadowOfTheSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d');
  pen.filter = 'blur(12px)';
  pen.fillStyle = 'rgba(10,6,4,0.75)';
  pen.fillRect(40, 40, 176, 176);
  return new THREE.CanvasTexture(canvas);
}

/** Adds the desk, hidden. Returns { show(open, middle, roll) }. */
export function setTheTable(scene) {
  const flat = (width, long, y, material) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, long).rotateX(-Math.PI / 2), material);
    mesh.position.set(0, y, -ALONG / 2);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const desk = flat(SPAN, SPAN, -40, new THREE.MeshBasicMaterial({ map: boards(), color: new THREE.Color(0.52, 0.48, 0.47) }));
  const shade = flat((AROUND * 256) / 176, (ALONG * 256) / 176, -38, new THREE.MeshBasicMaterial({ map: shadowOfTheSheet(), transparent: true, depthWrite: false }));
  return {
    /** The shadow grows as the sheet comes down on to the boards. */
    show(open, roll) {
      desk.visible = shade.visible = open > 0.12;
      const wide = roll > 0.02 ? Math.max(0.36, Math.sin(Math.min(1, roll) * Math.PI) / (roll * Math.PI)) : 1;
      shade.scale.set(roll > 0.5 ? 0.64 : wide, 1, 1);
      shade.position.x = 16;
      shade.material.opacity = 1 - roll * 0.4;
    },
  };
}
