const FALLBACK = "#d4c4b0";

const NAMED: Record<string, string> = {
  سفید: "#f5f5f0",
  مشکی: "#1a1a1a",
  قهوه‌ای: "#6b4423",
  طلایی: "#c9a227",
  نقره‌ای: "#c0c0c0",
  کرم: "#f5f0e6",
};

export function swatchForColor(name: string): string {
  const key = name.trim();
  if (NAMED[key]) return NAMED[key];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 35%, 55%)`;
}