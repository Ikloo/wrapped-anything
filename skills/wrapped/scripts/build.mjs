#!/usr/bin/env node
// story.json -> one self-contained HTML page next to it.
// Usage: node build.mjs <story.json> [--theme NAME|brand.json] [--no-open]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadTheme, look, fontCss } from './themes.mjs';

const str = (max, min = 1) => v => typeof v === 'string' && v.trim().length >= min && v.length <= max || `text of ${min}-${max} characters`;
const nonNeg = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 || 'a number >= 0';
const fig = v => nonNeg(v) === true || str(14)(v) === true || 'a number >= 0 or text up to 14 characters';
const opt = f => Object.assign(v => v === undefined || f(v), { optional: true });
const list = (shape, min, max) => v => {
  if (!Array.isArray(v) || v.length < min || v.length > max) return `a list of ${min}-${max}`;
  for (const [i, x] of v.entries()) { const e = typeof shape === 'function' ? [shape(x)].filter(r => r !== true).map(r => `must be ${r}`) : check(x, shape); if (e.length) return `valid; item ${i + 1}: ${e.join('; ')}`; }
  return true;
};
const obj = shape => v => { const e = check(v, shape); return e.length ? `valid; ${e.join('; ')}` : true; };
function check(o, shape) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return ['must be an object'];
  const e = Object.entries(shape).flatMap(([k, f]) => { const r = f(o[k]); return r === true ? [] : [`"${k}" must be ${r}`]; });
  return e.concat(Object.keys(o).filter(k => !(k in shape)).map(k => `unknown field "${k}"`));
}
const hex = v => /^#[0-9a-f]{6}$/i.test(v) || 'a #rrggbb colour';
const year = v => Number.isInteger(v) && v > 1000 && v < 3000 || 'a year';
const source = str(110);
const title = str(100), kicker = opt(str(34)), note = opt(str(150));
const measured = { name: str(24), value: nonNeg, display: opt(str(10)) };
const some = items => v => { const r = items(v); return r !== true ? r : v.some(x => x.value > 0) || 'a list with at least one value above 0'; };

const SLIDES = {
  statement: { title, note, tease: opt(v => typeof v === 'boolean' || 'true or false') },
  quote: { kicker, title, text: str(220), by: opt(str(80)), note, source },
  number: { kicker, before: opt(str(70)), value: fig, prefix: opt(str(4)), suffix: opt(str(6)), after: opt(str(70)), note, source },
  tiles: { kicker, title, items: list({ value: fig, label: str(48), note: opt(str(50)) }, 2, 6), note, source },
  ranking: { kicker, title, items: list({ name: str(40), detail: opt(str(60)), mark: opt(str(8)) }, 2, 6), note, source },
  bars: { kicker, title, items: some(list(measured, 2, 8)), note, source },
  columns: { kicker, title, items: some(list({ ...measured, name: str(6) }, 3, 31)), note, source },
  split: { kicker, title, items: some(list(measured, 2, 6)), note, source },
  bubbles: { kicker, title, items: some(list(measured, 2, 6)), note, source },
  calendar: { kicker, title, year, days: v => v && typeof v === 'object' && Object.keys(v).length > 0 && Object.entries(v).every(([k, n]) => /^\d{4}-\d\d-\d\d$/.test(k) && nonNeg(n) === true) || 'an object of {"YYYY-MM-DD": number}', note, source },
  clock: { kicker, title, hours: v => Array.isArray(v) && v.length === 24 && v.every(n => nonNeg(n) === true) && v.some(n => n > 0) || '24 numbers >= 0 (index 0 = midnight), not all zero', note, source },
  percentile: { kicker, before: opt(str(70)), value: v => v > 0 && v <= 100 || 'a number above 0 and up to 100', after: opt(str(70)), note, source },
  quiz: { kicker, title, answer: fig, decoys: list(fig, 2, 2), right: opt(str(70)), wrong: opt(str(70)) },
  persona: { kicker, name: str(28), badge: opt(str(16)), tagline: opt(str(90)), code: opt(list({ letter: str(1), word: str(12) }, 2, 4)), text: str(260), traits: opt(list({ name: str(14), value: v => nonNeg(v) === true && v <= 100 || 'a number from 0 to 100' }, 2, 4)), colors: opt(list(hex, 2, 2)), source },
};
const STORY = {
  title: str(48), period: str(32), intro: str(150), disclaimer: opt(str(120)),
  theme: opt(str(300)),
  slides: v => Array.isArray(v) && v.length >= 3 && v.length <= 24 || 'a list of 3-24 slides',
  card: obj({
    title: list(str(22), 1, 2), panel: obj({ label: str(40), name: str(28), line: opt(str(60)) }),
    columns: list({ title: str(24), items: list(str(40), 1, 3) }, 1, 2),
    stats: list({ value: fig, label: str(26) }, 2, 4), highlight: opt(obj({ label: str(40), text: str(48) })), footer: opt(str(60)),
  }),
};

