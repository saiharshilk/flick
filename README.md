# Flick

One-tap photo filters in the browser. Pick one or more photos, tap a filter, and save filtered copies back to your phone, at the same aspect ratio.

Everything runs on your device. Photos are never uploaded.

**Live:** https://saiharshilk.github.io/flick/

## Filters

- **Digicam**: the early-2000s point-and-shoot look. Soft detail, colored shadow noise, crushed blacks, warm/magenta cast, blooming highlights, cheap in-camera sharpening. An orange date stamp is optional. Settings live in `DIGICAM` in `lib/digicam.js`.
- **Moody**: dark, clean, expensive. Neighborhood-aware highlights/shadows, midtone darkening that leaves lamps glowing, local contrast, deep blacks with a soft white roll-off, vibrance, light sharpening; full resolution, no grain. Bright daytime scenes get a lighter touch. Settings live in `MOODY` in `lib/moody.js`.

## Camera looks

Swipe the strip to choose a look for the whole batch. The thumbnails use the center of the first photo. Hold a finished print to compare it with the original. Changing the selection starts over from the source, so looks never stack.

These are creative interpretations of recurring traits in reference photos and technical descriptions. Lighting, lenses, scanning and the processing already baked into your file all affect the result. The profiles cannot recreate missing detail or change perspective.

| Look | Reference and treatment |
| --- | --- |
| Portrait 400 | [Kodak Portra 400](https://www.kodakprofessional.com/sites/default/files/2025-07/e4050.pdf) inspired a gentle portrait palette with warm highlights, lifted blacks and fine grain. |
| Toy 120 | [Holga lens example](https://www.lomography.com/cameras/3317691-nikon-d70s/photos/17530935) inspired progressively softer focus and darker corners. The original frame stays intact. |
| Silver | An [Ilford HP5 Plus scan](https://www.muada.com/2014/07-13-comparing-black-and-white-film-and-digital.html) informed its lifted shadows, bright midtones and grain. |
| Pocket 07 | [Canon IXUS 70 / SD1000 high-ISO tests](https://www.photographyblog.com/pages/reviews/reviews_canon_digital_ixus_70_2.php) inspired the shadow noise and smoothing. Scene brightness approximates ISO, so darker scenes get more noise. |
| Chrome | [Fujifilm Classic Chrome](https://www.fujifilm-x.com/global/products/film-simulation/classic-chrome/) inspired muted color, selective magenta reduction and cool shadows. |
| Positive | [Ricoh GR III Positive Film](https://www.ricoh-imaging.co.jp/english/support/qa/gr-3/) inspired strong saturation, paired here with crisp local contrast. |
| Sony α FL and IN | [Sony Creative Looks](https://www.sony.com/electronics/support/articles/00297211) describe FL as contrasty with pronounced skies and greens, and IN as matte with subdued color. |
| Fujifilm Eterna Bleach Bypass | [Fujifilm](https://www.fujifilm-x.com/en-us/products/film-simulation/eterna-bleach-bypass/) pairs high contrast with low saturation. |
| Olympus PEN Pop Art | [PEN art filter guide](https://learning.omsystem.com/PEN/zz_html_manual/en/taking_pictures_using_art_28.html) inspired a strong color boost. |
| Lumix GX9 L.Monochrome D | [Panasonic GX9 manual, page 63](https://help.na.panasonic.com/wp-content/uploads/2023/02/DCGX9_DVQX1379ZA_ENG.pdf#page=63) describes emphatic highlights and shadows in monochrome. |
| Studio | An original clean digital profile with open shadows, restrained color and local sharpening, without added noise. |

Edit the profiles in `lib/looks.js`. Each defines a five-point brightness curve, saturation and optional color, lens and texture settings. All thirteen export at 97% JPEG quality.

## Notes

- Exports are at least 4K on the long side (3840px); smaller photos are scaled up. Photos over ~16MP are scaled to fit Safari's canvas limit (same aspect ratio). Moody saves at 97% JPEG quality, Digicam at 92%.
- EXIF is copied into the output, but saving to Photos on iOS through the share sheet strips location and date, so copies land at today's date.

The ⓘ guide compares the original with a live rendering of each look. Before upload it uses [Alamo Square SFO1 by Urban](https://commons.wikimedia.org/wiki/File:Alamo_Square_SFO1.jpg), a public-domain photo bundled as sample.jpg. After upload it uses your first photo.

## Measured adjustments

See [Calibration notes](CALIBRATION.md) for the source exposures, method, limitations and before/after errors. The app expects rendered photos. RAW decoding was only used offline.
