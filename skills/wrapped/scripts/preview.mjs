#!/usr/bin/env node
// Show one story in several themes side by side, so the user can point at one.
// Usage: node preview.mjs story.json [theme ...]   -> previews/index.html next to the story
import fs from 'node:fs';
import path from 'node:path';
import { validate, render } from './build.mjs';
import { THEMES, loadTheme } from './themes.mjs';

const [file, ...picked] = process.argv.slice(2);
if (!file) { console.error('Usage: node preview.mjs story.json [theme ...]'); process.exit(2); }
const story = JSON.parse(fs.readFileSync(file, 'utf8')), errors = validate(story);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const dir = path.join(path.dirname(path.resolve(file)), 'previews'), names = picked.length ? picked : Object.keys(THEMES);
const chart = story.slides.findIndex(s => ['columns', 'bars', 'calendar', 'clock', 'split', 'bubbles'].includes(s.type)), persona = story.slides.findIndex(s => s.type === 'persona');
const show = [0, chart + 1, persona + 1].filter((x, i, a) => a.indexOf(x) === i);
fs.mkdirSync(dir, { recursive: true });
const rows = names.map((ref, i) => { const label = path.basename(ref, '.json').replace(/[^\w-]/g, ''); fs.writeFileSync(path.join(dir, `${i}-${label}.html`), render(story, loadTheme(ref)));
  return `<section><h2>${label}</h2>${show.map(n => `<iframe title="${label}, slide ${n}" src="${i}-${label}.html?slide=${n}"></iframe>`).join('')}</section>`; });
const out = path.join(dir, 'index.html');
fs.writeFileSync(out, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Pick a theme</title><style>body{margin:0;padding:16px;background:#0c0b0a;color:#fff;font:16px system-ui;display:flex;flex-wrap:wrap;gap:16px 28px}h2{font-size:18px;margin:0 0 8px}iframe{width:200px;height:356px;border:0;margin-right:8px}</style>${rows.join('')}</html>`);
console.log(out);
