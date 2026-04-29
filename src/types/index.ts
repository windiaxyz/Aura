import type { AuraColorKey } from "@/theme/theme";

/**
 * Raw signals derived from the captured image. All values are normalized to
 * [0, 1] unless otherwise stated. These are intentionally simple; they're a
 * believable substrate for the trait mapping layer, not a real ML model.
 */
export interface ImageSignals {
  brightness: number; // 0 = pitch black, 1 = blown out
  warmth: number; // 0 = cool/blue, 1 = warm/amber
  saturation: number; // 0 = grayscale, 1 = vivid
  contrast: number; // 0 = flat, 1 = high-contrast
  smileIntensity: number; // 0 = neutral, 1 = full smile
  symmetryScore: number; // 0 = asymmetric, 1 = perfectly mirrored
  poseOpenness: number; // 0 = closed/turned, 1 = open/forward
  facePosition: { x: number; y: number }; // normalized image-space center
  headTilt: number; // -1 = left, 0 = level, 1 = right
}

/**
 * Distilled traits — high-level descriptors derived from raw signals. The
 * reading generator consumes these (not raw signals) so the prompting layer
 * can be swapped for a real LLM cleanly.
 */
export interface AuraTraits {
  intakeColor: AuraColorKey; // right side — what the user absorbs
  outputColor: AuraColorKey; // left side — how they project
  coreColor: AuraColorKey; // chest — emotional baseline
  cognitiveColor: AuraColorKey; // head — mental clarity
  upperColor: AuraColorKey; // above head — direction/awareness

  // Continuous descriptors used by the writer. Each is in [0,1].
  groundedness: number;
  expressiveness: number;
  introspection: number;
  curiosity: number;
  steadiness: number;

  // Categorical traits used to pick phrase variants.
  tempo: "slow" | "measured" | "quick";
  density: "airy" | "balanced" | "dense";
  posture: "guarded" | "neutral" | "open";
}

export interface ReadingSection {
  label: string; // small all-caps label, e.g. "01 — INCOMING ENERGY"
  zone: string; // human-readable anatomical hint, e.g. "Right Side"
  heading: string; // short headline for this section
  body: string; // 2–4 sentence paragraph
  colorKey: AuraColorKey;
}

export interface AuraReading {
  id: string;
  createdAt: number;
  signals: ImageSignals;
  traits: AuraTraits;
  sections: ReadingSection[];
  summary: string; // full-spectrum summary paragraph
  dominantColor: string; // hex
  secondaryColor: string; // hex
}
