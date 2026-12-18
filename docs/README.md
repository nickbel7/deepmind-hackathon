# Human Touch: hackathon site

Static site (HTML + CSS + a little vanilla JS). No build step, no dependencies.

```bash
cd docs
python3 -m http.server 8000     # then open http://localhost:8000
```

## Before you publish: things to set

| What | Where |
| --- | --- |
| Apply buttons go to `apply/` (reCAPTCHA gate); the form link is a Cloudflare secret `FORM_URL` on the `human-touch-apply` Worker (see `worker/README.md`) | `href` of the 3 Apply buttons in `index.html` |
| **Deadline**: shown as "Sun. Dec. 27" (Dec 27, 2026 is a Sunday; the Figma said "Thu.") | the two `<p class="deadline">` in `index.html` ("Sun, Dec 27") **and** `DEADLINE` in `js/main.js` (drives the "N days left") |
| **Domain**: `og:image` / `og:url` need absolute URLs for link previews to work | the `<meta property="og:...">` block in `<head>` |
| Analytics | none installed. Every Apply link has `data-cta="hero|bar|final"` for per-button click tracking |

Publish **only this `docs/` folder**. The repo root holds internal notes (`Brainstorm.md`) that must not be served.
GitHub Pages: Settings → Pages → deploy from branch `main`, folder `/docs`. Vercel/Netlify: set the root directory to `docs`.

## Structure

```
docs/
  index.html          all content (hero, about, prizes, apply)
  css/styles.css      tokens + all styling
  js/main.js          navbar, section rail, scroll reveal, countdown (page works without it)
  assets/fonts        W95FA, Bulletin, 42dot Sans: self-hosted woff2, all SIL OFL (see LICENSES.md)
  assets/logos        MIT Media Lab, Google DeepMind (white)
  assets/img          og.png (share card), icons, thumbprint.svg (standalone copy)
tools/                generators (below)
```

## Page structure

Hero, then three lean sections, each one idea: **01 About** (one statement + 3 goals), **02 Prizes**
($15,000: one prize table, overall + tracks), **03 Apply** ("$15,000 in prizes" + CTA + deadline, venue drawing). On phones and tablets the hero shows date + place as a two-column "ticket" row above the button, with the print as the centred hero image. The navbar (sideways print +
wordmark + Apply) and the left section rail appear once the hero's Apply button scrolls away. The rail
highlights the section crossing the middle of the screen and jumps on click (bars only on mobile).

## Apply section: two layout variants (for review)

Same markup, two classes on `<section id="apply">`:
- `apply--bg` (default): the venue drawing (`assets/img/media-lab.webp`) fills the section background, faded with a soft vignette.
- `apply--split`: call to action on the left half, the venue drawing (with caption) on the right; stacked on phones.

Preview the other one with `?apply=split` in the URL (`http://localhost:8000/?apply=split`). To make a variant
permanent, set the class in `index.html` and delete the small switch in `js/main.js` (step 4).
`media-lab.webp` is a cropped, compressed copy of `media-lab-pixel.png` (122 KB instead of 494 KB).

## Design system (all tokens at the top of `css/styles.css`)

- **Spacing**: 8-point scale `--s-1` … `--s-20` (8 to 160 px). Use only these.
- **Grid**: 4 / 8 / 12 columns at <640 / 640 / 1024 px, margins 24 / 40 / 48 / 64 (1440+), max 1440.
  On desktop, section content starts at **column 4**: columns 1-3 belong to the rail. 3-up rows use
  columns 4-6 / 7-9 / 10-12, so goals, prizes and tracks share the same vertical lines.
- **Type**: one scale (`--t-*` with matching `--lh-*`, line-heights on the 8 px grid) stepped per breakpoint.
  W95FA = voice (headlines, statements), Bulletin = data (dates, amounts, button), 42dot Sans = small caps labels.
- Short desktop windows (≤ 820 px tall) get a tighter hero so the whole composition stays above the fold.

## Thumbprint and button

Both are generated from grids, so they are crisp at any size and every cell is addressable for animation.

```bash
node tools/rasterize-thumb.mjs [print.svg]   # sample an SVG print into tools/thumb-grid.json (needs Chrome)
node tools/build-thumb.mjs                   # draw it: inline <svg class="thumb"> in index.html + assets/img/thumbprint.svg
node tools/build-button.mjs                  # redraw the Apply button artwork in index.html
node tools/build-og.mjs                      # re-render assets/img/og.png (needs Chrome)
python3 tools/build-fonts.py                 # rebuild subset fonts (pip install fonttools brotli)
```

Animation hooks in the thumbprint: every row is `<g class="r" style="--r:N">` (stagger with `--r`), and the ink
spread is the CSS variable `--ink` (try animating it for a "breathing" print). The intro scan is
`.js-ready .thumb .r` in `styles.css`.

## Accessibility notes

- White on `#126eff` is 4.47:1 (AA needs 4.5:1 for small text). Changing `--blue` to `#116cff` fixes it with no visible difference.
- Motion (thumb scan, button ridge scan, reveals) is disabled under `prefers-reduced-motion`.
- Pixel fonts have no bold and are missing `— – → ↓ × ·` (use plain punctuation in W95FA text).
