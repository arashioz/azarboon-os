import { resolveApiBase } from "./api-base";

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
};

export type LoginResponse = {
  accessToken: string;
  user: AuthUser;
};

export async function apiLogin(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const base = await resolveApiBase();
  let res: Response;
  try {
    res = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error(
      `اتصال به ${base} برقرار نشد. در مرورگر: https://IP:8443 — در Expo Go: http://IP:4000/api (تنظیم API).`,
    );
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      typeof body.message === "string"
        ? body.message
        : Array.isArray(body.message)
          ? body.message.join("، ")
          : "ورود ناموفق بود";
    throw new Error(message);
  }
  return res.json() as Promise<LoginResponse>;
}

export async function apiMe(token: string): Promise<{ user: AuthUser }> {
  const base = await resolveApiBase();
  const res = await fetch(`${base}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("نشست منقضی شده است");
  return res.json() as Promise<{ user: AuthUser }>;
}