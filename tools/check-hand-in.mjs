// Runs main.ts twice into two folders, compares every byte, and prints the first files the judge's outline shows.
// node tools/check-hand-in.mjs [how many headings]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));

function walk(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)])).sort();
}

/** One run of the hand-in: its exit code and a digest of every file. */
function handIn(name) {
  const out = join(here, name);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const run = spawnSync('node', ['main.ts'], { cwd: here, env: { ...process.env, MAKEFUN_OUTPUT_DIR: out }, encoding: 'utf8' });
  if (run.status) console.log(run.stderr.slice(0, 1500));
  const files = walk(out);
  return { code: run.status, files: files.length, bytes: files.reduce((sum, file) => sum + statSync(file).size, 0), digest: files.map((file) => `${relative(out, file)} ${createHash('sha256').update(readFileSync(file)).digest('hex')}`).join('\n') };
}

const first = handIn('out');
const second = handIn('.work/out-again');
console.log(`exit ${first.code} and ${second.code}; ${first.files} files, ${(first.bytes / 1e6).toFixed(2)} MB; ${first.digest === second.digest ? 'IDENTICAL' : 'DIFFERENT'}`);
if (first.code || second.code || first.digest !== second.digest) process.exitCode = 1;

const text = JSON.stringify(JSON.parse(readFileSync(join(here, 'out/dossier.json'), 'utf8')));
const headings = [...text.matchAll(/### ([^\\"]{1,110})/g)].map((found) => found[1]);
console.log(headings.slice(0, Number(process.argv[2] ?? 40)).join('\n'));

const lines = (file) => readFileSync(file, 'utf8').split('\n').length;
const own = walk(join(here, 'game')).filter((file) => /\.(js|css|html)$/.test(file) && !file.includes('/vendor/'));
console.log(`${own.filter((file) => file.endsWith('.js')).length} modules of the game's own, ${own.reduce((sum, file) => sum + lines(file), 0)} lines`);
