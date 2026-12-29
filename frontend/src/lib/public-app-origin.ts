const LAN_HOST =
  /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})$/;

/** آدرس عمومی فرانت برای لینک کاتالوگ / اسکن — ترجیحاً از شبکه، نه localhost */
export function resolvePublicAppOrigin(): string {
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_APP_ORIGIN?.replace(/\/$/, "") ?? "";
  }

  const envOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN?.replace(/\/$/, "");
  const { hostname, origin } = window.location;

  if (hostname !== "localhost" && hostname !== "127.0.0.1") {
    return origin;
  }

  if (envOrigin) {
    try {
      const u = new URL(envOrigin);
      if (LAN_HOST.test(u.hostname) || u.hostname !== "localhost") {
        return envOrigin;
      }
    } catch {
      /* ignore */
    }
  }

  return origin;
}

export function catalogQrUrl(code: string): string {
  const base = resolvePublicAppOrigin();
  return `${base}/catalog/qr/${code}`;
}

export function warehouseScanUrl(): string {
  const base = resolvePublicAppOrigin();
  return `${base}/dashboard/warehouse/scan`;
}