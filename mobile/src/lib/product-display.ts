import type { Product, ProductColorVariant, PickedImage } from "./api-products";
import { warehouseCheckLines } from "./warehouse-check-display";

export function productListDashLabel(p: Product, activeColor?: string | null) {
  const color = activeColor ?? p.defaultColor ?? p.color;
  const parts = [
    p.company,
    p.model,
    color,
    p.handleType,
    p.lock,
    p.direction,
    p.floor,
    p.size,
  ]
    .map((v) => v?.trim())
    .filter(Boolean);
  const checkParts = warehouseCheckLines(p).map(
    (line) => `${line.label}: ${line.has ? "دارد" : "ندارد"}`,
  );
  return [...parts, ...checkParts].join(" - ");
}

export function productDisplayTitle(p: Product) {
  if (p.displayTitle?.trim()) return p.displayTitle.trim();
  const color = p.defaultColor ?? p.color;
  return [p.company, p.model, color]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(" - ");
}

export type ColorVariantDraft = {
  color: string;
  files: PickedImage[];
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

export function buildVariantUploadPayload(variants: ColorVariantDraft[]) {
  const withNewFiles = variants.filter((v) => v.files.length > 0);
  if (!withNewFiles.length) {
    return null;
  }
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