import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import {
  WarehouseQr,
  WarehouseQrDocument,
} from '../warehouse/schemas/warehouse-qr.schema';
import { UpsertProductTypeDto } from './dto/upsert-product-type.dto';
import {
  ProductType,
  ProductTypeDocument,
  ProductTypeField,
} from './schemas/product-type.schema';

/** فقط درب — غیرقابل حذف؛ بقیه دسته‌ها قابل ویرایش و حذف */
export const PRODUCT_TYPE_DELETE_PROTECTED = ['door'] as const;

const DOOR_FIELDS: ProductTypeField[] = [
  {
    key: 'model',
    label: 'مدل',
    kind: 'suggest',
    legacyKey: 'model',
    suggestions: [],
    required: true,
  },
  {
    key: 'company',
    label: 'شرکت',
    kind: 'suggest',
    legacyKey: 'company',
    suggestions: [],
    required: false,
  },
  {
    key: 'size',
    label: 'سایز',
    kind: 'suggest',
    legacyKey: 'size',
    suggestions: [],
    required: false,
  },
  {
    key: 'handleType',
    label: 'دستگیره',
    kind: 'suggest',
    legacyKey: 'handleType',
    suggestions: [],
    required: false,
  },
  {
    key: 'lock',
    label: 'قفل',
    kind: 'suggest',
    legacyKey: 'lock',
    suggestions: [],
    required: false,
  },
  {
    key: 'direction',
    label: 'چپ / راست',
    kind: 'suggest',
    legacyKey: 'direction',
    suggestions: [],
    required: false,
  },
  {
    key: 'floor',
    label: 'طبقه',
    kind: 'suggest',
    legacyKey: 'floor',
    suggestions: [],
    required: false,
  },
  {
    key: 'hasLenge',
    label: 'لنگه',
    kind: 'boolean',
    legacyKey: 'hasLenge',
    suggestions: [],
    required: false,
  },
  {
    key: 'hasChaharChoub',
    label: 'چهارچوب',
    kind: 'boolean',
    legacyKey: 'hasChaharChoub',
    suggestions: [],
    required: false,
  },
  {
    key: 'description',
    label: 'توضیحات',
    kind: 'text',
    legacyKey: 'description',
    suggestions: [],
    required: false,
  },
];

const LOCK_FIELDS: ProductTypeField[] = [
  {
    key: 'model',
    label: 'مدل / نام',
    kind: 'suggest',
    legacyKey: 'model',
    suggestions: [],
    required: true,
  },
  {
    key: 'company',
    label: 'برند',
    kind: 'suggest',
    legacyKey: 'company',
    suggestions: [],
    required: false,
  },
  {
    key: 'lock',
    label: 'نوع قفل',
    kind: 'suggest',
    legacyKey: 'lock',
    suggestions: ['کلیدی', 'رمزی', 'هوشمند'],
    required: false,
  },
  {
    key: 'size',
    label: 'سایز',
    kind: 'suggest',
    legacyKey: 'size',
    suggestions: [],
    required: false,
  },
];

const CYLINDER_FIELDS: ProductTypeField[] = [
  {
    key: 'model',
    label: 'مدل سیلندر',
    kind: 'suggest',
    legacyKey: 'model',
    suggestions: [],
    required: true,
  },
  {
    key: 'company',
    label: 'برند',
    kind: 'suggest',
    legacyKey: 'company',
    suggestions: [],
    required: false,
  },
  {
    key: 'size',
    label: 'سایز / طول',
    kind: 'suggest',
    legacyKey: 'size',
    suggestions: [],
    required: false,
  },
];

@Injectable()
export class ProductTypesService implements OnModuleInit {
  constructor(
    @InjectModel(ProductType.name)
    private readonly typeModel: Model<ProductType>,
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
    @InjectModel(WarehouseQr.name)
    private readonly qrModel: Model<WarehouseQr>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureSeed(
      'door',
      'درب',
      0,
      DOOR_FIELDS,
    );
    await this.ensureSeed('lock', 'قفل', 10, LOCK_FIELDS);
    await this.ensureSeed(
      'cylinder',
      'سیلندر قفل',
      20,
      CYLINDER_FIELDS,
    );
  }

  private async ensureSeed(
    slug: string,
    name: string,
    sortOrder: number,
    fields: ProductTypeField[],
  ): Promise<void> {
    const exists = await this.typeModel.findOne({ slug }).exec();
    if (!exists) {
      await this.typeModel.create({ slug, name, sortOrder, fields });
    }
  }

