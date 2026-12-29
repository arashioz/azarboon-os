"use client";

import {
  PRODUCT_FIELD_KEYS,
  PRODUCT_FIELD_LABELS,
  type ProductFieldValues,
} from "@/lib/product-fields";
import type { FieldOptionsMap } from "@/lib/api-products";
import { FieldSuggestInput } from "@/components/products/field-suggest-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ProductFieldsFormProps = {
  values: ProductFieldValues;
  onChange: (values: ProductFieldValues) => void;
  options: FieldOptionsMap;
};

export function ProductFieldsForm({
  values,
  onChange,
  options,
}: ProductFieldsFormProps) {
  function set<K extends keyof ProductFieldValues>(key: K, value: string) {
    onChange({ ...values, [key]: value });
  }

  return (
    <div className="space-y-4">
      {PRODUCT_FIELD_KEYS.filter((key) => key !== "color").map((key) => (
        <FieldSuggestInput
          key={key}
          id={key}
          label={PRODUCT_FIELD_LABELS[key]}
          value={values[key]}
          onChange={(v) => set(key, v)}
          suggestions={options[key] ?? []}
          required={key === "model"}
        />
      ))}
      <div className="space-y-2">
        <Label htmlFor="description">توضیحات (اختیاری)</Label>
        <Textarea
          id="description"
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </div>
    </div>
  );
}