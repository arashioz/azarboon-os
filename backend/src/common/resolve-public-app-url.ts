import os from 'os';

export function listLanIpv4Addresses(): string[] {
  const ips = new Set<string>();
  try {
    for (const addrs of Object.values(os.networkInterfaces())) {
      for (const addr of addrs ?? []) {
        if (addr.family === 'IPv4' && !addr.internal) {
          ips.add(addr.address);
        }
      }
    }
  } catch {
    /* ignore */
  }
  return [...ips].sort();
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, '');
}

/** In dev, replace localhost in PUBLIC_APP_URL with LAN IP (HTTPS for phone QR). */
export function resolvePublicAppUrl(
  configured: string | undefined,
  nodeEnv: string | undefined,
): string {
  const fallback = 'http://localhost:3000';
  const raw = (configured?.trim() || fallback).trim();

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return stripTrailingSlash(fallback);
  }

  if (nodeEnv === 'production') {
    return stripTrailingSlash(raw);
  }

  const isLocalHost =
    url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (!isLocalHost) {
    return stripTrailingSlash(raw);
  }

  const lan = listLanIpv4Addresses();
  if (lan.length === 0) {
    return stripTrailingSlash(raw);
  }

  url.hostname = lan[0];
  if (url.protocol === 'http:') {
    url.protocol = 'https:';
  }
  return stripTrailingSlash(url.toString());
}