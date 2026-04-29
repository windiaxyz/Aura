import * as ImageManipulator from "expo-image-manipulator";
import UPNG from "upng-js";

import type { ImageSignals } from "@/types";

/**
 * Image analysis — real pixel sampling.
 *
 * Pipeline:
 *   1. Resize the captured image to a small PNG via expo-image-manipulator.
 *   2. Base64-decode and run it through upng-js (pure JS PNG decoder; works in
 *      Expo Go — no native module required).
 *   3. Walk the RGBA8888 grid and compute perceptually meaningful aggregates:
 *      brightness (Rec.709 luminance), warmth (R−B), saturation (max−min /
 *      max), contrast (luminance stdev), symmetry (left vs right luminance
 *      means), face-position centroid (luminance-weighted; faces typically
 *      dominate brightness in a portrait), plus regional proxies for smile
 *      intensity and pose openness.
 *
 * The returned shape is unchanged — `ImageSignals` is the public contract. A
 * future upgrade to true face landmarks (e.g. ML Kit, vision-camera frame
 * processors) can replace `analyzeImage` without touching anything downstream.
 */

const SAMPLE_SIZE = 32; // 1024 px is plenty for stable color statistics

export async function analyzeImage(uri: string): Promise<ImageSignals> {
  try {
    const tiny = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: SAMPLE_SIZE, height: SAMPLE_SIZE } }],
      {
        compress: 1,
        format: ImageManipulator.SaveFormat.PNG,
        base64: true,
      },
    );

    const base64 = tiny.base64;
    if (!base64) return neutralSignals();

    const bytes = base64ToBytes(base64);
    const decoded = UPNG.decode(bytes.buffer);
    const frames = UPNG.toRGBA8(decoded);
    if (!frames.length) return neutralSignals();
    const rgba = new Uint8Array(frames[0]);

    return computeSignals(rgba, decoded.width, decoded.height);
  } catch {
    return neutralSignals();
  }
}

// ---------- Pixel walk ----------

function computeSignals(rgba: Uint8Array, width: number, height: number): ImageSignals {
  const n = width * height;
  if (n === 0) return neutralSignals();

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumL = 0;
  let sumLSq = 0;

  // Luminance-weighted face centroid (faces are typically the brightest large
  // region in a selfie against a darker frame).
  let centroidNum = 0;
  let centroidNumX = 0;
  let centroidNumY = 0;

  // Left/right luminance means for symmetry + tilt
  let leftL = 0;
  let leftN = 0;
  let rightL = 0;
  let rightN = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      // Rec.709 luminance, kept in 0..255 here for arithmetic; normalized later.
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      sumR += r;
      sumG += g;
      sumB += b;
      sumL += l;
      sumLSq += l * l;

      // Weight bright pixels more heavily for centroid; subtract a soft floor
      // so background ambient lighting doesn't dominate the location estimate.
      const w = Math.max(0, l - 60);
      centroidNum += w;
      centroidNumX += w * x;
      centroidNumY += w * y;

      if (x < width / 2) {
        leftL += l;
        leftN++;
      } else {
        rightL += l;
        rightN++;
      }
    }
  }

  const meanR = sumR / n / 255;
  const meanG = sumG / n / 255;
  const meanB = sumB / n / 255;
  const meanL = sumL / n / 255;
  const varianceL = sumLSq / n / (255 * 255) - meanL * meanL;
  const stdL = Math.sqrt(Math.max(0, varianceL));

  // Brightness: mean luminance, lifted slightly off the floor so very dark
  // photos don't all collapse to 0 in the trait mapper.
  const brightness = clamp01(meanL);

  // Warmth: red-vs-blue balance, mapped from [-1,1] into [0,1].
  // 0 = strongly cool/blue, 1 = strongly warm/red.
  const warmth = clamp01(0.5 + (meanR - meanB) * 1.6);

  // Saturation: HSV-style — strongest channel minus weakest, normalized.
  const maxC = Math.max(meanR, meanG, meanB);
  const minC = Math.min(meanR, meanG, meanB);
  const saturation = clamp01(maxC === 0 ? 0 : (maxC - minC) / maxC);

  // Contrast: stdev of luminance. Real photos typically land in 0.05..0.35.
  // Scale by ~3 to spread that across [0,1].
  const contrast = clamp01(stdL * 3);

  // Symmetry: 1 minus normalized luminance difference between halves.
  const leftMean = leftL / Math.max(1, leftN);
  const rightMean = rightL / Math.max(1, rightN);
  const halfDelta = Math.abs(leftMean - rightMean);
  const halfSum = leftMean + rightMean;
  const symmetryScore = clamp01(1 - (halfSum > 0 ? halfDelta / halfSum : 0) * 4);

  // Head tilt approximated from left-vs-right luminance imbalance.
  // Positive = right side brighter (turned right), negative = turned left.
  const headTilt = clamp(-1, 1, halfSum > 0 ? ((rightMean - leftMean) / halfSum) * 2 : 0);

  // Face position centroid; fall back to image center if no bright region
  // crossed the floor (e.g. very dim image).
  const fx = centroidNum > 0 ? centroidNumX / centroidNum / Math.max(1, width - 1) : 0.5;
  const fy = centroidNum > 0 ? centroidNumY / centroidNum / Math.max(1, height - 1) : 0.42;

  const smileIntensity = computeSmileProxy(rgba, width, height);
  const poseOpenness = computeOpennessProxy(rgba, width, height);

  return {
    brightness,
    warmth,
    saturation,
    contrast,
    smileIntensity,
    symmetryScore,
    poseOpenness,
    facePosition: { x: clamp01(fx), y: clamp01(fy) },
    headTilt,
  };
}

