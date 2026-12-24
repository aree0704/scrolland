// Paints the map that is also the ground: district colours, fields, contour lines, shores, roads and the printed grid.
import { ALONG, AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { DISTRICTS } from '../districts/district-list.js';
import { districtAt } from '../districts/which-district.js';
import { pullIn } from '../districts/lay-out-fields.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { bankDistance, CELL, COLUMNS, groundHeight, groundSlope, heightGrid, ROWS } from '../world/ground.js';
import { canalAlong, ORCHARD, PLAZA, QUARRY } from '../world/land-features.js';
import { hashPair, seededRandom } from '../world/seeded-random.js';
import { layeredNoise } from '../world/smooth-noise.js';
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { openMapCanvas } from './map-canvas.js';

const PIXELS_PER_METRE = 3.2;
const rgb = (hex) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
const mix = (a, b, t) => a.map((v, n) => v + (b[n] - v) * t);
const css = (c, alpha = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')},${alpha})`;

/** The ground between the fields: grass of the district, sand at the shore, bare stone where it is steep. */
function paintBareGround(sheet) {
  const step = 2;
  const wide = AROUND / step;
  const high = ALONG / step;
  const small = document.createElement('canvas');
  small.width = wide;
  small.height = high;
  const pen = small.getContext('2d');
  const image = pen.createImageData(wide, high);
  const sand = rgb('#dcc48c');
  const wilds = DISTRICTS.map((district) => rgb(district.wild));
  const stones = DISTRICTS.map((district) => mix(rgb(district.wall), rgb(district.ground[3]), 0.55));
  const slope = { around: 0, along: 0 };
  for (let j = 0; j < high; j++) {
    for (let i = 0; i < wide; i++) {
      const around = i * step;
      const along = ALONG - (j + 0.5) * step;
      const { index } = districtAt(around, along);
      groundSlope(around, along, slope);
      const steep = Math.hypot(slope.around, slope.along);
      let color = wilds[index];
      const patch = layeredNoise(around, along, 40, 2, 51);
      color = mix(color, patch > 0 ? [255, 246, 200] : [60, 90, 60], Math.abs(patch) * 0.2);
      const inQuarry = Math.hypot(wayRound(QUARRY.around, around), along - QUARRY.along) < QUARRY.foot;
      // steep ground shows its layers, light and dark by turns, like the edge of a stack of paper
      const bare = Math.max(0, Math.min(1, (steep - (inQuarry ? 0.42 : 0.85)) * 2.4));
      if (bare > 0) {
        const layer = (groundHeight(around, along) + layeredNoise(around, along, 30, 2, 77) * 5) / 4.6;
        const band = Math.abs((layer % 2) - 1);
        const edge = Math.max(0, 1 - Math.abs((layer % 1) - 0.5) * 9);
        const stone = mix(mix(stones[index], [255, 244, 214], 0.34), mix(stones[index], [132, 62, 34], 0.16), band > 0.5 ? 1 : 0);
        color = mix(color, mix(stone, [92, 52, 34], edge * 0.2), bare);
      }
      const { best } = bankDistance(around, along);
      if (best > -7) color = mix(color, sand, Math.min(1, (best + 7) / 3.5) * 0.92);
      const at = (j * wide + i) * 4;
      for (let n = 0; n < 3; n++) image.data[at + n] = color[n];
      image.data[at + 3] = 255;
    }
  }
  pen.putImageData(image, 0, 0);
  sheet.pen.imageSmoothingQuality = 'high';
  sheet.pen.drawImage(small, 0, 0, sheet.canvas.width, sheet.canvas.height);
}

/** One field with its crop drawn the way a map prints it: rows, dots or a plain wash. */
export function paintField(sheet, field, color = field.color) {
  const { pen, perMetre, px, py } = sheet;
  const inner = pullIn(field.corners, 2.6);
  const base = rgb(color);
  const low = Math.min(...inner.map((c) => c[0]));
  const high = Math.max(...inner.map((c) => c[0]));
  sheet.acrossSeam(low, high, () => {
    pen.beginPath();
    inner.forEach(([a, l], n) => (n ? pen.lineTo(px(a), py(l)) : pen.moveTo(px(a), py(l))));
    pen.closePath();
    pen.fillStyle = css(base);
    pen.fill();
    pen.strokeStyle = css(mix(base, [70, 60, 30], 0.35), 0.8);
    pen.lineWidth = 0.7 * perMetre;
    pen.stroke();
    pen.clip();
    pen.translate(px(field.middle[0]), py(field.middle[1]));
    pen.rotate(-field.turn);
    const reach = 90 * perMetre;
    if (field.crop === 'rows' || field.crop === 'stubble') {
      const gap = (field.crop === 'rows' ? 4.4 : 7.5) * perMetre;
      pen.fillStyle = css(mix(base, field.crop === 'rows' ? [66, 84, 34] : [255, 250, 220], 0.3), 0.75);
      for (let y = -reach; y < reach; y += gap) pen.fillRect(-reach, y, reach * 2, gap * 0.42);
    } else if (field.crop === 'pasture') {
      const random = seededRandom(field.seed);
      pen.fillStyle = css(mix(base, [60, 92, 48], 0.35), 0.5);
      for (let n = 0; n < 90; n++) {
        const s = (0.5 + random() * 1.4) * perMetre;
        pen.fillRect((random() - 0.5) * reach * 1.4, (random() - 0.5) * reach * 1.4, s * 2.4, s);
      }
    }
  });
}

/** Thin brown lines of equal height, the way walkers' maps show hills. */
function drawContours(sheet, every) {
  const { pen, px, py } = sheet;
  const step = 2;
  for (let level = 8; level < 110; level += every) {
    pen.beginPath();
    for (let j = 0; j < ROWS - step; j += step) {
      for (let i = 0; i < COLUMNS; i += step) {
        const at = (p, q) => heightGrid[(j + q) * COLUMNS + ((i + p) % COLUMNS)] - level;
        const corners = [at(0, 0), at(step, 0), at(step, step), at(0, step)];
        if (corners.every((c) => c > 0) || corners.every((c) => c <= 0)) continue;
        if (Math.max(...corners) - Math.min(...corners) > 4.4) continue;
        const spots = [[0, 0], [step, 0], [step, step], [0, step]];
        const cuts = [];
        for (let n = 0; n < 4; n++) {
          const m = (n + 1) % 4;
          if (corners[n] > 0 === corners[m] > 0) continue;
          const t = corners[n] / (corners[n] - corners[m]);
          cuts.push([(i + spots[n][0] + (spots[m][0] - spots[n][0]) * t) * CELL, (j + spots[n][1] + (spots[m][1] - spots[n][1]) * t) * CELL]);
        }
        for (let n = 0; n + 1 < cuts.length; n += 2) {
          pen.moveTo(px(cuts[n][0]), py(cuts[n][1]));
          pen.lineTo(px(cuts[n + 1][0]), py(cuts[n + 1][1]));
        }
      }
    }
    pen.strokeStyle = 'rgba(96,58,30,0.42)';
    pen.lineWidth = level % (every * 4) < every ? 3.4 : 1.9;
    pen.stroke();
  }
}

/** Water and its shore lines, drawn under the real water so that shallows look right. */
function paintShores(sheet) {
  const { pen } = sheet;
  const sand = [-2.8, 'rgba(255,248,222,0.9)', new Path2D()];
  const shallows = [-1.5, '#5fb0b4', new Path2D()];
  const mud = [-1.5, '#a97f52', new Path2D()];
  const wetMud = [2.2, '#8d6640', new Path2D()];
  const step = 2.5;
  const block = 20;
  for (let l = 0; l < ALONG; l += block) {
    for (let a = 0; a < AROUND; a += block) {
      if (bankDistance(a + block / 2, l + block / 2).best < -22) continue;
      for (let along = l; along < l + block; along += step) {
        for (let around = a; around < a + block; around += step) {
          const corners = [[0, 0], [step, 0], [step, step], [0, step]].map(([x, y]) => [around + x, along + y, bankDistance(around + x, along + y).best]);
          const dry = bankDistance(around + step / 2, along + step / 2).kind === 'canal';
          for (const [level, , path] of dry ? [sand, mud, wetMud] : [sand, shallows]) addWetPart(path, corners, level, sheet);
        }
      }
    }
  }
  for (const [, color, path] of [sand, shallows, mud, wetMud]) {
    pen.fillStyle = color;
    pen.fill(path);
  }
  crackTheBed(sheet);
}

/** The bed of the canal before the water comes: mud dried into plates, with cracks between them. */
function crackTheBed(sheet) {
  const wide = 6.4;
  for (let n = 0; n * 3 < AROUND; n++) {
    const around = n * 3;
    if (bankDistance(around, canalAlong(around)).kind !== 'canal') continue;
    const across = [];
    for (let k = 0; k <= 6; k++) {
      const x = around + (hashPair(n, k, 61) - 0.5) * 2.6;
      across.push([x, canalAlong(x) + (k / 3 - 1) * wide]);
    }
    sheet.line(across, '#5d4128', 0.34, { alpha: 0.6 });
    for (let k = 1; k < 6; k++) {
      const next = [across[k][0] + 3, canalAlong(across[k][0] + 3) + ((k + hashPair(n, k, 62) - 0.5) / 3 - 1) * wide];
      if (hashPair(n, k, 63) > 0.35) sheet.line([across[k], next], '#5d4128', 0.26, { alpha: 0.5 });
    }
  }
}

/** The part of one small square that lies deeper than a level, cut along a straight line, so that shores come out smooth. */
function addWetPart(path, corners, level, sheet) {
  const outline = [];
  corners.forEach(([x, y, deep], n) => {
    const [nx, ny, next] = corners[(n + 1) % 4];
    if (deep > level) outline.push([x, y]);
    if (deep > level !== next > level) {
      const t = (level - deep) / (next - deep);
      outline.push([x + (nx - x) * t, y + (ny - y) * t]);
    }
  });
  outline.forEach(([x, y], n) => path[n ? 'lineTo' : 'moveTo'](sheet.px(x), sheet.py(y)));
  if (outline.length) path.closePath();
}

/** One road in cream with a thin dark edge. */
export function paintRoad(sheet, road) {
  sheet.line(road.line, '#f8f1dc', road.width + 3.4, { alpha: 0.4 });
  sheet.line(road.line, '#8d7a58', road.width + 1.1, { alpha: 0.95 });
  sheet.line(road.line, '#f4e9cb', road.width);
  sheet.line(road.line, '#e6d5ad', 0.5, { alpha: 0.7 });
}

/** The stone compass of Quarters, the rings of the orchard and the seats of the quarry. */
function paintLandmarkGrounds(sheet) {
  const { around, along, radius } = PLAZA;
  sheet.spot(around, along, radius + 3, '#8f8468');
  sheet.spot(around, along, radius, '#efe6cd');
  const ring = (r, color, width) => sheet.line(Array.from({ length: 97 }, (_, n) => [around + Math.cos((n / 48) * Math.PI) * r, along + Math.sin((n / 48) * Math.PI) * r]), color, width);
  ring(radius - 5, '#6d6350', 1.2);
  ring(radius - 13, '#6d6350', 0.9);
  for (let n = 0; n < 64; n++) {
    const turn = (n / 64) * Math.PI * 2;
    const [from, to] = [radius - 13, radius - 5];
    if (n % 2 === 0) sheet.line([[around + Math.cos(turn) * from, along + Math.sin(turn) * from], [around + Math.cos(turn) * to, along + Math.sin(turn) * to]], '#6d6350', n % 16 === 0 ? 2.6 : 1.1);
  }
  for (const [count, offset, length, width, light, dark] of [[4, Math.PI / 4, 46, 11, '#d9c08a', '#a3855a'], [4, 0, 66, 15, '#f8f2e0', '#4d5a66']]) {
    for (let n = 0; n < count; n++) {
      const turn = (n / count) * Math.PI * 2 + offset;
      const tip = [around + Math.cos(turn) * length, along + Math.sin(turn) * length];
      const side = (sign) => [around + Math.cos(turn + (sign * Math.PI) / 4) * width, along + Math.sin(turn + (sign * Math.PI) / 4) * width];
      sheet.fill([[around, along], side(1), tip], light);
      sheet.fill([[around, along], side(-1), tip], dark);
    }
  }
  for (let n = ORCHARD.rings; n >= 1; n--) {
    const r = (n / ORCHARD.rings) * ORCHARD.radius;
    sheet.spot(ORCHARD.around, ORCHARD.along, r, n % 2 ? '#c7dd8e' : '#93b75e');
  }
  sheet.spot(ORCHARD.around, ORCHARD.along, 20, '#f0e4c4');
}

/** Paints the whole sheet and returns it, still open, so that deliveries can repaint parts of it. */
export function paintTheMap(fields) {
  const sheet = openMapCanvas(PIXELS_PER_METRE);
  paintBareGround(sheet);
  for (const field of fields) paintField(sheet, field);
  paintLandmarkGrounds(sheet);
  drawContours(sheet, 6);
  paintShores(sheet);
  for (const road of ROAD_LINES) if (!road.needs) paintRoad(sheet, road);
  for (let around = 0; around < AROUND; around += 160) sheet.line([[around, 0], [around, ALONG]], '#3b4a5a', 0.55, { alpha: 0.34 });
  for (let along = 0; along <= ALONG; along += 160) sheet.line([[0, along], [AROUND, along]], '#3b4a5a', 0.55, { alpha: 0.34 });
  for (let around = 0; around < AROUND; around += 20) {
    for (const [from, to] of [[0, around % 160 ? 4 : 10], [ALONG, ALONG - (around % 160 ? 4 : 10)]]) sheet.line([[around, from], [around, to]], '#2b2a33', around % 160 ? 0.8 : 1.6);
  }
  return sheet;
}

/** A shadow of touch where a wall or trunk meets the ground. */
export function paintContact(sheet, around, along, radius, strength = 0.4) {
  sheet.softSpot(around, along, radius, '38,40,30', strength);
}

/** A small picture of grain that gives the ground a surface close by. */
export function makeGrain(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const wave = (x, y, cells, salt) => {
    const s = size / cells;
    const i = Math.floor(x / s);
    const j = Math.floor(y / s);
    const u = x / s - i;
    const v = y / s - j;
    const at = (p, q) => hashPair(p % cells, q % cells, salt);
    const e = (t) => t * t * (3 - 2 * t);
    return (at(i, j) * (1 - e(u)) + at(i + 1, j) * e(u)) * (1 - e(v)) + (at(i, j + 1) * (1 - e(u)) + at(i + 1, j + 1) * e(u)) * e(v);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = (y * size + x) * 4;
      data[at] = 255 * (wave(x, y, 128, 1) * 0.5 + wave(x, y, 48, 2) * 0.3 + wave(x, y, 16, 3) * 0.2);
      data[at + 1] = 255 * (wave(x, y, 8, 4) * 0.5 + wave(x, y, 18, 5) * 0.3 + wave(x, y, 40, 6) * 0.2);
      data[at + 2] = 255 * (wave(x, y, 9, 7) * 0.5 + wave(x, y, 20, 8) * 0.3 + wave(x, y, 44, 9) * 0.2);
      data[at + 3] = 255;
    }
  }
  return { data, size };
}

export { groundHeight };
