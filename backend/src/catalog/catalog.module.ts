import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { WarehouseModule } from '../warehouse/warehouse.module';
import { CatalogController } from './catalog.controller';

@Module({
  imports: [WarehouseModule, ProductsModule],
  controllers: [CatalogController],
})
export class CatalogModule {}