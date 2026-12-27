import { extractExif, readMeta, patchExif, insertExif } from './lib/meta.js';
import { digicam } from './lib/digicam.js';
import { moody } from './lib/moody.js';

import { looks } from './lib/looks.js';

const FILTERS = {
  digicam: { run: digicam, tagline: 'your photos, but from 2006', quality: 0.92 },
  moody: { run: moody, tagline: 'your photos, after dark', quality: 0.97 },
  ...looks,
};

// Safari can't make canvases over ~16.8MP. Bigger photos (24/48MP iPhone
// shots) are scaled to fit, keeping the exact aspect ratio.
const MAX_PIXELS = 16_000_000;
// Every export is at least 4K on its long side; smaller photos are scaled up.
const MIN_LONG_SIDE = 3840;
const PREVIEW_LONG = 900;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const $ = (id) => document.getElementById(id);
const picker = $('picker'), prints = $('prints'), hint = $('hint'), prompt = $('prompt');
const bar = $('bar'), saveAll = $('saveAll'), clearBtn = $('clear');
const stampBtn = $('stamp'), screen = $('screen'), flashbulb = $('flashbulb');

const items = [];
let queue = Promise.resolve();
let stampOn = false;
let filter = 'digicam';

// ---------- filter choice ----------

// Keep stable IDs for saved preferences and filenames.
const guide = {
  digicam: ['2006 Digicam', 'Warm pink tones, deep blacks and a soft glow around bright lights. Fine texture stays quieter in daylight and gets grainier in shadows.', 'Parties and flash snapshots'],
  moody: ['Moody', 'Darkens midtones and deepens blacks while keeping lamps bright. Fine detail stays crisp, with no added grain.', 'City lights and evening portraits'],
  'portrait-400': ['Kodak Portra 400', 'Lifts shadow detail and softens bright tones. Color gets richer with a hint of warmth and fine grain.', 'Portraits in window light'],
  'portra-air': ['Portra 400 · EI 200', 'A brighter interpretation inspired by Portra 400 exposed at ISO 200. Lifts darker photos more strongly and softens color. Try the standard version if the scene looks washed out.', 'Backlit portraits and weddings'],
  'toy-120': ['Holga 120N', 'The center stays clearer while the corners get darker and blurrier. Color stays close to the original with light grain and punchier contrast.', 'Centered subjects and dreamy landscapes'],
  silver: ['Ilford HP5 Plus', 'A black-and-white scan look with open shadows, bright midtones and visible grain. Highlights ease into white.', 'Street scenes and soft daylight'],
  'pocket-07': ['Canon PowerShot SD1000', 'Daylight stays fairly clean with bright colors. In dim scenes, the smallest details soften, especially in shadows.', 'Day trips and candid snapshots'],
  chrome: ['Fujifilm X100VI Classic Chrome', 'Subdues magentas and other bright colors and deepens shadows with a cool blue tint. Highlights stay close to neutral.', 'Travel photos and overcast streets'],
  positive: ['Ricoh GR III Positive Film', 'Positive Film deepens shadows and lower midtones. Crisp edges and restrained highlights help colors stand out.', 'Colorful signs and sunlit architecture'],
  'sony-fl': ['Sony α7 IV FL', 'Brighter midtones and restrained color make blues and greens stand out. Look at the sky and foliage.', 'Coastlines and leafy city streets'],
  'sony-in': ['Sony α7 IV IN', 'Dark tones turn charcoal and whites soften. Muted colors and low contrast give the picture a matte finish.', 'Quiet interiors and soft daylight'],
  eterna: ['Fujifilm X100VI Eterna Bleach Bypass', 'Deep shadows and bright highlights leave just a trace of cool color. Details in very dark areas may disappear.', 'Concrete, metal and rainy streets'],
  pen: ['Olympus PEN E-P7 Pop Art', 'Intensifies color and lifts midtones. Already vivid reds and greens can lose subtle shading.', 'Neon signs, painted walls and flowers'],
  gx9: ['Lumix GX9 L.Monochrome D', 'Deepens lower midtones and brightens highlights while keeping detail near black. Hard edges stand out without added grain.', 'Strong sunlight and architectural silhouettes'],
  studio: ['Modern Full Frame', 'Opens up shadows and sharpens fine textures while keeping colors close to the original. No added grain or dark corners.', 'Landscapes and clean product shots'],
};

