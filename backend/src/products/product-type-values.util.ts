import type { ProductTypeField } from '../product-types/schemas/product-type.schema';
import type { ProductDocument } from './schemas/product.schema';

export type ProductFieldBag = Record<string, string | boolean>;

const LEGACY_STRING: Record<string, keyof ProductDocument> = {
  model: 'modelName',
  handleType: 'handleType',
  lock: 'lock',
  direction: 'direction',
  floor: 'floor',
  company: 'company',
  size: 'size',
  description: 'description',
};

const LEGACY_BOOL: Record<string, keyof ProductDocument> = {
  hasLenge: 'hasLenge',
  hasChaharChoub: 'hasChaharChoub',
};

export function readValuesFromProduct(
  doc: ProductDocument,
  fields: ProductTypeField[],
): ProductFieldBag {
  const attrs =
    (doc.attributes as Record<string, string | boolean> | undefined) ?? {};
  const out: ProductFieldBag = {};
  for (const f of fields) {
    const leg = f.legacyKey ?? f.key;
    if (f.kind === 'boolean') {
      const prop = LEGACY_BOOL[leg];
      if (prop) {
        out[f.key] = Boolean(doc[prop]);
      } else {
        out[f.key] = Boolean(attrs[f.key]);
      }
      continue;
    }
    const prop = LEGACY_STRING[leg];
    if (prop) {
      const raw = doc[prop];
      out[f.key] = typeof raw === 'string' ? raw : '';
    } else {
      const raw = attrs[f.key];
      out[f.key] = typeof raw === 'string' ? raw : '';
    }
  }
  return out;
}

export function applyValuesToProduct(
  doc: ProductDocument,
  fields: ProductTypeField[],
  values: ProductFieldBag,
): void {
  const attrs = {
    ...((doc.attributes as Record<string, string | boolean>) ?? {}),
  };
  for (const f of fields) {
    const val = values[f.key];
    const leg = f.legacyKey ?? f.key;
    if (f.kind === 'boolean') {
      const b = Boolean(val);
      const prop = LEGACY_BOOL[leg];
      if (prop === 'hasLenge') doc.hasLenge = b;
      else if (prop === 'hasChaharChoub') doc.hasChaharChoub = b;
      else attrs[f.key] = b;
      continue;
    }
    const s = typeof val === 'string' ? val.trim() : '';
    const prop = LEGACY_STRING[leg];
    if (prop === 'modelName') doc.modelName = s || doc.modelName;
    else if (prop === 'handleType') doc.handleType = s || undefined;
    else if (prop === 'lock') doc.lock = s || undefined;
    else if (prop === 'direction') doc.direction = s || undefined;
    else if (prop === 'floor') doc.floor = s || undefined;
    else if (prop === 'company') doc.company = s || undefined;
    else if (prop === 'size') doc.size = s || undefined;
    else if (prop === 'description') doc.description = s || undefined;
    else attrs[f.key] = s;
  }
  doc.attributes = attrs;
}

export function valuesForRemember(
  values: ProductFieldBag,
  fields: ProductTypeField[],
): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const f of fields) {
    if (f.kind === 'boolean') continue;
    const v = values[f.key];
    const leg = f.legacyKey ?? f.key;
    if (typeof v === 'string' && v.trim()) {
      if (
        ['model', 'handleType', 'lock', 'direction', 'floor', 'company', 'size'].includes(
          leg,
        )
      ) {
        out[leg] = v.trim();
      }
    }
  }
  return out;
}