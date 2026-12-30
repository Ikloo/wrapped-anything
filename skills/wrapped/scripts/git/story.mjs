#!/usr/bin/env node
// stats.json (from stats.mjs or github.mjs, then persona.mjs) -> a complete, buildable story.json.
// Usage: node story.mjs stats.json [--out story.json] [--anon]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const n = (x = 0) => x.toLocaleString('en-US');
const cut = (s, max) => s.length > max ? s.slice(0, max - 1) + '…' : s;
const tail = (s, max) => s.length > max ? '…' + s.slice(-(max - 1)) : s;
const day = k => `${MONTHS[+k.slice(5, 7) - 1]} ${+k.slice(8, 10)}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const nice = x => { const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };

export function toStory(s, { anon = false } = {}) {
  if (!Object.keys(s.time.byDay).length) throw new Error('No activity in this period, so there is no story to tell.');
  // Names hide in handles, repo and file names, and commit text, so --anon drops all of those
  if (anon) s = { ...s, repo: s.source === 'github' ? 'this account' : 'this repo', firstCommit: null, topFiles: [], topRepos: [], topContributors: [], messages: { ...s.messages, topWords: [] } };
  const it = s.voice === 'it', you = s.voice === 'you';
  const [They, their] = it ? ['It', 'its'] : you ? ['You', 'your'] : ['They', 'their'];
  const Their = their[0].toUpperCase() + their.slice(1);
  const say = t => you ? t : t.replace(/\bYour\b/g, Their).replace(/\byour\b/g, their).replace(/\bYou\b/g, They).replace(/\byou\b/g, They.toLowerCase());
  const T = s.totals, hub = s.source === 'github';
  const total = hub ? T.contributions : T.commits, unit = hub ? 'contributions' : 'commits';
  const days = Object.keys(s.time.byDay).sort(), last = s.window.until && Date.parse(s.window.until) < Date.now() ? s.window.until.slice(0, 10) : new Date().toISOString().slice(0, 10), first = s.window.since.slice(0, 10);
  const span = first.slice(0, 4) === last.slice(0, 4) ? `${day(first)} to ${day(last)}, ${last.slice(0, 4)}` : `${day(first)}, ${first.slice(0, 4)} to ${day(last)}, ${last.slice(0, 4)}`;
  const name = hub ? s.repo : s.repo.split('/').pop(), src = `${hub ? 'GitHub contributions calendar' : 'git log'} of ${tail(s.repo, 45)}, ${span}`;
  const git = extra => cut(`${src}${extra ? `, ${extra}` : ''}`, 110);
  const year = +days.at(-1).slice(0, 4), inYear = days.filter(d => d.startsWith(`${year}-`));
  const busiest = days.reduce((a, d) => s.time.byDay[d] > s.time.byDay[a] ? d : a, days[0]);
  const slides = [];
  const add = (on, slide) => { if (on) slides.push(slide); };

  add(true, { type: 'statement', title: `${n(total)} ${unit}. *One story.*`, note: it ? `Everything ${cut(name, 40)} went through, read back from its own history.` : `Everything ${you ? 'you' : 'they'} shipped, read back from the record.` });
  add(s.firstCommit?.subject, { type: 'quote', kicker: 'Where it started', title: s.firstCommit ? `${day(s.firstCommit.iso)}. The first commit in this story:` : '', text: cut(s.firstCommit?.subject || '', 220), source: git() });
  add(true, { type: 'calendar', kicker: 'Showing up', title: `Active on *${inYear.length}* ${inYear.length === 1 ? 'day' : 'days'} in ${year}.`, year, days: s.time.byDay, ...(T.longestStreak > 1 && { note: `Longest streak: ${T.longestStreak} days in a row, ending ${day(T.streakEnd)}.` }), source: git() });
  const decoys = [nice(total * .4), nice(total * 2.5)];
  add(total >= 20, { type: 'quiz', kicker: 'Quick game', title: `How many ${unit} ${it ? 'landed' : `did ${you ? 'you' : 'they'} make`}?`, answer: total, decoys, right: 'Nailed it.', wrong: 'Not quite. Here is the real number.' });
  add(true, { type: 'number', kicker: 'The total', before: it ? 'It took' : `${They} made`, value: total, after: `${total === 1 ? unit.slice(0, -1) : unit}.`, note: `That's ${(total / T.activeDays).toFixed(1)} for every active day.${hub ? ' Commits, pull requests, issues and reviews all count.' : ''}`, source: git(hub ? '' : 'merges not counted') });
  const months = Object.entries(s.time.byMonth).sort(([a], [b]) => a < b ? -1 : 1).slice(-24);
  add(months.length >= 3, { type: 'columns', kicker: 'Month by month', title: `The peak was *${months.length && MONTHS[+months.reduce((a, b) => b[1] > a[1] ? b : a)[0].slice(5) - 1]}*.`, items: months.map(([k, value]) => ({ name: MONTHS[+k.slice(5) - 1] + (months.length > 12 ? k.slice(2, 4) : ''), value })), source: git() });
  add(s.time.byHour.some(Boolean), { type: 'clock', kicker: 'The commit clock', title: `Peak hour: *${s.derived.busiestHourLabel}*.`, hours: s.time.byHour, note: `${s.derived.lateNightShare}% landed between 10 PM and 4 AM.`, source: git('author local time') });
  add(true, { type: 'columns', kicker: 'The power day', title: `*${s.time.busiestWeekdayName}* did the heavy lifting.`, items: DAYS.map((d, i) => ({ name: d, value: s.time.byWeekday[i] })), source: git() });
  add(T.linesAdded || T.linesDeleted, { type: 'tiles', kicker: 'Lines of code', title: T.linesDeleted > T.linesAdded ? 'More went *out* than in.' : 'Lines in, lines *out*.', items: [{ value: `+${n(T.linesAdded)}`, label: 'lines added' }, { value: `-${n(T.linesDeleted)}`, label: 'lines deleted' }], note: `Net: ${T.net >= 0 ? '+' : '-'}${n(Math.abs(T.net))} lines.`, source: git('lockfiles left out') });
  const allLines = s.topLanguages.reduce((a, l) => a + l.lines, 0), share = l => { const p = Math.round(l.lines / allLines * 100); return p ? `${p}%` : '<1%'; };
  const langs = s.topLanguages.slice(0, 6).filter(l => l.lines > 0);
  add(langs.length >= 2, { type: 'split', kicker: 'Languages', title: `*${langs[0]?.name}* on top.`, items: langs.map(l => ({ name: cut(l.name, 24), value: l.lines, display: share(l) })), source: hub ? cut('GitHub, size of the repos committed to, not only this person\'s code', 110) : git('lines changed, top 6') });
  const files = s.topFiles.slice(0, 5);
  add(files.length >= 2, { type: 'ranking', kicker: 'On repeat', title: 'The most-played *files*.', items: files.map(f => ({ name: tail(f.file.split('/').pop(), 40), detail: tail(`${f.file.includes('/') ? path.posix.dirname(f.file) : 'top level'} · ${n(f.commits)} commits`, 60) })), source: git() });
  const repos = (s.topRepos || []).slice(0, 5);
  add(repos.length >= 2, { type: 'ranking', kicker: 'On repeat', title: 'The most-played *repos*.', items: repos.map(r => ({ name: tail(r.name, 40), detail: `${n(r.commits)} commits` })), ...(s.privateRepos && { note: `Plus ${s.privateRepos} private ones, kept private.` }), source: git() });
  const crew = it ? (s.topContributors || []).slice(0, 5) : [];
  add(crew.length >= 2, { type: 'ranking', kicker: 'The band', title: 'Who wrote the most *commits*.', items: crew.map(p => ({ name: cut(p.name, 40), detail: `${n(p.commits)} commits` })), note: `${n(s.distinctAuthors)} people in all, bots not counted.`, source: git('by author') });
  const words = s.messages.topWords.slice(0, 6);
  add(words.length >= 3, { type: 'bars', kicker: 'Commit message vibes', title: `The word of the year: *${cut(words[0]?.word || '', 30)}*.`, items: words.map(w => ({ name: cut(w.word, 24), value: w.n })), source: git('words in commit subjects') });
  const c = s.messages.counters, bits = [
    { value: s.time.byDay[busiest], label: `${unit} on ${day(busiest)}, the busiest day` },
    c.fix > 0 && { value: c.fix, label: 'commits that said "fix"' }, c.revert > 0 && { value: c.revert, label: 'commits that said "revert"' }, c.wip > 0 && { value: c.wip, label: 'commits that said "wip"' },
    c.oops > 0 && { value: c.oops, label: 'commits that said "oops"', note: 'It happens.' }, s.messages.emojiCount > 0 && { value: s.messages.emojiCount, label: 'emoji in commit messages' }, s.botCommits > 0 && { value: s.botCommits, label: 'commits by bots' },
  ].filter(Boolean).slice(0, 6);
  add(bits.length >= 2, { type: 'tiles', kicker: 'The receipts', title: 'The little things got counted too.', items: bits, source: git() });

  const p = s.persona, d = s.derived, badge = p.rarity === 'common' ? undefined : p.rarity[0].toUpperCase() + p.rarity.slice(1);
  const traits = [s.time.byHour.some(Boolean) && ['Late night', d.lateNightShare], ['Weekends', d.weekendShare], T.linesAdded + T.linesDeleted > 0 && ['Deletions', d.deleteRatio], c.fix > 0 && ['Fixes', Math.round(c.fix / total * 100)], hub && langs.length && [cut(langs[0].name, 14), d.topLangShare]].filter(Boolean).map(([name, value]) => ({ name, value }));
  slides.push({ type: 'statement', tease: true, title: 'One more thing.', note: `${it ? 'This repo has' : you ? 'You have' : 'They have'} a personality.` });
  slides.push({ type: 'persona', kicker: `The ${it ? 'repo' : 'developer'} personality`, name: p.title, ...(badge && { badge }), tagline: say(p.tagline), text: `${say(p.evidence)} Runner-up: ${p.runnerUp.title}.`, ...(traits.length >= 2 && { traits: traits.slice(0, 4) }), source: badge ? `Our scoring rules on the same data. "${badge}" is a fixed cut-off, not a ranking` : 'Our scoring rules on the same data' });

  const cols = [langs.length && { title: 'Top languages', items: langs.slice(0, 3).map(l => l.name) }, repos.length ? { title: 'Top repos', items: repos.slice(0, 3).map(r => cut(r.name.split('/').pop(), 40)) } : crew.length >= 2 ? { title: 'Top contributors', items: crew.slice(0, 3).map(x => cut(x.name, 40)) } : words.length >= 3 && { title: 'Top words', items: words.slice(0, 3).map(w => cut(w.word, 40)) }].filter(Boolean);
  if (!cols.length) cols.push({ title: 'Power day', items: [s.time.busiestWeekdayName] });
  return {
    title: `${cut(anon ? cap(name) : name, 34)} *Wrapped*`, period: span, intro: `${it ? `The story of ${cut(name, 40)}` : you ? 'Your year in code' : `The code story of ${cut(name, 40)}`}, told from ${hub ? 'the GitHub contributions calendar' : 'the git log'}.`,
    slides,
    card: { title: [cut(anon ? cap(name) : name, 22), 'wrapped'], panel: { label: `The ${it ? 'repo' : 'developer'} personality`, name: p.title, line: cut(say(p.tagline), 60) }, columns: cols,
      stats: [{ value: total, label: unit }, { value: T.activeDays, label: 'active days' }, { value: T.longestStreak, label: 'day streak' }, it ? { value: s.distinctAuthors, label: 'contributors' } : T.linesAdded ? { value: `+${n(T.linesAdded)}`, label: 'lines added' } : { value: s.time.busiestWeekdayName.slice(0, 3), label: 'power day' }],
      highlight: { label: 'Busiest day', text: `${day(busiest)}: ${n(s.time.byDay[busiest])} ${s.time.byDay[busiest] === 1 ? unit.slice(0, -1) : unit}` }, footer: `Unofficial. Data: ${hub ? 'GitHub' : 'git log'}, ${day(last)}, ${last.slice(0, 4)}` },
  };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), oi = args.indexOf('--out'), out = oi >= 0 ? args.splice(oi, 2)[1] : null, file = args.find(a => !a.startsWith('--'));
  if (!file) { console.error('Usage: node story.mjs stats.json [--out story.json] [--anon]'); process.exit(2); }
  const stats = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!stats.persona) { console.error('Run persona.mjs on this file first.'); process.exit(1); }
  const dest = out || path.join(path.dirname(file), 'story.json');
  let story;
  try { story = toStory(stats, { anon: args.includes('--anon') }); } catch (e) { console.error(e.message); process.exit(1); }
  fs.writeFileSync(dest, JSON.stringify(story, null, 2));
  console.log(dest);
}
