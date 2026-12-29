/** رنگ‌های پیشنهادی → نمایش پالت */
export const COLOR_SWATCH_HEX: Record<string, string> = {
  سفید: "#f8f6f1",
  کرم: "#f0e0c8",
  "قهوه‌ای": "#6b4423",
  مشکی: "#1c1917",
  طوسی: "#9ca3af",
  طلایی: "#c9a227",
  نقره‌ای: "#c0c0c0",
  آبی: "#2563eb",
  سبز: "#16a34a",
  قرمز: "#dc2626",
};

export function swatchForColor(name: string): string {
  const key = name.trim();
  return COLOR_SWATCH_HEX[key] ?? "#d6d3d1";
}