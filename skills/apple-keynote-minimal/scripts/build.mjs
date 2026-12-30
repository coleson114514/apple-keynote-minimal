#!/usr/bin/env node
/**
 * Build a deck from a JSON spec.
 *
 * Usage (Node 18+):
 *   node build.mjs <spec.json> [-o out.pptx] [--report out.report.json]
 *
 * The build fails loudly when a style rule is violated, so a deck that
 * renders is a deck that already satisfies the visual constraints.
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadSpec } from './lib/spec.mjs';
import { analyzeDeck } from './lib/analyze.mjs';
import { renderDeck } from './lib/render.mjs';
import { applyBackgroundAndTransitions } from './lib/postprocess.mjs';

function parseArgs(argv) {
  const args = { spec: null, out: null, report: null, background: 'vignette' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--out') args.out = argv[++i];
    else if (a === '--report') args.report = argv[++i];
    else if (a === '--background') args.background = argv[++i];
    else if (!args.spec) args.spec = a;
  }
  if (!args.spec) {
    console.error('Usage: node build.mjs <spec.json> [-o out.pptx] [--report out.report.json]');
    process.exit(2);
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const spec = loadSpec(resolve(args.spec));
  const outPath = resolve(args.out || 'output/deck.pptx');

  const analysis = analyzeDeck(spec);
  if (analysis.violations.length) {
    console.error('\nBuild aborted — style rule violations:\n');
    for (const v of analysis.violations) {
      const where = v.slide ? `slide ${v.slide}` : 'deck';
      console.error(`  [${v.rule}] ${where}: ${v.message}`);
    }
    console.error(`\n${analysis.violations.length} violation(s). Fix the spec and rebuild.\n`);
    process.exit(1);
  }

  const { buffer, slides } = await renderDeck(spec, {
    layoutOf: (slideSpec) => {
      const found = analysis.slides.find((s) => s.spec === slideSpec);
      return found.elements;
    }
  });

  const finalBuffer = await applyBackgroundAndTransitions(buffer, { background: args.background });

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, finalBuffer);

  const report = {
    spec: args.spec,
    output: outPath,
    slides: analysis.slides.map((s) => ({
      index: s.index,
      type: s.spec.type,
      inkAreaRatio: Number(s.inkRatio.toFixed(4)),
      elements: s.elements.map((el) => ({
        role: el.role,
        size: el.size,
        color: el.color,
        text: el.text
      }))
    })),
    accentColors: analysis.accentColors,
    violations: analysis.violations
  };
  if (args.report) {
    const reportPath = resolve(args.report);
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, JSON.stringify(report, null, 2));
  }

  console.log(`Built ${slides.length} slides -> ${outPath}`);
  for (const s of report.slides) {
    console.log(`  slide ${s.index} (${s.type})  text ${(s.inkAreaRatio * 100).toFixed(1)}% of canvas`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
