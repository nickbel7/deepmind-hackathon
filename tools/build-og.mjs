#!/usr/bin/env node
/**
 * Renders the 1200 x 630 link-preview image (WhatsApp, Slack, iMessage, LinkedIn, X ...)
 * to docs/assets/img/og.png, using the site's own fonts, thumbprint and button artwork.
 *
 *   node tools/build-og.mjs            (needs Google Chrome; set CHROME=/path/to/chrome to override)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'docs');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// reuse the exact button markup from the page so the card always matches the site
const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const btn = html.match(/<a class="btn btn--hero"[\s\S]*?<\/a>/)[0].replace(/ href="[^"]*"/, '').replace('<a ', '<div ').replace(/<\/a>$/, '</div>');
const u = (p) => 'file://' + path.join(site, p);

const page = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${u('css/styles.css')}">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  .og { position: relative; width: 1200px; height: 630px; background: #126eff; color: #fff; --u: 1px; --uh: 1px; }
  .og .print { position: absolute; right: -46px; top: 34px; width: 540px; opacity: .8; }
  .og .logos { position: absolute; left: 64px; top: 44px; }
  .og .logos { display: flex; align-items: center; gap: 12px; } .og .logos__ml { width: 108px; margin-left: -24px; } .og .logos__mit { width: auto; height: 28px; }
  .og .aha { height: 44px; width: auto; margin-left: 20px; }
  .og .sub .gdm { filter: drop-shadow(1px 1px 0 var(--deep)); display: block; height: 1.4em; width: auto; }
  .og .sub span { display: inline-flex; align-items: center; gap: .45em; }
  .og h1 { text-shadow: max(1px, .035em) max(1px, .035em) 0 var(--deep); position: absolute; left: 64px; top: 138px; font-size: 90px; line-height: .9; letter-spacing: .08em; margin: 0; white-space: nowrap; }
  .og .sub { text-shadow: 1px 1px 0 var(--deep); position: absolute; left: 66px; top: 248px; font-size: 23px; line-height: 1; letter-spacing: .06em; margin: 0; white-space: nowrap; }
  .og .btn { position: absolute; left: 64px; top: 352px; font-size: 30px; }
  .og .dl { position: absolute; left: 66px; top: 450px; font-family: var(--f-ui); font-size: 22px; letter-spacing: -.02em; margin: 0; }
  .og .when { text-shadow: max(1px, .035em) max(1px, .035em) 0 var(--deep); position: absolute; left: 64px; bottom: 44px; margin: 0; font-family: var(--f-display); font-size: 40px; line-height: 1; letter-spacing: -.03em; text-transform: uppercase; }
  .og .btn__bg .rd { animation: none; }
</style>
<div class="og">
  <img class="print" src="${u('assets/img/thumbprint.svg')}" alt="">
  <div class="logos"><img class="logos__ml" src="${u('assets/logos/mit-media-lab-white.svg')}" alt=""><img class="logos__mit" src="${u('assets/logos/mit-logo-white.svg')}" alt=""><img class="aha" src="${u('assets/img/aha-logo.svg')}" alt=""></div>
  <h1>HUMAN TOUCH</h1>
  <p class="sub"><span>MIT Media Lab hackathon sponsored by <img class="gdm" src="${u('assets/logos/google-deepmind-white.svg')}" alt=""></span></p>
  ${btn}
  <p class="dl">DEADLINE Sun. Dec. 27</p>
  <p class="when">Jan 14 2027<br>MIT Media Lab</p>
</div>`;

const tmp = path.join(os.tmpdir(), 'human-touch-og.html');
fs.writeFileSync(tmp, page);
const out = path.join(site, 'assets/img/og.png');
const r = spawnSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files',
  '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=5000', `--screenshot=${out}`, 'file://' + tmp,
], { stdio: 'ignore' });
if (r.status !== 0 || !fs.existsSync(out)) { console.error('Chrome failed to render the card'); process.exit(1); }
console.log(`wrote ${path.relative(root, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
