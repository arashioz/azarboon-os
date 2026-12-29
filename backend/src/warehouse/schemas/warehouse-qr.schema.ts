import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type WarehouseQrDocument = HydratedDocument<WarehouseQr>;

export type WarehouseQrStatus = 'raw' | 'assigned';

@Schema({ timestamps: true, collection: 'warehouse_qr_codes' })
export class WarehouseQr {
  @Prop({ required: true, unique: true, index: true })
  code!: string;

  @Prop({ required: true })
  payload!: string;

  @Prop({ required: true, enum: ['raw', 'assigned'], default: 'raw' })
  status!: WarehouseQrStatus;

  @Prop({ type: Types.ObjectId, ref: 'Product', index: true })
  productId?: Types.ObjectId;

  @Prop()
  qrImagePath?: string;

  /** نام شرکت / دسته برای برچسب‌های خام */
  @Prop({ trim: true, index: true })
  batchCompany?: string;

  /** دسته محصول (درب، قفل، …) برای فرم اتصال */
  @Prop({ trim: true, index: true, default: 'door' })
  productTypeSlug?: string;

  /** شماره ترتیبی در همان شرکت (۱، ۲، ۳…) */
  @Prop({ type: Number, min: 1 })
  batchSequence?: number;
}

export const WarehouseQrSchema = SchemaFactory.createForClass(WarehouseQr);