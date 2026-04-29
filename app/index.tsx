import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton } from "@/components/PrimaryButton";
import { Wordmark } from "@/components/Wordmark";
import { palette, spacing, typography } from "@/theme/theme";

export default function Landing() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#0F0A1A", "#06060A", "#06060A"]}
        style={StyleSheet.absoluteFill}
      />

      {/* A soft offstage bloom that sets the analog mood without dominating */}
      <View style={styles.bloomA} />
      <View style={styles.bloomB} />

      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <View style={styles.header}>
          <Wordmark />
          <Text style={styles.tag}>energy field instrument</Text>
        </View>

        <View style={styles.body}>
          <Text style={styles.title}>A reading,{"\n"}not a horoscope.</Text>
          <Text style={styles.lede}>
            Capture a portrait. AuraLens reads the field around you and returns a structured,
            zone-by-zone account of how you're showing up today.
          </Text>
          <Pressable onPress={() => router.push("/camera")}>
            <Text style={styles.howto}>How it reads — five zones</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Begin" onPress={() => router.push("/camera")} />
          <Text style={styles.fineprint}>
            AuraLens generates an interpretive reading. It is not a medical or psychiatric tool.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink900 },
  bloomA: {
    position: "absolute",
    top: -120,
    right: -100,
    width: 380,
    height: 380,
    borderRadius: 999,
    backgroundColor: palette.amber.dominant,
    opacity: 0.18,
    transform: [{ scaleY: 0.7 }],
  },
  bloomB: {
    position: "absolute",
    bottom: -180,
    left: -140,
    width: 420,
    height: 420,
    borderRadius: 999,
    backgroundColor: palette.violet.secondary,
    opacity: 0.22,
    transform: [{ scaleX: 0.8 }],
  },
  safe: { flex: 1, paddingHorizontal: spacing.xl },
  header: {
    paddingTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tag: {
    ...typography.caption,
    color: palette.textDim,
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  body: { flex: 1, justifyContent: "center", gap: spacing.lg },
  title: {
    ...typography.display,
    color: palette.text,
  },
  lede: {
    ...typography.body,
    color: palette.textMuted,
    maxWidth: 420,
  },
  howto: {
    ...typography.caption,
    color: palette.textMuted,
    textTransform: "uppercase",
    letterSpacing: 2,
    marginTop: spacing.lg,
  },
  footer: { gap: spacing.md, paddingBottom: spacing.lg },
  fineprint: {
    ...typography.caption,
    color: palette.textDim,
    textAlign: "center",
  },
});
