/**
 * OOXML post-processing.
 *
 * PptxGenJS cannot emit a radial-gradient slide background or slide
 * transitions, so both are injected into the slide XML directly:
 *   - <p:bg> with an <a:gradFill path="circle"> radial vignette
 *   - <p:transition><p:fade/></p:transition> (fade only, per the style rules)
 */

import JSZip from 'jszip';
import { COLORS, TRANSITION } from './tokens.mjs';

function bgXml() {
  return (
    '<p:bg><p:bgPr>' +
    '<a:gradFill rotWithShape="1"><a:gsLst>' +
    `<a:gs pos="0"><a:srgbClr val="${COLORS.vignetteInner}"/></a:gs>` +
    `<a:gs pos="52000"><a:srgbClr val="${COLORS.vignetteMid}"/></a:gs>` +
    `<a:gs pos="100000"><a:srgbClr val="${COLORS.vignetteEdge}"/></a:gs>` +
    '</a:gsLst><a:path path="circle">' +
    '<a:fillToRect l="50000" t="50000" r="50000" b="50000"/>' +
    '</a:path></a:gradFill><a:effectLst/>' +
    '</p:bgPr></p:bg>'
  );
}

function transitionXml() {
  return (
    `<p:transition spd="${TRANSITION.speed}" advClick="1">` +
    '<p:fade/>' +
    '</p:transition>'
  );
}

export async function applyBackgroundAndTransitions(buffer, { background = 'vignette' } = {}) {
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  slideNames.sort((a, b) => {
    const na = Number(a.match(/slide(\d+)\.xml/)[1]);
    const nb = Number(b.match(/slide(\d+)\.xml/)[1]);
    return na - nb;
  });

  for (const name of slideNames) {
    let xml = await zip.file(name).async('string');

    if (background === 'vignette') {
      // PptxGenJS already writes a solid black <p:bg>; replace it with the
      // radial vignette rather than leaving a flat background behind.
      const existing = xml.match(/<p:bg>[\s\S]*?<\/p:bg>/);
      if (existing) {
        xml = xml.replace(existing[0], bgXml());
      } else {
        xml = xml.replace('<p:cSld>', `<p:cSld>${bgXml()}`);
      }
    }

    if (!xml.includes('<p:transition')) {
      const transition = transitionXml();
      if (xml.includes('<p:timing')) {
        xml = xml.replace('<p:timing', `${transition}<p:timing`);
      } else {
        xml = xml.replace('</p:sld>', `${transition}</p:sld>`);
      }
    }

    zip.file(name, xml);
  }

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

/** Read back slide XML for verification. */
export async function readSlideXml(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  names.sort((a, b) => Number(a.match(/slide(\d+)\.xml/)[1]) - Number(b.match(/slide(\d+)\.xml/)[1]));
  const out = [];
  for (const name of names) {
    out.push({ name, xml: await zip.file(name).async('string') });
  }
  return out;
}
