import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import {
  WarehouseQr,
  WarehouseQrSchema,
} from '../warehouse/schemas/warehouse-qr.schema';
import { ProductType, ProductTypeSchema } from './schemas/product-type.schema';
import { ProductTypesController } from './product-types.controller';
import { ProductTypesService } from './product-types.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProductType.name, schema: ProductTypeSchema },
      { name: Product.name, schema: ProductSchema },
      { name: WarehouseQr.name, schema: WarehouseQrSchema },
    ]),
  ],
  controllers: [ProductTypesController],
  providers: [ProductTypesService],
  exports: [ProductTypesService],
})
export class ProductTypesModule {}