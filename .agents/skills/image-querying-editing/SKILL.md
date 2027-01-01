---
name: image-querying-editing
description: >
  Query and edit images with sharp.
  Use for metadata, resize, convert,
  favicons, touch icons, raster assets.
---

# Image Querying and Editing

Sharp is the image tool in Codespaces.
PIL is not available. Do not use PIL.

## Availability

- Check package.json before assuming.
- Sharp absent: install exact dev build:
  npm install -D --save-exact sharp
- Verify import before any image work:
  node -e "import sharp test"
- Replace test text with a real import.
- Never fall back to PIL or ImageMagick.
- Never assume rsvg, convert, inkscape.

## Querying

- Query with sharp metadata, not guesses.
- Report format, width, height, alpha.
- Report density for vector sources.
- Script shape, one input path argument:
  import sharp from "sharp";
  const meta = await sharp(path).metadata();
- Print meta fields, then stop and read.
- File size alone proves nothing visual.

## Editing

- Edit via a committed Node script file.
- No dense one-liner image pipelines.
- Chunk script writes, verify each chunk.
- Resize from the largest vector source.
- Set density before rasterizing vector.
- Compute density from target size.
- Preserve aspect unless crop is specified.
- State fit, background, format, quality.
- Formula: 72 times target over source.
- Round density up, then resize to target.
- Oversample two times for downscale quality.
- Never overwrite the source image.
- Write outputs to explicit new paths.
- Flatten alpha for touch icons.
- Flatten on the brand background color.
- Keep alpha only where design needs it.
- Strip metadata unless provenance matters.
- Convert output color space to sRGB.

## Favicon set

- SVG favicon is the primary icon.
- Generate PNG 32 and 16 from the SVG.
- Generate apple touch icon at 180.
- Generate manifest icons 192 and 512.
- Maskable icon needs safe zone padding.
- Design must read clearly at 16px.
- Thick strokes, no fine detail, no text.
- Sharp cannot write ICO format.
- ICO required: add exact png-to-ico.

## Head and manifest

- Link SVG icon with image/svg+xml type.
- Link PNG icons with sizes attributes.
- Link apple touch icon with size 180.
- Link manifest when PWA icons exist.
- Set theme-color to brand background.
- Manifest icons list purpose any.
- Maskable icon purpose stays separate.
- Test head links in the entry test.
- Missing link fails the shell gate.


## Helpers

- Verify landed files with verify-file.
- Command: node scripts/verify-file.mjs
- Pass file path and tail count.
- Image work runs via scripts/image.mjs.
- Query: node scripts/image.mjs query
- Favicons: node scripts/image.mjs favicons
- Query takes one input path argument.
- Favicons takes source and output dir.
- Helpers print results, then stop.
- Read helper output before advancing.

## Verification

- Query every generated output file.
- Exact width and height, no exceptions.
- Alpha presence matches the design.
- Inspect icons at 16, 32, and 180.
- Inspect browser tab on dev server.
- Garbled echo: inspect, never rerun.

