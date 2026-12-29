"use client";

import type {
  ProductFieldBag,
  ProductTypeFieldDef,
} from "@/lib/api-product-types";
import type { FieldOptionsMap } from "@/lib/api-products";
import { BooleanHasChoice } from "./boolean-has-choice";
import { FieldSuggestInput } from "./field-suggest-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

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
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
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
              <div
                key={f.key}
                className={cn("min-w-0", full && "col-span-2")}
              >
                <FieldSuggestInput
                  id={`pt-${f.key}`}
                  label={f.label}
                  value={String(values[f.key] ?? "")}
                  onChange={(v) => set(f.key, v)}
                  suggestions={merged}
                  required={f.required}
                />
              </div>
            );
          }
          return (
            <div
              key={f.key}
              className={cn("min-w-0 space-y-2", full && "col-span-2")}
            >
              <Label htmlFor={`pt-${f.key}`} className="text-xs">
                {f.label}
                {f.required ? " *" : ""}
              </Label>
              <Input
                id={`pt-${f.key}`}
                className="h-10"
                value={String(values[f.key] ?? "")}
                onChange={(e) => set(f.key, e.target.value)}
                required={f.required}
              />
            </div>
          );
        })}
      </div>
      {boolFields.length ? (
        <div className="grid grid-cols-2 gap-3">
          {boolFields.map((f) => (
            <BooleanHasChoice
              key={f.key}
              label={f.label}
              value={Boolean(values[f.key])}
              onChange={(has) => set(f.key, has)}
              stacked
            />
          ))}
        </div>
      ) : null}
    </div>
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