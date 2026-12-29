import type {
  ProductFieldBag,
  ProductTypeFieldDef,
} from "./api-product-types";
import type { CreateProductInput, UpdateProductInput } from "./api-products";

function str(values: ProductFieldBag, key: string): string | undefined {
  const v = values[key];
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t || undefined;
}

function bool(values: ProductFieldBag, key: string): boolean | undefined {
  if (!(key in values)) return undefined;
  return Boolean(values[key]);
}

export function createInputFromTypeValues(
  slug: string,
  values: ProductFieldBag,
  base: Omit<
    CreateProductInput,
    | "model"
    | "productTypeSlug"
    | "typeValuesJson"
    | "handleType"
    | "lock"
    | "direction"
    | "floor"
    | "company"
    | "size"
    | "description"
    | "hasLenge"
    | "hasChaharChoub"
  >,
): CreateProductInput {
  const model = str(values, "model") ?? "";
  return {
    ...base,
    productTypeSlug: slug,
    typeValuesJson: JSON.stringify(values),
    model,
    company: str(values, "company"),
    size: str(values, "size"),
    handleType: str(values, "handleType"),
    lock: str(values, "lock"),
    direction: str(values, "direction"),
    floor: str(values, "floor"),
    description: str(values, "description"),
    hasLenge: bool(values, "hasLenge"),
    hasChaharChoub: bool(values, "hasChaharChoub"),
  };
}

export function updateInputFromTypeValues(
  slug: string,
  values: ProductFieldBag,
  base: Omit<
    UpdateProductInput,
    | "model"
    | "productTypeSlug"
    | "typeValuesJson"
    | "handleType"
    | "lock"
    | "direction"
    | "floor"
    | "company"
    | "size"
    | "description"
    | "hasLenge"
    | "hasChaharChoub"
  >,
): UpdateProductInput {
  return createInputFromTypeValues(slug, values, base as CreateProductInput);
}

export function validateTypeValues(
  fields: ProductTypeFieldDef[],
  values: ProductFieldBag,
): string | null {
  for (const f of fields) {
    if (!f.required) continue;
    if (f.kind === "boolean") continue;
    const v = values[f.key];
    if (typeof v !== "string" || !v.trim()) {
      return `${f.label} الزامی است.`;
    }
  }
  const model = values.model;
  if (typeof model !== "string" || !model.trim()) {
    return "مدل / نام الزامی است.";
  }
  return null;
}