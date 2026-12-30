/** Deck spec loading and normalization. */

import { readFileSync } from 'node:fs';
import { COLORS } from './tokens.mjs';
import { LAYOUT_TYPES } from './layout.mjs';

export function loadSpec(path) {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  return normalizeSpec(raw);
}

export function normalizeSpec(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Spec must be a JSON object');
  if (!Array.isArray(raw.slides) || raw.slides.length === 0) {
    throw new Error('Spec must contain a non-empty "slides" array');
  }

  const spec = {
    title: raw.title || 'Untitled deck',
    subtitle: raw.subtitle || '',
    author: raw.author || '',
    company: raw.company || '',
    accent: (raw.accent || COLORS.accent).replace('#', '').toUpperCase(),
    slides: raw.slides.map((slide, i) => {
      if (!slide || typeof slide !== 'object') throw new Error(`Slide ${i + 1} must be an object`);
      if (!LAYOUT_TYPES.includes(slide.type)) {
        throw new Error(
          `Slide ${i + 1} has type "${slide.type}". Supported types: ${LAYOUT_TYPES.join(', ')}`
        );
      }
      return slide;
    })
  };
  return spec;
}
