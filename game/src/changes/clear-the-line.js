// The railway before and after: weeds stand on the sleepers until the station master hears; then they go, and signals rise.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { ShapeKit, shape } from '../models/shape-kit.js';
import { RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { groundHeight, roadDistance } from '../world/ground.js';
import { hashPair } from '../world/seeded-random.js';

const CHUNK = 14;
const GREENS = ['#7f9a4e', '#93a95a', '#6d8a48', '#a3b06a'];

/** Bushes and tufts on the rails between two points of the line, thick enough to hide them from overhead. */
function weeds(from, to) {
  const kit = new ShapeKit();
  const { line, heights } = RAIL_WAY;
  for (let n = from; n < to; n++) {
    for (let k = 0; k < 3; k++) {
      const share = (k + 0.5) / 3;
      const along = line[n][1] + (line[n + 1][1] - line[n][1]) * share;
      const around = line[n][0] + (line[n + 1][0] - line[n][0]) * share + (hashPair(n, k, 3) - 0.5) * 2;
      // where a road crosses the line the wheels keep it clear
      if (roadDistance(around, along) < 1.8) continue;
      const size = 1.05 + hashPair(n, k, 7) * 0.65;
      kit.ball(size, { at: [around, heights[n] + 0.15, -along], scale: [1.25, 0.62, 1.05], paint: GREENS[(n + k) % 4], top: GREENS[(n * 3 + k) % 4], sides: 7, rows: 4 });
    }
  }
  return kit.build();
}

const mast = () => shape((kit) => {
  kit.pillar(0.2, 0.14, 7, { paint: '#fffaf0', sides: 8 });
  kit.box(0.7, 0.5, 0.7, { paint: '#5d6a68' });
  kit.ball(0.26, { at: [0, 7.1, 0], paint: '#efc65a', sides: 8, rows: 6 });
});
/** The arm hangs down while the line is shut and swings up when it is clear. */
const arm = () => shape((kit) => {
  kit.box(3.6, 1, 0.14, { at: [1.9, -0.5, 0], paint: '#fffaf0' });
  kit.box(0.7, 1.02, 0.18, { at: [2.9, -0.51, 0], paint: '#2f7f88' });
});

/** Adds weeds and signals. Returns { clear(share) }: the line is cleared from the valley to the far halt. */
export function clearTheLine(pieces) {
  const { line, heights } = RAIL_WAY;
  const green = landPaint({ vertexColors: true, grainy: true, defines: { SOFT: 1 } });
  const paint = landPaint({ vertexColors: true, bend: 'rigid' });
  const growth = [];
  const signals = [];
  const posts = [];
  for (let from = 0; from < line.length - 1; from += CHUNK) {
    const to = Math.min(line.length - 1, from + CHUNK);
    const [around, along] = line[Math.round((from + to) / 2)];
    growth.push(pieces.add(new THREE.Mesh(weeds(from, to), green), around, along, 34, { height: heights[from], shadow: false }));
    const post = new THREE.Mesh(mast(), paint);
    // a post stands beside the rails and beside any road that crosses them
    let l = line[from][1] + 2;
    const a = line[from][0] + 3.4;
    while (roadDistance(a, l) < 1.2) l += 2;
    post.position.set(a, groundHeight(a, l), -l);
    const flag = new THREE.Mesh(arm(), paint);
    flag.position.y = 6.4;
    post.add(flag);
    posts.push(pieces.add(post, a, l, 8));
    signals.push(flag);
  }
  return {
    /** Weeds and signals go together with the rails. */
    takeUp(share) {
      for (const list of [growth, posts]) list.forEach((piece, n) => { piece.on = share <= (n + 0.5) / list.length; });
    },
    clear(share) {
      growth.forEach((piece, n) => { piece.on = share <= (n + 1) / (growth.length + 1); });
      signals.forEach((flag, n) => {
        const own = Math.max(0, Math.min(1, share * (signals.length + 2) - n));
        flag.rotation.z = -1.35 + own * 1.75;
      });
    },
  };
}
