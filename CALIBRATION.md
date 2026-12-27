# Camera reference measurements

These are approximations for photos already processed by another camera. The sliders show Flick renders. No reference photographer's files are bundled.

## Source exposures

The first three rows come from the [X100VI simulation archive shared in LightCraft](https://github.com/storytold/lightcraft/issues/380#issuecomment-6083292059). The other rows link to Photography Blog's sample galleries. Numbers are the suffixes of the original downloads. EXIF times are camera local.

| Camera / mode | RAW and JPEG | Capture time | Shutter, aperture, ISO | Luma correlation |
| --- | --- | --- | --- | --- |
| X100VI Classic Chrome | classic-chrome.RAF / JPG | 2026-10-09 16:03:04 | 1/14, f/2, 125 | .978 |
| X100VI Bleach Bypass | eterna-bleach-bypass.RAF / JPG | 2026-10-09 16:03:32 | 1/15, f/2, 125 | .969 |
| X100VI Provia | provia-standard.RAF / JPG | 2026-10-09 16:02:44 | 1/14, f/2, 125 | .980 |
| [X100VI Provia](https://www.photographyblog.com/reviews/fujifilm_x100vi_review) | RAF 01 / JPG 10 | 2024-02-28 14:05:20 | 1/800, f/2, 125 | .984 |
| [GR III Standard](https://www.photographyblog.com/reviews/ricoh_gr_iii_review) | DNG 01 / JPG 19 | 2019-02-21 13:34:33 | 1/60, f/4, 200 | .935 |
| [Sony α7 IV Standard](https://www.photographyblog.com/reviews/sony_a7_iv_review) | ARW 01 / JPG 01 | 2021-11-18 10:04:58 | 1/800, f/2.8, 100 | .973 |
| [GX9 Standard or Custom](https://www.photographyblog.com/reviews/panasonic_lumix_gx9_review) | RW2 01 / JPG 01 | 2018-02-06 14:06:52 | 1/60, f/5.6, 2500 | .961 |
| [PEN E-P7 Natural](https://www.photographyblog.com/reviews/olympus_e_p7_review) | ORF 01 / JPG 01 | 2021-07-14 13:36:43 | 1/200, f/5.6, 200 | .968 |

Sony's model field says MODEL-NAME. The body identification comes from the review. The GX9 review uses the same D file for two monochrome labels, so its attribution is less certain.

## Method

1. Check timestamps, exposure settings and scene correspondence. Decode with LibRaw via rawpy, camera white balance, half size, no auto brightness, no rotation and sRGB gamma (2.4, 12.92). Center crop excess height to the JPEG aspect ratio. Measure gallery pairs at 160 × 120 and the simulation archive at 450 × 300.
2. Avoid applying a full RAW development curve to already rendered inputs. For gallery baselines, normalize the 5th and 95th percentiles, inspect the residual tone curve and use small adjustments limited to four levels and 0.05 saturation. For the two direct Fuji pairs, map each RAW channel's quantiles to the same scene's Provia JPEG before fitting.
3. Compare each review's standard and mode images. Use a two-pixel Gaussian blur to reduce registration sensitivity. Fit a robust piecewise linear brightness curve at five evenly spaced knots, estimate chroma gain relative to luma, then manually blend with the existing settings and baseline measurements. Preserve some hue-specific adjustments. Exclude Olympus Natural versus Pop Art because the scenes differ (correlation .13).
4. Render both versions in Chrome. Below are mean absolute RGB errors in 8-bit levels after smoothing, over alternating 48-pixel blocks excluded from curve fitting. Lower is closer. These blocks share scenes with the fit, and blur and global statistics cross block boundaries. This is a diagnostic, not an independent test of unfamiliar photos.

| Comparison | Previous | Revised |
| --- | ---: | ---: |
| X100VI Classic Chrome, RAW-derived input | 8.49 | 6.88 |
| X100VI Bleach Bypass, RAW-derived input | 14.35 | 8.57 |
| X100VI Provia to Classic Chrome, review 01 → 04 | 5.93 | 4.86 |
| X100VI Provia to Bleach Bypass, review 01 → 11 | 15.51 | 5.44 |
| GR III Off to Positive Film, effects 01 → 07 | 9.72 | 5.20 |
| Sony ST to FL, Creative Look 01 → 06 | 25.25 | 6.43 |
| Sony ST to IN, Creative Look 01 → 07 | 10.03 | 3.69 |
| GX9 Standard to L.Monochrome D | 18.08 | 7.74 |

The Olympus look only received the Natural baseline adjustment. Modern Full Frame uses the Sony baseline as a generic reference. Neither has a measured mode-specific score.

## Film scans and additional tests

These measurements describe the particular scans and test images below. Development, scanner settings, exposure and the input camera all affect the result. Scores use the same scenes that informed tuning. No external photos are required at runtime.

### Kodak Portra 400

[Cameron Eng’s seven comparisons](https://www.cameroneng.ca/journal/35mm-portra-400-vs-digital-comparison) pair 28 mm digital views with 35 mm film views scanned on an Epson. I used SIFT feature matching and a robust projective fit to locate corresponding points. Six scenes had at least 12 inliers. The first lacked enough reliable matches. I sampled local RGB averages every 12 pixels within the overlap, using a Gaussian with a five-pixel standard deviation. Water, moving subjects and viewpoint differences still affect the comparison.

The new curve opens shadows, restrains upper midtones and increases saturation. The scans varied in warmth, so the warm shift stays subtle. Median scene mean absolute RGB error dropped from 18.33 to 15.26 on an 8-bit scale. In source order, excluding the first scene, the errors changed from 22.35, 10.49, 14.30, 14.19, 48.68 and 26.69 to 24.28, 9.66, 11.11, 9.83, 40.51 and 19.40. Five improved. There were no controlled skin-tone targets.

### Holga 120N

[Six square Holga 120N scans on Ilford XP2 Super](https://sethkush.com/post/2020/04/24/holga-pictures/) informed lens shading only. For each scan, I divided the 85th percentile brightness in radial bands by that in the center, then took medians across frames. With squared radius normalized to 1 at the corners, the bands 0.35–0.50, 0.55–0.70 and above 0.80 retained about 96%, 88% and 74%. The revised shading coefficient is 0.35, down from 0.69. Scene content affects those ratios. Edge detail varied too much for a reliable blur estimate. The color treatment remains creative.

### Ilford HP5 Plus

The former B&W Film slot now takes its tone and texture from [Iljitsch van Beijnum’s museum comparison](https://www.muada.com/2014/07-13-comparing-black-and-white-film-and-digital.html). The Nikon D7100, iPhone 5 and Canon SX280 monochrome images were each processed and compared with the HP5 Plus scan. Mean absolute differences across brightness percentiles 1–99 dropped from 23.43 to 5.75, 28.43 to 15.14 and 33.62 to 14.95 respectively. This is one scene. Monochrome inputs cannot establish the film’s spectral response.

### Compacts and Moody

For texture I measured 1.4826 times the median absolute difference between luminance and a one-pixel Gaussian blur. It includes subject texture and JPEG compression, so it is only a guide to noise and smoothing.

- [Canon IXUS 70 / SD1000](https://www.photographyblog.com/pages/reviews/reviews_canon_digital_ixus_70_2.php) brick crops lose texture at higher sensitivity. An ISO 80 crop embedded in a dim test frame went from 5.18 to 3.87 after filtering, near the ISO 400 crop’s 3.73. This tests detail loss, not absolute color or ISO detection.
- [2006 Canon IXUS 800 IS](https://www.photographyblog.com/pages/reviews/reviews_canon_digital_ixus_800_is_3.php) crops measured 1.35 at ISO 100 and 3.24 at ISO 800. Digicam’s bright and dim synthetic flat patches went from 5.27 and 12.82 to 1.30 and 3.76 with seed 2006. The patches differ from the review scene. Digicam retains its intentional pink cast and bloom.
- Moody has no physical camera target. On a 1024 × 480 grayscale ramp, the number of center-row input levels below one output luminance unit among the darkest 64 fell from 18 to 6. This checks shadow separation only.

## Portra and FL follow-up

Comparison scores below are the average distance between cumulative red, green and blue histograms in 8-bit levels (lower is closer). This tolerates different framing but ignores where colors appear. It cannot establish a visual match.

- [The Ganeys](https://theganeys.com/film-and-digital-side-by-side/) included three original digital frames next to Portra 400 exposed at EI 200. The brighter interpretation lifts midtones most strongly on dark inputs. It performed worse on all eight [Got Film?](https://gotfilm.org/2018/08/06/digital-vs-analog-side-by-side/) comparisons, so it is available separately as Portra 400 · EI 200.
- The revised standard Portra uses the eight scenes to guide channel shifts. The separate [Janet Kwan](https://www.janetkwan.com/blog/film-friday) table scene scored 6.20 → 4.92. Three previously unused Ganeys wedding pairs scored 14.42 → 11.74, 6.65 → 6.61 and 7.13 → 5.23. These four digital inputs already had edits, and two were closer to the scan without either filter.
- FL uses the [α7R V](https://www.photographyblog.com/reviews/sony_a7r_v_review) review's blue tin to guide midtone and blue response. Independent ST and FL JPEGs from the [α7 V](https://www.photographyblog.com/reviews/sony_a7_v_review) and [ZV-E10 II](https://www.photographyblog.com/reviews/sony_zv_e10_ii_review) reviews scored 10.71 → 10.15 and 13.57 → 7.95. These are different bodies from the α7 IV.