/**
 * Smile proxy: luminance variance in the lower-middle face region.
 * Visible teeth / open mouth produce sharp local contrast; closed neutral
 * mouths produce flat tones. Imperfect, but tracks expression in practice.
 */
function computeSmileProxy(rgba: Uint8Array, width: number, height: number): number {
  const yStart = Math.floor(height * 0.55);
  const yEnd = Math.floor(height * 0.8);
  const xStart = Math.floor(width * 0.3);
  const xEnd = Math.floor(width * 0.7);

  let sum = 0;
  let sumSq = 0;
  let n = 0;

  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      const i = (y * width + x) * 4;
      const l = (0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]) / 255;
      sum += l;
      sumSq += l * l;
      n++;
    }
  }
  if (n === 0) return 0.5;
  const mean = sum / n;
  const variance = sumSq / n - mean * mean;
  return clamp01(Math.sqrt(Math.max(0, variance)) * 4);
}

/**
 * Pose openness proxy: horizontal extent of bright (skin/face) pixels in the
 * mid-band of the frame. Faces directly forward fill more horizontal range
 * than turned/closed shoulders.
 */
function computeOpennessProxy(rgba: Uint8Array, width: number, height: number): number {
  const yStart = Math.floor(height * 0.3);
  const yEnd = Math.floor(height * 0.7);
  const threshold = 0.4;

  let leftMost = width;
  let rightMost = 0;
  let any = false;

  for (let y = yStart; y < yEnd; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const l = (0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]) / 255;
      if (l > threshold) {
        if (x < leftMost) leftMost = x;
        if (x > rightMost) rightMost = x;
        any = true;
      }
    }
  }
  if (!any || rightMost <= leftMost) return 0.5;
  return clamp01((rightMost - leftMost) / Math.max(1, width - 1));
}

// ---------- Helpers ----------

function base64ToBytes(b64: string): Uint8Array {
  // Hermes provides atob from RN 0.74+. We don't import a polyfill.
  const bin = globalThis.atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0.5;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function clamp(min: number, max: number, n: number): number {
  if (Number.isNaN(n)) return (min + max) / 2;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

export function neutralSignals(): ImageSignals {
  return {
    brightness: 0.55,
    warmth: 0.55,
    saturation: 0.5,
    contrast: 0.5,
    smileIntensity: 0.5,
    symmetryScore: 0.7,
    poseOpenness: 0.6,
    facePosition: { x: 0.5, y: 0.42 },
    headTilt: 0,
  };
}
