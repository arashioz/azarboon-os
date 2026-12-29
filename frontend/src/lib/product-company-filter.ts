import type { Product } from "@/lib/api-products";

export const NO_COMPANY_LABEL = "بدون شرکت";

export function companyKey(p: Product): string {
  return p.company?.trim() || NO_COMPANY_LABEL;
}

export function buildCompanyCounts(
  products: Product[],
): { name: string; count: number }[] {
  const m = new Map<string, number>();
  for (const p of products) {
    const k = companyKey(p);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "fa"))
    .map(([name, count]) => ({ name, count }));
}

export function filterProductsByCompany(
  products: Product[],
  companyFilter: string | null,
): Product[] {
  if (!companyFilter) return products;
  return products.filter((p) => companyKey(p) === companyFilter);
}