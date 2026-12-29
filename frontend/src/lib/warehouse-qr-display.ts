import type { WarehouseQrItem } from "./api-warehouse";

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