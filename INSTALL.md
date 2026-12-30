# How to install Wrapped Anything

The plugin is called `wrapped-anything`. The skill inside it, and so the command, is `wrapped`.

You need [Node](https://nodejs.org) 18 or newer. Two things are optional:

- Chrome, Edge or Chromium, to save images from the command line
- The [GitHub CLI](https://cli.github.com), signed in, for stories about a GitHub account

Tested in Claude Code and Codex. The ChatGPT and Cursor steps follow their official guides and haven't been tried yet. If one fails, please open an issue.

## Claude Code, as a plugin

```bash
claude plugin marketplace add Ikloo/wrapped-anything
claude plugin install wrapped-anything@wrapped-anything
```

Start a new session. The command is `/wrapped-anything:wrapped`, or ask in plain words: "make a wrapped of this repo".

**Update**

```bash
claude plugin marketplace update wrapped-anything
claude plugin update wrapped-anything@wrapped-anything
```

**Uninstall**

```bash
claude plugin uninstall wrapped-anything
claude plugin marketplace remove wrapped-anything
```

## Claude Code, as a skill

This gives you the shorter `/wrapped` command.

```bash
git clone https://github.com/Ikloo/wrapped-anything.git
mkdir -p ~/.claude/skills
cp -R wrapped-anything/skills/wrapped ~/.claude/skills/
```

To update, run `git pull` in the clone and copy again. To uninstall, delete `~/.claude/skills/wrapped`.

## Codex

```bash
codex plugin marketplace add Ikloo/wrapped-anything
codex plugin add wrapped-anything@wrapped-anything
```

Start a new session and type `$wrapped`, or pick it from `/skills`.

- Update: `codex plugin marketplace upgrade wrapped-anything`, then `codex plugin add wrapped-anything@wrapped-anything`
- Uninstall: `codex plugin remove wrapped-anything@wrapped-anything`, then `codex plugin marketplace remove wrapped-anything`

Codex runs commands in a sandbox. It may ask before it saves to `~/wrapped`, goes online or opens Chrome.

## ChatGPT

**Desktop app.** Run the two Codex commands above and restart the app. Wrapped Anything then has its own section under **Plugins**. Type `@wrapped` to use it.

**Web, as an uploaded skill.** This needs a Business, Enterprise, Healthcare or Edu plan that allows uploads. Make a zip of the skill:

```bash
git clone https://github.com/Ikloo/wrapped-anything.git
cd wrapped-anything
git archive --format=zip --prefix=wrapped/ -o wrapped-skill.zip HEAD:skills/wrapped
```

In ChatGPT, go to **Plugins**, **Skills**, **Add**, **Upload from your computer**, and choose `wrapped-skill.zip`. Upload the data you want a story about too: ChatGPT on the web can't see your files or local repos.

## Cursor

```bash
git clone https://github.com/Ikloo/wrapped-anything.git ~/.cursor/plugins/local/wrapped-anything
```

Run **Developer: Reload Window**, then check that Wrapped Anything is listed under **Customize**. Type `/wrapped` in the chat. On an Enterprise plan, an admin has to allow local plugins first.

To update, run `git pull` in that folder. To uninstall, delete it.

A team admin can instead import `https://github.com/Ikloo/wrapped-anything` as a team marketplace.

## Other agents

```bash
npx skills add Ikloo/wrapped-anything
```

The [skills installer](https://github.com/vercel-labs/skills) puts the files where your agent looks for them. It also works for Codex and Cursor if you only want the skill.

## Check it works

Ask for something small, using your app's form of the command (`$wrapped` in Codex, `@wrapped` in ChatGPT):

```text
/wrapped scan honojs/hono
```

You should get a short list of what could be shown, and no page yet.
