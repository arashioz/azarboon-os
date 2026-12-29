import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
import { FormBool } from './parse-form-bool';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  productTypeSlug?: string;

  @IsOptional()
  @IsString()
  typeValuesJson?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  model?: string;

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

  @IsOptional()
  @IsString()
  variantUploadPlan?: string;

  /** JSON: ["/api/products/.../variants/0/images/1", ...] */
  @IsOptional()
  @IsString()
  removeVariantImagesJson?: string;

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
  @FormBool()
  @IsBoolean()
  clearDescriptionVoice?: boolean;
}