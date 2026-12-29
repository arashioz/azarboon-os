import type { IScannerError } from "@yudiel/react-qr-scanner";
import { resolvePublicAppOrigin, warehouseScanUrl } from "./public-app-origin";

export function scannerErrorMessage(error: IScannerError): string {
  switch (error.kind) {
    case "insecure-context":
      return "برای دوربین باید با HTTPS باز کنید (نه http). از آدرس https://IP-مک:3000 استفاده کنید.";
    case "permission-denied":
      return "اجازهٔ دوربین داده نشد. در تنظیمات مرورگر دسترسی دوربین را برای این سایت فعال کنید.";
    case "no-camera":
      return "دوربینی روی این دستگاه پیدا نشد.";
    case "in-use":
      return "دوربین در حال استفادهٔ برنامهٔ دیگری است.";
    case "overconstrained":
      return "تنظیمات دوربین پشتیبانی نمی‌شود. دوباره تلاش کنید یا مرورگر را عوض کنید.";
    case "unsupported":
      return "این مرورگر از اسکن دوربین پشتیبانی نمی‌کند.";
    default:
      return error.message?.trim() || "خطا در دسترسی به دوربین";
  }
}

export function needsHttpsForCamera(hostname: string): boolean {
  if (typeof window === "undefined") return false;
  if (window.isSecureContext) return false;
  return hostname !== "localhost" && hostname !== "127.0.0.1";
}

export function httpsDevUrl(pathname: string): string {
  if (typeof window === "undefined") return "";
  if (pathname === "/dashboard/warehouse/scan") {
    return warehouseScanUrl();
  }
  const origin = resolvePublicAppOrigin();
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${origin}${path}`;
}