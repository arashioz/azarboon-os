import { View, StyleSheet } from "react-native";
import { warehouseCheckLines } from "../lib/warehouse-check-display";
import { AppText } from "./AppText";
import { Card, Title } from "./ui";
import { colors, radius, spacing } from "../constants/theme";

type Props = {
  hasLenge?: boolean;
  hasChaharChoub?: boolean;
};

export function ProductWarehouseStatus({ hasLenge, hasChaharChoub }: Props) {
  const lines = warehouseCheckLines({ hasLenge, hasChaharChoub });
  return (
    <Card>
      <Title>وضعیت انبار</Title>
      {lines.map(({ label, has }) => (
        <View key={label} style={styles.row}>
          <AppText variant="body">{label}</AppText>
          <View style={[styles.badge, has ? styles.badgeOk : styles.badgeBad]}>
            <AppText variant="caption" style={has ? styles.badgeTextOk : styles.badgeTextBad}>
              {has ? "دارد" : "ندارد"}
            </AppText>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  badge: {
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeOk: { backgroundColor: colors.secondary },
  badgeBad: { backgroundColor: "#fde8e6" },
  badgeTextOk: { color: colors.primary, fontWeight: "600" },
  badgeTextBad: { color: colors.destructive, fontWeight: "600" },
});