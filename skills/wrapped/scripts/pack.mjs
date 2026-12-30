#!/usr/bin/env node
// Copy this skill into a new folder as an installable Claude Code plugin and marketplace.
// Usage: node pack.mjs <new-folder> --owner "Name shown as author"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), oi = args.indexOf('--owner'), owner = oi >= 0 ? args.splice(oi, 2)[1] : null, [out] = args;
if (!out || !owner) { console.error('Usage: node pack.mjs <new-folder> --owner "Name"'); process.exit(2); }
if (fs.existsSync(out)) { console.error(`${out} already exists. Pick a new folder.`); process.exit(1); }
const write = (f, o) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), JSON.stringify(o, null, 2) + '\n'); };
const description = 'Turn any repo, package, company, dataset or topic into a Wrapped-style story page.';
const skill = fileURLToPath(new URL('..', import.meta.url));
fs.cpSync(skill, path.join(out, 'skills', 'wrapped'), { recursive: true });
fs.copyFileSync(path.join(skill, 'LICENSE'), path.join(out, 'LICENSE'));
// the README moves up two folders, so its paths into the skill need the prefix
fs.writeFileSync(path.join(out, 'README.md'), fs.readFileSync(path.join(skill, 'README.md'), 'utf8').replace(/(\]\(|`|test | )(?=SKILL\.md\)|scripts\/|assets\/)/g, '$1skills/wrapped/'));
write('.claude-plugin/plugin.json', { name: 'wrapped', version: '1.0.0', description, author: { name: owner }, license: 'MIT' });
write('.claude-plugin/marketplace.json', { name: 'wrapped', owner: { name: owner }, metadata: { description }, plugins: [{ name: 'wrapped', source: './', description }] });
console.log(path.resolve(out));
