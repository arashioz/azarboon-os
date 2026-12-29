import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class ProductColorVariant {
  @Prop({ required: true, trim: true })
  color!: string;

  @Prop({ type: [String], default: [] })
  imagePaths!: string[];
}

export const ProductColorVariantSchema =
  SchemaFactory.createForClass(ProductColorVariant);