import { IsString, MinLength } from 'class-validator';

export class ManageProductNameDto {
  @IsString()
  @MinLength(1)
  name!: string;
}