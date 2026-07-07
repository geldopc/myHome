// Design tokens (Épico 8, P0) — minimal black and white, per the project's
// design direction. Plain objects (not CSS) since React Native styles via
// StyleSheet, not stylesheets — every existing component in this package
// hardcoded these same hex values individually before this file existed.
export const colors = {
  black: "#000000",
  white: "#FFFFFF",
  gray900: "#111111",
  gray600: "#666666",
  gray300: "#CCCCCC",
  gray100: "#F5F5F5",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 999,
} as const;

export const typography = {
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 16, fontWeight: "600" },
  body: { fontSize: 16, fontWeight: "400" },
  meta: { fontSize: 12, fontWeight: "400" },
} as const;
