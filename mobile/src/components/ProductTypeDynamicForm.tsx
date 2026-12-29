import { StyleSheet, View } from "react-native";
import type {
  ProductFieldBag,
  ProductTypeFieldDef,
} from "../lib/api-product-types";
import type { FieldOptionsMap } from "../lib/api-products";
import { BooleanHasChoice } from "./BooleanHasChoice";
import { FieldSuggestInput } from "./FieldSuggestInput";
import { Field } from "./ui";
import { spacing } from "../constants/theme";

type Props = {
  fields: ProductTypeFieldDef[];
  values: ProductFieldBag;
  onChange: (values: ProductFieldBag) => void;
  globalOptions: FieldOptionsMap;
};

function isFullWidthField(f: ProductTypeFieldDef): boolean {
  return f.key === "description" || f.label.includes("توضیح");
}

export function ProductTypeDynamicForm({
  fields,
  values,
  onChange,
  globalOptions,
}: Props) {
  function set(key: string, val: string | boolean) {
    onChange({ ...values, [key]: val });
  }

  const textFields = fields.filter((f) => f.kind !== "boolean");
  const boolFields = fields.filter((f) => f.kind === "boolean");

  return (
    <View style={styles.root}>
      <View style={styles.grid}>
        {textFields.map((f) => {
          const full = isFullWidthField(f);
          if (f.kind === "suggest") {
            const leg = f.legacyKey ?? f.key;
            const merged = [
              ...new Set([
                ...(f.suggestions ?? []),
                ...(globalOptions[leg] ?? []),
              ]),
            ];
            return (
              <View
                key={f.key}
                style={[styles.cell, full && styles.cellFull]}
              >
                <FieldSuggestInput
                  label={f.label}
                  value={String(values[f.key] ?? "")}
                  onChange={(v) => set(f.key, v)}
                  suggestions={merged}
                  required={f.required}
                />
              </View>
            );
          }
          return (
            <View key={f.key} style={[styles.cell, full && styles.cellFull]}>
              <Field
                dense
                label={f.label}
                value={String(values[f.key] ?? "")}
                onChangeText={(v) => set(f.key, v)}
                style={styles.inputDense}
              />
            </View>
          );
        })}
      </View>
      {boolFields.length ? (
        <View style={styles.grid}>
          {boolFields.map((f) => (
            <View key={f.key} style={styles.cell}>
              <BooleanHasChoice
                label={f.label}
                value={Boolean(values[f.key])}
                onChange={(has) => set(f.key, has)}
                stacked
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function emptyValuesFromType(
  fields: ProductTypeFieldDef[],
): ProductFieldBag {
  const out: ProductFieldBag = {};
  for (const f of fields) {
    out[f.key] = f.kind === "boolean" ? false : "";
  }
  return out;
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  grid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  cell: {
    width: "48%",
    minWidth: 0,
  },
  cellFull: {
    width: "100%",
  },
  inputDense: {
    paddingVertical: 10,
    fontSize: 15,
  },
});