import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FieldOptionsService,
  PRODUCT_FIELD_KEYS,
} from '../field-options/field-options.service';
import { WarehouseService } from '../warehouse/warehouse.service';
import { CreateProductDto } from './dto/create-product.dto';
import { SetFieldOptionsDto } from './dto/set-field-options.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  productUploadInterceptor,
  type ProductUploadedFiles,
} from './product-upload.interceptor';
import { ProductsService } from './products.service';

@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly fieldOptions: FieldOptionsService,
    private readonly warehouse: WarehouseService,
  ) {}

  @Get()
  async list(
    @Query('type') typeSlug: string | undefined,
    @Query('company') company: string | undefined,
    @Req() req: { protocol: string; get: (h: string) => string },
  ) {
    const apiBase = `${req.protocol}://${req.get('host')}/api`;
    const docs = await this.products.list(typeSlug, company);
    const items = await Promise.all(
      docs.map(async (d) => {
        const product = this.products.toPublic(d, apiBase);
        const qr = await this.warehouse.findByProductId(d.id);
        return {
          ...product,
          warehouseQr: qr
            ? {
                ...this.warehouse.toPublic(qr),
                productModel: d.modelName,
              }
            : null,
        };
      }),
    );
    return { items };
  }

  @Get('field-options')
  async fieldOptionsAll() {
    const all = await this.fieldOptions.listAll();
    return { options: all, keys: PRODUCT_FIELD_KEYS };
  }

  @Put('field-options/:key')
  async setFieldOptions(
    @Param('key') key: string,
    @Body() body: SetFieldOptionsDto,
  ) {
    if (!this.fieldOptions.isValidKey(key)) {
      throw new BadRequestException('فیلد نامعتبر است');
    }
    const values = await this.fieldOptions.setValuesForKey(key, body.values);
    return { key, values };
  }

  @Post()
  @UseInterceptors(productUploadInterceptor)
  async create(
    @Body() body: CreateProductDto,
    @UploadedFiles() uploaded: ProductUploadedFiles,
    @Req() req: { protocol: string; get: (h: string) => string },
  ) {
    const doc = await this.products.create(
      body,
      uploaded?.variantImages ?? [],
      uploaded?.descriptionVoice?.[0],
    );
    if (body.warehouseQrCode) {
      await this.warehouse.assignToProduct(body.warehouseQrCode, doc.id);
    }
    const apiBase = `${req.protocol}://${req.get('host')}/api`;
    const qr = await this.warehouse.findByProductId(doc.id);
    const typeValues = await this.products.typeValuesPublic(doc);
    return {
      product: {
        ...this.products.toPublic(doc, apiBase),
        typeValues,
        warehouseQr: qr ? this.warehouse.toPublic(qr) : null,
      },
    };
  }

  @Get(':id')
  async getOne(
    @Param('id') id: string,
    @Req() req: { protocol: string; get: (h: string) => string },
  ) {
    const doc = await this.products.findActiveById(id);
    if (!doc) throw new NotFoundException();
    const apiBase = `${req.protocol}://${req.get('host')}/api`;
    const qr = await this.warehouse.findByProductId(doc.id);
    const typeValues = await this.products.typeValuesPublic(doc);
    return {
      product: {
        ...this.products.toPublic(doc, apiBase),
        typeValues,
        warehouseQr: qr ? this.warehouse.toPublic(qr) : null,
      },
    };
  }

  @Delete(':id')
  async archive(@Param('id') id: string) {
    await this.warehouse.deleteQrByProductId(id);
    await this.products.softDelete(id);
    return { ok: true };
  }

  @Patch(':id')
  @UseInterceptors(productUploadInterceptor)
  async update(
    @Param('id') id: string,
    @Body() body: UpdateProductDto,
    @UploadedFiles() uploaded: ProductUploadedFiles,
    @Req() req: { protocol: string; get: (h: string) => string },
  ) {
    const doc = await this.products.update(
      id,
      body,
      uploaded?.variantImages ?? [],
      uploaded?.descriptionVoice?.[0],
    );
    if (!doc) throw new NotFoundException();
    const apiBase = `${req.protocol}://${req.get('host')}/api`;
    const qr = await this.warehouse.findByProductId(doc.id);
    return {
      product: {
        ...this.products.toPublic(doc, apiBase),
        warehouseQr: qr ? this.warehouse.toPublic(qr) : null,
      },
    };
  }

  @Get(':id/description-voice')
  async descriptionVoice(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const doc = await this.products.findActiveById(id);
    if (!doc) throw new NotFoundException();
    const relative = this.products.getDescriptionVoicePath(doc);
    if (!relative) throw new NotFoundException();
    this.streamMediaFile(relative, res);
  }

  @Get(':id/images/:index')
  async productImage(
    @Param('id') id: string,
    @Param('index', ParseIntPipe) index: number,
    @Res() res: Response,
  ) {
    const doc = await this.products.findActiveById(id);
    if (!doc) throw new NotFoundException();
    const relative = this.products.getImagePath(doc, index);
    if (!relative) throw new NotFoundException();
    this.streamImageFile(relative, res);
  }

  @Get(':id/variants/:variantIndex/images/:imageIndex')
  async variantImage(
    @Param('id') id: string,
    @Param('variantIndex', ParseIntPipe) variantIndex: number,
    @Param('imageIndex', ParseIntPipe) imageIndex: number,
    @Res() res: Response,
  ) {
    const doc = await this.products.findActiveById(id);
    if (!doc) throw new NotFoundException();
    const relative = this.products.getVariantImagePath(
      doc,
      variantIndex,
      imageIndex,
    );
    if (!relative) throw new NotFoundException();
    this.streamImageFile(relative, res);
  }

  private streamImageFile(relative: string, res: Response) {
    this.streamMediaFile(relative, res, 'image/jpeg');
  }

  private streamMediaFile(
    relative: string,
    res: Response,
    fallbackType = 'application/octet-stream',
  ) {
    const fullPath = path.join(process.cwd(), relative);
    if (!fs.existsSync(fullPath)) throw new NotFoundException();
    const ext = path.extname(relative).toLowerCase();
    const type =
      ext === '.webm'
        ? 'audio/webm'
        : ext === '.m4a' || ext === '.mp4'
          ? 'audio/mp4'
          : ext === '.mp3'
            ? 'audio/mpeg'
            : ext === '.wav'
              ? 'audio/wav'
              : fallbackType;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(fullPath).pipe(res);
  }
}