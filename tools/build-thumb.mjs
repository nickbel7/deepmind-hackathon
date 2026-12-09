#!/usr/bin/env node
/**
 * Rebuilds the thumbprint graphic from tools/thumb-grid.json.
 *
 *   node tools/build-thumb.mjs
 *
 * Output
 *   1. docs/assets/img/thumbprint.svg  – standalone file (white + #0053D6, transparent bg)
 *   2. docs/index.html                 – inline <svg class="thumb"> injected between the
 *                                        <!-- thumb:start --> / <!-- thumb:end --> markers.
 *
 * Why inline? So CSS can colour it (--thumb-on / --thumb-alt) and animate it:
 *   - two layers (.on light cells, .alt darker accent cells on top); every grid row is a <g class="r" style="--r:N">
 *     in each layer → stagger row animations with --r
 *   - runs of cells are merged into one <path> per row per layer (tiny file, ~10 KB)
 *   - the light layer's stroke width is the CSS variable --ink (in cells) – animate it for a "breathing" print
 *
 * The grid is a list of rows, each a list of cells: 0 = empty, 1 = "on", 2 = "alt" (darker).
 * It was sampled from Graphics/whiteprint.svg; to change the artwork, edit the JSON (or
 * regenerate it from a new image) and re-run this script.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const data = JSON.parse(fs.readFileSync(path.join(here, 'thumb-grid.json'), 'utf8'));
const { grid, cell, canvas } = data;

const round = (n) => Math.round(n * 1e4) / 1e4;
const SHOW_ALT = false;   // the darker accent cells (state 2). Off: they render as empty cells.
const ALT_INSET = 0.12; // dark cells are this much narrower than a cell on each side
// The Figma frame is 3030 × 4271 with the 54-unit grid offset by (3, 2.5): keep that exact
// framing so the graphic lines up with the design when sized from its frame width.
const vb = [round(-canvas.ox / cell), round(-canvas.oy / cell), round(canvas.w / cell), round(canvas.h / cell)];
const maxCol = Math.floor((canvas.w - canvas.ox) / cell);
const maxRow = Math.floor((canvas.h - canvas.oy) / cell);

/** merge horizontal runs of `state` in one row into a single path string */
function runsPath(row, j, state, inset = 0) {
  let d = '';
  let i = 0;
  while (i < row.length) {
    if (row[i] === state && i < maxCol) {
      let k = i;
      while (k + 1 < row.length && row[k + 1] === state && k + 1 < maxCol) k++;
      const w = k - i + 1;
      d += `M${round(i + inset)} ${j}h${round(w - 2 * inset)}v1h-${round(w - 2 * inset)}z`;
      i = k + 1;
    } else i++;
  }
  return d;
}

let onLayer = '';
let altLayer = '';
let standaloneOn = '';
let standaloneAlt = '';
let cells = 0;
grid.forEach((row, j) => {
  if (j >= maxRow) return;
  const on = runsPath(row, j, 1);
  const alt = runsPath(row, j, 2, ALT_INSET);
  if (!on && !alt) return;
  cells += row.filter((v, i) => v && i < maxCol).length;
  if (alt && SHOW_ALT) { altLayer += `<g class="r" style="--r:${j}"><path d="${alt}"/></g>`; standaloneAlt += `<path d="${alt}"/>`; }
  if (on)  { onLayer  += `<g class="r" style="--r:${j}"><path d="${on}"/></g>`;  standaloneOn  += `<path d="${on}"/>`; }
});
// Two layers: light cells underneath, darker accent cells on top. The light layer carries a stroke
// (see --ink in CSS) that grows each cell slightly, the way the Figma design draws it, so neighbouring
// cells fuse into ridges instead of a checkerboard. The dark cells are drawn slightly narrower than a cell
// (ALT_INSET) with a hairline stroke, so vertically stacked ones fuse into slim continuous bars.
const rowsMarkup = `<g class="on">${onLayer}</g><g class="alt">${altLayer}</g>`;
const ALT_INK = 0.05; // hairline stroke on the dark cells (cells), closes seams between stacked cells
const INK = 0.37; // light-cell stroke in cells, tuned so the pale/dark/background proportions match the Figma render

const viewBox = vb.join(' ');
const inline = `<svg class="thumb" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${rowsMarkup}</svg>`;
const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" shape-rendering="crispEdges"><g fill="#fff" stroke="#fff" stroke-width="${INK}" stroke-linejoin="miter">${standaloneOn}</g><g fill="#0053D6" stroke="#0053D6" stroke-width="${ALT_INK}">${standaloneAlt}</g></svg>\n`;

fs.mkdirSync(path.join(root, 'docs/assets/img'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/assets/img/thumbprint.svg'), file);

const htmlPath = path.join(root, 'docs/index.html');
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const re = /(<!-- thumb:start -->)[\s\S]*?(<!-- thumb:end -->)/;
  if (re.test(html)) {
    fs.writeFileSync(htmlPath, html.replace(re, `$1\n${inline}\n$2`));
    console.log('injected inline svg into docs/index.html');
  } else {
    console.warn('! markers <!-- thumb:start --> / <!-- thumb:end --> not found in docs/index.html');
  }
}
console.log(`thumbprint: ${cells} cells, inline ${(inline.length / 1024).toFixed(1)} KB, file ${(file.length / 1024).toFixed(1)} KB`);
