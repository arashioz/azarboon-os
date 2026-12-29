/** Same-origin `/api` in the browser (via Next rewrite); direct backend URL on the server. */
export function resolveApiBase(): string {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  if (typeof window !== "undefined") {
    return `${window.location.origin}/api`;
  }

  return (
    process.env.API_URL_INTERNAL?.replace(/\/$/, "") ?? "http://127.0.0.1:4000/api"
  );
}