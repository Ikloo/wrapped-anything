# Git and GitHub

Three commands take a repo or account to a complete `story.json`. Work in `~/wrapped/<slug>/`.

**A repo on disk**

```bash
node $S/scripts/git/stats.mjs --repo <path> --year 2026 --all-authors --out stats.json
node $S/scripts/git/persona.mjs stats.json
node $S/scripts/git/story.mjs stats.json
```

- Always pass a period (`--year`, or `--since` and `--until`); without one it covers the last 365 days.
- `--all-authors` tells the repo's story. Leave it out for `--mine`, which matches your Git email or name and stops if Git has no email set; use `--author <name or email part>` for one person.
- `--anon` on `story.mjs` drops names, handles, repo and file names, and commit text. `stats.json` still holds them, so don't share that file.

**A repo on GitHub:** clone it to a temporary folder first with `git clone --single-branch <url>`, then as above. For a very large repo use `--filter=blob:none --no-checkout` and add `--no-lines`: no line, language or file slides, but it stays fast. A `--shallow-since` clone inflates line counts, because its oldest commit looks like the whole repo being added.

**A GitHub account:** `node $S/scripts/git/github.mjs --user <login> --year 2026 --out stats.json`, then `persona.mjs` and `story.mjs`. Needs `gh` logged in, and covers at most one year. The calendar counts contributions (commits, pull requests, issues and reviews), so call them that. No hours, lines or messages. Private repos appear only as a count.

**Then improve the draft.** It is correct but plain:

- Add what the log can't know: releases, the milestone of the year, downloads (npm, PyPI), merged PRs. Each with its own `source`.
- Rewrite titles around what stands out in these numbers, and cut slides that say nothing (a language split that is 99% one language).
- Check `topContributors` for one person under two names.
- Keep the persona name and badge the rules gave.

Counting rules, for `source` lines and questions: merges are not counted; hours, days and the period are on each author's own clock, by the date the work was written, not when it was rebased; lockfiles are left out of line counts; Markdown and data formats are not languages; bots are counted in commits but not among people.
