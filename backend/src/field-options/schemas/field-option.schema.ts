import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type FieldOptionDocument = HydratedDocument<FieldOption>;

@Schema({ timestamps: true, collection: 'field_options' })
export class FieldOption {
  @Prop({ required: true, unique: true, trim: true })
  key!: string;

  @Prop({ type: [String], default: [] })
  values!: string[];
}

export const FieldOptionSchema = SchemaFactory.createForClass(FieldOption);