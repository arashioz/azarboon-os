import type { Product } from "./api-products";

type LabelSource = Pick<
  Product,
  | "model"
  | "handleType"
  | "lock"
  | "direction"
  | "floor"
  | "company"
  | "size"
  | "color"
>;

/** همهٔ مشخصات محصول پشت‌سرهم برای نمایش کنار QR */
/** ترتیب نمایش در لیست: شرکت، مدل، رنگ، بقیه */
const LIST_FIELD_ORDER: (keyof LabelSource)[] = [
  "company",
  "model",
  "color",
  "handleType",
  "lock",
  "direction",
  "floor",
  "size",
];

export function productFullLabel(p: LabelSource): string {
  const parts = LIST_FIELD_ORDER.map((key) => p[key]?.trim()).filter(
    Boolean,
  ) as string[];
  return parts.length > 0 ? parts.join(" - ") : p.model?.trim() || "—";
}