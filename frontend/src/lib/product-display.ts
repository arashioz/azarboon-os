import type { Product, ProductColorVariant } from "@/lib/api-products";
import { warehouseCheckLines } from "@/lib/warehouse-check-display";

export const PRODUCT_INFO_ROWS = [
  { key: "company", label: "شرکت" },
  { key: "model", label: "مدل" },
  { key: "color", label: "رنگ" },
  { key: "handleType", label: "نوع دستگیره" },
  { key: "lock", label: "قفل" },
  { key: "direction", label: "جهت" },
  { key: "floor", label: "کف" },
  { key: "size", label: "سایز" },
] as const;

export function productDisplayTitle(p: {
  company?: string | null;
  model: string;
  defaultColor?: string | null;
  color?: string | null;
  displayTitle?: string | null;
}): string {
  if (p.displayTitle?.trim()) return p.displayTitle.trim();
  return [p.company, p.model, p.defaultColor ?? p.color]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(" - ");
}

export function productInfoEntries(
  p: Product,
  activeColor?: string | null,
): { label: string; value: string }[] {
  const color = activeColor ?? p.defaultColor ?? p.color;
  return PRODUCT_INFO_ROWS.map(({ key, label }) => {
    let value: string | null | undefined;
    if (key === "model") value = p.model;
    else if (key === "color") value = color ?? null;
    else value = p[key] as string | null | undefined;
    return { label, value: value?.trim() ?? "" };
  }).filter((row) => row.value);
}

/** همهٔ مقادیر پر شده برای لیست — با `-` */
export function productListDashLabel(
  p: Product,
  activeColor?: string | null,
): string {
  const parts = productInfoEntries(p, activeColor).map((row) => row.value);
  const checkParts = warehouseCheckLines(p).map(
    (line) => `${line.label}: ${line.has ? "دارد" : "ندارد"}`,
  );
  return [...parts, ...checkParts].join(" - ");
}

export function imagesForColor(
  p: Product,
  color: string | null | undefined,
): string[] {
  if (!color) return p.images;
  const variant = p.colorVariants?.find((v) => v.color === color);
  return variant?.images?.length ? variant.images : p.images;
}

export function variantColors(p: Product): string[] {
  if (p.colorVariants?.length) {
    return p.colorVariants.map((v) => v.color);
  }
  if (p.color) return [p.color];
  return [];
}

export type ColorVariantDraft = {
  color: string;
  files: File[];
  existingImages: string[];
};

export function collectRemovedVariantImages(
  variants: ColorVariantDraft[],
  initialByColor: Record<string, string[]>,
): string[] {
  const removed: string[] = [];
  const colors = new Set([
    ...Object.keys(initialByColor),
    ...variants.map((v) => v.color),
  ]);
  for (const color of colors) {
    const was = initialByColor[color] ?? [];
    const now =
      variants.find((v) => v.color === color)?.existingImages ?? [];
    for (const url of was) {
      if (!now.includes(url)) removed.push(url);
    }
  }
  return removed;
}

export function buildVariantUploadPayload(
  variants: ColorVariantDraft[],
): {
  variantUploadPlan: string;
  variantImages: File[];
  defaultColor: string;
} | null {
  const withNewFiles = variants.filter((v) => v.files.length > 0);
  if (!withNewFiles.length) return null;
  const plan = withNewFiles.map((v) => ({
    color: v.color,
    count: v.files.length,
  }));
  return {
    variantUploadPlan: JSON.stringify(plan),
    variantImages: withNewFiles.flatMap((v) => v.files),
    defaultColor:
      withNewFiles.find((v) => v.files.length > 0)?.color ??
      variants[0]?.color ??
      "",
  };
}

export function draftsFromProduct(p: Product): ColorVariantDraft[] {
  if (p.colorVariants?.length) {
    return p.colorVariants.map((v: ProductColorVariant) => ({
      color: v.color,
      files: [],
      existingImages: v.images,
    }));
  }
  if (p.images.length) {
    return [
      {
        color: p.defaultColor ?? p.color ?? "پیش‌فرض",
        files: [],
        existingImages: p.images,
      },
    ];
  }
  return [];
}