const filterPills = Object.entries(FILTERS).map(([id, preset]) => {
  const button = el('button', 'look');
  button.type = 'button';
  button.dataset.filter = id;
  button.title = preset.tagline;
  const [name, description, subject] = guide[id];
  const sample = el('span', 'sample');
  button.append(sample, el('span', '', name));
  const info = el('button', 'info', 'ⓘ');
  info.type = 'button';
  info.setAttribute('aria-label', 'About ' + name);
  info.setAttribute('aria-haspopup', 'dialog');
  info.addEventListener('click', () => {
    $('lookName').textContent = name;
    $('lookText').textContent = description;
    $('lookUse').textContent = subject;
    $('guide').showModal();
    compare(id);
  });
  const card = el('div', 'choice');
  card.append(button, info);
  $('looks').append(card);
  return button;
});

const demo = new Image();
demo.src = './sample.jpg';
const split = $('split');
function moveDivider() {
  $('example').style.setProperty('--split', split.value + '%');
}
split.addEventListener('input', moveDivider);

let comparison = 0;
async function compare(id) {
  const request = ++comparison;
  const item = items[0];
  const source = item?.prepared?.img || demo;
  $('example').hidden = true;
  $('compareStatus').textContent = 'Developing preview…';
  try {
    await source.decode();
    if (request !== comparison) return;
    const scale = 800 / Math.max(source.naturalWidth, source.naturalHeight);
    const width = Math.max(1, Math.round(source.naturalWidth * scale));
    const height = Math.max(1, Math.round(source.naturalHeight * scale));
    const result = await FILTERS[id].run(source, { width, height, seed: item?.seed ?? 2006 });
    if (request !== comparison || !$('guide').open) return;
    $('before').src = source.src;
    $('after').replaceChildren(result);
    split.value = 50;
    moveDivider();
    $('example').hidden = false;
    $('compareStatus').textContent = 'Drag to compare';
  } catch {
    if (request === comparison) $('compareStatus').textContent = 'Preview unavailable. Try reopening this guide.';
  }
}

// Use one small center crop for the entire strip, independent of export size.
async function samples(item) {
  const crop = el('canvas');
  crop.width = crop.height = 160;
  if (item) {
    const { img } = item.prepared;
    const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
    crop.getContext('2d').drawImage(img, (w-side)/2, (h-side)/2, side, side, 0, 0, 160, 160);
  }
  for (const pill of filterPills) {
    const canvas = item && await FILTERS[pill.dataset.filter].run(crop, {
      width: 160, height: 160, seed: item.seed,
    });
    if (item && !items.includes(item)) return;
    const sample = pill.firstElementChild;
    sample.replaceChildren();
    if (canvas) sample.append(canvas);
  }
}
try { const saved = localStorage.getItem('flick.filter'); if (Object.hasOwn(FILTERS, saved)) filter = saved; } catch {}
renderFilter();
for (const pill of filterPills) {
  pill.addEventListener('click', () => {
    if (pill.dataset.filter === filter) return;
    filter = pill.dataset.filter;
    try { localStorage.setItem('flick.filter', filter); } catch {}
    renderFilter();
    for (const item of items) enqueue(item);
  });
}

function renderFilter() {
  for (const pill of filterPills) pill.setAttribute('aria-pressed', String(pill.dataset.filter === filter));
  const active = filterPills.find(p => p.dataset.filter === filter);
  $('looks').scrollLeft = active.parentElement.offsetLeft - ($('looks').clientWidth - active.parentElement.offsetWidth)/2;
  $('description').textContent = FILTERS[filter].tagline;
  $('tagline').textContent = guide[filter][0];
}

