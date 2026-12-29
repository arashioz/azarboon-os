import { resolveApiBase } from "./api-base";
import type { ProductColorVariant } from "./api-products";

export type CatalogProduct = {
  model: string;
  handleType: string | null;
  lock: string | null;
  direction: string | null;
  floor: string | null;
  company: string | null;
  size: string | null;
  color: string | null;
  defaultColor?: string | null;
  displayTitle?: string | null;
  colorVariants?: ProductColorVariant[];
  description: string | null;
  images: string[];
};

export type CatalogResponse = {
  status: string;
  code: string;
  linked: boolean;
  product: CatalogProduct | null;
  message?: string;
};

export async function fetchPublicCatalog(
  code: string,
): Promise<CatalogResponse> {
  const res = await fetch(`${resolveApiBase()}/public/catalog/qr/${code}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("کاتالوگ یافت نشد");
  }
  return res.json() as Promise<CatalogResponse>;
}