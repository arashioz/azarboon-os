import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FieldOptionsModule } from '../field-options/field-options.module';
import { ProductTypesModule } from '../product-types/product-types.module';
import { WarehouseModule } from '../warehouse/warehouse.module';
import { Product, ProductSchema } from './schemas/product.schema';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
    FieldOptionsModule,
    ProductTypesModule,
    forwardRef(() => WarehouseModule),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}