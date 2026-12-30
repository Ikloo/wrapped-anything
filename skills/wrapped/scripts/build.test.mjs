// node --test build.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate, render } from './build.mjs';
import { THEMES, themeErrors, loadTheme } from './themes.mjs';

const example = () => JSON.parse(fs.readFileSync(new URL('../assets/example.json', import.meta.url), 'utf8'));

test('example is valid', () => assert.deepEqual(validate(example()), []));

test('a fact without a source is rejected', () => {
  const s = example(); delete s.slides.find(x => x.type === 'number').source;
  assert.match(validate(s).join(), /\(number\): "source"/);
});

test('bad shapes are reported, not thrown', () => {
  for (const bad of [null, [], {}, { slides: [null, { type: 'toString' }, { type: 'bars', items: [null] }] }]) assert.ok(validate(bad).length);
});

test('hostile text stays inert data and round-trips', () => {
  const s = example(); s.slides[0].title = `</script><script>alert(1)</script> $& $'`;
  const html = render(s);
  assert.ok(!html.includes('<script>alert(1)'));
  assert.deepEqual(JSON.parse(html.match(/type="application\/json">(.*)<\/script>/)[1]), s);
});

test('built-in themes are readable', () => { for (const [n, t] of Object.entries(THEMES)) assert.deepEqual(themeErrors(t), [], n); });

test('a bad brand theme is rejected with reasons', () => {
  const bad = { display: 'x;}</style>', palettes: { a: ['#ffffff', '#eeeeee', '#ffffff', '#000000', '#000000'], b: ['red'] } };
  assert.equal(themeErrors(bad).length, 5);
  assert.throws(() => loadTheme('nope'), /Unknown theme/);
});

test('page makes no outside request', () => assert.doesNotMatch(render(example()), /(src|href)="https?:|url\(https?:/));

test('the documented brand theme works', () => {
  const doc = fs.readFileSync(new URL('../references/themes.md', import.meta.url), 'utf8');
  assert.deepEqual(themeErrors(JSON.parse(doc.match(/```json\n([\s\S]*?)```/)[1])), []);
});

test('SKILL.md header is strict YAML, so installers other than Claude Code can read it', () => {
  const head = fs.readFileSync(new URL('../SKILL.md', import.meta.url), 'utf8').split('---')[1].trim().split('\n');
  for (const line of head) assert.match(line, /^[\w-]+: ([\w-]+|'([^']|'')*')$/);
});
