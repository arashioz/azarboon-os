import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { colors, radius, spacing } from "../constants/theme";

type Props = {
  label: string;
  value: boolean;
  onChange: (has: boolean) => void;
  /** برای گرید دو ستونه — برچسب بالا، دکمه‌ها پایین */
  stacked?: boolean;
};

/** دکمه‌های جدا برای «دارد» و «ندارد». */
export function BooleanHasChoice({
  label,
  value,
  onChange,
  stacked,
}: Props) {
  if (stacked) {
    return (
      <View style={styles.stack}>
        <AppText variant="caption" muted style={styles.stackLabel}>
          {label}
        </AppText>
        <View style={styles.choices}>
          <Pressable
            onPress={() => onChange(false)}
            style={[styles.choice, styles.choiceStacked, !value && styles.choiceOn]}
          >
            <AppText
              variant="caption"
              style={!value ? styles.choiceTextOn : undefined}
            >
              ندارد
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => onChange(true)}
            style={[styles.choice, styles.choiceStacked, value && styles.choiceOn]}
          >
            <AppText
              variant="caption"
              style={value ? styles.choiceTextOn : undefined}
            >
              دارد
            </AppText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <AppText variant="body" style={styles.label}>
        {label}
      </AppText>
      <View style={styles.choices}>
        <Pressable
          onPress={() => onChange(false)}
          style={[styles.choice, !value && styles.choiceOn]}
        >
          <AppText variant="caption" style={!value ? styles.choiceTextOn : undefined}>
            ندارد
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => onChange(true)}
          style={[styles.choice, value && styles.choiceOn]}
        >
          <AppText variant="caption" style={value ? styles.choiceTextOn : undefined}>
            دارد
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    backgroundColor: colors.card,
    minHeight: 72,
  },
  stackLabel: { textAlign: "right", marginBottom: 6 },
  choiceStacked: { flex: 1, minWidth: 0 },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  label: { flex: 1, textAlign: "right" },
  choices: { flexDirection: "row-reverse", gap: 8 },
  choice: {
    minWidth: 72,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.card,
  },
  choiceOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  choiceTextOn: { color: colors.primary, fontWeight: "700" },
});