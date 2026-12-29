export function newProductFromQrUrl(
  qrCode: string,
  productTypeSlug?: string | null,
) {
  const sp = new URLSearchParams({ qrCode });
  if (productTypeSlug?.trim()) {
    sp.set("productTypeSlug", productTypeSlug.trim());
  }
  return `/dashboard/products/new?${sp}`;
}