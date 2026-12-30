/**
 * Constraint analysis.
 *
 * Turns the style rules into pass/fail checks that run before and after a
 * render. Rules come from tokens.mjs so there is exactly one source of truth.
 */

import { CANVAS, COLORS, LIMITS, TYPE_RANGE, LAYOUT } from './tokens.mjs';
import { buildLayout, inkArea, overflows } from './layout.mjs';

const CANVAS_AREA = CANVAS.w * CANVAS.h;

export function analyzeDeck(spec) {
  const slides = [];
  const violations = [];
  const deckAccent = (spec.accent || COLORS.accent).replace('#', '').toUpperCase();
  const accentColors = new Set();

  spec.slides.forEach((slideSpec, index) => {
    const n = index + 1;
    let elements;
    try {
      elements = buildLayout(slideSpec, deckAccent);
    } catch (err) {
      violations.push({ slide: n, rule: 'layout', message: err.message });
      return;
    }

    const area = inkArea(elements);
    const ratio = area / CANVAS_AREA;
    if (ratio > LIMITS.textAreaRatio) {
      violations.push({
        slide: n,
        rule: 'text-area',
        message: `text fills ${(ratio * 100).toFixed(1)}% of the canvas, limit is ${LIMITS.textAreaRatio * 100}%`
      });
    }

    for (const el of elements) {
      if (el.color === deckAccent) accentColors.add(el.color);
      const band = TYPE_RANGE[el.role];
      if (band && (el.size < band[0] || el.size > band[1])) {
        violations.push({
          slide: n,
          rule: 'type-scale',
          message: `"${el.text.slice(0, 24)}" is ${el.size}pt, role "${el.role}" allows ${band[0]}-${band[1]}pt`
        });
      }
      if (el.color !== COLORS.textPrimary && el.color !== COLORS.textSecondary && el.color !== deckAccent) {
        violations.push({
          slide: n,
          rule: 'palette',
          message: `color #${el.color} is outside the approved palette`
        });
      }
    }

    const over = overflows(elements);
    for (const message of over) {
      violations.push({ slide: n, rule: 'overflow', message });
    }

    slides.push({ index: n, spec: slideSpec, elements, inkArea: area, inkRatio: ratio });
  });

  if (accentColors.size > LIMITS.accentColorCount) {
    violations.push({
      slide: null,
      rule: 'accent',
      message: `deck uses ${accentColors.size} accent colors, limit is ${LIMITS.accentColorCount}`
    });
  }

  return { slides, violations, deckAccent, accentColors: [...accentColors] };
}
