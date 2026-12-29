import { authFetchJson } from "./auth-fetch";

export type ProductTypeFieldKind = "text" | "suggest" | "boolean";

export type ProductTypeFieldDef = {
  key: string;
  label: string;
  kind: ProductTypeFieldKind;
  legacyKey?: string | null;
  suggestions: string[];
  required?: boolean;
};

export type ProductTypeItem = {
  slug: string;
  name: string;
  sortOrder: number;
  canDelete?: boolean;
  fields: ProductTypeFieldDef[];
};

export type ProductFieldBag = Record<string, string | boolean>;

export async function apiListProductTypes(token: string) {
  return authFetchJson<{ items: ProductTypeItem[] }>(
    token,
    "/product-types",
  );
}

export async function apiGetProductType(token: string, slug: string) {
  return authFetchJson<{ item: ProductTypeItem }>(
    token,
    `/product-types/${encodeURIComponent(slug)}`,
  );
}

export async function apiCreateProductType(
  token: string,
  body: {
    name: string;
    slug?: string;
    sortOrder?: number;
    fields: ProductTypeFieldDef[];
  },
) {
  return authFetchJson<{ item: ProductTypeItem }>(token, "/product-types", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function apiDeleteProductType(token: string, slug: string) {
  return authFetchJson<{ ok: boolean }>(
    token,
    `/product-types/${encodeURIComponent(slug)}`,
    { method: "DELETE" },
  );
}

export async function apiUpdateProductType(
  token: string,
  slug: string,
  body: { name: string; sortOrder?: number; fields: ProductTypeFieldDef[] },
) {
  return authFetchJson<{ item: ProductTypeItem }>(
    token,
    `/product-types/${encodeURIComponent(slug)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
}