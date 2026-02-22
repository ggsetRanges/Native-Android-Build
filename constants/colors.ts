const accent = "#007AFF";
const accentAlt = "#00D4FF";
const danger = "#FF3B30";
const warning = "#FF9F0A";
const success = "#34C759";
const purple = "#AF52DE";

const dark = {
  bg: "#000000",
  bgSecondary: "#0A0A0F",
  surface: "rgba(28,28,30,0.92)",
  surfaceElevated: "rgba(44,44,46,0.95)",
  card: "rgba(255,255,255,0.06)",
  cardBorder: "rgba(255,255,255,0.10)",
  glassBg: "rgba(20,20,25,0.72)",
  glassBorder: "rgba(255,255,255,0.12)",
  glassHighlight: "rgba(255,255,255,0.06)",
  text: "#FFFFFF",
  textSecondary: "rgba(235,235,245,0.60)",
  textMuted: "rgba(235,235,245,0.30)",
  textQuaternary: "rgba(235,235,245,0.18)",
  accent,
  accentAlt,
  accentGlow: "rgba(0,122,255,0.18)",
  accentAltGlow: "rgba(0,212,255,0.15)",
  danger,
  warning,
  success,
  purple,
  tint: accent,
  tabIconDefault: "rgba(235,235,245,0.40)",
  tabIconSelected: accent,
  separator: "rgba(255,255,255,0.08)",
  overlay: "rgba(0,0,0,0.65)",
};

const light = {
  bg: "#F2F2F7",
  bgSecondary: "#FFFFFF",
  surface: "rgba(255,255,255,0.80)",
  surfaceElevated: "rgba(255,255,255,0.95)",
  card: "rgba(255,255,255,0.72)",
  cardBorder: "rgba(0,0,0,0.07)",
  glassBg: "rgba(255,255,255,0.65)",
  glassBorder: "rgba(0,0,0,0.09)",
  glassHighlight: "rgba(255,255,255,0.90)",
  text: "#000000",
  textSecondary: "rgba(60,60,67,0.60)",
  textMuted: "rgba(60,60,67,0.36)",
  textQuaternary: "rgba(60,60,67,0.18)",
  accent,
  accentAlt,
  accentGlow: "rgba(0,122,255,0.12)",
  accentAltGlow: "rgba(0,212,255,0.10)",
  danger,
  warning,
  success,
  purple,
  tint: accent,
  tabIconDefault: "rgba(60,60,67,0.40)",
  tabIconSelected: accent,
  separator: "rgba(60,60,67,0.12)",
  overlay: "rgba(0,0,0,0.45)",
};

export type ColorPalette = typeof dark;

export default { dark, light };
