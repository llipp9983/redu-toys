// Opens the cafe game in the play overlay, taps two ingredient buttons, screenshots before/after.
import { launch, serve, sleep } from './cdp.mjs';
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'); const srv = serve(root, 8802);
const b = await launch({ port: 9382, userDir: path.join(root, 'tools', '.prof3') });
await b.send('Page.enable'); await b.send('Runtime.enable');
await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await b.send('Page.navigate', { url: 'http://127.0.0.1:8802/index.html' }); await sleep(800); await b.evalJS('__toys.ready');
const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await sleep(500) };
await click(745, 712).catch(() => {});                      // hero "카페 게임 하러 가기" button
await sleep(2500);
const shot = async n => fs.writeFileSync(path.join(root, 'tools/shots', n), Buffer.from((await b.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
console.log('play open:', await b.evalJS(`!document.querySelector('.play').hidden`));
await shot('tap0.png');
await b.evalJS(`document.querySelector('.play iframe').contentDocument.getElementById('serve').click()`); await sleep(1200);
console.log('order:', await b.evalJS(`document.querySelector('.play iframe').contentDocument.getElementById('orderName').textContent`));
await b.evalJS(`document.querySelector('.play iframe').contentWindow.scrollTo(0,0)`); await sleep(300);
await click(495, 760); await sleep(2500); await click(640, 760); await sleep(2500);
console.log('cup:', await b.evalJS(`document.querySelector('.play iframe').contentDocument.getElementById('mixText').textContent`));              // 커피 추출, 우유
await sleep(800); await shot('tap1.png');
b.close(); srv.close();
