export type WarehouseChecks = {
  hasLenge: boolean;
  hasChaharChoub: boolean;
};

export const emptyWarehouseChecks = (): WarehouseChecks => ({
  hasLenge: false,
  hasChaharChoub: false,
});

export const WAREHOUSE_CHECK_META = [
  { key: "hasLenge" as const, label: "لنگه" },
  { key: "hasChaharChoub" as const, label: "چهارچوب" },
];