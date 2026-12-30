#!/usr/bin/env node
/**
 * Verify a built deck against the style rules.
 *
 * Usage:
 *   node verify.mjs <spec.json> <deck.pptx>
 *
 * Checks the spec (geometry, type scale, palette, ink area) and the rendered
 * PPTX (background treatment, fade-only transitions, absence of decorative
 * shapes or outlines).
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadSpec } from './lib/spec.mjs';
import { analyzeDeck } from './lib/analyze.mjs';
import { readSlideXml } from './lib/postprocess.mjs';

const TEXTBOX_PRST = /<a:prstGeom prst="(rect|roundRect)"[^>]*>/;
const APPROVED_FONTS = new Set(['Helvetica Neue', 'PingFang SC']);

function shapes(xml) {
  return xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || [];
}

/** A shape outline counts as visible only when <a:ln> carries a real paint. */
function hasVisibleOutline(spPr) {
  const ln = spPr.match(/<a:ln[^>]*>([\s\S]*?)<\/a:ln>/);
  if (!ln) return false;
  const body = ln[1].trim();
  if (body === '') return false;
  return !/<a:noFill\/>/.test(body);
}

/** A shape fill counts as visible when it is not explicitly none. */
function hasVisibleFill(spPr) {
  if (/<a:noFill\/>/.test(spPr)) return false;
  return /<a:solidFill>/.test(spPr) || /<a:gradFill/.test(spPr) || /<a:blipFill/.test(spPr);
}

function transitionChildren(xml) {
  const block = xml.match(/<p:transition[^>]*>([\s\S]*?)<\/p:transition>/);
  if (!block) return null;
  return (block[1].match(/<p:([a-zA-Z]+)[\s/>]/g) || []).map((t) => t.match(/<p:([a-zA-Z]+)/)[1]);
}

async function main() {
  const [specPath, deckPath] = process.argv.slice(2);
  if (!specPath || !deckPath) {
    console.error('Usage: node verify.mjs <spec.json> <deck.pptx>');
    process.exit(2);
  }

  const spec = loadSpec(resolve(specPath));
  const analysis = analyzeDeck(spec);
  const failures = [...analysis.violations];

  const buffer = readFileSync(resolve(deckPath));
  const slideXmls = await readSlideXml(buffer);

  if (slideXmls.length !== spec.slides.length) {
    failures.push({
      slide: null,
      rule: 'slide-count',
      message: `deck has ${slideXmls.length} slides, spec declares ${spec.slides.length}`
    });
  }

  slideXmls.forEach((slide, i) => {
    const n = i + 1;

    if (!slide.xml.includes('<p:bg>')) {
      failures.push({ slide: n, rule: 'background', message: 'slide has no <p:bg> element' });
    }

    const children = transitionChildren(slide.xml);
    if (children === null) {
      failures.push({ slide: n, rule: 'transition', message: 'slide has no <p:transition>' });
    } else if (children.length !== 1 || children[0] !== 'fade') {
      failures.push({
        slide: n,
        rule: 'transition',
        message: `transition must be fade only, found: ${children.join(', ') || 'none'}`
      });
    }

    for (const sp of shapes(slide.xml)) {
      const isTextBox = sp.includes('<p:txBody>');
      if (!isTextBox) {
        failures.push({ slide: n, rule: 'decor', message: 'slide contains a non-text shape' });
        continue;
      }
      const spPr = sp.match(/<p:spPr>[\s\S]*?<\/p:spPr>/);
      if (spPr) {
        if (hasVisibleFill(spPr[0])) {
          failures.push({ slide: n, rule: 'decor', message: 'text shape carries a visible fill' });
        }
        if (hasVisibleOutline(spPr[0])) {
          failures.push({ slide: n, rule: 'decor', message: 'text shape carries a visible outline' });
        }
      }
      if (!TEXTBOX_PRST.test(sp)) {
        failures.push({ slide: n, rule: 'decor', message: 'text shape uses a decorative geometry' });
      }

      const typefaces = (sp.match(/<a:latin typeface="([^"]+)"/g) || [])
        .map((t) => t.match(/typeface="([^"]+)"/)[1]);
      for (const face of typefaces) {
        if (!APPROVED_FONTS.has(face)) {
          failures.push({
            slide: n,
            rule: 'font',
            message: `font "${face}" is outside the approved list (${[...APPROVED_FONTS].join(', ')})`
          });
        }
      }
    }
  });

  const maxRatio = analysis.slides.length
    ? Math.max(...analysis.slides.map((s) => s.inkRatio))
    : 0;

  console.log(`\nVerifying ${deckPath}`);
  console.log(`  slides: ${slideXmls.length}`);
  console.log(`  accent colors: ${analysis.accentColors.join(', ') || 'none'}`);
  console.log(`  max text area: ${(maxRatio * 100).toFixed(1)}% (limit 35%)`);

  if (failures.length) {
    console.error(`\nFAIL — ${failures.length} issue(s):\n`);
    for (const f of failures) {
      const where = f.slide ? `slide ${f.slide}` : 'deck';
      console.error(`  [${f.rule}] ${where}: ${f.message}`);
    }
    process.exit(1);
  }

  console.log('\nPASS — all style rules satisfied.\n');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
