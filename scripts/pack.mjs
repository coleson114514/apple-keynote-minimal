#!/usr/bin/env node
/**
 * Package the repo for publishing (GitHub release / zip upload).
 *
 * Usage:
 *   node scripts/pack.mjs [--out ../apple-keynote-minimal-release.zip]
 *
 * node_modules and build output are excluded so the archive contains only
 * source, docs and the example spec.
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import JSZip from 'jszip';

const ROOT = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

const EXCLUDE_DIRS = new Set(['node_modules', '.git', 'output', 'preview']);
const INCLUDE_FILES = [
  'README.md',
  'INSTALL.md',
  'LICENSE',
  'package.json',
  'package-lock.json',
  '.gitignore'
];

function collect(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (EXCLUDE_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      collect(full, files);
    } else {
      const rel = relative(ROOT, full).split(sep).join('/');
      if (rel.startsWith('examples/') && !rel.endsWith('launch.spec.json')) continue;
      if (rel.startsWith('scripts/') && (rel.includes('pack.mjs'))) continue;
      files.push(rel);
    }
  }
  return files;
}

async function main() {
  const argv = process.argv.slice(2);
  let out = resolve(ROOT, '..', 'apple-keynote-minimal-release.zip');
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out = resolve(argv[++i]);
  }

  const files = collect(ROOT);
  for (const f of INCLUDE_FILES) {
    try {
      statSync(join(ROOT, f));
      if (!files.includes(f)) files.push(f);
    } catch { /* optional file */ }
  }

  const zip = new JSZip();
  for (const rel of files) {
    zip.file(rel, readFileSync(join(ROOT, rel)));
  }
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  writeFileSync(out, buf);

  console.log(`Packed ${files.length} files -> ${out}`);
  console.log(`Size: ${(buf.length / 1024).toFixed(1)} KB`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
