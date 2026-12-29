import { resolveApiBase } from "./api-base";

/** تبدیل `/api/...` یا مسیر نسبی API به URL قابل fetch در مرورگر */
export function resolveImageFetchUrl(src: string): string {
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return normalizeLegacyAbsoluteApiUrl(src);
  }
  if (src.startsWith("/api/")) {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${src}`;
    }
    const origin =
      process.env.NEXT_PUBLIC_APP_ORIGIN?.replace(/\/$/, "") ??
      "http://127.0.0.1:3000";
    return `${origin}${src}`;
  }
  return `${resolveApiBase()}${src.startsWith("/") ? src : `/${src}`}`;
}

/** رفع باگ قدیمی: `.../apii/public` از slice اشتباه */
function normalizeLegacyAbsoluteApiUrl(src: string): string {
  try {
    const u = new URL(src);
    if (u.pathname.includes("/apii/")) {
      u.pathname = u.pathname.replace("/apii/", "/api/");
      return u.toString();
    }
    if (u.pathname.startsWith("/api/") && typeof window !== "undefined") {
      return `${window.location.origin}${u.pathname}${u.search}`;
    }
    return src;
  } catch {
    return src;
  }
}

export function isPublicCatalogImageUrl(url: string): boolean {
  return url.includes("/public/catalog/");
}

export function requestOriginFromHeaders(
  get: (name: string) => string | null,
): string {
  const host = get("x-forwarded-host") ?? get("host") ?? "localhost:3000";
  const proto = (get("x-forwarded-proto") ?? "https").split(",")[0]?.trim();
  return `${proto}://${host}`.replace(/\/$/, "");
}