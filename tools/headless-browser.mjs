// Starts one headless Chrome and talks to it over the DevTools protocol (Node standard library only).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
let opened = 0;

/** The browser to run: the CHROME variable, else the path kept in the ignored work folder. */
function browserPath() {
  if (process.env.CHROME) return process.env.CHROME;
  const note = join(here, '.work', 'chrome-path.txt');
  if (existsSync(note)) return readFileSync(note, 'utf8').trim();
  throw new Error('set CHROME to a headless Chrome');
}

/** Opens a browser window of the given size and resolves to a small page driver. */
export async function openBrowser({ width = 1280, height = 800 } = {}) {
  const profile = join(here, '.work', `profile-${process.pid}-${++opened}`);
  mkdirSync(profile, { recursive: true });
  const child = spawn(browserPath(), [
    '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars', '--mute-audio',
    '--ignore-gpu-blocklist', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  // a tool that stops halfway takes its own browser with it
  const stopIt = () => child.kill('SIGKILL');
  process.on('exit', stopIt);
  child.on('exit', () => process.off('exit', stopIt));
  const socketUrl = await new Promise((done, fail) => {
    let text = '';
    const timer = setTimeout(() => fail(new Error('the browser did not start')), 30000);
    child.stderr.on('data', (chunk) => {
      text += chunk;
      const found = text.match(/ws:\/\/\S+/);
      if (found) { clearTimeout(timer); done(found[0]); }
    });
    child.on('exit', () => fail(new Error('the browser stopped early')));
  });
  const socket = new WebSocket(socketUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });

  let serial = 0;
  const waiting = new Map();
  const problems = [];
  const notes = [];
  const listeners = new Map();
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id) {
      const call = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) call.fail(new Error(`${call.method}: ${data.error.message}`));
      else call.done(data.result);
      return;
    }
    listeners.get(data.method)?.(data.params);
    if (data.method === 'Runtime.exceptionThrown') {
      const detail = data.params.exceptionDetails;
      problems.push((detail.exception?.description ?? detail.text).slice(0, 900));
    }
    if (data.method === 'Runtime.consoleAPICalled') {
      const line = data.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ').slice(0, 1200);
      if (data.params.type === 'error' || data.params.type === 'warning') problems.push(`${data.params.type}: ${line}`);
      else notes.push(line);
    }
    if (data.method === 'Log.entryAdded' && data.params.entry.level === 'error') {
      problems.push(`log: ${data.params.entry.text} ${data.params.entry.url ?? ''}`.slice(0, 400));
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
    const id = ++serial;
    waiting.set(id, { done, fail, method });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank', width, height });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Log.enable');
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (expression) => {
    const answer = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description ?? 'evaluation failed');
    return answer.result.value;
  };
  return {
    call,
    evaluate,
    problems,
    notes,
    /** Calls back whenever the browser tells of such an event. */
    on: (method, listener) => listeners.set(method, listener),
    goto: (url) => call('Page.navigate', { url }),
    /** Polls an expression in the page until it is true. */
    async waitFor(expression, limitMs = 240000) {
      const started = Date.now();
      while (Date.now() - started < limitMs) {
        if (await evaluate(expression).catch(() => false)) return Date.now() - started;
        await new Promise((next) => setTimeout(next, 150));
      }
      throw new Error(`waited ${limitMs} ms for ${expression}; problems: ${problems.slice(0, 5).join(' | ')}`);
    },
    /** One JPEG of the page (or of a clip of it), as a Buffer. */
    async picture({ quality = 86, clip } = {}) {
      const shot = await call('Page.captureScreenshot', { format: 'jpeg', quality, ...(clip ? { clip } : {}) });
      return Buffer.from(shot.data, 'base64');
    },
    async close() {
      // the browser may go before it answers, so only its end is waited for, and not for long
      const ended = new Promise((done) => (child.exitCode === null && child.signalCode === null ? child.on('exit', done) : done()));
      const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
      send('Browser.close').catch(() => {});
      await ended;
      clearTimeout(timer);
      socket.close();
      rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
    },
  };
}
