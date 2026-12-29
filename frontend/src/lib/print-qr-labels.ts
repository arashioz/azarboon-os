const SIZE_MM = { sm: 35, md: 50, lg: 70 } as const;

/** پیش‌فرض چاپ روی A4 — همان تنظیم دیالوگ «چاپ برچسب‌های خام» */
export type QrPrintCols = 1 | 2 | 3 | 4;

export const QR_PRINT_A4 = { cols: 3, size: "md" } as const satisfies {
  cols: QrPrintCols;
  size: keyof typeof SIZE_MM;
};

/** برچسب کوچک روی A4 — ۳۵mm، چندتایی در ردیف */
export const QR_PRINT_SMALL = { cols: 4, size: "sm" } as const satisfies {
  cols: QrPrintCols;
  size: keyof typeof SIZE_MM;
};

export type PrintQrLabelItem = {
  imageSrc: string;
  /** متن زیر QR — معمولاً مشخصات محصول با ` - ` */
  caption?: string | null;
};

export type PrintQrLabelsOptions = {
  dataUrls: string[];
  /** هم‌اندازهٔ dataUrls — متن زیر هر QR */
  captions?: (string | null | undefined)[];
  cols: QrPrintCols;
  size: keyof typeof SIZE_MM;
  calibration?: { sm: string; md: string; lg: string };
  /** فونت کوچک‌تر زیر QR */
  compactCaption?: boolean;
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function fetchImageAsDataUrl(
  src: string,
  token: string,
): Promise<string> {
  const { resolveImageFetchUrl } = await import("@/lib/image-url");
  const url = src.startsWith("http") ? src : resolveImageFetchUrl(src);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "same-origin",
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

function normalizePrintItems(
  items: PrintQrLabelItem[] | string[],
): PrintQrLabelItem[] {
  return items.map((item) =>
    typeof item === "string" ? { imageSrc: item } : item,
  );
}

/** بارگذاری با توکن و چاپ — برای یک یا چند برچسب */
export async function printAuthQrImages(
  items: PrintQrLabelItem[] | string[],
  token: string,
  options: Partial<Omit<PrintQrLabelsOptions, "dataUrls" | "captions">> = {},
): Promise<void> {
  const normalized = normalizePrintItems(items);
  if (normalized.length === 0) return;
  const dataUrls = await Promise.all(
    normalized.map((item) => fetchImageAsDataUrl(item.imageSrc, token)),
  );
  printQrLabelsInIframe({
    dataUrls,
    captions: normalized.map((item) => item.caption),
    cols: options.cols ?? QR_PRINT_A4.cols,
    size: options.size ?? QR_PRINT_A4.size,
    calibration: options.calibration,
    compactCaption: options.compactCaption ?? false,
  });
}

/** چاپ سریع برچسب کوچک — یک عدد وسط صفحه، چند عدد ۴تایی در ردیف */
export async function printAuthQrSmall(
  items: PrintQrLabelItem[] | string[],
  token: string,
): Promise<void> {
  const normalized = normalizePrintItems(items);
  const cols: QrPrintCols =
    normalized.length <= 1 ? 1 : QR_PRINT_SMALL.cols;
  await printAuthQrImages(items, token, {
    cols,
    size: QR_PRINT_SMALL.size,
    compactCaption: true,
  });
}

export function printQrLabelsInIframe(options: PrintQrLabelsOptions): void {
  const side = SIZE_MM[options.size];
  const cols = options.cols;
  const cal = options.calibration;
  const capFont = options.compactCaption ? "5pt" : "6.5pt";

  const calHtml = cal
    ? `<div class="cal">
        <img src="${cal.sm}" style="width:35mm;height:35mm" />
        <img src="${cal.md}" style="width:50mm;height:50mm" />
        <img src="${cal.lg}" style="width:70mm;height:70mm" />
      </div>`
    : "";

  const cells = options.dataUrls
    .map((src, index) => {
      const rawCaption = options.captions?.[index]?.trim();
      const captionHtml = rawCaption
        ? `<p class="cap">${escapeHtml(rawCaption)}</p>`
        : "";
      return `<div class="cell">
        <img src="${src}" style="width:${side}mm;height:${side}mm;object-fit:contain" alt="" />
        ${captionHtml}
      </div>`;
    })
    .join("");

  const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8" />
<style>
  @page { size: A4; margin: 12mm; }
  body { margin: 0; font-family: system-ui, "Tahoma", sans-serif; }
  .cal { display: flex; gap: 8mm; justify-content: center; margin-bottom: 10mm; padding-bottom: 6mm; border-bottom: 1px dashed #999; }
  .grid { display: grid; grid-template-columns: repeat(${cols}, ${side}mm); gap: 6mm 4mm; justify-content: center; align-items: start; }
  .cell { width: ${side}mm; break-inside: avoid; page-break-inside: avoid; text-align: center; }
  .cell img { display: block; margin: 0 auto; }
  .cap { margin: 1mm 0 0; font-size: ${capFont}; line-height: 1.3; text-align: center; word-break: break-word; }
</style></head><body>${calHtml}<div class="grid">${cells}</div></body></html>`;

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
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  const cleanup = () => {
    setTimeout(() => iframe.remove(), 500);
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