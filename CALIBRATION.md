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

The Olympus look only received the Natural baseline adjustment. Modern Full Frame uses the Sony baseline as a generic reference. Neither has a measured mode-specific score. The SD1000 lacked a verified pair. Portra and Holga are analog references. B&W Film, Digicam and Moody have no single target body. These six profiles remain unchanged.
