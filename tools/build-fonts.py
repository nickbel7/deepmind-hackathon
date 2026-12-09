#!/usr/bin/env python3
"""Build the web fonts in site/assets/fonts from the sources.

Needs:  pip install fonttools brotli
Run:    python3 tools/build-fonts.py

* W95FA, Bulletin  -> tools/fonts-src/ (both SIL OFL, see site/assets/fonts/LICENSES.md)
* 42dot Sans (Google Fonts, OFL) is fetched on demand, pinned to the Regular (400) instance.
Everything is subset to Latin so the whole set stays well under 100 KB.
"""
import os, subprocess, sys, urllib.request
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "tools", "fonts-src")
OUT = os.path.join(ROOT, "site", "assets", "fonts")
os.makedirs(OUT, exist_ok=True)

# Basic Latin, Latin-1, typographic quotes/dashes/ellipsis/bullet, arrows
UNICODES = "U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018-201D,U+2022,U+2026,U+2190-2193"

def subset_to_woff2(font, out_path):
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 8, 9, 11, 13, 14]  # keep licence / designer info
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=subset.parse_unicodes(UNICODES))
    sub.subset(font)
    font.flavor = "woff2"
    font.save(out_path)
    print(f"  {os.path.relpath(out_path, ROOT)}  {os.path.getsize(out_path)/1024:.1f} KB")

print("W95FA");   subset_to_woff2(TTFont(os.path.join(SRC, "W95FA.otf")),   os.path.join(OUT, "w95fa.woff2"))
print("Bulletin"); subset_to_woff2(TTFont(os.path.join(SRC, "Bulletin.ttf")), os.path.join(OUT, "bulletin.woff2"))

print("42dot Sans")
dot = os.path.join(SRC, "42dotSans-VF.ttf")
if not os.path.exists(dot):
    url = "https://raw.githubusercontent.com/google/fonts/main/ofl/42dotsans/42dotSans%5Bwght%5D.ttf"
    print("  downloading", url)
    urllib.request.urlretrieve(url, dot)
vf = TTFont(dot)
static = instancer.instantiateVariableFont(vf, {"wght": 400})
subset_to_woff2(static, os.path.join(OUT, "42dot-sans.woff2"))
