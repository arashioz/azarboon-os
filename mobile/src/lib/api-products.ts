import { appendPickedFile, appendPickedFiles } from "./append-form-file";
import { authFetch, authFetchJson } from "./auth-fetch";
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
};

export type FieldOptionsMap = Record<string, string[]>;

export async function apiListProducts(
  token: string,
  typeSlug?: string,
  company?: string,
) {
  const params = new URLSearchParams();
  if (typeSlug?.trim()) params.set("type", typeSlug.trim());
  if (company?.trim()) params.set("company", company.trim());
  const q = params.toString();
  return authFetchJson<{ items: Product[] }>(
    token,
    `/products${q ? `?${q}` : ""}`,
  );
}

export async function apiGetProduct(token: string, id: string) {
  return authFetchJson<{ product: Product }>(token, `/products/${id}`);
}

export async function apiGetFieldOptions(token: string) {
  return authFetchJson<{ options: FieldOptionsMap; keys: string[] }>(
    token,
    "/products/field-options",
  );
}

export async function apiSetFieldOptions(
  token: string,
  key: string,
  values: string[],
) {
  return authFetchJson(token, `/products/field-options/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ values }),
  });
}

export type PickedImage = { uri: string; name: string; type: string };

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
  descriptionVoice?: PickedImage | null;
  clearDescriptionVoice?: boolean;
  warehouseQrCode?: string;
  defaultColor?: string;
  variantUploadPlan: string;
  variantImages: PickedImage[];
};

function appendProductFields(form: FormData, input: CreateProductInput) {
  if (input.productTypeSlug) {
    form.append("productTypeSlug", input.productTypeSlug);
  }
  if (input.typeValuesJson) {
    form.append("typeValuesJson", input.typeValuesJson);
  }
  form.append("model", input.model);
  if (input.handleType) form.append("handleType", input.handleType);
  if (input.lock) form.append("lock", input.lock);
  if (input.direction) form.append("direction", input.direction);
  if (input.floor) form.append("floor", input.floor);
  if (input.company) form.append("company", input.company);
  if (input.size) form.append("size", input.size);
  if (input.description) form.append("description", input.description);
  if (input.hasLenge !== undefined) {
    form.append("hasLenge", String(input.hasLenge));
  }
  if (input.hasChaharChoub !== undefined) {
    form.append("hasChaharChoub", String(input.hasChaharChoub));
  }
  if (input.clearDescriptionVoice) {
    form.append("clearDescriptionVoice", "true");
  }
  if (input.warehouseQrCode) {
    form.append("warehouseQrCode", input.warehouseQrCode);
  }
  form.append("variantUploadPlan", input.variantUploadPlan);
  if (input.defaultColor) form.append("defaultColor", input.defaultColor);
}

export async function apiCreateProduct(
  token: string,
  input: CreateProductInput,
): Promise<{ product: Product }> {
  const form = new FormData();
  appendProductFields(form, input);
  await appendPickedFiles(form, "variantImages", input.variantImages);
  if (input.descriptionVoice) {
    await appendPickedFile(form, "descriptionVoice", input.descriptionVoice);
  }
  const res = await authFetch(token, "/products", {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.message === "string"
        ? body.message
        : "ثبت محصول ناموفق بود",
    );
  }
  return res.json() as Promise<{ product: Product }>;
}

export type UpdateProductInput = {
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
  descriptionVoice?: PickedImage | null;
  clearDescriptionVoice?: boolean;
  defaultColor?: string;
  variantUploadPlan?: string;
  variantImages?: PickedImage[];
  removeVariantImagesJson?: string;
};

function appendUpdateProductFields(form: FormData, input: UpdateProductInput) {
  if (input.productTypeSlug) {
    form.append("productTypeSlug", input.productTypeSlug);
  }
  if (input.typeValuesJson) {
    form.append("typeValuesJson", input.typeValuesJson);
  }
  form.append("model", input.model.trim());
  form.append("handleType", input.handleType?.trim() ?? "");
  form.append("lock", input.lock?.trim() ?? "");
  form.append("direction", input.direction?.trim() ?? "");
  form.append("floor", input.floor?.trim() ?? "");
  form.append("company", input.company?.trim() ?? "");
  form.append("size", input.size?.trim() ?? "");
  form.append("description", input.description?.trim() ?? "");
  if (input.hasLenge !== undefined) {
    form.append("hasLenge", String(input.hasLenge));
  }
  if (input.hasChaharChoub !== undefined) {
    form.append("hasChaharChoub", String(input.hasChaharChoub));
  }
  if (input.clearDescriptionVoice) {
    form.append("clearDescriptionVoice", "true");
  }
  if (input.defaultColor?.trim()) {
    form.append("defaultColor", input.defaultColor.trim());
  }
  if (input.variantUploadPlan) {
    form.append("variantUploadPlan", input.variantUploadPlan);
  }
  if (input.removeVariantImagesJson) {
    form.append("removeVariantImagesJson", input.removeVariantImagesJson);
  }
}

export async function apiUpdateProduct(
  token: string,
  id: string,
  input: UpdateProductInput,
): Promise<{ product: Product }> {
  const form = new FormData();
  appendUpdateProductFields(form, input);
  if (input.variantImages?.length) {
    await appendPickedFiles(form, "variantImages", input.variantImages);
  }
  if (input.descriptionVoice) {
    await appendPickedFile(form, "descriptionVoice", input.descriptionVoice);
  }
  const res = await authFetch(token, `/products/${id}`, {
    method: "PATCH",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.message === "string"
        ? body.message
        : "بروزرسانی ناموفق بود",
    );
  }
  return res.json() as Promise<{ product: Product }>;
}

export async function apiDeleteProduct(token: string, id: string) {
  const res = await authFetch(token, `/products/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.message === "string" ? body.message : "حذف ناموفق بود",
    );
  }
}