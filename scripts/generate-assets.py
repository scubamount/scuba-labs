#!/usr/bin/env python3
"""Draw every Scuba Labs mark, lockup, signal flag and tape from design-system/manifest.json and flags.json.

  uv run --with fonttools==4.60.1 --with brotli==1.1.0 scripts/generate-assets.py          write the SVG files
  uv run --with fonttools==4.60.1 --with brotli==1.1.0 scripts/generate-assets.py --check  fail if a file differs

Names in lockups are outlines, so no viewer needs the fonts. scripts/render-png.mjs makes the icon PNG files,
and scripts/render-art.mjs prints the headers, the cards and the still prints.
"""
import json
import sys
from functools import cache
from html import escape
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1] / "design-system"
CANVAS, WHITE, FLAME = "#080B0D", "#FFFFFF", "#FF7839"
MANIFEST = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
FONT = TTFont(ROOT / "fonts/host-grotesk.woff2")
UNITS = FONT["head"].unitsPerEm
CMAP = FONT.getBestCmap()
CODE = json.loads((ROOT / "flags.json").read_text(encoding="utf-8"))
FLAGS, TONES = CODE["flags"], CODE["tones"]
MASK = "M7 15h50l4 4v21l-8 10H40l-8-8-8 8H11L3 40V19z"
PROMPT = "M12 24l7 7-7 7"
# Pairs that would touch at the headline tracking. The first letter of each gets this much more room, in em.
OPEN, ROOM = {"LA", "EA", "RA", "EX", "KT", "K."}, .02


@cache
def pair_tables(weight):
    font = instantiateVariableFont(TTFont(ROOT / "fonts/host-grotesk.woff2"), {"wght": weight})
    tables = [getattr(t, "ExtSubTable", t) for lookup in font["GPOS"].table.LookupList.Lookup for t in lookup.SubTable]
    return [t for t in tables if t.LookupType == 2]


@cache
def kern(first, second, weight):
    """The font's own distance correction for a pair of letters, in font units."""
    for t in pair_tables(weight):
        if first not in t.Coverage.glyphs:
            continue
        if t.Format == 1:
            for r in t.PairSet[t.Coverage.glyphs.index(first)].PairValueRecord:
                if r.SecondGlyph == second and r.Value1:
                    return r.Value1.XAdvance or 0
        else:
            value = t.Class1Record[t.ClassDef1.classDefs.get(first, 0)].Class2Record[t.ClassDef2.classDefs.get(second, 0)].Value1
            if value and getattr(value, "XAdvance", 0):
                return value.XAdvance
    return 0


def outline(text, x, y, size, weight, fill, track, max_width):
    """One line of Host Grotesk as paths, with its kerning, scaled down when it would pass max_width."""
    glyphs = FONT.getGlyphSet(location={"wght": weight})
    scale = size / UNITS
    names = [CMAP.get(ord(c), CMAP.get(ord("?"))) for c in text]
    widths = [glyphs[n].width + (kern(n, names[i + 1], weight) if i + 1 < len(names) else 0) for i, n in enumerate(names)]
    tracks = [track + (ROOM if text[i : i + 2] in OPEN else 0) for i in range(len(text) - 1)] + [0]
    total = sum(widths) * scale + sum(tracks) * size
    if total > max_width:
        scale *= max_width / total
        size = scale * UNITS
    paths = []
    for name, width, after in zip(names, widths, tracks):
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))
        if pen.getCommands():
            paths.append(f'<path d="{pen.getCommands()}"/>')
        x += width * scale + size * after
    return f'<g fill="{fill}" aria-label="{escape(text, quote=True)}">' + "".join(paths) + "</g>"


def svg(w, h, body, title, description=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" '
        f'aria-label="{escape(title, quote=True)}"><title>{escape(title)}</title><desc>{escape(description)}</desc>{body}</svg>\n'
    )


def stroke(path, color, width=2.5):
    return f'<path d="{path}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="square" stroke-linejoin="miter"/>'


def flag(letter, x):
    return f'<g transform="translate({x} 0)">' + "".join(f'<path fill="{TONES[tone]}" d="{d}"/>' for tone, d in FLAGS[letter]) + "</g>"


def badge(project, body, symbol):
    """The angular mask: a fixed terminal prompt on the left, the project's glyph on the right."""
    if project["id"] == "scuba-labs":
        right = stroke("M32 38h13", symbol, 3.5)
    else:
        right = f'<g transform="translate(29 19) scale(.76)">{stroke(project["geometry"], symbol, 3.1)}</g>'
    return f'<path d="{MASK}" fill="{body}"/>{stroke(PROMPT, symbol, 3.5)}{right}'


def tile(size, move, scale, path):
    return f'<rect width="{size}" height="{size}" fill="{CANVAS}"/><g transform="translate({move} {move}) scale({scale})">{stroke(path, FLAME, 2.5)}</g>'


def files():
    for p in MANIFEST["projects"]:
        slug, name, meaning, path = p["id"], p["name"], p["meaning"], p["geometry"]
        for kind, color in (("glyph-orange", FLAME), ("glyph-white", WHITE), ("glyph-ink", CANVAS)):
            yield f"icons/{slug}/{kind}.svg", svg(32, 32, stroke(path, color), f"{name} {kind}", meaning)
        for kind, body, symbol in (("badge-dark", FLAME, CANVAS), ("badge-light", CANVAS, FLAME)):
            yield f"icons/{slug}/{kind}.svg", svg(64, 64, badge(p, body, symbol), f"{name} family badge", meaning)
        yield f"icons/{slug}/tile.svg", svg(64, 64, tile(64, 12, 1.25, path), f"{name} app icon", meaning)
        yield f"icons/{slug}/favicon.svg", svg(32, 32, tile(32, 3, ".8125", path), f"{name} favicon", meaning)
        for theme, body, symbol, ink in (("dark", FLAME, CANVAS, WHITE), ("light", CANVAS, FLAME, CANVAS)):
            art = f'<g transform="translate(3 2) scale(.92)">{badge(p, body, symbol)}</g>'
            art += outline(name.upper(), 76, 43, 29, 750, ink, -0.035, 350)
            yield f"lockups/{slug}/lockup-{theme}.svg", svg(440, 64, art, f"{name} {theme} lockup")
        spelled = p.get("flags", name)
        word = [c for c in spelled.upper() if c in FLAGS]
        yield f"tapes/{slug}.svg", svg(len(word) * 8, 8, "".join(flag(c, i * 8) for i, c in enumerate(word)), f"{spelled} in signal flags")
    for c in FLAGS:
        yield f"flags/{c.lower()}.svg", svg(8, 8, flag(c, 0), f"Signal flag {c}")
    for name, path in MANIFEST["controls"]["icons"].items():
        yield f"ui-icons/{name}.svg", svg(24, 24, stroke(path, "currentColor", 2), f"{name} control icon")


def main():
    check, changed = "--check" in sys.argv[1:], []
    for path, data in files():
        target = ROOT / path
        if target.exists() and target.read_text(encoding="utf-8") == data:
            continue
        changed.append(path)
        if not check:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(data, encoding="utf-8")
    for path in changed:
        print(("differs: " if check else "wrote ") + path)
    if check and changed:
        sys.exit(1)
    print("vector files match the manifest" if not changed else f"{len(changed)} files written")


if __name__ == "__main__":
    main()
