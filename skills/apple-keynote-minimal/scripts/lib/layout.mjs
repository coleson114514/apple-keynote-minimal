/**
 * Layout engine.
 *
 * Every layout returns a flat list of text elements measured in points on a
 * 960 x 540 canvas. Elements are measured BEFORE rendering so overflow and
 * ink-area violations are caught in the build step, not in front of an audience.
 *
 * Element shape:
 *   { text, size, color, bold, align, x, y, w, h, tracking, role }
 *   role: 'title' | 'body' | 'micro' | 'stat' | 'cta' | 'accent'
 */

import { CANVAS, COLORS, TYPE, TYPE_RANGE, LAYOUT, LIMITS, fontFor } from './tokens.mjs';
import { measureText } from './text-metrics.mjs';

const CENTER_W = 816;   // 960 - 2 * 72
const NARROW_W = 700;
const COLUMN_W = 372;
const COLUMN_GAP = 48;

function measure(el) {
  return measureText(el.text, {
    fontSize: el.size,
    bold: el.bold,
    maxWidthPt: el.w,
    lineSpacing: LAYOUT.lineSpacing,
    charSpacing: el.tracking ? el.tracking / 100 : 0
  });
}

function box(text, opts) {
  const el = {
    text: String(text ?? ''),
    size: opts.size,
    color: opts.color,
    bold: opts.bold ?? true,
    align: opts.align ?? 'center',
    role: opts.role ?? 'body',
    tracking: opts.tracking ?? 0,
    w: opts.w ?? CENTER_W,
    x: opts.x ?? (CANVAS.w - (opts.w ?? CENTER_W)) / 2,
    y: 0,
    h: 0
  };
  const m = measure(el);
  el.h = m.height;
  el.measured = m;
  return el;
}

/** Vertically center a stack of elements as one visual block. */
function stack(elements, gap) {
  const total = elements.reduce((sum, el) => sum + el.h, 0) + gap * (elements.length - 1);
  let y = (CANVAS.h - total) / 2;
  for (const el of elements) {
    el.y = y;
    y += el.h + gap;
  }
  return elements;
}

function accentAllowed(spec) {
  return spec.accent === true;
}

/** Only `stat` carries the accent flag; every other layout must ignore it
 *  loudly rather than silently dropping a design decision. */
function assertAccentFlag(spec, type) {
  if (spec.accent === undefined || spec.accent === false) return;
  if (type !== 'stat') {
    throw new Error(
      `Slide type "${type}" does not support "accent". The accent flag is only valid on "stat" ` +
      '(use a `cta` on a closing slide for an accented verb).'
    );
  }
}

