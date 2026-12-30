#!/usr/bin/env node
// readme.mjs — insert/refresh the Wrapped block in a README between
// <!-- WRAPPED:START --> and <!-- WRAPPED:END --> markers.
// If both markers are absent, a section is appended to the end of the file.
// Any other mix (one missing, repeated, reversed) stops with an error: replacing could delete text.
//
// Usage: node readme.mjs --readme README.md --image .github/dev-wrapped.png --link https://site/u/USER
// Prints "changed" or "unchanged".

import { readFileSync, writeFileSync, existsSync } from "node:fs";

function arg(name, def = "") {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}

const readme = arg("readme", "README.md");
const image = arg("image");
const link = arg("link", image);
const alt = arg("alt", "Wrapped").replace(/[\[\]\n]/g, " ");
if (!image) { console.error("Usage: node readme.mjs --readme README.md --image card.png [--link URL] [--alt TEXT]"); process.exit(2); }
const START = "<!-- WRAPPED:START -->";
const END = "<!-- WRAPPED:END -->";

const block = `${START}
[![${alt}](${image})](${link})
${END}`;

let content = existsSync(readme) ? readFileSync(readme, "utf8") : "";
let next;

const starts = content.split(START).length - 1, ends = content.split(END).length - 1;
if (starts !== ends || starts > 1 || (starts && content.indexOf(START) > content.indexOf(END))) {
  console.error(`${readme} has a broken Wrapped block. Keep one ${START} with one ${END} after it, or delete both, then run this again. Nothing was changed.`);
  process.exit(1);
}

if (starts) {
  next = content.replace(
    new RegExp(`${START}[\\s\\S]*?${END}`),
    () => block // a function, so "$&" in a path stays literal
  );
} else {
  const sep = content.endsWith("\n") || content === "" ? "" : "\n";
  next = `${content}${sep}\n## Wrapped\n\n${block}\n`;
}

if (next === content) {
  console.log("unchanged");
} else {
  writeFileSync(readme, next);
  console.log("changed");
}
