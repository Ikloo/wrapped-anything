<h1 align="center">
  <img src="./logo.svg" alt="Wrapped Anything" width="480" />
</h1>
<p align="center">
  <strong>A year-in-review story about anything. Not just your music.</strong>
</p>
<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Ikloo/wrapped-anything?style=flat" alt="License"></a>
  <a href="https://github.com/Ikloo/wrapped-anything/actions/workflows/test.yml"><img src="https://github.com/Ikloo/wrapped-anything/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
</p>

![Every slide of a sample story about a made-up bakery](assets/slides.jpg)

## Install

Copy/paste into Claude Code, Codex or Cursor:

```text
Install the wrapped skill from https://github.com/Ikloo/wrapped-anything, refer to the repo's AGENTS.md for instructions.
```

Or install it yourself:

| App | Install | Then type |
|---|---|---|
| Claude Code | `claude plugin marketplace add Ikloo/wrapped-anything`<br>`claude plugin install wrapped-anything@wrapped-anything` | `/wrapped-anything:wrapped` |
| Codex | `codex plugin marketplace add Ikloo/wrapped-anything`<br>`codex plugin add wrapped-anything@wrapped-anything` | `$wrapped` |
| ChatGPT | [Desktop app or web upload](INSTALL.md#chatgpt) | `@wrapped` |
| Cursor | [Clone into the plugins folder](INSTALL.md#cursor) | `/wrapped` |
| Other agents | `npx skills add Ikloo/wrapped-anything` | depends on the agent |

You need [Node](https://nodejs.org) 18 or newer. ChatGPT and Cursor haven't been tried yet. Updating, uninstalling and the short `/wrapped` command for Claude Code are in the [install guide](INSTALL.md).

## What it does

Name a subject: a repo, a GitHub account, a package, a company, a YouTube channel, a spreadsheet, or your own activity. Your agent finds out what its data can show, checks the figures, and builds an animated story with music, a quiz, a personality and a card to share.

You get one HTML file that works offline.

## Commands

Plain words work too: "make a wrapped of this repo", "make it darker". The table uses `/wrapped`; swap in the form your app uses, from the [install table](#install).

| Command | What it does |
|---|---|
| `/wrapped <anything>` | Builds the full story |
| `/wrapped scan <anything>` | Only tells you what could be shown |
| `/wrapped themes` | Shows your story in every theme so you can pick |
| `/wrapped restyle <theme>` | Changes the look, including to your own brand |
| `/wrapped refresh` | Updates the numbers to today |
| `/wrapped card` | Saves tall (1080×1920) and wide (1200×630) images |
| `/wrapped readme <file>` | Puts the card in a README |
| `/wrapped pack` | Packs the skill as a plugin |

| Option | What it does |
|---|---|
| `--year`, `--since`, `--until` | Sets the period |
| `--theme <name>` | Sets the theme |
| `--length short\|full` | 6 to 9 slides, or 10 to 16 |
| `--tone warm\|dry\|roast` | Sets the voice |
| `--mine`, `--author <name>` | Git: only your commits, or one person's |
| `--anon` | Leaves out names, handles, file names and commit text |

```text
/wrapped honojs/hono --year 2026
/wrapped scan ./sales.csv
/wrapped my GitHub year --tone roast
```

Stories are saved in `~/wrapped/`. In a story, tap or use the arrow keys to move, press `p` to pause and `m` to mute.

## The rules

Full text in [SKILL.md](./skills/wrapped/SKILL.md).

1. Every figure names its source.
2. Totals come from a script, not from memory.
3. If the data can't support a slide, the slide is left out.
4. The personality follows fixed rules, so the same data gives the same answer.
5. Bots are counted separately from people.
6. Private people get a story only from data you supply.
7. Every slide is looked at before you get it.

## Themes

`paper`, `midnight`, `synthwave`, `terminal`, `editorial`, `bubblegum` and `sunset`, or a [small JSON file](./skills/wrapped/references/themes.md) with your brand's colours and fonts.

![The sample story in all seven themes](assets/themes.jpg)

## Privacy

The finished page loads nothing from the internet and has no tracking. Your agent reads the data it needs to write the story, and a story can contain private details, so look through it before you share it.

## Tune it

Fork, edit `skills/wrapped/SKILL.md`, then swap your copy in. In Claude Code:

```bash
claude plugin uninstall wrapped-anything            # drop this copy first:
claude plugin marketplace remove wrapped-anything   # fork and original share both names
claude plugin marketplace add <your-username>/wrapped-anything
claude plugin install wrapped-anything@wrapped-anything
```

## Inspired by

[Spotify Wrapped](https://www.spotify.com/wrapped/) and [claude-wrapped](https://github.com/nateherkai/claude-wrapped). Not affiliated with Spotify.

## Contributing

Themes, slide types, data sources and fixes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

[MIT](LICENSE). The bundled fonts are under the SIL Open Font License.

Star ⭐ if your spreadsheet turned out to have a personality.
