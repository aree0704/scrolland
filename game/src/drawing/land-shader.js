// The one paint everything is drawn with: lit and shaded on the flat map, then bent into the tube on its way to the screen.
import * as THREE from 'three';
import { ALONG, AROUND, RADIUS } from '../rules/the-map-is-the-world-unrolled.js';

/** Values shared by every painted thing. The lamp shines from over the left shoulder of someone who looks along. */
export const SUN_SLANT = { around: -0.86, along: 0.3 };
const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
blank.needsUpdate = true;
export const shared = {
  uMid: { value: 0 },
  uBend: { value: 1 / RADIUS },
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(SUN_SLANT.around, 1, -SUN_SLANT.along).normalize() },
  uSunColor: { value: new THREE.Color(1.0, 0.92, 0.75).multiplyScalar(1.56) },
  uSkyColor: { value: new THREE.Color(0.7, 0.84, 1.0).multiplyScalar(0.46) },
  uBounce: { value: new THREE.Color(0.95, 0.84, 0.64).multiplyScalar(0.36) },
  uAir: { value: new THREE.Color(0.62, 0.79, 0.9) },
  uAirThick: { value: 0.00088 },
  uLamp: { value: 620 },
  uLampReach: { value: 760 },
  // 1 when the lamp burns low at the far end: golden near it, and a true night where it does not reach
  uEvening: { value: 0 },
  // how much of the bright far end shines on whoever stands before it; on the open map there is none
  uFarEnd: { value: 1 },
  uShadeWide: { value: blank },
  uShadeNear: { value: blank },
  uNearWindow: { value: new THREE.Vector4(0, 0, 70, 1) },
  uShadeOn: { value: 0 },
  uPrint: { value: blank },
  uPrintInk: { value: new THREE.Color('#2b2a33') },
  // the names on the land are faint while you ride; only the one you are bound for is printed in full ink
  uPrintStrength: { value: 0.86 },
  uPrintBound: { value: new THREE.Vector2(-9999, -9999) },
  uGrain: { value: blank },
  uTownLights: { value: 1 },
  uSheetHalf: { value: 1e6 },
  uTownLit: { value: new THREE.Vector2(0, 0) },
  uRider: { value: new THREE.Vector4(0, 0, 0, 0) },
  // where the carried light is, and how much brighter it is close by
  uLantern: { value: new THREE.Vector4(0, 0, 0, 0) },
  // the height of the drawn picture, in its own points: less than the window's when the machine needs relief
  uPixelsHigh: { value: 800 },
};

