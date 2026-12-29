import * as Print from "expo-print";
import { Platform } from "react-native";
import { resolveApiBase, resolveImageUrl } from "./api-base";

export async function fetchQrImageDataUrl(
  token: string,
  imagePath: string,
): Promise<string> {
  const base = await resolveApiBase();
  const url = resolveImageUrl(base, imagePath);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    ...(Platform.OS === "web" ? { credentials: "same-origin" as const } : {}),
  });
  if (!res.ok) throw new Error("بارگذاری QR برای چاپ ناموفق بود");
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

type PrintItem = { dataUrl: string; caption?: string | null };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildHtml(items: PrintItem[]): string {
  const cells = items
    .map(
      (item) => `
    <div class="cell">
      <img src="${item.dataUrl}" alt="" />
      ${item.caption ? `<p class="cap">${escapeHtml(item.caption)}</p>` : ""}
    </div>`,
    )
    .join("");
  return `<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"/>
<style>
@page { size: A4; margin: 10mm; }
body { font-family: system-ui, sans-serif; margin: 0; }
.grid { display: flex; flex-wrap: wrap; gap: 6mm; justify-content: center; }
.cell { width: 45mm; text-align: center; break-inside: avoid; page-break-inside: avoid; }
.cell img { width: 42mm; height: 42mm; object-fit: contain; display: block; margin: 0 auto; }
.cap { font-size: 9pt; margin: 2mm 0 0; line-height: 1.35; }
</style></head><body><div class="grid">${cells}</div></body></html>`;
}

function printHtmlInIframe(html: string): void {
  if (typeof document === "undefined") {
    throw new Error("چاپ در این محیط پشتیبانی نمی‌شود");
  }
  const iframe = document.createElement("iframe");
  iframe.setAttribute(
    "style",
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;",
  );
  document.body.appendChild(iframe);
  const win = iframe.contentWindow;
  const doc = iframe.contentDocument;
  if (!win || !doc) {
    iframe.remove();
    throw new Error("باز کردن پنجرهٔ چاپ ناموفق بود");
  }
  doc.open();
  doc.write(html);
  doc.close();
  const cleanup = () => {
    setTimeout(() => iframe.remove(), 800);
  };
  win.addEventListener("afterprint", cleanup, { once: true });
  const runPrint = () => {
    win.focus();
    win.print();
  };
  const imgs = Array.from(doc.images);
  if (imgs.length === 0) {
    setTimeout(runPrint, 150);
    return;
  }
  let pending = imgs.length;
  const done = () => {
    pending -= 1;
    if (pending <= 0) runPrint();
  };
  for (const img of imgs) {
    if (img.complete) done();
    else {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    }
  }
}

export async function printQrLabels(items: PrintItem[]): Promise<void> {
  if (!items.length) {
    throw new Error("برچسبی برای چاپ نیست");
  }
  const html = buildHtml(items);
  if (Platform.OS === "web") {
    printHtmlInIframe(html);
    return;
  }
  await Print.printAsync({ html });
}

export async function printQrItemsFromApi(
  token: string,
  items: { imageUrl: string | null; caption?: string | null }[],
): Promise<void> {
  const candidates = items.filter((i) => i.imageUrl);
  if (!candidates.length) {
    throw new Error("تصویر QR برای چاپ موجود نیست — یک‌بار بروزرسانی کنید");
  }
  const withUrls = await Promise.all(
    candidates.map(async (item) => ({
      dataUrl: await fetchQrImageDataUrl(token, item.imageUrl!),
      caption: item.caption,
    })),
  );
  await printQrLabels(withUrls);
}