const layouts = {
  cover(spec) {
    const els = [];
    if (spec.eyebrow) {
      els.push(box(spec.eyebrow, {
        size: TYPE.micro, color: COLORS.textSecondary, bold: true,
        role: 'micro', tracking: LAYOUT.charSpacingMicro, w: NARROW_W
      }));
    }
    els.push(box(spec.title, {
      size: spec.titleSize ?? TYPE.title, color: COLORS.textPrimary,
      role: 'title', w: CENTER_W
    }));
    if (spec.subtitle) {
      els.push(box(spec.subtitle, {
        size: TYPE.body, color: COLORS.textSecondary, bold: false,
        role: 'body', w: NARROW_W
      }));
    }
    return stack(els, spec.eyebrow ? 22 : 0);
  },

  statement(spec) {
    return stack([
      box(spec.text, {
        size: spec.textSize ?? TYPE.title, color: COLORS.textPrimary,
        role: 'title', w: CENTER_W
      })
    ], 0);
  },

  stat(spec) {
    const els = [
      box(spec.value, {
        size: TYPE.stat,
        color: accentAllowed(spec) ? COLORS.accent : COLORS.textPrimary,
        role: accentAllowed(spec) ? 'stat' : 'title',
        w: CENTER_W
      })
    ];
    if (spec.label) {
      els.push(box(spec.label, {
        size: TYPE.body, color: COLORS.textSecondary, bold: false,
        role: 'body', w: NARROW_W
      }));
    }
    return stack(els, 28);
  },

  list(spec) {
    const els = [
      box(spec.title, {
        size: spec.titleSize ?? TYPE.title, color: COLORS.textPrimary,
        role: 'title', w: CENTER_W
      })
    ];
    const itemEls = (spec.items || []).map((item) => box(item, {
      size: TYPE.body, color: COLORS.textSecondary, bold: false,
      role: 'body', w: NARROW_W
    }));
    const gap = 18;
    const block = itemEls.reduce((sum, el) => sum + el.h, 0) + gap * Math.max(0, itemEls.length - 1);
    const groupH = els[0].h + 40 + block;
    let y = (CANVAS.h - groupH) / 2;
    els[0].y = y;
    y += els[0].h + 40;
    for (const el of itemEls) { el.y = y; y += el.h + gap; }
    return [...els, ...itemEls];
  },

  split(spec) {
    const title = box(spec.title, {
      size: spec.titleSize ?? TYPE.title, color: COLORS.textPrimary,
      role: 'title', w: CENTER_W
    });
    const left = spec.left || {};
    const right = spec.right || {};
    const cols = [];
    for (const [col, key] of [[left, 'left'], [right, 'right']]) {
      const x = key === 'left' ? LAYOUT.margin : LAYOUT.margin + COLUMN_W + COLUMN_GAP;
      const items = [];
      if (col.heading) {
        items.push(box(col.heading, {
          size: TYPE.body, color: COLORS.textPrimary, bold: true,
          role: 'body', w: COLUMN_W, x
        }));
      }
      if (col.body) {
        items.push(box(col.body, {
          size: 24, color: COLORS.textSecondary, bold: false,
          role: 'body', w: COLUMN_W, x
        }));
      }
      cols.push(items);
    }
    const colH = Math.max(...cols.map((c) => c.reduce((s, e) => s + e.h, 0)));
    const groupH = title.h + 44 + colH;
    let y = (CANVAS.h - groupH) / 2;
    title.y = y;
    y += title.h + 44;
    for (const c of cols) {
      let cy = y;
      for (const el of c) { el.y = cy; cy += el.h + 14; }
    }
    return [title, ...cols.flat()];
  },

  quote(spec) {
    const els = [
      box(spec.quote, {
        size: spec.quoteSize ?? TYPE.title, color: COLORS.textPrimary,
        role: 'title', w: CENTER_W - 40
      })
    ];
    if (spec.attribution) {
      els.push(box(spec.attribution, {
        size: TYPE.micro, color: COLORS.textSecondary, bold: true,
        role: 'micro', tracking: LAYOUT.charSpacingMicro, w: NARROW_W
      }));
    }
    return stack(els, 34);
  },

  closing(spec) {
    const els = [
      box(spec.title, {
        size: spec.titleSize ?? TYPE.title, color: COLORS.textPrimary,
        role: 'title', w: CENTER_W
      })
    ];
    if (spec.cta) {
      els.push(box(spec.cta, {
        size: TYPE.body, color: COLORS.accent, bold: true, role: 'cta', w: NARROW_W
      }));
    }
    return stack(els, 30);
  }
};

export const LAYOUT_TYPES = Object.keys(layouts);

export function buildLayout(spec, deckAccent) {
  const fn = layouts[spec.type];
  if (!fn) {
    throw new Error(`Unknown slide type "${spec.type}". Supported: ${LAYOUT_TYPES.join(', ')}`);
  }
  assertAccentFlag(spec, spec.type);

  // Every size override a spec can set is range-checked here, so a spec
  // cannot smuggle a type scale past the analyzer.
  for (const [field, role] of [['titleSize', 'title'], ['textSize', 'title'], ['quoteSize', 'title']]) {
    if (spec[field] === undefined) continue;
    const size = Number(spec[field]);
    const band = TYPE_RANGE[role];
    if (!Number.isFinite(size)) {
      throw new Error(`"${field}" must be a number, received "${spec[field]}"`);
    }
    if (size < band[0] || size > band[1]) {
      throw new Error(
        `"${field}" ${size}pt is outside the allowed range ${band[0]}-${band[1]}pt`
      );
    }
  }

  const els = fn(spec);
  for (const el of els) {
    el.fontFace = fontFor(el.text);
    el.isAccent = el.color === deckAccent;
    if (el.isAccent && !LIMITS.accentRoles.includes(el.role)) {
      throw new Error(
        `Accent color used on role "${el.role}". Accent is only allowed on: ${LIMITS.accentRoles.join(', ')}.`
      );
    }
  }
  return els;
}

/** Total ink area of a slide, in square points. */
export function inkArea(elements) {
  let area = 0;
  for (const el of elements) {
    const m = el.measured;
    const lineHeight = el.size * LAYOUT.lineSpacing;
    for (const line of m.lines) area += line.width * lineHeight;
  }
  return area;
}

/** Report elements that overflow the canvas or their own box. */
export function overflows(elements) {
  const issues = [];
  for (const el of elements) {
    if (el.x < 0 || el.x + el.w > CANVAS.w) {
      issues.push(`"${el.text.slice(0, 24)}" exceeds horizontal canvas bounds`);
    }
    if (el.y < 0 || el.y + el.h > CANVAS.h) {
      issues.push(`"${el.text.slice(0, 24)}" exceeds vertical canvas bounds`);
    }
    const longest = Math.max(...el.measured.lines.map((l) => l.width), 0);
    if (longest > el.w + 0.5) {
      issues.push(`"${el.text.slice(0, 24)}" overflows its text box (${longest.toFixed(1)}pt > ${el.w}pt)`);
    }
  }
  return issues;
}
