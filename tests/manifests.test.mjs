// node --test tests/manifests.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = f => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));

test('every platform manifest describes the same plugin', () => {
  const open = read('plugin.json'), claude = read('.claude-plugin/plugin.json');
  for (const k of ['name', 'version', 'description', 'license', 'repository']) assert.equal(open[k], claude[k], k);
  for (const f of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) assert.equal(read(f).plugins[0].name, open.name, f);
});

test('the icon the manifest points to exists', () => {
  const { logo, composerIcon } = read('plugin.json').extensions['com.openai'].interface;
  for (const f of [logo, composerIcon]) assert.ok(fs.existsSync(new URL(f, root)), f);
});
