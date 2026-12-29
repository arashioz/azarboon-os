import { resolveApiBase } from "./api-base";

export async function authFetch(
  token: string,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const url = path.startsWith("http") ? path : `${resolveApiBase()}${path}`;
  return fetch(url, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function authFetchJson<T>(
  token: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await authFetch(token, path, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      typeof body.message === "string"
        ? body.message
        : Array.isArray(body.message)
          ? body.message.join("، ")
          : "خطا در ارتباط با سرور";
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function authImageObjectUrl(
  token: string,
  path: string,
): Promise<string> {
  const res = await authFetch(token, path);
  if (!res.ok) {
    throw new Error("بارگذاری تصویر ناموفق بود");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}