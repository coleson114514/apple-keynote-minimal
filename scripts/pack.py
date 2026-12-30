#!/usr/bin/env python3
"""
Package the repository for release (zip upload).

Usage:
    python scripts/pack.py [--out apple-keynote-minimal-release.zip]

Excludes node_modules and build output so the archive contains only source,
docs, the example spec and the preview images.
"""

import argparse
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# "preview" is excluded only under examples/output (build artifacts);
# docs/preview holds the README screenshots and must ship.
EXCLUDE_DIRS = {"node_modules", ".git", "output", "__pycache__"}
INCLUDE_FILES = [
    "README.md",
    "INSTALL.md",
    "LICENSE",
    "package.json",
    "package-lock.json",
    ".gitignore",
]


def collect(root):
    files = []
    for base, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
        for name in names:
            full = os.path.join(base, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            if rel.startswith("examples/") and not rel.endswith("launch.spec.json"):
                continue
            if rel in ("scripts/pack.py", "scripts/gh.mjs", "scripts/pack.mjs"):
                continue
            files.append(rel)
    return files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(ROOT, "..", "apple-keynote-minimal-release.zip"))
    args = ap.parse_args()

    out = os.path.abspath(args.out)
    files = collect(ROOT)
    for name in INCLUDE_FILES:
        if os.path.exists(os.path.join(ROOT, name)) and name not in files:
            files.append(name)

    os.makedirs(os.path.dirname(out), exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in sorted(files):
            zf.write(os.path.join(ROOT, rel), f"apple-keynote-minimal/{rel}")

    size = os.path.getsize(out)
    print(f"Packed {len(files)} files -> {out}")
    print(f"Size: {size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
