// Screenshots for visual review. usage (from redu_toys/): node tools/shots.mjs  -> tools/shots/*.png
import { launch, serve, sleep } from './cdp.mjs';
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'); const out = path.join(root, 'tools', 'shots'); fs.mkdirSync(out, { recursive: true });
const srv = serve(root, 8801); const b = await launch({ port: 9381, userDir: path.join(root, 'tools', '.prof2') });
await b.send('Page.enable'); await b.send('Runtime.enable');
const shot = async (name, w, h, setup = '', full = false, theme = '') => {
  await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme || 'light' }] });
  await b.send('Page.navigate', { url: 'http://127.0.0.1:8801/index.html' }); await sleep(600);
  await b.evalJS(`window.__toys.ready`); await b.evalJS(`document.fonts.ready.then(()=>1)`); await sleep(1300);
  if (setup) { await b.evalJS(setup); await sleep(1500) }
  let clip;
  if (full) { const H = await b.evalJS(`document.documentElement.scrollHeight`); await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: H, deviceScaleFactor: 1, mobile: w < 600 }); await sleep(400) }
  const r = await b.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: full });
  fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.data, 'base64')); console.log(name);
};
const which = process.argv[2] || 'all';
if (which === 'all' || which === 'desk') await shot('desk_full', 1280, 900, '', true);
if (which === 'all' || which === 'mob') await shot('mob_full', 375, 812, '', true);
if (which === 'all' || which === 'detail') await shot('desk_detail', 1280, 900, `__toys.open('redu-design-003')`);
if (which === 'all' || which === 'mdetail') await shot('mob_detail', 375, 812, `__toys.open('redu-play-002')`);
if (which === 'all' || which === 'play') await shot('desk_play', 1280, 800, `__toys.open('redu-lab-001')`);
if (which === 'all' || which === 'mplay') await shot('mob_play', 375, 812, `__toys.open('redu-lab-001')`);
if (which === 'all' || which === 'dark') await shot('desk_dark', 1280, 900, `document.documentElement.dataset.theme='dark'`, true, 'dark');
b.close(); srv.close();
