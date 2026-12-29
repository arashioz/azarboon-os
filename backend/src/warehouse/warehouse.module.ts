import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductTypesModule } from '../product-types/product-types.module';
import { ProductsModule } from '../products/products.module';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { WarehouseQr, WarehouseQrSchema } from './schemas/warehouse-qr.schema';
import { WarehouseController } from './warehouse.controller';
import { WarehouseService } from './warehouse.service';

@Module({
  imports: [
    forwardRef(() => ProductsModule),
    ProductTypesModule,
    MongooseModule.forFeature([
      { name: WarehouseQr.name, schema: WarehouseQrSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
  ],
  controllers: [WarehouseController],
  providers: [WarehouseService],
  exports: [WarehouseService],
})
export class WarehouseModule {}