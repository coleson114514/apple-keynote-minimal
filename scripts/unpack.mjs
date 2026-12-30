#!/usr/bin/env node
/**
 * Decode the packaged release archive.
 *
 * Some environments block direct binary writes from the shell, so the release
 * is shipped as base64 alongside this script.
 *
 * Usage:
 *   node scripts/unpack.mjs [source.b64] [--out apple-keynote-minimal-release.zip]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const argv = process.argv.slice(2);
let src = 'examples/output/apple-keynote-minimal-release.zip.b64';
let out = 'apple-keynote-minimal-release.zip';

for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--out') out = argv[++i];
  else if (argv[i] === '--in') src = argv[++i];
  else if (!argv[i].startsWith('--')) src = argv[i];
}

const b64 = readFileSync(resolve(src), 'utf8').trim();
const buf = Buffer.from(b64, 'base64');

if (buf.slice(0, 2).toString() !== 'PK') {
  console.error('Decoded payload is not a zip archive.');
  process.exit(1);
}

writeFileSync(resolve(out), buf);
console.log(`Wrote ${out} (${buf.length} bytes)`);
