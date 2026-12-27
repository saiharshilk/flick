import { drawDateStamp } from './digicam.js';

// Output brightness at black, quarter, middle, three-quarter and white.
// RGB offsets interpolate from shadows to highlights.
const profiles = {
  'portrait 400': {
    tagline: '35mm negative · soft light, warm skin',
    curve: [13, 75, 145, 205, 249], sat: .89,
    low: [-2, 2, 4], high: [8, 2, -8], grain: 8,
  },
  'toy 120': {
    tagline: 'plastic lens · soft edges, dark corners',
    curve: [15, 54, 134, 213, 250], sat: 1.12,
    low: [1, 9, 4], high: [9, -3, -12], grain: 15, falloff: .69, toy: true,
  },
  'silver': {
    tagline: 'black & white · deep blacks, textured grain',
    curve: [3, 43, 133, 217, 253], sat: 0, grain: 19, detail: .22,
  },
  'pocket 07': {
    tagline: 'compact CCD · cool whites, noisy shadows',
    curve: [2, 58, 138, 211, 255], sat: 1.14,
    low: [-2, 0, 7], high: [-5, 1, 5], ccd: true, falloff: .13,
  },
  'chrome': {
    tagline: 'mirrorless · muted color, cool shadows',
    curve: [8, 50, 128, 197, 246], sat: .72,
    low: [-8, 5, 11], high: [5, 2, -5], detail: .16,
  },
  'positive': {
    tagline: 'street compact · vivid color, crisp detail',
    curve: [1, 47, 127, 208, 254], sat: 1.28, detail: .34,
  },
  'studio': {
    tagline: 'full frame · clean detail, open shadows',
    curve: [0, 74, 135, 193, 250], sat: 1.03, detail: .48,
  },
};

export const looks = Object.fromEntries(Object.entries(profiles).map(([label, p]) => [
  label.replace(' ', '-'),
  { label, tagline: p.tagline, quality: .97, run: (source, opts) => render(source, opts, p) },
]));

function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d', { willReadFrequently: true });
}

function render(source, { width: w, height: h, seed, dateStamp }, p) {
  const { curve, sat, low = [0,0,0], high = [0,0,0], grain = 0, detail = 0 } = p;
  const ctx = surface(w, h);
  ctx.drawImage(source, 0, 0, w, h);
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Resample once for local contrast or lens diffusion. Read back in
  // strips so full-resolution photos don't need two extra pixel buffers.
  const scale = Math.min(.5, (p.toy ? 150 : p.ccd ? 850 : 600) / Math.max(w, h));
  const soft = surface(Math.max(1, Math.round(w*scale)), Math.max(1, Math.round(h*scale)));
  soft.imageSmoothingQuality = 'high';
  soft.drawImage(ctx.canvas, 0, 0, soft.canvas.width, soft.canvas.height);
  const strip = surface(w, 128);
  for (let top = 0; top < h; top += 128) {
    const rows = Math.min(128, h - top);
    strip.drawImage(soft.canvas, 0, -top, w, h);
    const blurred = strip.getImageData(0, 0, w, rows).data;
    const image = ctx.getImageData(0, 0, w, rows);
    const px = image.data;
    for (let i = 0; i < px.length; i += 4) {
      const x = (i/4 % w + .5)*2/w - 1;
      const y = (top + Math.floor(i/4/w) + .5)*2/h - 1;
      const radius = (x*x + y*y)*.5;
      const light = 1 - (p.falloff || 0)*radius*radius;
      const luma = .27*px[i] + .65*px[i+1] + .08*px[i+2];
      const t = luma/255;
      const k = Math.min(3, Math.floor(t*4));
      const tone = curve[k] + (curve[k+1]-curve[k])*(t*4-k);
      const noise = grain ? grain*(random()+random()-1)*(.45+2*t*(1-t)) : 0;
      const sharp = p.toy ? -Math.min(.96, .12+radius*1.4) : p.ccd ? -.6*(1-t) : detail;
      const local = .27*blurred[i] + .65*blurred[i+1] + .08*blurred[i+2];
      for (let c = 0; c < 3; c++) {
        const delta = p.toy || p.ccd ? px[i+c]-blurred[i+c] : luma-local;
        const texture = p.ccd ? (random()-.5)*32*(1-t)**2 : noise;
        px[i+c] = light*(tone + sat*(px[i+c]-luma) + sharp*delta
          + low[c]*(1-t) + high[c]*t) + texture;
      }
    }
    ctx.putImageData(image, 0, top);
  }
  soft.canvas.width = strip.canvas.width = 0;
  if (dateStamp) drawDateStamp(ctx, w, h, dateStamp);
  return ctx.canvas;
}