const VERTEX = /* glsl */ `
uniform float uMid, uBend, uTime; uniform vec4 uRider;
#ifdef ACTOR
uniform vec3 uOrigin, uActorAt; uniform float uActorTurn;
#endif
#ifdef WIDEN
attribute vec3 aSide;
#endif
varying vec3 vFlat; varying vec3 vNormal; varying vec3 vPaint; varying float vGlow; varying vec3 vBent; varying float vTurn; varying vec2 vUv;
#ifdef LEAFY
varying vec3 vLeaf;
#endif
vec3 bendPoint(vec3 p) {
  float t = (p.x - uMid) * uBend; float h = sin(t * .5);
  return vec3(sin(t) / uBend - p.y * sin(t), 2. * h * h / uBend + p.y * cos(t), p.z);
}
void main() {
  vec4 at = vec4(position, 1.); vec3 n = normal; vec3 origin = vec3(0.);
  #if defined(LEAFY) && defined(USE_INSTANCING)
    vLeaf = position * length(instanceMatrix[1].xyz) + floor(fract(instanceMatrix[3].xyz * .37) * 40.);
  #endif
  #ifdef SWAY
    float bendy = at.y * at.y * .0035;
    vec4 seed = vec4(0.);
    #ifdef USE_INSTANCING
      seed = instanceMatrix[3];
    #endif
    at.x += sin(uTime * 1.6 + seed.x * .3 + seed.z * .21) * bendy; at.z += cos(uTime * 1.2 + seed.x * .17) * bendy * .6;
  #endif
  #ifdef USE_INSTANCING
    at = instanceMatrix * at; n = mat3(instanceMatrix) * n; origin = instanceMatrix[3].xyz;
  #endif
  at = modelMatrix * at; n = normalize(mat3(modelMatrix) * n); origin = (modelMatrix * vec4(origin, 1.)).xyz;
  vFlat = at.xyz; vNormal = n; vUv = uv;
  #if defined(RIGID) || defined(ACTOR)
    #ifdef ACTOR
      float t = uActorTurn; origin = uOrigin; vec3 spot = uActorAt;
    #else
      float t = (origin.x - uMid) * uBend; vec3 spot = bendPoint(origin);
    #endif
    vec3 d = at.xyz - origin; float s = sin(t), c = cos(t);
    #ifdef TINY
      // a blade or a mushroom right in front of the eye would fill the picture
      d *= smoothstep(.9, 2.6, length(spot - cameraPosition));
    #endif
    #ifdef DUCKS
      // whatever stands between the eye and the rider sinks into the ground until they have passed
      vec3 crown = spot + vec3(-s, c, 0.) * 3.6, line = uRider.xyz - cameraPosition;
      float along = clamp(dot(crown - cameraPosition, line) / max(dot(line, line), .01), 0., .92);
      d.y *= mix(1., smoothstep(2.9, 5., length(crown - cameraPosition - line * along)), uRider.w);
    #endif
    vBent = spot + vec3(c * d.x - s * d.y, s * d.x + c * d.y, d.z); vTurn = t;
  #else
    vBent = bendPoint(at.xyz); vTurn = (at.x - uMid) * uBend;
  #endif
  vPaint = vec3(1.); vGlow = 0.;
  #ifdef USE_COLOR_ALPHA
    vPaint = color.rgb; vGlow = 1. - color.a;
  #elif defined(USE_COLOR)
    vPaint = color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vPaint *= instanceColor;
  #endif
  #ifdef WIDEN
    vec3 toEye = bendPoint(at.xyz - aSide) - cameraPosition; float away = length(toEye);
    // on the open map it is drawn three times as thick: there it is read from high above
    vBent = bendPoint(at.xyz - aSide + aSide * max(1., away * WIDEN * (3.2 - 2.2 * uBend * ${RADIUS.toFixed(2)}))) - normalize(toEye) * min(away * .014, 5.);
  #endif
  vec3 drawn = vBent;
  #ifdef WATER
    // from afar the steps of the ground must not nibble at the shore: the water comes a little nearer along the line of sight
    vec3 sight = vBent - cameraPosition; float gone = length(sight); drawn -= sight / gone * clamp((gone - 30.) * .03, 0., 5.);
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(drawn, 1.);
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 uSun, uSunColor, uSkyColor, uBounce, uAir, uPaint, uPrintInk, uGlowColor;
uniform float uMid, uSheetHalf;
uniform float uTime, uAirThick, uLamp, uLampReach, uEvening, uShadeOn, uPrintStrength, uGloss, uGlow, uTownLights, uClear, uFill, uFarEnd;
uniform sampler2D uShadeWide, uShadeNear, uPrint, uGrain; uniform vec4 uNearWindow, uRider, uLantern; uniform vec2 uTownLit, uPrintBound;
#ifdef LAND
uniform sampler2D uLandPaint;
#endif
varying vec3 vFlat; varying vec3 vNormal; varying vec3 vPaint; varying float vGlow; varying vec3 vBent; varying float vTurn; varying vec2 vUv;
#ifdef LEAFY
varying vec3 vLeaf;
vec3 scatter(vec3 c) { return fract(sin(vec3(dot(c, vec3(12.7, 31.1, 7.4)), dot(c, vec3(26.9, 18.3, 24.6)), dot(c, vec3(11.3, 27.1, 12.4)))) * 437.585); }
/** Bunches of leaves on a crown: which bunch a point lies in, how far from its rim (w), and the way it bulges there (xyz). */
vec4 bunch(vec3 p, out float own) {
  vec3 q = p - .5, cell = floor(q), bulge = vec3(0.); float first = 9., second = 9.; own = .5;
  for (int i = 0; i < 8; i++) {
    vec3 c = cell + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), s = scatter(c), v = p - c - .5 - (s - .5) * .8; float m = dot(v, v);
    if (m < first) { second = first; first = m; bulge = v; own = s.x; } else second = min(second, m);
  }
  return vec4(bulge, sqrt(second) - sqrt(first));
}
#endif
#define RIM_SIDES 1.
#if defined(LEAFY) || defined(TINY)
#define NEAR_INK .86
#else
#define NEAR_INK .62
#endif
const vec2 SIZE = vec2(${AROUND.toFixed(1)}, ${ALONG.toFixed(1)});
float shadeTap(sampler2D map, vec2 uv, float h, float size) {
  vec2 p = uv * size - .5; vec2 f = fract(p); vec2 b = (floor(p) + .5) / size; float e = 1. / size;
  vec4 s = vec4(texture2D(map, b).r, texture2D(map, b + vec2(e, 0.)).r, texture2D(map, b + vec2(0., e)).r, texture2D(map, b + vec2(e)).r);
  s = step(s, vec4(h));
  return mix(mix(s.x, s.y, f.x), mix(s.z, s.w, f.x), f.y);
}
float landShade(vec3 p, vec3 n) {
  if (uShadeOn < .5) return 1.;
  vec3 q = p + n * .12; vec2 slid = vec2(q.x, -q.z) - q.y * vec2(uSun.x, -uSun.z) / uSun.y;
  vec2 w = (slid - uNearWindow.xy) / uNearWindow.z * .5; w.x -= floor(w.x * 2. * uNearWindow.z / SIZE.x + .5) * SIZE.x / (2. * uNearWindow.z);
  float inNear = smoothstep(.5, .44, max(abs(w.x), abs(w.y)));
  float near = 1., wide = 1.;
  if (inNear > 0.) {
    vec2 e = vec2(1.1 / NEAR_SIZE); near = 0.;
    for (int i = 0; i < 4; i++) near += shadeTap(uShadeNear, w + .5 + e * vec2(i == 0 || i == 3 ? -.8 : .8, i < 2 ? -.8 : .8), q.y + .1, NEAR_SIZE);
    near *= .25;
  }
  if (inNear < 1.) wide = shadeTap(uShadeWide, vec2(slid.x / SIZE.x, slid.y / SIZE.y), q.y + .9, WIDE_SIZE);
  return mix(wide, near, inNear);
}
void main() {
  if (abs(vFlat.x - uMid) > uSheetHalf) discard; // the edge of the paper, when the map is open
  #if defined(RIGID) || defined(GRAINY)
    // a wall between the eye and the rider has a round window cut in it
    if (uRider.w > .5) {
      vec3 sight = uRider.xyz - cameraPosition, from = vBent - cameraPosition; float whole = length(sight); sight /= whole;
      float on = dot(from, sight); if (on < whole - 1.1 && length(from - sight * on) < 1.5 + .7 * (1. - on / whole)) discard;
    }
  #endif
  vec3 n = normalize(vNormal);
  #ifdef TWO_SIDED
    if (!gl_FrontFacing) n = -n;
  #endif
  // on a sliver of a road's edge far away the colour runs on past its end, below nought: that would be a black speck
  vec3 paint = uPaint * max(vPaint, vec3(.04)); float gloss = uGloss; float away = length(vBent - cameraPosition);
  vec2 here = vec2(vFlat.x, -vFlat.z);
  #ifdef LAND
    vec3 land = texture2D(uLandPaint, here / SIZE).rgb;
    // a cliff shows its layers: the flat print would only be drawn out into streaks on it
    float steep = smoothstep(.8, .52, n.y);
    if (steep > 0.) {
      vec3 rough = texture2D(uGrain, vec2((here.x + here.y) * .045, vFlat.y * .11)).rgb, crumbs = texture2D(uGrain, vec2((here.x - here.y) * .31, vFlat.y * .5)).rgb;
      float rise = vFlat.y * .42 + (rough.r - .5) * 1.1, part = fract(rise);
      // each layer has its own tone, a pale lip above and a dark gap below
      float tone = .84 + .3 * fract(floor(rise) * .618) + .16 * smoothstep(.72, .95, part) - .34 * smoothstep(.14, .02, part);
      vec3 rock = texture2D(uLandPaint, here / SIZE, 4.5).rgb * mix(vec3(.9, .74, .64), vec3(1.), smoothstep(.55, .95, tone)) * tone * (.92 + crumbs.r * .16);
      land = mix(land, rock, steep * exp(-away * .0055));
    }
    paint *= land;
    vec3 g1 = texture2D(uGrain, here * .43).rgb, g2 = texture2D(uGrain, here * .061).rgb;
    float close = exp(-away * .018), middle = exp(-away * .0035);
    paint *= 1. + (g1.r - .5) * .55 * close + (g2.g - .5) * .3 * middle;
    n = normalize(n + vec3(g1.g - .5, 0., g1.b - .5) * .5 * close);
    // near by a meadow is not one green: cool hollows, fresh middle, dry sunlit tops
    float patch_ = texture2D(uGrain, here * .027 + .3).r * .6 + g2.b * .4, meadow = close * (1. - steep);
    paint *= mix(vec3(1.), mix(vec3(.72, .84, .86), vec3(1.22, 1.1, .78), smoothstep(.36, .64, patch_)), meadow * .85);
  #endif
  #ifdef GRAINY
    vec3 g = texture2D(uGrain, vec2(vFlat.x + vFlat.y * .7, vFlat.y - vFlat.z) * .21).rgb;
    paint *= 1. + (g.r - .5) * .22 * exp(-away * .012) + (g.g - .5) * .16;
  #endif
  #ifdef LEAFY
    if (away < 140.) {
      float leafy = smoothstep(140., 50., away), own, tiny; vec4 big = bunch(vLeaf * 1.5, own), small = bunch(vLeaf * 4.2, tiny);
      float by = leafy * smoothstep(60., 20., away); n = normalize(n + big.xyz * 1.2 * leafy + small.xyz * 1.1 * by);
      paint *= mix(1., mix(.7, 1.1, smoothstep(-.35, .4, big.y + big.w * .5)) * (.9 + own * .24), leafy);
      paint *= mix(vec3(1.), mix(vec3(.84, .86, .92), vec3(1.16, 1.12, .94), smoothstep(-.35, .45, small.y + small.w * .3)) * (.88 + tiny * .26), by);
    }
  #endif
  #ifdef ROAD
    // seen from the saddle: two ruts, loose stones and a green crown; from overhead it stays a clean cream line
    float saddle = exp(-away * .022); vec3 r1 = texture2D(uGrain, here * .83).rgb, r2 = texture2D(uGrain, here * .13).rgb, r3 = texture2D(uGrain, here * 2.3).rgb;
    float off = abs(vUv.x) + (r2.g - .5) * .2, rut = smoothstep(.17, .03, abs(off - .46));
    float crown = smoothstep(.2, .04, abs(vUv.x + (r2.r - .5) * .25)) * smoothstep(.46, .62, r1.b + (r2.b - .5) * .8);
    paint *= 1. - .13 * saddle; paint = mix(paint, paint * vec3(.7, .6, .47), rut * .75 * saddle);
    paint = mix(paint, vec3(.3, .4, .12) * (.7 + r3.g * .6), crown * .8 * saddle);
    float stone = smoothstep(.62, .7, r3.r) * (1. - crown); paint *= 1. - stone * .3 * saddle;
    paint *= 1. + (r1.r - .5) * .5 * saddle; n = normalize(n + vec3(r3.g - .5, 0., r3.b - .5) * .7 * saddle + vec3(r1.g - .5, 0., r1.b - .5) * .4 * saddle);
  #endif
  float lampAway = abs(here.y - uLamp) / uLampReach; float day = 1. - smoothstep(.62, 1.12, lampAway);
  #ifdef WATER
    float shore = vPaint.r; float t = uTime; if (shore < .055) discard;
    #ifdef FILLING
      if (abs(vUv.x) > uFill) discard;
    #endif
    vec3 w1 = texture2D(uGrain, here * .045 + vec2(t * .012, t * .019)).rgb, w2 = texture2D(uGrain, here * .11 - vec2(t * .021, t * .013)).rgb;
    n = normalize(vec3((w1.g + w2.g - 1.) * .5, 1., (w1.b + w2.b - 1.) * .5));
    paint = mix(vec3(.16, .52, .55), vec3(.035, .27, .35), smoothstep(.0, 1., shore));
    float foam = smoothstep(.16, .02, shore + (w1.r - .5) * .12);
    #ifdef FILLING
      // a white wave runs at the head of the water until the two ends meet
      foam = max(foam * .7, uFill < .995 ? smoothstep(.022, .004, uFill - abs(vUv.x) + (w2.r - .5) * .012) : 0.); paint = mix(paint, vec3(.07, .5, .66), .5);
    #endif
    paint = mix(paint, vec3(.86, .95, .92), foam * .75); gloss = .9;
  #endif
  #ifdef PRINTED
    vec3 print = texture2D(uPrint, here / SIZE).rgb; float seen = smoothstep(.15, .6, n.y) * smoothstep(40., 170., away);
    float ink = smoothstep(.44, .56, print.r) * seen, rim = smoothstep(.4, .6, print.b) * seen;
    float round = abs(here.x - uPrintBound.x); round = min(round, SIZE.x - round);
    float full = max(uPrintStrength, .86 * step(round, 175.) * step(abs(here.y - uPrintBound.y), 40.));
    paint = mix(paint, vec3(.98, .94, .82), rim * .72 * full); paint = mix(paint, uPrintInk * .5 + paint * .08, ink * full);
  #endif
  float shade = landShade(vFlat, n); float face = max(dot(n, uSun), 0.);
  #ifdef SOFT
    face = max((dot(n, uSun) + .35) / 1.35, 0.);
  #endif
  #ifdef THIN
    // canvas lets the sun through: its shady side glows warm
    float through = max(-dot(n, uSun), 0.); face = max(face, through * .78); paint = mix(paint, paint * vec3(1.06, .97, .8), through);
  #endif
  float up = n.y * .5 + .5;
  // in the dark a cool light still comes from the far bright end, enough to tell a wall from a roof
  vec3 light = face * shade * mix(vec3(.3, .42, .66) * (1. - .56 * uEvening), uSunColor, day) + mix(uBounce, uSkyColor, up) * mix(vec3(.27, .36, .55) * (1. - .2 * uEvening), vec3(1.), day);
  #ifdef ACTOR
    // over the open map there is the light of the reader's own room: it falls on the face of the piece
    light = mix(light, light * .8 + vec3(.98, .93, .84) * clamp(n.z * .55 + n.x * -.2 + .4, 0., 1.), 1. - uFarEnd);
  #endif
  float ct = cos(vTurn), st = sin(vTurn);
  // whoever travels by night carries a lantern: a warm round of light goes along with them, strongest on what is turned to it
  vec3 beam = uLantern.xyz - vBent; float carried = length(beam);
  float facing = clamp(dot(n, vec3(ct * beam.x + st * beam.y, -st * beam.x + ct * beam.y, beam.z)) / max(carried, .01) * .62 + .42, 0., 1.);
  light += uRider.w * (1. - day) * uTownLights * (vec3(1., .72, .46) * (.62 / (1. + carried * carried * .011)) + vec3(1., .6, .3) * (.86 * uLantern.w * facing / (1. + carried * carried * .045)));
  vec3 color = paint * light;
  #ifdef LAND
    // on the open map the hills are shaded as printers shade them: light from the upper left, whatever the hour
    color *= mix(1., clamp(1. + n.x * -1.25 - n.z * 1.05, .42, 1.5), 1. - uFarEnd);
  #endif
  #ifdef WATER
    // by night the water keeps the light of the far bright end: a silver ribbon, broken by ripples, with a warm streak below each lantern
    float dark = 1. - day; vec3 w3 = texture2D(uGrain, vec2(here.x * .16 + t * .03, here.y * .16 - t * .02)).rgb;
    float ripple = smoothstep(.3, .75, w1.r * .5 + w3.g * .5), silver = mix(.55, 1.2, ripple);
    #ifdef FILLING
      color = mix(color, vec3(.3, .56, .82) * silver * (.75 + .5 * smoothstep(.1, .7, shore)), dark * .82);
      float pair = (fract(vUv.y * .25 + .5) - .5) * 16.;
      float streak = exp(-pair * pair * (.5 + shore * .8)) * smoothstep(1.05, .1, shore) * smoothstep(.25, .6, w3.b * .6 + w2.r * .4);
      color += vec3(1., .5, .14) * streak * dark * 1.5 * step(abs(vUv.x), uFill);
    #else
      color = mix(color, vec3(.2, .4, .62) * silver, dark * .6);
    #endif
  #endif
  vec3 e = cameraPosition - vBent; vec3 eye = normalize(vec3(ct * e.x + st * e.y, -st * e.x + ct * e.y, e.z));
  // never a hair over 1: the power of a negative number is a black speck on the picture
  float turnedAway = 1. - clamp(dot(n, eye), 0., 1.);
  if (gloss > 0.) {
    vec3 h = normalize(eye + uSun); float s = pow(clamp(dot(n, h), 0., 1.), mix(12., 240., gloss)); float fr = pow(turnedAway, 4.);
    #ifdef WATER
      s = smoothstep(.35, 1., s) * .5; // a few sparks, not a sheet of them
    #endif
    color += uSunColor * s * gloss * shade * day * 1.4 + uAir * fr * gloss * .75 * (day * .8 + .2);
  }
  #ifdef RIM
    float edge = pow(turnedAway, 3.); color += (uSkyColor * .5 + paint * .8) * edge * RIM * (.35 + .65 * day);
    // a figure has a warm side to the lamp and a cool one away from it, is darker towards the ground, and the bright far end draws a line of light round it
    float toLamp = clamp(dot(n, normalize(vec3(uSun.x, .25, uSun.z))) * .5 + .5, 0., 1.);
    color *= mix(vec3(1.), mix(vec3(.88, .97, 1.18), vec3(1.12, 1.03, .88), toLamp) * mix(.84, 1.07, up), day * RIM_SIDES * uFarEnd);
    color += vec3(1., .95, .82) * pow(turnedAway, 2.2) * smoothstep(-.1, .75, -n.z + n.y * .35) * RIM * day * 1.1 * uFarEnd;
  #endif
  // windows are lit after dark; Inkwell and the far margins stay black until their letters arrive
  float inInk = (1. - smoothstep(150., 190., abs(here.x - 150.))) * smoothstep(800., 850., here.y) * (1. - smoothstep(1110., 1160., here.y)); float inMargin = smoothstep(1190., 1225., here.y);
  float lit = mix(mix(1., uTownLit.x, inInk), uTownLit.y, inMargin) * uTownLights; float evening = max(1. - day, .3 * max(inInk * uTownLit.x, inMargin * uTownLit.y));
  color += uGlowColor * paint * uGlow + vec3(1., .72, .32) * vGlow * evening * 2.6 * lit;
  #ifndef ACTOR
    // the ground at your feet is printed in the strongest ink
    float close_ = smoothstep(190., 12., away) * uAirThick * 455.; float grey = dot(color, vec3(.3, .59, .11)); color = mix(color, max(mix(vec3(grey), color, 1.06), 0.) * NEAR_INK, close_);
  #endif
  // clear close by, then quickly paler: the road, the walls, the land overhead and the far end are four steps of brightness
  float fog = 1. - exp(-pow(away * uAirThick, 2.2));
  vec3 air = mix(mix(uAir * vec3(.3, .4, .6), vec3(.06, .115, .25), uEvening), uAir, mix(.25, .0, uEvening) + mix(.75, 1., uEvening) * day);
  #ifdef WATER
    fog *= 1. - .7 * (1. - day);
  #endif
  color = mix(color, air, fog * (1. - uClear));
  gl_FragColor = vec4(color, 1.);
  #ifdef GLASSY
    gl_FragColor.a = GLASSY;
  #endif
  #ifdef POOL
    // the light a street lamp lays on the ground: added to what lies there, and only after dark
    float inside = max(0., 1. - dot(vUv, vUv)); gl_FragColor = vec4((paint * .6 + .25) * vec3(1., .7, .33) * inside * inside * uGlow * evening * (1. - fog * .5), 1.);
  #endif
}`;

