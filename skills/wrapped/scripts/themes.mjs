// A look is fonts plus a set of slide palettes. Built-in themes, and loading of a brand theme from JSON.
import fs from 'node:fs';

const BRICOLAGE = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
// palettes: name: [background, text, accent, shape 1, shape 2]. The first is the cover, `finale` holds the persona and share card.
// scale: < 1 for display fonts wider than Bricolage, so big numbers still fit.
export const THEMES = {
  paper: { display: BRICOLAGE, scale: 1, finale: 'ink', spot: '#6C4BFF', palettes: {
    cream: ['#F3EEE3', '#161412', '#C9481E', '#FFE3A6', '#FFD98A'], orange: ['#C4461C', '#FFF6EA', '#161412', '#AD3A14', '#A03310'],
    ink: ['#161412', '#F3EEE3', '#C8F43A', '#4A35A8', '#3A332D'], lime: ['#C8F43A', '#161412', '#5A38F0', '#E4FF8A', '#A3F0C4'],
    violet: ['#6040F0', '#FFF8EE', '#C8F43A', '#4B2FD6', '#5233DE'], pink: ['#FF7AB8', '#161412', '#161412', '#FF9ECB', '#FFC53D'],
    forest: ['#0F3B2D', '#A3F0C4', '#FFC53D', '#1B5A45', '#164A38'], sun: ['#FFC53D', '#161412', '#5A38F0', '#FFE08A', '#FFAE6B'],
    night: ['#1A1240', '#F3EEE3', '#FF7AB8', '#3B2A8C', '#5E2A6E'], sky: ['#55C6F5', '#161412', '#A82F0C', '#A5E2FB', '#FFF6EA'] },
    swatches: ['#161412', '#FFF6EA', '#E2653A', '#FF7AB8', '#6C4BFF', '#55C6F5', '#0F3B2D', '#FFC53D'],
    cards: [['#E2653A', '#161412', '#161412'], ['#6040F0', '#FFF8EE', '#C8F43A'], ['#161412', '#F3EEE3', '#E2653A'], ['#FF7AB8', '#161412', '#161412']] },
  midnight: { display: BRICOLAGE, scale: 1, finale: 'deep', spot: '#22D3EE', palettes: {
    deep: ['#0B0B12', '#F5F5FA', '#8F74FF', '#1F1A3D', '#12303A'], slate: ['#1A1A28', '#F5F5FA', '#22D3EE', '#2B2650', '#163C47'], indigo: ['#2A1F66', '#F5F5FA', '#5BE3F5', '#3A2C8A', '#1D3E63'], ocean: ['#0C3A46', '#F5F5FA', '#B7A6FF', '#0F5160', '#1F2F63'] },
    swatches: ['#7C5CFF', '#22D3EE', '#F5F5FA', '#3D3D5C', '#B7A6FF', '#0E7490'] },
  synthwave: { display: BRICOLAGE, scale: 1, finale: 'void', spot: '#19E3FF', palettes: {
    void: ['#16082E', '#FFE9FF', '#FF4FA7', '#3A1470', '#0D3B57'], grape: ['#2A1055', '#FFE9FF', '#19E3FF', '#441A82', '#5C1558'], magenta: ['#8A0F5C', '#FFE9FF', '#7DF1FF', '#A5176F', '#5B1A86'], blue: ['#0B2A5C', '#FFE9FF', '#FF7ABF', '#123C80', '#3A1470'] },
    swatches: ['#FF2D95', '#19E3FF', '#FFE9FF', '#7A2FF7', '#FFD319', '#0A0418'] },
  terminal: { display: MONO, scale: .78, finale: 'black', spot: '#0F5A2C', palettes: {
    black: ['#02060A', '#C6FFD0', '#36FF7A', '#0C2A18', '#0F2230'], moss: ['#0A1410', '#C6FFD0', '#9DFF5E', '#14301F', '#1E3012'], screen: ['#0B3B1E', '#D9FFE0', '#9DFF5E', '#115229', '#0A2F2B'], amber: ['#1A1204', '#FFE2A8', '#FFB000', '#33240A', '#2B1A05'] },
    swatches: ['#36FF7A', '#9DFF5E', '#FFB000', '#C6FFD0', '#0F7A3A', '#5F9C72'] },
  editorial: { display: 'Georgia, "Times New Roman", Cambria, serif', scale: .78, finale: 'press', spot: '#C0392B', palettes: {
    page: ['#F6F1E7', '#1A1714', '#B03024', '#ECE4D3', '#E6DAC2'], press: ['#1A1714', '#F6F1E7', '#E8B36A', '#2C2722', '#3A2420'], crimson: ['#9E2B20', '#FFF7EC', '#FFD9A0', '#8A2319', '#B1392D'], sand: ['#E4D8BF', '#1A1714', '#9E2B20', '#EFE6D2', '#D8C9A8'] },
    swatches: ['#1A1714', '#C0392B', '#8A6D3B', '#F6F1E7', '#5B6E5D', '#D9B26F'] },
  bubblegum: { display: BRICOLAGE, scale: 1, finale: 'plum', spot: '#3FA9FF', palettes: {
    milk: ['#FFF5FB', '#2A0F24', '#CF1874', '#FFD6EC', '#CFE8FF'], pink: ['#FF9CCB', '#2A0F24', '#2A0F24', '#FFB8DA', '#FFE3F3'], sky: ['#8CCBFF', '#2A0F24', '#8F0F52', '#B5DDFF', '#FFD6EC'], plum: ['#4A1240', '#FFF5FB', '#FF9CCB', '#66195A', '#2F2A6B'], lemon: ['#FFE97A', '#2A0F24', '#B8125F', '#FFF2AE', '#FFC9E2'] },
    swatches: ['#FF4FA3', '#3FA9FF', '#2A0F24', '#FFFFFF', '#FFD93D', '#7C5CFF'] },
  sunset: { display: BRICOLAGE, scale: 1, finale: 'dusk', spot: '#FFD166', palettes: {
    ember: ['#A8324F', '#FFF7EF', '#FFD166', '#BD4058', '#8F2A55'], dusk: ['#4F1540', '#FFF7EF', '#FF9A5C', '#6B1F55', '#7A2A3F'], gold: ['#FFC46B', '#3A0F2C', '#8F1D4C', '#FFD694', '#FFA766'], coral: ['#FF9466', '#3A0F2C', '#3A0F2C', '#FFAB84', '#FFC46B'] },
    swatches: ['#FFD166', '#FF8A3D', '#E0426B', '#FFF0D2', '#7A1F5C', '#3A0F2C'] },
};

