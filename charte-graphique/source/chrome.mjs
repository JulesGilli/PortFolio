// Headless Chrome over the DevTools protocol (no dependency: Node's own fetch and WebSocket).
//   node chrome.mjs pdf <url> <out.pdf> <width-in> <height-in>
//   node chrome.mjs export <base-url> <root-dir> '[{page,file,w,h,opaque}]'   PNG files at exact pixel sizes
//   node chrome.mjs sheets <url> <out-dir> [first] [last]                     one JPEG per page, to proof-read
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

const [mode, ...args] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9300 + Math.floor(Math.random() * 400);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME,
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'chrome-charte-' + PORT)}`, 'about:blank'],
  { stdio: 'ignore' },
);

let target;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(250);
  try {
    target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
  } catch {
    /* not up yet */
  }
}
if (!target) throw new Error('Chrome did not start: set CHROME to its path');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
// a dropped socket must end the run, not leave it waiting for an answer that will never come
ws.onclose = () => {
  if (!done) {
    console.error('Chrome closed the connection');
    chrome.kill();
    process.exit(1);
  }
};
let done = false;
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const n = ++id;
    pending.set(n, resolve);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) return 'ERR ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const fontsReady = () => evaluate('document.fonts.ready.then(() => 1)');

await send('Page.enable');
await send('Runtime.enable');

try {
  if (mode === 'pdf') {
    const [url, out, w, h] = args;
    await send('Page.navigate', { url });
    await sleep(1800);
    await fontsReady();
    await sleep(600);
    const overflow = await evaluate(
      "[...document.querySelectorAll('.sheet')].map((s, i) => [...s.querySelectorAll('.body')].some(b => b.scrollHeight > b.clientHeight + 2 || b.scrollWidth > b.clientWidth + 2) ? i + 1 : 0).filter(Boolean).join(',')",
    );
    // as a stream: a whole PDF in one message is larger than the socket accepts
    const { result, error } = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, paperWidth: Number(w), paperHeight: Number(h), marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, transferMode: 'ReturnAsStream' });
    if (error) throw new Error(JSON.stringify(error));
    const chunks = [];
    for (;;) {
      const { result: part } = await send('IO.read', { handle: result.stream, size: 512 * 1024 });
      chunks.push(Buffer.from(part.data, part.base64Encoded ? 'base64' : 'utf8'));
      if (part.eof) break;
    }
    await send('IO.close', { handle: result.stream });
    const pdf = Buffer.concat(chunks);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, pdf);
    console.log('pdf', Math.round(pdf.length / 1024) + ' KB,', await evaluate("document.querySelectorAll('.sheet').length"), 'pages, overflowing pages:', overflow || 'none');
  } else if (mode === 'export') {
    const [base, rootDir, json] = args;
    const list = JSON.parse(json);
    for (const { page, file, w, h, opaque } of list) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await send('Emulation.setDefaultBackgroundColorOverride', opaque ? {} : { color: { r: 0, g: 0, b: 0, a: 0 } });
      await send('Page.navigate', { url: base + page });
      await sleep(opaque ? 900 : 250);
      await fontsReady();
      const { result } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      mkdirSync(dirname(join(rootDir, file)), { recursive: true });
      writeFileSync(join(rootDir, file), Buffer.from(result.data, 'base64'));
    }
    console.log('png', list.length, 'files');
  } else if (mode === 'sheets') {
    const [url, outDir, first = '1', last = '999'] = args;
    mkdirSync(outDir, { recursive: true });
    await send('Emulation.setDeviceMetricsOverride', { width: 1123, height: 794, deviceScaleFactor: 1.4, mobile: false });
    await send('Page.navigate', { url });
    await sleep(1800);
    await fontsReady();
    const n = await evaluate("document.querySelectorAll('.sheet').length");
    const overflow = await evaluate(
      "[...document.querySelectorAll('.sheet')].map((s, i) => [...s.querySelectorAll('.body')].some(b => b.scrollHeight > b.clientHeight + 2 || b.scrollWidth > b.clientWidth + 2) ? i + 1 : 0).filter(Boolean).join(',')",
    );
    for (let i = Number(first); i <= Math.min(n, Number(last)); i++) {
      await evaluate(`document.querySelectorAll('.sheet')[${i - 1}].scrollIntoView({ behavior: 'instant' }); 1`);
      await sleep(350);
      const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      writeFileSync(join(outDir, 'p' + String(i).padStart(2, '0') + '.jpg'), Buffer.from(result.data, 'base64'));
    }
    console.log('sheets', n, 'overflowing pages:', overflow || 'none');
  } else {
    throw new Error('mode: pdf | export | sheets');
  }
} finally {
  done = true;
  ws.close();
  chrome.kill();
}
