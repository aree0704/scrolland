// A letter carrier on a bicycle: builds the body in parts and poses them every frame from how the ride feels.
import * as THREE from 'three';
import { landPaint, shared } from '../drawing/land-shader.js';
import { RADIUS, rollTheMapIntoATube } from '../rules/the-map-is-the-world-unrolled.js';
import { shape } from '../models/shape-kit.js';
import { CanvasWing } from './canvas-wings.js';
import { gooseHead, hareEar, hareHead } from './carrier-heads.js';
import { BIKE, crank, frame, satchel, steering, wheel } from './red-bicycle.js';

const LOOKS = {
  hare: { coat: '#2a4a80', coatTop: '#355a98', collar: '#e0261c', fur: '#fbf3e2', trousers: '#5a5148', bike: '#e0261c', panels: ['#e0261c', '#fdf5e0', '#2a4a80', '#fdf5e0', '#e0261c'] },
  goose: { coat: '#1f7f7c', coatTop: '#36a09a', collar: '#f3c23c', fur: '#ef8a24', trousers: '#4a4f5c', bike: '#1f7f7c', panels: ['#fffaf0', '#2f9a95', '#fffaf0', '#2f9a95', '#fffaf0'] },
};
const spot = { x: 0, y: 0, z: 0 };
const from = new THREE.Vector3();
const to = new THREE.Vector3();
const knee = new THREE.Vector3();
const lifted = new THREE.Vector3();
const upright = new THREE.Vector3(0, 1, 0);

const coat = (look, buttons) => shape((kit) => {
  kit.turned([[0.34, 0], [0.33, 0.1], [0.265, 0.3], [0.25, 0.42], [0.275, 0.6], [0.235, 0.74], [0.12, 0.84], [0.02, 0.86]], { paint: look.coat, top: look.coatTop, sides: 24, scale: [1, 1, 0.84] });
  kit.ring(0.262, 0.035, { at: [0, 0.36, 0], turn: [Math.PI / 2, 0, 0], scale: [1, 0.84, 1.3], paint: '#7a4826', sides: 28 });
  kit.box(0.1, 0.09, 0.04, { at: [0, 0.32, -0.23], paint: buttons });
  for (const y of [0.5, 0.63]) for (const x of [-0.07, 0.07]) kit.ball(0.024, { at: [x, y, -0.228 + (y - 0.5) * 0.1], paint: buttons, sides: 8, rows: 6 });
  kit.ring(0.15, 0.06, { at: [0, 0.79, 0], turn: [Math.PI / 2, 0, 0], scale: [1, 0.92, 0.9], paint: look.collar, sides: 24 });
  // a letter sewn on the back: this is the post
  kit.group({ at: [0, 0.53, 0.232], turn: [-0.05, 0, 0] }, () => {
    kit.box(0.27, 0.18, 0.02, { paint: '#fffaf0', centred: true });
    kit.bar([-0.13, 0.085, 0.014], [0, -0.01, 0.014], 0.009, { paint: '#b98a55', square: true });
    kit.bar([0.13, 0.085, 0.014], [0, -0.01, 0.014], 0.009, { paint: '#b98a55', square: true });
  });
  for (const x of [-1, 1]) kit.ball(0.12, { at: [x * 0.25, 0.68, 0], scale: [0.95, 1, 0.95], paint: look.coat, top: look.coatTop });
});

