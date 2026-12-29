import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AssignQrDto } from './dto/assign-qr.dto';
import { GenerateQrDto } from './dto/generate-qr.dto';
import { getFrontendOriginFromRequest } from '../common/frontend-origin';
import { ProductsService } from '../products/products.service';
import { WarehouseService } from './warehouse.service';

@Controller('warehouse')
@UseGuards(JwtAuthGuard)
export class WarehouseController {
  constructor(
    private readonly warehouse: WarehouseService,
    private readonly products: ProductsService,
  ) {}

  @Get('dashboard')
  async dashboard() {
    return this.warehouse.getDashboard();
  }

  @Get('inventory')
  async inventory(
    @Query('company') company?: string,
    @Query('health') health?: string,
    @Query('hasQr') hasQr?: string,
  ) {
    const healthFilter =
      health === 'complete' || health === 'incomplete' ? health : 'all';
    const hasQrFilter =
      hasQr === 'yes' || hasQr === 'no' ? hasQr : 'all';
    return this.warehouse.listInventory({
      company,
      health: healthFilter,
      hasQr: hasQrFilter,
    });
  }

  @Get('qr/companies')
  async companySummaries() {
    const companies = await this.warehouse.listCompanySummaries();
    return { companies };
  }

  @Post('qr/generate')
  async generate(@Body() body: GenerateQrDto) {
    const docs = await this.warehouse.generate(
      body.count,
      body.companyName,
      body.productTypeSlug,
    );
    const items = await Promise.all(
      docs.map(async (d) => ({
        ...this.warehouse.toPublic(d),
        productModel: await this.warehouse.productLabelForQr(d),
      })),
    );
    return { items };
  }

  @Get('qr')
  async list(
    @Query('status') status?: string,
    @Query('company') company?: string,
    @Req() req?: { protocol: string; get: (h: string) => string | undefined },
  ) {
    const filter =
      status === 'raw' || status === 'assigned' ? status : undefined;
    const docs = await this.warehouse.listFiltered(filter, company);
    const origin = req ? getFrontendOriginFromRequest(req) : undefined;
    const items = await Promise.all(
      docs.map(async (d) => {
        const linked = await this.warehouse.linkedProductSummary(d);
        return {
          ...this.warehouse.toPublic(d, origin),
          productModel:
            linked?.productModel ??
            (await this.warehouse.productLabelForQr(d)),
          productFullLabel: linked?.productFullLabel ?? null,
          productImageUrl: linked?.productImageUrl ?? null,
        };
      }),
    );
    return { items };
  }

  @Post('qr/:code/refresh-image')
  async refreshImage(@Param('code') code: string) {
    const doc = await this.warehouse.findByCode(code);
    if (!doc) throw new NotFoundException();
    await this.warehouse.refreshQrImage(doc);
    return {
      qr: {
        ...this.warehouse.toPublic(doc),
        productModel: await this.warehouse.productLabelForQr(doc),
      },
    };
  }

  @Get('qr/:code/lookup')
  async lookup(
    @Param('code') code: string,
    @Req() req: { protocol: string; get: (h: string) => string },
  ) {
    const { qr, product } = await this.warehouse.getWithProduct(code);
    const origin = getFrontendOriginFromRequest(req);
    const linked = await this.warehouse.linkedProductSummary(qr);
    return {
      qr: {
        ...this.warehouse.toPublic(qr, origin),
        productModel:
          linked?.productModel ?? product?.modelName ?? null,
        productFullLabel: linked?.productFullLabel ?? null,
        productImageUrl: linked?.productImageUrl ?? null,
      },
      product:
        product && !product.deletedAt
          ? this.products.toPublic(product)
          : null,
    };
  }

  @Post('qr/:code/assign')
  async assign(@Param('code') code: string, @Body() body: AssignQrDto) {
    const doc = await this.warehouse.assignToProduct(code, body.productId);
    return {
      qr: {
        ...this.warehouse.toPublic(doc),
        productModel: await this.warehouse.productLabelForQr(doc),
      },
    };
  }

  @Post('qr/:code/unassign')
  async unassign(@Param('code') code: string) {
    const doc = await this.warehouse.unassign(code);
    return { qr: this.warehouse.toPublic(doc) };
  }

  @Delete('qr/:code')
  async remove(@Param('code') code: string) {
    await this.warehouse.deleteQr(code);
    return { ok: true };
  }

  @Get('qr/:code/image')
  async image(@Param('code') code: string, @Res() res: Response) {
    const doc = await this.warehouse.findByCode(code);
    if (!doc?.qrImagePath) {
      throw new NotFoundException();
    }
    const fullPath = path.join(process.cwd(), doc.qrImagePath);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException();
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    fs.createReadStream(fullPath).pipe(res);
  }
}