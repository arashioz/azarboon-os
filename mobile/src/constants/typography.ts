export const fonts = {
  regular: "Vazirmatn_400Regular",
  medium: "Vazirmatn_500Medium",
  semiBold: "Vazirmatn_600SemiBold",
  bold: "Vazirmatn_700Bold",
} as const;

export const textVariants = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 24,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  button: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
} as const;