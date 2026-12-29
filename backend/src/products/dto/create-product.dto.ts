import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
import { FormBool } from './parse-form-bool';

export class CreateProductDto {
  @IsOptional()
  @IsString()
  productTypeSlug?: string;

  /** JSON: { fieldKey: string | boolean } — اختیاری؛ در غیر این صورت از فیلدهای جداگانه */
  @IsOptional()
  @IsString()
  typeValuesJson?: string;

  @IsString()
  @MinLength(1)
  model!: string;

  @IsOptional()
  @IsString()
  handleType?: string;

  @IsOptional()
  @IsString()
  lock?: string;

  @IsOptional()
  @IsString()
  direction?: string;

  @IsOptional()
  @IsString()
  floor?: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  size?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsString()
  defaultColor?: string;

  /** JSON: [{ color, count }] برای فایل‌های variantImages */
  @IsOptional()
  @IsString()
  variantUploadPlan?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @FormBool()
  @IsBoolean()
  hasLenge?: boolean;

  @IsOptional()
  @FormBool()
  @IsBoolean()
  hasChaharChoub?: boolean;

  @IsOptional()
  @IsString()
  warehouseQrCode?: string;
}