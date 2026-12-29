import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { AppLogo } from "./AppLogo";
import { AppText } from "./AppText";
import { colors, spacing } from "../constants/theme";

type AppLoadingProps = {
  label?: string;
  style?: ViewStyle;
  /** کوچک‌تر برای داخل لیست */
  compact?: boolean;
};

export function AppLoading({ label, style, compact }: AppLoadingProps) {
  const logoSize = compact ? 48 : 72;
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact, style]}>
      <AppLogo size={logoSize} />
      <ActivityIndicator size={compact ? "small" : "large"} color={colors.primary} />
      {label ? (
        <AppText variant="caption" muted style={styles.label}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

/** تمام‌صفحه روی محتوا — حذف، ذخیره، … */
export function AppLoadingOverlay({
  visible,
  label,
}: {
  visible: boolean;
  label?: string;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.overlayCard}>
          <AppLoading label={label} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: spacing.xl,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  wrapCompact: {
    flex: 0,
    paddingVertical: spacing.lg,
  },
  label: { textAlign: "center" },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(45, 35, 28, 0.45)",
    padding: spacing.lg,
  },
  overlayCard: {
    borderRadius: 16,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    minWidth: 200,
    borderWidth: 1,
    borderColor: colors.border,
  },
});