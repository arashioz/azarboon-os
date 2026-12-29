import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FieldOption, FieldOptionSchema } from './schemas/field-option.schema';
import { FieldOptionsService } from './field-options.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FieldOption.name, schema: FieldOptionSchema },
    ]),
  ],
  providers: [FieldOptionsService],
  exports: [FieldOptionsService],
})
export class FieldOptionsModule {}