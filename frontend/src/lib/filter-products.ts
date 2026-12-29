import type { Product } from "@/lib/api-products";
import { productListDashLabel } from "@/lib/product-display";

export function filterProductsByQuery(
  products: Product[],
  query: string,
): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter((p) => {
    const haystack = [
      p.model,
      p.company,
      p.size,
      p.displayTitle,
      productListDashLabel(p),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}