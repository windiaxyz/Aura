import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScanAnimation } from "@/components/ScanAnimation";
import { Wordmark } from "@/components/Wordmark";
import { analyzeImage } from "@/lib/imageAnalysis";
import { generateReading } from "@/lib/readingGenerator";
import { setReading } from "@/lib/readingStore";
import { deriveTraits } from "@/lib/traitMapping";
import { motion, palette, spacing, typography } from "@/theme/theme";

const STAGES = [
  "READING TEMPERATURE",
  "MAPPING SYMMETRY",
  "TRACING DIRECTIONAL FLOW",
  "RESOLVING UPPER ARC",
  "COMPOSING READING",
];

/**
 * Analysis screen. Shows the captured photo with a scan animation while we
 * derive signals → traits → reading, then transitions to results.
 *
 * The minimum visible duration is set with `MIN_DURATION_MS` so the analysis
 * never feels instantaneous (which reads as "fake"), even when the underlying
 * work finishes quickly.
 */
const MIN_DURATION_MS = 3200;

export default function AnalyzingScreen() {
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const router = useRouter();
  const [stageIndex, setStageIndex] = useState(0);
  const cancelled = useRef(false);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: motion.normal });
    return () => {
      cancelled.current = true;
    };
  }, [opacity]);

  useEffect(() => {
    const id = setInterval(() => {
      setStageIndex((i) => Math.min(i + 1, STAGES.length - 1));
    }, MIN_DURATION_MS / STAGES.length);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!uri) {
      router.replace("/");
      return;
    }
    const startedAt = Date.now();
    (async () => {
      const signals = await analyzeImage(uri);
      const traits = deriveTraits(signals);
      const reading = generateReading(signals, traits);
      const elapsed = Date.now() - startedAt;
      const wait = Math.max(0, MIN_DURATION_MS - elapsed);
      await new Promise((r) => setTimeout(r, wait));
      if (cancelled.current) return;
      setReading(reading, uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({ pathname: "/result", params: { id: reading.id } });
    })();
  }, [uri, router]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  if (!uri) return null;

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFillObject, fadeStyle]}>
        <ScanAnimation imageUri={uri} />
      </Animated.View>

      <SafeAreaView style={styles.overlay} edges={["top", "bottom"]} pointerEvents="none">
        <View style={styles.top}>
          <Wordmark small />
          <View style={styles.dotRow}>
            {STAGES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i <= stageIndex && styles.dotActive,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.kicker}>ANALYZING</Text>
          <Text style={styles.stage} key={stageIndex}>
            {STAGES[stageIndex]}
          </Text>
          <Text style={styles.subtle}>
            Reading the field. Holding still helps the scan resolve.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink900 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.lg,
  },
  dotRow: { flexDirection: "row", gap: 6 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  dotActive: { backgroundColor: palette.amber.dominant },
  bottom: {
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  kicker: {
    ...typography.sectionLabel,
    color: "rgba(255,255,255,0.6)",
  },
  stage: {
    ...typography.title,
    color: palette.text,
    letterSpacing: 1.2,
  },
  subtle: {
    ...typography.caption,
    color: "rgba(255,255,255,0.55)",
  },
});
