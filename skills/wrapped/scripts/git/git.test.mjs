// node --test git.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { toStory } from './story.mjs';
import { validate, render } from '../build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapped-git-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

const git = (args, env = {}) => execFileSync('git', args, { cwd: dir, stdio: 'pipe', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', ...env } });
const commit = (subject, date, who, files) => {
  for (const [f, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), body); }
  git(['add', '-A']);
  git(['-c', `user.name=${who}`, '-c', `user.email=${who.replace(/\W/g, '')}@x.test`, 'commit', '-q', '-m', subject], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
};
const run = (extra = [], env = {}) => {
  const f = path.join(dir, '.git', 'stats.json');
  execFileSync('node', [path.join(here, 'stats.mjs'), '--repo', dir, '--year', '2025', '--out', f, ...extra], { env: { ...process.env, ...env } });
  execFileSync('node', [path.join(here, 'persona.mjs'), f]);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
};

git(['init', '-q']);
commit('fix constructor </script><script>alert(1)</script>', '2025-03-03T23:30:00+09:00', 'Ann', { 'src/old/a.js': 'a\nb\nc\nd\n', 'package-lock.json': 'x\n'.repeat(5000) });
fs.mkdirSync(path.join(dir, 'src/new')); git(['mv', 'src/old/a.js', 'src/new/a.js']);
commit('fix constructor again', '2025-03-04T09:00:00-05:00', 'Bo', {});
commit('fix constructor bump', '2025-03-08T10:00:00Z', 'dependabot[bot]', { 'b.py': '1\n' });

test('hours use the author clock, whatever this machine is set to', () => {
  for (const TZ of ['UTC', 'America/Los_Angeles']) { const s = run(['--all-authors'], { TZ }); assert.equal(s.time.byHour[23], 1); assert.equal(s.time.byHour[9], 1); assert.equal(s.time.byWeekday[1], 1); }
});

test('lockfiles, renames, bots and odd words are handled', () => {
  const s = run(['--all-authors']);
  assert.equal(s.totals.linesAdded, 5);
  assert.ok(s.topFiles.some(f => f.file === 'src/new/a.js')); assert.ok(!s.topFiles.some(f => /=>|lock/.test(f.file)));
  assert.equal(s.distinctAuthors, 2); assert.equal(s.botCommits, 1);
  assert.deepEqual(s.messages.topWords.find(w => w.word === 'constructor'), { word: 'constructor', n: 3 });
});

test('drafts are valid, inert, and --anon drops names', () => {
  const s = run(['--all-authors']);
  assert.deepEqual(validate(toStory(s)), []);
  assert.ok(!render(toStory(s)).includes('<script>alert(1)'));
  assert.doesNotMatch(JSON.stringify(toStory(s, { anon: true })), /Ann|"Bo"/);
  assert.deepEqual(validate(toStory(run(['--author', 'ann']))), []);
  assert.deepEqual(validate(toStory(run(['--all-authors', '--no-lines']))), []);
});

test('GitHub account stats, which lack hours, lines and authors, still make a valid story', () => {
  const { distinctAuthors, botCommits, topContributors, ...s } = run(['--all-authors']);
  Object.assign(s, { source: 'github', voice: 'they', repo: '@ann', firstCommit: null, lastCommit: null, topFiles: [], topRepos: [{ name: 'ann/a', commits: 2 }, { name: 'ann/b', commits: 1 }], privateRepos: 1 });
  Object.assign(s.totals, { contributions: 3, linesAdded: 0, linesDeleted: 0, net: 0 }); s.time.byHour.fill(0); s.messages = { topWords: [], emojiCount: 0, counters: {}, avgLength: 0 };
  const story = toStory(s);
  assert.deepEqual(validate(story), []);
  assert.ok(!story.slides.some(x => x.type === 'clock'));
});

// A second repo for the awkward cases, with its own dates and people
const odd = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapped-odd-'));
test.after(() => fs.rmSync(odd, { recursive: true, force: true }));
const inOdd = (args, env = {}) => execFileSync('git', args, { cwd: odd, stdio: 'pipe', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', ...env } });
const oddCommit = (who, authored, committed, subject) => inOdd(['-c', `user.name=${who}`, '-c', `user.email=${who.toLowerCase()}@x.test`, 'commit', '-q', '--allow-empty', '-m', subject], { GIT_AUTHOR_DATE: authored, GIT_COMMITTER_DATE: committed });
const oddStats = (...args) => spawnSync('node', [path.join(here, 'stats.mjs'), '--repo', odd, '--out', path.join(odd, '.git', 's.json'), ...args], { encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', TZ: 'UTC' } });
const oddJson = () => JSON.parse(fs.readFileSync(path.join(odd, '.git', 's.json'), 'utf8'));
inOdd(['init', '-q']);
// a name that looks like a rename, and one git would quote; Windows allows neither
const oddNames = ['é {c}.js', ...(process.platform === 'win32' ? [] : ['a => b {c}.js', 'tab\there "x".js'])];
for (const f of oddNames) fs.writeFileSync(path.join(odd, f), '1\n');
inOdd(['add', '-A']);
oddCommit('Ann', '2025-05-05T10:00:00Z', '2025-05-05T10:00:00Z', 'zebra zebra one');
oddCommit('Bo', '2025-12-30T10:00:00Z', '2026-01-03T10:00:00Z', 'rebased in January');
oddCommit('Bo', '2026-01-01T08:00:00+14:00', '2026-01-01T08:00:00+14:00', 'new year far east');

test('a year holds what was written in it, by the author\'s clock, even if rebased later', () => {
  assert.equal(oddStats('--all-authors', '--year', '2025').status, 0);
  assert.deepEqual(Object.keys(oddJson().time.byDay).sort(), ['2025-05-05', '2025-12-30']);
  oddStats('--all-authors', '--since', '2026-01-01', '--until', '2026-01-01');
  assert.deepEqual(oddJson().time.byDay, { '2026-01-01': 1 });
  assert.match(oddStats('--all-authors', '--since', 'last week').stderr, /YYYY-MM-DD/);
});

test('file names are read exactly, with their language', () => {
  oddStats('--all-authors', '--year', '2025');
  const s = oddJson(), names = s.topFiles.map(f => f.file);
  assert.deepEqual(names.sort(), [...oddNames].sort());
  assert.equal(s.topLanguages[0].name, 'JavaScript');
});

test('without a Git email, "mine" stops instead of counting everyone', () => {
  const r = oddStats('--year', '2025');
  assert.equal(r.status, 2); assert.match(r.stderr, /--author/);
});

test('--anon leaves no handle, repo, file, author or commit text', () => {
  const s = run(['--all-authors']);
  s.repo = 'AliceSmith/alice-site';
  const local = JSON.stringify(toStory(s, { anon: true }));
  assert.doesNotMatch(local, /alice|a\.js|constructor|\bAnn\b|\bBo\b/i);
  Object.assign(s, { source: 'github', voice: 'they', repo: '@AliceSmith', topRepos: [{ name: 'AliceSmith/a', commits: 2 }, { name: 'AliceSmith/b', commits: 1 }] });
  s.totals.contributions = 3;
  const hub = toStory(s, { anon: true });
  assert.doesNotMatch(JSON.stringify(hub), /alice/i); assert.deepEqual(validate(hub), []);
});

test('a GitHub personality talks about contributions, and no activity is a clear error', () => {
  const s = run(['--all-authors']), f = path.join(dir, '.git', 'hub.json');
  Object.assign(s, { source: 'github', voice: 'they', repo: '@ann', topLanguages: [] });
  Object.assign(s.totals, { contributions: 100, commits: 0, activeDays: 1, longestStreak: 1, linesAdded: 0, linesDeleted: 0 });
  s.time.byHour.fill(0); s.messages = { topWords: [], emojiCount: 0, counters: {}, avgLength: 0 };
  fs.writeFileSync(f, JSON.stringify(s)); execFileSync('node', [path.join(here, 'persona.mjs'), f]);
  const p = JSON.parse(fs.readFileSync(f, 'utf8')).persona;
  assert.match(p.evidence, /100\.0 contributions/); assert.notEqual(p.runnerUp.id, 'gremlin');
  s.time.byDay = {};
  assert.throws(() => toStory(s), /No activity/);
});

test('the README updater never deletes text around a broken block', () => {
  const f = path.join(dir, '.git', 'R.md'), go = () => spawnSync('node', [path.join(here, '..', 'readme.mjs'), '--readme', f, '--image', 'a.png'], { encoding: 'utf8' });
  const S = '<!-- WRAPPED:START -->', E = '<!-- WRAPPED:END -->';
  for (const text of [`${S}\nkeep`, `keep\n${E}`, `${E}\nkeep\n${S}`, `${S}\n${E}\nkeep\n${S}\n${E}`]) {
    fs.writeFileSync(f, text);
    assert.equal(go().status, 1); assert.equal(fs.readFileSync(f, 'utf8'), text);
  }
  fs.writeFileSync(f, 'top\n'); assert.match(go().stdout, /^changed/); assert.match(go().stdout, /unchanged/);
  assert.match(fs.readFileSync(f, 'utf8'), /^top\n/);
});
