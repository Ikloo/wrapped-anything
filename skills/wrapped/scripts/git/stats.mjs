#!/usr/bin/env node
// stats.mjs — parse `git log` into a stats.json.
//
// Local-only: shells out to `git`, never touches the network.
// Usage:
//   node stats.mjs [--repo PATH] [--since ISO|--year YYYY] [--until ISO]
//                              [--author EMAIL|SUBSTR] [--all-authors] [--no-lines] [--out FILE]
//
// --no-lines skips line, language and file counts, so a --filter=blob:none clone stays fast.
// Defaults: the repo in CWD, the last 365 days, commits authored by your
// configured git email (`git config user.email`). Writes stats to --out
// (default ./stats.json) and prints the path.

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";

const US = "\x1f"; // field separator
const RS = "\x1e"; // record separator

function parseArgs(argv) {
  const args = { allAuthors: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--repo") args.repo = next();
    else if (a === "--since") args.since = next();
    else if (a === "--until") args.until = next();
    else if (a === "--year") args.year = next();
    else if (a === "--author") args.author = next();
    else if (a === "--all-authors" || a === "--all") args.allAuthors = true;
    else if (a === "--no-lines") args.noLines = true;
    else if (a === "--out") args.out = next();
    else if (a === "--help" || a === "-h") args.help = true;
  }
  return args;
}

function git(cwd, gitArgs) {
  return execFileSync("git", gitArgs, {
    cwd,
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 256,
    stdio: ["ignore", "pipe", "pipe"], // capture stderr instead of leaking it
  });
}

function tryGit(cwd, gitArgs, fallback = "") {
  try {
    return git(cwd, gitArgs);
  } catch {
    return fallback;
  }
}

// extension -> display language
const LANG = {
  js: "JavaScript", jsx: "JavaScript", mjs: "JavaScript", cjs: "JavaScript",
  ts: "TypeScript", tsx: "TypeScript",
  py: "Python", rb: "Ruby", go: "Go", rs: "Rust", java: "Java",
  kt: "Kotlin", swift: "Swift", c: "C", h: "C", cc: "C++", cpp: "C++",
  cxx: "C++", hpp: "C++", cs: "C#", php: "PHP", scala: "Scala",
  sh: "Shell", bash: "Shell", zsh: "Shell", fish: "Shell",
  html: "HTML", css: "CSS", scss: "SCSS", sass: "Sass", less: "Less",
  vue: "Vue", svelte: "Svelte", astro: "Astro",
  sql: "SQL", graphql: "GraphQL", gql: "GraphQL", proto: "Protobuf",
  lua: "Lua", r: "R", dart: "Dart", ex: "Elixir", exs: "Elixir",
  erl: "Erlang", clj: "Clojure", hs: "Haskell", ml: "OCaml", nim: "Nim",
  zig: "Zig", pl: "Perl", elm: "Elm", tf: "Terraform", dockerfile: "Docker",
};

// generated: they would swamp every line count
const LOCKFILE = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|Cargo\.lock|poetry\.lock|uv\.lock|Gemfile\.lock|composer\.lock|go\.sum|deno\.lock)$/;
const BOT = /\[bot\]|^(dependabot|renovate|github-actions)\b/i;

// A window edge. Without a time zone it is read on each author's own clock, like the rest of the story.
function edge(value, end) {
  const v = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T${end ? "23:59:59" : "00:00:00"}` : value;
  const ms = Date.parse(v);
  if (Number.isNaN(ms)) {
    console.error(`Can't read the date "${value}". Use YYYY-MM-DD.`);
    process.exit(1);
  }
  const local = /^\d{4}-\d{2}-\d{2}T[\d:]+$/.test(v);
  return { ms, compare: (iso) => (local ? iso.slice(0, v.length).localeCompare(v) : Date.parse(iso) - ms) };
}

const STOPWORDS = new Set(
  ("the a an and or but to of in on for with at by from up off this that " +
    "is are was were be been it its as into add adds added update updates " +
    "updated change changes changed make makes made use uses used new now " +
    "merge commit fork pull request " +
    "via not no do does done so if then than when while we i you").split(" ")
);

function extOf(file) {
  const base = path.basename(file).toLowerCase();
  if (base === "dockerfile") return "dockerfile";
  if (base === "makefile") return "makefile";
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot + 1);
}

// Count grapheme-ish emoji presence in a string.
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu;

