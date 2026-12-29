import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as fs from 'fs/promises';
import * as path from 'path';
import { FieldOptionsService } from '../field-options/field-options.service';
import { ProductTypesService } from '../product-types/product-types.service';
import {
  applyValuesToProduct,
  readValuesFromProduct,
  valuesForRemember,
  type ProductFieldBag,
} from './product-type-values.util';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { parseVariantUploadPlan } from './dto/variant-upload.dto';
import { Product, ProductDocument } from './schemas/product.schema';
import { ProductColorVariant } from './schemas/product-color-variant.schema';

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly uploadsRoot = path.join(process.cwd(), 'uploads', 'products');

  constructor(
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    private readonly fieldOptions: FieldOptionsService,
    private readonly productTypes: ProductTypesService,
  ) {}

  async onModuleInit() {
    await fs.mkdir(this.uploadsRoot, { recursive: true });
  }

  normalizeVariants(doc: ProductDocument): ProductColorVariant[] {
    if (doc.colorVariants?.length) {
      return doc.colorVariants.map((v) => ({
        color: v.color,
        imagePaths: [...(v.imagePaths ?? [])],
      }));
    }
    if (doc.imagePaths?.length) {
      return [
        {
          color: doc.defaultColor ?? doc.color ?? 'پیش‌فرض',
          imagePaths: [...doc.imagePaths],
        },
      ];
    }
    return [];
  }

  resolveDefaultColor(
    doc: ProductDocument,
    variants: ProductColorVariant[],
  ): string | null {
    const preferred = doc.defaultColor ?? doc.color ?? null;
    if (preferred && variants.some((v) => v.color === preferred)) {
      return preferred;
    }
    return variants[0]?.color ?? null;
  }

  displayTitle(doc: ProductDocument, defaultColor: string | null): string {
    return [doc.company, doc.modelName, defaultColor]
      .map((v) => (typeof v === 'string' ? v.trim() : v))
      .filter(Boolean)
      .join(' - ');
  }

  variantImageUrl(
    productId: string,
    variantIndex: number,
    imageIndex: number,
  ): string {
    return `/api/products/${productId}/variants/${variantIndex}/images/${imageIndex}`;
  }

  private async saveFiles(
    files: Express.Multer.File[],
  ): Promise<string[]> {
    return Promise.all(
      files.map(async (file) => {
        const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.originalname.replace(/[^\w.\-]+/g, '_')}`;
        const fullPath = path.join(this.uploadsRoot, safeName);
        await fs.writeFile(fullPath, file.buffer);
        return path.join('uploads', 'products', safeName);
      }),
    );
  }

  private isVoiceUpload(file: Express.Multer.File): boolean {
    const mime = file.mimetype ?? '';
    if (/^audio\//.test(mime)) return true;
    const name = (file.originalname ?? '').toLowerCase();
    return /\.(webm|m4a|mp4|mp3|wav|aac|ogg|caf)$/i.test(name);
  }

  private async saveVoiceFile(
    file: Express.Multer.File,
  ): Promise<string> {
    if (!this.isVoiceUpload(file)) {
      throw new BadRequestException('فقط فایل صوتی برای توضیحات ویس مجاز است');
    }
    const [saved] = await this.saveFiles([file]);
    return saved;
  }

  descriptionVoiceUrl(productId: string): string {
    return `/api/products/${productId}/description-voice`;
  }

  getDescriptionVoicePath(doc: ProductDocument): string | null {
    return doc.descriptionVoicePath ?? null;
  }

  private parseRemovedVariantUrls(raw?: string): string[] {
    if (!raw?.trim()) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .map((u) => u.trim());
    } catch {
      return [];
    }
  }

  private applyRemovedVariantImages(
    doc: ProductDocument,
    removeVariantImagesJson?: string,
  ): void {
    const urls = this.parseRemovedVariantUrls(removeVariantImagesJson);
    if (!urls.length) return;

    const variants = this.normalizeVariants(doc);
    const toRemove = new Map<number, number[]>();

    for (const url of urls) {
      const match = url.match(
        /\/products\/[^/]+\/variants\/(\d+)\/images\/(\d+)/,
      );
      if (!match) continue;
      const vi = Number.parseInt(match[1], 10);
      const ii = Number.parseInt(match[2], 10);
      if (!Number.isFinite(vi) || !Number.isFinite(ii)) continue;
      const list = toRemove.get(vi) ?? [];
      list.push(ii);
      toRemove.set(vi, list);
    }

    for (const [vi, indices] of toRemove) {
      const variant = variants[vi];
      if (!variant?.imagePaths?.length) continue;
      const sorted = [...new Set(indices)].sort((a, b) => b - a);
      for (const ii of sorted) {
        const rel = variant.imagePaths[ii];
        if (!rel) continue;
        void this.removeStoredFile(rel);
        variant.imagePaths.splice(ii, 1);
      }
    }

    doc.colorVariants = variants.filter(
      (v) => (v.imagePaths?.length ?? 0) > 0,
    );
    doc.imagePaths = [];
  }

  private async removeStoredFile(relative: string | undefined | null) {
    if (!relative) return;
    const full = path.join(process.cwd(), relative);
    await fs.unlink(full).catch(() => {});
  }

  private buildVariantsFromUpload(
    plan: ReturnType<typeof parseVariantUploadPlan>,
    files: Express.Multer.File[],
  ): Promise<ProductColorVariant[]> {
    let offset = 0;
    const totalPlanned = plan.reduce((s, e) => s + e.count, 0);
    if (totalPlanned !== files.length) {
      throw new BadRequestException(
        'تعداد عکس‌ها با طرح رنگ‌ها هم‌خوان نیست',
      );
    }
    return Promise.all(
      plan.map(async (entry) => {
        const slice = files.slice(offset, offset + entry.count);
        offset += entry.count;
        const imagePaths = await this.saveFiles(slice);
        return { color: entry.color, imagePaths };
      }),
    );
  }

  async create(
    dto: CreateProductDto,
    files: Express.Multer.File[] = [],
    voiceFile?: Express.Multer.File,
  ): Promise<ProductDocument> {
    const plan = parseVariantUploadPlan(dto.variantUploadPlan);
    if (!plan.length || plan.every((p) => p.count === 0)) {
      throw new BadRequestException(
        'حداقل یک رنگ با یک عکس در گالری لازم است',
      );
    }

    const colorVariants = await this.buildVariantsFromUpload(plan, files);
    const defaultColor =
      dto.defaultColor?.trim() ||
      colorVariants[0]?.color ||
      dto.color?.trim() ||
      null;

    let descriptionVoicePath: string | undefined;
    if (voiceFile) {
      descriptionVoicePath = await this.saveVoiceFile(voiceFile);
    }

    const typeSlug = dto.productTypeSlug?.trim().toLowerCase() || 'door';
    const typeDef = await this.productTypes.findBySlugOrThrow(typeSlug);

    const product = await this.productModel.create({
      productTypeSlug: typeSlug,
      attributes: {},
      modelName: dto.model,
      handleType: dto.handleType,
      lock: dto.lock,
      direction: dto.direction,
      floor: dto.floor,
      company: dto.company,
      size: dto.size,
      color: defaultColor ?? undefined,
      defaultColor: defaultColor ?? undefined,
      colorVariants,
      imagePaths: [],
      description: dto.description,
      hasLenge: dto.hasLenge ?? false,
      hasChaharChoub: dto.hasChaharChoub ?? false,
      descriptionVoicePath,
    });

    const merged = this.mergeTypeValuesFromDto(dto, typeDef.fields);
    applyValuesToProduct(product, typeDef.fields, merged);
    await product.save();

    await this.rememberFieldValues(product, colorVariants);
    await this.rememberTypeSuggestions(typeSlug, typeDef.fields, merged);

    return product;
  }

  private async rememberFieldValues(
    doc: ProductDocument,
    variants: ProductColorVariant[],
  ) {
    await this.fieldOptions.rememberValues({
      model: doc.modelName,
      handleType: doc.handleType,
      lock: doc.lock,
      direction: doc.direction,
      floor: doc.floor,
      company: doc.company,
      size: doc.size,
      color: variants[0]?.color,
    });
    for (const v of variants) {
      await this.fieldOptions.rememberValues({ color: v.color });
    }
  }

  private activeFilter() {
    return { $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }] };
  }

  isActive(doc: ProductDocument): boolean {
    return doc.deletedAt == null;
  }

  async list(
    typeSlug?: string,
    company?: string,
    limit = 500,
  ): Promise<ProductDocument[]> {
    const filter: Record<string, unknown> = { ...this.activeFilter() };
    if (typeSlug?.trim()) {
      filter.productTypeSlug = typeSlug.trim().toLowerCase();
    }
    const companyQ = company?.trim();
    if (companyQ) {
      if (companyQ === '__none__') {
        filter.$or = [
          { company: { $exists: false } },
          { company: null },
          { company: '' },
        ];
      } else {
        filter.company = companyQ;
      }
    }
    return this.productModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  private parseTypeValuesJson(raw?: string): ProductFieldBag | null {
    if (!raw?.trim()) return null;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const out: ProductFieldBag = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'boolean') out[k] = v;
        else if (typeof v === 'string') out[k] = v;
        else if (v != null) out[k] = String(v);
      }
      return out;
    } catch {
      return null;
    }
  }

  async typeValuesPublic(doc: ProductDocument): Promise<ProductFieldBag> {
    const typeSlug = doc.productTypeSlug ?? 'door';
    const typeDef = await this.productTypes.findBySlugOrThrow(typeSlug);
    return readValuesFromProduct(doc, typeDef.fields);
  }

  private mergeTypeValuesFromDto(
    dto: {
      model: string;
      typeValuesJson?: string;
      handleType?: string;
      lock?: string;
      direction?: string;
      floor?: string;
      company?: string;
      size?: string;
      description?: string;
      hasLenge?: boolean;
      hasChaharChoub?: boolean;
    },
    fields: import('../product-types/schemas/product-type.schema').ProductTypeField[],
  ): ProductFieldBag {
    const fromJson = this.parseTypeValuesJson(dto.typeValuesJson);
    const base = fromJson ?? readValuesFromProduct(
      {
        modelName: dto.model,
        handleType: dto.handleType,
        lock: dto.lock,
        direction: dto.direction,
        floor: dto.floor,
        company: dto.company,
        size: dto.size,
        description: dto.description,
        hasLenge: dto.hasLenge ?? false,
        hasChaharChoub: dto.hasChaharChoub ?? false,
      } as ProductDocument,
      fields,
    );
    if (!fromJson) {
      base.model = dto.model;
    }
    return base;
  }

  private async rememberTypeSuggestions(
    typeSlug: string,
    fields: import('../product-types/schemas/product-type.schema').ProductTypeField[],
    values: ProductFieldBag,
  ): Promise<void> {
    for (const f of fields) {
      if (f.kind !== 'suggest') continue;
      const v = values[f.key];
      if (typeof v === 'string' && v.trim()) {
        await this.productTypes.appendSuggestion(typeSlug, f.key, v.trim());
      }
    }
  }

  async softDelete(id: string): Promise<void> {
    const doc = await this.findById(id);
    if (!doc || !this.isActive(doc)) {
      throw new NotFoundException();
    }
    doc.deletedAt = new Date();
    await doc.save();
  }

  displayLabel(doc: ProductDocument): string {
    const variants = this.normalizeVariants(doc);
    const defaultColor = this.resolveDefaultColor(doc, variants);
    return this.displayTitle(doc, defaultColor);
  }

  toPublic(doc: ProductDocument, _apiBase?: string) {
    const variants = this.normalizeVariants(doc);
    const defaultColor = this.resolveDefaultColor(doc, variants);
    const colorVariants = variants.map((v, vi) => ({
      color: v.color,
      images: v.imagePaths.map((_, ii) =>
        this.variantImageUrl(doc.id, vi, ii),
      ),
    }));
    const defaultVariant =
      variants.find((v) => v.color === defaultColor) ?? variants[0];
    const defaultVariantIndex = variants.findIndex(
      (v) => v === defaultVariant,
    );
    const images =
      defaultVariant?.imagePaths.map((_, ii) =>
        this.variantImageUrl(
          doc.id,
          defaultVariantIndex >= 0 ? defaultVariantIndex : 0,
          ii,
        ),
      ) ?? [];

    const typeSlug = doc.productTypeSlug ?? 'door';

    return {
      id: doc.id,
      productTypeSlug: typeSlug,
      model: doc.modelName,
      handleType: doc.handleType ?? null,
      lock: doc.lock ?? null,
      direction: doc.direction ?? null,
      floor: doc.floor ?? null,
      company: doc.company ?? null,
      size: doc.size ?? null,
      color: defaultColor,
      defaultColor,
      displayTitle: this.displayTitle(doc, defaultColor),
      colorVariants,
      description: doc.description ?? null,
      hasLenge: doc.hasLenge ?? false,
      hasChaharChoub: doc.hasChaharChoub ?? false,
      descriptionVoiceUrl: doc.descriptionVoicePath
        ? this.descriptionVoiceUrl(doc.id)
        : null,
      images,
      createdAt: (doc as ProductDocument & { createdAt?: Date }).createdAt,
    };
  }

  getImagePath(doc: ProductDocument, index: number): string | null {
    const variants = this.normalizeVariants(doc);
    const defaultColor = this.resolveDefaultColor(doc, variants);
    const variant =
      variants.find((v) => v.color === defaultColor) ?? variants[0];
    return variant?.imagePaths[index] ?? doc.imagePaths[index] ?? null;
  }

  getVariantImagePath(
    doc: ProductDocument,
    variantIndex: number,
    imageIndex: number,
  ): string | null {
    const variants = this.normalizeVariants(doc);
    return variants[variantIndex]?.imagePaths[imageIndex] ?? null;
  }

  async findById(id: string): Promise<ProductDocument | null> {
    return this.productModel.findById(id).exec();
  }

  async findActiveById(id: string): Promise<ProductDocument | null> {
    return this.productModel
      .findOne({ _id: id, ...this.activeFilter() })
      .exec();
  }

  async update(
    id: string,
    dto: UpdateProductDto,
    files: Express.Multer.File[] = [],
    voiceFile?: Express.Multer.File,
  ): Promise<ProductDocument | null> {
    const doc = await this.findActiveById(id);
    if (!doc) return null;

    if (dto.model !== undefined) doc.modelName = dto.model;
    if (dto.handleType !== undefined) doc.handleType = dto.handleType;
    if (dto.lock !== undefined) doc.lock = dto.lock;
    if (dto.direction !== undefined) doc.direction = dto.direction;
    if (dto.floor !== undefined) doc.floor = dto.floor;
    if (dto.company !== undefined) doc.company = dto.company;
    if (dto.size !== undefined) doc.size = dto.size;
    if (dto.description !== undefined) doc.description = dto.description;
    if (dto.hasLenge !== undefined) doc.hasLenge = dto.hasLenge;
    if (dto.hasChaharChoub !== undefined) doc.hasChaharChoub = dto.hasChaharChoub;

    const typeSlug =
      dto.productTypeSlug?.trim().toLowerCase() ?? doc.productTypeSlug ?? 'door';
    const typeDef = await this.productTypes.findBySlugOrThrow(typeSlug);
    doc.productTypeSlug = typeSlug;
    if (dto.typeValuesJson?.trim() || dto.model !== undefined) {
      const merged = this.mergeTypeValuesFromDto(
        {
          model: dto.model ?? doc.modelName,
          typeValuesJson: dto.typeValuesJson,
          handleType: dto.handleType ?? doc.handleType,
          lock: dto.lock ?? doc.lock,
          direction: dto.direction ?? doc.direction,
          floor: dto.floor ?? doc.floor,
          company: dto.company ?? doc.company,
          size: dto.size ?? doc.size,
          description: dto.description ?? doc.description,
          hasLenge: dto.hasLenge ?? doc.hasLenge,
          hasChaharChoub: dto.hasChaharChoub ?? doc.hasChaharChoub,
        },
        typeDef.fields,
      );
      applyValuesToProduct(doc, typeDef.fields, merged);
      await this.rememberTypeSuggestions(typeSlug, typeDef.fields, merged);
    }

    if (dto.clearDescriptionVoice) {
      await this.removeStoredFile(doc.descriptionVoicePath);
      doc.descriptionVoicePath = undefined;
    }
    if (voiceFile) {
      await this.removeStoredFile(doc.descriptionVoicePath);
      doc.descriptionVoicePath = await this.saveVoiceFile(voiceFile);
    }

    this.applyRemovedVariantImages(doc, dto.removeVariantImagesJson);

    const plan = parseVariantUploadPlan(dto.variantUploadPlan);
    if (plan.length > 0) {
      const newSlices = await this.buildVariantsFromUpload(plan, files);
      const existing = this.normalizeVariants(doc);
      for (const slice of newSlices) {
        const found = existing.find((e) => e.color === slice.color);
        if (found) {
          found.imagePaths.push(...slice.imagePaths);
        } else {
          existing.push(slice);
        }
      }
      doc.colorVariants = existing;
      doc.imagePaths = [];
    } else if (files.length > 0) {
      const existing = this.normalizeVariants(doc);
      const defaultColor = this.resolveDefaultColor(doc, existing);
      const target =
        existing.find((v) => v.color === defaultColor) ?? existing[0];
      if (target) {
        target.imagePaths.push(...(await this.saveFiles(files)));
      } else {
        existing.push({
          color: defaultColor ?? 'پیش‌فرض',
          imagePaths: await this.saveFiles(files),
        });
      }
      doc.colorVariants = existing;
    }

    if (dto.defaultColor !== undefined) {
      doc.defaultColor = dto.defaultColor;
      doc.color = dto.defaultColor;
    }

    await doc.save();

    const variants = this.normalizeVariants(doc);
    await this.rememberFieldValues(doc, variants);

    return doc;
  }
}