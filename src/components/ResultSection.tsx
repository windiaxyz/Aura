import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { palette, radius, spacing, typography } from "@/theme/theme";
import type { ReadingSection } from "@/types";

interface Props {
  section: ReadingSection;
  index: number;
}

export function ResultSection({ section }: Props) {
  const accent = palette[section.colorKey].dominant;
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={[styles.dot, { backgroundColor: accent }]} />
        <Text style={styles.label}>{section.label}</Text>
        <View style={styles.spacer} />
        <Text style={styles.zone}>{section.zone}</Text>
      </View>
      <Text style={styles.heading}>{section.heading}</Text>
      <Text style={styles.body}>{section.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.hairline,
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    ...typography.sectionLabel,
    color: palette.textMuted,
  },
  spacer: { flex: 1 },
  zone: {
    ...typography.caption,
    color: palette.textDim,
  },
  heading: {
    ...typography.sectionHeading,
    color: palette.text,
    marginTop: spacing.xs,
  },
  body: {
    ...typography.body,
    color: palette.textMuted,
  },
});