function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    console.log("Usage: node stats.mjs [--repo PATH] [--since ISO|--year YYYY] [--until ISO] [--author X] [--all-authors] [--out FILE]");
    return;
  }

  const repo = args.repo || process.cwd();

  // Verify it's a git repo.
  const toplevel = tryGit(repo, ["rev-parse", "--show-toplevel"]).trim();
  if (!toplevel) {
    console.error(`Not a git repository: ${repo}`);
    process.exit(1);
  }

  // Date window.
  let since = args.since;
  let until = args.until;
  if (args.year) {
    since = `${args.year}-01-01`;
    until = `${args.year}-12-31`;
  }
  if (!since) {
    const d = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    since = d.toISOString();
  }

  const from = edge(since, false), to = until ? edge(until, true) : null;

  // Who is "me"?
  const myEmail = tryGit(repo, ["config", "user.email"]).trim().toLowerCase();
  const myName = tryGit(repo, ["config", "user.name"]).trim().toLowerCase();
  const authorFilter = args.author ? args.author.toLowerCase() : null;

  if (!authorFilter && !args.allAuthors && !myEmail) {
    console.error("Git doesn't know your email here, so your commits can't be told apart. Use --author <name or email>, or --all-authors for everyone.");
    process.exit(2);
  }

  const logArgs = [
    "log",
    "-z", // file names arrive exactly as they are, never quoted
    "--no-merges",
    // Git filters on commit date, the story uses author date. A rebase only moves the commit date later,
    // so git gets the lower edge (with slack for time zones) and the upper edge is checked below.
    `--since=${new Date(from.ms - 2 * 86400000).toISOString()}`,
    ...(args.noLines ? [] : ["--numstat"]),
    `--pretty=format:${RS}HDR${US}%H${US}%an${US}%ae${US}%aI${US}%s`,
  ];
  let raw;
  try {
    raw = git(repo, logArgs);
  } catch (e) {
    console.error(`git log failed: ${e.stderr || e.message}`);
    process.exit(1);
  }
  const records = raw.split(`${RS}HDR${US}`).slice(1);

  // Aggregates.
  let totalCommits = 0;
  let linesAdded = 0;
  let linesDeleted = 0;
  const days = new Set();
  const byHour = new Array(24).fill(0);
  const byWeekday = new Array(7).fill(0); // 0 = Sunday
  const byMonth = {};
  const langs = Object.create(null); // lang -> {lines, files}
  const fileTouch = Object.create(null); // path -> commits count
  const words = Object.create(null); // a commit can say "constructor"
  const byDay = {};
  const people = Object.create(null);
  let botCommits = 0;
  let emojiCount = 0;
  const counters = { fix: 0, oops: 0, revert: 0, wtf: 0, hack: 0, todo: 0, wip: 0 };
  let longest = { len: 0, subject: "" };
  let shortest = { len: Infinity, subject: "" };
  let subjectLenSum = 0;
  let firstCommit = null;
  let lastCommit = null;
  const authorsSeen = new Set();
  let otherEmail = 0; // yours by name, from an email git isn't set to now

  for (const rec of records) {
    // "header\nadded\tdeleted\tpath\0..." with a rename as "added\tdeleted\t\0old\0new\0"
    const [header] = rec.split(/[\n\0]/, 1);
    const changes = rec.slice(header.length + 1).split("\0");
    const [hash, an, ae, iso, ...subjParts] = header.split(US);
    const subject = subjParts.join(US) || "";

    const email = (ae || "").toLowerCase();
    const name = (an || "").toLowerCase();

    // Author filtering.
    if (authorFilter) {
      if (!email.includes(authorFilter) && !name.includes(authorFilter)) continue;
    } else if (!args.allAuthors) {
      if (email !== myEmail && name !== myName) continue;
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()) || from.compare(iso) < 0 || (to && to.compare(iso) > 0)) continue;
    if (!authorFilter && !args.allAuthors && email !== myEmail) otherEmail++;
    if (BOT.test(an) || BOT.test(ae)) botCommits++;
    else {
      authorsSeen.add(email || name);
      people[an] = (people[an] || 0) + 1;
    }

    totalCommits++;

    // The author's own clock, read from the ISO string: Date getters would use this machine's zone.
    const ymd = iso.slice(0, 10);
    byHour[Number(iso.slice(11, 13))]++;
    byWeekday[new Date(`${ymd}T00:00:00Z`).getUTCDay()]++;
    byDay[ymd] = (byDay[ymd] || 0) + 1;
    const ym = iso.slice(0, 7);
    days.add(ymd);
    byMonth[ym] = (byMonth[ym] || 0) + 1;

    if (!firstCommit || date < new Date(firstCommit.iso)) firstCommit = { iso, subject, hash };
    if (!lastCommit || date > new Date(lastCommit.iso)) lastCommit = { iso, subject, hash };

    // Message vibes.
    const len = subject.length;
    subjectLenSum += len;
    if (len > longest.len) longest = { len, subject };
    if (len > 0 && len < shortest.len) shortest = { len, subject };
    const em = subject.match(EMOJI_RE);
    if (em) emojiCount += em.length;
    const lower = subject.toLowerCase();
    for (const k of Object.keys(counters)) {
      if (new RegExp(`\\b${k}\\b`).test(lower)) counters[k]++;
    }
    for (const w of lower.replace(/[^a-z0-9\s]/g, " ").split(/\s+/)) {
      if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
      words[w] = (words[w] || 0) + 1;
    }

    // numstat lines.
    for (let i = 0; i < changes.length; i++) {
      const m = changes[i].match(/^(\d+|-)\t(\d+|-)\t([^]*)$/);
      if (!m) continue;
      const [, addS, delS] = m;
      const file = m[3] || changes[(i += 2)];
      if (LOCKFILE.test(file)) continue;
      const add = addS === "-" ? 0 : parseInt(addS, 10) || 0;
      const del = delS === "-" ? 0 : parseInt(delS, 10) || 0;
      linesAdded += add;
      linesDeleted += del;
      fileTouch[file] = (fileTouch[file] || 0) + 1;
      const ext = extOf(file);
      const lang = LANG[ext];
      if (lang) {
        langs[lang] = langs[lang] || { lines: 0, files: new Set() };
        langs[lang].lines += add + del;
        langs[lang].files.add(file);
      }
    }
  }

  if (totalCommits === 0) {
    console.error(
      "No commits found for the selected window/author. " +
        "Try --all-authors, a wider --since, or --author <substr>."
    );
    process.exit(2);
  }

  if (otherEmail) console.error(`Note: ${otherEmail} commit(s) use your name with a different email. If they aren't yours, use --author <email>.`);

  // Streaks (consecutive calendar days).
  const sortedDays = [...days].sort();
  let longestStreak = 1;
  let streakEnd = sortedDays[0];
  let streak = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = new Date(sortedDays[i - 1] + "T00:00:00Z");
    const cur = new Date(sortedDays[i] + "T00:00:00Z");
    const diff = Math.round((cur - prev) / 86400000);
    if (diff === 1) streak++;
    else streak = 1;
    if (streak > longestStreak) {
      longestStreak = streak;
      streakEnd = sortedDays[i];
    }
  }

  const busiestHour = byHour.indexOf(Math.max(...byHour));
  const busiestWeekday = byWeekday.indexOf(Math.max(...byWeekday));

  const topLanguages = Object.entries(langs)
    .map(([name, v]) => ({ name, lines: v.lines, files: v.files.size }))
    .sort((a, b) => b.lines - a.lines)
    .slice(0, 8);

  const topFiles = Object.entries(fileTouch)
    .map(([file, commits]) => ({ file, commits }))
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 10);

  const topWords = Object.entries(words)
    .map(([word, n]) => ({ word, n }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 12);

  // Repo name from remote, else folder name.
  let repoName = path.basename(toplevel);
  const remote = tryGit(repo, ["remote", "get-url", "origin"]).trim();
  if (remote) {
    const m = remote.match(/[/:]([^/]+\/[^/]+?)(?:\.git)?$/);
    if (m) repoName = m[1];
  }

  const stats = {
    schema: "dev-wrapped/1",
    source: "git",
    repo: repoName,
    // who the story talks to: you, a named author, or the repo itself
    voice: args.allAuthors ? "it" : authorFilter && !myEmail.includes(authorFilter) && !myName.includes(authorFilter) ? "they" : "you",
    window: { since, until: until || null },
    authorMode: authorFilter
      ? `author~=${authorFilter}`
      : args.allAuthors
      ? "all-authors"
      : "me",
    distinctAuthors: authorsSeen.size,
    botCommits,
    topContributors: Object.entries(people).map(([name, commits]) => ({ name, commits })).sort((a, b) => b.commits - a.commits).slice(0, 10),
    totals: {
      commits: totalCommits,
      activeDays: days.size,
      longestStreak,
      streakEnd,
      linesAdded,
      linesDeleted,
      net: linesAdded - linesDeleted,
    },
    time: {
      byDay,
      byHour,
      byWeekday,
      byMonth,
      busiestHour,
      busiestWeekday,
      busiestWeekdayName: [
        "Sunday", "Monday", "Tuesday", "Wednesday",
        "Thursday", "Friday", "Saturday",
      ][busiestWeekday],
    },
    topLanguages,
    topFiles,
    messages: {
      topWords,
      emojiCount,
      counters,
      avgLength: Math.round(subjectLenSum / totalCommits),
      longest: longest.subject,
      shortest: shortest.subject === "" ? null : shortest.subject,
    },
    firstCommit,
    lastCommit,
  };

  const out = args.out || path.join(process.cwd(), "stats.json");
  writeFileSync(out, JSON.stringify(stats, null, 2));
  console.log(out);
}

main();
