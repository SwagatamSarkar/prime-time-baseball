// The game's logo and icon, drawn here and written to public/logo.svg and public/icon.svg: a ball over a diamond behind a ballpark
// sign. The letters are our own shapes, so they look the same on every device and need no font.
// Usage: node tools/logo.mjs   (then node tools/make_art.cjs for the banner, link preview and touch icon)
import { writeFileSync } from 'node:fs';

// Block letters on a 100-high grid with cut corners: [width, outline then holes (even-odd)].
const G = {
  P: [68, 'M0 0H52L68 16V46L52 62H26V100H0Z M26 22V40H42V22Z'],
  R: [70, 'M0 0H52L68 16V44L57 57L70 100H43L33 63H26V100H0Z M26 22V41H42V22Z'],
  I: [28, 'M0 0H28V100H0Z'],
  M: [90, 'M0 0H29L45 36L61 0H90V100H66V45L53 74H37L24 45V100H0Z'],
  E: [60, 'M0 0H60V23H26V38H52V61H26V77H60V100H0Z'],
  T: [66, 'M0 0H66V24H46V100H20V24H0Z'],
  B: [70, 'M0 0H52L67 15V38L58 49L70 61V85L55 100H0Z M26 21V39H41V21Z M26 60V79H44V60Z'],
  A: [76, 'M20 0H56L76 100H49L46 80H30L27 100H0Z M34 56H42L38 28Z'],
  S: [66, 'M16 0H66V23H28V38H50L66 54V84L50 100H0V77H39V62H16L0 46V16Z'],
  L: [56, 'M0 0H26V76H56V100H0Z'],
};
function word(text, x, y, h, { gap = 8, space = 34, fill = '#fff', stroke = '#0a1020', sw = 14, shadow = 9, mid = 'middle' } = {}) {
  let w = 0; const parts = [];
  for (const c of text) { if (c === ' ') { w += space; continue; } parts.push([w, G[c][1]]); w += G[c][0] + gap; }
  w -= gap; const k = h / 100, ox = mid === 'middle' ? x - (w * k) / 2 : x;
  const paths = (attr) => parts.map(([px, d]) => `<path transform="translate(${px} 0)" d="${d}" fill-rule="evenodd" ${attr}/>`).join('');
  return `<g transform="translate(${ox} ${y}) scale(${k})"><g transform="translate(${shadow} ${shadow})" opacity=".55">${paths(`fill="#000" stroke="#000" stroke-width="${sw}"`)}</g>${paths(`fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"`)}${paths(`fill="${fill}"`)}</g>`;
}
const seams = '<path d="M178,100Q274,256 178,412" fill="none" stroke="#d2382c" stroke-width="7"/><path d="M195.4 131.4L206.5 111.2M195.4 131.4L172.6 128.3M206.9 157.6L219.7 138.4M206.9 157.6L184.4 152.6M215.7 183.7L230.2 165.8M215.7 183.7L193.8 176.8M221.8 209.9L237.9 193.4M221.8 209.9L200.7 200.8M225.2 236.0L242.9 221.2M225.2 236.0L205.1 224.9M226.0 262.0L245.0 249.1M226.0 262.0L207.0 248.9M224.0 288.0L244.3 277.1M224.0 288.0L206.5 273.0M219.4 313.9L240.7 305.1M219.4 313.9L203.5 297.2M212.2 339.7L234.2 333.0M212.2 339.7L198.0 321.6M202.4 365.5L224.9 360.8M202.4 365.5L189.8 346.2M189.9 391.3L212.8 388.5M189.9 391.3L179.0 371.0" fill="none" stroke="#d2382c" stroke-width="9" stroke-linecap="round"/><path d="M334,100Q238,256 334,412" fill="none" stroke="#d2382c" stroke-width="7"/><path d="M316.6 131.4L339.4 128.3M316.6 131.4L305.5 111.2M305.1 157.6L327.6 152.6M305.1 157.6L292.3 138.4M296.3 183.7L318.2 176.8M296.3 183.7L281.8 165.8M290.2 209.9L311.3 200.8M290.2 209.9L274.1 193.4M286.8 236.0L306.9 224.9M286.8 236.0L269.1 221.2M286.0 262.0L305.0 248.9M286.0 262.0L267.0 249.1M288.0 288.0L305.5 273.0M288.0 288.0L267.7 277.1M292.6 313.9L308.5 297.2M292.6 313.9L271.3 305.1M299.8 339.7L314.0 321.6M299.8 339.7L277.8 333.0M309.6 365.5L322.2 346.2M309.6 365.5L287.1 360.8M322.1 391.3L333.0 371.0M322.1 391.3L299.2 388.5" fill="none" stroke="#d2382c" stroke-width="9" stroke-linecap="round"/>';
const ball = (cx, cy, r, ring) => `<g transform="translate(${cx} ${cy}) scale(${r / 178}) translate(-256 -256)"><circle cx="256" cy="256" r="178" fill="url(#ball)"/>${seams}<circle cx="256" cy="256" r="178" fill="none" stroke="${ring}" stroke-width="14"/></g>`;
const ballFill = '<radialGradient id="ball" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f4efe2"/><stop offset="1" stop-color="#c9c1ab"/></radialGradient>';
const gold = '<linearGradient id="gold" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#ffd04a"/><stop offset="1" stop-color="#e8920c"/></linearGradient>';
const svg = (box, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${box.split(' ')[2]}" height="${box.split(' ')[3]}" role="img" aria-label="Prime Time Baseball">\n<defs>${defs}</defs>\n${body}\n</svg>\n`;

const logo = svg('30 0 940 446', ballFill + gold, `<path d="M500 4L722 222L500 440L278 222Z" fill="#1f7a3d" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="M500 60L666 222L500 388L334 222Z" fill="#c9824a"/>${ball(500, 86, 54, '#fff')}
<rect x="40" y="146" width="920" height="226" rx="18" fill="#0d2350" stroke="#fff" stroke-width="10"/><rect x="58" y="164" width="884" height="190" rx="8" fill="none" stroke="#ffd04a" stroke-width="4"/>
${word('PRIME TIME', 500, 182, 64, { fill: '#fff', sw: 8, shadow: 4, gap: 14, space: 44 })}${word('BASEBALL', 500, 262, 76, { fill: 'url(#gold)', sw: 8, shadow: 5, gap: 24 })}`);
const icon = svg('0 0 512 512', ballFill, `<rect width="512" height="512" rx="104" fill="#0d2350"/><path d="M256 34L478 256L256 478L34 256Z" fill="#1f7a3d" stroke="#fff" stroke-width="16" stroke-linejoin="round"/><path d="M256 108L404 256L256 404L108 256Z" fill="#c9824a"/>${ball(256, 256, 112, '#ffd04a')}`);
writeFileSync(new URL('../public/logo.svg', import.meta.url), logo);
writeFileSync(new URL('../public/icon.svg', import.meta.url), icon);
