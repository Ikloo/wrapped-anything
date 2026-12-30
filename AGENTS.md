# Agent guide

The map for agents installing or changing Wrapped Anything. The repo and plugin are named `wrapped-anything`; the skill, its folder and its command are named `wrapped`. The skill's own behaviour is in `skills/wrapped/SKILL.md`.

## Installing for a user

1. Follow the section of [INSTALL.md](INSTALL.md) that matches the agent you run in. In Claude Code, use the plugin unless the user wants the short `/wrapped` command.
2. If a `wrapped` skill, or a `wrapped` or `wrapped-anything` plugin, is already installed, ask before replacing it.
3. Check that `node --version` is 18 or newer. Say so if it isn't; don't install Node unasked.
4. Tell the user to start a new session, and which command they now have.

## Repository map

| Area | Location |
|---|---|
| Skill instructions, the source of truth | `skills/wrapped/SKILL.md`, `skills/wrapped/references/` |
| Story player | `skills/wrapped/assets/template.html` |
| Sample story, using every slide type | `skills/wrapped/assets/example.json` |
| Story checks and page builder | `skills/wrapped/scripts/build.mjs` |
| Themes | `skills/wrapped/scripts/themes.mjs` |
| Images, previews, README card, packing | `export.mjs`, `preview.mjs`, `readme.mjs`, `pack.mjs` in `skills/wrapped/scripts/` |
| Git and GitHub statistics, personality, draft story | `skills/wrapped/scripts/git/` |
| Claude Code plugin and marketplace | `.claude-plugin/` |
| Plugin for Codex, ChatGPT and Cursor | `plugin.json` |
| Codex and ChatGPT marketplace | `.agents/plugins/marketplace.json` |
| Images for the README | `assets/` |

## Checks

```bash
node --test skills/wrapped/scripts/build.test.mjs skills/wrapped/scripts/git/git.test.mjs tests/manifests.test.mjs
claude plugin validate .
```

A new version goes in both `plugin.json` and `.claude-plugin/plugin.json`; the tests check that they match.

After a change to the player or a theme, also build the sample and look at every slide:

```bash
mkdir -p /tmp/wrapped-sample && cp skills/wrapped/assets/example.json /tmp/wrapped-sample/story.json
node skills/wrapped/scripts/build.mjs /tmp/wrapped-sample/story.json --no-open
node skills/wrapped/scripts/export.mjs /tmp/wrapped-sample/wrapped.html sheet wide
```
