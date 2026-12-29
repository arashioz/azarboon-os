import {
  Pressable,
  TextInput,
  View,
  StyleSheet,
  ActivityIndicator,
  Platform,
  type TextInputProps,
  type PressableProps,
  type ViewStyle,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { colors, radius, shadow, spacing } from "../constants/theme";
import { fonts, textVariants } from "../constants/typography";
import { AppText } from "./AppText";
import { AppLogo } from "./AppLogo";

export function Screen({
  children,
  edges,
  style,
}: {
  children: React.ReactNode;
  edges?: ("top" | "bottom")[];
  style?: ViewStyle;
}) {
  return (
    <SafeAreaView
      edges={edges ?? ["bottom"]}
      style={[styles.screen, style]}
    >
      {children}
    </SafeAreaView>
  );
}

export function ScreenScroll({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        { paddingBottom: Math.max(insets.bottom, spacing.md) },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Title({ children }: { children: React.ReactNode }) {
  return (
    <AppText variant="title" style={styles.title}>
      {children}
    </AppText>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  return (
    <AppText variant="caption" muted style={styles.block}>
      {children}
    </AppText>
  );
}

export function Btn({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  compact,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
}) {
  return (
    <Pressable
      onPress={(e) => {
        if (Platform.OS === "web") {
          // جلوگیری از کلیک روی والد (مثلاً کارت QR) در PWA
          (e as { stopPropagation?: () => void }).stopPropagation?.();
        }
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        compact && styles.btnCompact,
        variant === "primary" && styles.btnPrimary,
        variant === "secondary" && styles.btnSecondary,
        variant === "outline" && styles.btnOutline,
        variant === "ghost" && styles.btnGhost,
        (disabled || loading) && styles.btnDisabled,
        pressed && styles.btnPressed,
      ]}
    >
      {loading ? (
        <View style={styles.btnLoading}>
          <AppLogo size={22} rounded />
          <ActivityIndicator
            size="small"
            color={
              variant === "outline" || variant === "ghost"
                ? colors.primary
                : colors.primaryForeground
            }
          />
        </View>
      ) : (
        <AppText
          variant="button"
          style={[
            variant === "outline" || variant === "ghost"
              ? styles.btnTextDark
              : styles.btnTextLight,
          ]}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  dense,
  ...props
}: { label: string; dense?: boolean } & TextInputProps) {
  return (
    <View style={[styles.field, dense && styles.fieldDense]}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <TextInput
        {...props}
        placeholderTextColor={colors.mutedForeground}
        style={[styles.input, props.style]}
        textAlign={props.textAlign ?? "right"}
      />
    </View>
  );
}

export function RowPress({
  children,
  onPress,
}: PressableProps & { children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.rowPress, pressed && styles.btnPressed]}
    >
      {children}
    </Pressable>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  title: {
    marginBottom: spacing.sm,
  },
  block: {
    marginBottom: spacing.xs,
  },
  btn: {
    minHeight: 48,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    marginVertical: spacing.xs,
  },
  btnCompact: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    marginVertical: 2,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnSecondary: { backgroundColor: colors.secondary },
  btnOutline: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnGhost: { backgroundColor: "transparent" },
  btnDisabled: { opacity: 0.45 },
  btnLoading: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  btnPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  btnTextLight: { color: colors.primaryForeground },
  btnTextDark: { color: colors.foreground },
  field: { marginBottom: spacing.md },
  fieldDense: { marginBottom: 0 },
  input: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: Platform.OS === "web" ? 16 : textVariants.body.fontSize,
    fontFamily: fonts.regular,
    color: colors.foreground,
    backgroundColor: colors.card,
  },
  rowPress: {
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: spacing.sm,
    ...shadow.card,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
});