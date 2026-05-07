// Centralized design system — pulled from /app/design_guidelines.json
export const lightColors = {
  background: "#FAFAFA",
  surface: "#FFFFFF",
  muted: "#F3F4F6",
  border: "#E5E7EB",
  primary: "#AE000A",
  primaryHover: "#8B0008",
  primarySoft: "#FEE2E2",
  accentGold: "#D4AF37",
  accentGray: "#6B7280",
  textPrimary: "#111827",
  textSecondary: "#4B5563",
  textMuted: "#9CA3AF",
  textInverse: "#FFFFFF",
  success: "#16A34A",
  warning: "#F59E0B",
  info: "#3B82F6",
  error: "#DC2626",
  shadow: "rgba(0,0,0,0.06)",
  overlay: "rgba(0,0,0,0.45)",
  gradient: ["#AE000A", "#DC2626"] as const,
  subtleTint: "rgba(174,0,10,0.05)",
};

export const darkColors = {
  background: "#0B0B0C",
  surface: "#1A1B1E",
  surfaceElevated: "#202226",
  muted: "#111214",
  border: "#2A2C31",
  primary: "#FF4D4F",
  primaryHover: "#AE000A",
  primarySoft: "rgba(255,77,79,0.12)",
  accentGold: "#D4AF37",
  accentGray: "#9CA3AF",
  textPrimary: "#F9FAFB",
  textSecondary: "#D1D5DB",
  textMuted: "#6B7280",
  textInverse: "#0B0B0C",
  success: "#22C55E",
  warning: "#F59E0B",
  info: "#60A5FA",
  error: "#F87171",
  shadow: "rgba(0,0,0,0.4)",
  overlay: "rgba(0,0,0,0.6)",
  gradient: ["#7F1D1D", "#AE000A"] as const,
  subtleTint: "rgba(174,0,10,0.12)",
};

export type ThemeColors = typeof lightColors & { surfaceElevated?: string };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 9999 };

export const typography = {
  h1: { fontSize: 32, lineHeight: 38, fontWeight: "800" as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, lineHeight: 30, fontWeight: "700" as const, letterSpacing: -0.3 },
  h3: { fontSize: 18, lineHeight: 24, fontWeight: "600" as const, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: "400" as const },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: "500" as const },
  small: { fontSize: 14, lineHeight: 20, fontWeight: "400" as const },
  smallMedium: { fontSize: 14, lineHeight: 20, fontWeight: "500" as const },
  overline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "700" as const,
    letterSpacing: 1,
    textTransform: "uppercase" as const,
  },
};
