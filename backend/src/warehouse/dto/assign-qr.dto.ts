import { IsString, MinLength } from 'class-validator';

export class AssignQrDto {
  @IsString()
  @MinLength(1)
  productId!: string;
}