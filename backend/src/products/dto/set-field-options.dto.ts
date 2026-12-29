import { IsArray, IsString } from 'class-validator';

export class SetFieldOptionsDto {
  @IsArray()
  @IsString({ each: true })
  values!: string[];
}