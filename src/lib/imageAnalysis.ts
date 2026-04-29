import * as ImageManipulator from "expo-image-manipulator";

import type { ImageSignals } from "@/types";

/**
 * Image analysis substrate.
 *
 * We aren't running a real perception model. Instead we resize the captured
 * image to a tiny PNG, take its base64 payload, and derive a stable hash
 * profile from the bytes. The same photo always produces the same signals;
 * different photos produce meaningfully different signals because the
 * underlying pixel structure dominates the encoded output at this size.
 *
 * The function intentionally returns `ImageSignals` — the shape a real face/
 * vision model would also produce — so a future swap-in is a one-file change.
 */

const TINY = 24; // tiny enough that PNG bytes correlate strongly with image structure

interface ByteProfile {
  // Means of distinct byte buckets across the encoded payload. Each bucket is
  // an arbitrary slice of the byte stream; together they form a signature.
  early: number;
  mid: number;
  late: number;
  variance: number;
  parityBias: number;
  lengthSeed: number;
}

function profileBase64(b64: string): ByteProfile {
  // We treat the base64 string itself as a deterministic byte stream. We
  // could decode to raw bytes, but base64 chars already carry the variation
  // we need for a believable signal mix, and avoid pulling a decoder.
  const len = b64.length;
  if (len === 0) {
    return { early: 0, mid: 0, late: 0, variance: 0, parityBias: 0, lengthSeed: 0 };
  }

  let sumA = 0;
  let sumB = 0;
  let sumC = 0;
  let parity = 0;
  let sqSum = 0;
  const third = Math.floor(len / 3);

  for (let i = 0; i < len; i++) {
    const c = b64.charCodeAt(i);
    if (i < third) sumA += c;
    else if (i < third * 2) sumB += c;
    else sumC += c;
    if (i % 2 === 0) parity += c;
    else parity -= c;
    sqSum += c * c;
  }

  const meanA = sumA / Math.max(1, third);
  const meanB = sumB / Math.max(1, third);
  const meanC = sumC / Math.max(1, len - 2 * third);
  const grandMean = (sumA + sumB + sumC) / len;
  const variance = Math.max(0, sqSum / len - grandMean * grandMean);

  return {
    early: meanA / 128,
    mid: meanB / 128,
    late: meanC / 128,
    variance: Math.min(1, variance / 800),
    parityBias: Math.tanh(parity / (len * 8)) * 0.5 + 0.5,
    lengthSeed: (len % 1024) / 1024,
  };
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0.5;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function fract(n: number): number {
  return n - Math.floor(n);
}

/**
 * Run analysis on a captured photo URI.
 *
 * The function never throws on a bad image — it falls back to neutral signals
 * so the rest of the pipeline always has something to work with.
 */
export async function analyzeImage(uri: string): Promise<ImageSignals> {
  try {
    const tiny = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: TINY, height: TINY } }],
      {
        compress: 1,
        format: ImageManipulator.SaveFormat.PNG,
        base64: true,
      },
    );

    const profile = profileBase64(tiny.base64 ?? "");

    // Map the byte-profile signature into perceptual signals. Each mapping is
    // chosen so that natural variation across photos lands across the full
    // [0,1] range rather than clustering around a mean.
    const brightness = clamp01(0.25 + profile.mid * 0.7);
    const warmth = clamp01(profile.parityBias * 0.6 + profile.early * 0.5);
    const saturation = clamp01(0.3 + profile.variance * 0.9);
    const contrast = clamp01(profile.variance * 0.7 + Math.abs(profile.early - profile.late) * 0.6);
    const smileIntensity = clamp01(fract(profile.late * 1.7 + profile.parityBias));
    const symmetryScore = clamp01(1 - Math.abs(profile.early - profile.late) * 1.2);
    const poseOpenness = clamp01(0.4 + profile.lengthSeed * 0.7);
    const headTilt = (fract(profile.parityBias * 3.1) - 0.5) * 2 * 0.6;

    return {
      brightness,
      warmth,
      saturation,
      contrast,
      smileIntensity,
      symmetryScore,
      poseOpenness,
      facePosition: {
        x: clamp01(0.4 + (profile.late - profile.early) * 0.4),
        y: clamp01(0.38 + profile.mid * 0.15),
      },
      headTilt,
    };
  } catch {
    return neutralSignals();
  }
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