export function validate(story) {
  const errors = check(story, STORY);
  if (Array.isArray(story?.slides)) story.slides.forEach((s, i) => {
    const at = `slides[${i}] (${s?.type})`;
    if (!Object.hasOwn(SLIDES, s?.type ?? '')) return errors.push(`${at}: "type" must be one of ${Object.keys(SLIDES).join(', ')}`);
    const { type, color, energy, ...rest } = s;
    errors.push(...check(rest, SLIDES[type]).map(e => `${at}: ${e}`));
    if (color !== undefined && str(20)(color) !== true) errors.push(`${at}: "color" must be a palette name of the theme`);
    if (energy !== undefined && ![1, 2, 3, 4].includes(energy)) errors.push(`${at}: "energy" must be 1, 2, 3 or 4`);
    if (type === 'quiz' && Array.isArray(s.decoys) && new Set([s.answer, ...s.decoys].map(String)).size < 3) errors.push(`${at}: answer and decoys must all differ`);
    if (type === 'calendar' && s.days && !Object.keys(s.days).some(k => k.startsWith(`${s.year}-`))) errors.push(`${at}: no "days" fall in ${s.year}`);
  });
  return errors;
}

export function render(story, theme = loadTheme(story.theme)) {
  const l = look(theme);
  const tpl = fs.readFileSync(fileURLToPath(new URL('../assets/template.html', import.meta.url)), 'utf8');
  const plain = story.title.replace(/[*\n]/g, ' ').replace(/\s+/g, ' ').trim();
  // function replacers: "$&" inside the data must stay literal
  return tpl.replace('__TITLE__', () => plain.replace(/&/g, '&amp;').replace(/</g, '&lt;'))
    .replace('/*__FONTS__*/', () => fontCss(l)).replace('/*__LOOK__*/null', () => JSON.stringify(l).replace(/</g, '\\u003c'))
    .replace('/*__WRAPPED_DATA__*/null', () => JSON.stringify(story).replace(/</g, '\\u003c'));
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), ti = args.indexOf('--theme'), pick = ti >= 0 ? args.splice(ti, 2)[1] ?? '' : undefined;
  const file = args.find(a => !a.startsWith('--'));
  if (!file) { console.error('Usage: node build.mjs <story.json> [--theme NAME|brand.json] [--no-open]'); process.exit(2); }
  let story;
  try { story = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`Can't read ${file}: ${e.message}`); process.exit(1); }
  const errors = validate(story);
  if (errors.length) { console.error(`${errors.length} problem(s) in ${file}:\n- ${errors.join('\n- ')}`); process.exit(1); }
  let theme;
  // a theme path inside story.json is relative to that file; one on the command line, to the shell
  const saved = story.theme?.endsWith('.json') ? path.resolve(path.dirname(file), story.theme) : story.theme;
  try { theme = loadTheme(pick ?? saved); } catch (e) { console.error(e.message); process.exit(1); }
  const out = path.join(path.dirname(path.resolve(file)), 'wrapped.html');
  fs.writeFileSync(out, render(story, theme));
  console.log(out);
  if (!process.argv.includes('--no-open')) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', out]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [out]];
    spawn(cmd, args, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
  }
}
