import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { warehouseCheckParts } from '../products/warehouse-check.util';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { resolvePublicAppUrl } from '../common/resolve-public-app-url';
import { writeBrandedQrPng } from './qr-image.util';
import { ProductTypesService } from '../product-types/product-types.service';
import { WarehouseQr, WarehouseQrDocument } from './schemas/warehouse-qr.schema';
import {
  booleanCheckKeys,
  normalizeCompanyName,
  stockHealth,
  type StockHealth,
} from './warehouse-inventory.util';

@Injectable()
export class WarehouseService implements OnModuleInit {
  private readonly uploadsRoot = path.join(process.cwd(), 'uploads', 'qr');

  constructor(
    @InjectModel(WarehouseQr.name)
    private readonly qrModel: Model<WarehouseQr>,
    private readonly config: ConfigService,
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    private readonly productTypes: ProductTypesService,
  ) {}

  async onModuleInit() {
    await fs.mkdir(this.uploadsRoot, { recursive: true });
  }

  buildCatalogUrl(code: string): string {
    const configured = this.config.get<string>(
      'PUBLIC_APP_URL',
      'http://localhost:3000',
    );
    const appUrl = resolvePublicAppUrl(
      configured,
      this.config.get<string>('NODE_ENV'),
    );
    return `${appUrl}/catalog/qr/${code}`;
  }

  normalizeBatchCompany(name: string): string {
    return name.trim().replace(/\s+/g, ' ');
  }

  batchLabel(doc: WarehouseQrDocument): string | null {
    if (doc.batchCompany && doc.batchSequence != null) {
      return `${doc.batchCompany} - ${doc.batchSequence}`;
    }
    return doc.batchCompany?.trim() || null;
  }

  async nextBatchSequence(company: string): Promise<number> {
    const key = this.normalizeBatchCompany(company);
    const last = await this.qrModel
      .findOne({ batchCompany: key })
      .sort({ batchSequence: -1 })
      .exec();
    return (last?.batchSequence ?? 0) + 1;
  }

