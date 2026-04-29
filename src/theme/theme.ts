/**
 * Theme tokens for AuraLens.
 *
 * The visual language is analog-cinematic: deep near-black backgrounds, a
 * narrow palette of warm/cool gradient pairs, muted ink for typography, and
 * generous spacing. Inspired by film polaroid bloom — never neon-rainbow.
 */

export const palette = {
  // Backgrounds — true black would clip; these have a slight blue undertone
  // so blooms read as warmer against them.
  ink900: "#06060A",
  ink800: "#0A0A0F",
  ink700: "#101019",
  ink600: "#16161F",
  ink500: "#1F1F2A",

  // Surface lifts for cards
  surface: "rgba(255,255,255,0.04)",
  surfaceStrong: "rgba(255,255,255,0.06)",
  hairline: "rgba(255,255,255,0.08)",

  // Type
  text: "#F4F2EC",
  textMuted: "#A6A3B0",
  textDim: "#6B6776",

  // Aura accent presets — referenced by the trait mapper.
  // Each pairing is a "flow": dominant + secondary used for bloom + side wash.
  amber: { dominant: "#F2B74C", secondary: "#FF7A2E" },
  saffron: { dominant: "#F2C14E", secondary: "#E6843A" },
  ember: { dominant: "#F26B4C", secondary: "#A82A4F" },
  rose: { dominant: "#F09BB8", secondary: "#A2496F" },
  violet: { dominant: "#9B7CFF", secondary: "#5135B0" },
  indigo: { dominant: "#6E7BFF", secondary: "#2A2F8F" },
  teal: { dominant: "#5EE2C9", secondary: "#1F7A86" },
  sage: { dominant: "#9FD6A6", secondary: "#3F7C56" },
  bone: { dominant: "#E8DCC0", secondary: "#7A6E50" },

  // Neon for the wordmark — nods to the AURADOOR label
  neon: "#FF4D3D",
  neonGlow: "#FFB199",
} as const;

export type AuraColorKey =
  | "amber"
  | "saffron"
  | "ember"
  | "rose"
  | "violet"
  | "indigo"
  | "teal"
  | "sage"
  | "bone";

export const auraColorKeys: AuraColorKey[] = [
  "amber",
  "saffron",
  "ember",
  "rose",
  "violet",
  "indigo",
  "teal",
  "sage",
  "bone",
];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
    fontWeight: "300" as const,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.2,
    fontWeight: "500" as const,
  },
  sectionLabel: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 2,
    fontWeight: "600" as const,
  },
  sectionHeading: {
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0,
    fontWeight: "500" as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    letterSpacing: 0.1,
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
    fontWeight: "400" as const,
  },
  wordmark: {
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: 6,
    fontWeight: "700" as const,
  },
} as const;

export const motion = {
  fast: 180,
  normal: 320,
  slow: 600,
  scan: 2400,
  reveal: 900,
} as const;

export const theme = {
  palette,
  spacing,
  radius,
  typography,
  motion,
} as const;

export type Theme = typeof theme;
