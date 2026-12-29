import type { Product } from "./api-products";
import { authFetchJson } from "./auth-fetch";

export type WarehouseQrItem = {
  id: string;
  code: string;
  payload: string;
  status: "raw" | "assigned";
  productId: string | null;
  productModel?: string | null;
  productFullLabel?: string | null;
  productImageUrl?: string | null;
  imageUrl: string | null;
  catalogUrl?: string;
  createdAt?: string;
  batchCompany?: string | null;
  batchSequence?: number | null;
  batchLabel?: string | null;
  productTypeSlug?: string | null;
};

export type QrCompanySummary = {
  company: string;
  count: number;
  nextSequence: number;
  maxSequence: number;
};

export type QrLookupResult = {
  qr: WarehouseQrItem;
  product: Product | null;
};

export type QrListFilter = "all" | "raw" | "assigned";

export type WarehouseDashboard = {
  summary: {
    totalProducts: number;
    stockComplete: number;
    stockIncomplete: number;
    qrRaw: number;
    qrAssigned: number;
    qrTotal: number;
    productsWithoutQr: number;
  };
  companies: {
    company: string;
    products: number;
    complete: number;
    incomplete: number;
    withQr: number;
    withoutQr: number;
  }[];
  qrBatches: {
    company: string;
    raw: number;
    assigned: number;
    total: number;
  }[];
  attention: {
    productId: string;
    company: string;
    title: string;
    productTypeSlug: string;
    productTypeName: string;
    health: "complete" | "incomplete" | "no_check";
    missing: string[];
    hasQr: boolean;
  }[];
};

export type WarehouseInventoryItem = {
  productId: string;
  company: string;
  title: string;
  productTypeSlug: string;
  productTypeName: string;
  health: "complete" | "incomplete" | "no_check";
  missing: string[];
  hasQr: boolean;
  qrCode: string | null;
  hasLenge: boolean;
  hasChaharChoub: boolean;
};

export async function apiWarehouseDashboard(token: string) {
  return authFetchJson<WarehouseDashboard>(token, "/warehouse/dashboard");
}

export async function apiWarehouseInventory(
  token: string,
  params?: {
    company?: string;
    health?: "complete" | "incomplete" | "all";
    hasQr?: "yes" | "no" | "all";
  },
) {
  const sp = new URLSearchParams();
  if (params?.company?.trim()) sp.set("company", params.company.trim());
  if (params?.health && params.health !== "all") sp.set("health", params.health);
  if (params?.hasQr && params.hasQr !== "all") sp.set("hasQr", params.hasQr);
  const q = sp.toString() ? `?${sp}` : "";
  return authFetchJson<{ items: WarehouseInventoryItem[] }>(
    token,
    `/warehouse/inventory${q}`,
  );
}

export async function apiGenerateRawQr(
  token: string,
  count: number,
  companyName?: string,
  productTypeSlug?: string,
): Promise<{ items: WarehouseQrItem[] }> {
  return authFetchJson(token, "/warehouse/qr/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      count,
      ...(companyName?.trim() ? { companyName: companyName.trim() } : {}),
      ...(productTypeSlug?.trim()
        ? { productTypeSlug: productTypeSlug.trim() }
        : {}),
    }),
  });
}

export async function apiListQrCompanies(token: string) {
  return authFetchJson<{ companies: QrCompanySummary[] }>(
    token,
    "/warehouse/qr/companies",
  );
}

export async function apiListWarehouseQr(
  token: string,
  filter: QrListFilter = "all",
  company?: string,
): Promise<{ items: WarehouseQrItem[] }> {
  const params = new URLSearchParams();
  if (filter === "raw") params.set("status", "raw");
  if (filter === "assigned") params.set("status", "assigned");
  if (company?.trim()) params.set("company", company.trim());
  const q = params.toString() ? `?${params}` : "";
  return authFetchJson(token, `/warehouse/qr${q}`);
}

export async function apiRefreshQrImage(
  token: string,
  code: string,
): Promise<{ qr: WarehouseQrItem }> {
  return authFetchJson(token, `/warehouse/qr/${encodeURIComponent(code)}/refresh-image`, {
    method: "POST",
  });
}

export async function apiLookupWarehouseQr(
  token: string,
  code: string,
): Promise<QrLookupResult> {
  return authFetchJson(token, `/warehouse/qr/${encodeURIComponent(code)}/lookup`);
}

export async function apiAssignQrToProduct(
  token: string,
  code: string,
  productId: string,
): Promise<{ qr: WarehouseQrItem }> {
  return authFetchJson(token, `/warehouse/qr/${encodeURIComponent(code)}/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId }),
  });
}

export async function apiUnassignQr(
  token: string,
  code: string,
): Promise<{ qr: WarehouseQrItem }> {
  return authFetchJson(token, `/warehouse/qr/${encodeURIComponent(code)}/unassign`, {
    method: "POST",
  });
}

export async function apiDeleteQr(
  token: string,
  code: string,
): Promise<{ ok: boolean }> {
  return authFetchJson(token, `/warehouse/qr/${encodeURIComponent(code)}`, {
    method: "DELETE",
  });
}