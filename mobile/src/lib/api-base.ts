import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const STORAGE_API_URL = "azarboon.apiUrl";

function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

function isLanHost(hostname: string): boolean {
  return (
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}

export function isLoopbackApiUrl(url: string): boolean {
  try {
    return isLoopbackHost(new URL(url).hostname);
  } catch {
    return /localhost|127\.0\.0\.1/.test(url);
  }
}

/** هاست LAN از Expo (Expo Go / dev client) */
export function getExpoLanHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0]?.trim();
    if (host && !isLoopbackHost(host)) return host;
  }
  const debuggerHost = (
    Constants as { expoGoConfig?: { debuggerHost?: string } }
  ).expoGoConfig?.debuggerHost;
  if (debuggerHost) {
    const host = debuggerHost.split(":")[0]?.trim();
    if (host && !isLoopbackHost(host)) return host;
  }
  return null;
}

/** روی PWA گوشی: API همان origin + /api (پروکسی HTTPS) */
export function inferApiFromWindow(): string | null {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  const { hostname, origin, protocol } = window.location;
  if (isLoopbackHost(hostname)) return null;
  if (protocol === "https:" || protocol === "http:") {
    return `${origin.replace(/\/$/, "")}/api`;
  }
  return null;
}

/** Expo Go به self-signed HTTPS وصل نمی‌شود — مستقیم HTTP به :4000 */
export function normalizeApiBaseForPlatform(url: string): string {
  const trimmed = url.replace(/\/$/, "");
  if (Platform.OS === "web") return trimmed;

  try {
    const u = new URL(trimmed);
    if (u.protocol === "https:" && isLanHost(u.hostname)) {
      return `http://${u.hostname}:4000/api`;
    }
    if (u.protocol === "http:" && isLanHost(u.hostname) && u.port === "8443") {
      return `http://${u.hostname}:4000/api`;
    }
  } catch {
    /* ignore */
  }
  return trimmed;
}

export function getDefaultApiBase(): string {
  if (Platform.OS === "web") {
    const inferred = inferApiFromWindow();
    if (inferred) return inferred;
  } else {
    const lan = getExpoLanHost();
    if (lan) return `http://${lan}:4000/api`;
  }

  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return normalizeApiBaseForPlatform(fromEnv);

  const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;
  if (extra?.apiUrl?.trim()) {
    return normalizeApiBaseForPlatform(extra.apiUrl.trim());
  }

  return "http://127.0.0.1:4000/api";
}

let cachedOverride: string | null | undefined;

export function clearApiBaseCache() {
  cachedOverride = undefined;
}

export async function resolveApiBase(): Promise<string> {
  if (cachedOverride === undefined) {
    cachedOverride = (await AsyncStorage.getItem(STORAGE_API_URL)) || null;
  }

  let base = cachedOverride ?? getDefaultApiBase();

  if (
    cachedOverride &&
    isLoopbackApiUrl(cachedOverride) &&
    inferApiFromWindow()
  ) {
    base = inferApiFromWindow()!;
  }

  let trimmed = base.replace(/\/$/, "");
  const inferred = inferApiFromWindow();
  if (inferred && isLoopbackApiUrl(trimmed)) {
    trimmed = inferred;
  }

  return normalizeApiBaseForPlatform(trimmed);
}

export async function setApiBaseOverride(url: string | null) {
  const trimmed = url?.trim().replace(/\/$/, "") ?? "";
  if (trimmed) {
    await AsyncStorage.setItem(STORAGE_API_URL, trimmed);
    cachedOverride = trimmed;
  } else {
    await AsyncStorage.removeItem(STORAGE_API_URL);
    cachedOverride = null;
  }
}

export async function pingApiHealth(): Promise<boolean> {
  try {
    const base = await resolveApiBase();
    const res = await fetch(`${base}/health`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

/** مسیر نسبی API → URL کامل برای Image */
export function resolveImageUrl(apiBase: string, src: string): string {
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  const base = apiBase.replace(/\/$/, "");
  if (src.startsWith("/api/")) {
    const origin = base.replace(/\/api$/, "");
    return `${origin}${src}`;
  }
  return `${base}${src.startsWith("/") ? src : `/${src}`}`;
}