/**
 * PptxGenJS renderer.
 *
 * Canvas is 960 x 540 pt; PowerPoint widescreen is 13.333 x 7.5 in.
 * 1 pt = 1/72 in, so points are converted on the way out.
 */

import Pptxgen from 'pptxgenjs';
import { CANVAS, COLORS } from './tokens.mjs';

const PT = 1 / 72;
const SLIDE_W_IN = CANVAS.w * PT;
const SLIDE_H_IN = CANVAS.h * PT;

export async function renderDeck(spec, { layoutOf }) {
  const pptx = new Pptxgen();
  pptx.defineLayout({ name: 'APPLE_16x9', width: SLIDE_W_IN, height: SLIDE_H_IN });
  pptx.layout = 'APPLE_16x9';
  pptx.author = spec.author || 'apple-keynote-minimal';
  pptx.title = spec.title || 'Untitled deck';
  pptx.subject = spec.subtitle || '';
  pptx.company = spec.company || '';

  const slides = [];
  for (const slideSpec of spec.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.bgBlack };

    const elements = layoutOf(slideSpec);
    for (const el of elements) {
      slide.addText(el.text, {
        x: el.x * PT,
        y: el.y * PT,
        w: el.w * PT,
        h: el.h * PT,
        fontSize: el.size,
        bold: el.bold,
        color: el.color,
        fontFace: el.fontFace,
        align: el.align,
        valign: 'top',
        margin: 0,
        wrap: true,
        lineSpacing: el.size * 1.2,
        charSpacing: el.tracking ? el.tracking / 100 : undefined,
        isTextBox: true
      });
    }
    slides.push({ spec: slideSpec, elements });
  }

  const buffer = await pptx.write({ outputType: 'nodebuffer' });
  return { buffer, slides };
}
