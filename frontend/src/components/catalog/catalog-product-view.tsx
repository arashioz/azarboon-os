"use client";

import type { CatalogProduct } from "@/lib/api-catalog";
import type { Product } from "@/lib/api-products";
import { ProductColorVariantViewer } from "@/components/products/product-color-variant-viewer";

type CatalogProductViewProps = {
  product: CatalogProduct;
};

export function CatalogProductView({ product }: CatalogProductViewProps) {
  const asProduct: Product = {
    id: "",
    ...product,
    warehouseQr: null,
  };
  return <ProductColorVariantViewer product={asProduct} />;
}