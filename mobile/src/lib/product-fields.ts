export const PRODUCT_FIELD_KEYS = [
  "model",
  "handleType",
  "lock",
  "direction",
  "floor",
  "company",
  "size",
] as const;

export type ProductFieldKey = (typeof PRODUCT_FIELD_KEYS)[number];

export const PRODUCT_FIELD_LABELS: Record<ProductFieldKey, string> = {
  model: "مدل",
  handleType: "نوع دستگیره",
  lock: "قفل",
  direction: "جهت",
  floor: "کف",
  company: "شرکت",
  size: "سایز",
};

export type ProductFieldValues = {
  model: string;
  handleType: string;
  lock: string;
  direction: string;
  floor: string;
  company: string;
  size: string;
  description: string;
};

export const emptyProductFields = (): ProductFieldValues => ({
  model: "",
  handleType: "",
  lock: "",
  direction: "",
  floor: "",
  company: "",
  size: "",
  description: "",
});