// ---------- date stamp toggle ----------

try { stampOn = localStorage.getItem('flick.stamp') === '1'; } catch {}
renderStamp();
stampBtn.addEventListener('click', () => {
  stampOn = !stampOn;
  try { localStorage.setItem('flick.stamp', stampOn ? '1' : '0'); } catch {}
  renderStamp();
  for (const item of items) enqueue(item);
});

function renderStamp() {
  stampBtn.setAttribute('aria-pressed', String(stampOn));
  const d = new Date();
  screen.textContent = stampOn ? `'${pad(d.getFullYear() % 100)} ${pad(d.getMonth() + 1)} ${pad(d.getDate())}` : `'-- -- --`;
  screen.classList.toggle('on', stampOn);
}

// ---------- picking ----------

picker.addEventListener('change', () => {
  const files = [...picker.files];
  picker.value = '';
  if (!files.length) return;
  for (const file of files) {
    const seed = (Math.random() * 2 ** 32) >>> 0;
    const item = { file, seed, out: null, version: 0, tilt: ((seed % 1000) / 1000 - 0.5) * 3 };
    item.el = makePrint(item);
    items.push(item);
    prints.append(item.el);
    enqueue(item);
  }
  item0Scroll();
  refresh();
  queue.then(flash);
});

clearBtn.addEventListener('click', () => {
  for (const item of items) revoke(item);
  items.length = 0;
  samples(null);
  prints.innerHTML = '';
  refresh();
});

saveAll.addEventListener('click', () => save(items.filter((i) => i.out).map((i) => i.out.file)));

function item0Scroll() {
  const first = prints.firstElementChild;
  if (first && items.length <= 6) first.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
}

// ---------- developing ----------

function enqueue(item) {
  const version = ++item.version;
  if (item.out) URL.revokeObjectURL(item.out.preview);
  item.out = null;
  setDeveloping(item);
  refresh();
  queue = queue.then(() => develop(item, version)).catch(() => {});
}

async function develop(item, version) {
  if (!items.includes(item) || version !== item.version) return;
  try {
    if (!item.prepared) {
      item.prepared = await prepare(item.file);
      if (!items.includes(item)) return revoke(item);
      if (item === items[0]) samples(item).catch(console.warn);
      if (version !== item.version) return;
    }
    const { img, w, h, tiff, date } = item.prepared;

    const used = filter;
    const canvas = await FILTERS[used].run(img, { width: w, height: h, seed: item.seed, dateStamp: stampOn ? date : null });
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', FILTERS[used].quality));
    if (!blob) throw new Error('this phone ran out of memory for this photo');
    let bytes = new Uint8Array(await blob.arrayBuffer());
    if (tiff) { try { bytes = insertExif(bytes, patchExif(tiff, { width: w, height: h })); } catch {} }

    const preview = await previewUrl(canvas);
    canvas.width = canvas.height = 0; // free memory on iOS
    if (version !== item.version || !items.includes(item)) { URL.revokeObjectURL(preview); return; }

    const name = `${(item.file.name || 'photo').replace(/\.[^.]+$/, '')}-${used}.jpg`;
    if (item.out) URL.revokeObjectURL(item.out.preview);
    item.out = { file: new File([bytes], name, { type: 'image/jpeg', lastModified: item.file.lastModified }), preview };
    showPrint(item);
  } catch (err) {
    if (version === item.version) showError(item, err.message);
  }
  refresh();
}

