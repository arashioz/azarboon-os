const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function sanitizeQrScanInput(scanned: string): string {
  return scanned
    .replace(/\uFEFF/g, "")
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .trim();
}

export function parseWarehouseQrCode(scanned: string): string | null {
  const text = sanitizeQrScanInput(scanned);
  if (!text) return null;
  if (UUID_RE.test(text)) return text.toLowerCase();

  const uuidAnywhere = /([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/i.exec(
    text,
  );
  if (uuidAnywhere?.[1] && UUID_RE.test(uuidAnywhere[1])) {
    return uuidAnywhere[1].toLowerCase();
  }

  const legacy = /azarboon:wh:([0-9a-f-]{36})/i.exec(text);
  if (legacy?.[1]) return legacy[1].toLowerCase();

  try {
    const url = new URL(text);
    const parts = url.pathname.split("/").filter(Boolean);
    const idx = parts.indexOf("qr");
    if (idx >= 0 && parts[idx + 1]) {
      const candidate = parts[idx + 1].split("?")[0];
      if (UUID_RE.test(candidate)) return candidate.toLowerCase();
    }
  } catch {
    /* not a url */
  }

  const inline = /catalog\/qr\/([0-9a-f-]{36})/i.exec(text);
  if (inline?.[1] && UUID_RE.test(inline[1])) return inline[1].toLowerCase();

  return null;
}