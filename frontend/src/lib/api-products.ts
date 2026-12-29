import { authFetchJson, authFetch } from "./auth-fetch";
import type { WarehouseQrItem } from "./api-warehouse";

export type ProductColorVariant = {
  color: string;
  images: string[];
};

export type Product = {
  id: string;
  productTypeSlug?: string;
  typeValues?: Record<string, string | boolean>;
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
  hasLenge?: boolean;
  hasChaharChoub?: boolean;
  descriptionVoiceUrl?: string | null;
  images: string[];
  warehouseQr?: WarehouseQrItem | null;
  createdAt?: string;
};

export type FieldOptionsMap = Record<string, string[]>;

export async function apiListProducts(
  token: string,
  typeSlug?: string,
  company?: string,
): Promise<{ items: Product[] }> {
  const params = new URLSearchParams();
  if (typeSlug?.trim()) params.set("type", typeSlug.trim());
  if (company?.trim()) params.set("company", company.trim());
  const q = params.toString();
  return authFetchJson(token, `/products${q ? `?${q}` : ""}`);
}

export async function apiGetFieldOptions(
  token: string,
): Promise<{ options: FieldOptionsMap; keys: string[] }> {
  return authFetchJson(token, "/products/field-options");
}

export async function apiSetFieldOptions(
  token: string,
  key: string,
  values: string[],
): Promise<{ key: string; values: string[] }> {
  return authFetchJson(token, `/products/field-options/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ values }),
  });
}

export type CreateProductInput = {
  productTypeSlug?: string;
  typeValuesJson?: string;
  model: string;
  handleType?: string;
  lock?: string;
  direction?: string;
  floor?: string;
  company?: string;
  size?: string;
  description?: string;
  hasLenge?: boolean;
  hasChaharChoub?: boolean;
  descriptionVoice?: File | null;
  clearDescriptionVoice?: boolean;
  warehouseQrCode?: string;
  variantUploadPlan?: string;
  variantImages?: File[];
  defaultColor?: string;
};

export type UpdateProductInput = Partial<
  Omit<CreateProductInput, "warehouseQrCode">
> & {
  removeVariantImagesJson?: string;
};

function appendProductFields(form: FormData, input: CreateProductInput) {
  if (input.productTypeSlug) {
    form.set("productTypeSlug", input.productTypeSlug);
  }
  if (input.typeValuesJson) {
    form.set("typeValuesJson", input.typeValuesJson);
  }
  form.set("model", input.model);
  if (input.handleType) form.set("handleType", input.handleType);
  if (input.lock) form.set("lock", input.lock);
  if (input.direction) form.set("direction", input.direction);
  if (input.floor) form.set("floor", input.floor);
  if (input.company) form.set("company", input.company);
  if (input.size) form.set("size", input.size);
  if (input.description) form.set("description", input.description);
  if (input.hasLenge !== undefined) {
    form.set("hasLenge", String(input.hasLenge));
  }
  if (input.hasChaharChoub !== undefined) {
    form.set("hasChaharChoub", String(input.hasChaharChoub));
  }
  if (input.clearDescriptionVoice) {
    form.set("clearDescriptionVoice", "true");
  }
  if (input.descriptionVoice) {
    form.append("descriptionVoice", input.descriptionVoice);
  }
  if (input.warehouseQrCode) form.set("warehouseQrCode", input.warehouseQrCode);
  if (input.variantUploadPlan) {
    form.set("variantUploadPlan", input.variantUploadPlan);
  }
  if (input.defaultColor) form.set("defaultColor", input.defaultColor);
}

function appendVariantFiles(form: FormData, files: File[]) {
  for (const file of files) {
    form.append("variantImages", file);
  }
}

export async function apiCreateProduct(
  token: string,
  input: CreateProductInput,
): Promise<{ product: Product }> {
  const form = new FormData();
  appendProductFields(form, input);
  appendVariantFiles(form, input.variantImages ?? []);

  const res = await authFetch(token, "/products", {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      typeof body.message === "string"
        ? body.message
        : Array.isArray(body.message)
          ? body.message.join("، ")
          : "ثبت محصول ناموفق بود";
    throw new Error(message);
  }
  return res.json() as Promise<{ product: Product }>;
}

export async function apiGetProduct(
  token: string,
  id: string,
): Promise<{ product: Product }> {
  return authFetchJson(token, `/products/${id}`);
}

export async function apiUpdateProduct(
  token: string,
  id: string,
  input: UpdateProductInput,
): Promise<{ product: Product }> {
  const form = new FormData();
  if (input.productTypeSlug) {
    form.set("productTypeSlug", input.productTypeSlug);
  }
  if (input.typeValuesJson) {
    form.set("typeValuesJson", input.typeValuesJson);
  }
  if (input.model) form.set("model", input.model);
  if (input.handleType !== undefined) form.set("handleType", input.handleType);
  if (input.lock !== undefined) form.set("lock", input.lock);
  if (input.direction !== undefined) form.set("direction", input.direction);
  if (input.floor !== undefined) form.set("floor", input.floor);
  if (input.company !== undefined) form.set("company", input.company);
  if (input.size !== undefined) form.set("size", input.size);
  if (input.description !== undefined) {
    form.set("description", input.description);
  }
  if (input.hasLenge !== undefined) {
    form.set("hasLenge", String(input.hasLenge));
  }
  if (input.hasChaharChoub !== undefined) {
    form.set("hasChaharChoub", String(input.hasChaharChoub));
  }
  if (input.clearDescriptionVoice) {
    form.set("clearDescriptionVoice", "true");
  }
  if (input.descriptionVoice) {
    form.append("descriptionVoice", input.descriptionVoice);
  }
  if (input.variantUploadPlan) {
    form.set("variantUploadPlan", input.variantUploadPlan);
  }
  if (input.removeVariantImagesJson) {
    form.set("removeVariantImagesJson", input.removeVariantImagesJson);
  }
  if (input.defaultColor) form.set("defaultColor", input.defaultColor);
  appendVariantFiles(form, input.variantImages ?? []);

  const res = await authFetch(token, `/products/${id}`, {
    method: "PATCH",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.message === "string" ? body.message : "ویرایش ناموفق بود",
    );
  }
  return res.json() as Promise<{ product: Product }>;
}

export async function apiArchiveProduct(
  token: string,
  id: string,
): Promise<void> {
  const res = await authFetch(token, `/products/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.message === "string" ? body.message : "حذف ناموفق بود",
    );
  }
}