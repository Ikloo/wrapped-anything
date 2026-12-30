#!/usr/bin/env node
// wrapped.html -> PNGs next to it, using an installed Chrome, Edge or Chromium (or CHROME_PATH).
// Usage: node export.mjs wrapped.html [sheet] [tall] [wide] [--skin 0-3]
//   sheet = every slide on one image, for checking.  tall = 1080x1920 card.  wide = 1200x630 card.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), si = args.indexOf('--skin'), skin = si >= 0 ? Number(args.splice(si, 2)[1]) : 0;
const [file, ...asked] = args, kinds = asked.length ? asked : ['tall', 'wide'];
if (!file || !fs.existsSync(file) || kinds.some(k => !['sheet', 'tall', 'wide'].includes(k)) || ![0, 1, 2, 3].includes(skin)) { console.error('Usage: node export.mjs wrapped.html [sheet] [tall] [wide] [--skin 0-3]'); process.exit(2); }
const pf = process.env.PROGRAMFILES || 'C:\\Program Files', pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', `${pf}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`].find(p => p && fs.existsSync(p));
if (!chrome) { console.error('No Chrome, Edge or Chromium found. Set CHROME_PATH, or save the card from the page itself.'); process.exit(1); }

const slides = JSON.parse(fs.readFileSync(file, 'utf8').match(/id="wrapped-data" type="application\/json">(.*)<\/script>/)[1]).slides.length + 2;
const size = { sheet: [1870, Math.ceil(slides / 6) * 543 + 10], tall: [1080, 1920], wide: [1200, 630] };
const base = path.resolve(file).replace(/\.html$/, '');
const shoot = async kind => {
  const out = `${base}-${kind}.png`, profile = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapped-')), url = `${pathToFileURL(path.resolve(file)).href}?${kind === 'sheet' ? 'sheet' : `card=${kind}&skin=${skin}`}`;
  fs.rmSync(out, { force: true });
  try {
    await new Promise((ok, no) => execFile(chrome, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${size[kind].join(',')}`, '--virtual-time-budget=8000', `--screenshot=${out}`, url], { timeout: 50000 }, e => fs.existsSync(out) ? ok() : no(e || new Error('no screenshot written'))));
  } finally { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  return out;
};
const done = await Promise.allSettled(kinds.map(shoot));
done.forEach((r, i) => r.status === 'fulfilled' ? console.log(r.value) : console.error(`${kinds[i]} failed: ${r.reason.message}`));
if (done.some(r => r.status === 'rejected')) process.exitCode = 1;
