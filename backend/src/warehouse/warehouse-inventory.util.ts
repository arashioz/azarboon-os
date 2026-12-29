import type { ProductTypeField } from '../product-types/schemas/product-type.schema';
import type { ProductDocument } from '../products/schemas/product.schema';

export type StockHealth = 'complete' | 'incomplete' | 'no_check';

export function booleanCheckKeys(
  fields: ProductTypeField[],
): { key: string; label: string; legacyKey?: string }[] {
  return fields
    .filter((f) => f.kind === 'boolean')
    .map((f) => ({
      key: f.key,
      label: f.label,
      legacyKey: f.legacyKey,
    }));
}

export function readBooleanValue(
  product: ProductDocument,
  field: { key: string; legacyKey?: string },
): boolean {
  const leg = field.legacyKey ?? field.key;
  if (leg === 'hasLenge') return Boolean(product.hasLenge);
  if (leg === 'hasChaharChoub') return Boolean(product.hasChaharChoub);
  const raw = product.attributes?.[field.key];
  return Boolean(raw);
}

export function stockHealth(
  product: ProductDocument,
  checks: { key: string; label: string; legacyKey?: string }[],
): { health: StockHealth; missing: string[] } {
  if (!checks.length) {
    return { health: 'no_check', missing: [] };
  }
  const missing: string[] = [];
  for (const c of checks) {
    if (!readBooleanValue(product, c)) {
      missing.push(c.label);
    }
  }
  return {
    health: missing.length ? 'incomplete' : 'complete',
    missing,
  };
}

export function normalizeCompanyName(raw?: string | null): string {
  const t = raw?.trim();
  return t || 'بدون شرکت';
}