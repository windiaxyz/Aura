import * as Haptics from "expo-haptics";
import * as MediaLibrary from "expo-media-library";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuraOverlay } from "@/components/AuraOverlay";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ResultSection } from "@/components/ResultSection";
import { Wordmark } from "@/components/Wordmark";
import { clearReading, getReading } from "@/lib/readingStore";
import { palette, radius, spacing, typography } from "@/theme/theme";

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const entry = useMemo(() => (id ? getReading(id) : undefined), [id]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (id) clearReading(id);
    };
  }, [id]);

  if (!entry) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={styles.emptyTitle}>Reading expired</Text>
        <Text style={styles.emptyBody}>This reading is no longer in memory. Take a new portrait to begin again.</Text>
        <PrimaryButton label="Start over" onPress={() => router.replace("/")} />
      </SafeAreaView>
    );
  }

  const { reading, imageUri } = entry;
  const dominantKey = reading.traits.coreColor;
  const dominantHex = palette[dominantKey].dominant;

  const handleShare = async () => {
    try {
      const can = await Sharing.isAvailableAsync();
      if (!can) {
        Alert.alert("Sharing unavailable", "This device cannot share files right now.");
        return;
      }
      Haptics.selectionAsync();
      await Sharing.shareAsync(imageUri, {
        dialogTitle: "Your AuraLens reading",
        mimeType: "image/jpeg",
      });
    } catch {
      // user-dismissed share sheet — no action needed
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission needed", "AuraLens needs access to save to your photo library.");
        return;
      }
      await MediaLibrary.saveToLibraryAsync(imageUri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved", "Portrait saved to your library.");
    } catch {
      Alert.alert("Couldn't save", "We weren't able to save this portrait. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.headerBar}>
          <Pressable onPress={() => router.replace("/")} hitSlop={16}>
            <Text style={styles.headerLink}>Close</Text>
          </Pressable>
          <Wordmark small />
          <View style={{ width: 50 }} />
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.duration(500)}>
          <View style={styles.heroFrame}>
            <AuraOverlay imageUri={imageUri} reading={reading} framed />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(150).duration(500)} style={styles.headerBlock}>
          <Text style={styles.kicker}>READING · {new Date(reading.createdAt).toLocaleDateString(undefined, {
            month: "short", day: "numeric", year: "numeric",
          }).toUpperCase()}</Text>
          <Text style={styles.headline}>{titleFromTraits(reading)}</Text>
          <View style={styles.swatchRow}>
            <Swatch label="Core" hex={palette[reading.traits.coreColor].dominant} />
            <Swatch label="Intake" hex={palette[reading.traits.intakeColor].dominant} />
            <Swatch label="Output" hex={palette[reading.traits.outputColor].dominant} />
            <Swatch label="Cognitive" hex={palette[reading.traits.cognitiveColor].dominant} />
            <Swatch label="Upper" hex={palette[reading.traits.upperColor].dominant} />
          </View>
        </Animated.View>

        <View style={styles.sections}>
          {reading.sections.map((s, i) => (
            <Animated.View
              key={s.label}
              entering={FadeInUp.delay(220 + i * 80).duration(500)}
            >
              <ResultSection section={s} index={i} />
            </Animated.View>
          ))}

          <Animated.View
            entering={FadeInUp.delay(220 + reading.sections.length * 80).duration(500)}
            style={[styles.summary, { borderColor: dominantHex + "55" }]}
          >
            <Text style={styles.summaryLabel}>06 — FULL SPECTRUM</Text>
            <Text style={styles.summaryHeading}>How the layers stack</Text>
            <Text style={styles.summaryBody}>{reading.summary}</Text>
          </Animated.View>
        </View>

        <Animated.View
          entering={FadeInUp.delay(380 + reading.sections.length * 80).duration(500)}
          style={styles.actions}
        >
          <PrimaryButton label="Save portrait" onPress={handleSave} loading={saving} />
          <PrimaryButton label="Share reading" variant="ghost" onPress={handleShare} />
          <PrimaryButton
            label="Try again"
            variant="danger"
            onPress={() => router.replace("/camera")}
          />
        </Animated.View>

        <View style={styles.footnote}>
          <Text style={styles.footnoteText}>
            Reading {reading.id.toUpperCase()}. Generated locally — no images leave the device.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Swatch({ label, hex }: { label: string; hex: string }) {
  return (
    <View style={styles.swatch}>
      <View style={[styles.swatchDot, { backgroundColor: hex, shadowColor: hex }]} />
      <Text style={styles.swatchLabel}>{label}</Text>
    </View>
  );
}

function titleFromTraits(reading: { traits: { tempo: string; density: string; posture: string } }): string {
  const { tempo, density, posture } = reading.traits;
  const a = density === "dense" ? "Layered" : density === "airy" ? "Light" : "Even";
  const b = posture === "open" ? "outward" : posture === "guarded" ? "inward" : "level";
  const c = tempo === "quick" ? "and quick" : tempo === "slow" ? "and slow" : "and steady";
  return `${a} field, ${b} ${c}`;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink900 },
  safe: { backgroundColor: palette.ink900 },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  headerLink: { ...typography.body, color: palette.textMuted },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing.xxxl },
  heroFrame: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  headerBlock: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  kicker: {
    ...typography.sectionLabel,
    color: palette.textDim,
  },
  headline: {
    ...typography.display,
    color: palette.text,
    fontSize: 28,
    lineHeight: 34,
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  swatch: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  swatchLabel: {
    ...typography.caption,
    color: palette.textMuted,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  sections: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  summary: {
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: palette.surface,
    gap: spacing.sm,
  },
  summaryLabel: { ...typography.sectionLabel, color: palette.textMuted },
  summaryHeading: { ...typography.sectionHeading, color: palette.text },
  summaryBody: { ...typography.body, color: palette.textMuted },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  footnote: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, alignItems: "center" },
  footnoteText: { ...typography.caption, color: palette.textDim, textAlign: "center" },
  empty: {
    flex: 1,
    backgroundColor: palette.ink900,
    paddingHorizontal: spacing.xl,
    justifyContent: "center",
    gap: spacing.lg,
  },
  emptyTitle: { ...typography.title, color: palette.text },
  emptyBody: { ...typography.body, color: palette.textMuted },
});
