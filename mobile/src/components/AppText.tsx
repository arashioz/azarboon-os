import { Text, type TextProps, StyleSheet } from "react-native";
import { colors } from "../constants/theme";
import { textVariants } from "../constants/typography";

type Variant = keyof typeof textVariants;

type AppTextProps = TextProps & {
  variant?: Variant;
  muted?: boolean;
};

export function AppText({
  variant = "body",
  muted,
  style,
  children,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[
        styles.base,
        textVariants[variant],
        muted ? styles.muted : styles.foreground,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    textAlign: "right",
    writingDirection: "rtl",
  },
  foreground: { color: colors.foreground },
  muted: { color: colors.mutedForeground },
});