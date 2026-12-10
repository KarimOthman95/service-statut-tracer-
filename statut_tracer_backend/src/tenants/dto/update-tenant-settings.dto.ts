import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

function normalizeWhatsappInput(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  return trimmed.replace(/[\s\-()+]/g, '');
}

export class UpdateTenantSettingsDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => normalizeWhatsappInput(value))
  @ValidateIf((_obj, value: unknown) => value !== null && value !== undefined)
  @IsString()
  @Matches(/^\d{7,15}$/, {
    message: 'whatsappNumber must contain 7 to 15 digits',
  })
  whatsappNumber?: string | null;
}
