import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpgradePlanDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  paymentMethod?: string;
}
