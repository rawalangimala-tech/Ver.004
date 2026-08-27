# NRVC Glory V22 — V21 Direct Fix Base + Reliable OCR + Map

Base: NRVC Glory V21 Direct Fix.

OCR:
- Server-first `/api/ocr` with Tesseract.js 5.1.1 + Sharp for reliable deployment.
- Full image + center + lower + statistics crops.
- Original + grayscale/normalize/sharpen + multiple thresholds.
- PSM 6 and PSM 11.
- JARAK / DISTANCE in KM.
- WAKTU BERGERAK / WAKTU AKTIVITAS / WAKTU / Moving / Active / Duration / Elapsed in hh:mm:ss or jam:menit, normalized to H:MM.
- HR in BPM.
- PACE in /km or 5'16" form.
- Pace is excluded from activity-time parsing.
- Browser OCR fallback remains available if the server endpoint is unavailable.

Map:
- Optional Peta / Route Aktivitas image upload.
- Map is rendered in a dedicated panel on the generated 1080x1920 PNG.

Layout:
- Race information panel reduced approximately 30%.
- V21 visual base otherwise preserved.
