#!/usr/bin/env python3
"""
Render PNG previews straight from the PPTX slide XML.

This is the visual-acceptance step of the skill: it rebuilds each slide as an
image (background gradient + text blocks) so the deck can be inspected for
balance, whitespace, alignment and overflow without PowerPoint installed.

Usage:
    python scripts/preview.py <deck.pptx> [-o out_dir] [--scale 1.5]

Requires: pillow
"""

import argparse
import math
import os
import re
import sys
import zipfile

from PIL import Image, ImageDraw, ImageFont

EMU_PER_INCH = 914400
SLIDE_W_PT = 960.0
SLIDE_H_PT = 540.0

COLORS = {
    "000000": (0, 0, 0),
    "2B3036": (0x2B, 0x30, 0x36),
    "14171A": (0x14, 0x17, 0x1A),
    "050506": (0x05, 0x05, 0x06),
    "FFFFFF": (255, 255, 255),
    "A0A0A5": (0xA0, 0xA0, 0xA5),
    "00A1FF": (0x00, 0xA1, 0xFF),
}

FONT_CANDIDATES = {
    "Helvetica Neue": [
        r"C:\Windows\Fonts\Helvetica.ttc",
        r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\segoeui.ttf",
    ],
    "PingFang SC": [
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\msyh.ttf",
        r"C:\Windows\Fonts\simsun.ttc",
        r"C:\Windows\Fonts\segoeui.ttf",
    ],
}
GENERIC = [r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"]


def pick_font(name, size):
    for path in FONT_CANDIDATES.get(name, []) + GENERIC:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def hex_to_rgb(value):
    return COLORS.get(value.upper(), (255, 255, 255))


CJK_RE = re.compile(
    "[\u1100-\u11FF\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F"
    "\uFF00-\uFF60\uFFE0-\uFFE6]"
)


def is_cjk(ch):
    return bool(CJK_RE.match(ch))


def radial_vignette(width, height):
    """Reproduce the radial gradient written into the slide background."""
    inner = COLORS["2B3036"]
    mid = COLORS["14171A"]
    edge = COLORS["050506"]
    img = Image.new("RGB", (width, height), edge)
    px = img.load()
    cx, cy = width / 2.0, height / 2.0
    max_r = math.hypot(cx, cy)
    for y in range(height):
        for x in range(width):
            t = min(1.0, math.hypot(x - cx, y - cy) / max_r)
            if t <= 0.52:
                k = t / 0.52
                a, b = inner, mid
            else:
                k = (t - 0.52) / 0.48
                a, b = mid, edge
            px[x, y] = (
                int(a[0] + (b[0] - a[0]) * k),
                int(a[1] + (b[1] - a[1]) * k),
                int(a[2] + (b[2] - a[2]) * k),
            )
    return img


def emu_to_px(value, scale):
    return int(round(int(value) / EMU_PER_INCH * 72.0 * scale))


def parse_slides(zf):
    names = sorted(
        [n for n in zf.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)],
        key=lambda n: int(re.search(r"slide(\d+)\.xml", n).group(1)),
    )
    return names


def render_slide(xml, width, height, scale, index, out_dir):
    img = radial_vignette(width, height)
    draw = ImageDraw.Draw(img)

    for sp in re.findall(r"<p:sp>[\s\S]*?</p:sp>", xml):
        off = re.search(r'<a:off x="(-?\d+)" y="(-?\d+)"', sp)
        ext = re.search(r'<a:ext cx="(\d+)" cy="(\d+)"', sp)
        if not off or not ext:
            continue
        x = emu_to_px(off.group(1), scale)
        y = emu_to_px(off.group(2), scale)
        w = emu_to_px(ext.group(1), scale)
        h = emu_to_px(ext.group(2), scale)

        text_runs = re.findall(r"<a:t>([\s\S]*?)</a:t>", sp)
        if not text_runs:
            continue
        text = "".join(text_runs)

        sz = re.search(r'<a:rPr[^>]*sz="(\d+)"', sp)
        size_pt = int(sz.group(1)) / 100.0 if sz else 18.0
        color = "FFFFFF"
        clr = re.search(r'<a:rPr[^>]*>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"', sp)
        if clr:
            color = clr.group(1)
        bold = 'b="1"' in (re.search(r"<a:rPr[^>]*>", sp).group(0) if re.search(r"<a:rPr[^>]*>", sp) else "")
        typeface = "Helvetica Neue"
        latin = re.search(r'<a:latin typeface="([^"]+)"', sp)
        if latin:
            typeface = latin.group(1)
        algn = re.search(r'<a:pPr[^>]*algn="(\w+)"', sp)
        align = algn.group(1) if algn else "l"

        font = pick_font(typeface, int(round(size_pt * scale)))
        fill = hex_to_rgb(color)

        # Wrap the same way the layout engine does: latin breaks on spaces,
        # CJK breaks per character.
        units = []
        word = ""
        for ch in text:
            if is_cjk(ch) or ch == " ":
                if word:
                    units.append(word)
                    word = ""
                units.append(ch)
            else:
                word += ch
        if word:
            units.append(word)

        lines, cur = [], ""
        for unit in units:
            probe = cur + unit
            if draw.textlength(probe, font=font) <= w or not cur.strip():
                cur = probe
            else:
                lines.append(cur.rstrip())
                cur = "" if unit == " " else unit
        if cur.strip():
            lines.append(cur.rstrip())

        line_h = size_pt * 1.2 * scale
        for i, line in enumerate(lines):
            tw = draw.textlength(line, font=font)
            if align == "ctr":
                tx = x + (w - tw) / 2.0
            elif align == "r":
                tx = x + w - tw
            else:
                tx = x
            draw.text((tx, y + i * line_h), line, font=font, fill=fill)

    out_path = os.path.join(out_dir, f"slide-{index:02d}.png")
    img.save(out_path)
    return out_path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("deck")
    ap.add_argument("-o", "--out", default="examples/output/preview")
    ap.add_argument("--scale", type=float, default=1.5)
    args = ap.parse_args()

    if not os.path.exists(args.deck):
        print(f"deck not found: {args.deck}", file=sys.stderr)
        return 2

    os.makedirs(args.out, exist_ok=True)
    width = int(SLIDE_W_PT * args.scale)
    height = int(SLIDE_H_PT * args.scale)

    with zipfile.ZipFile(args.deck) as zf:
        names = parse_slides(zf)
        for i, name in enumerate(names, start=1):
            xml = zf.read(name).decode("utf-8")
            path = render_slide(xml, width, height, args.scale, i, args.out)
            print(f"rendered {path}")


if __name__ == "__main__":
    sys.exit(main())
