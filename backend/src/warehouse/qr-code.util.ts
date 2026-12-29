const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function extractWarehouseQrCode(scanned: string): string | null {
  const text = scanned.trim();
  if (!text) return null;

  if (UUID_RE.test(text)) {
    return text;
  }

  const legacy = /azarboon:wh:([0-9a-f-]{36})/i.exec(text);
  if (legacy?.[1]) return legacy[1];

  try {
    const url = new URL(text);
    const parts = url.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('qr');
    if (idx >= 0 && parts[idx + 1] && UUID_RE.test(parts[idx + 1])) {
      return parts[idx + 1];
    }
  } catch {
  }

  return null;
}