import { auraColorKeys, type AuraColorKey } from "@/theme/theme";
import type { AuraTraits, ImageSignals } from "@/types";

/**
 * Maps raw `ImageSignals` into the higher-level `AuraTraits` consumed by the
 * reading generator. The mapping is intentionally deterministic so the same
 * photo yields the same reading — re-reads should not feel random.
 */

function pickColor(signals: ImageSignals, axis: "intake" | "output" | "core" | "cognitive" | "upper"): AuraColorKey {
  // Each zone has its own weighting of warmth / saturation / brightness.
  // The intent: zones differ from each other on the same photo, so the final
  // overlay reads as a layered field rather than a single tint.
  const { warmth, saturation, brightness, contrast, smileIntensity, poseOpenness } = signals;

  let warmAxis = warmth;
  let energyAxis = saturation;
  switch (axis) {
    case "intake":
      warmAxis = clamp01(warmth * 0.5 + brightness * 0.4 + 0.05);
      energyAxis = clamp01(saturation * 0.6 + contrast * 0.4);
      break;
    case "output":
      warmAxis = clamp01(warmth * 0.7 + smileIntensity * 0.4 - 0.05);
      energyAxis = clamp01(saturation * 0.5 + smileIntensity * 0.5);
      break;
    case "core":
      warmAxis = clamp01(warmth * 0.45 + (1 - contrast) * 0.4);
      energyAxis = clamp01(0.3 + (1 - contrast) * 0.5);
      break;
    case "cognitive":
      warmAxis = clamp01((1 - warmth) * 0.6 + brightness * 0.3);
      energyAxis = clamp01(saturation * 0.4 + contrast * 0.6);
      break;
    case "upper":
      warmAxis = clamp01(warmth * 0.4 + poseOpenness * 0.5);
      energyAxis = clamp01(brightness * 0.6 + saturation * 0.4);
      break;
  }

  // Color matrix indexed by [warm row][energy col] across the 9 aura keys.
  // Hand-tuned so adjacent cells are visually adjacent — keeps the final
  // overlay coherent rather than chaotic.
  const matrix: AuraColorKey[][] = [
    ["indigo", "violet", "rose"],
    ["teal", "bone", "amber"],
    ["sage", "saffron", "ember"],
  ];

  const row = warmAxis < 0.34 ? 0 : warmAxis < 0.67 ? 1 : 2;
  const col = energyAxis < 0.34 ? 0 : energyAxis < 0.67 ? 1 : 2;
  const key = matrix[row][col];
  // Sanity: ensure key exists in the palette.
  return auraColorKeys.includes(key) ? key : "bone";
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export function deriveTraits(signals: ImageSignals): AuraTraits {
  const intakeColor = pickColor(signals, "intake");
  let outputColor = pickColor(signals, "output");
  // If the strongest two zones collapsed onto the same color, nudge output to
  // the next palette key so the overlay still has lateral contrast.
  if (outputColor === intakeColor) {
    const idx = auraColorKeys.indexOf(outputColor);
    outputColor = auraColorKeys[(idx + 3) % auraColorKeys.length];
  }
  const coreColor = pickColor(signals, "core");
  const cognitiveColor = pickColor(signals, "cognitive");
  const upperColor = pickColor(signals, "upper");

  const groundedness = clamp01(0.4 + signals.symmetryScore * 0.4 + (1 - signals.contrast) * 0.2);
  const expressiveness = clamp01(signals.smileIntensity * 0.6 + signals.poseOpenness * 0.4);
  const introspection = clamp01(0.55 + (1 - signals.smileIntensity) * 0.3 - signals.poseOpenness * 0.2);
  const curiosity = clamp01(signals.contrast * 0.5 + signals.saturation * 0.5);
  const steadiness = clamp01(0.3 + signals.symmetryScore * 0.5 + (1 - Math.abs(signals.headTilt)) * 0.2);

  const tempo: AuraTraits["tempo"] =
    expressiveness > 0.66 ? "quick" : expressiveness < 0.33 ? "slow" : "measured";
  const density: AuraTraits["density"] =
    signals.contrast > 0.66 ? "dense" : signals.contrast < 0.33 ? "airy" : "balanced";
  const posture: AuraTraits["posture"] =
    signals.poseOpenness > 0.66 ? "open" : signals.poseOpenness < 0.33 ? "guarded" : "neutral";

  return {
    intakeColor,
    outputColor,
    coreColor,
    cognitiveColor,
    upperColor,
    groundedness,
    expressiveness,
    introspection,
    curiosity,
    steadiness,
    tempo,
    density,
    posture,
  };
}
