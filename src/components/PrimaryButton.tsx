import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { palette, radius, spacing, typography } from "@/theme/theme";

interface Props {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "ghost" | "danger";
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  loading,
  disabled,
  style,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        variant === "primary" && styles.primary,
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={variant === "primary" ? palette.ink900 : palette.text} />
        ) : (
          <Text
            style={[
              styles.label,
              variant === "primary" && styles.labelPrimary,
              variant === "ghost" && styles.labelGhost,
              variant === "danger" && styles.labelDanger,
            ]}
          >
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 54,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    justifyContent: "center",
  },
  primary: {
    backgroundColor: palette.text,
  },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: palette.hairline,
  },
  danger: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: palette.hairline,
  },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  content: { alignItems: "center", justifyContent: "center", flexDirection: "row" },
  label: {
    ...typography.title,
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  labelPrimary: { color: palette.ink900 },
  labelGhost: { color: palette.text },
  labelDanger: { color: palette.textMuted },
});
