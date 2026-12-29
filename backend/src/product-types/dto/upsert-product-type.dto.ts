import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ProductTypeFieldDto {
  @IsString()
  @MinLength(1)
  key!: string;

  @IsString()
  @MinLength(1)
  label!: string;

  @IsIn(['text', 'suggest', 'boolean'])
  kind!: 'text' | 'suggest' | 'boolean';

  @IsOptional()
  @IsString()
  legacyKey?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  suggestions?: string[];

  @IsOptional()
  @IsBoolean()
  required?: boolean;
}

export class UpsertProductTypeDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductTypeFieldDto)
  fields!: ProductTypeFieldDto[];
}