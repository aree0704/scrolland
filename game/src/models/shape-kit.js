// A small workshop for models: simple solids, coloured and placed one by one, then joined into one mesh.
import * as THREE from 'three';

const matrix = new THREE.Matrix4();
const normalMatrix = new THREE.Matrix3();
const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();
const color = new THREE.Color();
const v = new THREE.Vector3();

/** Collects solids. x is to the right, y up, z towards the viewer (so "ahead" along the land is minus z). */
export class ShapeKit {
  constructor() {
    this.position = [];
    this.normal = [];
    this.color = [];
    this.stack = [new THREE.Matrix4()];
  }

  /** Everything added inside `work` is moved and turned together. */
  group({ at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }, work) {
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    const local = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')), new THREE.Vector3(...s));
    this.stack.push(this.stack.at(-1).clone().multiply(local));
    work(this);
    this.stack.pop();
    return this;
  }

  /**
   * Adds any solid. paint: colour; top: a second colour blended in towards the top; foot: darkening near the lowest
   * point; glow: how much of a lit window it is after dark.
   */
  add(solid, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1, paint = '#ffffff', top = null, foot = 0, glow = 0, flat = false } = {}) {
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    quaternion.setFromEuler(euler.set(...turn, 'YXZ'));
    matrix.compose(v.set(...at), quaternion, new THREE.Vector3(...s));
    let shape = solid.index ? solid.toNonIndexed() : solid.clone();
    if (flat) shape.computeVertexNormals();
    shape.computeBoundingBox();
    const { min, max } = shape.boundingBox;
    const high = Math.max(1e-6, max.y - min.y);
    const low = min.y;
    const base = shape.attributes.position;
    const shades = [];
    const lower = color.set(paint).toArray();
    const upper = top ? color.set(top).toArray() : lower;
    for (let n = 0; n < base.count; n++) {
      const t = (base.getY(n) - low) / high;
      const dark = 1 - foot * (1 - Math.min(1, t * 2.2));
      shades.push((lower[0] + (upper[0] - lower[0]) * t) * dark, (lower[1] + (upper[1] - lower[1]) * t) * dark, (lower[2] + (upper[2] - lower[2]) * t) * dark, 1 - glow);
    }
    matrix.premultiply(this.stack.at(-1));
    normalMatrix.getNormalMatrix(matrix);
    const flip = matrix.determinant() < 0;
    const order = (n) => (flip ? n - (n % 3) + (2 - (n % 3)) : n);
    for (let k = 0; k < base.count; k++) {
      const n = order(k);
      v.fromBufferAttribute(base, n).applyMatrix4(matrix);
      this.position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(shape.attributes.normal, n).applyMatrix3(normalMatrix).normalize();
      this.normal.push(v.x, v.y, v.z);
      this.color.push(shades[n * 4], shades[n * 4 + 1], shades[n * 4 + 2], shades[n * 4 + 3]);
    }
    shape.dispose();
    return this;
  }

  box(w, h, d, options = {}) {
    const [x, y, z] = options.at ?? [0, 0, 0];
    return this.add(new THREE.BoxGeometry(w, h, d), { ...options, at: options.centred ? [x, y, z] : [x, y + h / 2, z] });
  }

  /** A pillar standing on its foot: radius at the bottom, radius at the top. */
  pillar(low, high, h, options = {}) {
    const [x, y, z] = options.at ?? [0, 0, 0];
    return this.add(new THREE.CylinderGeometry(high, low, h, options.sides ?? 16, options.rows ?? 1, options.open ?? false), { ...options, at: options.centred ? [x, y, z] : [x, y + h / 2, z] });
  }

  ball(r, options = {}) {
    return this.add(new THREE.SphereGeometry(r, options.sides ?? 16, options.rows ?? 12), options);
  }

  pill(r, length, options = {}) {
    return this.add(new THREE.CapsuleGeometry(r, length, 6, options.sides ?? 12), options);
  }

  ring(r, tube, options = {}) {
    return this.add(new THREE.TorusGeometry(r, tube, options.tubeSides ?? 8, options.sides ?? 28, options.arc ?? Math.PI * 2), options);
  }

  /** A turned shape: outline is a list of [radius, height]. */
  turned(outline, options = {}) {
    return this.add(new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), options.sides ?? 24), options);
  }

  /** A gable roof: wide across x, deep along z, sitting on y 0. */
  gable(w, h, d, options = {}) {
    const x = w / 2;
    const z = d / 2;
    const points = [[-x, 0, z], [x, 0, z], [0, h, z], [x, 0, -z], [-x, 0, -z], [0, h, -z], [-x, 0, -z], [-x, 0, z], [0, h, z], [-x, 0, -z], [0, h, z], [0, h, -z], [x, 0, z], [x, 0, -z], [0, h, -z], [x, 0, z], [0, h, -z], [0, h, z], [-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, -z], [x, 0, z], [-x, 0, z]];
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    shape.computeVertexNormals();
    return this.add(shape, options);
  }

  /** A flat outline (list of [x, y]) given thickness along z. */
  slab(outline, thick, options = {}) {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const solid = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 8 });
    solid.translate(0, 0, -thick / 2);
    return this.add(solid, { flat: true, ...options });
  }

  /** One flat three-cornered face, turned to look the way `outward` points. */
  slabFace(corners, outward, options = {}) {
    const [a, b, c] = corners.map((p) => new THREE.Vector3(...p));
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const order = n.dot(new THREE.Vector3(...outward)) < 0 ? [a, c, b] : [a, b, c];
    const face = new THREE.BufferGeometry().setFromPoints(order);
    face.computeVertexNormals();
    return this.add(face, options);
  }

  /** A bar from one point to another. */
  bar(from, to, r, options = {}) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const way = b.clone().sub(a);
    const solid = options.square ? new THREE.BoxGeometry(r * 2, way.length(), r * 2) : new THREE.CylinderGeometry(options.end ?? r, r, way.length(), options.sides ?? 8);
    solid.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
    return this.add(solid, { ...options, at: a.add(b).multiplyScalar(0.5).toArray() });
  }

  /** A soft tube through a row of points. */
  tube(points, r, options = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, options.steps ?? points.length * 5, r, options.sides ?? 8), options);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 4));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.position.length / 3) * 2), 2));
    return geometry;
  }
}

/** Builds one joined geometry in one go. */
export function shape(work) {
  const kit = new ShapeKit();
  work(kit);
  return kit.build();
}
