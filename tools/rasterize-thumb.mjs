#!/usr/bin/env node
/**
 * Samples a pixel-grid thumbprint SVG into tools/thumb-grid.json (the data build-thumb.mjs draws from).
 *
 *   node tools/rasterize-thumb.mjs [path/to/print.svg]      default: Graphics/whiteprint.svg
 *
 * The artwork is a lattice of square cells (54 units in the Figma export, origin (3, 3)).
 * Each cell centre is classified from a headless-Chrome render on black:
 *   0 = empty, 1 = white ("on"), 2 = #0053D6-ish blue ("alt")
 * Needs Google Chrome (CHROME=/path/to/chrome to override).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve(process.argv[2] || path.join(root, 'Graphics/whiteprint.svg'));
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CELL = 54, OX = 3, OY = 3, SC = 0.25;

const svg = fs.readFileSync(src, 'utf8');
const W = +svg.match(/<svg[^>]*\swidth="([\d.]+)"/)[1];
const H = +svg.match(/<svg[^>]*\sheight="([\d.]+)"/)[1];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thumb-'));
fs.copyFileSync(src, path.join(dir, 'print.svg'));
fs.writeFileSync(path.join(dir, 'sample.html'), `<!doctype html><meta charset="utf-8"><pre id="out">pending</pre><script>
const W=${W},H=${H},CELL=${CELL},OX=${OX},OY=${OY},SC=${SC};
const img=new Image();
img.onload=()=>{
  const c=document.createElement('canvas');c.width=Math.round(W*SC);c.height=Math.round(H*SC);
  const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  const cols=Math.floor((W-OX)/CELL),rows=Math.floor((H-OY)/CELL),grid=[];
  const cls=(r,g,b)=>r>200&&g>200&&b>200?1:(b>150&&r<90&&g<140?2:0);
  for(let j=0;j<rows;j++){const row=[];for(let i=0;i<cols;i++){
    const cx=(OX+CELL*(i+.5))*SC,cy=(OY+CELL*(j+.5))*SC,v=[0,0,0];
    for(const [dx,dy] of [[0,0],[-3,0],[3,0],[0,-3],[0,3]]){const d=x.getImageData(Math.round(cx+dx),Math.round(cy+dy),1,1).data;v[cls(d[0],d[1],d[2])]++;}
    row.push(v.indexOf(Math.max(...v)));}grid.push(row);}
  document.getElementById('out').textContent=JSON.stringify({cols,rows,grid});
};
img.onerror=()=>{document.getElementById('out').textContent='ERR'};
img.src='print.svg';
</script>`);

const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
  '--virtual-time-budget=20000', '--dump-dom', 'file://' + path.join(dir, 'sample.html')], { encoding: 'utf8', maxBuffer: 1 << 28 });
const m = (r.stdout || '').match(/<pre id="out">([\s\S]*?)<\/pre>/);
if (!m || m[1] === 'ERR' || m[1] === 'pending') { console.error('sampling failed'); process.exit(1); }
const { cols, rows, grid } = JSON.parse(m[1]);
const data = {
  cols, rows, cell: CELL, grid,
  canvas: { w: W, h: H, ox: OX, oy: OY },
  states: { 0: 'empty', 1: 'on (white)', 2: 'alt (dark blue #0053D6)' },
  _about: `Sampled from ${path.relative(root, src)} by tools/rasterize-thumb.mjs. ${CELL}-unit grid cells.`,
};
fs.writeFileSync(path.join(root, 'tools/thumb-grid.json'), JSON.stringify(data));
const count = grid.flat().filter(Boolean).length;
console.log(`thumb-grid.json: ${cols} x ${rows} cells, ${count} filled`);
