#!/usr/bin/env node
/**
 * Generates the "Apply" button artwork and writes it into every
 *   <svg class="btn__bg" data-shape="full|compact"> … </svg>
 * in docs/index.html.
 *
 *   node tools/build-button.mjs
 *
 * Design: the button speaks the same language as the thumbprint (1-cell horizontal bars,
 * white + #0053D6) but is clean and high resolution instead of a noisy cloud:
 *   - white face with stair-stepped pixel corners (3 steps)
 *   - solid deep-blue block offset one cell down-right (tactile "pressable" depth)
 *   - ridge bars at both ends, like the contour lines of the print. Low contrast so the label
 *     stays the hero. CSS animates them as a top-to-bottom scan (see .btn__bg .rd in styles.css)
 *
 * Everything lives on a 5-unit cell grid, rendered with crisp edges at any size.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = 5;          // cell size in viewBox units
const H = 15;         // face height in cells
const STEPS = 3;      // pixel-corner steps
const SHADOW = 1;     // shadow offset in cells

const SHAPES = {
  // width in cells, ridge bar lengths (rows 2,4,...,12) and where the cluster ends (inner edge, in cells from the side)
  full:    { w: 60, lens: [2, 5, 7, 7, 5, 2], end: 8 },
  compact: { w: 34, lens: [1, 3, 4, 4, 3, 1], end: 5 },
};

/** Stair-cornered rectangle, in cells, as an SVG path (clockwise from the top-left step). */
function facePath(w, h, k = STEPS) {
  let d = `M${k} 0H${w - k}`;
  for (let s = 1; s <= k; s++) d += `V${s}H${w - k + s}`;   // top-right stairs
  d += `V${h - k}`;
  for (let s = 1; s <= k; s++) d += `H${w - s}V${h - k + s}`; // bottom-right stairs
  d += `H${k}`;
  for (let s = 1; s <= k; s++) d += `V${h - s}H${k - s}`;     // bottom-left stairs
  d += `V${k}`;
  for (let s = 1; s <= k; s++) d += `H${s}V${k - s}`;         // top-left stairs
  return d + 'Z';
}

const scalePath = (d) => d.replace(/([MHV])(-?\d+(?:\.\d+)?)/g, (_, c, n) => c + +(n * C).toFixed(2));

function svg({ w, lens, end }, name) {
  const W = w * C + SHADOW * C;
  const Hh = H * C + SHADOW * C;
  const face = scalePath(facePath(w, H));
  let ridges = '';
  lens.forEach((len, r) => {
    const y = (2 + r * 2) * C;
    const left = (end - len) * C;           // left cluster: flush at the inner edge, curved "(" on the outside
    const right = (w - end) * C;            // right cluster: mirrored
    ridges += `<rect class="rd" style="--i:${r}" x="${left}" y="${y}" width="${len * C}" height="${C}"/>`;
    ridges += `<rect class="rd" style="--i:${r}" x="${right}" y="${y}" width="${len * C}" height="${C}"/>`;
  });
  return (
    `<svg class="btn__bg" data-shape="${name}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true" focusable="false">` +
    `<path class="sh" transform="translate(${SHADOW * C} ${SHADOW * C})" d="${face}"/>` +
    `<g class="face"><path class="fc" d="${face}"/>${ridges}</g>` +
    `</svg>`
  );
}

const htmlPath = path.join(root, 'docs/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
let count = 0;
html = html.replace(/<svg class="btn__bg"[^>]*?data-shape="(full|compact)"[^>]*>[\s\S]*?<\/svg>/g, (_, name) => {
  count++;
  return svg(SHAPES[name], name);
});
fs.writeFileSync(htmlPath, html);
console.log(`button artwork written to ${count} buttons`);
