import type { PlanType } from '@prisma/client';

export interface AuthUserDto {
  id: string;
  email: string;
  role: string;
  tenantId: string;
}

export interface AuthTenantDto {
  id: string;
  name: string;
  plan: PlanType;
}

export interface AuthProfileDto {
  user: AuthUserDto;
  tenant: AuthTenantDto;
}

export interface AuthResponseDto extends AuthProfileDto {
  accessToken: string;
}
