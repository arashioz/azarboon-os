import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  FieldOption,
  FieldOptionDocument,
} from './schemas/field-option.schema';

export const PRODUCT_FIELD_KEYS = [
  'model',
  'handleType',
  'lock',
  'direction',
  'floor',
  'company',
  'size',
  'color',
] as const;

export type ProductFieldKey = (typeof PRODUCT_FIELD_KEYS)[number];

@Injectable()
export class FieldOptionsService implements OnModuleInit {
  constructor(
    @InjectModel(FieldOption.name)
    private readonly fieldOptionModel: Model<FieldOption>,
  ) {}

  async onModuleInit(): Promise<void> {
    const colorSeed = [
      'سفید',
      'کرم',
      'قهوه‌ای',
      'مشکی',
      'طوسی',
      'طلایی',
      'نقره‌ای',
      'آبی',
      'سبز',
      'قرمز',
    ];
    const existing = await this.fieldOptionModel.findOne({ key: 'color' }).exec();
    if (!existing?.values?.length) {
      await this.setValuesForKey('color', colorSeed);
    }
  }

  isValidKey(key: string): key is ProductFieldKey {
    return (PRODUCT_FIELD_KEYS as readonly string[]).includes(key);
  }

  async listByKey(key: ProductFieldKey): Promise<string[]> {
    const doc = await this.fieldOptionModel.findOne({ key }).exec();
    return doc?.values ?? [];
  }

  async listAll(): Promise<Record<string, string[]>> {
    const docs = await this.fieldOptionModel.find().exec();
    const out: Record<string, string[]> = {};
    for (const key of PRODUCT_FIELD_KEYS) {
      out[key] = [];
    }
    for (const doc of docs) {
      out[doc.key] = doc.values;
    }
    return out;
  }

  async rememberValues(
    entries: Partial<Record<ProductFieldKey, string | undefined>>,
  ): Promise<void> {
    for (const key of PRODUCT_FIELD_KEYS) {
      const raw = entries[key];
      if (!raw) continue;
      const value = raw.trim();
      if (!value) continue;
      await this.fieldOptionModel
        .findOneAndUpdate(
          { key },
          { $addToSet: { values: value } },
          { upsert: true, new: true },
        )
        .exec();
    }
  }

  async setValuesForKey(
    key: ProductFieldKey,
    values: string[],
  ): Promise<string[]> {
    const normalized = [
      ...new Set(values.map((v) => v.trim()).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b, 'fa'));
    const doc = await this.fieldOptionModel
      .findOneAndUpdate(
        { key },
        { values: normalized },
        { upsert: true, new: true },
      )
      .exec();
    return doc.values;
  }
}

export type { FieldOptionDocument };