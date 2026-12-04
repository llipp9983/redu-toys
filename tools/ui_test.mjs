// Headless UI tests for REDU TOYS. usage (from redu_toys/): node tools/ui_test.mjs
import { launch, serve, sleep } from './cdp.mjs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const URL0 = 'http://127.0.0.1:8800/';
const srv = serve(root, 8800);
const b = await launch({ port: 9380, userDir: path.join(root, 'tools', '.prof') });
const errors = [];
b.on(m => {
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Network.loadingFailed' && !m.params.canceled) errors.push('load failed ' + m.params.errorText);
});
await b.send('Runtime.enable'); await b.send('Page.enable'); await b.send('Network.enable');
const view = (w, h) => b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
const go = async (hash = '') => { await b.send('Page.navigate', { url: URL0 + 'index.html' + hash }); await sleep(400); const ok = await b.evalJS(`(async()=>{for(let i=0;i<50;i++){if(window.__toys)return await window.__toys.ready.then(()=>true);await new Promise(r=>setTimeout(r,100))}return false})()`); if (!ok) throw new Error('page never became ready'); await sleep(150) };
const js = e => b.evalJS(e);
const visible = sel => js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'})()`);
const visCards = () => js(`[...document.querySelectorAll('#grid .card')].filter(c=>c.offsetParent!==null).length`);
let pass = 0, failN = 0;
const t = async (name, fn) => { try { await fn(); console.log('PASS ' + name); pass++ } catch (e) { console.log('FAIL ' + name + ' — ' + e.message); failN++ } };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`) };
const ok = (v, m) => { if (!v) throw new Error(m) };

await view(1280, 900);
await t('cards-render', async () => {
  await go();
  eq(await js(`document.querySelectorAll('#grid .card').length`), 3, 'grid cards');
  eq(await js(`document.querySelectorAll('#shelf .card').length`), 1, 'shelf game cards');
  eq(await js(`document.querySelectorAll('#shelf .card-soon').length`), 1, 'shelf soon card');
});
await t('filter', async () => {
  await js(`__toys.filter('DESIGN')`); await sleep(100); eq(await visCards(), 1, 'DESIGN visible');
  await js(`__toys.filter('ALL')`); await sleep(100); eq(await visCards(), 3, 'ALL visible');
});
await t('filter-empty', async () => {
  await js(`__toys.filter('AI')`); await sleep(100); eq(await visCards(), 0, 'AI visible');
  ok(await visible('#grid-empty'), '.empty not visible');
  ok((await js(`document.querySelector('#grid-empty').textContent`)).includes('준비'), 'empty text lacks 준비');
  await js(`__toys.filter('ALL')`);
});
await t('hash-open', async () => {
  await go('#redu-design-003'); await sleep(300);
  ok(await js(`document.querySelector('dialog.detail').open`), 'detail not open');
  eq(await js(`document.querySelectorAll('dialog.detail .slides img').length`), 8, 'slides');
  eq(await js(`document.querySelectorAll('dialog.detail video').length`), 1, 'video');
});
await t('hash-unknown', async () => {
  errors.length = 0; await go('#nope'); await sleep(300);
  eq(await js(`document.querySelector('dialog.detail').open`), false, 'detail open');
  eq(await js(`!!document.querySelector('.play.on')`), false, 'play open');
  eq(errors.length, 0, 'console errors ' + errors.join(' | '));
});
await t('play-open', async () => {
  await go(); await js(`__toys.open('redu-lab-001')`); await sleep(300);
  const src = await js(`document.querySelector('.play iframe')?.getAttribute('src')||''`);
  ok(src.endsWith('game/index.html'), 'iframe src ' + src);
  ok(await visible('.play'), 'play overlay hidden');
});
await t('play-close-stops', async () => {
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(300);
  eq(await js(`(document.querySelector('.play iframe')?.getAttribute('src'))||'gone'`), 'gone', 'iframe still loaded');
  eq(await js(`location.hash`), '', 'hash');
});
await t('no-overflow', async () => {
  await view(360, 780); await go(); await sleep(300);
  const w = await js(`document.documentElement.scrollWidth`); ok(w <= 360, 'scrollWidth ' + w);
  await js(`__toys.open('redu-design-003')`); await sleep(300);
  const w2 = await js(`document.documentElement.scrollWidth`); ok(w2 <= 360, 'scrollWidth with detail ' + w2);
});
// --- final-review fixes ---
await view(1280, 900);
await t('logo-ratio', async () => {
  await go();
  for (const sel of ['.foot img', '.box-hello']) {
    const r = await js(`(()=>{const i=document.querySelector('${sel}');return [i.offsetWidth/i.offsetHeight,i.naturalWidth/i.naturalHeight]})()`);
    ok(Math.abs(r[0] - r[1]) < 0.03, `${sel} drawn ratio ${r[0].toFixed(2)} vs natural ${r[1].toFixed(2)}`);
  }
});
await t('game-detail-links', async () => {
  await go(); await js(`document.querySelector('#shelf .c-info').click()`); await sleep(400);
  ok(await js(`document.querySelector('dialog.detail').open`), 'detail not open from 자세히');
  ok((await js(`document.querySelector('dialog.detail .d-links').textContent`)).includes('게임 제작 프롬프트'), 'prompt link missing');
  eq(await js(`location.hash`), '#redu-lab-001-info', 'info hash');
});
await t('esc-inside-game', async () => {
  await go(); await js(`__toys.open('redu-lab-001')`); await sleep(1500);
  await js(`document.querySelector('.play iframe').contentWindow.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(400);
  eq(await js(`!!document.querySelector('.play iframe')`), false, 'game still open after Escape inside iframe');
});
await t('back-closes', async () => {
  await b.send('Page.navigate', { url: 'about:blank' }); await sleep(300);   // if open() adds no entry, back would land here
  await go(); await js(`document.querySelector('#grid .card[data-id="redu-design-003"]').click()`); await sleep(400);
  ok(await js(`document.querySelector('dialog.detail').open`), 'detail not open');
  await js(`history.back()`); await sleep(500);
  eq(await js(`document.querySelector('dialog.detail').open`), false, 'detail still open after back');
  eq(await js(`location.pathname.endsWith('index.html')`), true, 'left the page');
  await js(`document.querySelector('#shelf .card').click()`); await sleep(400);
  ok(await visible('.play'), 'play not open'); await js(`history.back()`); await sleep(500);
  eq(await js(`!!document.querySelector('.play iframe')`), false, 'play still open after back');
});
await t('focus-restore', async () => {
  await go(); await js(`document.querySelector('#shelf .card').focus()`);
  await js(`document.querySelector('#shelf .card').click()`); await sleep(400);
  eq(await js(`document.querySelector('main').inert`), true, 'main not inert while playing');
  await js(`document.querySelector('.pb-close').click()`); await sleep(500);
  eq(await js(`document.activeElement.matches('#shelf .card')`), true, 'focus not returned to card');
  eq(await js(`document.querySelector('main').inert`), false, 'main still inert');
});
await t('hero-contrast', async () => {
  await go(); eq(await js(`getComputedStyle(document.querySelector('.box-copy')).color`), 'rgb(37, 37, 54)', 'box-copy colour');
});
await t('motion', async () => {
  await go();
  ok((await js(`getComputedStyle(document.querySelector('.box-redu')).animationName`)).includes('wave'), 'no wave');
  ok(await js(`document.querySelectorAll('.reveal').length>=3`), 'no reveal sections');
  await js(`document.querySelector('#about').scrollIntoView()`); await sleep(900);
  eq(await js(`document.querySelector('#about .reveal, #about.reveal').classList.contains('in')`), true, 'about not revealed');
});
await view(360, 780);
await t('mobile-header', async () => {
  await go(); const h = await js(`document.querySelector('.top').getBoundingClientRect().height`);
  ok(h <= 112, 'header ' + h + 'px');
  const pad = await js(`parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)`); ok(pad >= h, `scroll padding ${pad} < header ${h}`);
  await js(`__toys.open('redu-lab-001')`); await sleep(400);
  const pb = await js(`document.querySelector('.play-bar').getBoundingClientRect().height`); ok(pb <= 70, 'play bar ' + pb + 'px');
});
console.log(`${pass}/${pass + failN} passed`);
b.close(); srv.close();
process.exit(failN ? 1 : 0);
