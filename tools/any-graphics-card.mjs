// Compares every shader with the least that WebGL2 promises on any card: this machine draws in software and allows far more.
// node tools/any-graphics-card.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

/** The smallest limits a WebGL2 browser may have, counted in vectors of four numbers. */
const PROMISED = { samplers: 16, varyings: 15, vertexUniforms: 256, fragmentUniforms: 224, attributes: 16, textureSize: 4096 };
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 640, height: 400 });

/** Runs in the page: what every program asks for. */
const measure = () => {
  const { day } = window.scrolland;
  const { renderer } = day.stage;
  const gl = renderer.getContext();
  const vectors = (type) => ({ [gl.FLOAT_MAT4]: 4, [gl.FLOAT_MAT3]: 3, [gl.FLOAT_MAT2]: 2 }[type] ?? 1);
  const isSampler = (type) => [gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D].includes(type);
  /** What is left of a shader once its #if lines have been decided: enough of a preprocessor for three.js. */
  const decide = (source) => {
    const names = new Map();
    const valueOf = (word) => (/^\d/.test(word) ? Number(word) : names.has(word) ? Number(names.get(word) || 1) || 0 : 0);
    const isTrue = (words) => words.replace(/\/\/.*/, '').replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, name) => (names.has(name) ? '1' : '0')).split('||').some((part) => part.split('&&').every((one) => {
      const plain = one.replace(/[()\s]/g, '');
      const compared = plain.match(/^(\w+)(>=|<=|==|!=|>|<)(\w+)$/);
      if (!compared) return plain.startsWith('!') ? !valueOf(plain.slice(1)) : Boolean(valueOf(plain));
      const [a, b] = [valueOf(compared[1]), valueOf(compared[3])];
      return { '>': a > b, '<': a < b, '>=': a >= b, '<=': a <= b, '==': a === b, '!=': a !== b }[compared[2]];
    }));
    const levels = [];
    const kept = [];
    for (const line of source.split('\n')) {
      const [, word, rest = ''] = line.match(/^\s*#\s*(\w+)\s*(.*)$/) ?? [];
      const isOn = levels.every((level) => level.isOn);
      if (word === 'ifdef' || word === 'ifndef' || word === 'if') {
        const now = word === 'if' ? isTrue(rest) : names.has(rest.trim().split(/\s/)[0]) === (word === 'ifdef');
        levels.push({ isOn: now, wasOn: now });
      } else if (word === 'elif' || word === 'else') {
        const level = levels.at(-1);
        level.isOn = !level.wasOn && (word === 'else' || isTrue(rest));
        level.wasOn ||= level.isOn;
      } else if (word === 'endif') levels.pop();
      else if (isOn && word === 'define') names.set(rest.split(/[\s(]/)[0], rest.split(/\s+/)[1]);
      else if (isOn && !word) kept.push(line);
    }
    return kept.join('\n');
  };
  const width = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat3: 9, mat4: 16 };
  const all = renderer.info.programs.map(({ program, name, cacheKey }) => {
    const shaders = gl.getAttachedShaders(program).sort((a, b) => gl.getShaderParameter(b, gl.SHADER_TYPE) - gl.getShaderParameter(a, gl.SHADER_TYPE));
    const [vertex, fragment] = shaders.map((shader) => gl.getShaderSource(shader));
    let [samplers, uniforms, attributes, varyings] = [0, 0, 0, 0];
    for (let n = 0; n < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); n++) {
      const { type, size } = gl.getActiveUniform(program, n);
      if (isSampler(type)) samplers += size;
      else uniforms += size * vectors(type);
    }
    for (let n = 0; n < gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES); n++) attributes += vectors(gl.getActiveAttrib(program, n).type);
    // counted one vector for each, as if nothing could be packed together
    for (const [, type, size] of decide(fragment).replaceAll(';', ';\n').matchAll(/^\s*(?:flat\s+|centroid\s+)?(?:in|varying)\s+(?:highp\s+|mediump\s+|lowp\s+)?(\w+)\s+\w+(?:\s*\[\s*(\d+)\s*\])?\s*;/gm)) varyings += Math.ceil((width[type] ?? 4) / 4) * Number(size ?? 1);
    return { name: name || cacheKey?.slice(0, 40), samplers, uniforms, attributes, varyings, words: vertex.length + fragment.length, low: /precision\s+(mediump|lowp)\s+float/.test(fragment) };
  });
  let widest = 0;
  day.stage.scene.traverse((one) => { for (const material of [one.material].flat()) for (const value of Object.values(material ?? {})) if (value?.isTexture && value.image) widest = Math.max(widest, value.image.width ?? 0, value.image.height ?? 0); });
  return JSON.stringify({ all, widest });
};

try {
  await browser.goto(`${server.url}/index.html?shot=cover`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 90000);
  for (const shot of ['leap', 'change', 'map']) await browser.evaluate(`void scrolland.restage('${shot}', {})`);
  const { all, widest } = JSON.parse(await browser.evaluate(`(${measure})()`));
  const most = (name) => all.reduce((best, one) => (one[name] > best[name] ? one : best));
  const rows = [['samplers', PROMISED.samplers], ['varyings', PROMISED.varyings], ['attributes', PROMISED.attributes], ['uniforms', PROMISED.fragmentUniforms]];
  console.log(`${all.length} shaders`);  for (const [name, limit] of rows) {
    const top = most(name);
    const isGood = top[name] <= limit;
    if (!isGood) process.exitCode = 1;
    console.log(`${isGood ? 'ok  ' : 'FAIL'} ${name}: at most ${top[name]} of ${limit} (${top.name})`);
  }
  const isSmall = widest <= PROMISED.textureSize;
  if (!isSmall) process.exitCode = 1;
  console.log(`${isSmall ? 'ok  ' : 'FAIL'} textures: at most ${widest} wide or high, ${PROMISED.textureSize} are safe everywhere`);
  console.log(`${all.some((one) => one.low) ? 'FAIL some shaders reckon coarsely' : 'ok   every shader reckons with full precision'}`);
} finally {
  await browser.close();
  server.close();
}
