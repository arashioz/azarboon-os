import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import {
  ProductColorVariant,
  ProductColorVariantSchema,
} from './product-color-variant.schema';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true, collection: 'products' })
export class Product {
  @Prop({ trim: true, default: 'door', index: true })
  productTypeSlug!: string;

  @Prop({ type: Object, default: {} })
  attributes!: Record<string, string | boolean>;

  @Prop({ required: true, trim: true })
  modelName!: string;

  @Prop({ trim: true })
  handleType?: string;

  @Prop({ trim: true })
  lock?: string;

  @Prop({ trim: true })
  direction?: string;

  @Prop({ trim: true })
  floor?: string;

  @Prop({ trim: true })
  company?: string;

  @Prop({ trim: true })
  size?: string;

  @Prop({ trim: true })
  color?: string;

  @Prop({ trim: true })
  defaultColor?: string;

  @Prop({ type: [ProductColorVariantSchema], default: [] })
  colorVariants!: ProductColorVariant[];

  @Prop({ trim: true })
  description?: string;

  /** لنگه — دارد / ندارد */
  @Prop({ type: Boolean, default: false })
  hasLenge!: boolean;

  /** چهارچوب — دارد / ندارد */
  @Prop({ type: Boolean, default: false })
  hasChaharChoub!: boolean;

  @Prop({ trim: true })
  descriptionVoicePath?: string;

  /** @deprecated use colorVariants */
  @Prop({ type: [String], default: [] })
  imagePaths!: string[];

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const ProductSchema = SchemaFactory.createForClass(Product);