/** The body of one carrier. `origin` is the shared point the whole figure turns about in the tube. */
export class LetterCarrier {
  constructor(kind = 'hare') {
    const look = LOOKS[kind];
    this.kind = kind;
    this.origin = { value: new THREE.Vector3() };
    this.actorAt = { value: new THREE.Vector3() };
    this.actorTurn = { value: 0 };
    const common = { bend: 'actor', vertexColors: true, uniforms: { uOrigin: this.origin, uActorAt: this.actorAt, uActorTurn: this.actorTurn } };
    const cloth = landPaint({ ...common, defines: { RIM: '0.5' } });
    const shiny = landPaint({ ...common, gloss: 0.55, defines: { RIM: '0.35' } });
    const sheet = landPaint({ ...common, side: THREE.DoubleSide, glow: 0.46, glowColor: '#fff0d8', defines: { SOFT: 1, THIN: 1, RIM: '0.3' } });
    const plain = (color) => landPaint({ ...common, vertexColors: false, color, defines: { RIM: '0.5' } });
    const mesh = (geometry, paint = cloth) => {
      const part = new THREE.Mesh(geometry, paint);
      part.frustumCulled = false;
      return part;
    };
    this.root = new THREE.Group();
    this.tilt = new THREE.Group();
    this.root.add(this.tilt);

    this.bike = new THREE.Group();
    this.steer = new THREE.Group();
    this.steer.position.set(0, 1.02, -0.44);
    this.steer.add(mesh(steering(look.bike), shiny));
    this.wheels = [mesh(wheel(), shiny), mesh(wheel(), shiny)];
    this.wheels[0].position.set(0, BIKE.wheel, BIKE.back);
    this.wheels[1].position.set(0, BIKE.wheel - 1.02, BIKE.front + 0.44);
    this.steer.add(this.wheels[1]);
    this.crank = mesh(crank(), shiny);
    this.crank.position.set(...BIKE.crank);
    this.bag = mesh(satchel());
    this.bike.add(mesh(frame(look.bike), shiny), this.wheels[0], this.steer, this.crank, this.bag);
    this.tilt.add(this.bike);

    this.body = new THREE.Group();
    this.coat = mesh(coat(look, '#f0c04a'));
    this.neck = new THREE.Group();
    // big heads: the face must still be read when the figure is an inch high
    this.neck.scale.setScalar(kind === 'hare' ? 1.14 : 1.3);
    this.neck.add(mesh(kind === 'hare' ? hareHead() : gooseHead(), landPaint({ ...common, gloss: 0.12, defines: { RIM: '0.6' } })));
    this.ears = [];
    if (kind === 'hare') {
      for (const side of [-1, 1]) {
        const low = new THREE.Group();
        low.add(mesh(hareEar('low')));
        const high = new THREE.Group();
        high.position.y = 0.4;
        high.add(mesh(hareEar('high')));
        low.add(high);
        low.position.set(side * 0.15, 0.36, 0.05);
        this.neck.add(low);
        this.ears.push({ low, high, side });
      }
    }
    this.body.add(this.coat, this.neck);
    this.tilt.add(this.body);

    const limb = (r, r2, color) => mesh(shape((kit) => kit.pillar(r, r2, 1, { centred: true, sides: 10 })), plain(color));
    this.legs = [-1, 1].map((side) => ({
      side, thigh: limb(0.095, 0.12, look.trousers), shin: limb(0.075, 0.09, look.trousers), joint: mesh(new THREE.SphereGeometry(0.092, 12, 10), plain(look.trousers)),
      foot: mesh(shape((kit) => {
        kit.ball(0.11, { at: [0, 0.03, -0.09], scale: [0.85, 0.62, 2.0], paint: look.fur });
        if (kind === 'goose') kit.ball(0.12, { at: [0, 0, -0.2], scale: [1.4, 0.25, 1.2], paint: look.fur });
      })),
    }));
    this.arms = [-1, 1].map((side) => ({ side, upper: limb(0.075, 0.095, look.coat), lower: limb(0.065, 0.078, look.coatTop), joint: mesh(new THREE.SphereGeometry(0.078, 12, 10), plain(look.coat)), hand: mesh(shape((kit) => { kit.ball(0.085, { paint: look.fur, scale: [1, 0.9, 1.1] }); kit.pillar(0.085, 0.085, 0.05, { at: [0, 0.05, 0.04], paint: look.collar }); })) }));
    for (const leg of this.legs) this.tilt.add(leg.thigh, leg.shin, leg.joint, leg.foot);
    for (const arm of this.arms) this.tilt.add(arm.upper, arm.lower, arm.joint, arm.hand);

    // the long pole of the punt, held with both hands
    this.pole = mesh(shape((kit) => {
      kit.pillar(0.04, 0.032, 4.7, { centred: true, paint: '#d9a462', sides: 8 });
      kit.pillar(0.06, 0.05, 0.3, { at: [0, -2.4, 0], paint: '#8a6a3a', sides: 8 });
    }));
    this.tilt.add(this.pole);

    // the letter in hand, larger than life like everything that has to be read from afar; sealed on both sides
    this.letter = mesh(shape((kit) => {
      kit.box(0.54, 0.36, 0.025, { paint: '#f3c765', centred: true });
      for (const face of [-1, 1]) {
        for (const x of [-0.25, 0.25]) kit.bar([x, 0.16, face * 0.016], [0, -0.03, face * 0.016], 0.014, { paint: '#96642c', square: true });
        kit.ball(0.058, { at: [0, -0.03, face * 0.018], scale: [1, 1, 0.4], paint: '#e0261c', sides: 12 });
      }
    }), landPaint({ ...common, glow: 0.4, glowColor: '#fff3dc', defines: { SOFT: 1, RIM: '0.3' } }));
    this.letter.visible = false;
    this.tilt.add(this.letter);

    this.wings = [-1, 1].map((side) => new CanvasWing(side, sheet, plain('#8a5a34'), look.panels));
    this.wingRoot = new THREE.Group();
    this.wingRoot.position.set(0, 1.62, 0.5);
    this.wingRoot.add(...this.wings.map((wing) => wing.group));
    this.tilt.add(this.wingRoot);

    this.scarf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 12), landPaint({ ...common, vertexColors: false, color: look.collar, side: THREE.DoubleSide, defines: { SOFT: 1 } }));
    this.scarf.frustumCulled = false;
    this.tilt.add(this.scarf);
    this.ride = { crank: 0, roll: 0 };
  }

  /**
   * Puts the figure on the land. turn: heading (0 looks along, positive to the right). over: how far the figure is
   * still turned round the tube from the ground below it, while it tumbles through the middle.
   */
  place(around, height, along, turn, pitch = 0, bank = 0, over = 0) {
    this.root.position.set(around, height, -along);
    this.root.rotation.set(pitch, -turn, -bank, 'YXZ');
    this.origin.value.set(around, height, -along);
    const bend = shared.uBend.value;
    const middle = shared.uMid.value;
    rollTheMapIntoATube(around, height, along, bend * RADIUS, middle, spot);
    this.actorAt.value.set(spot.x, spot.y, spot.z);
    this.actorTurn.value = (around - middle) * bend + over;
  }

  /**
   * Poses every part. feel: { riding, speed, weight, steer, lean, crouch, wings, lift, headTurn, headUp, step, time,
   * wave, seconds }. Ears lie back with speed and float when the weight is gone.
   */
  pose(feel) {
    const { riding = true, speed = 0, weight = 1, steer = 0, lean = 0, crouch = 0, wings = 0, lift = 0, headTurn = 0, headUp = 0, step = 0, time = 0, wave = 0, seconds = 0, tumble = 0, poling = null, shows = 0, way = 0 } = feel;
    const { ride } = this;
    ride.roll += (speed * seconds) / BIKE.wheel;
    ride.crank += (feel.pedalling ?? 0) * seconds;
    if (feel.crank !== undefined) ride.crank = feel.crank;
    this.bike.visible = riding;
    this.wingRoot.visible = wings > 0.02 || riding;
    this.tilt.rotation.z = -lean;
    this.tilt.rotation.x = tumble;
    for (const w of this.wheels) w.rotation.x = -ride.roll;
    this.steer.rotation.y = -steer;
    this.crank.rotation.x = -ride.crank;

    const breath = Math.sin(time * 2.2) * 0.012;
    const float = 1 - weight;
    const seatY = riding ? 1.02 + float * 0.1 : 0.72 + Math.abs(Math.sin(step)) * 0.05 - crouch * 0.2;
    const seatZ = riding ? 0.33 : 0;
    const bow = riding ? -0.3 - crouch * 0.3 - Math.min(0.22, speed * 0.012) + wings * 0.12 : -0.06 - crouch * 0.3 - Math.min(0.2, speed * 0.02);
    this.body.position.set(0, seatY, seatZ);
    // whoever pushes a punt stands turned to the side where the pole goes in; the head still looks ahead
    const isPoling = poling !== null;
    // and whoever glances back turns the shoulders as well as the neck
    const twist = isPoling ? 0.75 : Math.sign(headTurn) * 0.5 * shows;
    this.body.rotation.set(bow, -twist, Math.sin(ride.crank) * 0.03 * (riding ? 1 : 0));
    this.neck.position.set(0, 1.06 + breath, -0.05);
    // the neck makes good for the bowed back, whichever way the face is turned
    const onNeck = twist - headTurn;
    this.neck.rotation.set(-bow * Math.cos(onNeck) + headUp, onNeck, -bow * Math.sin(onNeck), 'YXZ');
    this.pole.visible = isPoling;
    const push = 0.24 + Math.sin(poling ?? 0) * 0.2;
    if (isPoling) {
      this.pole.position.set(0.47, 1.1, -0.2 + Math.tan(push) * 0.3);
      // held a little outwards, clear of the face and the ears
      this.pole.rotation.set(-push, 0, -0.4);
    }
    const blown = Math.min(0.62, speed * 0.04);
    this.ears.forEach(({ low, high, side }, n) => {
      const flick = Math.sin(time * 3.1 + n * 1.7) * 0.05 + Math.sin(time * 13 + n) * 0.02 * Math.min(1, speed / 8);
      // one ear a little forward, one back: from the side you still count two
      low.rotation.set(-0.02 + side * 0.17 + blown * 0.62 * weight - float * 0.35 + flick, side * 0.3, -side * (0.13 + float * 0.5 + Math.sin(time * 1.3 + n * 2) * 0.12 * float));
      high.rotation.set(0.05 + blown * 0.55 * weight + float * Math.sin(time * 1.7 + n) * 0.5, 0, -side * float * 0.45);
    });

    const hip = (side) => from.set(side * 0.13, seatY + 0.08, seatZ - 0.04);
    for (const leg of this.legs) {
      const { side } = leg;
      let foot;
      if (riding) {
        const a = ride.crank + (side < 0 ? Math.PI : 0);
        foot = [side * 0.17, BIKE.crank[1] + Math.cos(a) * BIKE.crankLong + 0.05, BIKE.crank[2] - Math.sin(a) * BIKE.crankLong];
        if (wings > 0.5) foot = [side * 0.17, foot[1] - 0.05 * float, foot[2] + 0.12 * wings];
      } else {
        const a = step + (side < 0 ? Math.PI : 0);
        const stride = Math.min(0.42, speed * 0.075);
        foot = [side * 0.13, 0.07 + Math.max(0, Math.cos(a)) * stride * 0.55 + float * 0.14, -Math.sin(a) * stride + float * 0.18];
      }
      this.bend(hip(side), to.set(...foot), 0.4, 0.4, 0, -1, leg.thigh, leg.shin, leg.joint);
      leg.foot.position.set(...foot);
      leg.foot.rotation.set(riding ? Math.sin(ride.crank + side) * 0.2 : float * 0.7, 0, 0);
    }
    for (const arm of this.arms) {
      const { side } = arm;
      const lean2 = -bow;
      const sx = side * 0.27 * Math.cos(twist);
      from.set(sx, seatY + 0.69 * Math.cos(lean2), seatZ - 0.69 * Math.sin(lean2) + side * 0.27 * Math.sin(twist));
      // the right hand high on the pole, the left one low
      if (isPoling) to.set(0.47, 1.4 + side * 0.26, -0.2 - Math.tan(push) * side * 0.26);
      else if (wave > 0 && side > 0) to.set(0.62 + Math.sin(time * 7) * 0.14 * wave, seatY + 1.22, seatZ - 0.25);
      else if (riding) to.set(side * 0.42 * Math.cos(steer) + 0.1 * steer, 1.17 + side * steer * 0.02, -0.3 - side * steer * 0.3);
      else to.set(side * (0.36 + float * 0.3), seatY + 0.2 + float * 0.5, seatZ - 0.05 + Math.sin(step + (side > 0 ? Math.PI : 0)) * Math.min(0.3, speed * 0.06));
      if (shows > 0 && side === (headTurn < 0 ? -1 : 1)) this.liftTheLetter(shows, way, time);
      this.bend(from, to, 0.34, 0.34, side * 0.5, 1, arm.upper, arm.lower, arm.joint);
      arm.hand.position.copy(to);
    }
    this.letter.visible = shows > 0.3;
    const flap = lift;
    this.wings.forEach((wing) => wing.shape(wings, flap, Math.min(1, speed / 16), time));
    this.wingRoot.rotation.x = -0.06;
    this.trail(seatY, seatZ, bow, speed, weight, time);
  }

  /** Raises the hand from where it was towards the road overhead, with the letter in it. from: the shoulder, to: the hand. */
  liftTheLetter(shows, way, time) {
    // held well out to the side: the arm must not hide the face
    const high = 0.5 + Math.sin(time * 3.4) * 0.05;
    const reach = 0.67;
    lifted.set(Math.sin(way) * Math.cos(high), Math.sin(high), -Math.cos(way) * Math.cos(high)).multiplyScalar(reach).add(from);
    to.lerp(lifted, shows);
    this.letter.position.copy(to).add(knee.set(Math.sin(way) * 0.1, 0.17, -0.06));
    this.letter.rotation.set(-0.12, 0.3, -0.24 + Math.sin(time * 3.4) * 0.08, 'YXZ');
    this.letter.scale.setScalar(Math.min(1, shows * 1.2));
  }

  /** Two bones between two points, the joint pushed out sideways and along z. */
  bend(a, b, first, second, sideways, forward, upper, lower, joint) {
    const gap = Math.min(first + second - 0.005, a.distanceTo(b));
    const along = (first * first - second * second + gap * gap) / (2 * gap);
    const out = Math.sqrt(Math.max(0, first * first - along * along));
    knee.copy(b).sub(a).normalize();
    const push = new THREE.Vector3(sideways, forward > 0 ? -0.5 : 0.35, forward > 0 ? 0.55 : -1).normalize();
    push.addScaledVector(knee, -push.dot(knee)).normalize();
    knee.multiplyScalar(along).add(a).addScaledVector(push, out);
    this.stretch(upper, a, knee);
    this.stretch(lower, knee, b);
    joint.position.copy(knee);
  }

  stretch(part, a, b) {
    part.position.copy(a).add(b).multiplyScalar(0.5);
    const way = new THREE.Vector3().copy(b).sub(a);
    part.scale.set(1, way.length(), 1);
    part.quaternion.setFromUnitVectors(upright, way.normalize());
  }

  /** The scarf streams with speed, hangs when still, and curls when there is no weight. */
  trail(seatY, seatZ, bow, speed, weight, time) {
    const p = this.scarf.geometry.attributes.position;
    const start = [0.06, seatY + 0.84, seatZ + 0.2 + bow * 0.2];
    const stream = Math.min(1, speed / 9);
    for (let n = 0; n <= 12; n++) {
      const t = n / 12;
      const wave = Math.sin(time * 8 - t * 5.5) * 0.12 * t * (0.3 + stream) + Math.sin(time * 1.4 - t * 6) * 0.2 * t * (1 - weight);
      const x = start[0] + wave;
      const y = start[1] - t * 0.95 * (1 - stream * 0.86) * weight + Math.sin(time * 6 - t * 4) * 0.06 * t * stream + (1 - weight) * t * 0.35;
      const z = start[2] + 0.06 + t * (0.18 + stream * 0.95);
      for (const s of [0, 1]) p.setXYZ(n * 2 + s, x + (s - 0.5) * 0.17, y + (s - 0.5) * 0.05 * Math.sin(time * 5 + n), z);
    }
    p.needsUpdate = true;
    this.scarf.geometry.computeVertexNormals();
  }
}
