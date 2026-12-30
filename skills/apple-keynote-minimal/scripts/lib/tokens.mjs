/**
 * Apple Keynote Minimal — design tokens.
 * Canvas unit = point (pt). A 16:9 PPTX slide is 960 x 540 pt.
 * Every number in this file is the single source of truth for the deck.
 */

export const CANVAS = { w: 960, h: 540 };

export const COLORS = {
  bgBlack: '000000',
  vignetteInner: '2B3036',
  vignetteMid: '14171A',
  vignetteEdge: '050506',
  textPrimary: 'FFFFFF',
  textSecondary: 'A0A0A5',
  accent: '00A1FF'
};

export const FONTS = {
  latin: 'Helvetica Neue',
  cjk: 'PingFang SC'
};

/** Type scale, in pt. Role -> default size. */
export const TYPE = {
  title: 96,
  stat: 120,
  body: 28,
  micro: 16
};

/** Allowed size band per role (pt). */
export const TYPE_RANGE = {
  title: [96, 120],
  stat: [96, 120],
  body: [24, 32],
  micro: [14, 18]
};

export const LIMITS = {
  /** Maximum share of the canvas that rendered text ink may occupy. */
  textAreaRatio: 0.35,
  /** Maximum number of distinct accent colors in one deck. */
  accentColorCount: 1,
  /** Maximum number of core messages per slide. */
  coreMessagesPerSlide: 1,
  /** Only these roles may carry the accent color. */
  accentRoles: ['stat', 'cta']
};

export const TRANSITION = {
  type: 'fade',
  durationMs: 700,
  speed: 'slow'
};

export const LAYOUT = {
  margin: 72,
  gutter: 48,
  lineSpacing: 1.2,
  charSpacingTitle: -1,
  charSpacingMicro: 160
};

export function isCJK(text) {
  return /[\u1100-\u11FF\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/.test(String(text || ''));
}

export function fontFor(text) {
  return isCJK(text) ? FONTS.cjk : FONTS.latin;
}
