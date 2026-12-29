import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { ProductsService } from '../products/products.service';
import { WarehouseService } from '../warehouse/warehouse.service';

@Controller('public/catalog')
export class CatalogController {
  constructor(
    private readonly warehouse: WarehouseService,
    private readonly products: ProductsService,
  ) {}

  @Get('qr/:code')
  async catalog(@Param('code') code: string) {
    const { qr, product } = await this.warehouse.getWithProduct(code);

    if (!product || product.deletedAt) {
      return {
        status: qr.status,
        code: qr.code,
        linked: false,
        product: null,
        message: product?.deletedAt
          ? 'این محصول دیگر در کاتالوگ نمایش داده نمی‌شود.'
          : 'این QR هنوز به محصولی متصل نشده است.',
      };
    }

    return {
      status: qr.status,
      code: qr.code,
      linked: true,
      product: this.products.toPublic(product),
    };
  }

  @Get('qr/:code/images/:index')
  async catalogImage(
    @Param('code') code: string,
    @Param('index', ParseIntPipe) index: number,
    @Res() res: Response,
  ) {
    const { qr, product } = await this.warehouse.getWithProduct(code);
    if (!qr.productId || !product || product.deletedAt) {
      throw new NotFoundException();
    }
    const relative = this.products.getImagePath(product, index);
    if (!relative) {
      throw new NotFoundException();
    }
    const fullPath = path.join(process.cwd(), relative);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException();
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(fullPath).pipe(res);
  }
}