export const SHADE_SIZE = { near: 2048, wide: 4096 };

/**
 * Makes a painted material. bend: 'land' bends every point, 'rigid' turns the thing as a whole about its own foot,
 * 'actor' turns it about a shared origin that moves with the body.
 */
export function landPaint(options = {}) {
  const defines = { NEAR_SIZE: SHADE_SIZE.near.toFixed(1), WIDE_SIZE: SHADE_SIZE.wide.toFixed(1), ...(options.defines ?? {}) };
  if (options.bend === 'rigid') defines.RIGID = 1;
  if (options.bend === 'actor') defines.ACTOR = 1;
  if (options.printed) defines.PRINTED = 1;
  if (options.grainy) defines.GRAINY = 1;
  if (options.side === THREE.DoubleSide) defines.TWO_SIDED = 1;
  const uniforms = {
    ...shared,
    uPaint: { value: new THREE.Color(options.color ?? '#ffffff') },
    uGloss: { value: options.gloss ?? 0 },
    uGlow: { value: options.glow ?? 0 },
    uGlowColor: { value: new THREE.Color(options.glowColor ?? '#ffffff') },
    uClear: { value: options.clear ?? 0 },
    uFill: { value: 1 },
    ...(options.uniforms ?? {}),
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, defines, uniforms,
    side: options.side ?? THREE.FrontSide, vertexColors: options.vertexColors ?? false, transparent: options.transparent ?? false,
  });
  if (options.lift) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -options.lift;
    material.polygonOffsetUnits = -options.lift * 2;
  }
  return material;
}
