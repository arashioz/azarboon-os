import { StyleSheet } from "react-native";
import {
  WAREHOUSE_CHECK_META,
  type WarehouseChecks,
} from "../lib/warehouse-checks";
import { AppText } from "./AppText";
import { BooleanHasChoice } from "./BooleanHasChoice";
import { Card, Title } from "./ui";
import { spacing } from "../constants/theme";

type Props = {
  value: WarehouseChecks;
  onChange: (value: WarehouseChecks) => void;
};

export function ProductWarehouseChecks({ value, onChange }: Props) {
  return (
    <Card>
      <Title>وضعیت انبار</Title>
      <AppText variant="caption" muted style={styles.hint}>
        برای هر مورد جداگانه «دارد» یا «ندارد» را انتخاب کنید.
      </AppText>
      {WAREHOUSE_CHECK_META.map(({ key, label }) => (
        <BooleanHasChoice
          key={key}
          label={label}
          value={value[key]}
          onChange={(has) => onChange({ ...value, [key]: has })}
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: spacing.sm },
});