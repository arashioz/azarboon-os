import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProductTypeDocument = HydratedDocument<ProductType>;

export type ProductTypeFieldKind = 'text' | 'suggest' | 'boolean';

@Schema({ _id: false })
export class ProductTypeField {
  @Prop({ required: true, trim: true })
  key!: string;

  @Prop({ required: true, trim: true })
  label!: string;

  @Prop({ required: true, enum: ['text', 'suggest', 'boolean'] })
  kind!: ProductTypeFieldKind;

  /** کلید قدیمی محصول (model, company, hasLenge, …) */
  @Prop({ trim: true })
  legacyKey?: string;

  @Prop({ type: [String], default: [] })
  suggestions!: string[];

  @Prop({ default: false })
  required!: boolean;
}

export const ProductTypeFieldSchema =
  SchemaFactory.createForClass(ProductTypeField);

@Schema({ timestamps: true, collection: 'product_types' })
export class ProductType {
  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  slug!: string;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;

  @Prop({ type: [ProductTypeFieldSchema], default: [] })
  fields!: ProductTypeField[];
}

export const ProductTypeSchema = SchemaFactory.createForClass(ProductType);