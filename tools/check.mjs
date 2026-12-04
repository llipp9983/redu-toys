// Validates data/works.json and every file it points at. usage (from redu_toys/): node tools/check.mjs
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const fail = m => { console.error('FAIL ' + m); process.exit(1) };
const file = path.join(root, 'data/works.json');
if (!fs.existsSync(file)) fail('works.json missing');
let works;
try { works = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { fail('works.json does not parse: ' + e.message) }
if (!Array.isArray(works) || !works.length) fail('works.json must be a non-empty array');
const CATS = new Set(['GAME', 'DESIGN', 'AI', 'LIFE']), TYPES = new Set(['game', 'video', 'carousel']);
const RESERVED = /^(settings|sidebar|customize|upgrade|downloads|comment-.*)$/;
const ids = new Set();
const exists = (w, p) => { if (!fs.existsSync(path.join(root, p))) fail(`${w.id}: missing file ${p}`) };
for (const w of works) {
  for (const k of ['id', 'series', 'no', 'category', 'title', 'summary', 'date', 'thumb', 'type', 'instagram']) if (!w[k]) fail(`${w.id || '?'}: missing field ${k}`);
  if (!/^[a-z0-9-]+$/.test(w.id) || RESERVED.test(w.id)) fail(`${w.id}: id must be ascii a-z0-9- and not reserved`);
  if (ids.has(w.id)) fail(`${w.id}: duplicate id`); ids.add(w.id);
  if (!CATS.has(w.category)) fail(`${w.id}: bad category ${w.category}`);
  if (!TYPES.has(w.type)) fail(`${w.id}: bad type ${w.type}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(w.date)) fail(`${w.id}: date must be YYYY-MM-DD`);
  if (!/^https:\/\//.test(w.instagram)) fail(`${w.id}: instagram must be an https link`);
  exists(w, w.thumb);
  if (w.type === 'game') { if (!w.play) fail(`${w.id}: game needs play`); exists(w, w.play) }
  if (w.video) exists(w, w.video);
  for (const s of w.slides || []) exists(w, s);
  if (w.type === 'carousel' && !(w.slides || []).length) fail(`${w.id}: carousel needs slides`);
}
// image budget: everything under assets/ and works/ except game folders and video files
let bytes = 0;
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'game') walk(p) } else if (/\.(webp|png|jpg)$/i.test(e.name)) bytes += fs.statSync(p).size } };
walk(path.join(root, 'assets')); walk(path.join(root, 'works'));
if (bytes > 3 * 1048576) fail(`images ${(bytes / 1048576).toFixed(2)} MB > 3 MB`);
console.log(`OK ${works.length} works · images ${(bytes / 1048576).toFixed(2)} MB`);
