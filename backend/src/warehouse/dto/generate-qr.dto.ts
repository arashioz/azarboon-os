import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class GenerateQrDto {
  @IsInt()
  @Min(1)
  @Max(50)
  count!: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  companyName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  productTypeSlug?: string;
}