  slugify(name: string): string {
    const base = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}-]+/gu, '')
      .slice(0, 48);
    return base || `type-${Date.now()}`;
  }

  normalizeFields(fields: UpsertProductTypeDto['fields']): ProductTypeField[] {
    const seen = new Set<string>();
    const out: ProductTypeField[] = [];
    for (const f of fields) {
      const key = f.key.trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({
        key,
        label: f.label.trim(),
        kind: f.kind,
        legacyKey: f.legacyKey?.trim() || undefined,
        suggestions: (f.suggestions ?? []).map((s) => s.trim()).filter(Boolean),
        required: f.required ?? false,
      });
    }
    if (!out.length) {
      throw new BadRequestException('حداقل یک فیلد لازم است');
    }
    return out;
  }

  async list(): Promise<ProductTypeDocument[]> {
    return this.typeModel.find().sort({ sortOrder: 1, name: 1 }).exec();
  }

  async findBySlug(slug: string): Promise<ProductTypeDocument | null> {
    return this.typeModel.findOne({ slug: slug.trim().toLowerCase() }).exec();
  }

  async findBySlugOrThrow(slug: string): Promise<ProductTypeDocument> {
    const doc = await this.findBySlug(slug);
    if (!doc) throw new NotFoundException('دسته محصول یافت نشد');
    return doc;
  }

  canDeleteSlug(slug: string): boolean {
    return !(PRODUCT_TYPE_DELETE_PROTECTED as readonly string[]).includes(
      slug.trim().toLowerCase(),
    );
  }

  toPublic(doc: ProductTypeDocument) {
    return {
      slug: doc.slug,
      name: doc.name,
      sortOrder: doc.sortOrder ?? 0,
      canDelete: this.canDeleteSlug(doc.slug),
      fields: doc.fields.map((f) => ({
        key: f.key,
        label: f.label,
        kind: f.kind,
        legacyKey: f.legacyKey ?? null,
        suggestions: f.suggestions ?? [],
        required: f.required ?? false,
      })),
    };
  }

  async create(dto: UpsertProductTypeDto, slugInput?: string) {
    const slug = (slugInput ?? this.slugify(dto.name)).toLowerCase();
    const exists = await this.typeModel.findOne({ slug }).exec();
    if (exists) {
      throw new BadRequestException('این شناسه دسته قبلاً ثبت شده است');
    }
    const doc = await this.typeModel.create({
      slug,
      name: dto.name.trim(),
      sortOrder: dto.sortOrder ?? 100,
      fields: this.normalizeFields(dto.fields),
    });
    return doc;
  }

  async update(slug: string, dto: UpsertProductTypeDto) {
    const doc = await this.findBySlugOrThrow(slug);
    doc.name = dto.name.trim();
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    doc.fields = this.normalizeFields(dto.fields);
    await doc.save();
    return doc;
  }

  async remove(slug: string): Promise<void> {
    const key = slug.trim().toLowerCase();
    if (!this.canDeleteSlug(key)) {
      throw new BadRequestException('دستهٔ «درب» قابل حذف نیست');
    }
    const doc = await this.findBySlugOrThrow(key);

    const productFilter = {
      productTypeSlug: key,
      $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }],
    };
    const productCount = await this.productModel
      .countDocuments(productFilter)
      .exec();
    if (productCount > 0) {
      throw new BadRequestException(
        `این دسته روی ${productCount} محصول استفاده شده — اول محصولات را عوض کنید یا حذف کنید`,
      );
    }

    const qrCount = await this.qrModel
      .countDocuments({ productTypeSlug: key })
      .exec();
    if (qrCount > 0) {
      throw new BadRequestException(
        `روی ${qrCount} برچسب QR این دسته تنظیم شده — QRها را به دستهٔ دیگر منتقل کنید یا حذف کنید`,
      );
    }

    await doc.deleteOne();
  }

  async appendSuggestion(
    slug: string,
    fieldKey: string,
    value: string,
  ): Promise<void> {
    const v = value.trim();
    if (!v) return;
    const doc = await this.findBySlugOrThrow(slug);
    const field = doc.fields.find((f) => f.key === fieldKey);
    if (!field || field.kind !== 'suggest') return;
    if (!field.suggestions.includes(v)) {
      field.suggestions.push(v);
      await doc.save();
    }
  }
}