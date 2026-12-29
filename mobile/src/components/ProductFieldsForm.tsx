import {
  PRODUCT_FIELD_KEYS,
  PRODUCT_FIELD_LABELS,
  type ProductFieldValues,
} from "../lib/product-fields";
import type { FieldOptionsMap } from "../lib/api-products";
import { FieldSuggestInput } from "./FieldSuggestInput";
import { Field } from "./ui";

type Props = {
  values: ProductFieldValues;
  onChange: (values: ProductFieldValues) => void;
  options: FieldOptionsMap;
};

export function ProductFieldsForm({ values, onChange, options }: Props) {
  function set<K extends keyof ProductFieldValues>(key: K, value: string) {
    onChange({ ...values, [key]: value });
  }

  return (
    <>
      {PRODUCT_FIELD_KEYS.map((key) => (
        <FieldSuggestInput
          key={key}
          label={PRODUCT_FIELD_LABELS[key]}
          value={values[key]}
          onChange={(v) => set(key, v)}
          suggestions={options[key] ?? []}
          required={key === "model"}
        />
      ))}
      <Field
        label="توضیحات (اختیاری)"
        value={values.description}
        onChangeText={(v) => set("description", v)}
        multiline
      />
    </>
  );
}