  async listCompanySummaries(): Promise<
    { company: string; count: number; nextSequence: number; maxSequence: number }[]
  > {
    const rows = await this.qrModel
      .aggregate<{ _id: string; count: number; maxSequence: number }>([
        { $match: { batchCompany: { $exists: true, $ne: '' } } },
        {
          $group: {
            _id: '$batchCompany',
            count: { $sum: 1 },
            maxSequence: { $max: '$batchSequence' },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .exec();
    return rows.map((r) => ({
      company: r._id,
      count: r.count,
      maxSequence: r.maxSequence ?? 0,
      nextSequence: (r.maxSequence ?? 0) + 1,
    }));
  }

  async generate(
    count: number,
    companyName?: string,
    productTypeSlug?: string,
  ): Promise<WarehouseQrDocument[]> {
    const typeSlug = productTypeSlug?.trim().toLowerCase() || 'door';
    await this.productTypes.findBySlugOrThrow(typeSlug);
    const company = companyName?.trim()
      ? this.normalizeBatchCompany(companyName)
      : undefined;
    let nextSeq = company ? await this.nextBatchSequence(company) : 0;

    const created: WarehouseQrDocument[] = [];
    for (let i = 0; i < count; i++) {
      const code = randomUUID();
      const payload = this.buildCatalogUrl(code);
      const qrImagePath = await this.writeQrPng(code, payload);
      const sequence = company ? nextSeq++ : undefined;
      const doc = await this.qrModel.create({
        code,
        payload,
        status: 'raw',
        qrImagePath,
        productTypeSlug: typeSlug,
        ...(company
          ? { batchCompany: company, batchSequence: sequence }
          : {}),
      });
      created.push(doc);
    }
    return created;
  }

  /** @deprecated use generate */
  async generateRaw(count: number): Promise<WarehouseQrDocument[]> {
    return this.generate(count);
  }

  async listRaw(limit = 50): Promise<WarehouseQrDocument[]> {
    return this.qrModel
      .find({ status: 'raw' })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  async listAll(limit = 100): Promise<WarehouseQrDocument[]> {
    return this.qrModel.find().sort({ createdAt: -1 }).limit(limit).exec();
  }

  async listFiltered(
    status?: 'raw' | 'assigned',
    company?: string,
    limit = 200,
  ): Promise<WarehouseQrDocument[]> {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (company?.trim()) {
      filter.batchCompany = this.normalizeBatchCompany(company);
    }
    return this.qrModel
      .find(filter)
      .sort(
        company?.trim()
          ? { batchSequence: 1, createdAt: -1 }
          : { batchCompany: 1, batchSequence: 1, createdAt: -1 },
      )
      .limit(limit)
      .exec();
  }

  async findByProductId(
    productId: string,
  ): Promise<WarehouseQrDocument | null> {
    return this.qrModel
      .findOne({ productId: new Types.ObjectId(productId) })
      .exec();
  }

  async unassign(code: string): Promise<WarehouseQrDocument> {
    const doc = await this.findByCode(code);
    if (!doc) {
      throw new NotFoundException('QR یافت نشد');
    }
    doc.status = 'raw';
    doc.productId = undefined;
    await doc.save();
    return doc;
  }

  /** همراه حذف محصول — برچسب QR فیزیکی هم دیگر لازم نیست */
  async deleteQrByProductId(productId: string): Promise<void> {
    const doc = await this.findByProductId(productId);
    if (!doc) return;
    await this.deleteQr(doc.code);
  }

  async deleteQr(code: string): Promise<void> {
    const doc = await this.findByCode(code);
    if (!doc) {
      throw new NotFoundException('QR یافت نشد');
    }
    if (doc.qrImagePath) {
      try {
        await fs.unlink(path.join(process.cwd(), doc.qrImagePath));
      } catch {
        /* ignore missing file */
      }
    }
    await doc.deleteOne();
  }

  toPublic(doc: WarehouseQrDocument, frontendOrigin?: string) {
    const imageUrl = doc.qrImagePath
      ? `/warehouse/qr/${doc.code}/image`
      : null;
    const catalogUrl = frontendOrigin
      ? `${frontendOrigin.replace(/\/$/, '')}/catalog/qr/${doc.code}`
      : this.buildCatalogUrl(doc.code);
    return {
      id: doc.id,
      code: doc.code,
      payload: doc.payload,
      status: doc.status,
      productId: doc.productId?.toString() ?? null,
      imageUrl,
      catalogUrl,
      batchCompany: doc.batchCompany ?? null,
      batchSequence: doc.batchSequence ?? null,
      batchLabel: this.batchLabel(doc),
      productTypeSlug: doc.productTypeSlug ?? 'door',
      createdAt: (doc as WarehouseQrDocument & { createdAt?: Date }).createdAt,
    };
  }

  async findByCode(code: string): Promise<WarehouseQrDocument | null> {
    const trimmed = code.trim();
    const normalized = trimmed.toLowerCase();
    const doc =
      (await this.qrModel.findOne({ code: normalized }).exec()) ??
      (trimmed !== normalized
        ? await this.qrModel.findOne({ code: trimmed }).exec()
        : null);
    return doc;
  }

  async assignToProduct(
    code: string,
    productId: string,
  ): Promise<WarehouseQrDocument> {
    const doc = await this.findByCode(code);
    if (!doc) {
      throw new NotFoundException('QR یافت نشد');
    }
    if (doc.status === 'assigned' && doc.productId?.toString() !== productId) {
      throw new BadRequestException('این QR قبلاً به محصول دیگری متصل شده است');
    }
    const product = await this.productModel.findById(productId).exec();
    if (!product || product.deletedAt) {
      throw new NotFoundException('محصول یافت نشد');
    }
    await this.qrModel
      .updateMany(
        {
          productId: new Types.ObjectId(productId),
          code: { $ne: code },
        },
        { $set: { status: 'raw' }, $unset: { productId: 1 } },
      )
      .exec();

    doc.status = 'assigned';
    doc.productId = new Types.ObjectId(productId);
    await doc.save();
    return doc;
  }

  async productLabelForQr(
    doc: WarehouseQrDocument,
  ): Promise<string | null> {
    if (!doc.productId) return null;
    const product = await this.productModel.findById(doc.productId).exec();
    return product?.modelName ?? null;
  }

  async linkedProductSummary(doc: WarehouseQrDocument): Promise<{
    productModel: string | null;
    productFullLabel: string | null;
    productImageUrl: string | null;
  } | null> {
    if (!doc.productId) return null;
    const product = await this.productModel.findById(doc.productId).exec();
    if (!product || product.deletedAt) return null;

    const variants =
      product.colorVariants?.length > 0
        ? product.colorVariants
        : product.imagePaths?.length
          ? [
              {
                color: product.defaultColor ?? product.color ?? 'پیش‌فرض',
                imagePaths: product.imagePaths,
              },
            ]
          : [];
    const defaultColor =
      product.defaultColor ??
      product.color ??
      variants[0]?.color ??
      null;
    const listParts = [
      product.company,
      product.modelName,
      defaultColor,
      product.handleType,
      product.lock,
      product.direction,
      product.floor,
      product.size,
      ...warehouseCheckParts(product),
    ]
      .map((v) => (typeof v === 'string' ? v.trim() : v))
      .filter(Boolean) as string[];
    const defaultIdx = Math.max(
      0,
      variants.findIndex((v) => v.color === defaultColor),
    );
    const defaultVariant = variants[defaultIdx] ?? variants[0];
    const heroPath = defaultVariant?.imagePaths[0];

    return {
      productModel: product.modelName ?? null,
      productFullLabel:
        listParts.length > 0
          ? listParts.join(' - ')
          : (product.modelName ?? null),
      productImageUrl: heroPath
        ? `/api/products/${product.id}/variants/${defaultIdx}/images/0`
        : product.imagePaths[0]
          ? `/api/products/${product.id}/images/0`
          : null,
    };
  }

  async getWithProduct(code: string): Promise<{
    qr: WarehouseQrDocument;
    product: ProductDocument | null;
  }> {
    const qr = await this.findByCode(code);
    if (!qr) {
      throw new NotFoundException('QR یافت نشد');
    }
    if (!qr.productId) {
      return { qr, product: null };
    }
    const product = await this.productModel.findById(qr.productId).exec();
    return { qr, product };
  }

  async refreshQrImage(doc: WarehouseQrDocument): Promise<void> {
    const payload = this.buildCatalogUrl(doc.code);
    doc.payload = payload;
    const fileName = `${doc.code}.png`;
    const fullPath = path.join(this.uploadsRoot, fileName);
    await writeBrandedQrPng(fullPath, payload);
    doc.qrImagePath = path.join('uploads', 'qr', fileName);
    await doc.save();
  }

  private async writeQrPng(code: string, payload: string): Promise<string> {
    const fileName = `${code}.png`;
    const fullPath = path.join(this.uploadsRoot, fileName);
    await writeBrandedQrPng(fullPath, payload);
    return path.join('uploads', 'qr', fileName);
  }

  private activeProductsFilter() {
    return { $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }] };
  }

  async getDashboard() {
    const types = await this.productTypes.list();
    const checksBySlug = new Map(
      types.map((t) => [t.slug, booleanCheckKeys(t.fields)]),
    );
    const typeNameBySlug = new Map(types.map((t) => [t.slug, t.name]));

    const products = await this.productModel
      .find(this.activeProductsFilter())
      .exec();
    const qrs = await this.qrModel.find().exec();

    const qrByProductId = new Map<string, WarehouseQrDocument>();
    let qrRaw = 0;
    let qrAssigned = 0;
    const qrByBatch = new Map<
      string,
      { raw: number; assigned: number; total: number }
    >();

    for (const qr of qrs) {
      if (qr.status === 'raw') qrRaw++;
      else qrAssigned++;
      if (qr.productId) {
        qrByProductId.set(qr.productId.toString(), qr);
      }
      const batch = normalizeCompanyName(qr.batchCompany);
      const row = qrByBatch.get(batch) ?? { raw: 0, assigned: 0, total: 0 };
      row.total++;
      if (qr.status === 'raw') row.raw++;
      else row.assigned++;
      qrByBatch.set(batch, row);
    }

    type CompanyAgg = {
      company: string;
      products: number;
      complete: number;
      incomplete: number;
      withQr: number;
      withoutQr: number;
    };

    const companyMap = new Map<string, CompanyAgg>();
    let stockComplete = 0;
    let stockIncomplete = 0;
    let productsWithoutQr = 0;

    const attention: {
      productId: string;
      company: string;
      title: string;
      productTypeSlug: string;
      productTypeName: string;
      health: StockHealth;
      missing: string[];
      hasQr: boolean;
    }[] = [];

    for (const p of products) {
      const company = normalizeCompanyName(p.company);
      const slug = p.productTypeSlug ?? 'door';
      const checks =
        checksBySlug.get(slug) ?? checksBySlug.get('door') ?? [];
      const { health, missing } = stockHealth(p, checks);
      if (health === 'complete') stockComplete++;
      else if (health === 'incomplete') stockIncomplete++;

      const hasQr = qrByProductId.has(p.id);
      if (!hasQr) productsWithoutQr++;

      const row = companyMap.get(company) ?? {
        company,
        products: 0,
        complete: 0,
        incomplete: 0,
        withQr: 0,
        withoutQr: 0,
      };
      row.products++;
      if (health === 'complete') row.complete++;
      else if (health === 'incomplete') row.incomplete++;
      if (hasQr) row.withQr++;
      else row.withoutQr++;
      companyMap.set(company, row);

      if (health === 'incomplete' || !hasQr) {
        attention.push({
          productId: p.id,
          company,
          title: [p.company, p.modelName].filter(Boolean).join(' - ') || p.modelName,
          productTypeSlug: slug,
          productTypeName: typeNameBySlug.get(slug) ?? slug,
          health,
          missing,
          hasQr,
        });
      }
    }

    attention.sort((a, b) => {
      if (a.health === 'incomplete' && b.health !== 'incomplete') return -1;
      if (b.health === 'incomplete' && a.health !== 'incomplete') return 1;
      if (!a.hasQr && b.hasQr) return -1;
      if (!b.hasQr && a.hasQr) return 1;
      return a.title.localeCompare(b.title, 'fa');
    });

    const companies = [...companyMap.values()].sort(
      (a, b) => b.products - a.products || a.company.localeCompare(b.company, 'fa'),
    );

    const qrBatches = [...qrByBatch.entries()]
      .map(([company, stats]) => ({ company, ...stats }))
      .sort((a, b) => b.total - a.total);

    return {
      summary: {
        totalProducts: products.length,
        stockComplete,
        stockIncomplete,
        qrRaw,
        qrAssigned,
        qrTotal: qrs.length,
        productsWithoutQr,
      },
      companies,
      qrBatches,
      attention: attention.slice(0, 24),
    };
  }

  async listInventory(query: {
    company?: string;
    health?: 'complete' | 'incomplete' | 'all';
    hasQr?: 'yes' | 'no' | 'all';
  }) {
    const types = await this.productTypes.list();
    const checksBySlug = new Map(
      types.map((t) => [t.slug, booleanCheckKeys(t.fields)]),
    );
    const typeNameBySlug = new Map(types.map((t) => [t.slug, t.name]));

    const products = await this.productModel
      .find(this.activeProductsFilter())
      .sort({ company: 1, modelName: 1 })
      .exec();

    const qrs = await this.qrModel
      .find({ status: 'assigned', productId: { $exists: true } })
      .exec();
    const qrByProductId = new Map<string, WarehouseQrDocument>();
    for (const qr of qrs) {
      if (qr.productId) {
        qrByProductId.set(qr.productId.toString(), qr);
      }
    }

    const companyFilter = query.company?.trim();
    const normalizedFilter = companyFilter
      ? normalizeCompanyName(companyFilter)
      : null;

    const items: {
      productId: string;
      company: string;
      title: string;
      productTypeSlug: string;
      productTypeName: string;
      health: StockHealth;
      missing: string[];
      hasQr: boolean;
      qrCode: string | null;
      hasLenge: boolean;
      hasChaharChoub: boolean;
    }[] = [];

    for (const p of products) {
      const company = normalizeCompanyName(p.company);
      if (normalizedFilter && company !== normalizedFilter) continue;

      const slug = p.productTypeSlug ?? 'door';
      const checks =
        checksBySlug.get(slug) ?? checksBySlug.get('door') ?? [];
      const { health, missing } = stockHealth(p, checks);
      const hasQr = qrByProductId.has(p.id);
      const qr = qrByProductId.get(p.id);

      if (query.health === 'complete' && health !== 'complete') continue;
      if (query.health === 'incomplete' && health !== 'incomplete') continue;
      if (query.hasQr === 'yes' && !hasQr) continue;
      if (query.hasQr === 'no' && hasQr) continue;

      items.push({
        productId: p.id,
        company,
        title:
          [p.company, p.modelName].filter(Boolean).join(' - ') || p.modelName,
        productTypeSlug: slug,
        productTypeName: typeNameBySlug.get(slug) ?? slug,
        health,
        missing,
        hasQr,
        qrCode: qr?.code ?? null,
        hasLenge: Boolean(p.hasLenge),
        hasChaharChoub: Boolean(p.hasChaharChoub),
      });
    }

    return { items };
  }
}