// Sanity check for the pixel-sampling math in src/lib/imageAnalysis.ts.
//
// Generates synthetic 32x32 RGBA grids with known properties (warm/cool,
// bright/dark, high/low contrast, left-asymmetric) and asserts that the
// derived `ImageSignals` move in the expected direction. Doesn't replace
// device testing — proves the math, not the camera pipeline.
//
// Run: node scripts/verify-analysis.mjs

import { strict as assert } from "node:assert";

// Inline copies of the pure helpers from imageAnalysis.ts so this script can
// run in plain Node without TS or RN modules. Keep these in sync if the
// real file changes.

function clamp01(n) {
  if (Number.isNaN(n)) return 0.5;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}
function clamp(min, max, n) {
  if (Number.isNaN(n)) return (min + max) / 2;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

function computeSignals(rgba, width, height) {
  const n = width * height;
  let sumR = 0, sumG = 0, sumB = 0, sumL = 0, sumLSq = 0;
  let centroidNum = 0, centroidNumX = 0, centroidNumY = 0;
  let leftL = 0, leftN = 0, rightL = 0, rightN = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sumR += r; sumG += g; sumB += b; sumL += l; sumLSq += l * l;
      const w = Math.max(0, l - 60);
      centroidNum += w; centroidNumX += w * x; centroidNumY += w * y;
      if (x < width / 2) { leftL += l; leftN++; } else { rightL += l; rightN++; }
    }
  }
  const meanR = sumR / n / 255;
  const meanG = sumG / n / 255;
  const meanB = sumB / n / 255;
  const meanL = sumL / n / 255;
  const varianceL = sumLSq / n / (255 * 255) - meanL * meanL;
  const stdL = Math.sqrt(Math.max(0, varianceL));
  const brightness = clamp01(meanL);
  const warmth = clamp01(0.5 + (meanR - meanB) * 1.6);
  const maxC = Math.max(meanR, meanG, meanB);
  const minC = Math.min(meanR, meanG, meanB);
  const saturation = clamp01(maxC === 0 ? 0 : (maxC - minC) / maxC);
  const contrast = clamp01(stdL * 3);
  const leftMean = leftL / Math.max(1, leftN);
  const rightMean = rightL / Math.max(1, rightN);
  const halfDelta = Math.abs(leftMean - rightMean);
  const halfSum = leftMean + rightMean;
  const symmetryScore = clamp01(1 - (halfSum > 0 ? halfDelta / halfSum : 0) * 4);
  const headTilt = clamp(-1, 1, halfSum > 0 ? ((rightMean - leftMean) / halfSum) * 2 : 0);
  const fx = centroidNum > 0 ? centroidNumX / centroidNum / Math.max(1, width - 1) : 0.5;
  const fy = centroidNum > 0 ? centroidNumY / centroidNum / Math.max(1, height - 1) : 0.42;
  return {
    brightness, warmth, saturation, contrast,
    symmetryScore, headTilt,
    facePosition: { x: clamp01(fx), y: clamp01(fy) },
  };
}

function makeGrid(w, h, fn) {
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const [r, g, b] = fn(x, y, w, h);
      rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255;
    }
  }
  return rgba;
}

const W = 32, H = 32;

// 1. Warm vs cool
{
  const warm = computeSignals(makeGrid(W, H, () => [220, 140, 40]), W, H);
  const cool = computeSignals(makeGrid(W, H, () => [40, 100, 220]), W, H);
  assert.ok(warm.warmth > 0.7, `expected warm warmth > 0.7, got ${warm.warmth}`);
  assert.ok(cool.warmth < 0.3, `expected cool warmth < 0.3, got ${cool.warmth}`);
  console.log("✓ warmth tracks R-vs-B balance");
}

// 2. Brightness
{
  const dark = computeSignals(makeGrid(W, H, () => [10, 10, 10]), W, H);
  const bright = computeSignals(makeGrid(W, H, () => [240, 240, 240]), W, H);
  assert.ok(dark.brightness < 0.1, `dark too bright: ${dark.brightness}`);
  assert.ok(bright.brightness > 0.9, `bright too dim: ${bright.brightness}`);
  console.log("✓ brightness tracks luminance");
}

// 3. Contrast
{
  const flat = computeSignals(makeGrid(W, H, () => [128, 128, 128]), W, H);
  const checker = computeSignals(makeGrid(W, H, (x, y) => {
    const v = (x + y) % 2 === 0 ? 255 : 0;
    return [v, v, v];
  }), W, H);
  assert.ok(flat.contrast < 0.05, `flat contrast too high: ${flat.contrast}`);
  assert.ok(checker.contrast > 0.8, `checker contrast too low: ${checker.contrast}`);
  console.log("✓ contrast tracks luminance variance");
}

// 4. Saturation
{
  const gray = computeSignals(makeGrid(W, H, () => [128, 128, 128]), W, H);
  const vivid = computeSignals(makeGrid(W, H, () => [240, 30, 30]), W, H);
  assert.ok(gray.saturation < 0.05, `gray saturation: ${gray.saturation}`);
  assert.ok(vivid.saturation > 0.7, `vivid saturation: ${vivid.saturation}`);
  console.log("✓ saturation tracks chromatic spread");
}

// 5. Symmetry + tilt — bright left half, dark right half
{
  const asym = computeSignals(makeGrid(W, H, (x) =>
    x < W / 2 ? [220, 220, 220] : [20, 20, 20],
  ), W, H);
  const sym = computeSignals(makeGrid(W, H, () => [128, 128, 128]), W, H);
  assert.ok(asym.symmetryScore < 0.3, `asym sym: ${asym.symmetryScore}`);
  assert.ok(sym.symmetryScore > 0.95, `sym sym: ${sym.symmetryScore}`);
  assert.ok(asym.headTilt < -0.5, `expected leftward tilt: ${asym.headTilt}`);
  console.log("✓ symmetry and tilt respond to lateral asymmetry");
}

// 6. Face position centroid — bright spot offset top-right
{
  const cx = Math.floor(W * 0.7);
  const cy = Math.floor(H * 0.3);
  const grid = makeGrid(W, H, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d < 5 ? [240, 240, 240] : [10, 10, 10];
  });
  const sig = computeSignals(grid, W, H);
  assert.ok(sig.facePosition.x > 0.55, `centroid.x: ${sig.facePosition.x}`);
  assert.ok(sig.facePosition.y < 0.45, `centroid.y: ${sig.facePosition.y}`);
  console.log("✓ face centroid follows the bright region");
}

console.log("\nAll analysis checks passed.");
