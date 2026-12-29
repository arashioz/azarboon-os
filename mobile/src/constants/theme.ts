/** هم‌رنگ با تم کرم وب (shadcn / globals.css) */
export const colors = {
  background: "#F7F2E8",
  card: "#FDFBF7",
  foreground: "#4A3528",
  primary: "#6B4423",
  primaryForeground: "#FAF8F4",
  primaryMuted: "#C9A87C",
  secondary: "#EDE4D3",
  muted: "#7A6A5C",
  mutedForeground: "#7A6A5C",
  border: "#E3D8CA",
  input: "#E3D8CA",
  destructive: "#B42318",
  ring: "#9A7349",
  tabBar: "#FDFBF7",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  full: 999,
} as const;

export const shadow = {
  card: {
    shadowColor: "#3d2a1f",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;