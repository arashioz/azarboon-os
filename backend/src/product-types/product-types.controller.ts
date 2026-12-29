import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpsertProductTypeDto } from './dto/upsert-product-type.dto';
import { ProductTypesService } from './product-types.service';

@Controller('product-types')
@UseGuards(JwtAuthGuard)
export class ProductTypesController {
  constructor(private readonly types: ProductTypesService) {}

  @Get()
  async list() {
    const docs = await this.types.list();
    return { items: docs.map((d) => this.types.toPublic(d)) };
  }

  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const doc = await this.types.findBySlug(slug);
    if (!doc) throw new NotFoundException();
    return { item: this.types.toPublic(doc) };
  }

  @Post()
  async create(@Body() body: UpsertProductTypeDto & { slug?: string }) {
    const doc = await this.types.create(body, body.slug);
    return { item: this.types.toPublic(doc) };
  }

  @Put(':slug')
  async update(
    @Param('slug') slug: string,
    @Body() body: UpsertProductTypeDto,
  ) {
    const doc = await this.types.update(slug, body);
    return { item: this.types.toPublic(doc) };
  }

  @Delete(':slug')
  async remove(@Param('slug') slug: string) {
    await this.types.remove(slug);
    return { ok: true };
  }
}