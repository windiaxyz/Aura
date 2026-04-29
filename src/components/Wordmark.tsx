import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { palette, typography } from "@/theme/theme";

interface Props {
  small?: boolean;
  vertical?: boolean;
}

/**
 * AURALENS wordmark. Subtle nod to the AURADOOR neon label seen on a
 * polaroid — neon-red text with a soft halation, but tamed for a modern,
 * monochrome interface.
 */
export function Wordmark({ small, vertical }: Props) {
  const text = "AURALENS";
  const characters = vertical ? text.split("") : [text];
  return (
    <View style={[styles.row, vertical && styles.column]}>
      {characters.map((c, i) => (
        <Text
          key={`${c}-${i}`}
          style={[
            styles.text,
            small && styles.small,
            { textShadowColor: palette.neonGlow, textShadowRadius: 8 },
          ]}
        >
          {c}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 0 },
  column: { flexDirection: "column", alignItems: "center", gap: 2 },
  text: {
    ...typography.wordmark,
    color: palette.neon,
    textShadowOffset: { width: 0, height: 0 },
  },
  small: {
    fontSize: 11,
    letterSpacing: 4,
  },
});
