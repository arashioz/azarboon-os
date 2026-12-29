export function getFrontendOriginFromRequest(req: {
  protocol: string;
  get: (name: string) => string | undefined;
}): string | undefined {
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!host) return undefined;

  const proto = (req.get('x-forwarded-proto') || req.protocol || 'http')
    .split(',')[0]
    ?.trim();

  if (!proto) return undefined;

  const lower = host.toLowerCase();
  if (
    lower.endsWith(':4000') ||
    lower.startsWith('127.0.0.1:') ||
    lower.startsWith('localhost:4000')
  ) {
    return undefined;
  }

  return `${proto}://${host}`.replace(/\/$/, '');
}