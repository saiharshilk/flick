import { drawDateStamp } from './digicam.js';

// Output brightness at black, quarter, middle, three-quarter and white.
// RGB offsets interpolate from shadows to highlights.
const profiles = {
  'portrait 400': {
    tagline: '35mm negative · warm color, fine grain',
    curve: [5, 68, 131, 192, 251], sat: 1.07,
    low: [-6, 2, -6], high: [6, 2, -8], grain: 6,
  },
  'portra-air': {
    tagline: 'EI 200 inspiration · luminous midtones',
    curve: [9, 86, 143, 202, 251], sat: 1.08, negative: true,
    low: [1, 1, -3], high: [3, 1, -4], grain: 6,
  },
  'toy 120': {
    tagline: 'plastic lens · soft edges, dark corners',
    curve: [15, 54, 134, 213, 250], sat: 1.03,
    grain: 11, falloff: .35, toy: true,
  },
  'silver': {
    tagline: 'HP5 Plus · open shadows, fine texture',
    curve: [5, 93, 155, 217, 251], sat: 0, grain: 10, detail: .07,
  },
  'pocket 07': {
    tagline: 'compact CCD · bright color, adaptive shadow texture',
    curve: [2, 58, 138, 211, 255], sat: 1.09,
    ccd: true, falloff: .13,
  },
  'chrome': {
    tagline: 'mirrorless · muted color, cool shadows',
    curve: [0, 58, 129, 197, 254], sat: .79, chrome: true,
    low: [-2, 1, 3], high: [1, 0, 2], detail: .16,
  },
  'positive': {
    tagline: 'street compact · vivid color, crisp detail',
    curve: [0, 47, 119, 190, 255], sat: 1.01, detail: .19,
    low: [-2, 0, 2], high: [2, 0, -1],
  },
  'sony-fl': {
    tagline: 'film style · crisp skies, rich greens',
    curve: [1, 78, 161, 222, 254], sat: .73, landscape: true, detail: .16,
    low: [-3, 1, 0], high: [-5, 3, -6],
  },
  'sony-in': {
    tagline: 'instant · matte blacks, quiet color',
    curve: [17, 95, 157, 203, 250], sat: .66,
    high: [-1, 1, -6],
  },
  'eterna': {
    tagline: 'bleach bypass · steely light, hard contrast',
    curve: [3, 54, 129, 212, 255], sat: .43, detail: .18,
    low: [-1, 0, 1], high: [-1, 0, 1],
  },
  'pen': {
    tagline: 'pop art · bright, punchy color',
    curve: [3, 60, 146, 215, 255], sat: 1.58, detail: .12,
  },
  'gx9': {
    tagline: 'L.Monochrome D · graphic light and shade',
    curve: [5, 55, 126, 205, 254], sat: 0, detail: .26,
  },
  'studio': {
    tagline: 'full frame · clean detail, open shadows',
    curve: [0, 78, 139, 197, 250], sat: 1.075, detail: .48,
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
  // Estimate scene brightness from a small sample when the original ISO is unknown.
  let noiseGain = 0, lift = 0;
  if (p.ccd || p.negative) {
    const meter = surface(16, 16);
    meter.drawImage(source, 0, 0, 16, 16);
    const pixels = meter.getImageData(0, 0, 16, 16).data;
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4) sum += pixels[i+1];
    // Darker sources need more lift to approach the brighter EI 200 scans.
    lift = Math.max(0, Math.min(1, (149 - sum / 256) / 65));
    noiseGain = Math.max(.08, Math.min(1, (155 - sum / 256) / 95));
  }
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
    const image = ctx.getImageData(0, top, w, rows);
    const px = image.data;
    for (let i = 0; i < px.length; i += 4) {
      const x = (i/4 % w + .5)*2/w - 1;
      const y = (top + Math.floor(i/4/w) + .5)*2/h - 1;
      const radius = (x*x + y*y)*.5;
      // The 6×6 scans keep most of the frame bright, then drop near the corners.
      const light = 1 - (p.falloff || 0)*radius*radius;
      const luma = .27*px[i] + .65*px[i+1] + .08*px[i+2];
      const t = luma/255;
      const k = Math.min(3, Math.floor(t*4));
      let chroma = sat;
      if (p.chrome) {
        const magenta = Math.max(0, Math.min(px[i], px[i+2]) - px[i+1]);
        chroma -= .32 * Math.min(1, magenta / 80);
      }
      let cyan = 0;
      if (p.landscape) {
        const green = px[i+1] - Math.max(px[i], px[i+2]);
        const blue = px[i+2] - Math.max(px[i], px[i+1]);
        chroma += .23 * Math.min(1, Math.max(0, green, blue) / 45);
        // Shift saturated blues toward cyan without tinting gray subjects.
        cyan = Math.min(1, Math.max(0, blue) / 95) * (1-t);
        chroma -= .17 * cyan;
      }
      let tone = curve[k] + (curve[k+1]-curve[k])*(t*4-k);
      if (p.negative) {
        // Lift lower midtones and taper toward white to keep dress detail.
        tone += lift * 375 * t * (1-t) * (1-t);
        chroma -= .09 * lift;
      }
      if (p.landscape) tone += 25 * cyan;
      const noise = grain ? grain*(random()+random()-1)*(.45+2*t*(1-t)) : 0;
      const sharp = p.toy ? -Math.min(.96, .12+radius*1.4) : p.ccd ? -.90*noiseGain*(1-.35*t) : detail;
      const local = .27*blurred[i] + .65*blurred[i+1] + .08*blurred[i+2];
      for (let c = 0; c < 3; c++) {
        const delta = p.toy || p.ccd ? px[i+c]-blurred[i+c] : luma-local;
        const texture = p.ccd ? (random()-.5)*10*noiseGain*(1-t)**2 : noise;
        px[i+c] = light*(tone + chroma*(px[i+c]-luma) + sharp*delta
          + cyan * (c === 1 ? 14 : c === 0 ? -24 : -16)
          + low[c]*(1-t) + high[c]*t) + texture;
      }
    }
    ctx.putImageData(image, 0, top);
  }
  soft.canvas.width = strip.canvas.width = 0;
  if (dateStamp) drawDateStamp(ctx, w, h, dateStamp);
  return ctx.canvas;
}
