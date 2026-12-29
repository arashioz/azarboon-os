import { resolveApiBase } from "./api-base";

export async function authFetch(
  token: string,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const base = await resolveApiBase();
  const url = path.startsWith("http") ? path : `${base}${path}`;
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