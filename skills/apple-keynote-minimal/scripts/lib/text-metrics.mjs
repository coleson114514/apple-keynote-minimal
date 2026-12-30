/**
 * Text measurement without font engines.
 *
 * Estimates ink width per line so a deck can be checked for overflow and for
 * the "text area <= 35% of canvas" rule before a single pixel is rendered.
 * Latin glyphs are approximated from a per-character table; CJK glyphs are
 * full-width. Numbers are deliberately conservative (over-estimate), because
 * a conservative measurement fails a deck early instead of late.
 */

const CJK_RE = /[\u1100-\u11FF\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/;

const NARROW = new Set('ilj|!.,:;\'`Itf()[]{}/\\');
const WIDE = new Set('mwMW@%');

export function charWidthEm(ch, bold) {
  if (CJK_RE.test(ch)) return 1.0;
  if (ch === ' ') return 0.28;
  if (ch === ' ') return 0.28;
  if (NARROW.has(ch)) return 0.32;
  if (WIDE.has(ch)) return 0.88;
  if (ch >= 'A' && ch <= 'Z') return 0.66;
  if (ch >= '0' && ch <= '9') return 0.56;
  const base = 0.55;
  return bold ? base * 1.04 : base;
}

function tokenize(text) {
  const tokens = [];
  let word = '';
  for (const ch of String(text)) {
    if (CJK_RE.test(ch) || ch === ' ') {
      if (word) { tokens.push({ text: word, cjk: false }); word = ''; }
      tokens.push({ text: ch, cjk: true });
    } else {
      word += ch;
    }
  }
  if (word) tokens.push({ text: word, cjk: false });
  return tokens;
}

function widthOf(text, bold) {
  let w = 0;
  for (const ch of text) w += charWidthEm(ch, bold);
  return w;
}

/**
 * Greedy wrap into lines that fit `maxWidthPt`.
 * Returns { lines: [{ text, width }], width, height, lineCount }.
 */
export function measureText(text, opts) {
  const fontSize = opts.fontSize;
  const bold = !!opts.bold;
  const lineSpacing = opts.lineSpacing ?? 1.2;
  const charSpacing = opts.charSpacing ?? 0;
  const maxWidthPt = opts.maxWidthPt ?? Infinity;

  const paragraphs = String(text ?? '').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    const tokens = tokenize(para);
    if (tokens.length === 0) {
      lines.push({ text: '', width: 0 });
      continue;
    }
    let current = '';
    let currentW = 0;
    const flush = () => {
      lines.push({ text: current.trimEnd(), width: currentW });
      current = '';
      currentW = 0;
    };
    for (const tok of tokens) {
      const tokW = widthOf(tok.text, bold) * fontSize + charSpacing * tok.text.length;
      if (currentW + tokW > maxWidthPt && currentW > 0) {
        flush();
        if (tok.cjk && tok.text === ' ') continue;
      }
      current += tok.text;
      currentW += tokW;
    }
    flush();
  }

  const width = lines.reduce((m, l) => Math.max(m, l.width), 0);
  const height = lines.length * fontSize * lineSpacing;
  return { lines, width, height, lineCount: lines.length };
}
