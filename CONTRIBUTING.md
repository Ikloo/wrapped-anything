# Contributing to Wrapped Anything

Themes, slide types, data sources and fixes are welcome, from people and from coding agents. For a big change, open an issue first.

## Ground rules

- One change per pull request. Say what changed, why, and how you checked it.
- No dependencies. The scripts use Node's standard library only.
- The finished page must load nothing from the internet.
- Text from commits, files or web pages must be escaped before it reaches the page.
- Every slide with a figure keeps its `source`.
- Use made-up data in samples and tests, never a real person's.
- If an agent did most of the work, say which one, and read the diff yourself before you send it.

## Checks

Run the commands in [AGENTS.md](AGENTS.md#checks). For a change people can see, add a before and after image.

## Adding a theme

Add it to `skills/wrapped/scripts/themes.mjs`, then to the lists in `SKILL.md` and `README.md`. The tests check its contrast: 4.5:1 for text and 3:1 for accents.
