import { IsArray, IsInt, IsOptional, IsString, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class VariantUploadEntryDto {
  @IsString()
  @MinLength(1)
  color!: string;

  @IsInt()
  @Min(0)
  count!: number;
}

export class VariantUploadPlanDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantUploadEntryDto)
  entries!: VariantUploadEntryDto[];
}

export function parseVariantUploadPlan(raw?: string): VariantUploadEntryDto[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const color = (item as { color?: unknown }).color;
        const count = (item as { count?: unknown }).count;
        if (typeof color !== 'string' || !color.trim()) return null;
        const n =
          typeof count === 'number' ? count : Number.parseInt(String(count), 10);
        if (!Number.isFinite(n) || n < 0) return null;
        return { color: color.trim(), count: n };
      })
      .filter(Boolean) as VariantUploadEntryDto[];
  } catch {
    return [];
  }
}