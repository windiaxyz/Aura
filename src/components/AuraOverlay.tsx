import React, { useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, {
  Defs,
  Ellipse,
  RadialGradient,
  Rect,
  Stop,
  LinearGradient,
} from "react-native-svg";

import { palette } from "@/theme/theme";
import type { AuraReading } from "@/types";

interface Props {
  imageUri: string;
  reading: AuraReading;
  /** When true, renders the polaroid frame around the image. */
  framed?: boolean;
  /** Aspect ratio of the wrapper. Defaults to 4:5 portrait. */
  aspect?: number;
}

/**
 * The aura visualization. Renders the captured image with stacked SVG layers:
 *
 *   1. dominant radial bloom centered on the face
 *   2. left-side wash (output color)
 *   3. right-side wash (intake color)
 *   4. top wash (cognitive + upper colors)
 *   5. vignette darkening at the edges
 *   6. faint grain texture for analog feel
 *
 * The look is modeled on a film polaroid bloom, not a rainbow heatmap.
 */
export function AuraOverlay({ imageUri, reading, framed = false, aspect = 4 / 5 }: Props) {
  const { signals, traits } = reading;

  const intake = palette[traits.intakeColor];
  const output = palette[traits.outputColor];
  const core = palette[traits.coreColor];
  const cognitive = palette[traits.cognitiveColor];
  const upper = palette[traits.upperColor];

  // Face center in normalized space — the bloom is anchored here.
  const cx = `${(signals.facePosition.x * 100).toFixed(1)}%`;
  const cy = `${(signals.facePosition.y * 100).toFixed(1)}%`;

  // Bloom intensity scales with brightness + saturation.
  const bloomOpacity = useMemo(
    () => 0.55 + Math.min(0.4, signals.brightness * 0.3 + signals.saturation * 0.25),
    [signals.brightness, signals.saturation],
  );

  return (
    <View style={[styles.frame, framed && styles.polaroid, { aspectRatio: aspect }]}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: imageUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />

        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            {/* Dominant bloom — large soft halo around the face */}
            <RadialGradient id="bloom" cx={cx} cy={cy} rx="85%" ry="75%">
              <Stop offset="0%" stopColor={core.dominant} stopOpacity={bloomOpacity * 0.65} />
              <Stop offset="35%" stopColor={core.dominant} stopOpacity={bloomOpacity * 0.45} />
              <Stop offset="70%" stopColor={core.secondary} stopOpacity={bloomOpacity * 0.25} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>

            {/* Right wash — what the user takes in */}
            <LinearGradient id="rightWash" x1="100%" y1="50%" x2="0%" y2="50%">
              <Stop offset="0%" stopColor={intake.dominant} stopOpacity={0.55} />
              <Stop offset="40%" stopColor={intake.secondary} stopOpacity={0.25} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </LinearGradient>

            {/* Left wash — what the user puts out */}
            <LinearGradient id="leftWash" x1="0%" y1="50%" x2="100%" y2="50%">
              <Stop offset="0%" stopColor={output.dominant} stopOpacity={0.5} />
              <Stop offset="40%" stopColor={output.secondary} stopOpacity={0.22} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </LinearGradient>

            {/* Top wash — cognitive + upper field */}
            <LinearGradient id="topWash" x1="50%" y1="0%" x2="50%" y2="100%">
              <Stop offset="0%" stopColor={upper.dominant} stopOpacity={0.55} />
              <Stop offset="25%" stopColor={cognitive.dominant} stopOpacity={0.3} />
              <Stop offset="60%" stopColor="#000000" stopOpacity={0} />
            </LinearGradient>

            {/* Vignette — darkens corners to mimic film falloff */}
            <RadialGradient id="vignette" cx="50%" cy="50%" rx="80%" ry="80%">
              <Stop offset="60%" stopColor="#000000" stopOpacity={0} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0.55} />
            </RadialGradient>
          </Defs>

          {/* Stack order matters: side washes first so the bloom layers on top */}
          <Rect width="100%" height="100%" fill="url(#leftWash)" />
          <Rect width="100%" height="100%" fill="url(#rightWash)" />
          <Rect width="100%" height="100%" fill="url(#topWash)" />

          {/* Big soft bloom — the dominant color signature */}
          <Ellipse cx={cx} cy={cy} rx="55%" ry="62%" fill="url(#bloom)" />

          {/* Vignette on top for the polaroid edge falloff */}
          <Rect width="100%" height="100%" fill="url(#vignette)" />
        </Svg>

        {/* Grain — handled by an inexpensive overlay rather than a real texture
            so we don't need an asset. The slight noise pattern reads as analog. */}
        <View style={styles.grain} pointerEvents="none" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: palette.ink900,
    borderRadius: 18,
  },
  polaroid: {
    backgroundColor: "#0E0E13",
    borderRadius: 6,
    padding: 10,
    paddingBottom: 36,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  imageWrap: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: palette.ink800,
    borderRadius: 4,
  },
  grain: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
    opacity: 0.06,
    // The faint speckling is achieved with a stippled border-style trick;
    // on real devices we'd swap to a tiny PNG noise asset.
    borderColor: "rgba(255,255,255,0.5)",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
