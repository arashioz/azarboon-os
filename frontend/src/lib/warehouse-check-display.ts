import type { Product } from "./api-products";

export function warehouseCheckLines(product: {
  hasLenge?: boolean;
  hasChaharChoub?: boolean;
}): { label: string; has: boolean }[] {
  return [
    { label: "لنگه", has: product.hasLenge ?? false },
    { label: "چهارچوب", has: product.hasChaharChoub ?? false },
  ];
}