async function prepare(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let tiff = null, meta = null;
  try { tiff = extractExif(bytes); meta = readMeta(tiff); } catch {}

  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try { await img.decode(); } catch { throw new Error(`can't open ${file.type || 'this kind of file'}. try a jpeg or heic photo`); }

  let w = img.naturalWidth, h = img.naturalHeight;
  if (Math.max(w, h) < MIN_LONG_SIDE) {
    const s = MIN_LONG_SIDE / Math.max(w, h);
    w = Math.round(w * s); h = Math.round(h * s);
  }
  if (w * h > MAX_PIXELS) {
    const s = Math.sqrt(MAX_PIXELS / (w * h));
    w = Math.round(w * s); h = Math.round(h * s);
  }
  return { img, url, w, h, tiff, date: parseExifDate(meta?.taken) || new Date(file.lastModified || Date.now()) };
}

async function previewUrl(canvas) {
  const s = Math.min(1, PREVIEW_LONG / Math.max(canvas.width, canvas.height));
  const c = document.createElement('canvas');
  c.width = Math.round(canvas.width * s); c.height = Math.round(canvas.height * s);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(canvas, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  return URL.createObjectURL(blob);
}

// ---------- prints ----------

function makePrint(item) {
  const print = el('figure', 'print');
  print.style.setProperty('--tilt', `${item.tilt.toFixed(2)}deg`);
  print.style.margin = '0';
  return print;
}

function setDeveloping(item) {
  item.el.innerHTML = '';
  const photo = el('div', 'photo');
  photo.append(el('div', 'developing', 'developing…'));
  const caption = el('figcaption', 'caption');
  caption.append(el('span', 'date', ' '));
  item.el.append(photo, caption);
}

function showPrint(item) {
  const print = item.el;
  print.innerHTML = '';
  print.classList.remove('showing-original');

  const photo = el('div', 'photo');
  const img = el('img');
  img.src = item.out.preview;
  img.alt = `filtered ${item.file.name || 'photo'}`;
  img.draggable = false;
  photo.append(img);

  const caption = el('figcaption', 'caption');
  const d = item.prepared.date;
  const date = el('span', 'date', `${MONTHS[d.getMonth()]} ${d.getDate()} '${pad(d.getFullYear() % 100)}`);
  const orig = el('span', 'original', 'the original');
  const btn = el('button', 'save', 'save');
  btn.type = 'button';
  btn.addEventListener('click', () => save([item.out.file]));
  caption.append(date, orig, btn);

  // press and hold to compare with the original
  const show = (on) => {
    img.src = on ? item.prepared.url : item.out.preview;
    print.classList.toggle('showing-original', on);
  };
  img.addEventListener('pointerdown', () => show(true));
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) img.addEventListener(ev, () => show(false));
  img.addEventListener('contextmenu', (e) => e.preventDefault());

  print.append(photo, caption);
}

function showError(item, message) {
  item.el.innerHTML = '';
  item.el.append(el('div', 'err', `couldn't develop this one: ${message}`));
}

function refresh() {
  const n = items.length, ready = items.filter((i) => i.out).length;
  hint.hidden = ready === 0;
  bar.hidden = n === 0;
  prompt.textContent = n ? 'tap the camera to add more' : 'tap the camera to pick photos';
  saveAll.disabled = ready < n;
  saveAll.innerHTML = '';
  if (ready < n) saveAll.textContent = `developing ${ready}/${n}`;
  else if (n === 1) saveAll.textContent = 'save photo';
  else { saveAll.append('save '); saveAll.append(el('b', '', `all ${n}`)); }
}

function flash() {
  if (!items.some((i) => i.out)) return;
  flashbulb.classList.remove('go');
  void flashbulb.offsetWidth;
  flashbulb.classList.add('go');
}

// ---------- saving ----------

async function save(files) {
  if (!files.length) return;
  if (navigator.canShare?.({ files })) {
    try { await navigator.share({ files }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  for (const f of files) {
    const a = el('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
}

// ---------- utils ----------

function revoke(item) {
  item.version++;
  if (item.out) URL.revokeObjectURL(item.out.preview);
  if (item.prepared) URL.revokeObjectURL(item.prepared.url);
}

function parseExifDate(s) {
  const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

function pad(n) { return String(n).padStart(2, '0'); }

function el(tag, cls = '', text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