const HEX = /^#[0-9a-f]{6}$/i;
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const inkOn = bg => contrast(bg, '#161412') >= contrast(bg, '#FFF8EE') ? '#161412' : '#FFF8EE';

export function themeErrors(t) {
  if (!t || typeof t !== 'object') return ['must be an object'];
  const e = [], pals = Object.entries(t.palettes || {});
  if (t.display !== undefined && !/^[\w\s"',-]{1,200}$/.test(t.display)) e.push('"display" must be a plain CSS font list');
  if (t.scale !== undefined && !(t.scale >= .5 && t.scale <= 1)) e.push('"scale" must be 0.5 to 1');
  if (pals.length < 2) e.push('"palettes" needs at least 2 entries of [background, text, accent, shape1, shape2]');
  for (const [n, p] of pals) {
    if (!/^\w+$/.test(n) || !Array.isArray(p) || p.length !== 5 || !p.every(c => HEX.test(c))) { e.push(`palette "${n}" must be a one-word name with five #rrggbb colours`); continue; }
    if (contrast(p[0], p[1]) < 4.5) e.push(`palette "${n}": text on background is ${contrast(p[0], p[1]).toFixed(1)}:1, needs 4.5`);
    if (contrast(p[0], p[2]) < 3) e.push(`palette "${n}": accent on background is ${contrast(p[0], p[2]).toFixed(1)}:1, needs 3`);
  }
  if (t.finale !== undefined && !Object.hasOwn(t.palettes || {}, t.finale)) e.push('"finale" must name a palette');
  const fin = (t.palettes || {})[t.finale ?? pals[0]?.[0]];
  if (Array.isArray(fin) && HEX.test(fin[0]) && contrast(fin[0], '#FFFFFF') < 4.5) e.push('the "finale" palette needs a dark background: the personality glow sits on it');
  if (t.spot !== undefined && !HEX.test(t.spot)) e.push('"spot" must be #rrggbb');
  if (t.swatches !== undefined && !(Array.isArray(t.swatches) && t.swatches.length >= 6 && t.swatches.every(c => HEX.test(c)))) e.push('"swatches" must be at least 6 #rrggbb colours');
  return e;
}

// name of a built-in, or a path to a brand theme .json
export function loadTheme(ref = 'paper') {
  if (Object.hasOwn(THEMES, ref)) return THEMES[ref];
  if (!ref.endsWith('.json')) throw new Error(`Unknown theme "${ref}". Use ${Object.keys(THEMES).join(', ')}, or a path to a .json theme`);
  const t = JSON.parse(fs.readFileSync(ref, 'utf8')), e = themeErrors(t);
  if (e.length) throw new Error(`Theme ${ref}:\n- ${e.join('\n- ')}`);
  return t;
}

// theme -> what the page needs
export function look(t) {
  const names = Object.keys(t.palettes), rgba = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
  const cards = t.cards || names.slice(0, 4).map(n => t.palettes[n].slice(0, 3));
  return {
    P: Object.fromEntries(names.map(n => { const [bg, fg, ac, a, b] = t.palettes[n]; return [n, { bg, fg, ac, soft: rgba(fg, .1), d: [a, b] }]; })),
    cover: names[0], cycle: [...names.slice(1), names[0]], finale: t.finale || names[0], spot: t.spot || t.palettes[names[1]][2], scale: t.scale || 1,
    swatches: (t.swatches || THEMES.paper.swatches).map(bg => [bg, inkOn(bg)]),
    cards: cards.map(([bg, fg, panel]) => ({ bg, fg, panel, pfg: inkOn(panel) })),
    display: t.display || BRICOLAGE, mono: MONO,
  };
}

export function fontCss(l) {
  const dir = new URL('../assets/fonts/', import.meta.url);
  const faces = JSON.parse(fs.readFileSync(new URL('faces.json', dir), 'utf8')).filter(f => l.display.includes(f.family) || l.mono.includes(f.family));
  return `:root{--display:${l.display};--mono:${l.mono}}\n` + faces.map(f => `@font-face{font-family:"${f.family}";font-weight:${f.weight};${f.stretch ? `font-stretch:${f.stretch};` : ''}src:url(data:font/woff2;base64,${fs.readFileSync(new URL(f.file, dir)).toString('base64')}) format("woff2");unicode-range:${f.range}}`).join('\n');
}
