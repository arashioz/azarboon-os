import type { WarehouseQrItem } from "./api-warehouse";

/** متن زیر QR در لیست، پیش‌نمایش و چاپ */
export function qrItemCaption(item: WarehouseQrItem): string | null {
  if (item.status === "assigned") {
    const full = item.productFullLabel?.trim();
    if (full) return full;
    const model = item.productModel?.trim();
    if (model) return model;
  }
  return (
    item.batchLabel?.trim() ||
    item.productModel?.trim() ||
    null
  );
}

export function qrItemPreviewTitle(item: WarehouseQrItem): string {
  return qrItemCaption(item) ?? (item.status === "assigned" ? "متصل" : "خام");
}