// The light code theme: prism-react-renderer's github theme with every token colour
// darkened, in the same hue, until it is at least 4.5:1 (aimed at 4.8:1) on the block
// background. The stock theme's comments, numbers and property names measure 2.6 to 2.7:1.
const { themes } = require('prism-react-renderer');

const MIN = 4.8;

function lum([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// Blends towards black in small steps, which keeps the hue, until the ratio is met.
function darken(hex, bg) {
  let c = rgb(hex);
  for (let k = 0; ratio(c, bg) < MIN && k < 100; k++) c = c.map((v) => v * 0.97);
  return toHex(c);
}

const bg = rgb(themes.github.plain.backgroundColor);

module.exports = {
  plain: { ...themes.github.plain, color: darken(themes.github.plain.color, bg) },
  styles: themes.github.styles.map(({ types, style }) => {
    const out = { ...style };
    if (out.color) out.color = darken(out.color, bg);
    // The namespace rule fades its text with opacity, which no colour check sees; drop it.
    delete out.opacity;
    return { types, style: out };
  }),
};
